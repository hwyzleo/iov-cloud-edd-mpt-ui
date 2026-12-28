/**
 * IOV-ES 能源服务管理页面公共枚举、展示与请求组装工具（IOV-ES-DSN-CR-001 / EDD-MPT-DSN-CR-006）。
 *
 * 纯函数模块：无 Vue/请求依赖，便于 node:test 直接单测。
 * 字段/枚举口径严格对齐 IOV-ES-DSN-CR-001 §2（表）、§7（枚举）与 §3.2（管理端 API）。
 */

export const STATION_STATUS_OPTIONS = [
  { value: 'DRAFT', label: '草稿', tag: 'info' },
  { value: 'PUBLISHED', label: '已上架', tag: 'success' },
  { value: 'OFFLINE', label: '已下架', tag: 'warning' }
]

export const BUSINESS_STATUS_OPTIONS = [
  { value: 'OPERATING', label: '营业中', tag: 'success' },
  { value: 'SUSPENDED', label: '暂停营业', tag: 'warning' },
  { value: 'CLOSED', label: '停业', tag: 'danger' },
  { value: 'UNKNOWN', label: '未知', tag: 'info' }
]

export const ENTITY_STATUS_OPTIONS = [
  { value: 'ENABLED', label: '启用', tag: 'success' },
  { value: 'DISABLED', label: '停用', tag: 'info' }
]

export const GUN_STATUS_OPTIONS = [
  { value: 'IDLE', label: '空闲', tag: 'success' },
  { value: 'IN_USE', label: '使用中', tag: 'primary' },
  { value: 'FAULT', label: '故障', tag: 'danger' },
  { value: 'OFFLINE', label: '离线', tag: 'info' },
  { value: 'UNKNOWN', label: '未知', tag: 'info' }
]

export const SOURCE_TYPE_OPTIONS = [
  { value: 'SELF_SIMULATED', label: '自建模拟', tag: 'warning' },
  { value: 'SELF_REAL', label: '自建真实', tag: 'success' },
  { value: 'THIRD_PARTY', label: '第三方', tag: 'info' }
]

export const DEVICE_TYPE_OPTIONS = [
  { value: 'AC', label: '交流', tag: 'info' },
  { value: 'DC', label: '直流', tag: 'primary' },
  { value: 'AC_DC', label: '交直流一体', tag: 'success' },
  { value: 'OTHER', label: '其他', tag: 'info' }
]

export const COORDINATE_SYSTEM_OPTIONS = [
  { value: 'WGS84', label: 'WGS84' },
  { value: 'GCJ02', label: 'GCJ02' },
  { value: 'BD09', label: 'BD09' }
]

export const OBJECT_TYPE_OPTIONS = [
  { value: 'STATION', label: '站点', tag: 'info' },
  { value: 'PILE', label: '桩', tag: 'info' },
  { value: 'GUN', label: '枪', tag: 'info' },
  { value: 'PRICE', label: '价格', tag: 'info' },
  { value: 'SOURCE', label: '来源', tag: 'info' },
  { value: 'GUN_STATUS', label: '枪状态', tag: 'info' }
]

export const ACTION_LABELS = {
  CREATE: '新增',
  UPDATE: '修改',
  DELETE: '删除',
  PUBLISH: '上架',
  OFFLINE: '下架',
  ENABLE: '启用',
  DISABLE: '停用',
  GUN_STATUS_SET: '设置枪状态',
  PRICE_UPDATE: '更新价格',
  SOURCE_CREATE: '新增来源',
  SOURCE_UPDATE: '修改来源'
}

export function findOption(options, value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const list = options || []
  for (let i = 0; i < list.length; i++) {
    if (list[i].value === value) {
      return list[i]
    }
  }
  return null
}

export function optionLabel(options, value) {
  if (value === null || value === undefined || value === '') {
    return '--'
  }
  const hit = findOption(options, value)
  return hit ? hit.label : String(value)
}

export function optionTag(options, value) {
  const hit = findOption(options, value)
  return hit && hit.tag ? hit.tag : 'info'
}

export function actionLabel(action) {
  if (!action) {
    return '--'
  }
  return ACTION_LABELS[action] || String(action)
}

/**
 * 金额展示：null/空=未知（契约：可空字段 null 表示未知），其余固定两位小数。
 */
