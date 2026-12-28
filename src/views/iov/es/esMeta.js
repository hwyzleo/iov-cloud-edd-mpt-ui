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

export function formatSourceOptionLabel(source) {
  if (!source) {
    return ''
  }
  const sourceId = trimOrNull(source.sourceId)
  const sourceName = trimOrNull(source.sourceName)
  const typeLabel = source.sourceType ? optionLabel(SOURCE_TYPE_OPTIONS, source.sourceType) : ''
  let text = ''
  if (sourceName && sourceId && sourceName !== sourceId) {
    text = sourceName + '（' + sourceId + '）'
  } else {
    text = sourceId || sourceName || ''
  }
  if (!text) {
    return ''
  }
  return typeLabel ? typeLabel + ' · ' + text : text
}

export function normalizeSourceOptions(data) {
  let list = []
  if (Array.isArray(data)) {
    list = data
  } else if (data && typeof data === 'object') {
    const candidates = [data.items, data.list, data.rows, data.options]
    for (let i = 0; i < candidates.length; i++) {
      if (Array.isArray(candidates[i])) {
        list = candidates[i]
        break
      }
    }
  }
  const seen = {}
  const result = []
  list.forEach(item => {
    if (item === null || item === undefined) {
      return
    }
    let sourceId = ''
    let sourceName = ''
    let sourceType = ''
    if (typeof item === 'string' || typeof item === 'number') {
      sourceId = trimOrNull(item) || ''
    } else {
      const rawId = item.sourceId !== undefined ? item.sourceId
        : (item.value !== undefined ? item.value : item.id)
      sourceId = trimOrNull(rawId) || ''
      sourceName = trimOrNull(item.sourceName !== undefined ? item.sourceName : item.label) || ''
      sourceType = trimOrNull(item.sourceType) || ''
    }
    if (!sourceId || seen[sourceId]) {
      return
    }
    seen[sourceId] = true
    const displayText = sourceName && sourceName !== sourceId ? sourceName + '（' + sourceId + '）' : sourceId
    const label = formatSourceOptionLabel({ sourceId: sourceId, sourceName: sourceName, sourceType: sourceType }) || displayText
    result.push({
      value: sourceId,
      label: label,
      displayText: displayText,
      sourceId: sourceId,
      sourceName: sourceName,
      sourceType: sourceType
    })
  })
  return result
}

export function formatSourceDisplay(sourceId, sources) {
  if (sourceId === null || sourceId === undefined || sourceId === '') {
    return '--'
  }
  const id = String(sourceId).trim()
  if (id === '') {
    return '--'
  }
  const list = sources || []
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    if (!item) {
      continue
    }
    const itemId = trimOrNull(item.sourceId !== undefined ? item.sourceId : item.value)
    if (itemId === id) {
      const name = trimOrNull(item.sourceName)
      if (name && name !== id) {
        return name + '（' + id + '）'
      }
      return id
    }
  }
  return id
}

export function buildSourceSearchParams(keyword) {
  const text = keyword === null || keyword === undefined ? '' : String(keyword).trim()
  return {
    keyword: text,
    pageNum: 1,
    pageSize: 50
  }
}

export function formatStationOptionLabel(station) {
  if (!station) {
    return ''
  }
  const stationName = trimOrNull(station.stationName)
  const stationCode = trimOrNull(station.stationCode)
  const rawId = station.id !== undefined ? station.id
    : (station.stationId !== undefined ? station.stationId : station.value)
  const fallbackCode = rawId === null || rawId === undefined ? '' : String(rawId)
  const code = stationCode || fallbackCode
  if (stationName && code) {
    return stationName + '（' + code + '）'
  }
  return stationName || code || ''
}

