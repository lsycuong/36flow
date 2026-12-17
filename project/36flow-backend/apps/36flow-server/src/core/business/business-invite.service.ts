import { Inject, Injectable, Optional } from '@nestjs/common'
import { AppException, ResponseCode } from '@yikart/common'
import {
  BusinessInviteRepository,
  BusinessMemberRepository,
  type BusinessMember,
  type BusinessInvite,
  type PermissionMatrix,
} from '@yikart/mongodb'
import { randomBytes } from 'node:crypto'
import { BusinessInviteStatus } from '@yikart/mongodb'
import { BusinessRole } from '@yikart/mongodb'
import {
  ADMIN_PERMISSIONS,
  DEFAULT_MEMBER_PERMISSIONS,
} from './business-permission.util'

export interface InviteNotificationPort {
  sendInvite: (input: { email: string, businessName: string, inviteLink: string, inviteId: string }) => Promise<void>
}

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000

@Injectable()
export class BusinessInviteService {
  constructor(
    private readonly businessInviteRepository: BusinessInviteRepository,
    private readonly businessMemberRepository: BusinessMemberRepository,
    @Optional() @Inject('INVITE_NOTIFICATION_PORT') private readonly notification?: InviteNotificationPort,
  ) {}

  async createInvite(input: {
    businessId: string
    businessName: string
    email: string
    invitedBy: string
    role: BusinessRole
    permissions?: PermissionMatrix
  }): Promise<BusinessInvite> {
    const pending = await this.businessInviteRepository
      .findPendingByBusinessIdAndEmail(input.businessId, input.email)
    if (pending && pending.expiresAt.getTime() > Date.now()) {
      throw new AppException(ResponseCode.BusinessInviteAlreadyPending)
    }
    if (pending) {
      await this.businessInviteRepository.markExpired(pending.id)
    }

    const token = randomBytes(24).toString('hex')
    const invite = await this.businessInviteRepository.create({
      businessId: input.businessId,
      email: input.email.toLowerCase(),
      invitedBy: input.invitedBy,
      role: input.role,
      permissions: input.permissions ?? this.defaultPermissionsForRole(input.role),
      token,
      status: BusinessInviteStatus.Pending,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    })

    const inviteLink = `https://invite/businesses/${input.businessId}?token=${token}`
    if (this.notification) {
      await this.notification.sendInvite({
        email: input.email,
        businessName: input.businessName,
        inviteLink,
        inviteId: invite.id,
      })
    }
    return invite
  }

  async resolveInvite(token: string): Promise<BusinessInvite> {
    const invite = await this.businessInviteRepository.findByToken(token)
    if (!invite) {
      throw new AppException(ResponseCode.BusinessInviteNotFound)
    }
    if (invite.expiresAt.getTime() <= Date.now()) {
      await this.businessInviteRepository.markExpired(invite.id)
      throw new AppException(ResponseCode.BusinessInviteExpired)
    }
    return invite
  }

  async acceptInvite(token: string, userId: string): Promise<BusinessMember> {
    const invite = await this.resolveInvite(token)
    const existing = await this.businessMemberRepository
      .findOneByBusinessIdAndUserId(invite.businessId, userId)
    if (existing) {
      await this.businessInviteRepository.markAccepted(invite.id, userId)
      return existing
    }
    const member = await this.businessMemberRepository.create({
      businessId: invite.businessId,
      userId,
      role: invite.role,
      permissions: invite.permissions,
      joinedAt: new Date(),
    })
    if (!member) {
      throw new AppException(ResponseCode.BusinessInviteAcceptFailed)
    }
    await this.businessInviteRepository.markAccepted(invite.id, userId)
    return member
  }

  async revokeInvite(inviteId: string): Promise<boolean> {
    const invite = await this.businessInviteRepository.markRevoked(inviteId)
    return Boolean(invite)
  }

  async listInvites(businessId: string): Promise<BusinessInvite[]> {
    return this.businessInviteRepository.listByBusinessId(businessId)
  }

  private defaultPermissionsForRole(role: BusinessRole): PermissionMatrix {
    return role === BusinessRole.Admin ? ADMIN_PERMISSIONS : DEFAULT_MEMBER_PERMISSIONS
  }
}