/**
 * IOV-RSMS 行政区划选择公共纯函数（IOV-RSMS CR-005 / EDD-MPT CR-014）。
 *
 * 后端 /iov-rsms/api/mpt/rsms/v1/regions/options 契约：
 * - PROVINCE：code 为 6 位省级码（如 440000）；
 * - CITY：parentCode 传省 6 位码，返回市 6 位码（如 440300）；
 * - COUNTY：parentCode 传市 6 位码，返回区县 6 位码（如 440305）；
 * - 所有 code 均为 6 位，前端直接使用后端返回 code，不再做 2/4 位补齐；
 * - 失败返回业务信封 { code: '610004' }，需要友好提示并支持手输 6 位码兜底。
 *
 * 本模块不依赖 Vue / DOM / 请求层，便于 node:test 直接用 Babel 转译加载。
 */

export const REGION_LEVELS = ['PROVINCE', 'CITY', 'COUNTY']
export const REGION_OPTION_LIMIT = 50
export const REGION_UNAVAILABLE_MESSAGE = '行政区划数据暂不可用，可重试或手动输入 6 位代码'
export const REGION_FALLBACK_HINT_PREFIX = '未匹配到完整行政区划，已保留当前值：'
export const REGION_MANUAL_HINT = '行政区划代码通常为 6 位数字'

function trimText(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

export function extractRegionCode(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') {
    if (value.code !== undefined && value.code !== null && value.code !== '') {
      return trimText(value.code)
    }
    if (value.value !== undefined && value.value !== null && value.value !== '') {
      return trimText(value.value)
    }
    if (value.adcode !== undefined && value.adcode !== null && value.adcode !== '') {
      return trimText(value.adcode)
    }
    return ''
  }
  return trimText(value)
}

export function normalizeRegionCodeValue(value) {
  return extractRegionCode(value)
}

export function isRegionCodeSixDigits(value) {
  return /^\d{6}$/.test(normalizeRegionCodeValue(value))
}

/**
 * 由 6 位码推导省/市 6 位码（仅用于展示/回填匹配，不做 2/4 位码补齐）。
 */
export function deriveProvinceCode(code) {
  const raw = normalizeRegionCodeValue(code)
  if (/^\d{6}$/.test(raw)) return raw.slice(0, 2) + '0000'
  if (/^\d{2}$/.test(raw)) return raw + '0000'
  return ''
}

export function deriveCityCode(code) {
  const raw = normalizeRegionCodeValue(code)
  if (/^\d{6}$/.test(raw)) return raw.slice(0, 4) + '00'
  if (/^\d{4}$/.test(raw)) return raw + '00'
  return ''
}

export function inferRegionLevel(code, level) {
  const explicit = trimText(level).toUpperCase()
  if (REGION_LEVELS.indexOf(explicit) !== -1) return explicit
  const raw = normalizeRegionCodeValue(code)
  if (/^\d{6}$/.test(raw)) {
    if (raw.slice(2) === '0000') return 'PROVINCE'
    if (raw.slice(4) === '00') return 'CITY'
    return 'COUNTY'
  }
  return ''
}

/**
 * 选项展示：fullName（code）或 name（code），名称缺失时退化为 code。
 */
export function formatRegionOptionLabel(option) {
  if (option === null || option === undefined || option === '') return ''
  if (typeof option !== 'object') return trimText(option)
  const code = extractRegionCode(option)
  const nameText = trimText(option.fullName) || trimText(option.name)
  if (nameText && code) return nameText + '（' + code + '）'
  return nameText || code
}

export function formatRegionCodeFallbackLabel(code, name) {
  const codeText = normalizeRegionCodeValue(code)
  const nameText = trimText(name)
  if (nameText && codeText) return nameText + '（' + codeText + '）'
  return codeText || nameText
}

export function formatRegionManualHint(value) {
  const raw = normalizeRegionCodeValue(value)
  if (!raw || isRegionCodeSixDigits(raw)) return ''
  return REGION_MANUAL_HINT + '（当前：' + raw + '）'
}

function extractRegionOptionList(data) {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') {
    const candidates = [data.items, data.list, data.rows, data.options, data.records]
    for (let i = 0; i < candidates.length; i += 1) {
      if (Array.isArray(candidates[i])) return candidates[i]
    }
    if (data.data !== undefined && data.data !== data) {
      return extractRegionOptionList(data.data)
    }
  }
  return []
}

/**
 * 归一化行政区划选项列表：解包 ApiResponse/分页包装，按后端 6 位 code 去重，
 * 保留 name/fullName/level/parentCode/provinceCode/cityCode 等字段并生成 label。
 */