export function normalizeStationOptions(data) {
  let list = []
  if (Array.isArray(data)) {
    list = data
  } else if (data && typeof data === 'object') {
    const candidates = [data.items, data.list, data.rows, data.options]
    for (let i = 0; i < candidates.length; i++) {
      if (Array.isArray(candidates[i])) {
        list = candidates[i]
        break
      }
    }
  }
  const result = []
  const seen = {}
  list.forEach(item => {
    if (item === null || item === undefined) {
      return
    }
    let value = ''
    let stationName = ''
    let stationCode = ''
    if (typeof item === 'string' || typeof item === 'number') {
      value = item
    } else {
      value = item.id !== undefined ? item.id : (item.stationId !== undefined ? item.stationId : item.value)
      stationName = trimOrNull(item.stationName) || ''
      stationCode = trimOrNull(item.stationCode) || ''
    }
    if (value === null || value === undefined || value === '') {
      return
    }
    const key = String(value)
    if (seen[key]) {
      return
    }
    seen[key] = true
    const label = formatStationOptionLabel({ id: value, stationName: stationName, stationCode: stationCode }) || key
    result.push({
      value: value,
      label: label,
      stationId: value,
      stationName: stationName,
      stationCode: stationCode
    })
  })
  return result
}

export function buildStationSearchParams(keyword) {
  const text = keyword === null || keyword === undefined ? '' : String(keyword).trim()
  return {
    nameKeyword: text,
    pageNum: 1,
    pageSize: 50
  }
}

export function formatPileOptionLabel(pile) {
  if (!pile) {
    return ''
  }
  const pileName = trimOrNull(pile.pileName)
  const pileCode = trimOrNull(pile.pileCode)
  const rawId = pile.id !== undefined ? pile.id : pile.pileId
  const fallbackCode = rawId === null || rawId === undefined ? '' : String(rawId)
  const code = pileCode || fallbackCode
  if (pileName && code) {
    return pileName + '（' + code + '）'
  }
  return pileName || code || ''
}

export function normalizePileOptions(data) {
  let list = []
  if (Array.isArray(data)) {
    list = data
  } else if (data && typeof data === 'object') {
    const candidates = [data.items, data.list, data.rows, data.options]
    for (let i = 0; i < candidates.length; i++) {
      if (Array.isArray(candidates[i])) {
        list = candidates[i]
        break
      }
    }
  }
  const result = []
  list.forEach(item => {
    if (!item) {
      return
    }
    const value = item.id !== undefined ? item.id : item.pileId
    if (value === null || value === undefined || value === '') {
      return
    }
    const label = formatPileOptionLabel(item) || String(value)
    result.push({ value: value, label: label })
  })
  return result
}

export function buildPileListParams(stationId) {
  return {
    stationId: stationId,
    pageNum: 1,
    pageSize: 100
  }
}

export function buildGunStatusQueryParams(query) {
  const source = query || {}
  return normalizeQuery({
    pageNum: source.pageNum,
    pageSize: source.pageSize,
    stationId: source.stationId,
    gunCode: source.gunCode,
    status: source.status
  })
}

