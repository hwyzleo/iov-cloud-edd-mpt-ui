// 对象存储管理端共用枚举与展示辅助（EDD-OSS-DSN-CR-001）

// 图片对象状态：过期是时间属性，不引入 EXPIRED 状态
export const IMAGE_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待上传', type: 'warning', desc: '上传任务已创建，尚未完成确认' },
  { value: 'UPLOADED', label: '已上传', type: 'success', desc: '已完成确认并通过 COS 元数据核验' },
  { value: 'DELETED', label: '已删除', type: 'info', desc: 'COS 对象已删除，记录保留' }
]

// 第一阶段允许的图片 MIME（后端 ImageMimeType 白名单）
export const IMAGE_CONTENT_TYPE_OPTIONS = [
  { value: 'image/jpeg', label: 'JPEG (image/jpeg)' },
  { value: 'image/png', label: 'PNG (image/png)' },
  { value: 'image/webp', label: 'WebP (image/webp)' }
]

// 视频对象状态（EDD-OSS-DSN-CR-004 §4.2）：DELETED 为终态，过期由时间体现
export const VIDEO_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待上传', type: 'warning', desc: '已签发上传凭证，尚未完成确认' },
  { value: 'UPLOADED', label: '已上传', type: 'success', desc: '已通过 COS 元数据核验，可公开播放' },
  { value: 'DELETED', label: '已删除', type: 'info', desc: 'COS 对象已删除，记录保留' }
]

// 本期允许的视频 MIME（后端 VideoMimeType 白名单）
export const VIDEO_CONTENT_TYPE_OPTIONS = [
  { value: 'video/mp4', label: 'MP4 (video/mp4)' },
  { value: 'video/webm', label: 'WebM (video/webm)' }
]

// 私有资源包状态（EDD-OSS-DSN-CR-005 §4.2）：DELETED 为管理端终态
export const PRIVATE_PACKAGE_STATUS_OPTIONS = [
  { value: 'AUTHORIZED', label: '待上传', type: 'warning', desc: '已签发上传凭证，尚未完成核验' },
  { value: 'UPLOADED', label: '已上传', type: 'success', desc: '已通过 COS 大小/类型/SHA-256 核验' },
  { value: 'FAILED', label: '核验失败', type: 'danger', desc: '确定性核验失败，需使用新 packageId 重新上传' },
  { value: 'EXPIRED', label: '已过期', type: 'info', desc: '上传授权已过期，对象与历史保留' },
  { value: 'DELETED', label: '已删除', type: 'info', desc: 'COS 对象已删除，记录保留' }
]

// 私有资源包业务类型（后端 PrivatePackageBusinessType 白名单）
export const PRIVATE_PACKAGE_BUSINESS_TYPE_OPTIONS = [
  { value: 'MDM_VEHICLE_BODY_PACKAGE', label: 'MDM 车型车身资源包' }
]

// 私有资源包失败原因码（后端 PrivatePackageFailureReason）
export const PRIVATE_PACKAGE_FAILURE_REASON_LABELS = {
  OBJECT_NOT_FOUND: 'COS 对象不存在',
  SIZE_MISMATCH: '实际大小与声明不一致',
  CONTENT_TYPE_MISMATCH: '实际类型与声明不一致',
  DIGEST_MISMATCH: 'SHA-256 元数据缺失或不一致'
}

// 对象存储提供方
export const STORAGE_PROVIDER_LABELS = {
  TENCENT_COS: '腾讯云 COS'
}

// 对象访问权限
export const ACCESS_PERMISSION_LABELS = {
  PUBLIC_READ_PRIVATE_WRITE: '公有读私有写'
}

/** 状态显示文案 */
export function imageStatusLabel(status) {
  if (!status) return ''
  const item = IMAGE_STATUS_OPTIONS.find(o => o.value === status)
  return item ? item.label : status
}

/** 状态标签类型 */
export function imageStatusTagType(status) {
  const item = IMAGE_STATUS_OPTIONS.find(o => o.value === status)
  return item ? item.type : 'info'
}

/** 图片类型显示文案（未识别时原样展示） */
export function imageContentTypeLabel(contentType) {
  if (!contentType) return '-'
  const item = IMAGE_CONTENT_TYPE_OPTIONS.find(o => o.value === contentType)
  return item ? item.label : contentType
}

/** 视频状态显示文案 */
export function videoStatusLabel(status) {
  if (!status) return ''
  const item = VIDEO_STATUS_OPTIONS.find(o => o.value === status)
  return item ? item.label : status
}

/** 视频状态标签类型 */
export function videoStatusTagType(status) {
  const item = VIDEO_STATUS_OPTIONS.find(o => o.value === status)
  return item ? item.type : 'info'
}

/** 视频类型显示文案（未识别时原样展示） */
export function videoContentTypeLabel(contentType) {
  if (!contentType) return '-'
  const item = VIDEO_CONTENT_TYPE_OPTIONS.find(o => o.value === contentType)
  return item ? item.label : contentType
}

/** 私有资源包状态显示文案 */
export function privatePackageStatusLabel(status) {
  if (!status) return ''
  const item = PRIVATE_PACKAGE_STATUS_OPTIONS.find(o => o.value === status)
  return item ? item.label : status
}

/** 私有资源包状态标签类型 */
export function privatePackageStatusTagType(status) {
  const item = PRIVATE_PACKAGE_STATUS_OPTIONS.find(o => o.value === status)
  return item ? item.type : 'info'
}

/** 私有资源包业务类型显示文案 */
export function privatePackageBusinessTypeLabel(businessType) {
  if (!businessType) return '-'
  const item = PRIVATE_PACKAGE_BUSINESS_TYPE_OPTIONS.find(o => o.value === businessType)
  return item ? item.label : businessType
}

/** 私有资源包失败原因显示文案 */
export function privatePackageFailureReasonLabel(reason) {
  if (!reason) return '-'
  return PRIVATE_PACKAGE_FAILURE_REASON_LABELS[reason] || reason
}

/** 存储提供方显示文案 */
export function storageProviderLabel(provider) {
  if (!provider) return '-'
  return STORAGE_PROVIDER_LABELS[provider] || provider
}

/** 访问权限显示文案 */
export function accessPermissionLabel(permission) {
  if (!permission) return '-'
  return ACCESS_PERMISSION_LABELS[permission] || permission
}

/** 字节数格式化（图片 ≤10 MiB；视频默认 ≤500 MiB） */
export function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined || bytes === '') return '-'
  const size = Number(bytes)
  if (isNaN(size)) return '-'
  if (size < 1024) return size + ' B'
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB'
  if (size < 1024 * 1024 * 1024) return (size / 1024 / 1024).toFixed(2) + ' MB'
  return (size / 1024 / 1024 / 1024).toFixed(2) + ' GB'
}