export function buildRegionOptionItems(data) {
  const list = extractRegionOptionList(data)
  const seen = {}
  const result = []
  list.forEach(item => {
    if (item === null || item === undefined || item === '') return
    const source = typeof item === 'object' ? item : { code: item }
    const code = normalizeRegionCodeValue(source)
    if (!code || seen[code]) return
    seen[code] = true
    const name = trimText(source.name)
    const fullName = trimText(source.fullName) || name || code
    const level = trimText(source.level).toUpperCase() || inferRegionLevel(code)
    const option = {
      value: code,
      code: code,
      name: name,
      fullName: fullName,
      level: level,
      parentCode: trimText(source.parentCode),
      provinceCode: trimText(source.provinceCode) || deriveProvinceCode(code),
      cityCode: trimText(source.cityCode) || deriveCityCode(code),
      provinceName: trimText(source.provinceName),
      cityName: trimText(source.cityName),
      label: ''
    }
    option.label = formatRegionOptionLabel(option) || code
    result.push(option)
  })
  return result
}

/**
 * 回填层级判定（全部为 6 位码）：
 * - XX0000 -> 省；XXXX00 -> 市；其余 6 位 -> 区县；非 6 位数字标记 invalid。
 */
export function findRegionBackfillLevels(code) {
  const raw = normalizeRegionCodeValue(code)
  if (!/^\d{6}$/.test(raw)) {
    return {
      valid: false,
      level: '',
      code: raw,
      provinceCode: '',
      cityCode: '',
      countyCode: ''
    }
  }
  const provinceCode = raw.slice(0, 2) + '0000'
  const cityCode = raw.slice(0, 4) + '00'
  if (raw.slice(2) === '0000') {
    return {
      valid: true,
      level: 'PROVINCE',
      code: raw,
      provinceCode: provinceCode,
      cityCode: '',
      countyCode: ''
    }
  }
  if (raw.slice(4) === '00') {
    return {
      valid: true,
      level: 'CITY',
      code: raw,
      provinceCode: provinceCode,
      cityCode: cityCode,
      countyCode: ''
    }
  }
  return {
    valid: true,
    level: 'COUNTY',
    code: raw,
    provinceCode: provinceCode,
    cityCode: cityCode,
    countyCode: raw
  }
}

/**
 * 行政区划选项请求参数构造：
 * - level 必填；CITY/COUNTY 需要 6 位 parentCode；
 * - keyword 可选；limit 默认 50，上限 50。
 */
export function buildRegionOptionsParams(level, parentCode, keyword, limit) {
  const lvl = trimText(level).toUpperCase()
  if (REGION_LEVELS.indexOf(lvl) === -1) return null
  const params = { level: lvl }
  if (lvl === 'CITY' || lvl === 'COUNTY') {
    const parent = normalizeRegionCodeValue(parentCode)
    if (!parent) return null
    params.parentCode = parent
  }
  const kw = trimText(keyword)
  if (kw) params.keyword = kw
  let size = Number(limit)
  if (!isFinite(size) || size <= 0) size = REGION_OPTION_LIMIT
  size = Math.floor(size)
  if (size > REGION_OPTION_LIMIT) size = REGION_OPTION_LIMIT
  params.limit = size
  return params
}

/**
 * 任意级别选择结果解析：优先区县，其次市，最后省；清空回退到已选上级 6 位码或空。
 * 入参兼容 { province/city/county } 或 { provinceCode/cityCode/countyCode }，值可为字符串或选项对象。
 */
export function resolveRegionSelectionCode(selection) {
  const source = selection || {}
  const province = extractRegionCode(source.province !== undefined ? source.province : source.provinceCode)
  const city = extractRegionCode(source.city !== undefined ? source.city : source.cityCode)
  const county = extractRegionCode(source.county !== undefined ? source.county : source.countyCode)
  if (county) return county
  if (city) return city
  if (province) return province
  return ''
}

export function matchRegionOptionByLevel(options, code, level) {
  const list = Array.isArray(options) ? options : []
  const raw = normalizeRegionCodeValue(code)
  const lvl = trimText(level).toUpperCase()
  if (!raw || REGION_LEVELS.indexOf(lvl) === -1) return null
  let target = raw
  if (lvl === 'PROVINCE' && /^\d{2}$/.test(raw)) target = raw + '0000'
  if (lvl === 'CITY' && /^\d{4}$/.test(raw)) target = raw + '00'
  for (let i = 0; i < list.length; i += 1) {
    const item = list[i]
    if (!item) continue
    const itemCode = extractRegionCode(item)
    if (!itemCode) continue
    if (itemCode === target) return item
  }
  return null
}

/**
 * 编辑回填路径解析：按 6 位码层级在省/市/区列表中定位；
 * 未命中标记缺失层级并保留原码；省级码/市级码不要求下级存在，不视作未匹配。
 */
