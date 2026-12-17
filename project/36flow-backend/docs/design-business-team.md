# Thiết Kế Tính Năng Business & Team

> **Trạng thái:** DRAFT v2 — đã tích hợp các quyết định và khắc phục lỗ hổng. Dùng để duyệt trước khi bắt tay code.
> **Phạm vi:** Backend `36flow-backend` (Nx + pnpm) và Frontend `36flow-web` (Next.js).

## 0. Quyết định đã chốt (locked)

| # | Quyết định | Trạng thái |
|---|-----------|-----------|
| 1 | Một kênh có thể gắn vào NHIỀU business | ✅ chốt |
| 2 | Mỗi business có **1 OWNER duy nhất** + role **ADMIN** (owner cấp) + **MEMBER**; OWNER cấp quyền `connectChannel` để member/admin tự kết nối kênh | ✅ chốt (khuyến nghị, xem §3.1) |
| 3 | Bài đã đăng / bản nháp / bài hẹn giờ LUÔN thuộc business khi member rời đi | ✅ chốt |
| 4 | Miễn phí, không seat/giới hạn | ✅ chốt |
| 5 | **Chỉ đăng nhập bằng EMAIL hoặc GOOGLE** — loại bỏ đăng nhập bằng SĐT | ✅ chốt |
| 6 | Người dùng mới đăng nhập/tạo tài khoản → hệ thống **tự tạo business default**, không bắt nhập form | ✅ chốt |
| 7 | **Giữ field `userId`** (ngữ nghĩa = owner/người kết nối), không đổi tên | ✅ chốt |
| 8 | Brand thuộc business; UI hiển thị đúng tài nguyên của business đang chọn + **business switcher** ở sidebar | ✅ chốt |
| 9 | Xóa member cuối / xóa business: **soft-delete + archive vĩnh viễn (giữ ẩn, không purge)**, không xóa hẳn; chặn owner duy nhất rời đi trừ khi chuyển chủ quyền | ✅ chốt |
| 10 | **Mời email chưa có tài khoản:** gửi link lời mời (kèm tạo tài khoản) tới email của họ | ✅ chốt |
| 11 | **transfer-owner:** OWNER duy nhất chuyển chủ quyền cho 1 ADMIN; OWNER cũ tự hạ xuống ADMIN (mặc định) | ✅ chốt |
| 12 | Xóa business: giữ ẩn **vĩnh viễn** (không có purge/reap) | ✅ chốt |

---

## 1. Mô hình khái niệm

```
User (tài khoản EMAIL/GOOGLE)
  │
  ├── tạo/OWNER ─────────────────────────► Business (workspace, chủ quyền riêng)
  │                                           │   sở hữu brand[], nội dung, lịch publish[]
  ├── ADMIN (do OWNER cấp) ───────────────► BusinessMember(role=ADMIN, permissions)
  ├── MEMBER (được cấp quyền)             ─► BusinessMember(role=MEMBER, permissions)
  │                                           │
  │  kết nối kênh (userId=owner/connector) ──► ChannelAccount ──► BusinessChannel (nhiều-nhiều binding)
  │                                                                   │
  └── (business khác user được mời tham gia)   ▲ quyền theo member × channel / platform
```

**Sở hữu kênh (nhiều-nhiều), không phụ thuộc model owner:**
- `ChannelAccount` (bảng `account`) là tài sản **của user đã kết nối** qua field `userId` (ngữ nghĩa = owner/connector). Identity nền tảng giữ UNIQUE **toàn cục** `{type, uid, account}`.
- Business "gắn" kênh qua bảng **`businessChannel(businessId, accountId)`**. Cùng `accountId` nằm nhiều business là hợp lệ.

---

## 2. Schema đề xuất

### 2.1 `business` (mới) — collection `business`

```ts
interface Business {
  id: string
  name: string              // required (nếu default, tên auto = nickname + " - Business")
  avatarUrl?: string
  ownerUserId: string       // OWNER duy nhất (người tạo; chuyển chủ quyền qua API)
  isDefault: boolean        // business mặc định khi đăng ký / migrate
  createdAt: Date
  updatedAt: string
  deletedAt?: Date          // soft-delete = archive VĨNH VIỄN (giữ ẩn, KHÔNG purge)
}
```

