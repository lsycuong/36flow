import type React from 'react'
import {
  BarChart3,
  Bot,
  Brain,
  Calendar,
  Database,
  Download,
  FileText,
  Frame,
  Hash,
  Image as ImageIcon,
  Languages,
  Layers,
  Lightbulb,
  MessageSquare,
  MonitorSmartphone,
  PanelTop,
  ScanEye,
  Scissors,
  Search,
  Send,
  ShieldCheck,
  Timer,
  Users,
  Video,
  Workflow,
} from 'lucide-react'

export interface CapabilityItem {
  id: string
  title: string
  desc: string
  icon: React.ElementType
  category: 'intel' | 'strategy' | 'creative' | 'distribution'
}

export interface CapabilityCategory {
  id: 'intel' | 'strategy' | 'creative' | 'distribution'
  number: string
  name: string
  englishName: string
  summary: string
  items: CapabilityItem[]
}

export const CAPABILITY_CATEGORIES: CapabilityCategory[] = [
  {
    id: 'strategy',
    number: '01',
    name: 'Lập Kế Hoạch Chiến Dịch & Nuôi Kênh Tự Động',
    englishName: 'Campaign Planning & Channel Nurturing',
    summary: 'Xây dựng lộ trình bài đăng dài hạn, soạn kịch bản thu hút và đồng bộ phong cách thương hiệu mà không lo cạn ý tưởng.',
    items: [
      {
        id: 'cmoStrategy',
        title: 'Lập Kế Hoạch Nuôi Kênh Tự Động Dài Hạn',
        desc: 'Lên lịch bài đăng chi tiết theo tuần, nhiều tháng liên tục, phân bổ nội dung hợp lý giữa chia sẻ giá trị và bán hàng.',
        icon: Brain,
        category: 'strategy',
      },
      {
        id: 'oneClickScript',
        title: 'Soạn Kịch Bản & Bài Viết 1 Chạm',
        desc: 'Tự động tạo kịch bản video ngắn và bài viết hấp dẫn, đánh trúng tâm lý người mua chỉ từ một ý tưởng ban đầu.',
        icon: FileText,
        category: 'strategy',
      },
      {
        id: 'brandDna',
        title: 'Định Hình Bản Sắc Thương Hiệu',
        desc: 'Giữ vững phong cách, giọng văn và thông điệp nhất quán trên mọi bài đăng để khách hàng nhớ đến bạn.',
        icon: ShieldCheck,
        category: 'strategy',
      },
      {
        id: 'storyboard',
        title: 'Gợi Ý Phân Cảnh Quay Video',
        desc: 'Hướng dẫn chi tiết từng góc máy, hành động, lời thoại và danh sách đạo cụ để quay dựng dễ dàng nhất.',
        icon: PanelTop,
        category: 'strategy',
      },
      {
        id: 'topicTag',
        title: 'Đề Xuất Chủ Đề & Hashtag Lên Xu Hướng',
        desc: 'Gợi ý bộ thẻ hashtag và chủ đề phù hợp nhất với thuật toán của từng nền tảng để tăng lượt xem.',
        icon: Hash,
        category: 'strategy',
      },
      {
        id: 'seo',
        title: 'Tối Ưu Bài Viết Dễ Tìm Kiếm (SEO)',
        desc: 'Lồng ghép khéo léo từ khóa tìm kiếm vào tiêu đề và bài viết giúp khách hàng gõ là thấy ngay.',
        icon: Search,
        category: 'strategy',
      },
    ],
  },
  {
    id: 'distribution',
    number: '02',
    name: 'Đăng Bài Đa Kênh & Tự Động Hóa Vận Hành',
    englishName: 'Omnichannel Distribution & Automation',
    summary: 'Đăng bài đồng loạt lên mọi mạng xã hội chỉ với một cú click, tự động nuôi tương tác và chăm sóc kênh 24/7.',
    items: [
      {
        id: 'multiPlatform',
        title: 'Đăng Bài Đa Nền Tảng Hàng Loạt',
        desc: 'Xuất bản đồng thời lên Facebook, TikTok, YouTube Shorts và Instagram trong cùng một giao diện duy nhất.',
        icon: Send,
        category: 'distribution',
      },
      {
        id: 'botAutoReply',
        title: 'Trực Kênh & Trả Lời Bình Luận 24/7',
        desc: 'Tự động giải đáp các câu hỏi thường gặp của khách hàng về giá, tư vấn sản phẩm và lọc sạch bình luận rác.',
        icon: Bot,
        category: 'distribution',
      },
      {
        id: 'smartTime',
        title: 'Tự Chọn Khung Giờ Đăng Bài Nhiều Khách Nhất',
        desc: 'Tự động nhận diện thời điểm khách hàng của bạn online đông nhất trong ngày để lên lịch đăng bài tối ưu.',
        icon: Timer,
        category: 'distribution',
      },
      {
        id: 'platformAdapt',
        title: 'Tự Căn Chỉnh Định Dạng Cho Từng Kênh',
        desc: 'Tự điều chỉnh kích thước video dọc/ngang, độ dài văn bản và bố cục phù hợp hoàn hảo với từng mạng xã hội.',
        icon: MonitorSmartphone,
        category: 'distribution',
      },
      {
        id: 'commentAssistant',
        title: 'Hộp Thư Quản Lý Tương Tác Tập Trung',
        desc: 'Gom toàn bộ bình luận và tin nhắn từ các trang về một nơi, gợi ý câu trả lời nhanh chóng chốt đơn.',
        icon: MessageSquare,
        category: 'distribution',
      },
      {
        id: 'schedule',
        title: 'Lịch Đăng Bài Trực Quan Dễ Quản Lý',
        desc: 'Theo dõi toàn bộ kế hoạch bài viết theo tuần và tháng với giao diện lịch biểu thông minh, rõ ràng.',
        icon: Calendar,
        category: 'distribution',
      },
      {
        id: 'workflow',
        title: 'Quy Trình Vận Hành Tự Động Khép Kín',
        desc: 'Tự động hóa từ khâu lên ý tưởng, viết kịch bản, làm video cho đến đăng tải và báo cáo hiệu quả.',
        icon: Workflow,
        category: 'distribution',
      },
    ],
  },
  {
    id: 'creative',
    number: '03',
    name: 'Tự Động Tạo Video & Thiết Kế Hình Ảnh',
    englishName: 'AI Video & Creative Production',
    summary: 'Biến ý tưởng thành video ngắn hoàn chỉnh và hình ảnh quảng cáo thu hút mà không cần biết dựng phim hay thiết kế đồ họa.',
    items: [
      {
        id: 'videoGenerate',
        title: 'Tự Động Tạo Video Ngắn Hoàn Chỉnh',
        desc: 'Tự chuyển kịch bản thành video ngắn hoàn chỉnh với phân cảnh sinh động, giọng đọc truyền cảm và phụ đề đẹp mắt.',
        icon: Video,
        category: 'creative',
      },
      {
        id: 'imageGenerate',
        title: 'Thiết Kế Hình Ảnh Bài Đăng Bắt Mắt',
        desc: 'Tạo hình ảnh quảng cáo và sản phẩm sắc nét, chuẩn nhận diện thương hiệu để thu hút người xem từ cái nhìn đầu tiên.',
        icon: ImageIcon,
        category: 'creative',
      },
      {
        id: 'highlight',
        title: 'Cắt Đoạn Hay Nhất Từ Video Dài (Highlight)',
        desc: 'Tự động phát hiện các khoảnh khắc hấp dẫn nhất trong video dài để cắt thành các clip ngắn triệu view.',
        icon: Scissors,
        category: 'creative',
      },
      {
        id: 'videoTranslation',
        title: 'Lồng Tiếng & Dịch Phụ Đề Đa Ngôn Ngữ',
        desc: 'Dịch phụ đề chuẩn xác và lồng tiếng tự nhiên sang nhiều thứ tiếng để tiếp cận khách hàng nước ngoài.',
        icon: Languages,
        category: 'creative',
      },
      {
        id: 'coverSuggestion',
        title: 'Thiết Kế Ảnh Bìa & Thumbnail Hút Click',
        desc: 'Tối ưu ảnh bìa video với tiêu đề nổi bật, giúp tăng mạnh tỷ lệ người bấm vào xem video của bạn.',
        icon: Frame,
        category: 'creative',
      },
      {
        id: 'multiTemplates',
        title: 'Thư Viện Mẫu Bài Đăng Dùng Sẵn',
        desc: 'Kho mẫu kịch bản và bố cục nội dung đã được chứng minh hiệu quả, chỉ cần chọn là có bài ngay.',
        icon: Layers,
        category: 'creative',
      },
      {
        id: 'download',
        title: 'Quản Lý & Tải Tài Nguyên Tiện Lợi',
        desc: 'Lưu trữ và tải về toàn bộ hình ảnh, video với chất lượng sắc nét nhất để sử dụng mọi lúc mọi nơi.',
        icon: Download,
        category: 'creative',
      },
    ],
  },
  {
    id: 'intel',
    number: '04',
    name: 'Săn Tin Hot & Nắm Bắt Xu Hướng Đối Thủ',
    englishName: 'Trend Discovery & Market Insights',
    summary: 'Khám phá các trào lưu mới nhất, phân tích video triệu view của đối thủ để kênh của bạn luôn dẫn đầu.',
    items: [
      {
        id: 'inspiration',
        title: 'Săn Chủ Đề Hot Đang Lên Xu Hướng',
        desc: 'Cập nhật ngay các trào lưu mới nổi trên TikTok, Facebook để kịp thời làm nội dung đón đầu làn sóng.',
        icon: Lightbulb,
        category: 'intel',
      },
      {
        id: 'videoUnderstanding',
        title: 'Phân Tích Video Triệu View Của Đối Thủ',
        desc: 'Học hỏi công thức mở đầu (hook), nội dung và cách đối thủ giữ chân người xem để áp dụng cho kênh của bạn.',
        icon: ScanEye,
        category: 'intel',
      },
      {
        id: 'audienceInsight',
        title: 'Thấu Hiểu Tâm Lý & Nhu Cầu Người Mua',
        desc: 'Nắm bắt câu hỏi, băn khoăn về giá cả và chất lượng của người mua để tư vấn đúng trọng tâm.',
        icon: Users,
        category: 'intel',
      },
      {
        id: 'socialCrawl',
        title: 'Lắng Nghe Đánh Giá & Bình Luận Khách Hàng',
        desc: 'Tổng hợp ý kiến thực tế của người tiêu dùng trên mạng xã hội để cải thiện sản phẩm và nội dung bài viết.',
        icon: Database,
        category: 'intel',
      },
      {
        id: 'report',
        title: 'Báo Cáo Tăng Trưởng Kênh Trực Quan',
        desc: 'Theo dõi lượt xem, lượng tương tác và nhận lời khuyên thiết thực từ AI để kênh phát triển nhanh hơn.',
        icon: BarChart3,
        category: 'intel',
      },
    ],
  },
]

export const ALL_CAPABILITY_ITEMS: CapabilityItem[] = CAPABILITY_CATEGORIES.flatMap(c => c.items)
