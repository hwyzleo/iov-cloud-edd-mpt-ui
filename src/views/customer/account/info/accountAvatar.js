/**
 * MPT 账号头像上传（SEC-CIAM-DSN-CR-012 §17.2 / §17.7）
 *
 * 与 APP 头像共用同一套能力：申请预签名 → 浏览器直传 COS → 完成确认；
 * 差异仅在于 userId 来自路径（管理员为他人上传），avatar_url 仍由完成确认唯一写入。
 * 校验与直传实现复用个人中心已核定的 EDD-OSS 直传模块，避免出现第二套写入/校验逻辑。
 */
import {
  UPLOAD_STAGE,
  putAvatarToCos,
  stageFailureMessage,
  validateAvatarFile
} from '../../../system/user/profile/avatarUpload'

/** MPT 后台可创建的账号类型（域标签值，与 ciam_user_identity.identity_type 一致） */
export const ACCOUNT_IDENTITY_TYPES = ['mobile', 'email']

/**
 * 账号类型归一为域标签值（兼容旧表单提交的大写 MOBILE/EMAIL）。
 *
 * @param {string} identityType 表单值
 * @returns {string} mobile 或 email（非法值回退 mobile，交由后端 701001 兜底）
 */
export function normalizeIdentityType(identityType) {
  const value = (identityType || '').trim().toLowerCase()
  return ACCOUNT_IDENTITY_TYPES.indexOf(value) >= 0 ? value : 'mobile'
}

/**
 * 文件前置校验（图片类型、非空、≤10 MiB）。
 *
 * @param {File} file 浏览器选择的文件
 */
export function validateAccountAvatarFile(file) {
  return validateAvatarFile(file)
}

/**
 * 阶段化失败提示（申请/直传/完成三阶段）。
 *
 * @param {string} stage 失败阶段
 * @param {*} error 异常
 */
export function describeAvatarFailure(stage, error) {
  if (!stage) {
    return { message: (error && error.message) || '头像上传失败', alreadyNotified: false }
  }
  return stageFailureMessage(stage, error)
}

/**
 * 上传账号头像：申请凭证 → 直传 COS → 完成确认。
 *
 * @param {Object} options 参数
 * @param {string} options.userId 目标账号（新增时取创建接口返回的 userId）
 * @param {File} options.file 浏览器选择的图片
 * @param {Function} options.requestTicket 申请凭证 (userId, payload) => Promise
 * @param {Function} options.completeUpload 完成确认 (userId, uploadId) => Promise
 * @param {Function} [options.fetchImpl] 测试注入的 fetch
 * @returns {Promise<{avatarUrl: string, objectId: string, uploadId: string}>} 已生效头像
 */
export function uploadAccountAvatar(options) {
  const { userId, file, requestTicket, completeUpload, fetchImpl } = options || {}

  const check = validateAvatarFile(file)
  if (!check.ok) {
    const error = new Error(check.message)
    error.stage = null
    return Promise.reject(error)
  }
  if (!userId) {
    const error = new Error('缺少账号ID，请先保存账号后再上传头像')
    error.stage = null
    return Promise.reject(error)
  }
  if (typeof requestTicket !== 'function' || typeof completeUpload !== 'function') {
    return Promise.reject(new Error('头像上传依赖未注入'))
  }

  const contentType = (file.type || '').toLowerCase()
  let stage = UPLOAD_STAGE.TICKET

  return Promise.resolve(requestTicket(userId, {
    originalFilename: file.name || 'avatar',
    contentType,
    size: file.size
  })).then(response => {
    const ticket = unwrap(response)
    stage = UPLOAD_STAGE.COS
    return putAvatarToCos(ticket.uploadUrl, file, ticket.contentType || contentType, fetchImpl)
      .then(() => ticket)
  }).then(ticket => {
    stage = UPLOAD_STAGE.COMPLETE
    return Promise.resolve(completeUpload(userId, ticket.uploadId)).then(response => {
      const result = unwrap(response)
      return {
        avatarUrl: result.avatarUrl,
        objectId: result.objectId,
        uploadId: ticket.uploadId
      }
    })
  }).catch(error => {
    if (error && typeof error === 'object') {
      error.stage = stage
    }
    throw error
  })
}

/** 兼容 axios 拦截器返回的 ApiResponse 信封与裸对象 */
function unwrap(response) {
  if (!response) {
    return {}
  }
  return response.data && typeof response.data === 'object' ? response.data : response
}
