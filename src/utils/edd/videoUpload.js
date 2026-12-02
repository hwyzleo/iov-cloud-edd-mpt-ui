// EDD-OSS 视频上传前端校验（EDD-OSS-DSN-CR-004 §43.1）
// 前端校验不能替代后端校验与 COS HEAD 核验；这里只做文件选择阶段的前置拦截。

// 单视频上限 500 MiB（与 oss.video.max-size-bytes 默认值一致）
export const MAX_VIDEO_SIZE = 500 * 1024 * 1024
// 封面上限 10 MiB（与 oss.video.cover-max-size-bytes 默认值一致）
export const MAX_COVER_SIZE = 10 * 1024 * 1024

// 允许的视频 MIME 与扩展名（与后端 VideoMimeType 白名单一致）
export const VIDEO_ALLOWED_EXTENSIONS = {
  'video/mp4': ['mp4'],
  'video/webm': ['webm']
}

// 允许的封面 MIME 与扩展名（与后端 ImageMimeType 白名单一致）
export const COVER_ALLOWED_EXTENSIONS = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp']
}

// 上传阶段文案：失败提示需要区分申请、直传与完成确认
export const UPLOAD_STAGE = {
  TICKET: '申请上传',
  VIDEO: '视频直传 COS',
  COVER: '封面直传 COS',
  COMPLETE: '完成确认'
}

/** 解析文件 MIME；浏览器未给出 MIME 时按扩展名推断 */
export function resolveContentType(file, allowedExtensions) {
  if (!file) return null
  const name = file.name || ''
  const ext = (name.indexOf('.') >= 0 ? name.split('.').pop() : '').toLowerCase()
  if (!ext) return null
  const declared = (file.type || '').toLowerCase()
  if (declared && allowedExtensions[declared]) {
    // 浏览器声明的 MIME 属于白名单时，扩展名必须一致，禁止以扩展名覆盖不一致的声明
    return allowedExtensions[declared].indexOf(ext) >= 0 ? declared : null
  }
  // 未声明或声明为 application/octet-stream 等非白名单值时，按扩展名推断
  const inferred = Object.keys(allowedExtensions).find(mime => allowedExtensions[mime].indexOf(ext) >= 0)
  return inferred || null
}

/** 校验视频文件：单文件、MP4/WebM、≤500 MiB */
export function validateVideoFile(file) {
  if (!file) {
    return { valid: false, contentType: null, message: '请选择视频文件' }
  }
  const contentType = resolveContentType(file, VIDEO_ALLOWED_EXTENSIONS)
  if (!contentType) {
    return { valid: false, contentType: null, message: '仅支持 MP4 / WebM 视频，且扩展名需与格式一致' }
  }
  if (Number(file.size) > MAX_VIDEO_SIZE) {
    return { valid: false, contentType, message: '视频大小不能超过 500 MiB' }
  }
  if (Number(file.size) <= 0) {
    return { valid: false, contentType, message: '视频文件为空' }
  }
  return { valid: true, contentType, message: '' }
}

/** 校验可选封面：JPEG/PNG/WebP、≤10 MiB */
export function validateCoverFile(file) {
  if (!file) {
    return { valid: false, contentType: null, message: '请选择封面图片' }
  }
  const contentType = resolveContentType(file, COVER_ALLOWED_EXTENSIONS)
  if (!contentType) {
    return { valid: false, contentType: null, message: '封面仅支持 JPEG / PNG / WebP，且扩展名需与格式一致' }
  }
  if (Number(file.size) > MAX_COVER_SIZE) {
    return { valid: false, contentType, message: '封面大小不能超过 10 MiB' }
  }
  if (Number(file.size) <= 0) {
    return { valid: false, contentType, message: '封面文件为空' }
  }
  return { valid: true, contentType, message: '' }
}
