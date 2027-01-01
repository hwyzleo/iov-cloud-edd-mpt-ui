/**
 * IOV-RSMS 行政区划选择公共纯函数（车辆表单/查询复用）。
 *
 * 生产 `/iov-es/api/mpt/energy/region/v1/options` 实测口径：
 * - PROVINCE 返回 code 为 2 位（如 11 北京市）；
 * - CITY 返回 code 为 4 位（如 4403 深圳市）；
 * - COUNTY 返回 code 为 6 位（如 440305 南山区）；
 * - 不传 level 时按 code 升序返回全层级前 50 条（2/4/6 位混合）。
 * 车辆 regionCode 统一提交/查询 6 位 GB/T 2260 码：省 2 位 + 0000、市 4 位 + 00、区县原 6 位。
 *
 * 本模块不依赖 Vue / 请求 / esMeta，便于 node:test 直接用 babel 转译加载。
 */

export const REGION_LEVELS = ['PROVINCE', 'CITY', 'COUNTY']
export const REGION_SEARCH_LIMIT = 50
export const REGION_UNAVAILABLE_MESSAGE = '行政区划数据暂不可用，可手动输入 6 位行政区划代码'
export const REGION_FALLBACK_HINT_PREFIX = '未匹配到完整行政区划，已保留当前值：'
export const REGION_MANUAL_HINT = '行政区划代码通常为 6 位数字'

export function normalizeRegionCodeValue(value) {
  if (value === null || value === undefined) {
    return ''
  }
  return String(value).trim()
}

export function extractRegionCode(value) {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'object') {
    if (value.code !== undefined && value.code !== null && value.code !== '') {
      return normalizeRegionCodeValue(value.code)
    }
    if (value.adcode !== undefined && value.adcode !== null && value.adcode !== '') {
      return normalizeRegionCodeValue(value.adcode)
    }
    if (value.value !== undefined && value.value !== null && value.value !== '') {
      return normalizeRegionCodeValue(value.value)
    }
    return ''
  }
  return normalizeRegionCodeValue(value)
}

export function isRegionCodeSixDigits(value) {
  return /^\d{6}$/.test(normalizeRegionCodeValue(value))
}

/**
 * 将 API 层级 code 规范为 6 位 GB/T 2260 码：
 * 2 位省码 + 0000、4 位市码 + 00、6 位原样；非数字/异常长度保留原值（兼容历史值）。
 */
export function normalizeRegionEmitCode(code, level) {
  const raw = extractRegionCode(code)
  if (!raw) {
    return ''
  }
  if (/^\d{6}$/.test(raw)) {
    return raw
  }
  if (/^\d{2}$/.test(raw)) {
    return raw + '0000'
  }
  if (/^\d{4}$/.test(raw)) {
    return raw + '00'
  }
  return raw
}

export function normalizeRegionOptionCode(code, level) {
  return normalizeRegionEmitCode(code, level)
}

export function inferRegionLevel(code, level) {
  const explicit = normalizeRegionCodeValue(level).toUpperCase()
  if (REGION_LEVELS.indexOf(explicit) !== -1) {
    return explicit
  }
  const raw = normalizeRegionCodeValue(code)
  if (/^\d{2}$/.test(raw)) {
    return 'PROVINCE'
  }
  if (/^\d{4}$/.test(raw)) {
    return 'CITY'
  }
  if (/^\d{6}$/.test(raw)) {
    if (raw.slice(2) === '0000') {
      return 'PROVINCE'
    }
    if (raw.slice(4) === '00') {
      return 'CITY'
    }
    return 'COUNTY'
  }
  return ''
}

export function formatRegionCodeOptionLabel(region) {
  if (!region) {
    return ''
  }
  const rawCode = extractRegionCode(region)
  const code = normalizeRegionOptionCode(rawCode, region.level)
  const fullName = normalizeRegionCodeValue(region.fullName) ||
    normalizeRegionCodeValue(region.name) || ''
  if (fullName && code) {
    return fullName + '（' + code + '）'
  }
  return fullName || code || ''
}