export function resolveRegionBackfill(adcode, provinces, cities, counties, regionName) {
  const raw = normalizeRegionCodeValue(adcode)
  const levels = findRegionBackfillLevels(raw)
  const fallbackLabel = formatRegionCodeFallbackLabel(raw, regionName)
  if (!levels.valid) {
    return {
      valid: false,
      level: '',
      code: raw,
      province: null,
      city: null,
      county: null,
      complete: false,
      missingLevel: '',
      fallbackLabel: fallbackLabel
    }
  }
  const province = matchRegionOptionByLevel(provinces, levels.provinceCode, 'PROVINCE')
  if (levels.level === 'PROVINCE') {
    return {
      valid: true,
      level: 'PROVINCE',
      code: raw,
      province: province,
      city: null,
      county: null,
      complete: Boolean(province),
      missingLevel: province ? '' : 'PROVINCE',
      fallbackLabel: fallbackLabel
    }
  }
  const city = province ? matchRegionOptionByLevel(cities, levels.cityCode, 'CITY') : null
  if (levels.level === 'CITY') {
    let missingLevel = ''
    if (!province) missingLevel = 'PROVINCE'
    else if (!city) missingLevel = 'CITY'
    return {
      valid: true,
      level: 'CITY',
      code: raw,
      province: province,
      city: city,
      county: null,
      complete: missingLevel === '',
      missingLevel: missingLevel,
      fallbackLabel: fallbackLabel
    }
  }
  const county = city ? matchRegionOptionByLevel(counties, raw, 'COUNTY') : null
  let missingLevel = ''
  if (!province) missingLevel = 'PROVINCE'
  else if (!city) missingLevel = 'CITY'
  else if (!county) missingLevel = 'COUNTY'
  return {
    valid: true,
    level: 'COUNTY',
    code: raw,
    province: province,
    city: city,
    county: county,
    complete: missingLevel === '',
    missingLevel: missingLevel,
    fallbackLabel: fallbackLabel
  }
}

/**
 * 下拉兜底选项：当前 6 位值不在选项列表中时置顶一个兜底项，避免显示为空或丢值。
 */
export function buildRegionSelectFallbackOptions(options, selectedValue, fallbackLabel) {
  const list = Array.isArray(options) ? options.slice() : []
  const current = normalizeRegionCodeValue(selectedValue)
  if (!current) return list
  const exists = list.some(item => {
    if (!item) return false
    return extractRegionCode(item) === current
  })
  if (exists) return list
  const label = trimText(fallbackLabel) || formatRegionCodeFallbackLabel(current, '') || current
  list.unshift({
    value: current,
    code: current,
    name: '',
    fullName: '',
    level: '',
    parentCode: '',
    provinceCode: '',
    cityCode: '',
    provinceName: '',
    cityName: '',
    label: label,
    isFallback: true
  })
  return list
}

/**
 * 级联失败/为空判定与友好提示：任一层请求失败或返回空数组都视为不可用。
 */
export function resolveRegionUnavailableMessage(states) {
  const source = states || {}
  const province = source.province || {}
  const city = source.city || {}
  const county = source.county || {}
  if (province.failed) return '省份行政区划数据加载失败，可重试或手动输入 6 位代码'
  if (province.empty) return '未获取到省份行政区划数据，可重试或手动输入 6 位代码'
  if (source.provinceCode) {
    if (city.failed) return '城市行政区划数据加载失败，可重试或手动输入 6 位代码'
    if (city.empty) return '该省下未获取到城市行政区划数据，可重试或手动输入 6 位代码'
  }
  if (source.cityCode) {
    if (county.failed) return '区县行政区划数据加载失败，可重试或手动输入 6 位代码'
    if (county.empty) return '该市下未获取到区县行政区划数据，可重试或手动输入 6 位代码'
  }
  return ''
}

export function isRegionCascadeUnavailable(states) {
  return resolveRegionUnavailableMessage(states) !== ''
}

/**
 * region-change 事件负载：含 code/name/fullName/level/parentCode/provinceCode/cityCode 等。
 */
export function buildRegionSelectionPayload(option, level, fallbackCode) {
  const rawCode = extractRegionCode(option) || normalizeRegionCodeValue(fallbackCode)
  if (!rawCode) return null
  const explicitLevel = trimText(level).toUpperCase() ||
    (option && trimText(option.level).toUpperCase()) || ''
  const resolvedLevel = explicitLevel || inferRegionLevel(rawCode)
  const name = trimText(option && option.name)
  const fullName = trimText(option && option.fullName) || name || rawCode
  let parentCode = trimText(option && option.parentCode)
  if (!parentCode) {
    if (resolvedLevel === 'CITY') parentCode = deriveProvinceCode(rawCode)
    else if (resolvedLevel === 'COUNTY') parentCode = deriveCityCode(rawCode)
  }
  return {
    code: rawCode,
    name: name,
    fullName: fullName,
    level: resolvedLevel,
    parentCode: parentCode,
    provinceCode: trimText(option && option.provinceCode) || deriveProvinceCode(rawCode),
    cityCode: trimText(option && option.cityCode) || deriveCityCode(rawCode),
    provinceName: trimText(option && option.provinceName),
    cityName: trimText(option && option.cityName)
  }
}
