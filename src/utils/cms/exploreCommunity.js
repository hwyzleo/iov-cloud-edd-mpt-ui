/**
 * 探索页社区动态组件（MKT-CMS-DSN-CR-007 §20 / D-022）。
 *
 * 与后端保持一致：
 * - 社区信息流（COMMUNITY_FEED）与社区群组（COMMUNITY_GROUP）是**零条目**动态组件，
 *   页面发布只固定组件与受控配置，内容在读取时实时拉取社区只读服务；
 * - 管理端只维护受控配置（排序 / 群组类型 / 样式 / 列数），**不允许添加内容条目**；
 * - 配置取值与后端 `ExplorePageAppService` 校验保持一致，非法值后端返回 105009。
 */

export const COMMUNITY_FEED = 'COMMUNITY_FEED'

export const COMMUNITY_GROUP = 'COMMUNITY_GROUP'

export const COMMUNITY_COMPONENT_TYPES = [COMMUNITY_FEED, COMMUNITY_GROUP]

/**
 * 组件类型中文标签（含既有卡片与文章流）
 */
export const COMPONENT_TYPE_LABELS = {
  CARD_GRID: '卡片组件',
  ARTICLE_FEED: '文章信息流',
  COMMUNITY_FEED: '社区信息流',
  COMMUNITY_GROUP: '社区群组'
}

/**
 * 社区信息流排序
 */
export const COMMUNITY_FEED_SORTS = [
  { value: 'latest', label: '最新' },
  { value: 'hot', label: '热门' }
]

/**
 * 社区群组类型（空值表示不筛选）
 */
export const COMMUNITY_GROUP_TYPES = [
  { value: '', label: '全部群组' },
  { value: 'CAR_FRIEND', label: '车友群' },
  { value: 'INTEREST', label: '兴趣圈' }
]

/**
 * 社区群组展示样式
 */
export const COMMUNITY_GROUP_STYLES = [
  { value: 'ADAPTIVE_GRID', label: '自适应网格' },
  { value: 'HORIZONTAL_SCROLL', label: '横滑竖卡' },
  { value: 'IMAGE_TEXT_LIST', label: '左图右文' }
]

/**
 * 社区群组网格列数
 */
export const COMMUNITY_GROUP_COLUMNS = [2, 3, 4]

/**
 * 是否为社区动态组件（零条目、运行时读取）
 *
 * @param {string} type 组件类型
 * @returns {boolean} 是否社区组件
 */
export function isCommunityType(type) {
  return COMMUNITY_COMPONENT_TYPES.includes(type)
}

/**
 * 组件类型标签（未知类型回退原值）
 *
 * @param {string} type 组件类型
 * @returns {string} 中文标签
 */
export function componentTypeLabel(type) {
  return COMPONENT_TYPE_LABELS[type] || type || '-'
}

/**
 * 群组类型标签
 *
 * @param {string} groupType 群组类型
 * @returns {string} 中文标签
 */
export function communityGroupTypeLabel(groupType) {
  const matched = COMMUNITY_GROUP_TYPES.find(option => option.value === (groupType || ''))
  return matched ? matched.label : (groupType || '-')
}

/**
 * 新增组件时的默认受控配置
 *
 * @param {string} type 组件类型
 * @returns {object} 默认配置
 */
export function buildDefaultComponentConfig(type) {
  if (type === 'CARD_GRID') {
    return { title: '', style: 'ADAPTIVE_GRID', columns: 4 }
  }
  if (type === COMMUNITY_FEED) {
    return { title: '', sort: 'latest' }
  }
  if (type === COMMUNITY_GROUP) {
    return { title: '', groupType: '', style: 'ADAPTIVE_GRID', columns: 4 }
  }
  return { title: '' }
}

/**
 * 规范化社区组件受控配置（回显与提交共用）
 * <p>
 * 与后端 `ExplorePageAppService` 一致：信息流剥离样式/列数/群组类型；
 * 群组空类型不提交、非网格样式不提交列数。
 *
 * @param {string} type 组件类型
 * @param {object} config 原始配置
 * @returns {object} 规范化配置
 */
export function normalizeCommunityConfig(type, config) {
  const source = config || {}
  const normalized = {}
  if (source.title) {
    normalized.title = source.title
  }
  if (type === COMMUNITY_FEED) {
    normalized.sort = source.sort === 'hot' ? 'hot' : 'latest'
    return normalized
  }
  if (type === COMMUNITY_GROUP) {
    const groupType = source.groupType || ''
    if (groupType) {
      normalized.groupType = groupType
    }
    const style = COMMUNITY_GROUP_STYLES.some(option => option.value === source.style)
      ? source.style
      : 'ADAPTIVE_GRID'
    normalized.style = style
    if (style === 'ADAPTIVE_GRID') {
      const columns = Number(source.columns)
      normalized.columns = COMMUNITY_GROUP_COLUMNS.includes(columns) ? columns : 4
    }
    return normalized
  }
  return { ...source }
}

/**
 * 组件展示摘要（管理端列表辅助文案）
 *
 * @param {object} component 组件
 * @returns {string} 摘要
 */
export function communityConfigSummary(component) {
  if (!component) {
    return ''
  }
  if (component.type === COMMUNITY_FEED) {
    const option = COMMUNITY_FEED_SORTS.find(item => item.value === (component.config || {}).sort)
    return '社区实时读取 · ' + (option ? option.label : '最新')
  }
  if (component.type === COMMUNITY_GROUP) {
    const config = component.config || {}
    const style = COMMUNITY_GROUP_STYLES.find(item => item.value === config.style)
    const parts = [communityGroupTypeLabel(config.groupType), style ? style.label : '自适应网格']
    if ((config.style || 'ADAPTIVE_GRID') === 'ADAPTIVE_GRID') {
      parts.push((config.columns || 4) + ' 列')
    }
    return '社区实时读取 · ' + parts.join(' · ')
  }
  return ''
}
