import type { Locale } from '@yikart/common'
import type { AxiosError } from 'axios'
import { HttpException, HttpStatus } from '@nestjs/common'
import { getErrorMessage, getLocale } from '@yikart/common'
import { isAxiosError } from 'axios'

interface VolcengineErrorPayload {
  code?: string | number
  message?: string
  param?: string
  type?: string
}

interface VolcengineErrorResponseData {
  error?: VolcengineErrorPayload
}

interface VolcengineExceptionInput {
  operation: string
  httpStatus?: number
  providerCode?: string | number
  providerMessage?: string
  providerType?: string
  providerParam?: string
  requestId?: string
  raw?: unknown
}

type OfficialMessage = Record<Locale, string>

const DEFAULT_MESSAGE: OfficialMessage = {
  'en-US': 'Volcengine request failed',
  'vi-VN': 'Yêu cầu Volcengine thất bại',
}

const OFFICIAL_MESSAGE_BY_CODE: Record<string, OfficialMessage> = {
  'MissingParameter': {
    'en-US': 'The request failed because it is missing one or multiple required parameters.',
    'vi-VN': 'Thiếu một hoặc nhiều tham số bắt buộc, vui lòng tham khảo tài liệu API.',
  },
  'InvalidParameter': {
    'en-US': 'One or more parameters specified in the request are not valid.',
    'vi-VN': 'Một hoặc nhiều tham số trong yêu cầu không hợp lệ, vui lòng tham khảo tài liệu API.',
  },
  'InvalidEndpoint.ClosedEndpoint': {
    'en-US': 'The request targeted an endpoint that is currently closed or temporarily unavailable.',
    'vi-VN': 'Endpoint hiện đang đóng hoặc tạm thời không khả dụng, vui lòng thử lại sau hoặc liên hệ quản trị viên endpoint.',
  },
  'SensitiveContentDetected': {
    'en-US': 'The request failed because the input text may contain sensitive information.',
    'vi-VN': 'Văn bản đầu vào có thể chứa thông tin nhạy cảm, vui lòng sử dụng prompt khác.',
  },
  'SensitiveContentDetected.SevereViolation': {
    'en-US': 'The request failed because the input text may contain severe violation information.',
    'vi-VN': 'Văn bản đầu vào có thể chứa thông tin vi phạm nghiêm trọng, vui lòng sử dụng prompt khác.',
  },
  'SensitiveContentDetected.Violence': {
    'en-US': 'The request failed because the input text may contain violence information.',
    'vi-VN': 'Văn bản đầu vào có thể chứa thông tin liên quan đến hành vi kích động, vui lòng sử dụng prompt khác.',
  },
  'InputTextSensitiveContentDetected': {
    'en-US': 'The request failed because the input text may contain sensitive information.',
    'vi-VN': 'Văn bản đầu vào có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'InputImageSensitiveContentDetected': {
    'en-US': 'The request failed because the input image may contain sensitive information.',
    'vi-VN': 'Ảnh đầu vào có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'InputVideoSensitiveContentDetected': {
    'en-US': 'The request failed because the input video may contain sensitive information.',
    'vi-VN': 'Video đầu vào có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'InputAudioSensitiveContentDetected': {
    'en-US': 'The request failed because the input audio may contain sensitive information.',
    'vi-VN': 'Âm thanh đầu vào có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'OutputTextSensitiveContentDetected': {
    'en-US': 'The request failed because the output may contain sensitive information.',
    'vi-VN': 'Văn bản tạo ra có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung đầu vào và thử lại.',
  },
  'OutputImageSensitiveContentDetected': {
    'en-US': 'The request failed because the output image may contain sensitive information.',
    'vi-VN': 'Ảnh tạo ra có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung đầu vào và thử lại.',
  },
  'OutputVideoSensitiveContentDetected': {
    'en-US': 'The request failed because the output video may contain sensitive information.',
    'vi-VN': 'Video tạo ra có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung đầu vào và thử lại.',
  },
  'OutputAudioSensitiveContentDetected': {
    'en-US': 'The request failed because the output audio may contain sensitive information.',
    'vi-VN': 'Âm thanh tạo ra có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung đầu vào và thử lại.',
  },
  'InputTextSensitiveContentDetected.PolicyViolation': {
    'en-US': 'The request failed because the input text may violate platform rules.',
    'vi-VN': 'Văn bản đầu vào có thể vi phạm quy định nền tảng, vui lòng đổi nội dung và thử lại.',
  },
  'InputImageSensitiveContentDetected.PolicyViolation': {
    'en-US': 'The request failed because the input image may violate platform rules.',
    'vi-VN': 'Ảnh đầu vào có thể vi phạm quy định nền tảng, vui lòng đổi nội dung và thử lại.',
  },
  'InputVideoSensitiveContentDetected.PolicyViolation': {
    'en-US': 'The request failed because the input video may violate platform rules.',
    'vi-VN': 'Video đầu vào có thể vi phạm quy định nền tảng, vui lòng đổi nội dung và thử lại.',
  },
  'InputAudioSensitiveContentDetected.PolicyViolation': {
    'en-US': 'The request failed because the input audio may violate platform rules.',
    'vi-VN': 'Âm thanh đầu vào có thể vi phạm quy định nền tảng, vui lòng đổi nội dung và thử lại.',
  },
  'InputImageSensitiveContentDetected.PrivacyInformation': {
    'en-US': 'The request failed because the input image may contain real person.',
    'vi-VN': 'Ảnh đầu vào có thể chứa hình ảnh người thật, vui lòng đổi nội dung và thử lại.',
  },
  'InputVideoSensitiveContentDetected.PrivacyInformation': {
    'en-US': 'The request failed because the input video may contain real person.',
    'vi-VN': 'Video đầu vào có thể chứa hình ảnh người thật, vui lòng đổi nội dung và thử lại.',
  },
  'InputTextRiskDetection': {
    'en-US': 'The request could not be processed because the input text includes sensitive content that violates ContentSecurityDetection.',
    'vi-VN': 'Hệ thống kiểm tra rủi ro Volcengine phát hiện văn bản đầu vào có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'InputImageRiskDetection': {
    'en-US': 'The request could not be processed because the input image includes sensitive content that violates ContentSecurityDetection.',
    'vi-VN': 'Hệ thống kiểm tra rủi ro Volcengine phát hiện ảnh đầu vào có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'OutputTextRiskDetection': {
    'en-US': 'The request could not be processed because the output text includes sensitive content that violates ContentSecurityDetection.',
    'vi-VN': 'Hệ thống kiểm tra rủi ro Volcengine phát hiện văn bản đầu ra có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'OutputImageRiskDetection': {
    'en-US': 'The request could not be processed because the output image includes sensitive content that violates ContentSecurityDetection.',
    'vi-VN': 'Hệ thống kiểm tra rủi ro Volcengine phát hiện ảnh đầu ra có thể chứa thông tin nhạy cảm, vui lòng đổi nội dung và thử lại.',
  },
  'ContentSecurityDetectionError': {
    'en-US': 'Internal error.',
    'vi-VN': 'Yêu cầu hệ thống kiểm tra rủi ro Volcengine thất bại.',
  },
  'InvalidArgumentError': {
    'en-US': 'The request arguments are invalid.',
    'vi-VN': 'Tham số yêu cầu không hợp lệ, vui lòng kiểm tra cấu trúc tin nhắn và thử lại.',
  },
  'InvalidArgumentError.UnknownRole': {
    'en-US': 'The role of message is not supported.',
    'vi-VN': 'Role trong message không được hỗ trợ, vui lòng kiểm tra tham số và thử lại.',
  },
  'InvalidArgumentError.InvalidImageDetail': {
    'en-US': 'Invalid image detail value.',
    'vi-VN': 'Giá trị tham số image_url.detail không hợp lệ, chỉ hỗ trợ auto, high, low.',
  },
  'InvalidArgumentError.InvalidPixelLimit': {
    'en-US': 'Customized image pixel limits are invalid.',
    'vi-VN': 'Tham số giới hạn pixel ảnh không hợp lệ, vui lòng kiểm tra min_pixels và max_pixels.',
  },
  'InvalidImageURL.EmptyURL': {
    'en-US': 'Empty base64 image url.',
    'vi-VN': 'URL ảnh được truyền vào đang trống.',
  },
  'InvalidImageURL.InvalidFormat': {
    'en-US': 'Invalid base64 image url.',
    'vi-VN': 'URL ảnh hoặc dữ liệu Base64 không hợp lệ, vui lòng kiểm tra định dạng và thử lại.',
  },
  'OutofContextError': {
    'en-US': 'Total tokens of image and text exceed max message tokens.',
    'vi-VN': 'Tổng token văn bản và ảnh vượt giới hạn độ dài ngữ cảnh của mô hình, vui lòng rút ngắn đầu vào và thử lại.',
  },
  'AuthenticationError': {
    'en-US': 'The API key or AK/SK in the request is missing or invalid.',
    'vi-VN': 'API Key hoặc AK/SK trong yêu cầu không xác thực thành công, vui lòng kiểm tra chứng chỉ.',
  },
  'InvalidAccountStatus': {
    'en-US': 'There is an issue with your account status.',
    'vi-VN': 'Trạng thái tài khoản đang dùng bất thường, vui lòng liên hệ quản trị viên nền tảng.',
  },
  'OperationDenied.ServiceNotOpen': {
    'en-US': 'Operation is denied because the model service is unavailable.',
    'vi-VN': 'Dịch vụ mô hình không khả dụng, vui lòng mở dịch vụ mô hình tương ứng trong bảng điều khiển Volcengine Ark.',
  },
  'OperationDenied.ServiceOverdue': {
    'en-US': 'Operation is denied because your account balance is overdue.',
    'vi-VN': 'Hóa đơn của bạn đã quá hạn, vui lòng nạp tiền trong trung tâm thanh toán Volcengine rồi thử lại.',
  },
  'AccountOverdueError': {
    'en-US': 'The request failed because your account has an overdue balance.',
    'vi-VN': 'Tài khoản hiện đang nợ phí, vui lòng nạp tiền rồi thử lại.',
  },
  'AccessDenied': {
    'en-US': 'The request failed because you do not have access to the requested resource.',
    'vi-VN': 'Không có quyền truy cập tài nguyên này, vui lòng kiểm tra cài đặt quyền hoặc liên hệ quản trị viên.',
  },
  'InvalidEndpointOrModel.NotFound': {
    'en-US': 'The model or endpoint does not exist or you do not have access to it.',
    'vi-VN': 'Mô hình hoặc endpoint không tồn tại, hoặc bạn không có quyền truy cập tài nguyên này.',
  },
  'ModelNotOpen': {
    'en-US': 'Your account has not activated the model service.',
    'vi-VN': 'Tài khoản hiện chưa kích hoạt dịch vụ mô hình này, vui lòng mở trong bảng điều khiển Volcengine Ark.',
  },
  'InvalidEndpointOrModel.ModelIDAccessDisabled': {
    'en-US': 'Accessing the model via Model ID is not allowed for your account.',
    'vi-VN': 'Tài khoản hiện không cho phép gọi qua Model ID, vui lòng dùng ID endpoint có quyền.',
  },
  'RateLimitExceeded.EndpointRPMExceeded': {
    'en-US': 'The Requests Per Minute limit of the associated endpoint for your account has been exceeded.',
    'vi-VN': 'Yêu cầu đã vượt giới hạn RPM của endpoint, vui lòng thử lại sau.',
  },
  'RateLimitExceeded.EndpointTPMExceeded': {
    'en-US': 'The Tokens Per Minute limit of the associated endpoint for your account has been exceeded.',
    'vi-VN': 'Yêu cầu đã vượt giới hạn TPM của endpoint, vui lòng thử lại sau.',
  },
  'ModelAccountRpmRateLimitExceeded': {
    'en-US': 'RPM limit of the model is exceeded.',
    'vi-VN': 'Yêu cầu đã vượt giới hạn RPM của mô hình tài khoản, vui lòng thử lại sau.',
  },
  'ModelAccountTpmRateLimitExceeded': {
    'en-US': 'TPM limit of the model is exceeded.',
    'vi-VN': 'Yêu cầu đã vượt giới hạn TPM của mô hình tài khoản, vui lòng thử lại sau.',
  },
  'APIAccountRpmRateLimitExceeded': {
    'en-US': 'The RPM limit for the API on your account has been exceeded.',
    'vi-VN': 'Yêu cầu đã vượt giới hạn RPM của API trên tài khoản hiện tại, vui lòng thử lại sau.',
  },
  'ModelAccountIpmRateLimitExceeded': {
    'en-US': 'IPM limit of the model is exceeded.',
    'vi-VN': 'Yêu cầu đã vượt giới hạn IPM của mô hình tài khoản, vui lòng thử lại sau.',
  },
  'QuotaExceeded': {
    'en-US': 'The request has exceeded the quota.',
    'vi-VN': 'Hạn mức tài khoản đã hết hoặc số tác vụ đang xếp hàng vượt giới hạn, vui lòng thử lại sau hoặc kiểm tra cấu hình hạn mức.',
  },
  'ServerOverloaded': {
    'en-US': 'The service is currently unable to handle additional requests due to server overload. Please retry later.',
    'vi-VN': 'Tài nguyên dịch vụ đang căng thẳng, vui lòng thử lại sau.',
  },
  'RequestBurstTooFast': {
    'en-US': 'System protection triggered by request burst. Please slow down traffic growth and increase requests gradually before retrying.',
    'vi-VN': 'Lượng yêu cầu tăng đột biến kích hoạt bảo vệ hệ thống, vui lòng giảm tốc độ tăng lưu lượng rồi thử lại.',
  },
  'SetLimitExceeded': {
    'en-US': 'Your account has reached the set inference limit for the model, and the model service has been paused.',
    'vi-VN': 'Đã đạt giới hạn suy luận của mô hình hiện tại, vui lòng điều chỉnh giới hạn hoặc tắt chế độ trải nghiệm an toàn rồi thử lại.',
  },
  'InflightBatchsizeExceeded': {
    'en-US': 'The Inflight Batchsize limit has been exceeded.',
    'vi-VN': 'Đã đạt giới hạn đồng thời tối đa theo số tiền nạp hiện tại, vui lòng giảm độ đồng thời hoặc nạp tiền rồi thử lại.',
  },
  'AccountRateLimitExceeded': {
    'en-US': 'Requests are too frequent. Please reduce your request frequency, wait a short moment, and retry your request.',
    'vi-VN': 'Yêu cầu quá thường xuyên, vui lòng thử lại sau.',
  },
  'InternalServiceError': {
    'en-US': 'The service encountered an unexpected internal error. Please retry later.',
    'vi-VN': 'Lỗi hệ thống nội bộ, vui lòng thử lại sau.',
  },
}

