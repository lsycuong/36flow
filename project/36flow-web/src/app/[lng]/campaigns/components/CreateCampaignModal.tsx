'use client'

import type { BrandVo } from '@/api/brand/brand.types'
import type { CampaignMilestoneItem, CampaignPlanResult } from '@/api/campaign/campaign.types'
import { Check, Layers, X } from 'lucide-react'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getAccountListApi } from '@/api/accounts/account.api'
import { apiGetBrands } from '@/api/brand/brand.api'
import { apiCreateCampaign, apiGetCampaignChannelCandidates, apiLaunchCampaign, apiPlanCampaignStream, apiUpdateCampaign } from '@/api/campaign/campaign.api'
import { useTransClient } from '@/app/i18n/client'
import { cn } from '@/utils/className'
import { calculateMediaCredits } from '@/utils/credit'
import { toast } from '@/utils/ui/toast'
import { Step1Form } from './create-campaign/Step1Form'
import { Step2Working } from './create-campaign/Step2Working'

import { Step3Preview } from './create-campaign/Step3Preview'

interface CreateCampaignModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (newCampaign: any) => void
}

const DURATION_PRESETS = [3, 7, 10, 15] as const
type DurationPreset = (typeof DURATION_PRESETS)[number] | 'custom'

const VIDEO_ONLY_PLATFORMS = ['youtube', 'bilibili', 'wxSph', 'KWAI']
const SINGLE_IMAGE_UNSUPPORTED_PLATFORMS = ['douyin', 'tiktok']

function getMilestonePlatformIncompatibilities(
  milestone: CampaignMilestoneItem,
  platformTypes: string[],
): string[] {
  const conflicts: string[] = []
  const isVideo = milestone.assetType === 'VIDEO'
  const imageCount = milestone.imageCount ?? 1
  for (const type of platformTypes) {
    if (isVideo) {
      if (type === 'pinterest')
        conflicts.push(type)
    }
    else if (VIDEO_ONLY_PLATFORMS.includes(type)) {
      conflicts.push(type)
    }
    else if (imageCount <= 1 && SINGLE_IMAGE_UNSUPPORTED_PLATFORMS.includes(type)) {
      conflicts.push(type)
    }
  }
  return conflicts
}

