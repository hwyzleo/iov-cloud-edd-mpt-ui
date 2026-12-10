/**
 * 探索页内容（卡片/文章/发布版本）状态与来源枚举中文标签。
 *
 * 与后端枚举保持一致：
 * - 修订状态 ExploreRevisionStatus：DRAFT / PUBLISHED；
 * - 根状态 ExploreContentStatus：PUBLISHED / OFFLINE；
 * - 发布版本状态 ExplorePageStatus：SCHEDULED / PUBLISHED / EXPIRED / OFFLINE / CANCELED（DRAFT 为唯一草稿）；
 * - 文章来源 ExploreSourceType：OFFICIAL / UGC_REFERENCE。
 */

export const REVISION_STATUS_LABELS = {
  DRAFT: '草稿',
  PUBLISHED: '已发布'
}

export const CONTENT_STATUS_LABELS = {
  PUBLISHED: '已发布',
  OFFLINE: '已下线'
}

/**
 * 发布状态（与后端 publishState 一致，活动域 §21.11 同源口径）：
 * UNPUBLISHED 尚无当前发布修订；PUBLISHED 已发布；OFFLINE 已下线。
 */
export const PUBLISH_STATE_LABELS = {
  UNPUBLISHED: '未发布',
  PUBLISHED: '已发布',
  OFFLINE: '已下线'
}

export const RELEASE_STATUS_LABELS = {
  DRAFT: '草稿',
  SCHEDULED: '待生效',
  PUBLISHED: '已生效',
  EXPIRED: '已到期',
  OFFLINE: '已下线',
  CANCELED: '已取消'
}

export const SOURCE_TYPE_LABELS = {
  OFFICIAL: '官方文章',
  UGC_REFERENCE: '用户内容引用'
}

/**
 * 修订状态标签
 *
 * @param {string} status 修订状态
 * @returns {string} 标签
 */
export function revisionStatusLabel(status) {
  return REVISION_STATUS_LABELS[status] || status || '-'
}

/**
 * 根状态标签
 *
 * @param {string} status 根状态
 * @returns {string} 标签
 */
export function contentStatusLabel(status) {
  return CONTENT_STATUS_LABELS[status] || status || '-'
}

/**
 * 发布版本状态标签
 *
 * @param {string} status 发布版本状态
 * @returns {string} 标签
 */
export function releaseStatusLabel(status) {
  return RELEASE_STATUS_LABELS[status] || status || '-'
}

/**
 * 文章来源标签
 *
 * @param {string} sourceType 来源类型
 * @returns {string} 标签
 */
export function sourceTypeLabel(sourceType) {
  return SOURCE_TYPE_LABELS[sourceType] || sourceType || '-'
}

/**
 * 解析内容发布状态（优先使用后端下发的 publishState，缺省回退根状态与当前修订组合）
 *
 * @param {object} row 管理列表行（卡片或文章）
 * @returns {string} UNPUBLISHED / PUBLISHED / OFFLINE
 */
export function resolvePublishState(row) {
  if (!row) return 'UNPUBLISHED'
  if (row.publishState) return row.publishState
  if (!row.currentRevisionId) return 'UNPUBLISHED'
  return row.status === 'OFFLINE' ? 'OFFLINE' : 'PUBLISHED'
}

/**
 * 发布状态标签
 *
 * @param {object|string} row 管理列表行或发布状态
 * @returns {string} 标签
 */
export function publishStateLabel(row) {
  const state = typeof row === 'string' ? row : resolvePublishState(row)
  return PUBLISH_STATE_LABELS[state] || state || '-'
}

/**
 * 内容行可用操作（按钮可见性）
 * 发布 = 存在草稿修订；上线 = 已下线且保留当前发布修订；下线 = 已发布；
 * 删除 = 未被页面/卡片引用的未上线内容（后端 deletable，且已下线或未发布）。
 *
 * @param {object} row 管理列表行（卡片或文章）
 * @returns {{publish: boolean, online: boolean, offline: boolean, remove: boolean}} 可用操作
 */
export function contentRowActions(row) {
  const state = resolvePublishState(row)
  const deletable = !!row && row.deletable === true
  return {
    publish: !!row && row.revisionStatus === 'DRAFT',
    online: state === 'OFFLINE',
    offline: state === 'PUBLISHED',
    remove: deletable && state !== 'PUBLISHED'
  }
}
