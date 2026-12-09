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