export function CreateCampaignModal({ isOpen, onClose, onSuccess }: CreateCampaignModalProps) {
  const { t } = useTransClient(['campaign'])
  const params = useParams()
  const currentLng = (params?.lng as string) || 'vi'

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0])
  const [startTime, setStartTime] = useState<string>(() => {
    const d = new Date()
    d.setMinutes(d.getMinutes() + 15)
    const h = String(d.getHours()).padStart(2, '0')
    const m = String(d.getMinutes()).padStart(2, '0')
    return `${h}:${m}`
  })
  const [language, setLanguage] = useState<string>(currentLng)
  const [useWebsite, setUseWebsite] = useState(false)
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [productDetails, setProductDetails] = useState('')
  const [objective, setObjective] = useState('ENGAGEMENT')
  const [durationPreset, setDurationPreset] = useState<DurationPreset>(15)
  const [customDuration, setCustomDuration] = useState<number>(15)
  const [promptTemplate] = useState('')
  const [autoPublish, setAutoPublish] = useState(true)
  const [preScheduleHours, setPreScheduleHours] = useState<number>(12)

    // Agent Reach Real-Time Internet Research
  const [enableAgentReach, setEnableAgentReach] = useState(true)
  const [agentReachSources, setAgentReachSources] = useState<string[]>(['gnews', 'rss', 'youtube', 'reddit'])
  const [researchQuery, setResearchQuery] = useState('')

  // Media constraint & post density
  const [postsPerDay, setPostsPerDay] = useState<number>(1)
  const [mediaTypeFilter, setMediaTypeFilter] = useState<'ALL' | 'IMAGE_ONLY' | 'VIDEO_ONLY' | string>('ALL')

  // Brand selection
  const [brands, setBrands] = useState<BrandVo[]>([])
  const [useBrand, setUseBrand] = useState(false)
  const [brandId, setBrandId] = useState<string>('')
  const [loadingBrands, setLoadingBrands] = useState(false)

  // Channels / Accounts selection
  const [userAccounts, setUserAccounts] = useState<any[]>([])
  const [selectedPages, setSelectedPages] = useState<string[]>([])
  const [loadingAccounts, setLoadingAccounts] = useState(false)

  // Crawl extra URLs
  const [crawlUrls, setCrawlUrls] = useState<string[]>([])
  const [newCrawlUrl, setNewCrawlUrl] = useState('')

  // AI Planning state & Real-time Progress
  const [planning, setPlanning] = useState(false)
  const [planProgressMessage, setPlanProgressMessage] = useState('')
  const [planProgressPercent, setPlanProgressPercent] = useState(0)
  const [planResult, setPlanResult] = useState<CampaignPlanResult | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [draftCampaignId, setDraftCampaignId] = useState<string | null>(null)
  const [savingDraft, setSavingDraft] = useState(false)

  // Milestone editing state (Step 3 preview)
  const [editingIndex, setEditingIndex] = useState<number>(-1)
  const [editTopic, setEditTopic] = useState('')
  const [editBrief, setEditBrief] = useState('')
  const [editPostTime, setEditPostTime] = useState('19:00')
  const [editAssetType, setEditAssetType] = useState<CampaignMilestoneItem['assetType']>('SINGLE_IMAGE')
  const [editImageCount, setEditImageCount] = useState<number>(1)
  const [editVideoCount, setEditVideoCount] = useState<number>(0)
  const [editMediaModel, setEditMediaModel] = useState<string>('')
  const [editAspectRatio, setEditAspectRatio] = useState<string>('9:16')
  const [editResolution, setEditResolution] = useState<string>('')
  const [editDurationSeconds, setEditDurationSeconds] = useState<number>(5)
  const [editDraftQuantity, setEditDraftQuantity] = useState<number>(1)

  const effectiveDuration = Math.min(15, durationPreset === 'custom' ? customDuration : durationPreset)

  useEffect(() => {
    if (!isOpen)
      return
    setLoadingAccounts(true)
    setLoadingBrands(true)

    Promise.all([
      getAccountListApi(true),
      apiGetCampaignChannelCandidates().catch(() => ({ data: [] })),
    ])
      .then(([accountRes, candidateRes]: any) => {
        const accountList = Array.isArray(accountRes?.data?.list)
          ? accountRes.data.list
          : Array.isArray(accountRes) ? accountRes : []
        const candidates: any[] = Array.isArray(candidateRes?.data)
          ? candidateRes.data
          : Array.isArray(candidateRes) ? candidateRes : []

        const merged = accountList.map((acc: any) => {
          const candidate = candidates.find((c: any) => c.id === acc.id)
          return {
            ...acc,
            isBusy: candidate?.isBusy ?? false,
            runningCampaignId: candidate?.runningCampaignId,
            runningCampaignName: candidate?.runningCampaignName,
          }
        })
        setUserAccounts(merged)
      })
      .catch(() => { })
      .finally(() => setLoadingAccounts(false))

    apiGetBrands()
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setBrands(list as BrandVo[])
        const defaultBrand = (list as BrandVo[]).find(b => b.isDefault)
        if (defaultBrand) {
          setBrandId(defaultBrand.id)
          setUseBrand(false)
        }
      })
      .catch(() => { })
      .finally(() => setLoadingBrands(false))
  }, [isOpen])

  if (!isOpen)
    return null

  const togglePageSelection = (id: string) => {
    setSelectedPages(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]))
  }

  const handleAIPlan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error(t('toast.nameRequired'))
      return
    }

    if (selectedPages.length === 0) {
      toast.error(t('toast.channelRequired'))
      return
    }

    const todayStr = new Date().toISOString().split('T')[0]
    const now = new Date()
    const nowTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    if (startDate === todayStr && startTime < nowTimeStr) {
      toast.error('Giờ bắt đầu không thể ở trong quá khứ của ngày hôm nay! Vui lòng chọn giờ hiện tại hoặc sắp tới.')
      return
    }

    setPlanning(true)
    setStep(2) // Move directly to Step 2 AI Working screen
    setPlanProgressMessage('🤖 Đang kết nối tới AI Agent...')
    setPlanProgressPercent(10)

    try {
      let finalPlanResult: CampaignPlanResult | null = null
      let errorMessage = ''

      await apiPlanCampaignStream(
        {
          name: name.trim() || t('modal.namePlaceholder'),
          websiteUrl: websiteUrl.trim(),
          productDetails: productDetails.trim(),
          durationDays: effectiveDuration,
          postFrequency: 'AUTO',
          objective,
          pages: selectedPages,
          crawlUrls,
          brandId: useBrand ? brandId || undefined : undefined,
          useBrand,
          startDate,
          startTime,
          language,
          enableAgentReach,
          agentReachSources,
          researchQuery,
          postsPerDay,
          mediaTypeFilter,
        },
        (event) => {
          if (event.type === 'progress') {
            if (event.message)
              setPlanProgressMessage(event.message)
            if (typeof event.percent === 'number')
              setPlanProgressPercent(event.percent)
          }
          else if (event.type === 'complete' && event.data) {
            finalPlanResult = event.data
          }
          else if (event.type === 'error') {
            errorMessage = event.error || t('toast.planFailed')
          }
        },
      )

      if (errorMessage) {
        toast.error(errorMessage)
        setStep(1)
        return
      }

      if (!finalPlanResult) {
        toast.error(t('toast.planFailed'))
        setStep(1)
        return
      }

      const dailyMilestones = (finalPlanResult as any)?.dailyMilestones || []
      if (!Array.isArray(dailyMilestones) || dailyMilestones.length === 0) {
        toast.error(t('toast.planDataError'))
        setStep(1)
        return
      }

      const normalizedPlan: CampaignPlanResult = {
        name: (finalPlanResult as any)?.name || name,
        objective: (finalPlanResult as any)?.objective || objective,
        durationDays: (finalPlanResult as any)?.durationDays || Math.min(effectiveDuration, 15),
        dailyMilestones,
        ceoReviewNotes: (finalPlanResult as any)?.ceoReviewNotes || '',
      }

      setPlanResult(normalizedPlan)
      setEditingIndex(-1)
      setStep(3) // Transition to Step 3 Plan Preview
      toast.success(t('toast.planSuccess'))

      // Auto-save draft immediately upon entering Step 3
      setSavingDraft(true)
      try {
        const draftPayload = {
          name,
          websiteUrl,
          productDetails,
          durationDays: effectiveDuration || normalizedPlan.durationDays || 7,
          postFrequency: 'AUTO',
          objective,
          promptTemplate: 'Nội dung chuẩn SEO thu hút tương tác',
          autoPublish,
          pages: selectedPages,
          crawlUrls,
          brandId: useBrand ? brandId || undefined : undefined,
          useBrand,
          preScheduleHours,
          startDate,
          startTime,
          dailyMilestones: normalizedPlan.dailyMilestones,
          postsPerDay,
          mediaTypeFilter,
          language,
        }
        const created = await apiCreateCampaign(draftPayload)
        const createdId = (created as any)?.id || (created as any)?.data?.id || (created as any)?._id || (created as any)?.data?._id
        if (createdId) {
          setDraftCampaignId(String(createdId))
          toast.success(t('toast.draftSaved'))
        }
      }
      catch {
        // Non-blocking: draft save failure doesn't block preview
      }
      finally {
        setSavingDraft(false)
      }
    }
    catch (err: any) {
      toast.error(err?.message || t('toast.planError'))
      setStep(1)
    }
    finally {
      setPlanning(false)
    }
  }

  const startEditMilestone = (index: number, m: CampaignMilestoneItem) => {
    setEditingIndex(index)
    setEditTopic(m.topic || '')
    setEditBrief(m.brief || '')
    setEditPostTime(m.postTime || '19:00')
    setEditAssetType(m.assetType || 'SINGLE_IMAGE')
    setEditImageCount(m.imageCount ?? (m.assetType === 'MULTI_IMAGE' ? 3 : m.assetType === 'VIDEO' ? 0 : 1))
    setEditVideoCount(m.videoCount ?? (m.assetType === 'VIDEO' ? 1 : 0))
    setEditMediaModel(m.mediaModel || (m.assetType === 'VIDEO' ? 'seedance_2.5' : 'gpt-image-2'))
    setEditAspectRatio(m.aspectRatio || (m.assetType === 'VIDEO' ? '9:16' : '1:1'))
    setEditResolution(m.resolution || (m.assetType === 'VIDEO' ? '720p' : '1K'))
    setEditDurationSeconds(m.durationSeconds ?? 5)
    setEditDraftQuantity(m.draftQuantity ?? 1)
  }

  const saveMilestone = (index: number) => {
    if (!planResult)
      return
    const milestones = [...planResult.dailyMilestones]
    const mediaModel = editMediaModel || (editAssetType === 'VIDEO' ? 'seedance_2.5' : 'gpt-image-2')
    const aspectRatio = editAspectRatio || (editAssetType === 'VIDEO' ? '9:16' : '1:1')
    const resolution = editResolution || (editAssetType === 'VIDEO' ? '720p' : '1K')
    const durationSeconds = editAssetType === 'VIDEO' ? (editDurationSeconds || 5) : undefined
    const draftQuantity = Math.max(1, editDraftQuantity || 1)
    const imageCount = editAssetType === 'VIDEO' ? 0 : editImageCount
    const videoCount = editAssetType === 'VIDEO' ? editVideoCount : 0

    const estimatedCredits = calculateMediaCredits({
      assetType: editAssetType,
      mediaModel,
      aspectRatio,
      resolution,
      durationSeconds,
      draftQuantity,
      imageCount,
      videoCount,
    })

    const nextMilestone: CampaignMilestoneItem = {
      ...milestones[index],
      topic: editTopic.trim() || milestones[index].topic,
      brief: editBrief,
      postTime: editPostTime || '19:00',
      assetType: editAssetType as CampaignMilestoneItem['assetType'],
      imageCount,
      videoCount,
      mediaModel,
      aspectRatio,
      resolution,
      durationSeconds,
      draftQuantity,
      estimatedCredits,
    }

    const selectedPlatformTypes = userAccounts
      .filter(a => selectedPages.includes(a.id))
      .map(a => a.type)
      .filter(Boolean)

    const platformConflicts = getMilestonePlatformIncompatibilities(nextMilestone, selectedPlatformTypes)
    if (platformConflicts.length > 0) {
      toast.warning(t('toast.platformMediaConflict', { platforms: platformConflicts.join(', ') }))
      return
    }

    milestones[index] = nextMilestone
    setPlanResult({ ...planResult, dailyMilestones: milestones })
    setEditingIndex(-1)
  }

  const deleteMilestone = (index: number) => {
    if (!planResult)
      return
    const milestones = planResult.dailyMilestones.filter((_, i) => i !== index)
    setPlanResult({ ...planResult, dailyMilestones: milestones })
    setEditingIndex(-1)
  }

  const addMilestone = () => {
    if (!planResult)
      return
    const nextDay = planResult.dailyMilestones.length + 1
    const newItem: CampaignMilestoneItem = {
      dayNumber: nextDay,
      postTime: '19:00',
      topic: '',
      brief: '',
      contentType: 'SHORT_FORM',
      assetType: 'SINGLE_IMAGE',
      imageCount: 1,
      videoCount: 0,
      mediaModel: 'gpt-image-2',
      aspectRatio: '1:1',
      resolution: '1K',
      draftQuantity: 1,
      estimatedCredits: 1,
    }
    setPlanResult({ ...planResult, dailyMilestones: [...planResult.dailyMilestones, newItem] })
  }

  const handleConfirmSave = async () => {
    if (!planResult)
      return
    if (!selectedPages || selectedPages.length === 0) {
      toast.warning('Vui lòng chọn ít nhất 1 kênh mạng xã hội trước khi khởi chạy chiến dịch!')
      return
    }

    setSubmitting(true)
    try {
      const milestones = planResult.dailyMilestones || []
      const updatePayload = {
        name,
        websiteUrl,
        productDetails,
        objective,
        promptTemplate: promptTemplate || 'Nội dung chuẩn SEO thu hút tương tác',
        autoPublish,
        pages: selectedPages,
        brandId: useBrand ? brandId || undefined : undefined,
        useBrand,
        preScheduleHours,
        startDate,
        startTime,
        dailyMilestones: Array.isArray(milestones) ? milestones : [],
        postsPerDay,
        language,
      }

      let targetCampaignId = draftCampaignId
      let result: any
      if (draftCampaignId) {
        // Update the already-saved draft
        result = await apiUpdateCampaign(draftCampaignId, updatePayload)
      }
      else {
        // Fallback: create fresh if auto-save failed
        result = await apiCreateCampaign({
          ...updatePayload,
          durationDays: effectiveDuration || planResult?.durationDays || 7,
          postFrequency: 'AUTO',
          crawlUrls,
        })
        const resData = result?.data || result
        targetCampaignId = String(resData?.id || resData?._id || '')
      }

      if (!targetCampaignId) {
        throw new Error('Không thể xác định mã chiến dịch để khởi chạy')
      }

      // Launch the campaign (DRAFT => RUNNING)
      const launchRes: any = await apiLaunchCampaign(targetCampaignId)
      if (launchRes && typeof launchRes === 'object' && 'code' in launchRes && launchRes.code !== 0) {
        throw new Error(launchRes.message || 'Không thể khởi chạy chiến dịch')
      }

      onSuccess(launchRes?.data || launchRes || result)
      toast.success(t('toast.createSuccess') || 'Đã khởi chạy chiến dịch thành công!')
      onClose()
      setStep(1)
      setPlanResult(null)
      setDraftCampaignId(null)
    }
    catch (err: any) {
      toast.error(err?.message || t('toast.launchError') || t('toast.createError'))
    }
    finally {
      setSubmitting(false)
    }
  }

  const handleSaveDraftOnly = async () => {
    if (!planResult)
      return
    setSavingDraft(true)
    try {
      const milestones = planResult.dailyMilestones || []
      const updatePayload = {
        name,
        websiteUrl,
        productDetails,
        objective,
        promptTemplate: promptTemplate || 'Nội dung chuẩn SEO thu hút tương tác',
        autoPublish,
        pages: selectedPages,
        brandId: useBrand ? brandId || undefined : undefined,
        useBrand,
        preScheduleHours,
        startDate,
        startTime,
        dailyMilestones: Array.isArray(milestones) ? milestones : [],
        postsPerDay,
        language,
      }

      let result: any
      if (draftCampaignId) {
        result = await apiUpdateCampaign(draftCampaignId, updatePayload)
      }
      else {
        result = await apiCreateCampaign({
          ...updatePayload,
          durationDays: effectiveDuration || planResult?.durationDays || 7,
          postFrequency: 'AUTO',
          crawlUrls,
        })
      }
      onSuccess(result)
      toast.success(t('toast.draftSaved') || 'Đã lưu bản nháp thành công!')
      onClose()
      setStep(1)
      setPlanResult(null)
      setDraftCampaignId(null)
    }
    catch (err: any) {
      toast.error(err?.message || t('toast.saveError'))
    }
    finally {
      setSavingDraft(false)
    }
  }

  const milestonesList = planResult?.dailyMilestones || []

  const STEPS = [
    { num: 1, label: t('modal.step1Title') || 'Cấu hình chiến dịch' },
    { num: 2, label: 'AI xử lý kế hoạch' },
    { num: 3, label: t('modal.step2Title') || 'Duyệt & Tùy chỉnh' },
  ]

  const campaignStartDateObj = startDate ? new Date(startDate) : new Date()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl h-[88vh] rounded-[28px] border border-border/60 bg-card shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header — 3-step Stepper */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 shrink-0">
          <div className="flex items-center gap-4">
            {/* Icon */}
            <div className="w-9 h-9 rounded-xl bg-gradient-back text-gradient-foreground flex items-center justify-center shrink-0 shadow-sm">
              <Layers className="w-4.5 h-4.5" />
            </div>

            {/* Stepper */}
            <div className="flex items-center gap-1">
              {STEPS.map((s, idx) => {
                const isDone = step > s.num
                const isActive = step === s.num
                return (
                  <div key={s.num} className="flex items-center gap-1">
                    {idx > 0 && (
                      <div className={cn(
                        'w-6 h-px mx-1 transition-all',
                        isDone || isActive ? 'bg-brand-cyan/60' : 'bg-border/60',
                      )}
                      />
                    )}
                    <div className={cn(
                      'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all',
                      isDone
                        ? 'bg-brand-cyan/15 border-brand-cyan/40 text-brand-cyan'
                        : isActive
                          ? 'bg-brand-cyan text-background border-brand-cyan shadow-sm'
                          : 'bg-muted/40 border-border/60 text-muted-foreground',
                    )}
                    >
                      <span className={cn(
                        'w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0',
                        isDone
                          ? 'bg-brand-cyan text-background'
                          : isActive
                            ? 'bg-white/20 text-background'
                            : 'bg-muted text-muted-foreground',
                      )}
                      >
                        {isDone ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : s.num}
                      </span>
                      <span className="hidden sm:inline">{s.label}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {savingDraft && (
              <span className="text-[10px] text-muted-foreground animate-pulse">{t('modal.savingDraft')}</span>
            )}
            {draftCampaignId && !savingDraft && step === 3 && (
              <span className="text-[10px] text-emerald-500 font-medium">
                ✓
                {t('modal.draftSavedBadge')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step 1: Form Component */}
        {step === 1 && (
          <Step1Form
            name={name}
            setName={setName}
            startDate={startDate}
            setStartDate={setStartDate}
            startTime={startTime}
            setStartTime={setStartTime}
            language={language}
            setLanguage={setLanguage}
            objective={objective}
            setObjective={setObjective}
            useBrand={useBrand}
            setUseBrand={setUseBrand}
            brandId={brandId}
            setBrandId={setBrandId}
            brands={brands}
            loadingBrands={loadingBrands}
            durationPreset={durationPreset}
            setDurationPreset={setDurationPreset}
            customDuration={customDuration}
            setCustomDuration={setCustomDuration}
            productDetails={productDetails}
            setProductDetails={setProductDetails}
            useWebsite={useWebsite}
            setUseWebsite={setUseWebsite}
            websiteUrl={websiteUrl}
            setWebsiteUrl={setWebsiteUrl}
            newCrawlUrl={newCrawlUrl}
            setNewCrawlUrl={setNewCrawlUrl}
            crawlUrls={crawlUrls}
            setCrawlUrls={setCrawlUrls}
            autoPublish={autoPublish}
            setAutoPublish={setAutoPublish}
            preScheduleHours={preScheduleHours}
            setPreScheduleHours={setPreScheduleHours}
            enableAgentReach={enableAgentReach}
            setEnableAgentReach={setEnableAgentReach}
            agentReachSources={agentReachSources}
            setAgentReachSources={setAgentReachSources}
            researchQuery={researchQuery}
            setResearchQuery={setResearchQuery}
            postsPerDay={postsPerDay}
            setPostsPerDay={setPostsPerDay}
            mediaTypeFilter={mediaTypeFilter}
            setMediaTypeFilter={setMediaTypeFilter}
            userAccounts={userAccounts}
            selectedPages={selectedPages}
            togglePageSelection={togglePageSelection}
            loadingAccounts={loadingAccounts}
            planning={planning}
            planProgressMessage={planProgressMessage}
            planProgressPercent={planProgressPercent}
            onClose={onClose}
            onSubmit={handleAIPlan}
          />
        )}

        {/* Step 2: AI Working Loading UI */}
        {step === 2 && (
          <Step2Working
            planProgressMessage={planProgressMessage}
            planProgressPercent={planProgressPercent}
            campaignName={name}
            objective={objective}
            startDate={startDate}
          />
        )}

        {/* Step 3: Plan Preview Component */}
        {step === 3 && planResult && (
          <Step3Preview
            planResult={planResult}
            milestonesList={milestonesList}
            campaignStartDate={campaignStartDateObj}
            userAccounts={userAccounts}
            selectedPages={selectedPages}
            setSelectedPages={setSelectedPages}
            togglePageSelection={togglePageSelection}
            editingIndex={editingIndex}
            setEditingIndex={setEditingIndex}
            editTopic={editTopic}
            setEditTopic={setEditTopic}
            editBrief={editBrief}
            setEditBrief={setEditBrief}
            editPostTime={editPostTime}
            setEditPostTime={setEditPostTime}
            editAssetType={editAssetType}
            setEditAssetType={setEditAssetType}
            editImageCount={editImageCount}
            setEditImageCount={setEditImageCount}
            editVideoCount={editVideoCount}
            setEditVideoCount={setEditVideoCount}
            editMediaModel={editMediaModel}
            setEditMediaModel={setEditMediaModel}
            editAspectRatio={editAspectRatio}
            setEditAspectRatio={setEditAspectRatio}
            editResolution={editResolution}
            setEditResolution={setEditResolution}
            editDurationSeconds={editDurationSeconds}
            setEditDurationSeconds={setEditDurationSeconds}
            editDraftQuantity={editDraftQuantity}
            setEditDraftQuantity={setEditDraftQuantity}
            totalCampaignDurationDays={effectiveDuration}
            startEditMilestone={startEditMilestone}
            saveMilestone={saveMilestone}
            deleteMilestone={deleteMilestone}
            addMilestone={addMilestone}
            setStep={setStep}
            handleConfirmSave={handleConfirmSave}
            handleSaveDraftOnly={handleSaveDraftOnly}
            submitting={submitting}
            savingDraft={savingDraft}
          />
        )}
      </div>
    </div>
  )
}

export default CreateCampaignModal