> **Archive vĩnh viễn:** `deletedAt` đánh dấu business bị "đóng/ẩn". Dữ liệu liên quan (`businessMember/businessChannel/brand/publishRecord/...`) vẫn giữ nguyên để phục hồi/xuất/xem lịch sử; không có job purge. Business đã đóng không xuất hiện trong switcher, chỉ OWNER/ADMIN xem được ở trang "Business đã đóng".

### 2.2 `businessMember` (mới) — collection `businessMember`

```ts
type BusinessRole = 'OWNER' | 'ADMIN' | 'MEMBER'

interface PermissionMatrix {
  read: boolean                       // xem kênh & nội dung
  edit: boolean                       // sửa kênh/nội dung
  delete: boolean                     // xóa
  publish: boolean                    // đăng bài
  connectChannel: boolean             // cho phép tự kết nối kênh riêng vào business
  manageMembers: boolean              // mời/xóa/thay đổi quyền thành viên (OWNER/ADMIN)
  platforms?: Platform[]              // undefined = mọi platform
  channelOverrides?: Record<accountId, Partial<PermissionMatrix>>
}

interface BusinessMember {
  id: string
  businessId: string        // index
  userId: string
  role: BusinessRole
  permissions: PermissionMatrix
  status: 'ACTIVE'           // chỉ tạo sau khi accept; không cần PENDING cho member
  joinedAt?: Date
  createdAt: Date
}
```

**Quy ước quyền (thứ tự ưu tiên):** `channelOverrides` > `platforms` > `role`.
- `OWNER`: toàn quyền cố hữu.
- `ADMIN`: mặc định `read/edit/delete/publish/connectChannel/manageMembers=true`; OWNER có thể thu hẹp.
- `MEMBER`: chỉ các quyền trong `permissions`.

### 2.3 `ChannelAccount` (giữ) — bảng `account`

- Giữ nguyên field + index hiện tại. **`userId` = user đã kết nối/sở hữu tài sản kênh.**
- Unique index `{type, uid, account}` global (không đổi).

### 2.4 `businessChannel` (mới) — collection `businessChannel`

```ts
interface BusinessChannel {
  id: string
  businessId: string      // index
  accountId: string       // index
  addedBy: string         // userId đã gắn kênh vào business này
  createdAt: Date
}
// unique index { businessId, accountId }  → 1 business không gắn trùng 1 kênh
```

### 2.5 `businessInvite` (mới) — collection `businessInvite`

```ts
interface BusinessInvite {
  id: string
  businessId: string
  email: string
  invitedBy: string
  role: BusinessRole
  permissions: PermissionMatrix
  token: string
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED'
  expiresAt: Date
  acceptedBy?: string
  createdAt: Date
}
```

> Vì chỉ đăng nhập bằng email/Google (§0-5), email luôn có thể map → userId. **Không còn trường hợp email vô chủ không resolve được.** Vẫn giữ `PENDING` để xử lý user chưa từng đăng nhập (sẽ kích hoạt khi họ đăng nhập bằng email đó).

### 2.6 `publishRecord` / `material` / `media` / `brand` (SỬA)

Thêm field truy vết nguồn hành động:

```ts
businessId: string   // business sở hữu (scope dữ liệu + thống kê)
actorId: string      // userId đã tạo/sửa/đăng (tác giả)
actorName?: string   // denormalized tên hiển thị cho badge
```

- `brand`: `userId` → `businessId` (thương hiệu thuộc business). Cập nhật các MCP brand tool (lấy brand trong business hiện tại).
- `publishRecord`, `material`, `media`: thêm `businessId` + `actorId` + `actorName`.

---

## 3. Luồng nghiệp vụ chính

### 3.1 Mô hình OWNER/ADMIN/MEMBER (khuyến nghị áp dụng)

- **1 OWNER duy nhất** = người tạo business. Không ai khác được là OWNER.
- OWNER cấp **role ADMIN** cho member → ADMIN có `manageMembers` + `connectChannel` (kết nối kênh riêng).
- OWNER có thể:
  - **Chuyển chủ quyền (transfer-owner)**: `POST /businesses/:id/transfer-owner` `{ targetUserId }` → chuyển OWNER duy nhất cho 1 ADMIN đích. OWNER cũ (người gọi) tự **hạ xuống ADMIN** (mặc định §0-11) và giữ nguyên quyền thao tác; chỉ mất chủ quyền cấp cao nhất. Người nhận trở thành OWNER duy nhất mới.
  - **Thu hồi/cấp quyền:** chỉnh `permissions` từng member.
