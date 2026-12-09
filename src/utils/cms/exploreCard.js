/**
 * 探索页卡片跳转模式与图集（MKT-CMS-DSN-CR-006 §19）。
 *
 * 与后端保持一致：
 * - 卡片详情（本卡片，默认）= target 为空，卡片打开本卡片详情页，允许维护多篇文章；
 * - 文章详情 / 其他卡片详情 / H5 / 原生 = target 明确，禁止维护文章列表；
 * - 轮播样式（CAROUSEL）引用的卡片必须配置非空目标。
 */

export const CARD_DETAIL = 'CARD_DETAIL'

export const CARD_MODES = ['CARD_DETAIL', 'ARTICLE', 'CARD', 'ACTIVITY', 'H5', 'NATIVE']

export const CARD_MODE_LABELS = {
  CARD_DETAIL: '卡片详情（本卡片）',
  ARTICLE: '文章详情',
  CARD: '卡片详情（其他卡片）',
  ACTIVITY: '活动详情',
  H5: 'H5 页面',
  NATIVE: '原生页面'
}

export const CARD_STYLES = ['CAROUSEL', 'ADAPTIVE_GRID', 'HORIZONTAL_SCROLL', 'IMAGE_TEXT_LIST']

export const CARD_STYLE_LABELS = {
  CAROUSEL: '轮播',
  ADAPTIVE_GRID: '自适应网格',
  HORIZONTAL_SCROLL: '横滑竖卡',
  IMAGE_TEXT_LIST: '左图右文'
}

/**
 * 跳转类型标签
 *
 * @param {string} mode 跳转模式
 * @returns {string} 标签
 */
export function cardModeLabel(mode) {
  return CARD_MODE_LABELS[mode] || mode || '-'
}

/**
 * 编辑回显：把服务端 target 归一为表单模式
 *
 * @param {object|null} target 服务端跳转目标
 * @returns {object} 表单跳转目标
 */
export function normalizeCardTarget(target) {
  if (!target || !target.type) {
    return { type: CARD_DETAIL }
  }
  if (target.type === 'ARTICLE') {
    return {
      type: 'ARTICLE',
      articleId: target.articleId || target.refId || '',
      revisionId: target.revisionId || ''
    }
  }
  if (target.type === 'CARD') {
    return {
      type: 'CARD',
      cardId: target.cardId || target.refId || '',
      revisionId: target.revisionId || ''
    }
  }
  if (target.type === 'ACTIVITY') {
    return { type: 'ACTIVITY', activityId: target.activityId || target.refId || '' }
  }
  if (target.type === 'H5') {
    return { type: 'H5', url: target.url || '' }
  }
  if (target.type === 'NATIVE') {
    return { type: 'NATIVE', routeCode: target.routeCode || '', params: target.params || {}}
  }
  // 未知类型不再默认为 NATIVE（会导致后端按原生路由校验失败），回退为卡片详情并保留原文
  return { type: CARD_DETAIL }
}

/**
 * 当前模式是否允许维护文章列表
 *
 * @param {string} mode 跳转模式
 * @returns {boolean} 是否允许
 */
export function isArticleListAllowed(mode) {
  return (mode || CARD_DETAIL) === CARD_DETAIL
}

/**
 * 提交载荷中的 target：本卡片详情模式必须为空
 *
 * @param {object|null} target 表单跳转目标
 * @returns {object|null} 提交目标
 */
export function buildCardTargetPayload(target) {
  if (!target || !target.type || target.type === CARD_DETAIL) {
    return null
  }
  if (target.type === 'ARTICLE') {
    return { type: 'ARTICLE', articleId: target.articleId, revisionId: target.revisionId }
  }
  if (target.type === 'CARD') {
    return { type: 'CARD', cardId: target.cardId, revisionId: target.revisionId }
  }
  if (target.type === 'ACTIVITY') {
    return { type: 'ACTIVITY', activityId: target.activityId }
  }
  if (target.type === 'H5') {
    return { type: 'H5', url: target.url }
  }
  if (target.type === 'NATIVE') {
    return { type: 'NATIVE', routeCode: target.routeCode, params: target.params || {}}
  }
  // 未知类型不得伪装成 NATIVE（后端会按原生路由白名单校验并拒绝）
  return null
}

/**
 * 编辑回显：图集归一（兼容只有封面的历史卡片）
 *
 * @param {object} form 服务端卡片视图
 * @returns {Array} 有序图集
 */
export function normalizeCardImages(form) {
  const images = (form && form.images) || []
  const source = images.length > 0
    ? images.slice()
    : (form && form.cover && form.cover.url) ? [form.cover] : []
  return source.map(image => ({
    ...image,
    showInDetail: image.showInDetail !== false
  }))
}

/**
 * 构造卡片保存草稿载荷
 *
 * @param {object} form 卡片表单
 * @param {Array} items 已选文章（按人工顺序）
 * @param {object|null} target 表单跳转目标
 * @returns {object} 请求载荷
 */
export function buildCardSavePayload(form, items, target) {
  const mode = (target && target.type) || CARD_DETAIL
  return {
    name: form.name,
    summary: form.summary,
    images: normalizeCardImages(form),
    target: buildCardTargetPayload(target),
    articleRevisionIds: isArticleListAllowed(mode)
      ? (items || []).map(item => item.articleRevisionId)
      : [],
    lockVersion: form.lockVersion
  }
}
