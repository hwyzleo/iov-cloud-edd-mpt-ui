/**
 * EDD-UMR 消息管理表单与展示工具（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 消息正文由 MC 模板 + 白名单 params 渲染；浏览器只做提示校验，
 * 最终以 EDD-UMR 后端校验结果为准。
 */

export const MESSAGE_STATE_DRAFT = 'DRAFT'
export const MESSAGE_STATE_PUBLISHED = 'PUBLISHED'
export const MESSAGE_STATE_REVOKED = 'REVOKED'

export const MESSAGE_TARGET_ALL = 'ALL'
export const MESSAGE_TARGET_LIST = 'LIST'

export const MESSAGE_STATE_OPTIONS = [
  { value: MESSAGE_STATE_DRAFT, label: '草稿', tagType: 'info' },
  { value: MESSAGE_STATE_PUBLISHED, label: '已发布', tagType: 'success' },
  { value: MESSAGE_STATE_REVOKED, label: '已撤回', tagType: 'warning' }
]

export const MESSAGE_SOURCE_OPTIONS = [
  { value: 'API', label: '业务接口' },
  { value: 'MPT', label: '后台发布' }
]

export const MESSAGE_TARGET_OPTIONS = [
  { value: MESSAGE_TARGET_ALL, label: '全员公告' },
  { value: MESSAGE_TARGET_LIST, label: '指定账号' }
]

export const MESSAGE_READ_STATE_OPTIONS = [
  { value: 'UNREAD', label: '未读' },
  { value: 'READ', label: '已读' }
]

export const EMPTY_TEXT = '-'
export const MAX_ACCOUNT_IDS = 500
export const MAX_TTL_DAYS = 365
export const MAX_BIZ_KEY_LENGTH = 64
export const MAX_DEEP_LINK_LENGTH = 512
export const ALLOWED_DEEP_LINK_PREFIXES = ['https://', 'iovapp://']

export const MESSAGE_DETAIL_FIELDS = [
  'id',
  'categoryCode',
  'title',
  'content',
  'templateCode',
  'source',
  'targetType',
  'targetAccountIds',
  'deepLink',
  'bizParams',
  'bizKey',
  'state',
  'publishTime',
  'revokeTime',
  'expireTime',
  'pushEnabled',
  'pushTemplateCode',
  'rowVersion',
  'rowValid',
  'createTime',
  'modifyTime'
]

function trimToUndefined(value) {
  if (value === undefined || value === null) {
    return undefined
  }
  const text = String(value).trim()
  return text === '' ? undefined : text
}

export function findStateOption(state) {
  return MESSAGE_STATE_OPTIONS.find(item => item.value === state)
}

export function messageStateLabel(state) {
  const option = findStateOption(state)
  return option ? option.label : EMPTY_TEXT
}

export function messageStateTagType(state) {
  const option = findStateOption(state)
  return option ? option.tagType : 'info'
}

export function messageSourceLabel(source) {
  const option = MESSAGE_SOURCE_OPTIONS.find(item => item.value === source)
  return option ? option.label : EMPTY_TEXT
}

export function messageTargetLabel(targetType) {
  const option = MESSAGE_TARGET_OPTIONS.find(item => item.value === targetType)
  return option ? option.label : EMPTY_TEXT
}

export function canEditMessage(state) {
  return state === MESSAGE_STATE_DRAFT
}

export function canPublishMessage(state) {
  return state === MESSAGE_STATE_DRAFT
}

export function canRevokeMessage(state) {
  return state === MESSAGE_STATE_PUBLISHED
}

export function canRemoveMessage(state) {
  return state === MESSAGE_STATE_DRAFT
}

export function emptyMessageForm() {
  return {
    id: undefined,
    rowVersion: undefined,
    categoryCode: '',
    templateCode: '',
    declaredParams: [],
    params: {},
    deepLink: '',
    bizParams: {},
    targetType: MESSAGE_TARGET_ALL,
    accountIdsText: '',
    ttlDays: 180,
    pushEnabled: false,
    pushTemplateCode: '',
    bizKey: ''
  }
}