- **MEMBER** chỉ được quyền trong `permissions`; muốn kết nối kênh riêng phải được cấp `connectChannel`.

### 3.2 Tạo business mặc định khi đăng ký (tự động)

- Người dùng mới đăng nhập bằng email/Google → **hệ thống tự tạo** 1 `business` default (tên lấy từ nickname/email), `isDefault=true`, `ownerUserId=userId`, và `businessMember(role=OWNER)`.
- Không hiển thị form nhập thông tin business.
- Người dùng hoàn toàn không có business (trường hợp hiếm) → trả về màn hình "Tạo business" như tùy chọn.

### 3.3 Business switcher (Frontend)

- **Vị trí:** bottom sidebar hoặc top sidebar — một **avatar + tên business đang chọn**; bấm vào mở dropdown liệt kê **tất cả business user thuộc về** (business tự tạo + business được mời tham gia team), kèm vai trò của user trong từng business.
- Chọn 1 business → đổi `activeBusinessId`, load lại tài nguyên (kênh/brand/nội dung) của business đó.
- `activeBusinessId` lưu trong store + gửi theo header `X-Business-Id` cho mọi request kênh/nội dung/thương hiệu.

### 3.4 Kết nối kênh vào business

1. User có `connectChannel` bấm kết nối → xác thực OAuth/QR → tạo/lấy lại `ChannelAccount` (`userId = user.id`).
2. Tạo `businessChannel(businessId, accountId, addedBy)` → kênh xuất hiện trong business hiện tại.
3. Gắn vào business khác → chỉ cần thêm 1 dòng `businessChannel`.

### 3.5 Phân quyền chi tiết theo nền tảng

- Màn hình "Team / Quyền" của business.
- Mỗi member: role + `permissions` (read/edit/delete/publish/connectChannel + `platforms` + `channelOverrides`).
- Ví dụ: member "sửa" nhưng `platforms:['TIKTOK','FACEBOOK']` → chỉ sửa được trên TikTok/Facebook; nền tảng khác = read.

### 3.6 Mời thành viên bằng email

1. `POST /businesses/:id/invites` (`{email, role, permissions}`) → tạo `businessInvite`, gen token, **gửi link lời mời tới email của người được mời** (chứa token).
2. Người nhận bấm link:
   - Đã đăng nhập bằng email trùng khớp → tạo `businessMember(role, permissions, status=ACTIVE)`.
   - **Chưa có tài khoản** → mở trang tạo tài khoản (email được điền sẵn, phải đăng nhập đúng email đó); sau khi đăng ký → tạo luôn `businessMember` + auto-join business.
3. Hết hạn / thu hồi: `expiresAt` / `POST .../invites/:id/revoke`.

### 3.7 Gắn thẻ tác giả

- Mọi create/update/publish ghi `actorId`/`actorName` = member đang thao tác (từ `token.id`).
- UI hiển thị badge "Đăng bởi: Tên" trên bài/bản nháp/lịch.

---

## 4. Bảo mật & phân quyền (ưu tiên cao nhất)

### 4.1 `BusinessAccessGuard` (mới)

Thay mọi check `userId` cũ bằng guard chung:

```
@BusinessScoped()                       // yêu cầu header X-Business-Id hợp lệ
@RequireBusinessPermission('edit')      // gate theo PermissionMatrix
```

Logic:
1. Đọc `X-Business-Id`.
2. Tra `businessMember(businessId, userId)` — không tồn tại → 403.
3. Với action cần quyền, check PermissionMatrix (OWNER/ADMIN ưu tiên theo role).
4. Scope mọi truy vấn theo `businessId` (qua `businessChannel` / field `businessId`).

### 4.2 Quy tắc kênh & token

