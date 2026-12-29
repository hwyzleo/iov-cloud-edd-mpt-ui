/**
 * AFS-ASC 服务网络管理展示、查询、校验与载荷纯函数（EDD-MPT-DSN-CR-012）。
 *
 * 纯函数模块，供页面与 node:test 单测直接复用，不依赖 Vue/axios。
 * 契约对齐 AFS-ASC-DSN-CR-001 最终版。
 */

import { formatInstant, formatWallClock, parseWallClockString, parseZonedTimeString, isZonedTimeString } from '../timezone.js'

export const AUTHORIZATION_STATUS = {
  UNAUTHORIZED: '未授权',
  AUTHORIZED: '已授权',
  REVOKED: '已撤销'
}

export const AUTHORIZATION_STATUS_LABELS = AUTHORIZATION_STATUS
export const AUTHORIZATION_STATUS_TAGS = {
  UNAUTHORIZED: 'offline',
  AUTHORIZED: 'normal',
  REVOKED: 'danger'
}

export const AUTHORIZATION_STATUS_OPTIONS = Object.keys(AUTHORIZATION_STATUS).map(function(value) {
  return { value: value, label: AUTHORIZATION_STATUS[value], tagType: AUTHORIZATION_STATUS_TAGS[value] }
})

export const EFFECTIVE_AUTH_STATUS = {
  VALID: '有效',
  EXPIRED: '已过期',
  REVOKED: '已撤销',
  UNAUTHORIZED: '未授权',
  UNKNOWN: '未知'
}

export const EFFECTIVE_AUTH_STATUS_LABELS = EFFECTIVE_AUTH_STATUS
export const EFFECTIVE_AUTH_STATUS_TAGS = {
  VALID: 'normal',
  EXPIRED: 'warning',
  REVOKED: 'danger',
  UNAUTHORIZED: 'offline',
  UNKNOWN: 'offline'
}

export const DISPLAY_STATUS = {
  SHOW: '展示',
  HIDDEN: '不展示'
}

export const DISPLAY_STATUS_LABELS = DISPLAY_STATUS
export const DISPLAY_STATUS_TAGS = { SHOW: 'normal', HIDDEN: 'offline' }
export const DISPLAY_STATUS_OPTIONS = Object.keys(DISPLAY_STATUS).map(function(value) {
  return { value: value, label: DISPLAY_STATUS[value], tagType: DISPLAY_STATUS_TAGS[value] }
})

export const ACCEPT_STATUS = {
  ACCEPTING: '可接单',
  PAUSED: '暂不接单',
  UNAVAILABLE: '不可接单'
}

export const ACCEPT_STATUS_LABELS = ACCEPT_STATUS
export const ACCEPT_STATUS_TAGS = { ACCEPTING: 'normal', PAUSED: 'warning', UNAVAILABLE: 'offline' }
export const ACCEPT_STATUS_OPTIONS = Object.keys(ACCEPT_STATUS).map(function(value) {
  return { value: value, label: ACCEPT_STATUS[value], tagType: ACCEPT_STATUS_TAGS[value] }
})

export const DISPLAY_LABEL = {
  OPEN: '营业中',
  RESTING: '休息中',
  PAUSED: '暂不接单',
  UNKNOWN: '未知/以门店为准'
}

export const DISPLAY_LABEL_TAGS = {
  OPEN: 'normal',
  RESTING: 'offline',
  PAUSED: 'warning',
  UNKNOWN: 'offline'
}

export const SERVICE_TYPE_LABELS = { S: '销售', D: '交付', A: '售后' }
export const STORE_FORMAT_LABELS = { '1': '直营', '2': '授权', '3': '经销' }
export const DEALERSHIP_STATE_LABELS = {
  '0': '停业',
  '1': '营业',
  '2': '在建',
  '3': '取消',
  '4': '整改',
  '5': '撤销'
}

export const CAPABILITY_CODE_PATTERN = /^[A-Za-z0-9_-]{1,32}$/
export const ROW_VERSION_CONFLICT_MESSAGE = '数据已被他人更新，请刷新后重试'
export const BASE_UNAVAILABLE_TEXT = '基础资料暂不可用（未知）'
export const CAPABILITY_FALLBACK_HINT = '服务能力字典未配置/加载失败，可录入能力编码（结构校验：trim 非空、≤32 位、^[A-Za-z0-9_-]{1,32}$）'