/**
 * 解析多行/逗号/分号/空白分隔的账号列表，去重保序。
 */
export function parseAccountIds(text) {
  if (text === undefined || text === null) {
    return []
  }
  const parts = String(text)
    .split(/[\s,;，；、]+/)
    .map(item => item.trim())
    .filter(item => item !== '')
  const unique = []
  parts.forEach(item => {
    if (!unique.includes(item)) {
      unique.push(item)
    }
  })
  return unique
}

/**
 * 从 MC 模板 msgConfig 中读取声明的变量键（支持对象或 JSON 字符串）。
 */
export function extractTemplateParams(msgConfig) {
  let config = msgConfig
  if (typeof config === 'string') {
    const text = config.trim()
    if (text === '') {
      return []
    }
    try {
      config = JSON.parse(text)
    } catch (e) {
      return []
    }
  }
  if (!config || typeof config !== 'object' || !Array.isArray(config.params)) {
    return []
  }
  return config.params.filter(item => typeof item === 'string' && item !== '')
}

/**
 * 按模板声明键构造参数输入对象，保留已填值。
 */
export function buildParamModel(declaredParams, existing) {
  const model = {}
  const source = existing || {}
  const keys = declaredParams || []
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    if (source[key] !== undefined && source[key] !== null) {
      model[key] = source[key]
    }
  }
  return model
}

/**
 * 消息分页参数：空白条件不传，时间范围映射 beginTime/endTime。
 */
export function buildMessageQuery(params) {
  const source = params || {}
  const query = {
    pageNum: source.pageNum || 1,
    pageSize: source.pageSize || 10,
    rowValid: source.rowValid === undefined || source.rowValid === null || source.rowValid === ''
      ? 1
      : source.rowValid
  }
  const fields = ['categoryCode', 'templateCode', 'state', 'source', 'targetType', 'title', 'bizKey']
  fields.forEach(field => {
    const value = trimToUndefined(source[field])
    if (value !== undefined) {
      query[field] = value
    }
  })
  if (Array.isArray(source.dateRange) && source.dateRange.length === 2) {
    const beginTime = trimToUndefined(source.dateRange[0])
    const endTime = trimToUndefined(source.dateRange[1])
    if (beginTime !== undefined) {
      query.beginTime = beginTime
    }
    if (endTime !== undefined) {
      query.endTime = endTime
    }
  }
  return query
}

/**
 * 组装参数：仅保留声明键与非空值。
 */
function collectDeclaredValues(declaredParams, values) {
  const result = {}
  const source = values || {}
  const keys = declaredParams || []
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i]
    const value = trimToUndefined(source[key])
    if (value !== undefined) {
      result[key] = value
    }
  }
  return result
}

/**
 * 新增/修改载荷：ALL 不传账号数组，LIST 传去重后的账号数组。
 */
export function buildMessagePayload(form) {
  const source = form || {}
  const targetType = source.targetType || MESSAGE_TARGET_ALL
  const payload = {
    categoryCode: String(source.categoryCode || '').trim(),
    templateCode: String(source.templateCode || '').trim(),
    params: collectDeclaredValues(source.declaredParams, source.params),
    deepLink: trimToUndefined(source.deepLink),
    bizParams: collectDeclaredValues(source.declaredParams, source.bizParams),
    targetType: targetType,
    targetAccountIds: targetType === MESSAGE_TARGET_LIST ? parseAccountIds(source.accountIdsText) : null,
    ttlDays: source.ttlDays === undefined || source.ttlDays === null || source.ttlDays === ''
      ? undefined
      : Number(source.ttlDays),
    pushEnabled: !!source.pushEnabled,
    pushTemplateCode: source.pushEnabled ? trimToUndefined(source.pushTemplateCode) : undefined,
    bizKey: trimToUndefined(source.bizKey)
  }
  if (source.id !== undefined && source.id !== null) {
    payload.id = source.id
    payload.rowVersion = source.rowVersion
  }
  return payload
}