export function validateNewGunForm(form) {
  const source = form || {}
  const errors = []
  if (source.stationId === null || source.stationId === undefined || String(source.stationId).trim() === '') {
    errors.push('请选择所属站点')
  }
  if (source.pileId === null || source.pileId === undefined || String(source.pileId).trim() === '') {
    errors.push('请选择所属桩')
  }
  if (!trimOrNull(source.gunCode)) {
    errors.push('枪编码不能为空')
  }
  if (!trimOrNull(source.interfaceStandard)) {
    errors.push('请选择接口标准')
  }
  const ratedPower = source.ratedPower === null || source.ratedPower === undefined
    ? '' : String(source.ratedPower).trim()
  if (ratedPower !== '' && !/^\d+(\.\d{1,2})?$/.test(ratedPower)) {
    errors.push('额定功率须为非负数字，最多两位小数')
  }
  return errors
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

/**
 * 行政区划选项（IOV-ES-DSN-CR-002 §2）：层级标签、归一化、展示与回填工具。
 * 选项契约：{ code, name, fullName, level, provinceCode, cityCode, provinceName, cityName }。
 */
export const REGION_LEVEL_OPTIONS = [
  { value: 'PROVINCE', label: '省', tag: 'info' },
  { value: 'CITY', label: '市', tag: 'primary' },
  { value: 'COUNTY', label: '区县', tag: 'success' }
]

export const REGION_SEARCH_LIMIT = 30
export const REGION_SEARCH_DEBOUNCE = 250
export const REGION_UNAVAILABLE_MESSAGE = '行政区划数据暂不可用，可手动输入 6 位行政区划代码'

function regionCodeOf(region) {
  if (!region) {
    return ''
  }
  const raw = region.code !== undefined ? region.code
    : (region.adcode !== undefined ? region.adcode
      : (region.value !== undefined ? region.value : ''))
  return raw === null || raw === undefined ? '' : String(raw).trim()
}

export function formatRegionOptionLabel(region) {
  if (!region) {
    return ''
  }
  const code = regionCodeOf(region)
  const fullName = trimOrNull(region.fullName) || trimOrNull(region.name) || ''
  if (fullName && code) {
    return fullName + '（' + code + '）'
  }
  return fullName || code || ''
}

/**
 * 行政区划选项归一化：兼容 ApiResponse.data 数组、分页/包装对象与字段别名，按 code 去重。
 */
export function normalizeRegionOptions(data) {
  let list = []
  if (Array.isArray(data)) {
    list = data
  } else if (data && typeof data === 'object') {
    const candidates = [data.items, data.list, data.rows, data.options, data.data]
    for (let i = 0; i < candidates.length; i++) {
      if (Array.isArray(candidates[i])) {
        list = candidates[i]
        break
      }
    }
  }
  const seen = {}
  const result = []
  list.forEach(item => {
    if (!item) {
      return
    }
    const code = regionCodeOf(item)
    if (!code || seen[code]) {
      return
    }
    seen[code] = true
    const name = trimOrNull(item.name) || ''
    const fullName = trimOrNull(item.fullName) || name || code
    const normalized = {
      value: code,
      code: code,
      name: name,
      fullName: fullName,
      level: trimOrNull(item.level) || '',
      provinceCode: trimOrNull(item.provinceCode) || '',
      cityCode: trimOrNull(item.cityCode) || '',
      provinceName: trimOrNull(item.provinceName) || '',
      cityName: trimOrNull(item.cityName) || '',
      label: ''
    }
    normalized.label = formatRegionOptionLabel(normalized) || code
    result.push(normalized)
  })
  return result
}

/**
 * 远程搜索参数：keyword 去首尾空白（空串=默认首屏目录）；limit 默认 30、上限 50。
 */
export function buildRegionSearchParams(keyword, limit) {
  const text = keyword === null || keyword === undefined ? '' : String(keyword).trim()
  let size = Number(limit)
  if (!isFinite(size) || size <= 0) {
    size = REGION_SEARCH_LIMIT
  }
  size = Math.floor(size)
  if (size > 50) {
    size = 50
  }
  return {
    keyword: text,
    limit: size
  }
}

/**
 * 选中区划回填：adcode=code，regionName=fullName（缺省退回 name）；空选择清空二者。
 */
export function applyRegionSelection(region) {
  if (!region) {
    return { adcode: '', regionName: '' }
  }
  const code = regionCodeOf(region)
  if (!code) {
    return { adcode: '', regionName: '' }
  }
  const regionName = trimOrNull(region.fullName) || trimOrNull(region.name) || ''
  return { adcode: code, regionName: regionName }
}

/**
 * 编辑回填/未命中选项的兜底 label：regionName（adcode） / adcode / regionName。
 */
export function formatRegionFallbackLabel(adcode, regionName) {
  const code = trimOrNull(adcode) || ''
  const name = trimOrNull(regionName) || ''
  if (name && code) {
    return name + '（' + code + '）'
  }
  return name || code || ''
}

/**
 * 下拉选项合并：把当前已选但不在选项列表中的 adcode/regionName 作为兜底选项置顶，
 * 避免编辑回填或首屏未命中时下拉显示为空。
 */
export function buildRegionSelectOptions(options, adcode, regionName) {
  const list = Array.isArray(options) ? options.slice() : []
  const current = trimOrNull(adcode) || ''
  if (!current) {
    return list
  }
  if (list.some(item => item && String(item.value) === current)) {
    return list
  }
  const name = trimOrNull(regionName) || ''
  list.unshift({
    value: current,
    code: current,
    name: name,
    fullName: name,
    level: '',
    provinceCode: '',
    cityCode: '',
    provinceName: '',
    cityName: '',
    label: formatRegionFallbackLabel(current, name) || current
  })
  return list
}

/**
 * 行政区划三级联动（IOV-ES-DSN-CR-002 v0.3）：
 * 省→市→区级联加载、编辑回填路径解析、选项兜底与降级判断纯函数。
 * 契约：level=PROVINCE 忽略 parentCode；CITY parentCode=2位省码；COUNTY parentCode=4位市码；limit 上限 50。
 */
export const REGION_CASCADE_LIMIT = 50
export const REGION_CASCADE_LEVELS = ['PROVINCE', 'CITY', 'COUNTY']
export const REGION_CITY_UNAVAILABLE_MESSAGE = '该省下属市级行政区划加载失败或为空，可手动输入 6 位行政区划代码'
export const REGION_COUNTY_UNAVAILABLE_MESSAGE = '该市下属区县行政区划加载失败或为空，可手动输入 6 位行政区划代码'
export const REGION_FALLBACK_HINT_PREFIX = '未匹配到完整行政区划，已保留当前值：'

export function normalizeRegionCode(value) {
  if (value === null || value === undefined) {
    return ''
  }
  return String(value).trim()
}

/**
 * 区划加载参数：按 level 生成 level/parentCode/limit；非法 level 或不匹配 parentCode 返回 null（不发起请求）。
 */
export function buildRegionOptionsParams(level, parentCode, limit) {
  const lvl = normalizeRegionCode(level).toUpperCase()
  if (REGION_CASCADE_LEVELS.indexOf(lvl) === -1) {
    return null
  }
  let size = Number(limit)
  if (!isFinite(size) || size <= 0) {
    size = REGION_CASCADE_LIMIT
  }
  size = Math.floor(size)
  if (size > REGION_CASCADE_LIMIT) {
    size = REGION_CASCADE_LIMIT
  }
  const params = {
    level: lvl,
    limit: size
  }
  if (lvl === 'PROVINCE') {
    return params
  }
  const raw = normalizeRegionCode(parentCode)
  const need = lvl === 'CITY' ? 2 : 4
  if (!new RegExp('^\\d{' + need + ',}$').test(raw)) {
    return null
  }
  params.parentCode = raw.slice(0, need)
  return params
}

/**
 * 拆分 6 位 adcode：省码=前 2 位、市码=前 4 位、区县码=全 6 位；非 6 位数字返回 null。
 */
export function parseRegionAdcode(adcode) {
  const raw = normalizeRegionCode(adcode)
  if (!/^\d{6}$/.test(raw)) {
    return null
  }
  return {
    adcode: raw,
    provinceCode: raw.slice(0, 2),
    cityCode: raw.slice(0, 4),
    countyCode: raw
  }
}

/**
 * 在层级选项列表中匹配：省按前 2 位、市按前 4 位、区县按 6 位全码精确匹配。
 */
export function matchRegionOption(options, code, level) {
  const list = Array.isArray(options) ? options : []
  const raw = normalizeRegionCode(code)
  if (!raw) {
    return null
  }
  const lvl = normalizeRegionCode(level).toUpperCase()
  if (lvl === 'PROVINCE') {
    const prefix = raw.slice(0, 2)
    return list.find(item => item && regionCodeOf(item).slice(0, 2) === prefix) || null
  }
  if (lvl === 'CITY') {
    const prefix = raw.slice(0, 4)
    return list.find(item => item && regionCodeOf(item).slice(0, 4) === prefix) || null
  }
  if (lvl === 'COUNTY') {
    return list.find(item => item && regionCodeOf(item) === raw) || null
  }
  return null
}

/**
 * 编辑回填路径解析：根据 adcode 在省/市/区列表中定位完整路径；未命中时标记缺失层级与兜底 label。
 */
export function resolveRegionBackfillPath(adcode, regionName, provinces, cities, counties) {
  const raw = normalizeRegionCode(adcode)
  const fallbackLabel = formatRegionFallbackLabel(raw, regionName)
  const parsed = parseRegionAdcode(raw)
  if (!parsed) {
    return {
      valid: false,
      adcode: raw,
      parsed: null,
      province: null,
      city: null,
      county: null,
      complete: false,
      missingLevel: 'COUNTY',
      fallbackLabel: fallbackLabel
    }
  }
  const province = matchRegionOption(provinces, parsed.provinceCode, 'PROVINCE')
  const city = province ? matchRegionOption(cities, parsed.cityCode, 'CITY') : null
  const county = city ? matchRegionOption(counties, parsed.adcode, 'COUNTY') : null
  let missingLevel = ''
  if (!province) {
    missingLevel = 'PROVINCE'
  } else if (!city) {
    missingLevel = 'CITY'
  } else if (!county) {
    missingLevel = 'COUNTY'
  }
  return {
    valid: true,
    adcode: raw,
    parsed: parsed,
    province: province,
    city: city,
    county: county,
    complete: missingLevel === '',
    missingLevel: missingLevel,
    fallbackLabel: fallbackLabel
  }
}

/**
 * 选中区县（含无区县地市合成虚拟县节点）回填事件 payload：adcode/regionName + 区划元数据。
 */
export function buildRegionSelectionPayload(region) {
  const code = regionCodeOf(region)
  if (!code) {
    return null
  }
  const selection = applyRegionSelection(region)
  return {
    adcode: selection.adcode,
    regionName: selection.regionName,
    code: code,
    name: trimOrNull(region.name) || '',
    fullName: trimOrNull(region.fullName) || selection.regionName,
    level: trimOrNull(region.level) || '',
    provinceCode: trimOrNull(region.provinceCode) || '',
    cityCode: trimOrNull(region.cityCode) || '',
    provinceName: trimOrNull(region.provinceName) || '',
    cityName: trimOrNull(region.cityName) || ''
  }
}

export function isRegionLevelUnavailable(state) {
  const st = state || {}
  if (st.loading) {
    return false
  }
  return Boolean(st.failed || st.empty)
}

/**
 * 三级联动任一层加载失败/为空即视为降级（加载中不算不可用，避免闪烁切换手工输入）。
 */
export function isRegionCascadeUnavailable(states) {
  const s = states || {}
  if (isRegionLevelUnavailable(s.province)) {
    return true
  }
  if (normalizeRegionCode(s.provinceCode) && isRegionLevelUnavailable(s.city)) {
    return true
  }
  if (normalizeRegionCode(s.cityCode) && isRegionLevelUnavailable(s.county)) {
    return true
  }
  return false
}

export function resolveRegionUnavailableMessage(states) {
  const s = states || {}
  if (isRegionLevelUnavailable(s.province)) {
    return REGION_UNAVAILABLE_MESSAGE
  }
  if (normalizeRegionCode(s.provinceCode) && isRegionLevelUnavailable(s.city)) {
    return REGION_CITY_UNAVAILABLE_MESSAGE
  }
  if (normalizeRegionCode(s.cityCode) && isRegionLevelUnavailable(s.county)) {
    return REGION_COUNTY_UNAVAILABLE_MESSAGE
  }
  return ''
}

/**
 * 级联下拉选项兜底：当前已选值不在选项列表中时置顶一个兜底选项，避免编辑回填/未命中时显示为空。
 */
export function buildRegionCascadeSelectOptions(options, selectedValue, fallbackLabel) {
  const list = Array.isArray(options) ? options.slice() : []
  const current = normalizeRegionCode(selectedValue)
  if (!current) {
    return list
  }
  if (list.some(item => item && String(item.value) === current)) {
    return list
  }
  const label = trimOrNull(fallbackLabel) || current
  list.unshift({
    value: current,
    code: current,
    name: '',
    fullName: '',
    level: '',
    provinceCode: '',
    cityCode: '',
    provinceName: '',
    cityName: '',
    label: label
  })
  return list
}