export function formatRegionCodeFallbackLabel(code, name) {
  const codeText = normalizeRegionCodeValue(code)
  const nameText = normalizeRegionCodeValue(name)
  if (nameText && codeText) {
    return nameText + '（' + codeText + '）'
  }
  if (codeText) {
    return codeText
  }
  return nameText
}

export function formatRegionManualHint(value) {
  const raw = normalizeRegionCodeValue(value)
  if (!raw || isRegionCodeSixDigits(raw)) {
    return ''
  }
  return REGION_MANUAL_HINT + '（当前：' + raw + '）'
}

function extractRegionOptionList(data) {
  if (Array.isArray(data)) {
    return data
  }
  if (data && typeof data === 'object') {
    const candidates = [data.items, data.list, data.rows, data.options, data.data]
    for (let i = 0; i < candidates.length; i++) {
      if (Array.isArray(candidates[i])) {
        return candidates[i]
      }
    }
  }
  return []
}

function trimText(value) {
  if (value === null || value === undefined) {
    return ''
  }
  return String(value).trim()
}

/**
 * 行政区划选项归一化：兼容 ApiResponse.data / 包装对象 / 字段别名，
 * 把 2/4/6 位 API code 统一规范为 6 位 value/code，保留 name/fullName，按 6 位 code 去重。
 */
export function buildRegionOptionItems(data) {
  const list = extractRegionOptionList(data)
  const seen = {}
  const result = []
  list.forEach(item => {
    if (item === null || item === undefined || item === '') {
      return
    }
    let rawCode = ''
    let name = ''
    let fullName = ''
    let level = ''
    if (typeof item === 'string' || typeof item === 'number') {
      rawCode = normalizeRegionCodeValue(item)
    } else if (typeof item === 'object') {
      rawCode = extractRegionCode(item)
      name = trimText(item.name)
      fullName = trimText(item.fullName)
      level = trimText(item.level).toUpperCase()
    }
    if (!rawCode) {
      return
    }
    const resolvedLevel = inferRegionLevel(rawCode, level)
    const code = normalizeRegionOptionCode(rawCode, resolvedLevel)
    if (!code || seen[code]) {
      return
    }
    seen[code] = true
    const finalFullName = fullName || name || code
    const provinceCode = trimText(item && item.provinceCode) ||
      (/^\d{6}$/.test(code) ? code.slice(0, 2) : '')
    const cityCode = trimText(item && item.cityCode) ||
      (/^\d{6}$/.test(code) ? code.slice(0, 4) : '')
    const normalized = {
      value: code,
      code: code,
      rawCode: rawCode,
      name: name,
      fullName: finalFullName,
      level: resolvedLevel,
      provinceCode: provinceCode,
      cityCode: cityCode,
      provinceName: trimText(item && item.provinceName),
      cityName: trimText(item && item.cityName),
      label: ''
    }
    normalized.label = formatRegionCodeOptionLabel(normalized) || code
    result.push(normalized)
  })
  return result
}

/**
 * 判断 6 位码的回填层级：XX0000 省、XXXX00 市、其余 6 位为区县；非 6 位数字返回 invalid。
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
  const provinceCode = raw.slice(0, 2)
  const cityCode = raw.slice(0, 4)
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
 * 生成下钻参数 parentCode：市按省前 2 位，区县按市前 4 位。
 */
export function buildRegionParentCode(code, level) {
  const raw = extractRegionCode(code)
  const lvl = normalizeRegionCodeValue(level).toUpperCase()
  if (lvl === 'CITY') {
    return raw.length >= 2 ? raw.slice(0, 2) : ''
  }
  if (lvl === 'COUNTY') {
    return raw.length >= 4 ? raw.slice(0, 4) : ''
  }
  return ''
}

/**
 * 任意级别选择结果解析：优先区县，其次市，最后省；清空回退到已选上级 6 位码或 ''。
 * 入参兼容 { province/city/county } 或 { provinceCode/cityCode/countyCode }，值可为字符串或选项对象。
 */
