/**
 * 服务页能源服务组件 SERVICE_ENERGY 纯逻辑（MKT-CMS-DSN-CR-014 §2、§3、§6）。
 *
 * 责任：
 * - metadata 能源约束安全回退（半径/来源范围/默认仅可用/标题白名单/目标类型）；
 * - 组件配置归一、校验（含 mapTarget/stationTarget/moreTarget 三个跳转位）与预览摘要；
 * - 预览文案解析（中英 key 集合一致；缺失回退默认文案，绝不展示原始 key，不请求定位/站点数据）。
 */

import {
  normalizeTarget,
  targetToPayload,
  validateTarget
} from './serviceTarget.js'

export const SERVICE_ENERGY_TYPE = 'SERVICE_ENERGY'

export const ENERGY_TARGET_TYPES = Object.freeze(['NATIVE', 'H5', 'NONE'])

export const ENERGY_TARGET_FIELDS = Object.freeze([
  { key: 'mapTarget', label: '点击地图跳转' },
  { key: 'stationTarget', label: '点击最近站点卡片跳转' },
  { key: 'moreTarget', label: '点击「更多站点」跳转' }
])

export const ENERGY_TARGET_LABELS = Object.freeze({
  mapTarget: '点击地图跳转',
  stationTarget: '点击最近站点卡片跳转',
  moreTarget: '点击「更多站点」跳转'
})

export const ENERGY_RADIUS_FALLBACK = Object.freeze({ min: 100, max: 50000, default: 5000 })

export const ENERGY_SOURCE_SCOPES = Object.freeze(['ALL', 'REAL', 'SIMULATED'])

export const ENERGY_ONLY_AVAILABLE_DEFAULT = false

export const ENERGY_TITLE_KEY = 'service_energy_title'

export const ENERGY_TITLE_KEYS = Object.freeze([ENERGY_TITLE_KEY])

export const ENERGY_FIXED_COPY_KEYS = Object.freeze([
  'service_energy_empty',
  'service_energy_no_available',
  'service_energy_error',
  'service_energy_simulated',
  'service_energy_more'
])

export const ENERGY_COPY_KEYS = Object.freeze([ENERGY_TITLE_KEY].concat(ENERGY_FIXED_COPY_KEYS))

const ENERGY_COPY_TEXTS = {
  zh: {
    service_energy_title: '能源服务',
    service_energy_empty: '附近暂无能源服务站点',
    service_energy_no_available: '暂无可确认可用站点',
    service_energy_error: '能源服务信息加载失败，请稍后重试',
    service_energy_simulated: '部分数据为模拟数据',
    service_energy_more: '查看更多站点',
    placeholder: '能源服务组件',
    placeholderHint: '预览占位：不请求定位与站点数据',
    radiusLabel: '搜索半径',
    availabilityLabel: '站点范围',
    sourceScopeLabel: '数据来源',
    onlyAvailableTrue: '仅展示可用站点',
    onlyAvailableFalse: '展示全部站点',
    unitMeter: '米',
    unitKilometer: 'km'
  },
  en: {
    service_energy_title: 'Energy Service',
    service_energy_empty: 'No energy service stations nearby',
    service_energy_no_available: 'No confirmed available stations',
    service_energy_error: 'Failed to load energy service info, please try again later',
    service_energy_simulated: 'Some data is simulated',
    service_energy_more: 'View more stations',
    placeholder: 'Energy Service Component',
    placeholderHint: 'Preview placeholder: no location or station requests',
    radiusLabel: 'Search radius',
    availabilityLabel: 'Station scope',
    sourceScopeLabel: 'Data source',
    onlyAvailableTrue: 'Available stations only',
    onlyAvailableFalse: 'All stations',
    unitMeter: 'm',
    unitKilometer: 'km'
  }
}

