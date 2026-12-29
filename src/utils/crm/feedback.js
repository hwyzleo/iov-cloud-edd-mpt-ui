/**
 * MKT-CRM 意见反馈管理展示与载荷工具（EDD-MPT-DSN-CR-008）。
 *
 * 纯函数模块，供页面与 node:test 单测直接复用，不依赖 Vue/axios。
 * 约束：
 * - 时间入参统一转为 ISO-8601 UTC（无偏移墙钟按浏览器本地时区语义构造）；
 * - 展示时间按门户所选时区（src/utils/timezone.js）；
 * - 内容长度按 Unicode 码点校验，与后端 codePointCount 口径一致；
 * - 未知枚举值安全回退，不抛出异常。
 */

import {
  formatInstant,
  formatWallClock,
  parseWallClockString,
  parseZonedTimeString
} from '../timezone.js'

export const FEEDBACK_CATEGORY_MAX_LENGTH = 64
export const FEEDBACK_REMARK_MAX_LENGTH = 1000
export const FEEDBACK_RESULT_MAX_LENGTH = 1000

export const CONFLICT_MESSAGE = '数据已被他人更新，请刷新后重试'
export const COMPLETE_RESULT_HINT = '该内容将展示给用户；已完成仅表示反馈处理结束，不代表问题已解决或建议已采纳'
export const IMAGE_URL_EXPIRE_NOTE = '截图地址 5 分钟内有效，过期请刷新详情'
export const NO_IMAGE_NOTE = '无截图'

export const FEEDBACK_TYPE_LABELS = {
  FUNCTION_ISSUE: '功能问题',
  USAGE_SUGGESTION: '使用建议',
  SERVICE_ISSUE: '服务问题',
  OTHER: '其他'
}

export const FEEDBACK_TYPE_TAGS = {
  FUNCTION_ISSUE: 'warning',
  USAGE_SUGGESTION: 'success',
  SERVICE_ISSUE: 'danger',
  OTHER: 'info'
}

export const FEEDBACK_STATUS_LABELS = {
  SUBMITTED: '已提交',
  PROCESSING: '处理中',
  COMPLETED: '已完成'
}

export const FEEDBACK_STATUS_TAGS = {
  SUBMITTED: 'info',
  PROCESSING: 'warning',
  COMPLETED: 'success'
}

export const FEEDBACK_SOURCE_LABELS = {
  APP: 'APP'
}

export const FEEDBACK_OPERATION_ACTION_LABELS = {
  ORGANIZE: '整理',
  START: '开始处理',
  COMPLETE: '完成处理'
}

/** 类型下拉选项（el-option 直接消费） */
export const FEEDBACK_TYPES = Object.keys(FEEDBACK_TYPE_LABELS).map(function(value) {
  return { value: value, label: FEEDBACK_TYPE_LABELS[value], tagType: FEEDBACK_TYPE_TAGS[value] }
})

/** 状态下拉选项（含 el-tag 类型） */
export const FEEDBACK_STATUSES = Object.keys(FEEDBACK_STATUS_LABELS).map(function(value) {
  return { value: value, label: FEEDBACK_STATUS_LABELS[value], tagType: FEEDBACK_STATUS_TAGS[value] }
})

/** 来源下拉选项（首期仅 APP） */
export const FEEDBACK_SOURCES = Object.keys(FEEDBACK_SOURCE_LABELS).map(function(value) {
  return { value: value, label: FEEDBACK_SOURCE_LABELS[value] }
})

/** 操作记录动作（ORGANIZE / START / COMPLETE） */
export const FEEDBACK_OPERATION_ACTIONS = Object.keys(FEEDBACK_OPERATION_ACTION_LABELS).map(function(value) {
  return { value: value, label: FEEDBACK_OPERATION_ACTION_LABELS[value] }
})

function resolveLabel(map, value) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  return map[value] || String(value)
}

function resolveTag(map, value) {
  if (value === null || value === undefined || value === '') {
    return 'info'
  }
  const tag = map[value]
  return tag === undefined ? 'info' : tag
}