function trimText(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

function isEmptyValue(value) {
  return value === null || value === undefined || value === ''
}

function knownLabel(map, value) {
  const key = trimText(value)
  if (key === '') return '未知'
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : key
}

function knownTag(map, value) {
  const key = trimText(value)
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : 'offline'
}

export function authorizationStatusLabel(value) {
  return knownLabel(AUTHORIZATION_STATUS, value)
}

export function authorizationStatusTag(value) {
  return knownTag(AUTHORIZATION_STATUS_TAGS, value)
}

export function effectiveAuthStatusLabel(value) {
  return knownLabel(EFFECTIVE_AUTH_STATUS, value)
}

export function effectiveAuthStatusTag(value) {
  return knownTag(EFFECTIVE_AUTH_STATUS_TAGS, value)
}

export function displayStatusLabel(value) {
  return knownLabel(DISPLAY_STATUS, value)
}

export function displayStatusTag(value) {
  return knownTag(DISPLAY_STATUS_TAGS, value)
}

export function acceptStatusLabel(value) {
  return knownLabel(ACCEPT_STATUS, value)
}

export function acceptStatusTag(value) {
  return knownTag(ACCEPT_STATUS_TAGS, value)
}

export function displayLabelText(value, visible) {
  if (visible === false) return '—'
  const key = trimText(value)
  if (key === '') return DISPLAY_LABEL.UNKNOWN
  return Object.prototype.hasOwnProperty.call(DISPLAY_LABEL, key) ? DISPLAY_LABEL[key] : DISPLAY_LABEL.UNKNOWN
}

export function displayLabelTag(value) {
  const key = trimText(value)
  return Object.prototype.hasOwnProperty.call(DISPLAY_LABEL_TAGS, key) ? DISPLAY_LABEL_TAGS[key] : 'offline'
}

export function serviceTypeLabel(value) {
  return knownLabel(SERVICE_TYPE_LABELS, value)
}

export function dealershipStateLabel(value) {
  return knownLabel(DEALERSHIP_STATE_LABELS, value)
}

/** 经营类型只读映射（EDD-ORG 门店基础资料）：1 直营 / 2 授权 / 3 经销，空/未知回退未知 */
export function storeFormatLabel(value) {
  if (value === null || value === undefined || value === '') return '未知'
  const key = trimText(value)
  if (key === '') return '未知'
  return Object.prototype.hasOwnProperty.call(STORE_FORMAT_LABELS, key) ? STORE_FORMAT_LABELS[key] : '未知'
}

export function enableLabel(value) {
  if (value === true || value === 'true' || value === 1 || value === '1') return '启用'
  if (value === false || value === 'false' || value === 0 || value === '0') return '停用'
  return '未知'
}

export function formatServiceTypes(value) {
  if (value === null || value === undefined || value === '') return '未知'
  let list
  if (Array.isArray(value)) {
    list = value
  } else {
    list = String(value).split(',')
  }
  const seen = {}
  const labels = []
  list.forEach(function(item) {
    const key = trimText(item)
    if (key === '' || seen[key]) return
    seen[key] = true
    labels.push(SERVICE_TYPE_LABELS[key] || key)
  })
  return labels.length > 0 ? labels.join('、') : '未知'
}

function dealershipHasServiceTypeA(value) {
  if (value === null || value === undefined) return false
  const tokens = Array.isArray(value) ? value : String(value).split(',')
  return tokens.some(function(item) {
    return trimText(item) === 'A'
  })
}

/** 门店候选搜索参数：默认候选与 code/name 双查询（均限定含售后/营业/启用） */
export function buildDealershipSearchParams(keyword) {
  const kw = trimText(keyword)
  const base = { serviceType: 'A', state: '1', enable: true, pageNum: 1, pageSize: 20 }
  if (kw === '') return [base]
  return [
    Object.assign({ code: kw }, base),
    Object.assign({ name: kw }, base)
  ]
}

/** 门店候选归一化与兜底过滤（serviceType 含 A、state=1、enable===true） */
export function normalizeDealershipCandidate(raw) {
  if (!raw || typeof raw !== 'object') return null
  const code = trimText(raw.code)
  if (code === '') return null
  if (!dealershipHasServiceTypeA(raw.serviceType)) return null
  if (String(raw.state) !== '1') return null
  if (raw.enable !== true) return null
  const name = trimText(raw.name)
  return {
    code: code,
    name: name,
    label: name === '' ? code : code + ' - ' + name,
    serviceType: raw.serviceType,
    storeFormat: raw.storeFormat,
    state: raw.state,
    enable: raw.enable
  }
}

/** 合并候选列表并按 code 去重，保留当前选中项（即使新搜索结果不再包含） */
export function mergeDealershipCandidates(lists, selected) {
  const result = []
  const seen = {}
  const sources = Array.isArray(lists) ? lists : [lists]
  sources.forEach(function(list) {
    if (!Array.isArray(list)) return
    list.forEach(function(item) {
      const candidate = normalizeDealershipCandidate(item)
      if (!candidate || seen[candidate.code]) return
      seen[candidate.code] = true
      result.push(candidate)
    })
  })
  if (selected && typeof selected === 'object') {
    const code = trimText(selected.code)
    if (code !== '' && !seen[code]) {
      const name = trimText(selected.name)
      const label = trimText(selected.label) || (name === '' ? code : code + ' - ' + name)
      result.unshift({
        code: code,
        name: name,
        label: label,
        serviceType: selected.serviceType,
        storeFormat: selected.storeFormat,
        state: selected.state,
        enable: selected.enable
      })
    }
  }
  return result
}

/** 新增模式下校验已选门店来自候选选中项 */
export function isValidDealershipSelection(code, selected) {
  const target = trimText(code)
  if (target === '') return false
  if (!selected || typeof selected !== 'object') return false
  return trimText(selected.code) === target
}

/** 列表查询构造：trim dealershipCode、空值省略、分页边界约束 */
export function buildServiceNetworkQuery(queryParams) {
  const query = queryParams || {}
  const result = {}

  const dealershipCode = trimText(query.dealershipCode)
  if (dealershipCode !== '') result.dealershipCode = dealershipCode

  const enumFields = ['authorizationStatus', 'displayStatus', 'acceptStatus']
  enumFields.forEach(function(field) {
    const value = query[field]
    if (!isEmptyValue(value)) {
      const text = trimText(value)
      if (text !== '') result[field] = text
    }
  })

  const pageNum = Number(query.pageNum)
  result.pageNum = isFinite(pageNum) && pageNum >= 1 ? Math.floor(pageNum) : 1

  if (isEmptyValue(query.pageSize)) {
    result.pageSize = 10
  } else {
    const pageSize = Number(query.pageSize)
    if (!isFinite(pageSize) || pageSize < 1) {
      result.pageSize = 1
    } else if (pageSize > 100) {
      result.pageSize = 100
    } else {
      result.pageSize = Math.floor(pageSize)
    }
  }

  return result
}

/** 归一化服务能力编码：数组/逗号串、trim、去空、去重、过滤不合法项、保持顺序 */
export function normalizeCapabilityCodes(value) {
  if (value === null || value === undefined) return []
  let list
  if (Array.isArray(value)) {
    list = value
  } else if (typeof value === 'string') {
    list = value.split(',')
  } else {
    return []
  }
  const seen = {}
  const result = []
  list.forEach(function(item) {
    if (item === null || item === undefined) return
    if (typeof item !== 'string' && typeof item !== 'number') return
    const code = String(item).trim()
    if (code === '' || seen[code]) return
    if (!CAPABILITY_CODE_PATTERN.test(code)) return
    seen[code] = true
    result.push(code)
  })
  return result
}

/** 清洗能力字典项：trim、label 回退 code、按 sort 升序、去重 */
export function normalizeCapabilityOptions(raw) {
  if (!Array.isArray(raw)) return []
  const seen = {}
  const entries = []
  raw.forEach(function(item, index) {
    if (!item || typeof item !== 'object') return
    const code = trimText(item.code)
    if (code === '' || seen[code]) return
    seen[code] = true
    const rawLabel = trimText(item.label)
    let sortValue = Number(item.sort)
    if (!isFinite(sortValue)) sortValue = 0
    entries.push({
      code: code,
      label: rawLabel === '' ? code : rawLabel,
      sort: sortValue,
      order: index
    })
  })
  entries.sort(function(a, b) {
    if (a.sort !== b.sort) return a.sort - b.sort
    return a.order - b.order
  })
  return entries.map(function(entry) {
    return { code: entry.code, label: entry.label, sort: entry.sort }
  })
}

/** 服务能力结构校验；字典选项非空时附加字典命中校验 */
export function validateCapabilityCodes(value, options) {
  if (value === null || value === undefined) return null
  let list
  if (Array.isArray(value)) {
    list = value
  } else if (typeof value === 'string') {
    list = value.split(',')
  } else {
    return '服务能力编码格式不正确'
  }

  const tokens = []
  let hasIllegalType = false
  list.forEach(function(item) {
    if (item === null || item === undefined) return
    if (typeof item !== 'string' && typeof item !== 'number') {
      hasIllegalType = true
      return
    }
    const text = String(item).trim()
    if (text !== '') tokens.push(text)
  })
  if (hasIllegalType) return '服务能力编码格式不正确'

  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].length > 32 || !CAPABILITY_CODE_PATTERN.test(tokens[i])) {
      return '服务能力编码格式不合法：' + tokens[i] + '（需为 1-32 位字母、数字、下划线或中划线）'
    }
  }

  if (Array.isArray(options) && options.length > 0) {
    const dictionary = {}
    options.forEach(function(item) {
      if (item && typeof item === 'object') {
        const code = trimText(item.code)
        if (code !== '') dictionary[code] = true
      } else if (typeof item === 'string' && item.trim() !== '') {
        dictionary[item.trim()] = true
      }
    })
    if (Object.keys(dictionary).length > 0) {
      for (let j = 0; j < tokens.length; j++) {
        if (!dictionary[tokens[j]]) {
          return '服务能力编码未在字典中：' + tokens[j]
        }
      }
    }
  }

  return null
}