const OFFICIAL_MESSAGE_BY_PREFIX: Array<{ prefix: string, message: OfficialMessage }> = [
  {
    prefix: 'MissingParameter.',
    message: {
      'en-US': 'The required parameter is missing.',
      'vi-VN': 'Thiếu tham số yêu cầu bắt buộc, vui lòng xác nhận tham số và thử lại.',
    },
  },
  {
    prefix: 'InvalidParameter.',
    message: {
      'en-US': 'The specified parameter is invalid.',
      'vi-VN': 'Giá trị tham số yêu cầu không hợp lệ, vui lòng kiểm tra tính đúng đắn của giá trị và thử lại.',
    },
  },
]

function extractResponseData(error: AxiosError): VolcengineErrorResponseData | undefined {
  const data = error.response?.data
  if (data == null || typeof data !== 'object') {
    return undefined
  }
  return data as VolcengineErrorResponseData
}

function extractRequestId(rawMessage?: string): string | undefined {
  if (!rawMessage) {
    return undefined
  }

  const match = rawMessage.match(/(?:ARKRequest ID|Request ID)\s*[:：]\s*([A-Z0-9-]+)/i)
  return match?.[1]
}

function stripRequestIdFragment(rawMessage?: string): string | undefined {
  if (!rawMessage) {
    return undefined
  }

  return rawMessage
    .replace(/\s*(?:ARKRequest ID|Request ID)\s*[:：]\s*[A-Z0-9-]+(?:[;；].*)?$/i, '')
    .trim()
}