export function feedbackTypeLabel(type) {
  return resolveLabel(FEEDBACK_TYPE_LABELS, type)
}

export function feedbackTypeTag(type) {
  return resolveTag(FEEDBACK_TYPE_TAGS, type)
}

export function feedbackStatusLabel(status) {
  return resolveLabel(FEEDBACK_STATUS_LABELS, status)
}

export function feedbackStatusTag(status) {
  return resolveTag(FEEDBACK_STATUS_TAGS, status)
}

export function feedbackSourceLabel(source) {
  return resolveLabel(FEEDBACK_SOURCE_LABELS, source)
}

export function feedbackOperationActionLabel(action) {
  return resolveLabel(FEEDBACK_OPERATION_ACTION_LABELS, action)
}

function trimText(value) {
  if (value === null || value === undefined) {
    return ''
  }
  return String(value).trim()
}

function trimToNull(value) {
  const text = trimText(value)
  return text === '' ? null : text
}

function isBlank(value) {
  if (value === null || value === undefined) {
    return true
  }
  if (typeof value === 'string') {
    return value.trim() === ''
  }
  return false
}

/** Unicode 码点长度（与后端 codePointCount / Swift unicodeScalars 对齐） */
export function codePointLength(value) {
  if (value === null || value === undefined) {
    return 0
  }
  return Array.from(String(value)).length
}

/**
 * 时间入参统一转为 ISO-8601 UTC（带 Z 与 3 位毫秒）。
 * 与 esMeta.normalizeDateTime 同口径：
 * - 无偏移墙钟（yyyy-MM-dd HH:mm:ss / yyyy-MM-ddTHH:mm:ss）：按浏览器本地时区语义构造 Date 后转 UTC；
 * - 已带 Z/偏移的 ISO 字符串、Date、时间戳（含数字字符串）：按绝对时刻转 toISOString；
 * - 空值/非法输入返回 null。
 */
function normalizeDateTime(value) {
  if (value === null || value === undefined) {
    return null
  }
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (typeof value === 'number') {
    return isFinite(value) ? new Date(value).toISOString() : null
  }
  const text = String(value).trim()
  if (text === '') {
    return null
  }
  if (/^\d{10,}$/.test(text)) {
    const number = Number(text)
    const millis = text.length === 10 ? number * 1000 : number
    return isFinite(millis) ? new Date(millis).toISOString() : null
  }
  if (/[zZ]$/.test(text) || /[+-]\d{2}:?\d{2}$/.test(text)) {
    const parsed = new Date(text)
    return isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }
  const matched = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(text)
  if (!matched) {
    return null
  }
  const year = Number(matched[1])
  const month = Number(matched[2])
  const day = Number(matched[3])
  const hour = Number(matched[4])
  const minute = Number(matched[5])
  const second = matched[6] ? Number(matched[6]) : 0
  const milli = matched[7] ? Number((matched[7] + '00').slice(0, 3)) : 0
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null
  }
  const local = new Date(year, month - 1, day, hour, minute, second, milli)
  if (local.getFullYear() !== year || local.getMonth() !== month - 1 || local.getDate() !== day ||
    local.getHours() !== hour || local.getMinutes() !== minute || local.getSeconds() !== second) {
    return null
  }
  return local.toISOString()
}

/**
 * 列表查询参数归一化。
 * 后端 page 0 基、size 1..50；筛选条件空值省略；提交时间范围本地墙钟转 UTC ISO（闭区间）。
 * 非法 dateRange（非数组/长度不为 2/日期非法/开始晚于结束）返回 null，供页面提示。
 */
