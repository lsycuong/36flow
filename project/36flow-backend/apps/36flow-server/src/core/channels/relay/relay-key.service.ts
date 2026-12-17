import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import {
  PublishRecordRepository,
  RelayApiKey,
  RelayApiKeyRepository,
  RelayApiKeyStatus,
  UserRepository,
} from '@yikart/mongodb'
import { config } from '../../../config'

@Injectable()
export class RelayKeyService implements OnModuleInit {
  private readonly logger = new Logger(RelayKeyService.name)

  constructor(
    private readonly relayApiKeyRepo: RelayApiKeyRepository,
    private readonly userRepo: UserRepository,
    private readonly publishRecordRepo: PublishRecordRepository,
  ) {}

  async onModuleInit() {
    try {
      await this.normalizeExistingKeys()
    }
    catch (err: any) {
      this.logger.warn(`[RelayKeyService] Không thể chuẩn hóa keys cũ: ${err.message}`)
    }
  }

  /**
   * Tự động đồng bộ chuẩn hóa dữ liệu cũ (apiKey -> key, assignedUsersCount -> assignedCount)
   */
  async normalizeExistingKeys(): Promise<void> {
    const all = await this.relayApiKeyRepo.findAll()
    for (const doc of all) {
      const effectiveKey = doc.key || (doc as any).apiKey
      if (effectiveKey && (!doc.key || String(doc.status).toUpperCase() === 'ACTIVE')) {
        await this.relayApiKeyRepo.updateById(doc.id || (doc as any)._id, {
          key: effectiveKey,
          status: RelayApiKeyStatus.ACTIVE,
          assignedCount: doc.assignedCount ?? (doc as any).assignedUsersCount ?? 0,
        })
      }
    }
  }

  /**
   * Lấy API Key Relay của User, hoặc tự động phân bổ theo thuật toán Least-Loaded (14 ngày ít bài nhất)
   */
  async getOrAssignKeyForUser(userId: string): Promise<string> {
    if (!userId) {
      return config.relay?.apiKey || ''
    }

    // 1. Kiểm tra xem User đã có Key chưa
    const existingKey = await this.userRepo.getUserRelayApiKey(userId)
    if (existingKey) {
      // Xác minh key còn active không
      const keyDoc = await this.relayApiKeyRepo.findByKey(existingKey)
      if (keyDoc && String(keyDoc.status).toLowerCase() === 'active') {
        return existingKey
      }
      // Nếu key cũ bị paused hoặc không tồn tại nhưng đã kết nối kênh,
      // vẫn giữ nguyên key đó để không làm đứt kết nối kênh của user
      if (existingKey) {
        return existingKey
      }
    }

    // 2. User chưa có Key: Tiến hành phân bổ từ Pool
    let activeKeys = await this.relayApiKeyRepo.findActiveKeys()

    // Tự động khởi tạo Master Key vào Pool nếu kho đang trống
    if (activeKeys.length === 0 && config.relay?.apiKey) {
      this.logger.log(`[RelayKeyService] Pool rỗng, tự động khởi tạo Master Key: ${config.relay.apiKey.slice(0, 10)}...`)
      await this.relayApiKeyRepo.createKey(config.relay.apiKey, 'Default Master Key from config')
      activeKeys = await this.relayApiKeyRepo.findActiveKeys()
    }

    if (activeKeys.length === 0) {
      this.logger.warn('[RelayKeyService] Không có API Key nào trong Pool. Dùng Master Key fallback.')
      return config.relay?.apiKey || ''
    }

    let winnerKey: RelayApiKey | null = null
    let winnerKeyStr = ''

    // Bước A: Ưu tiên chọn Key mới toanh chưa gán cho ai
    const unassignedKeys = activeKeys.filter(k => (k.assignedCount || (k as any).assignedUsersCount || 0) === 0)
    if (unassignedKeys.length > 0) {
      // Sắp xếp key chưa gán theo thời gian tạo hoặc lần gán cũ nhất để dàn đều
      unassignedKeys.sort((a, b) => (a.lastAssignedAt?.getTime() || 0) - (b.lastAssignedAt?.getTime() || 0))
      winnerKey = unassignedKeys[0] as unknown as RelayApiKey
      winnerKeyStr = winnerKey.key || (winnerKey as any).apiKey || ''
      this.logger.log(`[RelayKeyService] Gán Key mới toanh ${winnerKeyStr.slice(0, 10)}... cho User ${userId}`)
    }
    else {
      // Bước B: Toàn bộ Key đều đã được gán (User > Key, ví dụ 101 user / 100 key)
      // Lấy toàn bộ mapping user -> key và số bài 14 ngày của từng user (Chỉ 2 query siêu tốc)
      const [userMappings, postCountsByUser] = await Promise.all([
        this.userRepo.getAllUserRelayApiKeyMappings(),
        this.publishRecordRepo.getPublishedCountsGroupedByUser(14),
      ])

      // Gom nhóm userIds theo API key
      const keyUserMap = new Map<string, string[]>()
      for (const mapping of userMappings) {
        if (!keyUserMap.has(mapping.relayApiKey)) {
          keyUserMap.set(mapping.relayApiKey, [])
        }
        keyUserMap.get(mapping.relayApiKey)!.push(mapping.userId)
      }

      // Tính tải của từng key: Tổng số bài đăng trong 14 ngày qua của các user dùng key đó
      const keyScores = activeKeys.map(k => {
        const keyStr = k.key || (k as any).apiKey || ''
        const userIds = keyUserMap.get(keyStr) || []
        let load14d = 0
        for (const uid of userIds) {
          load14d += postCountsByUser.get(uid) || 0
        }
        const assigned = k.assignedCount ?? (k as any).assignedUsersCount ?? userIds.length ?? 0
        // Điểm đánh giá: load14d (trọng số cao nhất) + assigned (tiêu chí phụ khi hòa bài)
        const score = load14d * 1000 + assigned
        return { key: k as unknown as RelayApiKey, keyStr, load14d, score, assigned }
      })

      // Sắp xếp tăng dần theo điểm: Tải thấp nhất lên đầu
      keyScores.sort((a, b) => a.score - b.score)
      const best = keyScores[0]
      winnerKey = best.key
      winnerKeyStr = best.keyStr
      this.logger.log(
        `[RelayKeyService] Tái phân bổ Key ${winnerKeyStr.slice(0, 10)}... (Tải 14d: ${best.load14d} bài, ${best.assigned} users) cho User ${userId}`,
      )
    }

    if (winnerKey && winnerKeyStr) {
      // Lưu key vào User
      await this.userRepo.setUserRelayApiKey(userId, winnerKeyStr)
      // Tăng số lượng user của key
      await this.relayApiKeyRepo.incrementAssignedCount(winnerKeyStr)
      return winnerKeyStr
    }

    return config.relay?.apiKey || ''
  }

