/**
 * EDD-ORG 门店信息管理展示、查询、表单载荷与校验纯函数（EDD-MPT-DSN-CR-010）。
 *
 * 纯函数模块，供页面与 node:test 单测直接复用，不依赖 Vue/axios。
 * 契约对齐 EDD-ORG-REQ/DSN-CR-005 最终版。
 */

import { formatInstant, formatWallClock, parseWallClockString, parseZonedTimeString, isZonedTimeString } from '../timezone.js'

export const SERVICE_TYPE_OPTIONS = [
  { value: 'S', label: '销售' },
  { value: 'D', label: '交付' },
  { value: 'A', label: '售后' }
]

export const SERVICE_TYPE_LABELS = { S: '销售', D: '交付', A: '售后' }
export const SERVICE_TYPE_TAGS = { S: 'success', D: 'transit', A: 'warning' }
export const SERVICE_TYPE_ORDER = ['S', 'D', 'A']

export const STORE_FORMAT_OPTIONS = [
  { value: 1, label: '直营' },
  { value: 2, label: '授权' },
  { value: 3, label: '经销' }
]

export const STORE_FORMAT_LABELS = { 1: '直营', 2: '授权', 3: '经销' }
export const STORE_FORMAT_TAGS = { 1: 'normal', 2: 'transit', 3: 'offline' }

export const DEALERSHIP_STATE_LABELS = {
  '0': '停业',
  '1': '营业',
  '2': '在建',
  '3': '取消',
  '4': '整改',
  '5': '撤销'
}

export const DEALERSHIP_STATE_TAGS = {
  '0': 'offline',
  '1': 'normal',
  '2': 'warning',
  '3': 'offline',
  '4': 'warning',
  '5': 'offline'
}

export const DEALERSHIP_STATE_OPTIONS = Object.keys(DEALERSHIP_STATE_LABELS).map(function(value) {
  return { value: value, label: DEALERSHIP_STATE_LABELS[value], tagType: DEALERSHIP_STATE_TAGS[value] }
})

export const ENABLE_LABELS = { true: '启用', false: '停用' }

const ENABLE_OPTIONS = [
  { value: true, label: '启用' },
  { value: false, label: '停用' }
]
export { ENABLE_OPTIONS }