/** 服务能力展示文本：优先字典 label，字典缺项回退原 code 并标注 */
export function formatCapabilityCodes(value, options) {
  const codes = normalizeCapabilityCodes(value)
  if (codes.length === 0) return '—'
  const labelMap = {}
  if (Array.isArray(options)) {
    options.forEach(function(item) {
      if (item && typeof item === 'object') {
        const code = trimText(item.code)
        if (code !== '') {
          const label = trimText(item.label)
          labelMap[code] = label === '' ? code : label
        }
      }
    })
  }
  const hasDictionary = Array.isArray(options) && options.length > 0
  return codes.map(function(code) {
    if (Object.prototype.hasOwnProperty.call(labelMap, code)) return labelMap[code]
    if (!hasDictionary) return code
    return code + '（未在字典）'
  }).join('、')
}

function isValidDateString(value) {
  const text = trimText(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const parts = text.split('-')
  const year = parseInt(parts[0], 10)
  const month = parseInt(parts[1], 10)
  const day = parseInt(parts[2], 10)
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** 授权有效期校验：返回错误消息或 null */
export function validateAuthorizationPeriod(status, start, end) {
  const startText = trimText(start)
  const endText = trimText(end)

  if (startText !== '' && !isValidDateString(startText)) return '授权开始日期格式应为 yyyy-MM-dd'
  if (endText !== '' && !isValidDateString(endText)) return '授权结束日期格式应为 yyyy-MM-dd'

  if (trimText(status) === 'AUTHORIZED') {
    if (startText === '') return '授权状态为已授权时，授权开始日期不能为空'
    if (endText === '') return '授权状态为已授权时，授权结束日期不能为空'
  }

  if (startText !== '' && endText !== '' && endText < startText) {
    return '授权结束日期不能早于开始日期'
  }

  return null
}

/** rowVersion 校验：返回错误消息或 null */
export function validateRowVersion(rowVersion) {
  if (rowVersion === null || rowVersion === undefined || rowVersion === '') return '版本号不能为空'
  if (typeof rowVersion === 'number') {
    if (!isFinite(rowVersion) || rowVersion < 0 || Math.floor(rowVersion) !== rowVersion) return '版本号不合法'
    return null
  }
  if (typeof rowVersion === 'string') {
    const text = rowVersion.trim()
    if (!/^\d+$/.test(text)) return '版本号不合法'
    return null
  }
  return '版本号不合法'
}

/** 新增/修改表单校验：返回 { field: message } 或空对象 */
export function validateServiceNetworkForm(form, mode, options) {
  const source = form || {}
  const errors = {}
  const isEdit = mode === 'edit'

  if (!isEdit) {
    const code = trimText(source.dealershipCode)
    if (code === '') {
      errors.dealershipCode = '门店代码不能为空'
    } else if (code.length > 64) {
      errors.dealershipCode = '门店代码长度不能超过64个字符'
    }
  }

  const authStatus = trimText(source.authorizationStatus)
  if (authStatus === '') {
    errors.authorizationStatus = '授权状态不能为空'
  } else if (!Object.prototype.hasOwnProperty.call(AUTHORIZATION_STATUS, authStatus)) {
    errors.authorizationStatus = '授权状态取值非法'
  }

  const displayStatus = trimText(source.displayStatus)
  if (displayStatus === '') {
    errors.displayStatus = '展示状态不能为空'
  } else if (!Object.prototype.hasOwnProperty.call(DISPLAY_STATUS, displayStatus)) {
    errors.displayStatus = '展示状态取值非法'
  }

  const capabilityError = validateCapabilityCodes(source.capabilityCodes, options)
  if (capabilityError) errors.capabilityCodes = capabilityError

  const periodError = validateAuthorizationPeriod(source.authorizationStatus, source.authorizationStartDate, source.authorizationEndDate)
  if (periodError) errors.authorizationStartDate = periodError

  if (isEdit) {
    const rowVersionError = validateRowVersion(source.rowVersion)
    if (rowVersionError) errors.rowVersion = rowVersionError
  }

  return errors
}

/** 售后专属字段载荷构造（白名单）；edit 不含 dealershipCode */
export function buildServiceNetworkPayload(form, mode) {
  const source = form || {}
  const payload = {
    authorizationStatus: trimText(source.authorizationStatus) === '' ? null : trimText(source.authorizationStatus),
    authorizationStartDate: trimText(source.authorizationStartDate) === '' ? null : trimText(source.authorizationStartDate),
    authorizationEndDate: trimText(source.authorizationEndDate) === '' ? null : trimText(source.authorizationEndDate),
    displayStatus: trimText(source.displayStatus) === '' ? null : trimText(source.displayStatus),
    capabilityCodes: normalizeCapabilityCodes(source.capabilityCodes)
  }

  if (mode === 'edit') {
    payload.rowVersion = source.rowVersion
    return payload
  }

  return {
    dealershipCode: trimText(source.dealershipCode) === '' ? null : trimText(source.dealershipCode),
    authorizationStatus: payload.authorizationStatus,
    authorizationStartDate: payload.authorizationStartDate,
    authorizationEndDate: payload.authorizationEndDate,
    displayStatus: payload.displayStatus,
    capabilityCodes: payload.capabilityCodes
  }
}

/** 暂停接单载荷：{ pauseReason, rowVersion }；不输出 pauseStartTime */
export function buildPausePayload(form) {
  const source = form || {}
  const pauseReason = trimText(source.pauseReason)
  if (pauseReason === '') return { error: '暂停原因不能为空' }
  if (pauseReason.length > 255) return { error: '暂停原因长度不能超过255个字符' }

  const rowVersionError = validateRowVersion(source.rowVersion)
  if (rowVersionError) return { error: rowVersionError }

  return {
    pauseReason: pauseReason,
    rowVersion: source.rowVersion
  }
}

/** 恢复接单载荷：{ rowVersion } */
export function buildResumePayload(rowVersion) {
  const rowVersionError = validateRowVersion(rowVersion)
  if (rowVersionError) return { error: rowVersionError }
  return { rowVersion: rowVersion }
}

/** 乐观锁冲突识别：ROW_VERSION_CONFLICT / 409 / 版本冲突 */
export function isRowVersionConflict(err) {
  if (!err) return false
  if (typeof err === 'string') {
    return err.indexOf('ROW_VERSION_CONFLICT') !== -1 || err.indexOf('版本冲突') !== -1
  }

  const texts = []
  const codes = []
  function collect(source, depth) {
    if (!source || depth > 3) return
    if (typeof source === 'string') {
      texts.push(source)
      return
    }
    if (typeof source !== 'object') {
      codes.push(source)
      return
    }
    const fields = ['message', 'msg', 'code', 'errorCode', 'businessCode', 'status', 'statusCode', 'error']
    fields.forEach(function(field) {
      const value = source[field]
      if (value === null || value === undefined) return
      if (typeof value === 'string') {
        if (field === 'code' || field === 'errorCode' || field === 'businessCode' || field === 'status' || field === 'statusCode') {
          codes.push(value)
        }
        texts.push(value)
      } else if (typeof value === 'number') {
        codes.push(value)
        if (field === 'status' || field === 'statusCode' || field === 'code') texts.push(String(value))
      }
    })
    if (source.response && typeof source.response === 'object') {
      if (source.response.status !== undefined && source.response.status !== null) codes.push(source.response.status)
      if (source.response.data) collect(source.response.data, depth + 1)
    }
    if (source.data && typeof source.data === 'object') collect(source.data, depth + 1)
    if (source.cause) collect(source.cause, depth + 1)
  }
  collect(err, 0)

  for (let i = 0; i < texts.length; i++) {
    if (String(texts[i]).indexOf('ROW_VERSION_CONFLICT') !== -1) return true
    if (String(texts[i]).indexOf('版本冲突') !== -1) return true
  }
  for (let j = 0; j < codes.length; j++) {
    if (String(codes[j]) === '409') return true
  }
  return false
}

export function canPause(acceptStatus) {
  return acceptStatus === 'ACCEPTING'
}

export function canResume(acceptStatus) {
  return acceptStatus === 'PAUSED' || acceptStatus === 'UNAVAILABLE'
}

/** 门店基础摘要解析：不可用/缺失时显示未知，不伪造；不含 rowValid 字段 */
export function resolveBaseSummary(row) {
  const source = row || {}
  const base = source.baseInfo
  const unavailable = source.baseUnavailable === true || !base || typeof base !== 'object'
  if (unavailable) {
    return {
      available: false,
      text: BASE_UNAVAILABLE_TEXT,
      codeText: trimText(source.dealershipCode) === '' ? '未知' : trimText(source.dealershipCode),
      nameText: '未知',
      shortNameText: '未知',
      serviceTypeText: '未知',
      storeFormatText: '未知',
      stateText: '未知',
      enableText: '未知',
      businessHoursText: '—',
      addressText: '—'
    }
  }

  const name = trimText(base.name)
  const shortName = trimText(base.shortName)
  const address = trimText(base.address)
  const businessHours = trimText(base.businessHours)
  const code = trimText(base.code)
  const serviceTypeText = isEmptyValue(base.serviceType) ? '未知' : formatServiceTypes(base.serviceType)
  const storeFormatText = isEmptyValue(base.storeFormat) ? '未知' : storeFormatLabel(base.storeFormat)
  const stateText = isEmptyValue(base.state) ? '未知' : dealershipStateLabel(base.state)
  const enableText = isEmptyValue(base.enable) ? '未知' : enableLabel(base.enable)

  return {
    available: true,
    text: name === '' ? '未知' : name,
    codeText: code === '' ? (trimText(source.dealershipCode) === '' ? '未知' : trimText(source.dealershipCode)) : code,
    nameText: name === '' ? '未知' : name,
    shortNameText: shortName === '' ? '—' : shortName,
    serviceTypeText: serviceTypeText,
    storeFormatText: storeFormatText,
    stateText: stateText,
    enableText: enableText,
    businessHoursText: businessHours === '' ? '—' : businessHours,
    addressText: address === '' ? '—' : address
  }
}

/** 派生判定解析：严格布尔，非 true 一律 false；不可见时展示标签为 — */
export function resolveDerived(row) {
  const source = row || {}
  const effectiveVisible = source.effectiveVisible === true
  const canAcceptOrder = source.canAcceptOrder === true
  const canInitiateBooking = source.canInitiateBooking === true

  return {
    effectiveVisible: effectiveVisible,
    canAcceptOrder: canAcceptOrder,
    canInitiateBooking: canInitiateBooking,
    effectiveVisibleText: effectiveVisible ? '是' : '否',
    canAcceptOrderText: canAcceptOrder ? '是' : '否',
    canInitiateBookingText: canInitiateBooking ? '是' : '否',
    displayLabelText: effectiveVisible ? displayLabelText(source.displayLabel) : '—',
    displayLabelTag: displayLabelTag(source.displayLabel)
  }
}

/** 暂停信息展示：未暂停显示 — */
export function displayPauseInfo(row) {
  const source = row || {}
  const paused = source.acceptStatus === 'PAUSED'
  if (!paused) {
    return { reasonText: '—', startTimeText: '—', text: '—' }
  }
  const reason = trimText(source.pauseReason)
  const reasonText = reason === '' ? '—' : reason
  const startTimeText = formatServiceNetworkTime(source.pauseStartTime)
  let text = '—'
  if (reasonText !== '—' || startTimeText !== '—') {
    text = '暂停原因：' + reasonText + '；开始时间：' + startTimeText
  }
  return {
    reasonText: reasonText,
    startTimeText: startTimeText,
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

/** 服务网络时间展示：按门户所选时区格式化，空值 '—' */
export function formatServiceNetworkTime(value) {
  return formatTimeValue(value, '—', '{y}-{m}-{d} {h}:{i}:{s}')
}

/** 授权有效期展示：纯日期不做时区偏移，空值 '—' */
export function formatDateRange(start, end) {
  const startText = trimText(start)
  const endText = trimText(end)
  if (startText === '' && endText === '') return '—'
  return (startText === '' ? '—' : startText) + ' ~ ' + (endText === '' ? '—' : endText)
}
