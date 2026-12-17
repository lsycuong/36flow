import template from 'art-template'
import { ResponseCode } from '../enums'

export type Locale = 'en-US' | 'vi-VN'

// Messages can be strings or pre-compiled template functions
type MessageValue = string | ((data: unknown) => string)
export const messages: Record<ResponseCode, Record<Locale, MessageValue>> = {
  [ResponseCode.Success]: {
    'en-US': 'Success',
    'vi-VN': 'Thành công',
  },

  // 10000 (common)
  [ResponseCode.ValidationFailed]: {
    'en-US': 'Validation failed',
    'vi-VN': 'Xác thực tham số thất bại',
  },
  [ResponseCode.DevOnlyEndpoint]: {
    'en-US': 'This endpoint is only available in development environment',
    'vi-VN': 'Chỉ khả dụng trong môi trường phát triển',
  },

  // 10100 (s3)
  [ResponseCode.S3DownloadFileFailed]: {
    'en-US': 'Failed to download file from S3',
    'vi-VN': 'Tải tệp từ S3 thất bại',
  },
  [ResponseCode.S3UploadFailed]: {
    'en-US': 'Failed to upload file to S3',
    'vi-VN': 'Tải tệp lên S3 thất bại',
  },
  [ResponseCode.InvalidGcsUri]: {
    'en-US': 'Invalid GCS URI format',
    'vi-VN': 'Định dạng GCS URI không hợp lệ',
  },
  [ResponseCode.ConfigEditorUnsupportedFormat]: {
    'en-US': 'Unsupported config file format',
    'vi-VN': 'Định dạng tệp cấu hình không được hỗ trợ',
  },
  [ResponseCode.ConfigEditorParseFailed]: {
    'en-US': 'Failed to parse config file',
    'vi-VN': 'Phân tích tệp cấu hình thất bại',
  },
  [ResponseCode.ConfigEditorValidationFailed]: {
    'en-US': 'Config validation failed',
    'vi-VN': 'Xác thực cấu hình thất bại',
  },
  [ResponseCode.ConfigEditorReadFailed]: {
    'en-US': 'Failed to read config file',
    'vi-VN': 'Đọc tệp cấu hình thất bại',
  },
  [ResponseCode.ConfigEditorWriteFailed]: {
    'en-US': 'Failed to write config file',
    'vi-VN': 'Ghi tệp cấu hình thất bại',
  },
  [ResponseCode.ConfigEditorConfigPathMissing]: {
    'en-US': 'Config path is missing',
    'vi-VN': 'Thiếu đường dẫn tệp cấu hình',
  },
  [ResponseCode.ConfigEditorPm2Unavailable]: {
    'en-US': 'PM2 is not available',
    'vi-VN': 'PM2 không khả dụng',
  },
  [ResponseCode.ConfigEditorRestartFailed]: {
    'en-US': 'Failed to restart service with PM2',
    'vi-VN': 'Khởi động lại dịch vụ PM2 thất bại',
  },

  // 12000 (user)
  [ResponseCode.UserNotFound]: {
    'en-US': 'User not found',
    'vi-VN': 'Không tìm thấy người dùng',
  },
  [ResponseCode.UserStorageExceeded]: {
    'en-US': 'User storage exceeded',
    'vi-VN': 'Bộ nhớ người dùng vượt giới hạn',
  },
  [ResponseCode.UserStatusError]: {
    'en-US': 'User status error',
    'vi-VN': 'Trạng thái người dùng lỗi',
  },

  // 12100 (business)
  [ResponseCode.BusinessNotFound]: {
    'en-US': 'Business not found',
    'vi-VN': 'Không tìm thấy doanh nghiệp',
  },
  [ResponseCode.BusinessMemberNotFound]: {
    'en-US': 'Business member not found',
    'vi-VN': 'Không tìm thấy thành viên doanh nghiệp',
  },
  [ResponseCode.BusinessMemberNotOwner]: {
    'en-US': 'You do not have permission to operate this business',
    'vi-VN': 'Bạn không có quyền thao tác trên doanh nghiệp này',
  },
  [ResponseCode.DefaultBusinessDeleteNotAllowed]: {
    'en-US': 'Default business cannot be deleted',
    'vi-VN': 'Doanh nghiệp mặc định không thể xóa',
  },
  [ResponseCode.BusinessCreateFailed]: {
    'en-US': 'Failed to create business',
    'vi-VN': 'Tạo doanh nghiệp thất bại',
  },
  [ResponseCode.BusinessInviteNotFound]: {
    'en-US': 'Invite not found',
    'vi-VN': 'Không tìm thấy lời mời',
  },
  [ResponseCode.BusinessInviteExpired]: {
    'en-US': 'Invite has expired',
    'vi-VN': 'Lời mời đã hết hạn',
  },
  [ResponseCode.BusinessInviteAlreadyPending]: {
    'en-US': 'An active invite already exists for this email',
    'vi-VN': 'Đã tồn tại lời mời hợp lệ cho email này',
  },
  [ResponseCode.BusinessInviteAcceptFailed]: {
    'en-US': 'Failed to accept invite',
    'vi-VN': 'Chấp nhận lời mời thất bại',
  },

  // 12300 (ai)
  [ResponseCode.InvalidModel]: {
    'en-US': 'Invalid AI model',
    'vi-VN': 'Mô hình AI không hợp lệ',
  },
  [ResponseCode.AiCallFailed]: {
    'en-US': template.compile('AI call failed: {{error}}'),
    'vi-VN': template.compile('Lỗi gọi AI: {{error}}'),
  },
  [ResponseCode.InvalidAiTaskId]: {
    'en-US': 'Invalid AI task ID',
    'vi-VN': 'ID tác vụ AI không hợp lệ',
  },
  [ResponseCode.AiLogNotFound]: {
    'en-US': 'AI log not found',
    'vi-VN': 'Không tìm thấy nhật ký AI',
  },
  [ResponseCode.DraftGenerationMemoryNotFound]: {
    'en-US': 'Draft generation memory not found',
    'vi-VN': 'Không tìm thấy bộ nhớ tạo bản nháp',
  },
  [ResponseCode.VideoUploadInvalidInput]: {
    'en-US': 'Invalid video input type',
    'vi-VN': 'Loại đầu vào video không hợp lệ',
  },
  [ResponseCode.VideoUploadJobIdNotFound]: {
    'en-US': 'Failed to get upload job ID',
    'vi-VN': 'Lấy ID tác vụ tải lên thất bại',
  },
  [ResponseCode.VideoUploadTaskInfoNotFound]: {
    'en-US': 'Failed to get upload task information',
    'vi-VN': 'Lấy thông tin tác vụ tải lên thất bại',
  },
  [ResponseCode.VideoUploadVidNotFound]: {
    'en-US': 'Failed to get video ID from upload result',
    'vi-VN': 'Lấy ID video từ kết quả tải lên thất bại',
  },
  [ResponseCode.VideoUploadFailed]: {
    'en-US': 'Video upload task failed',
    'vi-VN': 'Tác vụ tải lên video thất bại',
  },

  // 12600 (account)
  [ResponseCode.AccountNotFound]: {
    'en-US': 'Account not found',
    'vi-VN': 'Không tìm thấy tài khoản',
  },
  [ResponseCode.AccountGroupNotFound]: {
    'en-US': 'Account group not found',
    'vi-VN': 'Không tìm thấy nhóm tài khoản',
  },
  [ResponseCode.AccountStatisticsNotFound]: {
    'en-US': 'Account statistics not found',
    'vi-VN': 'Tài khoản không tồn tại',
  },
  [ResponseCode.AccountGroupCountryCodeInvalid]: {
    'en-US': 'Account group country code invalid',
    'vi-VN': 'Mã quốc gia nhóm tài khoản không hợp lệ',
  },
  [ResponseCode.AccountCreateFailed]: {
    'en-US': 'Account create failed',
    'vi-VN': 'Tạo tài khoản thất bại',
  },
  [ResponseCode.AccountRefreshTooFrequent]: {
    'en-US': 'Statistics refresh too frequent, please try again after 10 minutes',
    'vi-VN': 'Làm mới quá thường xuyên, vui lòng thử lại sau 10 phút',
  },
  [ResponseCode.AccountRefreshNotSupported]: {
    'en-US': 'This platform does not support manual statistics refresh',
    'vi-VN': 'Nền tảng này chưa hỗ trợ làm mới thống kê thủ công',
  },

  // 12700 (media)
  [ResponseCode.MediaNotFound]: {
    'en-US': 'Media not found',
    'vi-VN': 'Không tìm thấy tệp phương tiện',
  },
  [ResponseCode.MediaGroupNotFound]: {
    'en-US': 'Media group not found',
    'vi-VN': 'Không tìm thấy nhóm phương tiện',
  },
  [ResponseCode.MediaGroupDefaultNotAllowed]: {
    'en-US': 'Default media group cannot be deleted',
    'vi-VN': 'Nhóm phương tiện mặc định không thể xóa',
  },

  // 12750 (assets)
  [ResponseCode.AssetNotFound]: {
    'en-US': 'Asset not found',
    'vi-VN': 'Không tìm thấy tài nguyên',
  },
  [ResponseCode.AssetUploadFailed]: {
    'en-US': 'Failed to upload asset',
    'vi-VN': 'Tải tài nguyên lên thất bại',
  },
  [ResponseCode.AssetTooLarge]: {
    'en-US': 'Asset too large',
    'vi-VN': 'Tài nguyên quá lớn',
  },

  // 12800 (material)
  [ResponseCode.MaterialNotFound]: {
    'en-US': 'Material not found',
    'vi-VN': 'Không tìm thấy tư liệu',
  },
  [ResponseCode.MaterialGroupNotFound]: {
    'en-US': 'Material group not found',
    'vi-VN': 'Không tìm thấy nhóm tư liệu',
  },
  [ResponseCode.MaterialGroupDefaultNotAllowed]: {
    'en-US': 'Default material group cannot be deleted',
    'vi-VN': 'Nhóm tư liệu mặc định không thể xóa',
  },
  // 12900 (content/material)
  [ResponseCode.MaterialGroupEmpty]: {
    'en-US': 'Material group cannot be empty',
    'vi-VN': 'Nhóm tư liệu không thể trống',
  },
  [ResponseCode.MaterialGroupTypeError]: {
    'en-US': 'Material group type error',
    'vi-VN': 'Sai loại nhóm tư liệu',
  },
  [ResponseCode.MediaGroupTypeNotSupported]: {
    'en-US': 'Media group type not supported',
    'vi-VN': 'Chưa hỗ trợ loại tư liệu này',
  },
  [ResponseCode.GroupInfoNotFound]: {
    'en-US': 'Group information not found',
    'vi-VN': 'Không tồn tại thông tin nhóm',
  },

  // 13200 (admin-operation)
  [ResponseCode.AdminOperationPasswordError]: {
    'en-US': 'Incorrect operation password',
    'vi-VN': 'Sai mật khẩu thao tác',
  },

  // 15000 (channel/publish)
  [ResponseCode.PublishRecordNotFound]: {
    'en-US': template.compile('publish record with flowId {{flowId}} not found.'),
    'vi-VN': template.compile('Không tìm thấy bản ghi đăng với flowId {{flowId}}'),
  },
  [ResponseCode.PublishTaskAlreadyPublishing]: {
    'en-US': 'Publish task is already publishing',
    'vi-VN': 'Tác vụ đăng đang thực hiện',
  },
  [ResponseCode.PublishTaskAlreadyCompleted]: {
    'en-US': 'Publish task is already completed',
    'vi-VN': 'Tác vụ đăng đã hoàn thành',
  },
  [ResponseCode.ChannelAccountNotAuthorized]: {
    'en-US': 'Account is not authorized. Please re-authorize the account.',
    'vi-VN': 'Tài khoản chưa được ủy quyền, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelAuthorizationExpired]: {
    'en-US': 'Authorization expired. Please re-authorize the account.',
    'vi-VN': 'Ủy quyền đã hết hạn, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelAccountInfoFailed]: {
    'en-US': 'Failed to get account information',
    'vi-VN': 'Lấy thông tin tài khoản thất bại',
  },
  [ResponseCode.PublishTaskNotFound]: {
    'en-US': 'Publish task not found',
    'vi-VN': 'Không tìm thấy tác vụ',
  },
  [ResponseCode.ChannelCredentialNotFound]: {
    'en-US': 'Account credential not found. Please re-authorize the account.',
    'vi-VN': 'Không có chứng chỉ ủy quyền tài khoản, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelRefreshTokenNotFound]: {
    'en-US': 'Refresh token not found. Please re-authorize the account.',
    'vi-VN': 'Không có refresh token, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelRefreshTokenExpired]: {
    'en-US': 'Refresh token expired. Please re-authorize the account.',
    'vi-VN': 'Refresh token đã hết hạn, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelRefreshTokenFailed]: {
    'en-US': 'Failed to refresh authorization. Please re-authorize the account.',
    'vi-VN': 'Làm mới ủy quyền thất bại, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelAccessTokenFailed]: {
    'en-US': 'Failed to get access token. Please re-authorize the account.',
    'vi-VN': 'Lấy access token thất bại, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelPlatformTokenNotFound]: {
    'en-US': 'Platform authorization token not found. Please re-authorize the account.',
    'vi-VN': 'Không có token ủy quyền nền tảng, vui lòng ủy quyền lại.',
  },
  [ResponseCode.ChannelAuthTaskFailed]: {
    'en-US': 'Failed to create authorization task',
    'vi-VN': 'Tạo tác vụ ủy quyền thất bại',
  },
  [ResponseCode.ChannelAuthorizationFailed]: {
    'en-US': 'Authorization permission denied',
    'vi-VN': 'Quyền ủy quyền không đủ',
  },
  [ResponseCode.ChannelNoAccountsFound]: {
    'en-US': 'No accounts found',
    'vi-VN': 'Không tìm thấy tài khoản',
  },
  [ResponseCode.PublishServiceNotFound]: {
    'en-US': 'publish service for {{publishTask.accountType}} not found',
    'vi-VN': 'Không tìm thấy dịch vụ đăng cho {{publishTask.accountType}}',
  },
  [ResponseCode.PublishTaskFailed]: {
    'en-US': 'task publish failed, accountType: {{accountType}}',
    'vi-VN': 'Đăng tác vụ thất bại, accountType: {{accountType}}',
  },
  [ResponseCode.PublishTaskInProgress]: {
    'en-US': 'Task is in progress and cannot be deleted',
    'vi-VN': 'Tác vụ đang thực hiện, không thể xóa',
  },
  [ResponseCode.PublishTaskStatusInvalid]: {
    'en-US': 'Task has been published or is in progress',
    'vi-VN': 'Tác vụ đã đăng hoặc đang thực hiện',
  },
  [ResponseCode.PublishTimeInvalid]: {
    'en-US': 'Publish time cannot be in the past',
    'vi-VN': 'Thời gian đăng không thể sớm hơn hiện tại',
  },
  [ResponseCode.EngagementTaskInProgress]: {
    'en-US': 'Reply task for this post is already in progress',
    'vi-VN': 'Tác vụ trả lời bài đăng này đang thực hiện',
  },
  [ResponseCode.ChannelAccountNotFound]: {
    'en-US': 'Account not found',
    'vi-VN': 'Tài khoản không tồn tại',
  },
  [ResponseCode.InteractAccountTypeNotSupported]: {
    'en-US': 'Account type not supported for interaction',
    'vi-VN': 'Chưa hỗ trợ loại tài khoản này',
  },
  [ResponseCode.InteractRecordNotFound]: {
    'en-US': 'Publish record not found',
    'vi-VN': 'Không tìm thấy bản ghi đăng',
  },
  [ResponseCode.ChannelAccountCreateNotSupported]: {
    'en-US': 'This platform does not support account creation via this endpoint',
    'vi-VN': 'Nền tảng này chưa hỗ trợ tạo tài khoản qua giao diện này',
  },
  [ResponseCode.ChannelAccountAlreadyConnectedToAnotherUser]: {
    'en-US': 'This channel account is already connected to another user',
    'vi-VN': 'Tài khoản kênh này đã liên kết với người dùng khác',
  },
  [ResponseCode.DataCubeAccountTypeNotSupported]: {
    'en-US': 'Account type not supported for data cube',
    'vi-VN': 'Chưa hỗ trợ loại tài khoản này',
  },
  [ResponseCode.ChannelPublishTaskAlreadyExists]: {
    'en-US': template.compile('publish task with flowId {{flowId}} already exists'),
    'vi-VN': template.compile('Tác vụ đăng với flowId {{flowId}} đã tồn tại'),
  },
  [ResponseCode.PublishTaskNotPublished]: {
    'en-US': 'Publish task not published',
    'vi-VN': 'Tác vụ đăng chưa được đăng',
  },
  [ResponseCode.PublishTaskAlreadyUpdating]: {
    'en-US': 'Publish task is already updating',
    'vi-VN': 'Tác vụ đăng đang cập nhật',
  },
  [ResponseCode.PlatformNotSupported]: {
    'en-US': 'Platform not supported for update published post',
    'vi-VN': 'Chưa hỗ trợ nền tảng này',
  },
  [ResponseCode.PostCategoryNotSupported]: {
    'en-US': 'Post category not supported for update published post',
    'vi-VN': 'Chưa hỗ trợ loại bài đăng này',
  },
  [ResponseCode.PublishTaskAlreadyWaitingForUpdate]: {
    'en-US': 'Publish task is already waiting for update',
    'vi-VN': 'Tác vụ đăng đang chờ cập nhật',
  },
  [ResponseCode.PublishTaskUpdateFailed]: {
    'en-US': 'Failed to update publish task',
    'vi-VN': 'Cập nhật tác vụ đăng thất bại',
  },
  [ResponseCode.DeletePostFailed]: {
    'en-US': 'Failed to delete post',
    'vi-VN': 'Xóa tác phẩm thất bại',
  },
  [ResponseCode.PublishTaskInvalid]: {
    'en-US': 'Publish task invalid',
    'vi-VN': 'Tác vụ đăng không hợp lệ',
  },
  [ResponseCode.InvalidWorkLink]: {
    'en-US': 'Invalid work link',
    'vi-VN': 'Liên kết tác phẩm không hợp lệ',
  },
  [ResponseCode.WorkNotBelongToAccount]: {
    'en-US': 'The work does not belong to this account',
    'vi-VN': 'Tác phẩm này không thuộc tài khoản này',
  },
  [ResponseCode.PublishResourceUnavailable]: {
    'en-US': template.compile('Publish resource is not accessible: {{url}} (status: {{status}})'),
    'vi-VN': template.compile('Không thể truy cập tài nguyên đăng: {{url}} (trạng thái: {{status}})'),
  },
  [ResponseCode.ChannelAuthSessionInvalid]: {
    'en-US': 'Invalid or expired authorization session',
    'vi-VN': 'Phiên ủy quyền không hợp lệ hoặc đã hết hạn',
  },
  [ResponseCode.ChannelAuthPlatformMismatch]: {
    'en-US': 'Authorization platform does not match',
    'vi-VN': 'Nền tảng ủy quyền không khớp',
  },
  [ResponseCode.ChannelAuthSessionCompleted]: {
    'en-US': 'Authorization session has already been completed',
    'vi-VN': 'Phiên ủy quyền đã hoàn thành',
  },
  [ResponseCode.ChannelAuthCsrfInvalid]: {
    'en-US': 'Invalid authorization security token',
    'vi-VN': 'Token bảo mật ủy quyền không hợp lệ',
  },
  [ResponseCode.ChannelAuthSelectableAccountsNotFound]: {
    'en-US': 'No selectable accounts found',
    'vi-VN': 'Không tìm thấy tài khoản có thể chọn',
  },
  [ResponseCode.ChannelAuthSelectionRequired]: {
    'en-US': 'Select at least one account to continue',
    'vi-VN': 'Vui lòng chọn ít nhất một tài khoản để tiếp tục',
  },
  [ResponseCode.ChannelAuthSelectedAccountUnavailable]: {
    'en-US': 'Selected account is not available in this authorization session',
    'vi-VN': 'Tài khoản đã chọn không thuộc phiên ủy quyền hiện tại',
  },
  [ResponseCode.ChannelAuthCodeMissing]: {
    'en-US': 'Authorization code is missing',
    'vi-VN': 'Thiếu mã ủy quyền',
  },
  [ResponseCode.ChannelAuthRefreshTokenMissing]: {
    'en-US': 'Refresh token is missing',
    'vi-VN': 'Thiếu refresh token',
  },
  [ResponseCode.ChannelAuthPlatformUidMissing]: {
    'en-US': 'Platform user ID is missing',
    'vi-VN': 'Thiếu ID người dùng nền tảng',
  },
  [ResponseCode.ChannelAuthAccountAccessRevoked]: {
    'en-US': 'Account access has been revoked',
    'vi-VN': 'Quyền truy cập tài khoản đã hết hiệu lực',
  },
  [ResponseCode.ChannelAuthCodeOrStateMissing]: {
    'en-US': 'Authorization code or state is missing',
    'vi-VN': 'Thiếu mã ủy quyền hoặc state',
  },
  [ResponseCode.ChannelOAuthIdentityAlreadyConnectedToAnotherUser]: {
    'en-US': 'This OAuth identity is already connected to another user',
    'vi-VN': 'Danh tính OAuth này đã liên kết với người dùng khác',
  },
  [ResponseCode.ChannelOAuthUserAlreadyConnectedToAnotherIdentity]: {
    'en-US': 'Current user has already connected another OAuth identity for this platform',
    'vi-VN': 'Người dùng hiện tại đã liên kết danh tính OAuth khác cho nền tảng này',
  },
  [ResponseCode.PublishFlowNotFound]: {
    'en-US': 'Publish flow not found',
    'vi-VN': 'Không tìm thấy quy trình đăng',
  },
  [ResponseCode.ChannelPublishValidationFailed]: {
    'en-US': 'Publish content validation failed',
    'vi-VN': 'Xác thực nội dung đăng thất bại',
  },
  [ResponseCode.ChannelPublishDuplicateItem]: {
    'en-US': template.compile('Duplicate publish item for {{platform}} account {{accountId}}'),
    'vi-VN': template.compile('Trùng mục đăng cho tài khoản {{accountId}} nền tảng {{platform}}'),
  },
  [ResponseCode.ChannelPublishMixedRelayAndLocalAccounts]: {
    'en-US': 'Cannot mix relay and local accounts in one publish flow',
    'vi-VN': 'Không thể trộn tài khoản relay và tài khoản local trong cùng quy trình đăng',
  },
  [ResponseCode.ChannelPublishQueueRemoveFailed]: {
    'en-US': 'Failed to remove publish task from queue',
    'vi-VN': 'Xóa tác vụ đăng khỏi hàng đợi thất bại',
  },
  [ResponseCode.ChannelPublishPlatformCancelFailed]: {
    'en-US': 'Failed to cancel publish task on platform',
    'vi-VN': 'Hủy tác vụ đăng phía nền tảng thất bại',
  },
  [ResponseCode.ChannelPublishCancelNotSupported]: {
    'en-US': 'This platform does not support canceling scheduled publish tasks',
    'vi-VN': 'Nền tảng này không hỗ trợ hủy tác vụ đăng đã lên lịch',
  },
  [ResponseCode.ChannelPublishQueueFailed]: {
    'en-US': 'Failed to queue publish task',
    'vi-VN': 'Đưa tác vụ đăng vào hàng đợi thất bại',
  },
  [ResponseCode.ChannelPublishTimeUpdateNotAllowed]: {
    'en-US': 'Publish time cannot be updated for this task status',
    'vi-VN': 'Trạng thái tác vụ hiện tại không cho phép thay đổi thời gian đăng',
  },
  [ResponseCode.ChannelPublishNowNotAllowed]: {
    'en-US': 'This task status cannot be published now',
    'vi-VN': 'Trạng thái tác vụ hiện tại không cho phép đăng ngay',
  },
  [ResponseCode.ChannelPublishUpdateNotAllowed]: {
    'en-US': 'This task status cannot be updated',
    'vi-VN': 'Trạng thái tác vụ hiện tại không cho phép cập nhật',
  },
  [ResponseCode.ChannelPublishPlatformWorkIdMissing]: {
    'en-US': 'Platform work ID is missing',
    'vi-VN': 'Thiếu ID tác phẩm nền tảng',
  },
  [ResponseCode.ChannelPublishUpdateNotSupported]: {
    'en-US': 'This platform does not support updating published posts',
    'vi-VN': 'Nền tảng này không hỗ trợ cập nhật tác phẩm đã đăng',
  },
  [ResponseCode.ChannelPublishPlatformNotSupported]: {
    'en-US': 'This platform does not support publishing',
    'vi-VN': 'Nền tảng này không hỗ trợ đăng',
  },
  [ResponseCode.ChannelPublishPlatformStatusFailed]: {
    'en-US': template.compile('Platform publish failed with status {{status}}'),
    'vi-VN': template.compile('Đăng lên nền tảng thất bại, mã trạng thái: {{status}}'),
  },
  [ResponseCode.ChannelPublishRetryNotAllowed]: {
    'en-US': 'This publish task cannot be retried',
    'vi-VN': 'Tác vụ đăng hiện tại không cho phép thử lại',
  },
  [ResponseCode.ChannelWebhookNotSupported]: {
    'en-US': 'This platform does not support webhooks',
    'vi-VN': 'Nền tảng này không hỗ trợ webhook',
  },
  [ResponseCode.ChannelWebhookChallengeNotSupported]: {
    'en-US': 'This platform does not support webhook challenge',
    'vi-VN': 'Nền tảng này không hỗ trợ yêu cầu xác thực webhook',
  },
  [ResponseCode.ChannelWebhookInvalidSignature]: {
    'en-US': 'Invalid webhook signature',
    'vi-VN': 'Chữ ký webhook không hợp lệ',
  },
  [ResponseCode.ChannelWebhookInvalidVerifyToken]: {
    'en-US': 'Invalid webhook verify token',
    'vi-VN': 'Webhook verify token không hợp lệ',
  },
  [ResponseCode.ChannelWebhookChallengeCodeMissing]: {
    'en-US': 'Webhook challenge code is missing',
    'vi-VN': 'Thiếu mã challenge webhook',
  },
  [ResponseCode.ChannelWebhookPublishFailed]: {
    'en-US': template.compile('Publish failed by {{platform}} webhook'),
    'vi-VN': template.compile('Đăng qua webhook {{platform}} thất bại'),
  },
  [ResponseCode.ChannelPlatformApiFailed]: {
    'en-US': template.compile('{{platform}} platform API request failed'),
    'vi-VN': template.compile('Yêu cầu API nền tảng {{platform}} thất bại'),
  },
  [ResponseCode.ChannelPlatformServiceUnavailable]: {
    'en-US': template.compile('{{platform}} platform service is temporarily unavailable, please try again later'),
    'vi-VN': template.compile('Dịch vụ nền tảng {{platform}} đang gặp sự cố, vui lòng thử lại sau'),
  },
  [ResponseCode.ChannelPlatformRateLimited]: {
    'en-US': template.compile('{{platform}} platform API rate limit reached'),
    'vi-VN': template.compile('API nền tảng {{platform}} đạt giới hạn tần suất'),
  },
  [ResponseCode.ChannelPlatformResponseInvalid]: {
    'en-US': template.compile('{{platform}} platform API returned an invalid response'),
    'vi-VN': template.compile('API nền tảng {{platform}} trả về dữ liệu không hợp lệ'),
  },
  [ResponseCode.ChannelPlatformMediaUnsupported]: {
    'en-US': template.compile('{{platform}} does not support this media'),
    'vi-VN': template.compile('{{platform}} không hỗ trợ phương tiện này'),
  },
  [ResponseCode.ChannelPlatformMediaProcessingFailed]: {
    'en-US': template.compile('{{platform}} media processing failed'),
    'vi-VN': template.compile('Xử lý phương tiện {{platform}} thất bại'),
  },
  [ResponseCode.ChannelPlatformMediaProcessingTimeout]: {
    'en-US': template.compile('{{platform}} media processing timed out'),
    'vi-VN': template.compile('Xử lý phương tiện {{platform}} quá thời gian'),
  },
  [ResponseCode.ChannelPlatformAccountMissing]: {
    'en-US': template.compile('{{platform}} account information is missing'),
    'vi-VN': template.compile('Thiếu thông tin tài khoản {{platform}}'),
  },
  [ResponseCode.ChannelPlatformPublishOptionMissing]: {
    'en-US': template.compile('{{platform}} publish option is missing'),
    'vi-VN': template.compile('Thiếu tùy chọn đăng {{platform}}'),
  },
  [ResponseCode.ChannelPlatformPermissionMissing]: {
    'en-US': template.compile('{{platform}} account permission is missing'),
    'vi-VN': template.compile('Tài khoản {{platform}} thiếu quyền cần thiết'),
  },
  [ResponseCode.ChannelPlatformWorkNotFound]: {
    'en-US': template.compile('{{platform}} work was not found'),
    'vi-VN': template.compile('Không tìm thấy tác phẩm {{platform}}'),
  },
  [ResponseCode.ChannelPlatformOperationNotSupported]: {
    'en-US': template.compile('{{platform}} does not support this operation'),
    'vi-VN': template.compile('{{platform}} không hỗ trợ thao tác này'),
  },
  [ResponseCode.ChannelPaginationModeNotSupported]: {
    'en-US': template.compile('{{platform}} does not support this pagination mode'),
    'vi-VN': template.compile('{{platform}} không hỗ trợ chế độ phân trang này'),
  },
  [ResponseCode.ChannelPaginationLimitExceeded]: {
    'en-US': template.compile('{{platform}} pagination limit exceeds the maximum'),
    'vi-VN': template.compile('Số trang phân trang {{platform}} vượt giới hạn tối đa'),
  },
  [ResponseCode.ChannelPaginationPageSizeExceeded]: {
    'en-US': template.compile('{{platform}} pagination page size exceeds the maximum'),
    'vi-VN': template.compile('Kích thước trang {{platform}} vượt giới hạn tối đa'),
  },
  [ResponseCode.ChannelPaginationDirectionNotSupported]: {
    'en-US': template.compile('{{platform}} does not support this pagination direction'),
    'vi-VN': template.compile('{{platform}} không hỗ trợ hướng phân trang này'),
  },
  [ResponseCode.ChannelPublishPermalinkMissing]: {
    'en-US': 'Published work permalink is missing',
    'vi-VN': 'Thiếu liên kết tác phẩm đã đăng',
  },
  [ResponseCode.ChannelAccountCreateRequiredFieldMissing]: {
    'en-US': 'Required channel account creation field is missing',
    'vi-VN': 'Thiếu trường bắt buộc khi tạo tài khoản kênh',
  },

  // 15100 (short-link)
  [ResponseCode.ShortLinkNotFound]: {
    'en-US': 'Short link not found',
    'vi-VN': 'Liên kết rút gọn không tồn tại',
  },
  [ResponseCode.ShortLinkExpired]: {
    'en-US': 'Short link has expired',
    'vi-VN': 'Liên kết rút gọn đã hết hạn',
  },

  // 16000 (channel/work)
  [ResponseCode.WorkDetailNotFound]: {
    'en-US': 'Work detail not found',
    'vi-VN': 'Không thể lấy chi tiết tác phẩm',
  },
  [ResponseCode.AccountAuthRequired]: {
    'en-US': 'This platform requires account authorization before submission',
    'vi-VN': 'Nền tảng này yêu cầu ủy quyền tài khoản trước khi gửi',
  },

  // 18000 (agent)
  [ResponseCode.AgentTaskNotFound]: {
    'en-US': 'Agent task not found',
    'vi-VN': 'Không tìm thấy tác vụ agent',
  },
  [ResponseCode.AgentTaskStatusInvalid]: {
    'en-US': 'Agent task status is invalid',
    'vi-VN': 'Trạng thái tác vụ agent không hợp lệ',
  },
  [ResponseCode.GenerateImagesFailed]: {
    'en-US': 'Failed to generate images',
    'vi-VN': 'Tạo ảnh thất bại',
  },
  [ResponseCode.GenerateVideosFailed]: {
    'en-US': 'Failed to generate videos',
    'vi-VN': 'Tạo video thất bại',
  },
  [ResponseCode.AgentTaskFailed]: {
    'en-US': 'Agent task failed',
    'vi-VN': 'Tác vụ agent thất bại',
  },
  [ResponseCode.DailyTaskQuotaExceeded]: {
    'en-US': 'Daily task quota exceeded',
    'vi-VN': 'Đã vượt hạn mức tác vụ agent hằng ngày',
  },
  [ResponseCode.GenerateContentFailed]: {
    'en-US': 'Failed to generate content',
    'vi-VN': 'Tạo nội dung thất bại',
  },
  [ResponseCode.AgentTaskTimeout]: {
    'en-US': 'Agent task timeout: task has been running for too long without updates',
    'vi-VN': 'Tác vụ agent quá thời gian: tác vụ chạy quá lâu mà không có cập nhật',
  },
  [ResponseCode.AgentTaskNotRunning]: {
    'en-US': 'Agent task is not running',
    'vi-VN': 'Tác vụ agent không ở trạng thái đang chạy',
  },
  [ResponseCode.AgentSessionRecoveryFailed]: {
    'en-US': 'Failed to recover agent session, please try to create a new conversation',
    'vi-VN': 'Khôi phục phiên tác vụ agent thất bại, vui lòng thử tạo hội thoại mới',
  },
  // 18300 (place-draft)
  [ResponseCode.PlaceDraftNotFound]: {
    'en-US': 'Place draft not found',
    'vi-VN': 'Không tìm thấy bản nháp địa điểm',
  },

  // 18400-18405 (campaign)
  [ResponseCode.CampaignNotFound]: {
    'en-US': 'Campaign not found',
    'vi-VN': 'Không tìm thấy chiến dịch',
  },
  [ResponseCode.CampaignStatusInvalid]: {
    'en-US': 'Campaign status is invalid for this operation',
    'vi-VN': 'Trạng thái chiến dịch không cho phép thao tác này',
  },
  [ResponseCode.CampaignCannotLaunch]: {
    'en-US': 'Campaign cannot be launched. Please select at least one channel and review the plan first.',
    'vi-VN': 'Không thể khởi chạy chiến dịch. Vui lòng chọn ít nhất một kênh và xác nhận kế hoạch trước.',
  },
  [ResponseCode.CampaignCannotToggle]: {
    'en-US': 'Draft campaigns cannot be paused or resumed. Launch it first.',
    'vi-VN': 'Chiến dịch nháp không thể tạm dừng hoặc tiếp tục. Hãy khởi chạy trước.',
  },
  [ResponseCode.CampaignPlanFailed]: {
    'en-US': 'AI failed to generate the campaign plan. Please try again later.',
    'vi-VN': 'AI tạm thời không thể tạo kế hoạch chiến dịch. Vui lòng thử lại sau.',
  },
  [ResponseCode.CampaignChannelUnavailable]: {
    'en-US': 'The selected channels are no longer available. Please reconnect them.',
    'vi-VN': 'Kênh đã chọn hiện không khả dụng. Vui lòng ủy quyền lại.',
  },

  // 19000 (api-key / relay)
  [ResponseCode.ApiKeyInvalid]: {
    'en-US': 'Invalid API key',
    'vi-VN': 'API key không hợp lệ',
  },
  [ResponseCode.RelayServerUnavailable]: {
    'en-US': 'Relay server unavailable',
    'vi-VN': 'Máy chủ relay không khả dụng',
  },
}