function resolveOfficialMessage(code: string | number | undefined, locale: Locale): string | undefined {
  if (code == null) {
    return undefined
  }

  const normalizedCode = String(code)
  const exactMessage = OFFICIAL_MESSAGE_BY_CODE[normalizedCode]
  if (exactMessage) {
    return exactMessage[locale]
  }

  const prefixMatch = OFFICIAL_MESSAGE_BY_PREFIX.find(item => normalizedCode.startsWith(item.prefix))
  return prefixMatch?.message[locale]
}

function buildMessage(baseMessage: string, requestId?: string, locale: Locale = getLocale()): string {
  if (!requestId) {
    return baseMessage
  }

  return locale === 'vi-VN'
    ? `${baseMessage}（Request ID: ${requestId}）`
    : `${baseMessage} (Request ID: ${requestId})`
}

function buildResponseBody(input: {
  statusCode: number
  message: string
  operation: string
  providerCode?: string | number
  providerMessage?: string
  providerType?: string
  providerParam?: string
  requestId?: string
}) {
  const data: Record<string, unknown> = {
    operation: input.operation,
  }

  if (input.providerCode !== undefined) {
    data['providerCode'] = input.providerCode
  }
  if (input.providerMessage !== undefined) {
    data['providerMessage'] = input.providerMessage
  }
  if (input.providerType !== undefined) {
    data['providerType'] = input.providerType
  }
  if (input.providerParam !== undefined) {
    data['providerParam'] = input.providerParam
  }
  if (input.requestId !== undefined) {
    data['requestId'] = input.requestId
  }

  return {
    code: input.statusCode,
    message: input.message,
    data,
  }
}