export function resolveRegionSelectionCode(selection) {
  const source = selection || {}
  const province = extractRegionCode(source.province !== undefined ? source.province : source.provinceCode)
  const city = extractRegionCode(source.city !== undefined ? source.city : source.cityCode)
  const county = extractRegionCode(source.county !== undefined ? source.county : source.countyCode)
  if (county) {
    return normalizeRegionEmitCode(county, 'COUNTY')
  }
  if (city) {
    return normalizeRegionEmitCode(city, 'CITY')
  }
  if (province) {
    return normalizeRegionEmitCode(province, 'PROVINCE')
  }
  return ''
}

export function matchRegionOptionByLevel(options, code, level) {
  const list = Array.isArray(options) ? options : []
  const raw = normalizeRegionCodeValue(code)
  const lvl = normalizeRegionCodeValue(level).toUpperCase()
  if (!raw || REGION_LEVELS.indexOf(lvl) === -1) {
    return null
  }
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    if (!item) {
      continue
    }
    const itemRaw = extractRegionCode(item)
    if (!itemRaw) {
      continue
    }
    const itemLevel = trimText(item.level).toUpperCase()
    const itemCode = normalizeRegionOptionCode(itemRaw, itemLevel || lvl)
    if (lvl === 'PROVINCE' && itemCode.slice(0, 2) === raw.slice(0, 2)) {
      return item
    }
    if (lvl === 'CITY' && itemCode.slice(0, 4) === raw.slice(0, 4)) {
      return item
    }
    if (lvl === 'COUNTY' && itemCode === raw) {
      return item
    }
  }
  return null
}

/**
 * 编辑回填路径解析：按 6 位码层级在省/市/区列表中定位；未命中标记缺失层级并保留原码。
 * 省级码/市级码不要求下级存在，不视作未匹配。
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
    if (!province) {
      missingLevel = 'PROVINCE'
    } else if (!city) {
      missingLevel = 'CITY'
    }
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
  if (!province) {
    missingLevel = 'PROVINCE'
  } else if (!city) {
    missingLevel = 'CITY'
  } else if (!county) {
    missingLevel = 'COUNTY'
  }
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
  if (!current) {
    return list
  }
  const exists = list.some(item => {
    if (!item) {
      return false
    }
    const itemCode = normalizeRegionOptionCode(extractRegionCode(item), trimText(item.level))
    return itemCode === current || extractRegionCode(item) === current
  })
  if (exists) {
    return list
  }
  const label = trimText(fallbackLabel) || formatRegionCodeFallbackLabel(current, '') || current
  list.unshift({
    value: current,
    code: current,
    rawCode: current,
    name: '',
    fullName: '',
    level: '',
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
 * 查询下拉搜索参数：空关键字也保留（后端按 code 升序返回全层级前 50 条），limit 上限 50。
 */
export function buildRegionSearchQuery(keyword, limit) {
  const text = keyword === null || keyword === undefined ? '' : String(keyword).trim()
  let size = Number(limit)
  if (!isFinite(size) || size <= 0) {
    size = REGION_SEARCH_LIMIT
  }
  size = Math.floor(size)
  if (size > REGION_SEARCH_LIMIT) {
    size = REGION_SEARCH_LIMIT
  }
  return {
    keyword: text,
    limit: size
  }
}

export function buildRegionSelectionPayload(option, level, fallbackCode) {
  const rawCode = extractRegionCode(option) || normalizeRegionCodeValue(fallbackCode)
  const lvl = normalizeRegionCodeValue(level).toUpperCase() ||
    (option && normalizeRegionCodeValue(option.level).toUpperCase()) || ''
  const code = normalizeRegionOptionCode(rawCode, lvl)
  if (!code) {
    return null
  }
  const name = trimText(option && option.name)
  const fullName = trimText(option && option.fullName) || name || code
  return {
    code: code,
    name: name,
    fullName: fullName,
    level: lvl || (option && normalizeRegionCodeValue(option.level).toUpperCase()) || '',
    provinceCode: trimText(option && option.provinceCode) || (/^\d{6}$/.test(code) ? code.slice(0, 2) : ''),
    cityCode: trimText(option && option.cityCode) || (/^\d{6}$/.test(code) ? code.slice(0, 4) : '')
  }
}