- **Danh sách kênh của business** = join `businessChannel`.
- **Sửa/xóa/đăng trên 1 kênh:** check `permissions.edit/delete/publish` (+ `platforms` + `channelOverrides`).
- **Quản lý kênh (kết nối/ngắt):** yêu cầu `connectChannel`; MEMBER chỉ quản lý kênh do chính họ (`userId === user.id` hoặc `addedBy`), ADMIN quản lý mọi kênh của business.
- **Token/credential:** KHÔNG trả `access_token`/refresh qua shared API. Chỉ `userId` (owner của kênh) mới đổi trạng thái/credential. Member chỉ thao tác qua controller.

### 4.3 Thống kê & publish theo binding

- Mọi truy vấn thống kê join theo `(businessId ↔ businessChannel.accountId)`, không theo `userId` (tránh gộp nhầm kênh dùng chung).

---

## 5. Migration dữ liệu hiện có (script, idempotent)

1. Mỗi user → tạo `business` default (tên từ nickname), `ownerUserId=userId`, `isDefault=true`.
2. Tạo `businessMember(role=OWNER, status=ACTIVE)`.
3. `account.where(userId)` → `businessChannel(defaultBusinessId, accountId, addedBy=userId)`.
4. `brand.where(userId)` → `businessId = defaultBusinessId`.
5. `publishRecord/material/media.where(userId)` → `businessId=default`, `actorId=userId`, `actorName=nickname`.
6. Chạy theo từng lô, trong transaction, idempotent.

---

## 6. Phân mảnh (Phases)

| Phase | Nội dung | Đầu ra |
|-------|----------|--------|
| **A** | Data model: `business/businessMember/businessChannel/businessInvite`; thêm field businessId/actorId; tự tạo business default khi đăng ký; business switcher (UI) | Khung đa business |
| **B** | `BusinessAccessGuard` + scope theo business trên toàn bộ endpoints kênh/nội dung/thương hiệu/publish | Bảo mật xuyên suốt |
| **C** | Team: invite email, accept/revoke/expire | Mời thành viên |
| **D** | Phân quyền fine-grained (PermissionMatrix, platforms, channelOverrides) | Quyền chi tiết |
| **E** | Attribution: actorId/actorName, badge tác giả, audit log | Gắn thẻ & truy vết |
| **F** | Loại bỏ login SĐT, chỉ email/Google | Auth rút gọn |
| **G** | Migration + soft-delete/archive + hardening | Chuyển đổi an toàn |

Thứ tự: A → B (bảo mật) → C → D → E → F → G.

---

## 7. Lỗ hổng & cách khắc phục (đã xử)

| # | Lỗ hổng | Khắc phục |
|---|---------|-----------|
| 1 | Identity kênh global → dùng chung qua binding | `businessChannel` nhiều-nhiều, `ChannelAccount` thuộc user |
| 2 | Mời email không map → user | Login email/Google (§0-5) ⇒ email luôn resolve được; giữ PENDING cho user chưa đăng nhập |
| 3 | Lộ token khi shared read | Không trả credential khi không phải owner kênh |
| 4 | Thống kê gộp nhầm kênh dùng chung | Scope theo business qua binding |
| 5 | Nhiều owner → chủ quyền mơ hồ | 1 OWNER + role ADMIN do owner cấp |
| 6 | Member rời → bài của họ | Giữ thuộc business; `actorId` chỉ truy vết |
| 7 | Xóa member cuối / xóa business | Soft-delete + archive 30 ngày; chặn owner duy nhất rời trừ khi transfer/đóng business |
| 8 | Quyền đổi giữa chừng đăng bài | Verify permission tại thời điểm publish & trước khi xóa |
| 9 | Audit | Bảng audit log (actor, action, entity, businessId, ts) ở Phase E |

---

## 8. Quyết định bổ sung (đã chốt)

1. **Mời email chưa có tài khoản:** gửi link lời mời tới email; người nhận tạo tài khoản bằng đúng email đó rồi auto-join business (§0-10, §3.6).
2. **transfer-owner:** OWNER duy nhất chuyển chủ quyền cho 1 ADMIN; OWNER cũ tự hạ xuống ADMIN, không bị mất quyền truy cập (§0-11, §3.1).
3. **Xóa business:** giữ ẩn **vĩnh viễn**, không purge sau 30 ngày (§0-12, §2.1 note).

> ✅ **Thiết kế đóng (DESIGN LOCKED).** Không còn câu hỏi mở. Bước tiếp theo: bắt tay vào Phase A.