function trimText(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

function isEmptyValue(value) {
  return value === null || value === undefined || value === ''
}

function normalizeBooleanFlag(value) {
  if (value === true || value === 1) return true
  if (typeof value === 'string') {
    const text = value.trim().toLowerCase()
    if (text === 'true' || text === '1') return true
    if (text === 'false' || text === '0') return false
  }
  if (value === false || value === 0) return false
  return null
}

export function serviceTypeLabel(type) {
  const key = trimText(type)
  if (key === '') return '—'
  return SERVICE_TYPE_LABELS[key] || key
}

export function serviceTypeTag(type) {
  const key = trimText(type)
  return SERVICE_TYPE_TAGS[key] || 'offline'
}

export function storeFormatLabel(value) {
  if (isEmptyValue(value)) return '—'
  const key = trimText(value)
  return STORE_FORMAT_LABELS[key] || key
}

export function storeFormatTag(value) {
  if (isEmptyValue(value)) return 'offline'
  const key = trimText(value)
  return STORE_FORMAT_TAGS[key] || 'offline'
}

export function dealershipStateLabel(value) {
  if (isEmptyValue(value)) return '—'
  const key = trimText(value)
  return DEALERSHIP_STATE_LABELS[key] || key
}

export function dealershipStateTag(value) {
  if (isEmptyValue(value)) return 'offline'
  const key = trimText(value)
  return DEALERSHIP_STATE_TAGS[key] || 'offline'
}

export function enableLabel(value) {
  if (isEmptyValue(value)) return '—'
  const flag = normalizeBooleanFlag(value)
  if (flag === null) return String(value)
  return flag ? '启用' : '停用'
}

export function enableTag(value) {
  const flag = normalizeBooleanFlag(value)
  return flag === true ? 'normal' : 'offline'
}

/** 解析服务类型原始输入为 token 数组（保留非法项用于校验提示） */
function parseServiceTypeTokens(value) {
  if (value === null || value === undefined) return []
  let list
  if (Array.isArray(value)) {
    list = value
  } else if (typeof value === 'string') {
    list = value.split(',')
  } else {
    return []
  }
  const tokens = []
  list.forEach(function(item) {
    if (item === null || item === undefined) return
    if (typeof item !== 'string' && typeof item !== 'number') return
    const text = String(item).trim()
    if (text !== '') tokens.push(text)
  })
  return tokens
}

/** 服务类型规范化：去空、去重、过滤非法值、按 S/D/A 固定顺序输出 */
export function normalizeServiceTypes(value) {
  const tokens = parseServiceTypeTokens(value)
  const valid = {}
  tokens.forEach(function(token) {
    if (Object.prototype.hasOwnProperty.call(SERVICE_TYPE_LABELS, token)) valid[token] = true
  })
  return SERVICE_TYPE_ORDER.filter(function(item) {
    return valid[item] === true
  })
}

export function joinServiceTypes(value) {
  return normalizeServiceTypes(value).join(',')
}

export function formatServiceTypes(value) {
  const list = normalizeServiceTypes(value)
  if (list.length === 0) return '—'
  return list.map(function(item) {
    return SERVICE_TYPE_LABELS[item]
  }).join('、')
}

/**
 * 查询构造：trim、空值省略、分页可选、日期范围转 params.beginTime/endTime。
 */
export function buildDealershipQuery(queryParams, dateRange, options) {
  const query = queryParams || {}
  const opts = options || {}
  const result = {}

  const code = trimText(query.code)
  if (code !== '') result.code = code
  const name = trimText(query.name)
  if (name !== '') result.name = name

  const passthrough = [
    'regionCode',
    'areaCode',
    'provinceCode',
    'cityCode',
    'countyCode',
    'orgCode',
    'serviceType',
    'state'
  ]
  passthrough.forEach(function(key) {
    const value = query[key]
    if (!isEmptyValue(value)) {
      const text = trimText(value)
      if (text !== '') result[key] = text
    }
  })

  if (Object.prototype.hasOwnProperty.call(query, 'enable') && !isEmptyValue(query.enable)) {
    const flag = normalizeBooleanFlag(query.enable)
    if (flag !== null) result.enable = flag
  }

  if (opts.paging !== false) {
    const pageNum = Number(query.pageNum)
    const pageSize = Number(query.pageSize)
    result.pageNum = isFinite(pageNum) && pageNum >= 1 ? Math.floor(pageNum) : 1
    result.pageSize = isFinite(pageSize) && pageSize >= 1 ? Math.min(100, Math.floor(pageSize)) : 10
  }

  if (Array.isArray(dateRange) && (trimText(dateRange[0]) !== '' || trimText(dateRange[1]) !== '')) {
    const beginTime = trimText(dateRange[0])
    const endTime = trimText(dateRange[1])
    const params = {}
    if (beginTime !== '') params.beginTime = beginTime
    if (endTime !== '') params.endTime = endTime
    if (Object.keys(params).length > 0) result.params = params
  }

  return result
}

const PAYLOAD_STRING_FIELDS = [
  'code',
  'name',
  'shortName',
  'engName',
  'formerName',
  'businessScope',
  'showroomArea',
  'groundArea',
  'orgCode',
  'regionCode',
  'areaCode',
  'provinceCode',
  'cityCode',
  'countyCode',
  'address',
  'lon',
  'lat',
  'businessHours',
  'tel',
  'serviceTel',
  'mobile',
  'fax',
  'zipcode',
  'email',
  'legalPerson',
  'manager',
  'description'
]

/**
 * 表单载荷构造：白名单字段 + trim/类型规范化 + 剔除纯展示字段。
 * mode === 'edit' 时不提交 code（门店代码只读）。
 */
export function buildDealershipPayload(form, mode) {
  const source = form || {}
  const payload = {}

  if (!isEmptyValue(source.id)) payload.id = source.id

  PAYLOAD_STRING_FIELDS.forEach(function(field) {
    if (mode === 'edit' && field === 'code') return
    const value = source[field]
    if (value === null || value === undefined) {
      payload[field] = null
      return
    }
    const text = trimText(value)
    payload[field] = text === '' ? null : text
  })

  const joinedServiceType = joinServiceTypes(source.serviceType)
  payload.serviceType = joinedServiceType === '' ? null : joinedServiceType

  if (isEmptyValue(source.storeFormat)) {
    payload.storeFormat = null
  } else {
    const storeFormat = Number(source.storeFormat)
    payload.storeFormat = isFinite(storeFormat) ? storeFormat : null
  }

  if (isEmptyValue(source.registeredCapital)) {
    payload.registeredCapital = null
  } else {
    const capital = Number(source.registeredCapital)
    payload.registeredCapital = isFinite(capital) ? capital : null
  }

  const enableFlag = normalizeBooleanFlag(source.enable)
  payload.enable = enableFlag === null ? true : enableFlag

  if (isEmptyValue(source.sort)) {
    payload.sort = null
  } else {
    const sort = Number(source.sort)
    payload.sort = isFinite(sort) ? Math.floor(sort) : null
  }

  if (isEmptyValue(source.state)) {
    payload.state = null
  } else {
    payload.state = trimText(source.state)
  }

  return payload
}

const FIELD_MAX_LENGTHS = {
  code: 50,
  name: 255,
  shortName: 255,
  engName: 255,
  formerName: 255,
  address: 255,
  businessHours: 255,
  serviceTel: 255,
  email: 255,
  businessScope: 255,
  legalPerson: 255,
  manager: 255,
  description: 255,
  tel: 50,
  mobile: 50,
  fax: 50,
  zipcode: 50,
  lon: 50,
  lat: 50,
  provinceCode: 20,
  cityCode: 20,
  countyCode: 20,
  orgCode: 50,
  regionCode: 50,
  areaCode: 50
}

const FIELD_LABELS = {
  code: '门店代码',
  name: '门店全称',
  shortName: '门店简称',
  engName: '英文名称',
  formerName: '曾用名称',
  address: '门店地址',
  businessHours: '营业时间',
  serviceTel: '服务电话',
  email: '邮箱',
  businessScope: '经营范围',
  legalPerson: '法人',
  manager: '店长',
  description: '备注',
  tel: '电话',
  mobile: '手机',
  fax: '传真',
  zipcode: '邮编',
  lon: '经度',
  lat: '纬度',
  provinceCode: '省级代码',
  cityCode: '市级代码',
  countyCode: '县级代码',
  orgCode: '组织',
  regionCode: '大区',
  areaCode: '小区'
}

const CODE_PATTERN = /^[A-Za-z0-9_-]{1,50}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ZIPCODE_PATTERN = /^\d{6}$/
const CAPITAL_PATTERN = /^\d{1,10}(\.\d{1,2})?$/
const BUSINESS_HOURS_SEGMENT = /^((?:[01]\d|2[0-3]):[0-5]\d)-((?:[01]\d|2[0-3]):[0-5]\d)$/

export function validateBusinessHours(value) {
  if (isEmptyValue(value)) return null
  const text = trimText(value)
  if (text === '') return null
  const segments = text.split(',')
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i].trim()
    if (segment === '' || !BUSINESS_HOURS_SEGMENT.test(segment)) {
      return '营业时间格式应为 HH:mm-HH:mm，多段用英文逗号分隔（如 09:00-18:00 或 22:00-02:00）'
    }
  }
  return null
}

