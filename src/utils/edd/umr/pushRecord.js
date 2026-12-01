/**
 * EDD-UMR 推送记录只读展示工具（EDD-UMR-DSN-CR-003 §5.3）。
 *
 * 仅暴露白名单字段：不出现 vin_hash、VIN 明文、pushToken、extras 原文。
 */

export const PUSH_RECORD_STATE_OPTIONS = [
  { value: 'PENDING', label: '处理中', tagType: 'warning' },
  { value: 'SENT', label: '至少一台通道受理', tagType: 'success' },
  { value: 'FAILED', label: '失败', tagType: 'danger' }
]

export const PUSH_RECORD_DETAIL_FIELDS = [
  'id',
  'operationId',
  'eventType',
  'accountId',
  'bizKey',
  'templateCode',
  'state',
  'retryCount',
  'nextRetryTime',
  'externalCode',
  'externalMsgId',
  'failReason',
  'occurredAt',
  'createTime',
  'sentTime',
  'finishTime',
  'expireTime',
  'vinMasked'
]

export const PUSH_RECORD_TIMELINE_FIELDS = [
  { key: 'occurredAt', label: '业务发生时间' },
  { key: 'createTime', label: '受理时间' },
  { key: 'nextRetryTime', label: '下次重试时间' },
  { key: 'sentTime', label: '通道受理时间' },
  { key: 'finishTime', label: '终态时间' },
  { key: 'expireTime', label: '记录到期时间' }
]

export const EMPTY_TEXT = '-'

export function findStateOption(state) {
  return PUSH_RECORD_STATE_OPTIONS.find(item => item.value === state)
}

export function pushRecordStateLabel(state) {
  const option = findStateOption(state)
  return option ? option.label : EMPTY_TEXT
}

export function pushRecordStateTagType(state) {
  const option = findStateOption(state)
  return option ? option.tagType : 'info'
}

/**
 * 白名单投影：即使后端或调试数据混入敏感字段，页面也不会渲染。
 */
export function toPushRecordDetail(row) {
  const source = row || {}
  const detail = {}
  PUSH_RECORD_DETAIL_FIELDS.forEach(field => {
    if (source[field] !== undefined) {
      detail[field] = source[field]
    }
  })
  return detail
}

export function buildPushRecordTimeline(row) {
  const source = row || {}
  return PUSH_RECORD_TIMELINE_FIELDS.map(item => {
    return { key: item.key, label: item.label, value: source[item.key] }
  })
}

function trimToUndefined(value) {
  if (value === undefined || value === null) {
    return undefined
  }
  const text = String(value).trim()
  return text === '' ? undefined : text
}

/**
 * 记录分页参数：统一 pageNum/pageSize，空白条件不传。
 * 时间范围使用 UMR 既有 beginTime/endTime（后端按 UTC 解释）。
 */
export function buildPushRecordQuery(params) {
  const source = params || {}
  const query = {
    pageNum: source.pageNum || 1,
    pageSize: source.pageSize || 10
  }
  const fields = ['operationId', 'accountId', 'state', 'eventType', 'bizKey']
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
 * 模板分页参数：rowValid 默认查询有效模板（与后端 effectiveRowValid 一致）。
 */
export function buildTemplateQuery(params) {
  const source = params || {}
  const query = {
    pageNum: source.pageNum || 1,
    pageSize: source.pageSize || 10,
    rowValid: source.rowValid === undefined || source.rowValid === null || source.rowValid === ''
      ? 1
      : source.rowValid
  }
  const fields = ['code', 'name', 'type']
  fields.forEach(field => {
    const value = trimToUndefined(source[field])
    if (value !== undefined) {
      query[field] = value
    }
  })
  return query
}