export function buildFeedbackQuery(queryParams, dateRange) {
  const source = queryParams || {}
  const query = {}

  const feedbackNo = trimText(source.feedbackNo)
  if (feedbackNo) {
    query.feedbackNo = feedbackNo
  }
  const enumFields = ['type', 'status', 'source']
  enumFields.forEach(function(field) {
    const value = trimText(source[field])
    if (value) {
      query[field] = value
    }
  })

  const rawPageNum = Number(source.pageNum)
  const pageNum = Number.isFinite(rawPageNum) && rawPageNum > 0 ? Math.floor(rawPageNum) : 1
  query.page = Math.max(pageNum - 1, 0)

  let size = 10
  if (!isBlank(source.pageSize)) {
    const rawSize = Number(source.pageSize)
    if (Number.isFinite(rawSize)) {
      size = Math.floor(rawSize)
      if (size < 1) size = 1
      if (size > 50) size = 50
    }
  }
  query.size = size

  if (dateRange !== undefined && dateRange !== null) {
    if (!Array.isArray(dateRange)) {
      return null
    }
    if (dateRange.length !== 0) {
      if (dateRange.length !== 2) {
        return null
      }
      const hasFrom = !isBlank(dateRange[0])
      const hasTo = !isBlank(dateRange[1])
      const createdFrom = hasFrom ? normalizeDateTime(dateRange[0]) : null
      const createdTo = hasTo ? normalizeDateTime(dateRange[1]) : null
      if (hasFrom && !createdFrom) {
        return null
      }
      if (hasTo && !createdTo) {
        return null
      }
      if (createdFrom && createdTo && createdFrom > createdTo) {
        return null
      }
      if (createdFrom) {
        query.createdFrom = createdFrom
      }
      if (createdTo) {
        query.createdTo = createdTo
      }
    }
  }

  return query
}

function normalizeVersion(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : value
}

/** 整理表单校验：返回错误文案，空串表示通过 */
export function validateOrganizeForm(form) {
  const source = form || {}
  const category = trimToNull(source.category)
  const internalRemark = trimToNull(source.internalRemark)
  if (category !== null && codePointLength(category) > FEEDBACK_CATEGORY_MAX_LENGTH) {
    return '分类不能超过 ' + FEEDBACK_CATEGORY_MAX_LENGTH + ' 个字符'
  }
  if (internalRemark !== null && codePointLength(internalRemark) > FEEDBACK_REMARK_MAX_LENGTH) {
    return '内部备注不能超过 ' + FEEDBACK_REMARK_MAX_LENGTH + ' 个字符'
  }
  return ''
}

/**
 * 整理载荷：category/internalRemark trim 且空串转 null；长度校验 64/1000。
 * 非法时返回 { error }，合法时返回 { category, internalRemark, version }。
 */
export function buildOrganizePayload(form) {
  const source = form || {}
  const error = validateOrganizeForm(source)
  if (error) {
    return { error: error }
  }
  return {
    category: trimToNull(source.category),
    internalRemark: trimToNull(source.internalRemark),
    version: normalizeVersion(source.version)
  }
}

/** 开始处理载荷：{ version } */
export function buildStartPayload(version) {
  return { version: normalizeVersion(version) }
}

/** 完成处理对外结果校验：去首尾空白后 1–1000 码点；返回错误文案，空串表示通过 */
export function validateCompleteResult(handleResult) {
  const text = trimText(handleResult)
  if (!text) {
    return '请填写对外处理结果'
  }
  if (codePointLength(text) > FEEDBACK_RESULT_MAX_LENGTH) {
    return '对外处理结果不能超过 ' + FEEDBACK_RESULT_MAX_LENGTH + ' 个字符'
  }
  return ''
}

/**
 * 完成处理载荷：handleResult trim 但保留内部换行；非法时返回 { error }，
 * 合法时返回 { handleResult, version }。
 */
export function buildCompletePayload(form) {
  const source = form || {}
  const error = validateCompleteResult(source.handleResult)
  if (error) {
    return { error: error }
  }
  return {
    handleResult: trimText(source.handleResult),
    version: normalizeVersion(source.version)
  }
}

/** 状态机动作条件：SUBMITTED -> start -> PROCESSING -> complete -> COMPLETED */
export function canStart(status) {
  return status === 'SUBMITTED'
}

export function canComplete(status) {
  return status === 'PROCESSING'
}

