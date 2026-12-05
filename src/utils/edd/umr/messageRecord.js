/**
 * EDD-UMR 消息发送记录展示工具（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 仅展示白名单字段：不出现 pushToken、VIN 明文或 params 原文。
 */

export const READ_STATE_OPTIONS = [
  { value: 'UNREAD', label: '未读', tagType: 'warning' },
  { value: 'READ', label: '已读', tagType: 'success' }
]

export const MESSAGE_RECORD_FIELDS = [
  'id',
  'messageId',
  'accountId',
  'categoryCode',
  'categoryName',
  'title',
  'messageState',
  'publishTime',
  'expireTime',
  'readTime',
  'pushRecordId',
  'createTime',
  'rowValid'
]

export const EMPTY_TEXT = '-'

function trimToUndefined(value) {
  if (value === undefined || value === null) {
    return undefined
  }
  const text = String(value).trim()
  return text === '' ? undefined : text
}

export function readStateLabel(readTime) {
  return readTime ? '已读' : '未读'
}

export function readStateTagType(readTime) {
  return readTime ? 'success' : 'warning'
}

/**
 * 发送记录分页参数：条件下沉后端 SQL，空白条件不传。
 */
export function buildMessageRecordQuery(params) {
  const source = params || {}
  const query = {
    pageNum: source.pageNum || 1,
    pageSize: source.pageSize || 10,
    rowValid: 1
  }
  const fields = ['accountId', 'categoryCode', 'readState']
  fields.forEach(field => {
    const value = trimToUndefined(source[field])
    if (value !== undefined) {
      query[field] = value
    }
  })
  if (source.messageId !== undefined && source.messageId !== null && source.messageId !== '') {
    const messageId = Number(source.messageId)
    if (Number.isInteger(messageId) && messageId > 0) {
      query.messageId = messageId
    }
  }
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
 * 白名单投影：即使后端混入敏感字段，页面也不会渲染。
 */
export function toMessageRecordRow(row) {
  const source = row || {}
  const record = {}
  MESSAGE_RECORD_FIELDS.forEach(field => {
    if (source[field] !== undefined) {
      record[field] = source[field]
    }
  })
  return record
}
