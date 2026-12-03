/**
 * 销售车型展示视频上传规则与图片/视频互斥判定
 * 来源：OTD-VSO-DSN-CR-018 §4 / §6，与 REQ OTD-VSO-REQ-CR-018 INV-068 一致
 * 说明：此处只放纯函数与常量，便于脱离组件做单元测试；上传链路本身在 SaleModelForm.vue 中。
 */

// 视频最大字节数（500 MiB），与 EDD-OSS 视频白名单一致
export const MAX_VIDEO_SIZE = 500 * 1024 * 1024

// 封面最大字节数（10 MiB），与 EDD-OSS 图片白名单一致
export const MAX_COVER_SIZE = 10 * 1024 * 1024

// 允许的视频 MIME 与扩展名映射（与 EDD-OSS VideoMimeType 白名单一致）
export const ALLOWED_VIDEO_EXTENSIONS = {
  'video/mp4': ['mp4'],
  'video/webm': ['webm']
}

// 允许的封面 MIME 与扩展名映射（与 EDD-OSS ImageMimeType 白名单一致）
export const ALLOWED_COVER_EXTENSIONS = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp']
}

// 上传阶段标识，用于分阶段错误提示
export const UPLOAD_STAGE = {
  TICKET: '申请上传凭证',
  VIDEO_COS: '视频直传 COS',
  COVER_COS: '封面直传 COS',
  COMPLETE: '完成确认'
}

function extensionOf(name) {
  const value = name || ''
  return (value.indexOf('.') >= 0 ? value.split('.').pop() : '').toLowerCase()
}

function resolveContentType(file, allowed) {
  if (!file) return null
  const ext = extensionOf(file.name)
  let contentType = (file.type || '').toLowerCase()
  if (!allowed[contentType]) {
    // 浏览器未给出 MIME 或 MIME 不可用时，退回按扩展名推断
    contentType = Object.keys(allowed).find(mime => allowed[mime].indexOf(ext) >= 0)
  }
  if (!contentType) return null
  if (allowed[contentType].indexOf(ext) < 0) return null
  return contentType
}

/**
 * 解析并校验视频文件 MIME 与扩展名一致性
 * @param {File|Object} file 至少包含 name / type / size
 * @returns {string|null}
 */
export function resolveVideoContentType(file) {
  return resolveContentType(file, ALLOWED_VIDEO_EXTENSIONS)
}

/**
 * 解析并校验封面文件 MIME 与扩展名一致性
 * @param {File|Object} file 至少包含 name / type / size
 * @returns {string|null}
 */
export function resolveCoverContentType(file) {
  return resolveContentType(file, ALLOWED_COVER_EXTENSIONS)
}

/**
 * 视频上传前预校验：类型 → 扩展名一致性 → 大小
 * @param {File|Object} file
 * @returns {{ok: boolean, contentType?: string, message?: string}}
 */
export function validateVideoFile(file) {
  if (!file) {
    return { ok: false, message: '请选择要上传的视频' }
  }
  const contentType = resolveVideoContentType(file)
  if (!contentType) {
    return { ok: false, message: '仅支持 MP4 / WebM 视频，且扩展名需与文件类型一致' }
  }
  if (!file.size || file.size > MAX_VIDEO_SIZE) {
    return { ok: false, message: '视频大小必须大于 0 且不超过 500 MiB' }
  }
  return { ok: true, contentType: contentType }
}

/**
 * 封面上传前预校验：类型 → 扩展名一致性 → 大小
 * @param {File|Object} file
 * @returns {{ok: boolean, contentType?: string, message?: string}}
 */
export function validateCoverFile(file) {
  if (!file) {
    return { ok: false, message: '请选择视频封面图片' }
  }
  const contentType = resolveCoverContentType(file)
  if (!contentType) {
    return { ok: false, message: '封面仅支持 JPEG / PNG / WebP 图片，且扩展名需与文件类型一致' }
  }
  if (!file.size || file.size > MAX_COVER_SIZE) {
    return { ok: false, message: '封面大小必须大于 0 且不超过 10 MiB' }
  }
  return { ok: true, contentType: contentType }
}

/**
 * 是否可预览：手工粘贴的地址与上传回填的地址等价，只做协议/来源判断，不校验扩展名
 * @param {string} url
 * @returns {boolean}
 */
export function isPreviewableVideoUrl(url) {
  if (!url || typeof url !== 'string') return false
  const value = url.trim()
  if (!value) return false
  return /^https?:\/\//i.test(value) || value.indexOf('//') === 0 || /^blob:/i.test(value)
}

/**
 * 有效图片条目（剔除空串占位，与后端“空白视为未配置”一致）
 * @param {Array<string>} images
 * @returns {Array<string>}
 */
export function effectiveImages(images) {
  if (!Array.isArray(images)) return []
  return images.filter(item => typeof item === 'string' && item.trim() !== '')
}

function hasText(value) {
  return typeof value === 'string' && value.trim() !== ''
}

/**
 * 图片集与视频是否同时非空（INV-068 互斥冲突）
 * @param {Array<string>} images
 * @param {string} video
 * @returns {boolean}
 */
export function hasMediaConflict(images, video) {
  return effectiveImages(images).length > 0 && hasText(video)
}

/**
 * 保存前媒体选择校验（与后端保存入口同口径，只做前置拦截）
 * @param {Array<string>} images 图片集
 * @param {string} video 视频地址
 * @param {string} videoCover 封面地址
 * @returns {{ok: boolean, message?: string}}
 */
export function validateMediaSelection(images, video, videoCover) {
  const hasVideo = hasText(video)
  const hasCover = hasText(videoCover)
  if (hasMediaConflict(images, video)) {
    return { ok: false, message: '车型图片与展示视频不可同时存在，请二选一后再保存' }
  }
  if (hasVideo && !hasCover) {
    return { ok: false, message: '展示视频必须同时提供封面，请上传或填写封面地址' }
  }
  if (!hasVideo && hasCover) {
    return { ok: false, message: '展示视频封面必须伴随视频，请先上传视频或清空封面' }
  }
  return { ok: true }
}