/** 整理允许在任意合法状态执行 */
export function canOrganize(status) {
  return status === 'SUBMITTED' || status === 'PROCESSING' || status === 'COMPLETED'
}

function matchesConflictCode(value) {
  if (value === null || value === undefined || value === '') {
    return false
  }
  const code = Number(value)
  return code === 103009 || code === 103029
}

/**
 * 冲突识别：HTTP 409 或业务码 103009（版本冲突）/103029（状态不允许）。
 */
export function isConflictError(err) {
  if (!err) {
    return false
  }
  const response = err.response
  if (response) {
    if (Number(response.status) === 409) {
      return true
    }
    const data = response.data
    if (data && (matchesConflictCode(data.code) || matchesConflictCode(data.errorCode))) {
      return true
    }
  }
  if (Number(err.status) === 409) {
    return true
  }
  if (matchesConflictCode(err.code) || matchesConflictCode(err.errorCode) || matchesConflictCode(err.bizCode)) {
    return true
  }
  if (err.data && (matchesConflictCode(err.data.code) || matchesConflictCode(err.data.errorCode))) {
    return true
  }
  return false
}

/**
 * 反馈时间展示：按门户所选时区格式化；空值/非法返回 '--'。
 */
export function formatFeedbackTime(value, pattern) {
  if (value === null || value === undefined || value === '') {
    return '--'
  }
  const format = pattern || '{y}-{m}-{d} {h}:{i}:{s}'
  try {
    if (value instanceof Date) {
      const ms = value.getTime()
      return isNaN(ms) ? '--' : (formatInstant(ms, format) || '--')
    }
    if (typeof value === 'number') {
      if (!isFinite(value)) {
        return '--'
      }
      const ms = value.toString().length === 10 ? value * 1000 : value
      return formatInstant(ms, format) || '--'
    }
    if (typeof value === 'string') {
      const text = value.trim()
      if (!text) {
        return '--'
      }
      if (/^[0-9]+$/.test(text)) {
        const number = parseInt(text, 10)
        const ms = text.length === 10 ? number * 1000 : number
        return formatInstant(ms, format) || '--'
      }
      const zonedMs = parseZonedTimeString(text)
      if (zonedMs !== null) {
        return formatInstant(zonedMs, format) || '--'
      }
      const wall = parseWallClockString(text)
      if (wall) {
        return formatWallClock(wall, format) || '--'
      }
      const ms = new Date(text).getTime()
      return isNaN(ms) ? '--' : (formatInstant(ms, format) || '--')
    }
  } catch (err) {
    return '--'
  }
  return '--'
}

/** 通用空值展示：空值/纯空白返回 '--' */
export function displayText(value) {
  if (value === null || value === undefined) {
    return '--'
  }
  if (typeof value === 'string' && value.trim() === '') {
    return '--'
  }
  return String(value)
}

/** 联系方式：未填写显示「未填写」（仅后台可见） */
export function displayContact(value) {
  const text = trimText(value)
  return text === '' ? '未填写' : text
}

/** 分类：未填写显示「未填写」 */
export function displayCategory(value) {
  const text = trimText(value)
  return text === '' ? '未填写' : text
}

/** 内部备注：未填写显示「未填写」 */
export function displayInternalRemark(value) {
  const text = trimText(value)
  return text === '' ? '未填写' : text
}

/** 对外处理结果：空显示「暂无处理结果」 */
export function displayHandleResult(value) {
  const text = trimText(value)
  return text === '' ? '暂无处理结果' : text
}

/** 车辆/订单关联：首期恒 null，统一展示「未填写」 */
export function displayRelation(value) {
  const text = trimText(value)
  return text === '' ? '未填写' : text
}

/** 截图区提示：有截图提示签名 URL 有效期，无截图显示「无截图」 */
export function displayImageNote(images) {
  const count = Array.isArray(images) ? images.length : (Number(images) || 0)
  return count > 0 ? IMAGE_URL_EXPIRE_NOTE : NO_IMAGE_NOTE
}