export function formatMoney(value) {
  if (value === null || value === undefined || value === '') {
    return '未知'
  }
  const number = Number(value)
  if (!isFinite(number)) {
    return String(value)
  }
  return number.toFixed(2)
}

/**
 * 校验电费/服务费输入：空=未知（合法），否则非负且最多两位小数、上限 DECIMAL(8,2)。
 */
export function isValidFee(value) {
  if (value === null || value === undefined) {
    return true
  }
  const text = String(value).trim()
  if (text === '') {
    return true
  }
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return false
  }
  return Number(text) <= 999999.99
}

export function feeToNumberOrNull(value) {
  if (value === null || value === undefined) {
    return null
  }
  const text = String(value).trim()
  if (text === '') {
    return null
  }
  const number = Number(text)
  return isFinite(number) ? number : null
}

/**
 * 时间入参统一转为 ISO-8601 UTC（带 Z 与 3 位毫秒，IOV-ES 后端 EsTimeUtils.parseToUtc 契约）。
 * - 无偏移墙钟（yyyy-MM-dd HH:mm:ss / yyyy-MM-ddTHH:mm:ss）：按浏览器本地时区语义构造 Date 后转 UTC，
 *   禁止依赖 new Date('无时区字符串') 的隐式解析；
 * - 已带 Z/偏移的 ISO 字符串、Date、时间戳（含数字字符串）：按绝对时刻转 toISOString；
 * - 空值返回 null，非法输入返回 null。
 */