/**
 * 表单校验：返回 { field: message } 或空对象。
 */
export function validateDealershipForm(form) {
  const source = form || {}
  const errors = {}

  const code = trimText(source.code)
  if (code === '') {
    errors.code = '门店代码不能为空'
  } else if (code.length > 50) {
    errors.code = '门店代码长度不能超过50个字符'
  } else if (!CODE_PATTERN.test(code)) {
    errors.code = '门店代码只能包含字母、数字、下划线和中划线'
  }

  const name = trimText(source.name)
  if (name === '') errors.name = '门店全称不能为空'

  if (trimText(source.orgCode) === '') errors.orgCode = '组织不能为空'
  if (trimText(source.regionCode) === '') errors.regionCode = '大区不能为空'
  if (trimText(source.areaCode) === '') errors.areaCode = '小区不能为空'

  const serviceTokens = parseServiceTypeTokens(source.serviceType)
  const hasIllegalServiceType = serviceTokens.some(function(token) {
    return !Object.prototype.hasOwnProperty.call(SERVICE_TYPE_LABELS, token)
  })
  if (hasIllegalServiceType) {
    errors.serviceType = '服务类型仅支持 S（销售）、D（交付）、A（售后）'
  } else if (normalizeServiceTypes(source.serviceType).length === 0) {
    errors.serviceType = '服务类型至少选择一项'
  }

  const state = trimText(source.state)
  if (state === '') {
    errors.state = '营业状态不能为空'
  } else if (!Object.prototype.hasOwnProperty.call(DEALERSHIP_STATE_LABELS, state)) {
    errors.state = '营业状态取值非法'
  }

  if (!isEmptyValue(source.storeFormat) && trimText(source.storeFormat) !== '') {
    const storeFormat = trimText(source.storeFormat)
    if (!Object.prototype.hasOwnProperty.call(STORE_FORMAT_LABELS, storeFormat)) {
      errors.storeFormat = '经营类型取值非法'
    }
  }

  if (!isEmptyValue(source.sort) && trimText(source.sort) !== '') {
    const sortValue = Number(source.sort)
    if (!isFinite(sortValue) || sortValue < 0 || Math.floor(sortValue) !== sortValue) {
      errors.sort = '排序必须为不小于0的整数'
    }
  }

  Object.keys(FIELD_MAX_LENGTHS).forEach(function(field) {
    if (errors[field]) return
    const max = FIELD_MAX_LENGTHS[field]
    const text = trimText(source[field])
    if (text.length > max) {
      const label = FIELD_LABELS[field] || field
      errors[field] = label + '长度不能超过' + max + '个字符'
    }
  })

  const lonText = trimText(source.lon)
  const latText = trimText(source.lat)
  if (lonText !== '' && latText === '') {
    errors.lat = '经度与纬度必须同时填写'
  } else if (latText !== '' && lonText === '') {
    errors.lon = '经度与纬度必须同时填写'
  }
  if (lonText !== '' && !errors.lon) {
    const lon = Number(lonText)
    if (!isFinite(lon) || lon < -180 || lon > 180) {
      errors.lon = '经度必须为 -180~180 的数值（WGS84 十进制度）'
    }
  }
  if (latText !== '' && !errors.lat) {
    const lat = Number(latText)
    if (!isFinite(lat) || lat < -90 || lat > 90) {
      errors.lat = '纬度必须为 -90~90 的数值（WGS84 十进制度）'
    }
  }

  const hoursError = validateBusinessHours(source.businessHours)
  if (hoursError) errors.businessHours = hoursError

  const zipcode = trimText(source.zipcode)
  if (zipcode !== '' && !ZIPCODE_PATTERN.test(zipcode)) {
    errors.zipcode = '邮政编码必须为6位数字'
  }

  const email = trimText(source.email)
  if (email !== '' && !EMAIL_PATTERN.test(email)) {
    errors.email = '邮箱格式不正确'
  }

  if (!isEmptyValue(source.registeredCapital) && trimText(source.registeredCapital) !== '') {
    const capitalText = trimText(source.registeredCapital)
    if (!CAPITAL_PATTERN.test(capitalText)) {
      errors.registeredCapital = '注册资本必须为非负数，且最多10位整数、2位小数'
    }
  }

  return errors
}