const ENERGY_SOURCE_SCOPE_LABELS = {
  zh: {
    ALL: '全部（ALL）',
    REAL: '真实（REAL）',
    SIMULATED: '模拟（SIMULATED）'
  },
  en: {
    ALL: 'All (ALL)',
    REAL: 'Real (REAL)',
    SIMULATED: 'Simulated (SIMULATED)'
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function asArray(value) {
  if (Array.isArray(value)) return value
  if (value === null || value === undefined || value === '') return []
  return [value]
}

function firstDefined(candidates) {
  for (let index = 0; index < candidates.length; index += 1) {
    const value = candidates[index]
    if (value !== undefined && value !== null && value !== '') {
      return value
    }
  }
  return undefined
}

function firstNumber(candidates, fallback) {
  const value = firstDefined(candidates)
  if (value === undefined) return fallback
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function normalizeStringList(source) {
  const result = []
  const seen = {}
  asArray(source).forEach(item => {
    if (item === null || item === undefined) return
    let value
    if (typeof item === 'object') {
      value = firstDefined([item.value, item.code, item.key, item.name])
    } else {
      value = item
    }
    if (value === null || value === undefined) return
    const text = String(value).trim()
    if (!text || seen[text]) return
    seen[text] = true
    result.push(text)
  })
  return result
}

function resolveBoolean(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false
  return value
}

/**
 * 归一中文/英文文案语言标识
 *
 * @param {string} locale 语言标识
 * @returns {string} zh / en
 */
export function normalizeEnergyLocale(locale) {
  const text = String(locale === null || locale === undefined ? '' : locale).trim().toLowerCase()
  return text.indexOf('en') === 0 ? 'en' : 'zh'
}

/**
 * 固定/标题文案 key 解析（中英 key 集合一致）
 *
 * @param {string} key 文案 key
 * @param {string} locale 语言标识
 * @returns {string} 文案；未知 key 回退空串
 */
export function resolveEnergyCopyText(key, locale) {
  if (!key) return ''
  const text = String(key).trim()
  if (!text) return ''
  const dict = ENERGY_COPY_TEXTS[normalizeEnergyLocale(locale)]
  return dict[text] || ''
}

/**
 * 标题文案解析：titleKey 为空不显示；缺失映射回退默认标题，绝不展示原始 key
 *
 * @param {string} titleKey 标题文案 key
 * @param {string} locale 语言标识
 * @returns {string} 标题文案（titleKey 为空返回空串）
 */
export function resolveEnergyTitle(titleKey, locale) {
  if (titleKey === null || titleKey === undefined) return ''
  const key = String(titleKey).trim()
  if (!key) return ''
  const dict = ENERGY_COPY_TEXTS[normalizeEnergyLocale(locale)]
  return dict[ENERGY_TITLE_KEY]
}

/**
 * 数据来源范围展示文案（含枚举码，中英一致）
 *
 * @param {string} scope ALL/REAL/SIMULATED
 * @param {string} locale 语言标识
 * @returns {string} 展示文案
 */
export function energySourceScopeLabel(scope, locale) {
  const key = String(scope === null || scope === undefined ? '' : scope).trim()
  const labels = ENERGY_SOURCE_SCOPE_LABELS[normalizeEnergyLocale(locale)]
  if (labels[key]) return labels[key]
  return key || labels.ALL
}

/**
 * 解析半径约束（metadata 缺失时安全回退 100/50000/5000）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {{min:number,max:number,default:number}} 半径约束
 */
export function resolveEnergyRadiusConstraints(metadata) {
  const source = metadata && isPlainObject(metadata.energyRadiusMeters)
    ? metadata.energyRadiusMeters
    : {}
  let min = firstNumber([source.min], ENERGY_RADIUS_FALLBACK.min)
  let max = firstNumber([source.max], ENERGY_RADIUS_FALLBACK.max)
  if (!(min > 0)) min = ENERGY_RADIUS_FALLBACK.min
  if (!(max >= min)) max = Math.max(min, ENERGY_RADIUS_FALLBACK.max)
  const fallbackDefault = firstNumber([source.default], ENERGY_RADIUS_FALLBACK.default)
  const safeDefault = Math.min(Math.max(fallbackDefault, min), max)
  return { min: min, max: max, default: safeDefault }
}

/**
 * 解析来源范围枚举（metadata 缺失时安全回退 ALL/REAL/SIMULATED）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {Array<string>} 来源范围枚举
 */
export function resolveEnergySourceScopes(metadata) {
  const list = normalizeStringList(metadata && metadata.energySourceScopes)
    .filter(item => ENERGY_SOURCE_SCOPES.includes(item))
  return list.length ? list : ENERGY_SOURCE_SCOPES.slice()
}

/**
 * 解析仅可用默认值（默认 false）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {boolean} 默认值
 */
export function resolveEnergyOnlyAvailableDefault(metadata) {
  const value = resolveBoolean(metadata && metadata.energyOnlyAvailableDefault, ENERGY_ONLY_AVAILABLE_DEFAULT)
  return typeof value === 'boolean' ? value : ENERGY_ONLY_AVAILABLE_DEFAULT
}

/**
 * 解析标题 key 白名单（默认仅 service_energy_title；固定文案 key 永不可作标题）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {Array<string>} 标题 key 白名单
 */
export function resolveEnergyTitleKeys(metadata) {
  const list = normalizeStringList(metadata && metadata.energyTitleKeys)
    .filter(item => !ENERGY_FIXED_COPY_KEYS.includes(item))
  return list.length ? list : ENERGY_TITLE_KEYS.slice()
}

/**
 * 解析跳转目标类型枚举：优先 constraints.energyTargetTypes，缺失安全回退 NATIVE/H5/NONE
 *
 * @param {object} metadata 归一后的 metadata（或原始 metadata）
 * @returns {Array<string>} 目标类型枚举
 */
export function resolveEnergyTargetTypes(metadata) {
  const source = isPlainObject(metadata) ? metadata : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const raw = source.raw && isPlainObject(source.raw) && isPlainObject(source.raw.constraints)
    ? source.raw.constraints.energyTargetTypes
    : undefined
  const list = normalizeStringList(firstDefined([
    source.energyTargetTypes,
    constraints.energyTargetTypes,
    raw
  ])).filter(item => ENERGY_TARGET_TYPES.includes(item))
  return list.length ? list : ENERGY_TARGET_TYPES.slice()
}

/**
 * 归一单个能源跳转位目标：缺省/null/未传归一为 {type:'NONE'}，非法值原样保留供校验提示
 *
 * @param {*} target 原始目标
 * @returns {object} 归一目标
 */
export function normalizeEnergyTarget(target) {
  if (target === undefined || target === null) {
    return { type: 'NONE' }
  }
  return normalizeTarget(target)
}

/**
 * 能源跳转位提交载荷：NONE 仅 type，H5 url，NATIVE routeCode+params，非法值透传
 *
 * @param {*} target 目标
 * @returns {object} 载荷目标
 */
export function energyTargetToPayload(target) {
  return targetToPayload(normalizeEnergyTarget(target))
}

/**
 * 校验单个能源跳转位目标（与后端 105024 及条目目标同源）
 *
 * @param {string} field mapTarget / stationTarget / moreTarget
 * @param {*} target 原始目标
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean, normalized:object, message:string}} 校验结果
 */
export function validateEnergyTarget(field, target, metadata) {
  const key = field || 'target'
  const label = ENERGY_TARGET_LABELS[key] || key
  const targetTypes = resolveEnergyTargetTypes(metadata)
  const errors = validateTarget(target, metadata, { targetTypes: targetTypes })
  const normalized = normalizeEnergyTarget(target)
  if (!errors.length) {
    return { valid: true, normalized: normalized, message: '' }
  }
  return {
    valid: false,
    normalized: normalized,
    message: label + ' ' + key + '：' + errors.join('；')
  }
}

/**
 * 校验搜索半径：缺省补齐默认值；非法（范围/非整数/空）不静默纠正
 *
 * @param {*} value 原始值
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean, normalized:*, message:string}} 校验结果
 */
export function validateEnergyRadiusMeters(value, metadata) {
  const constraints = resolveEnergyRadiusConstraints(metadata)
  if (value === undefined || value === null) {
    return { valid: true, normalized: constraints.default, message: '' }
  }
  if (typeof value === 'string' && value.trim() === '') {
    return {
      valid: false,
      normalized: value,
      message: '搜索半径 radiusMeters 不能为空，必须为 ' + constraints.min + '~' + constraints.max + ' 米的整数'
    }
  }
  const number = typeof value === 'string' ? Number(value.trim()) : Number(value)
  if (!Number.isFinite(number) || !Number.isInteger(number)) {
    return {
      valid: false,
      normalized: value,
      message: '搜索半径 radiusMeters 必须为整数，且范围 ' + constraints.min + '~' + constraints.max + ' 米，当前为 ' + value
    }
  }
  if (number < constraints.min || number > constraints.max) {
    return {
      valid: false,
      normalized: value,
      message: '搜索半径 radiusMeters 必须为 ' + constraints.min + '~' + constraints.max + ' 米的整数，当前为 ' + value
    }
  }
  return { valid: true, normalized: number, message: '' }
}

/**
 * 校验来源范围枚举
 *
 * @param {*} value 原始值
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean, normalized:*, message:string}} 校验结果
 */
export function validateEnergySourceScope(value, metadata) {
  const scopes = resolveEnergySourceScopes(metadata)
  if (value === undefined || value === null ||
    (typeof value === 'string' && value.trim() === '')) {
    return { valid: true, normalized: 'ALL', message: '' }
  }
  const text = typeof value === 'string' ? value.trim() : value
  if (!scopes.includes(text)) {
    return {
      valid: false,
      normalized: value,
      message: '数据来源范围 sourceScope 仅支持 ' + scopes.join('/') + '，当前为 ' + value
    }
  }
  return { valid: true, normalized: text, message: '' }
}

/**
 * 校验标题文案 key 白名单（空合法=不显示标题行）
 *
 * @param {*} value 标题 key
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean, normalized:string, message:string}} 校验结果
 */
export function validateEnergyTitleKey(value, metadata) {
  const text = value === null || value === undefined ? '' : String(value).trim()
  if (!text) {
    return { valid: true, normalized: '', message: '' }
  }
  const allowed = resolveEnergyTitleKeys(metadata)
  if (!allowed.includes(text)) {
    return {
      valid: false,
      normalized: text,
      message: '标题文案 key titleKey ' + text + ' 不在能源组件标题白名单中（仅允许 ' + allowed.join('/') + '）'
    }
  }
  return { valid: true, normalized: text, message: '' }
}

/**
 * 归一缺失半径（仅缺省补齐默认值，非法值原样保留以便校验提示）
 *
 * @param {*} value 原始值
 * @param {object} metadata 归一后的 metadata
 * @returns {*} 归一值
 */
export function normalizeEnergyRadiusMeters(value, metadata) {
  if (value === undefined || value === null) {
    return resolveEnergyRadiusConstraints(metadata).default
  }
  return value
}

/**
 * 序列化半径：合法值转数字，缺省补齐默认值，非法值原样保留不静默纠正
 *
 * @param {*} value 原始值
 * @param {object} metadata 归一后的 metadata
 * @returns {*} 序列化值
 */
export function serializeEnergyRadiusMeters(value, metadata) {
  const checked = validateEnergyRadiusMeters(value, metadata)
  if (checked.valid) return checked.normalized
  return value
}

/**
 * 归一来源范围（缺省补齐 ALL，非法值原样保留以便校验提示）
 *
 * @param {*} value 原始值
 * @param {object} metadata 归一后的 metadata
 * @returns {*} 归一值
 */
export function normalizeEnergySourceScope(value, metadata) {
  const checked = validateEnergySourceScope(value, metadata)
  if (value === undefined || value === null ||
    (typeof value === 'string' && value.trim() === '')) {
    return checked.normalized
  }
  return value
}

/**
 * 归一布尔字段（缺省补齐默认值，非法值原样保留以便校验提示）
 *
 * @param {*} value 原始值
 * @param {boolean} fallback 默认值
 * @returns {*} 归一值
 */
export function normalizeEnergyBoolean(value, fallback) {
  return resolveBoolean(value, fallback)
}

/**
 * 校验布尔字段（缺省合法，非法非布尔给出提示）
 *
 * @param {*} value 原始值
 * @param {string} field 字段名
 * @param {string} label 展示名
 * @returns {{valid:boolean, message:string}} 校验结果
 */
export function validateEnergyBooleanField(value, field, label) {
  if (value === undefined || value === null || value === '') {
    return { valid: true, message: '' }
  }
  if (typeof value === 'boolean' || value === 'true' || value === 'false') {
    return { valid: true, message: '' }
  }
  return {
    valid: false,
    message: label + ' ' + field + ' 必须为布尔值，当前为 ' + value
  }
}

/**
 * 能源组件配置校验（字段级，返回 {field,message} 列表）
 *
 * @param {object} component 组件（草稿回显或原始）
 * @param {object} metadata 归一后的 metadata
 * @returns {Array<object>} 校验错误列表
 */
export function collectEnergyConfigErrors(component, metadata) {
  const source = component || {}
  const errors = []
  const titleResult = validateEnergyTitleKey(source.titleKey, metadata)
  if (!titleResult.valid) {
    errors.push({ field: 'titleKey', message: titleResult.message })
  }
  const radiusResult = validateEnergyRadiusMeters(source.radiusMeters, metadata)
  if (!radiusResult.valid) {
    errors.push({ field: 'radiusMeters', message: radiusResult.message })
  }
  const scopeResult = validateEnergySourceScope(source.sourceScope, metadata)
  if (!scopeResult.valid) {
    errors.push({ field: 'sourceScope', message: scopeResult.message })
  }
  const onlyResult = validateEnergyBooleanField(source.onlyAvailable, 'onlyAvailable', '是否仅展示可用站点')
  if (!onlyResult.valid) {
    errors.push({ field: 'onlyAvailable', message: onlyResult.message })
  }
  const visibleResult = validateEnergyBooleanField(source.visible, 'visible', '是否展示')
  if (!visibleResult.valid) {
    errors.push({ field: 'visible', message: visibleResult.message })
  }
  ENERGY_TARGET_FIELDS.forEach(field => {
    const targetResult = validateEnergyTarget(field.key, source[field.key], metadata)
    if (!targetResult.valid) {
      errors.push({ field: field.key, message: targetResult.message })
    }
  })
  if (Array.isArray(source.items) && source.items.length > 0) {
    errors.push({
      field: 'items',
      message: '能源服务组件为动态零条目组件，不允许配置条目（items 必须为空）'
    })
  }
  return errors
}

/**
 * 搜索半径展示文案（如 5000 米（5 km） / 5000 m (5 km)）
 *
 * @param {*} radiusMeters 半径（米）
 * @param {string} locale 语言标识
 * @returns {string} 展示文案
 */
export function formatEnergyRadius(radiusMeters, locale) {
  const checked = validateEnergyRadiusMeters(radiusMeters, null)
  const value = checked.valid ? checked.normalized : radiusMeters
  const number = Number(value)
  if (!Number.isFinite(number)) return String(value === undefined || value === null ? '' : value)
  const dict = ENERGY_COPY_TEXTS[normalizeEnergyLocale(locale)]
  if (number >= 1000 && number % 1000 === 0) {
    return number + ' ' + dict.unitMeter + '（' + (number / 1000) + ' ' + dict.unitKilometer + '）'
  }
  return number + ' ' + dict.unitMeter
}

/**
 * 预览占位配置摘要（纯本地，不请求定位/站点数据）
 *
 * @param {object} component 能源组件
 * @param {string} locale 语言标识
 * @param {object} metadata 归一后的 metadata（可选）
 * @returns {object} 摘要
 */
export function resolveEnergyConfigSummary(component, locale, metadata) {
  const source = component || {}
  const dict = ENERGY_COPY_TEXTS[normalizeEnergyLocale(locale)]
  const titleText = resolveEnergyTitle(source.titleKey, locale)
  const showTitle = !!(source.titleKey && String(source.titleKey).trim())
  const radiusConstraints = resolveEnergyRadiusConstraints(metadata)
  const radiusValue = source.radiusMeters === undefined || source.radiusMeters === null
    ? radiusConstraints.default
    : source.radiusMeters
  const onlyAvailable = source.onlyAvailable === true || source.onlyAvailable === 'true'
  const scopeValue = source.sourceScope === undefined || source.sourceScope === null ||
    (typeof source.sourceScope === 'string' && source.sourceScope.trim() === '')
    ? 'ALL'
    : String(source.sourceScope).trim()
  const sourceScopeText = energySourceScopeLabel(scopeValue, locale)
  const onlyAvailableText = onlyAvailable ? dict.onlyAvailableTrue : dict.onlyAvailableFalse
  const radiusText = formatEnergyRadius(radiusValue, locale)
  const visible = source.visible !== false && source.visible !== 'false'
  return {
    showTitle: showTitle,
    titleText: showTitle ? titleText : '',
    radiusMeters: radiusValue,
    radiusText: radiusText,
    onlyAvailable: onlyAvailable,
    onlyAvailableText: onlyAvailableText,
    sourceScope: scopeValue,
    sourceScopeText: sourceScopeText,
    visible: visible,
    placeholderText: dict.placeholder,
    placeholderHint: dict.placeholderHint,
    radiusLabel: dict.radiusLabel,
    availabilityLabel: dict.availabilityLabel,
    sourceScopeLabel: dict.sourceScopeLabel,
    summaryText: dict.radiusLabel + ' ' + radiusText + ' · ' +
      dict.availabilityLabel + ' ' + onlyAvailableText + ' · ' +
      dict.sourceScopeLabel + ' ' + sourceScopeText
  }
}

/**
 * metadata 能源约束归一（后端下发优先，缺失安全回退）
 *
 * @param {object} raw 原始 metadata
 * @returns {object} 能源约束字段
 */
export function normalizeEnergyMetadata(raw) {
  const source = isPlainObject(raw) ? raw : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const radiusRaw = firstDefined([
    constraints.energyRadiusMeters,
    source.energyRadiusMeters
  ])
  const radiusObject = isPlainObject(radiusRaw) ? radiusRaw : {}
  let min = firstNumber([
    radiusObject.min,
    constraints.energyRadiusMetersMin,
    source.energyRadiusMetersMin
  ], ENERGY_RADIUS_FALLBACK.min)
  let max = firstNumber([
    radiusObject.max,
    constraints.energyRadiusMetersMax,
    source.energyRadiusMetersMax
  ], ENERGY_RADIUS_FALLBACK.max)
  if (!(min > 0)) min = ENERGY_RADIUS_FALLBACK.min
  if (!(max >= min)) max = Math.max(min, ENERGY_RADIUS_FALLBACK.max)
  const defaultRaw = firstNumber([
    radiusObject.default,
    constraints.energyRadiusMetersDefault,
    source.energyRadiusMetersDefault
  ], ENERGY_RADIUS_FALLBACK.default)
  const defaultValue = Math.min(Math.max(defaultRaw, min), max)
  const scopesSource = firstDefined([
    constraints.energySourceScopes,
    source.energySourceScopes,
    constraints.energySourceScopeOptions,
    source.energySourceScopeOptions
  ])
  const scopes = normalizeStringList(scopesSource)
    .filter(item => ENERGY_SOURCE_SCOPES.includes(item))
  const onlyAvailableRaw = firstDefined([
    constraints.energyOnlyAvailableDefault,
    source.energyOnlyAvailableDefault,
    constraints.energyOnlyAvailableByDefault,
    source.energyOnlyAvailableByDefault
  ])
  const onlyAvailable = resolveBoolean(onlyAvailableRaw, ENERGY_ONLY_AVAILABLE_DEFAULT)
  const titleKeysSource = firstDefined([
    constraints.energyTitleKeys,
    source.energyTitleKeys,
    constraints.energyTitleKeysWhitelist,
    source.energyTitleKeysWhitelist
  ])
  const titleKeys = normalizeStringList(titleKeysSource)
    .filter(item => !ENERGY_FIXED_COPY_KEYS.includes(item))
  const targetTypesSource = firstDefined([
    constraints.energyTargetTypes,
    source.energyTargetTypes
  ])
  const targetTypes = normalizeStringList(targetTypesSource)
    .filter(item => ENERGY_TARGET_TYPES.includes(item))
  return {
    energyRadiusMeters: {
      min: min,
      max: max,
      default: defaultValue
    },
    energySourceScopes: scopes.length ? scopes : ENERGY_SOURCE_SCOPES.slice(),
    energyOnlyAvailableDefault: typeof onlyAvailable === 'boolean'
      ? onlyAvailable
      : ENERGY_ONLY_AVAILABLE_DEFAULT,
    energyTitleKeys: titleKeys.length ? titleKeys : ENERGY_TITLE_KEYS.slice(),
    energyTargetTypes: targetTypes.length ? targetTypes : ENERGY_TARGET_TYPES.slice()
  }
}