export function normalizeDateTime(value) {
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

export function trimOrNull(value) {
  if (value === null || value === undefined) {
    return null
  }
  const text = String(value).trim()
  return text === '' ? null : text
}

export function toNumberOrNull(value) {
  if (value === null || value === undefined) {
    return null
  }
  const text = String(value).trim()
  if (text === '') {
    return null
  }
  const number = Number(text)
  return isFinite(number) ? number : null
}

/**
 * 组装查询参数：剔除空值，字符串去首尾空白（空串不传）。
 */
export function normalizeQuery(params) {
  const result = {}
  const source = params || {}
  Object.keys(source).forEach(key => {
    const raw = source[key]
    if (raw === null || raw === undefined) {
      return
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim()
      if (trimmed !== '') {
        result[key] = trimmed
      }
      return
    }
    result[key] = raw
  })
  return result
}

/**
 * 接口标准选项归一化：兼容 [{value,label}] / [{code,name}] / 字符串数组 / 分页包装。
 */
export function normalizeOptions(data) {
  let list = []
  if (Array.isArray(data)) {
    list = data
  } else if (data && typeof data === 'object') {
    const candidates = [data.options, data.items, data.list, data.rows]
    for (let i = 0; i < candidates.length; i++) {
      if (Array.isArray(candidates[i])) {
        list = candidates[i]
        break
      }
    }
  }
  const result = []
  list.forEach(item => {
    if (item === null || item === undefined) {
      return
    }
    if (typeof item === 'string' || typeof item === 'number') {
      const text = String(item)
      if (text !== '') {
        result.push({ value: text, label: text })
      }
      return
    }
    const rawValue = item.value !== undefined ? item.value
      : (item.code !== undefined ? item.code
        : (item.dictValue !== undefined ? item.dictValue
          : (item.id !== undefined ? item.id : '')))
    const rawLabel = item.label !== undefined ? item.label
      : (item.name !== undefined ? item.name
        : (item.dictLabel !== undefined ? item.dictLabel
          : (item.text !== undefined ? item.text : rawValue)))
    const value = rawValue === null || rawValue === undefined ? '' : String(rawValue)
    if (value !== '') {
      result.push({
        value: value,
        label: rawLabel === null || rawLabel === undefined || rawLabel === '' ? value : String(rawLabel)
      })
    }
  })
  return result
}

/**
 * 站点新增/编辑请求体。
 * 坐标口径：页面输入为「声明坐标系下的原始坐标」，提交 longitude/latitude + coordinateSystem，
 * 由后端按声明坐标系归一化为 WGS-84（不传归一化后的 longitude/latitude 作为输入）。
 */
export function buildStationPayload(form) {
  const source = form || {}
  const payload = {
    stationCode: trimOrNull(source.stationCode),
    sourceId: trimOrNull(source.sourceId),
    stationName: trimOrNull(source.stationName),
    adcode: trimOrNull(source.adcode),
    regionName: trimOrNull(source.regionName),
    address: trimOrNull(source.address),
    longitude: toNumberOrNull(source.longitude),
    latitude: toNumberOrNull(source.latitude),
    coordinateSystem: trimOrNull(source.coordinateSystem),
    entranceLongitude: toNumberOrNull(source.entranceLongitude),
    entranceLatitude: toNumberOrNull(source.entranceLatitude),
    businessHours: trimOrNull(source.businessHours),
    servicePhone: trimOrNull(source.servicePhone),
    parkingInfo: trimOrNull(source.parkingInfo),
    businessStatus: trimOrNull(source.businessStatus),
    externalId: trimOrNull(source.externalId),
    sourceUpdateTime: normalizeDateTime(source.sourceUpdateTime)
  }
  if (source.id !== undefined && source.id !== null && source.id !== '') {
    payload.id = source.id
  }
  return payload
}

export function buildPilePayload(form) {
  const source = form || {}
  const payload = {
    stationId: source.stationId === null || source.stationId === undefined || source.stationId === ''
      ? null : source.stationId,
    pileCode: trimOrNull(source.pileCode),
    pileName: trimOrNull(source.pileName),
    deviceType: trimOrNull(source.deviceType),
    ratedPower: toNumberOrNull(source.ratedPower),
    manufacturer: trimOrNull(source.manufacturer),
    sourceId: trimOrNull(source.sourceId),
    externalId: trimOrNull(source.externalId),
    sourceUpdateTime: normalizeDateTime(source.sourceUpdateTime)
  }
  if (source.id !== undefined && source.id !== null && source.id !== '') {
    payload.id = source.id
  }
  return payload
}

export function buildGunPayload(form) {
  const source = form || {}
  const payload = {
    pileId: source.pileId === null || source.pileId === undefined || source.pileId === ''
      ? null : source.pileId,
    gunCode: trimOrNull(source.gunCode),
    interfaceStandard: trimOrNull(source.interfaceStandard),
    ratedPower: toNumberOrNull(source.ratedPower),
    voltageRange: trimOrNull(source.voltageRange),
    currentRange: trimOrNull(source.currentRange),
    sourceId: trimOrNull(source.sourceId),
    externalId: trimOrNull(source.externalId),
    sourceUpdateTime: normalizeDateTime(source.sourceUpdateTime)
  }
  if (source.id !== undefined && source.id !== null && source.id !== '') {
    payload.id = source.id
  }
  return payload
}

/**
 * 站点价格维护请求体：电费/服务费两位小数可空=未知；停车费在站点（parkingInfo）不在价格接口。
 */
export function buildPricePayload(form) {
  const source = form || {}
  return {
    electricityFee: feeToNumberOrNull(source.electricityFee),
    serviceFee: feeToNumberOrNull(source.serviceFee),
    effectiveTime: normalizeDateTime(source.effectiveTime),
    priceDesc: trimOrNull(source.priceDesc)
  }
}

export function buildSourcePayload(form) {
  const source = form || {}
  const payload = {
    sourceType: trimOrNull(source.sourceType),
    sourceId: trimOrNull(source.sourceId),
    sourceName: trimOrNull(source.sourceName),
    sourceDesc: trimOrNull(source.sourceDesc),
    externalOperatorId: trimOrNull(source.externalOperatorId),
    contact: trimOrNull(source.contact)
  }
  if (source.id !== undefined && source.id !== null && source.id !== '') {
    payload.id = source.id
  }
  return payload
}

export function hasPermission(permissions, code) {
  const list = permissions || []
  return list.some(permission => permission === '*:*:*' || permission === code)
}

/**
 * 枪状态是否允许手工设置：真实来源（非 SELF_SIMULATED）不可手工设置（407016）。
 */
export function canManualSetGunStatus(row) {
  if (!row) {
    return false
  }
  if (row.simulated !== undefined && row.simulated !== null) {
    return row.simulated === true
  }
  if (row.sourceType) {
    return row.sourceType === 'SELF_SIMULATED'
  }
  return true
}

export function isPriceKnown(price) {
  if (!price) {
    return false
  }
  if (typeof price.known === 'boolean') {
    return price.known
  }
  const ele = price.electricityFee
  const ser = price.serviceFee
  return ele !== null && ele !== undefined && ser !== null && ser !== undefined
}