  /**
   * Thêm 1 hoặc nhiều API Key vào Pool
   */
  async addKeys(keys: string[], note?: string): Promise<{ added: number; existing: number }> {
    let added = 0
    let existing = 0
    for (const rawKey of keys) {
      const trimmed = rawKey.trim()
      if (!trimmed) continue
      const exists = await this.relayApiKeyRepo.existsByKey(trimmed)
      if (exists) {
        existing++
      }
      else {
        await this.relayApiKeyRepo.createKey(trimmed, note)
        added++
      }
    }
    return { added, existing }
  }

  /**
   * Lấy danh sách toàn bộ Key và tải thực tế 14 ngày (Tối ưu 2 query)
   */
  async getKeyPoolStats() {
    const allKeys = await this.relayApiKeyRepo.findAll()
    const [userMappings, postCountsByUser] = await Promise.all([
      this.userRepo.getAllUserRelayApiKeyMappings(),
      this.publishRecordRepo.getPublishedCountsGroupedByUser(14),
    ])

    const keyUserMap = new Map<string, string[]>()
    for (const mapping of userMappings) {
      if (!keyUserMap.has(mapping.relayApiKey)) {
        keyUserMap.set(mapping.relayApiKey, [])
      }
      keyUserMap.get(mapping.relayApiKey)!.push(mapping.userId)
    }

    const result = allKeys.map(k => {
      const keyStr = k.key || (k as any).apiKey || ''
      const userIds = keyUserMap.get(keyStr) || []
      let load14d = 0
      for (const uid of userIds) {
        load14d += postCountsByUser.get(uid) || 0
      }
      const assigned = k.assignedCount ?? (k as any).assignedUsersCount ?? 0
      const keyMasked = keyStr.length >= 14
        ? `${keyStr.slice(0, 10)}...${keyStr.slice(-4)}`
        : keyStr

      return {
        id: k.id || (k as any)._id,
        keyMasked,
        fullKey: keyStr,
        status: String(k.status).toLowerCase(),
        assignedCount: assigned,
        activeUsersActual: userIds.length,
        postsIn14Days: load14d,
        lastAssignedAt: k.lastAssignedAt,
        note: k.note || (k as any).email || '',
      }
    })

    // Sắp xếp theo số bài 14 ngày tăng dần
    return result.sort((a, b) => a.postsIn14Days - b.postsIn14Days)
  }

  /**
   * Cập nhật trạng thái key (active / paused / exhausted)
   */
  async updateKeyStatus(key: string, status: RelayApiKeyStatus): Promise<void> {
    await this.relayApiKeyRepo.updateKeyStatus(key, status)
  }

  /**
   * Đồng bộ lại số đếm `assignedCount` dựa trên số user thực tế trong database
   */
  async syncAssignedCounts(): Promise<void> {
    const allKeys = await this.relayApiKeyRepo.findAll()
    const userMappings = await this.userRepo.getAllUserRelayApiKeyMappings()
    const countMap = new Map<string, number>()
    for (const mapping of userMappings) {
      countMap.set(mapping.relayApiKey, (countMap.get(mapping.relayApiKey) || 0) + 1)
    }

    for (const k of allKeys) {
      const keyStr = k.key || (k as any).apiKey || ''
      const actualCount = countMap.get(keyStr) || 0
      await this.relayApiKeyRepo.syncAssignedCount(keyStr, actualCount)
    }
    this.logger.log(`[RelayKeyService] Đã đồng bộ lại assignedCount cho ${allKeys.length} keys`)
  }
}