/**
 * 导入结果摘要归一化：兼容 ApiResponse 包装或 data 裸对象。
 * 新契约字段：total / successCount / failedCount / errors[{row,code,message}]
 */
export function summarizeImportResult(result) {
  let payload = result
  if (payload && typeof payload === 'object' && !Object.prototype.hasOwnProperty.call(payload, 'total') &&
    payload.data && typeof payload.data === 'object') {
    payload = payload.data
  }
  if (!payload || typeof payload !== 'object') payload = {}

  function toCount(value) {
    const num = Number(value)
    return isFinite(num) && num > 0 ? Math.floor(num) : 0
  }

  const total = toCount(payload.total)
  const successCount = toCount(payload.successCount)
  const failedCount = toCount(payload.failedCount)
  const rawErrors = Array.isArray(payload.errors) ? payload.errors : []
  const errors = rawErrors.map(function(item) {
    const entry = item && typeof item === 'object' ? item : {}
    const rowValue = entry.row === null || entry.row === undefined || entry.row === '' ? '-' : entry.row
    const codeValue = trimText(entry.code)
    const messageValue = trimText(entry.message || entry.msg)
    return {
      row: rowValue,
      code: codeValue === '' ? '-' : codeValue,
      message: messageValue === '' ? '未知错误' : messageValue
    }
  })

  const success = failedCount === 0 && errors.length === 0
  const text = '共 ' + total + ' 行，成功 ' + successCount + ' 行，失败 ' + failedCount + ' 行'

  return {
    total: total,
    successCount: successCount,
    failedCount: failedCount,
    errors: errors,
    success: success,
    text: text
  }
}

function formatTimeValue(value, emptyText, pattern) {
  if (value === null || value === undefined || value === '') return emptyText
  if (typeof value === 'number') {
    if (!isFinite(value)) return emptyText
    const formatted = formatInstant(value, pattern)
    return formatted || emptyText
  }
  if (value instanceof Date) {
    const ms = value.getTime()
    if (!isFinite(ms)) return emptyText
    const formatted = formatInstant(ms, pattern)
    return formatted || emptyText
  }
  const text = trimText(value)
  if (text === '') return emptyText
  if (isZonedTimeString(text)) {
    const ms = parseZonedTimeString(text)
    if (ms !== null) {
      const formatted = formatInstant(ms, pattern)
      if (formatted) return formatted
    }
  }
  const wallClock = parseWallClockString(text)
  if (wallClock) return formatWallClock(wallClock, pattern)
  return text
}

/** 门店时间展示：按门户所选时区格式化，空值 '--' */
export function formatDealershipTime(value) {
  return formatTimeValue(value, '--', '{y}-{m}-{d} {h}:{i}:{s}')
}
