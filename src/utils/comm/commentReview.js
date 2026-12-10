/**
 * 社区管理 · 评论审核：所属对象 / 评论人展示文案与账号、活动枚举中文标签。
 *
 * 与后端契约保持一致：
 * - 评论审核列表项（CommCommentView）：bizType（POST / ACTIVITY）、bizId、postId（活动评论为 null）、
 *   userId、authorName（CIAM 昵称，缺失为 null）、authorAvatarUrl（缺失为 null）；
 * - 评论人账号详情（sec-ciam UserDetail）：userStatus / gender / identityType / registerSource；
 * - 活动详情（mkt-cms ActivityView）：publishState / phase / published|draft（正文、图片、评论与点赞开关）。
 */

export const COMMENT_TARGET_TYPE_LABELS = {
  POST: '帖子',
  ACTIVITY: '活动'
}

export const USER_STATUS_LABELS = {
  0: '待验证',
  1: '正常',
  2: '已锁定',
  3: '已禁用',
  4: '注销处理中',
  5: '已注销'
}

export const USER_STATUS_TAG_TYPES = {
  0: 'info',
  1: 'success',
  2: 'warning',
  3: 'danger',
  4: 'warning',
  5: 'info'
}

export const REGISTER_SOURCE_LABELS = {
  mobile: '手机号注册',
  email: '邮箱注册',
  wechat: '微信注册',
  apple: 'Apple注册',
  google: 'Google注册',
  wechat_mini_program: '微信小程序注册',
  wechat_h5: '微信H5注册',
  app_ios: 'iOS App注册',
  app_android: 'Android App注册',
  admin_mobile: '后台手机号创建',
  admin_email: '后台邮箱创建',
  ADMIN_MOBILE: '后台手机号创建',
  ADMIN_EMAIL: '后台邮箱创建'
}

export const GENDER_LABELS = {
  0: '未知',
  1: '男',
  2: '女'
}

export const IDENTITY_TYPE_LABELS = {
  mobile: '手机号',
  email: '邮箱',
  wechat: '微信',
  apple: 'Apple',
  google: 'Google',
  local_mobile: '本机手机号'
}

export const ACTIVITY_PUBLISH_STATE_LABELS = {
  UNPUBLISHED: '未发布',
  PUBLISHED: '已发布',
  OFFLINE: '已下线'
}

export const ACTIVITY_PUBLISH_STATE_TAG_TYPES = {
  UNPUBLISHED: 'info',
  PUBLISHED: 'success',
  OFFLINE: 'danger'
}

export const ACTIVITY_PHASE_LABELS = {
  UPCOMING: '未开始',
  ONGOING: '进行中',
  ENDED: '已结束'
}

export const ACTIVITY_PHASE_TAG_TYPES = {
  UPCOMING: 'warning',
  ONGOING: 'success',
  ENDED: 'info'
}

/**
 * 评论所属对象标识（活动评论取 bizId；兼容仅回填 post_id 的历史行）
 *
 * @param {object} comment 评论列表行
 * @returns {string} 所属对象标识，缺失返回空串
 */
export function commentTargetId(comment) {
  const row = comment || {}
  return row.bizId || row.postId || ''
}

/**
 * 评论所属对象展示文案（活动 · {bizId} / 帖子 · {bizId|postId}）
 *
 * @param {object} comment 评论列表行
 * @returns {string} 展示文案
 */
export function commentTargetText(comment) {
  const row = comment || {}
  const targetId = commentTargetId(row)
  if (!targetId) {
    return '-'
  }
  const typeLabel = COMMENT_TARGET_TYPE_LABELS[row.bizType] || COMMENT_TARGET_TYPE_LABELS.POST
  return typeLabel + ' · ' + targetId
}

/**
 * 评论人展示文案（昵称（userId）；昵称缺失时仅展示 userId，不用占位串冒充昵称）
 *
 * @param {object} comment 评论列表行
 * @returns {string} 展示文案
 */
export function commentAuthorText(comment) {
  const row = comment || {}
  if (!row.userId) {
    return '-'
  }
  return row.authorName ? row.authorName + '（' + row.userId + '）' : row.userId
}

/**
 * 账号状态标签
 *
 * @param {number|string} status 账号状态（CIAM userStatus）
 * @returns {string} 标签
 */
export function userStatusLabel(status) {
  const label = USER_STATUS_LABELS[status]
  return label || '未知'
}

/**
 * 账号状态标签颜色
 *
 * @param {number|string} status 账号状态（CIAM userStatus）
 * @returns {string} el-tag type
 */
export function userStatusTag(status) {
  return USER_STATUS_TAG_TYPES[status] || 'info'
}

/**
 * 注册来源标签
 *
 * @param {string} source 注册来源
 * @returns {string} 标签
 */
export function registerSourceLabel(source) {
  if (!source) {
    return '-'
  }
  return REGISTER_SOURCE_LABELS[source] || source
}

/**
 * 性别标签
 *
 * @param {number} gender 性别
 * @returns {string} 标签
 */
export function genderLabel(gender) {
  const label = GENDER_LABELS[gender]
  return label || '未知'
}

/**
 * 登录标识类型标签
 *
 * @param {string} identityType 标识类型（mobile / email / ...）
 * @returns {string} 标签
 */
export function identityTypeLabel(identityType) {
  if (!identityType) {
    return '-'
  }
  return IDENTITY_TYPE_LABELS[identityType] || identityType
}

/**
 * 活动发布状态（缺省 publishState 时按是否存在发布修订推导）
 *
 * @param {object} activity 活动详情
 * @returns {string} UNPUBLISHED / PUBLISHED / OFFLINE
 */
export function activityPublishState(activity) {
  const data = activity || {}
  if (data.publishState) {
    return data.publishState
  }
  if (!data.published) {
    return 'UNPUBLISHED'
  }
  return data.status === 'OFFLINE' ? 'OFFLINE' : 'PUBLISHED'
}

/**
 * 活动发布状态标签
 *
 * @param {object} activity 活动详情
 * @returns {string} 标签
 */
export function activityPublishStateLabel(activity) {
  const state = activityPublishState(activity)
  return ACTIVITY_PUBLISH_STATE_LABELS[state] || state
}

/**
 * 活动发布状态标签颜色
 *
 * @param {object} activity 活动详情
 * @returns {string} el-tag type
 */
export function activityPublishStateTag(activity) {
  return ACTIVITY_PUBLISH_STATE_TAG_TYPES[activityPublishState(activity)] || 'info'
}

/**
 * 活动展示状态标签
 *
 * @param {string} phase 展示状态
 * @returns {string} 标签
 */
export function activityPhaseLabel(phase) {
  return ACTIVITY_PHASE_LABELS[phase] || '-'
}

/**
 * 活动展示状态标签颜色
 *
 * @param {string} phase 展示状态
 * @returns {string} el-tag type
 */
export function activityPhaseTag(phase) {
  return ACTIVITY_PHASE_TAG_TYPES[phase] || 'info'
}

/**
 * 活动正文/图片等展示口径：已发布修订优先，未发布时回退草稿
 *
 * @param {object} activity 活动详情
 * @returns {object|null} 展示修订
 */
export function activityDisplayRevision(activity) {
  const data = activity || {}
  return data.published || data.draft || null
}
