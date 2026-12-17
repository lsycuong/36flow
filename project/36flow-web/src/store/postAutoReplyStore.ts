/**
 * postAutoReplyStore - Quản lý trạng thái và ngân sách Auto-Reply cho từng bài viết đã xuất bản.
 * Mỗi bài viết có cấu hình riêng: bật/tắt, số lượng đã rep, hạn mức tối đa, ngân sách đã dùng / còn lại.
 * Đơn giá: 50 credits (= 50 VNĐ) / lượt reply thành công.
 */

import { createPersistStore } from '@/utils/storage/createPersistStore'

export const CREDIT_PER_REPLY = 50

export interface PostAutoReplyItem {
  enabled: boolean
  maxReplies: number
  repliedCount: number
  tone: string
  customPrompt?: string
  brandId?: string
  lastUpdated?: number
}

interface PostAutoReplyState {
  records: Record<string, PostAutoReplyItem>
}

const initialState: PostAutoReplyState = {
  records: {},
}

export const usePostAutoReplyStore = createPersistStore(
  { ...initialState },
  (set, get) => ({
    getPostConfig: (postId: string): PostAutoReplyItem => {
      const existing = get().records[postId]
      if (existing) {
        return existing
      }
      // Cấu hình mặc định cho bài viết mới
      return {
        enabled: false,
        maxReplies: 20,
        repliedCount: 0,
        tone: 'friendly',
      }
    },

    setPostEnabled: (postId: string, enabled: boolean) => {
      set(state => {
        const current = state.records[postId] || {
          enabled: false,
          maxReplies: 20,
          repliedCount: 0,
          tone: 'friendly',
        }
        return {
          records: {
            ...state.records,
            [postId]: {
              ...current,
              enabled,
              lastUpdated: Date.now(),
            },
          },
        }
      })
    },

    updatePostConfig: (postId: string, updates: Partial<PostAutoReplyItem>) => {
      set(state => {
        const current = state.records[postId] || {
          enabled: false,
          maxReplies: 20,
          repliedCount: 0,
          tone: 'friendly',
        }
        return {
          records: {
            ...state.records,
            [postId]: {
              ...current,
              ...updates,
              lastUpdated: Date.now(),
            },
          },
        }
      })
    },

    increaseMaxReplies: (postId: string, additionalReplies: number) => {
      set(state => {
        const current = state.records[postId] || {
          enabled: true,
          maxReplies: 20,
          repliedCount: 0,
          tone: 'friendly',
        }
        const newMax = current.maxReplies + additionalReplies
        return {
          records: {
            ...state.records,
            [postId]: {
              ...current,
              maxReplies: newMax,
              enabled: true, // Tự động mở lại nếu trước đó đã chạm trần
              lastUpdated: Date.now(),
            },
          },
        }
      })
    },

    recordSuccessfulReply: (postId: string) => {
      set(state => {
        const current = state.records[postId] || {
          enabled: true,
          maxReplies: 20,
          repliedCount: 0,
          tone: 'friendly',
        }
        const newRepliedCount = current.repliedCount + 1
        const shouldPause = newRepliedCount >= current.maxReplies

        return {
          records: {
            ...state.records,
            [postId]: {
              ...current,
              repliedCount: newRepliedCount,
              enabled: shouldPause ? false : current.enabled,
              lastUpdated: Date.now(),
            },
          },
        }
      })
    },
  }),
  {
    name: '36flow_post_autoreply_store',
  },
)
