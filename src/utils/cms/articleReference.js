/**
 * 文章引用明细展示工具（MKT-CMS-DSN-CR-011 §24.2 / D-030）。
 *
 * 引用来源类型与后端 ExploreArticleReferenceSourceType 一致：
 * PAGE_ITEM 页面条目 / PAGE_TARGET 页面跳转目标 / CARD_ITEM 卡片条目 / CARD_TARGET 卡片跳转目标。
 * 删除交互：已发布不显示删除（先下线）；存在引用时改为「查看引用」，不提供强制删除。
 */
import { contentRowActions } from './exploreContent.js'

export const REFERENCE_SOURCE_TYPE_LABELS = {
  PAGE_ITEM: '页面条目',
  PAGE_TARGET: '页面跳转目标',
  CARD_ITEM: '卡片条目',
  CARD_TARGET: '卡片跳转目标'
}

export const TARGET_TYPE_LABELS = {
  ARTICLE: '文章详情',
  CARD: '卡片详情',
  ACTIVITY: '活动详情',
  H5: 'H5 页面',
  NATIVE: '原生页面'
}

/**
 * 引用来源类型中文标签
 *
 * @param {string} sourceType 来源类型
 * @returns {string} 中文标签
 */
export function referenceSourceTypeLabel(sourceType) {
  return REFERENCE_SOURCE_TYPE_LABELS[sourceType] || sourceType || '-'
}

/**
 * 页面版本文案：草稿 / 第 N 版 / 第 N 版 · 当前生效
 *
 * @param {object} reference 引用明细
 * @returns {string} 版本文案
 */
export function referencePageVersionLabel(reference) {
  if (reference.draft) return '草稿'
  const version = reference.pageVersion == null ? '' : '第 ' + reference.pageVersion + ' 版'
  if (!reference.current) return version || '历史版本'
  return (version ? version + ' · ' : '') + '当前生效'
}

/**
 * 频道 + 版本定位文案
 *
 * @param {object} reference 引用明细
 * @returns {string} 定位文案
 */
export function referencePageLocation(reference) {
  if (!reference || !reference.channelCode) return '-'
  const name = reference.channelName
    ? reference.channelName + '(' + reference.channelCode + ')'
    : reference.channelCode
  return name + ' · ' + referencePageVersionLabel(reference)
}

/**
 * 组件 + 排序定位文案
 *
 * @param {object} reference 引用明细
 * @returns {string} 组件定位
 */
export function referenceComponentText(reference) {
  if (!reference || !reference.componentType) return '-'
  return reference.sortNo == null
    ? reference.componentType
    : reference.componentType + ' · 第 ' + reference.sortNo + ' 条'
}

/**
 * 卡片 + 修订号定位文案
 *
 * @param {object} reference 引用明细
 * @returns {string} 卡片定位
 */
export function referenceCardText(reference) {
  if (!reference || !reference.cardId) return '-'
  const name = reference.cardName || reference.cardId
  const revision = reference.revisionNo == null ? '' : '修订 ' + reference.revisionNo
  return [name, revision, reference.cardCurrent ? '当前发布修订' : ''].filter(Boolean).join(' · ')
}

/**
 * 跳转目标类型文案
 *
 * @param {object} reference 引用明细
 * @returns {string} 目标类型
 */
export function referenceTargetText(reference) {
  if (!reference || !reference.targetType) return '-'
  return TARGET_TYPE_LABELS[reference.targetType] || reference.targetType
}

/**
 * 是否存在引用：后端 deletable=false 且非已发布
 *
 * @param {object} row 管理列表行
 * @returns {boolean} 是否存在引用
 */
export function articleHasReferences(row) {
  return !!row && row.deletable === false && row.publishState !== 'PUBLISHED'
}

/**
 * 文章行可用操作（发布 / 上线 / 下线 / 删除 / 查看引用）
 * 互斥规则：发布=存在草稿；上线=已下线；下线=已发布；删除=未被引用且非已发布；
 * 查看引用=非已发布且存在引用（替代删除入口，不做强制删除）。
 *
 * @param {object} row 管理列表行
 * @returns {{publish: boolean, online: boolean, offline: boolean,
 *   remove: boolean, references: boolean}} 可用操作
 */
export function articleRowActions(row) {
  return Object.assign({}, contentRowActions(row), { references: articleHasReferences(row) })
}