export class VolcengineException extends HttpException {
  readonly operation: string
  readonly httpStatus: number
  readonly providerCode?: string | number
  readonly providerMessage?: string
  readonly providerType?: string
  readonly providerParam?: string
  readonly requestId?: string
  readonly raw?: unknown

  constructor(input: VolcengineExceptionInput) {
    const statusCode = input.httpStatus ?? HttpStatus.INTERNAL_SERVER_ERROR
    const locale = getLocale()
    const message = buildMessage(
      resolveOfficialMessage(input.providerCode, locale)
      ?? stripRequestIdFragment(input.providerMessage)
      ?? DEFAULT_MESSAGE[locale],
      input.requestId,
      locale,
    )

    super(
      buildResponseBody({
        statusCode,
        message,
        operation: input.operation,
        providerCode: input.providerCode,
        providerMessage: input.providerMessage,
        providerType: input.providerType,
        providerParam: input.providerParam,
        requestId: input.requestId,
      }),
      statusCode,
    )

    this.message = message
    this.name = 'VolcengineException'
    this.operation = input.operation
    this.httpStatus = statusCode
    this.providerCode = input.providerCode
    this.providerMessage = input.providerMessage
    this.providerType = input.providerType
    this.providerParam = input.providerParam
    this.requestId = input.requestId
    this.raw = input.raw
  }

  static buildFromError(error: unknown, operation: string): VolcengineException {
    if (error instanceof VolcengineException) {
      return error
    }

    if (!isAxiosError(error)) {
      return new VolcengineException({
        operation,
        providerMessage: getErrorMessage(error),
        raw: error,
      })
    }

    const responseData = extractResponseData(error)
    const payload = responseData?.error

    return new VolcengineException({
      operation,
      httpStatus: error.response?.status ?? HttpStatus.INTERNAL_SERVER_ERROR,
      providerCode: payload?.code,
      providerMessage: payload?.message ?? error.message,
      providerType: payload?.type,
      providerParam: payload?.param,
      requestId: extractRequestId(payload?.message) ?? extractRequestId(error.message),
      raw: error,
    })
  }
}