/**
 * 表单校验：返回错误文案，空串表示通过。
 */
export function validateMessageForm(form) {
  const source = form || {}
  if (!trimToUndefined(source.categoryCode)) {
    return '请选择消息分类'
  }
  if (!trimToUndefined(source.templateCode)) {
    return '请选择消息模板（type=MC）'
  }
  const declared = source.declaredParams || []
  const params = source.params || {}
  for (let i = 0; i < declared.length; i++) {
    if (trimToUndefined(params[declared[i]]) === undefined) {
      return '模板变量不能为空：' + declared[i]
    }
  }
  const deepLink = trimToUndefined(source.deepLink)
  if (deepLink !== undefined) {
    if (deepLink.length > MAX_DEEP_LINK_LENGTH) {
      return 'deepLink 长度不能超过 ' + MAX_DEEP_LINK_LENGTH
    }
    const allowed = ALLOWED_DEEP_LINK_PREFIXES.some(prefix => deepLink.startsWith(prefix))
    if (!allowed) {
      return 'deepLink 仅允许 https:// 或 iovapp:// 前缀'
    }
  }
  if ((source.targetType || MESSAGE_TARGET_ALL) === MESSAGE_TARGET_LIST) {
    const accountIds = parseAccountIds(source.accountIdsText)
    if (accountIds.length === 0) {
      return 'targetType=LIST 时必须填写至少一个账号'
    }
    if (accountIds.length > MAX_ACCOUNT_IDS) {
      return '单次账号数量不能超过 ' + MAX_ACCOUNT_IDS
    }
  }
  if (source.ttlDays !== undefined && source.ttlDays !== null && source.ttlDays !== '') {
    const ttl = Number(source.ttlDays)
    if (!Number.isInteger(ttl) || ttl < 1 || ttl > MAX_TTL_DAYS) {
      return '有效期天数必须为 1～' + MAX_TTL_DAYS + ' 的整数'
    }
  }
  if (source.pushEnabled && !trimToUndefined(source.pushTemplateCode)) {
    return '开启推送时必须选择推送模板（type=MP）'
  }
  const bizKey = trimToUndefined(source.bizKey)
  if (bizKey !== undefined && bizKey.length > MAX_BIZ_KEY_LENGTH) {
    return 'bizKey 长度不能超过 ' + MAX_BIZ_KEY_LENGTH
  }
  return ''
}

/**
 * 编辑回填：后端不返回 params 原文，声明键取自所选模板，值需重新填写。
 */
export function toMessageForm(detail, declaredParams) {
  const source = detail || {}
  return {
    id: source.id,
    rowVersion: source.rowVersion,
    categoryCode: source.categoryCode || '',
    templateCode: source.templateCode || '',
    declaredParams: declaredParams || [],
    params: {},
    deepLink: source.deepLink || '',
    bizParams: buildParamModel(declaredParams, source.bizParams),
    targetType: source.targetType || MESSAGE_TARGET_ALL,
    accountIdsText: Array.isArray(source.targetAccountIds) ? source.targetAccountIds.join('\n') : '',
    ttlDays: 180,
    pushEnabled: !!source.pushEnabled,
    pushTemplateCode: source.pushTemplateCode || '',
    bizKey: source.bizKey || ''
  }
}

/**
 * 白名单投影：详情仅展示设计约定的字段。
 */
export function toMessageDetail(row) {
  const source = row || {}
  const detail = {}
  MESSAGE_DETAIL_FIELDS.forEach(field => {
    if (source[field] !== undefined) {
      detail[field] = source[field]
    }
  })
  return detail
}
