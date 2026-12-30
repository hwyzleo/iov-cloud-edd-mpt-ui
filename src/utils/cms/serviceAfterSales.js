/**
 * 服务页售后服务组件 SERVICE_AFTER_SALES 纯逻辑（MKT-CMS-DSN-CR-016）。
 *
 * 责任：
 * - metadata 售后约束安全回退（半径/目标类型/固定文案 key）；
 * - 组件配置归一、校验（imageUrl/visible/radiusMeters/四个跳转位/未知字段/零条目）；
 * - 预览占位与配置摘要（纯本地，不请求定位/门店数据，不执行跳转）；
 * - 固定文案 key 中英解析（缺失回退默认文案，绝不展示原始 key，不复用能源 key）。
 */

import {
  normalizeTarget,
  targetToPayload,
  parseHttpsUrl,
  isHostAllowed,
  validateTarget
} from './serviceTarget.js'

export const SERVICE_AFTER_SALES_TYPE = 'SERVICE_AFTER_SALES'

export const AFTER_SALES_TARGET_TYPES = Object.freeze(['NATIVE', 'H5', 'NONE'])

export const AFTER_SALES_TARGET_FIELD_KEYS = Object.freeze([
  'imageTarget',
  'storeTarget',
  'bookingTarget',
  'moreTarget'
])

export const AFTER_SALES_TARGET_FIELDS = Object.freeze([
  { key: 'imageTarget', label: '点击图片区域跳转' },
  { key: 'storeTarget', label: '点击门店信息区域跳转' },
  { key: 'bookingTarget', label: '点击预约按钮跳转' },
  { key: 'moreTarget', label: '点击「更多附近售后门店」跳转' }
])

export const AFTER_SALES_TARGET_LABELS = Object.freeze({
  imageTarget: '点击图片区域跳转',
  storeTarget: '点击门店信息区域跳转',
  bookingTarget: '点击预约按钮跳转',
  moreTarget: '点击「更多附近售后门店」跳转'
})

export const AFTER_SALES_RADIUS_FALLBACK = Object.freeze({ min: 100, max: 50000, default: 5000 })

export const AFTER_SALES_VISIBLE_DEFAULT = true

// 兼容默认标题 key（仅用于旧草稿缺字段/文案缺失回退，不作为下拉选项硬编码列表）
export const AFTER_SALES_TITLE_KEY = 'service_after_sales_title'
export const AFTER_SALES_DEFAULT_TITLE_KEY = AFTER_SALES_TITLE_KEY

export const AFTER_SALES_FIXED_TEXT_KEYS = Object.freeze([
  'service_after_sales_booking',
  'service_after_sales_paused',
  'service_after_sales_more',
  'service_after_sales_empty',
  'service_after_sales_error',
  'service_after_sales_login_required',
  'service_after_sales_unbound',
  'service_after_sales_location_unauthorized',
  'service_after_sales_location_unavailable',
  'service_after_sales_location_last_known'
])

export const AFTER_SALES_FIXED_COPY_KEYS = AFTER_SALES_FIXED_TEXT_KEYS
export const AFTER_SALES_COPY_KEYS = AFTER_SALES_FIXED_TEXT_KEYS

// 与后端 ServicePageValidator.AFTER_SALES_CONFIG_KEYS 同源（含 sortNo；前端 payload 仍将 sortNo 置于组件层）
export const AFTER_SALES_CONFIG_KEYS = Object.freeze([
  'titleKey',
  'imageUrl',
  'visible',
  'sortNo',
  'radiusMeters',
  'imageTarget',
  'storeTarget',
  'bookingTarget',
  'moreTarget'
])

// 前端保存 payload 的 config 平铺字段（sortNo 始终在组件顶层）
export const AFTER_SALES_PAYLOAD_CONFIG_KEYS = Object.freeze([
  'titleKey',
  'imageUrl',
  'visible',
  'radiusMeters',
  'imageTarget',
  'storeTarget',
  'bookingTarget',
  'moreTarget'
])

const AFTER_SALES_COMPONENT_ALLOWED_KEYS = [
  'componentId',
  'componentType',
  'type',
  'sortNo',
  'conditions',
  'items',
  'config',
  'contentHash',
  'titleKey',
  'imageUrl',
  'visible',
  'radiusMeters',
  'imageTarget',
  'storeTarget',
  'bookingTarget',
  'moreTarget'
]

const AFTER_SALES_NESTED_CONFIG_KEYS = [
  'titleKey',
  'imageUrl',
  'visible',
  'radiusMeters',
  'imageTarget',
  'storeTarget',
  'bookingTarget',
  'moreTarget',
  'sortNo'
]

const TARGET_ALLOWED_KEYS = {
  NONE: ['type'],
  H5: ['type', 'url'],
  NATIVE: ['type', 'routeCode', 'params']
}

const AFTER_SALES_COPY_TEXTS = {
  zh: {
    service_after_sales_title: '售后服务',
    service_after_sales_booking: '预约',
    service_after_sales_paused: '暂不接单',
    service_after_sales_more: '更多附近售后门店',
    service_after_sales_empty: '附近暂无售后门店',
    service_after_sales_error: '售后服务暂不可用/查询异常',
    service_after_sales_login_required: '需登录',
    service_after_sales_unbound: '未绑定车辆',
    service_after_sales_location_unauthorized: '未授权位置',
    service_after_sales_location_unavailable: '位置不可用',
    service_after_sales_location_last_known: '车辆最后位置（非实时）',
    placeholder: '售后服务组件',
    placeholderHint: '预览占位：不请求定位与门店数据，不执行跳转',
    radiusLabel: '搜索半径',
    visibleLabel: '是否展示',
    targetLabel: '跳转配置',
    imageLabel: '图片',
    imagePlaceholder: '未配置图片或图片地址不合法',
    targetNone: '不跳转（未配置）',
    targetUnconfigured: '未配置',
    unitMeter: '米',
    unitKilometer: 'km',
    typeLabels: {
      NATIVE: '原生页面',
      H5: 'H5 页面',
      NONE: '无跳转'
    },
    targetLabels: {
      imageTarget: '点击图片区域',
      storeTarget: '点击门店信息区域',
      bookingTarget: '点击预约按钮',
      moreTarget: '点击「更多附近售后门店」'
    }
  },
  en: {
    service_after_sales_title: 'After-Sales Service',
    service_after_sales_booking: 'Book',
    service_after_sales_paused: 'Temporarily not accepting bookings',
    service_after_sales_more: 'More after-sales stores',
    service_after_sales_empty: 'No after-sales stores found',
    service_after_sales_error: 'After-sales service is unavailable, please try again later',
    service_after_sales_login_required: 'Login required',
    service_after_sales_unbound: 'No vehicle bound',
    service_after_sales_location_unauthorized: 'Location permission not granted',
    service_after_sales_location_unavailable: 'Location unavailable',
    service_after_sales_location_last_known: 'Last known vehicle location',
    placeholder: 'After-Sales Service Component',
    placeholderHint: 'Preview placeholder: no location or store requests and no navigation',
    radiusLabel: 'Search radius',
    visibleLabel: 'Visible',
    targetLabel: 'Navigation targets',
    imageLabel: 'Image',
    imagePlaceholder: 'No image configured or image URL is invalid',
    targetNone: 'No navigation (not configured)',
    targetUnconfigured: 'Not configured',
    unitMeter: 'm',
    unitKilometer: 'km',
    typeLabels: {
      NATIVE: 'Native page',
      H5: 'H5 page',
      NONE: 'No navigation'
    },
    targetLabels: {
      imageTarget: 'Image area click',
      storeTarget: 'Store info area click',
      bookingTarget: 'Booking button click',
      moreTarget: 'More stores click'
    }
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

function normalizeHostList(value) {
  return normalizeStringList(value).map(item => item.toLowerCase())
}

function resolveAfterSalesAssetHosts(metadata) {
  if (!metadata) return []
  const source = isPlainObject(metadata) ? metadata : {}
  const raw = isPlainObject(source.raw) ? source.raw : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const rawConstraints = isPlainObject(raw.constraints) ? raw.constraints : {}
  const candidates = [
    source.imageAllowedHosts,
    source.allowedAssetHosts,
    raw.imageAllowedHosts,
    raw.allowedAssetHosts,
    constraints.imageAllowedHosts,
    constraints.allowedAssetHosts,
    rawConstraints.imageAllowedHosts,
    rawConstraints.allowedAssetHosts
  ]
  for (let index = 0; index < candidates.length; index += 1) {
    const normalized = normalizeHostList(candidates[index])
    if (normalized.length > 0) {
      return normalized
    }
  }
  return []
}

/**
 * 归一中文/英文文案语言标识
 *
 * @param {string} locale 语言标识
 * @returns {string} zh / en
 */
export function normalizeAfterSalesLocale(locale) {
  const text = String(locale === null || locale === undefined ? '' : locale).trim().toLowerCase()
  return text.indexOf('en') === 0 ? 'en' : 'zh'
}

/**
 * 固定文案 key 解析（中英 key 集合一致；缺失映射回退默认文案，绝不暴露原始 key）
 *
 * @param {string} key 文案 key
 * @param {string} locale 语言标识
 * @returns {string} 文案
 */
export function resolveAfterSalesCopyText(key, locale) {
  if (key === null || key === undefined) return ''
  const text = String(key).trim()
  if (!text) return ''
  const dict = AFTER_SALES_COPY_TEXTS[normalizeAfterSalesLocale(locale)]
  if (Object.prototype.hasOwnProperty.call(dict, text) && typeof dict[text] === 'string') {
    return dict[text]
  }
  return dict.placeholder
}

/**
 * 标题文案解析：titleKey 为空串不显示；缺字段（undefined/null）按默认标题显示；
 * 非空 key 映射缺失回退默认标题文案，绝不展示原始 key。
 *
 * @param {*} titleKey 标题文案 key
 * @param {string} locale 语言标识
 * @returns {string} 标题文案
 */
export function resolveAfterSalesTitle(titleKey, locale) {
  const dict = AFTER_SALES_COPY_TEXTS[normalizeAfterSalesLocale(locale)]
  const defaultTitle = dict[AFTER_SALES_TITLE_KEY]
  if (titleKey === null || titleKey === undefined) return defaultTitle
  const text = String(titleKey).trim()
  if (!text) return ''
  if (Object.prototype.hasOwnProperty.call(dict, text) && typeof dict[text] === 'string') {
    return dict[text]
  }
  return defaultTitle
}

/**
 * 标题下拉选项文案：合法 key 展示当前 locale 文案，未知 key 安全回退显示 key（不伪造文案）
 *
 * @param {string} key 标题 key
 * @param {string} locale 语言标识
 * @returns {string} 下拉文案
 */
export function afterSalesTitleOptionLabel(key, locale) {
  if (key === null || key === undefined) return ''
  const text = String(key).trim()
  if (!text) return ''
  const dict = AFTER_SALES_COPY_TEXTS[normalizeAfterSalesLocale(locale)]
  if (Object.prototype.hasOwnProperty.call(dict, text) && typeof dict[text] === 'string') {
    return dict[text]
  }
  return text
}

/**
 * 解析售后标题 key 白名单（仅由 metadata.afterSalesTitleKeys / constraints 驱动；缺失安全回退空数组，不硬编码）
 *
 * @param {object} metadata 归一后的 metadata（或原始 metadata）
 * @returns {Array<string>} 标题 key 白名单
 */
export function resolveAfterSalesTitleKeys(metadata) {
  const source = isPlainObject(metadata) ? metadata : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const raw = isPlainObject(source.raw) ? source.raw : {}
  const rawConstraints = isPlainObject(raw.constraints) ? raw.constraints : {}
  const provided = firstDefined([
    source.afterSalesTitleKeys,
    constraints.afterSalesTitleKeys,
    raw.afterSalesTitleKeys,
    rawConstraints.afterSalesTitleKeys
  ])
  return normalizeStringList(provided)
}

/**
 * 标题 key 下拉选项（完全由 metadata.afterSalesTitleKeys 驱动，缺失为空数组）
 *
 * @param {object} metadata 归一后的 metadata
 * @param {string} locale 语言标识
 * @returns {Array<{value:string,label:string}>} 选项
 */
export function resolveAfterSalesTitleOptions(metadata, locale) {
  return resolveAfterSalesTitleKeys(metadata).map(key => ({
    value: key,
    label: afterSalesTitleOptionLabel(key, locale)
  }))
}

/**
 * 缺少 titleKey 字段的旧草稿/旧发布版本兼容默认 key：metadata 首项，缺失时回退后端默认 key
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {string} 默认标题 key
 */
export function resolveDefaultAfterSalesTitleKey(metadata) {
  const keys = resolveAfterSalesTitleKeys(metadata)
  return keys.length ? keys[0] : AFTER_SALES_TITLE_KEY
}

/**
 * 新建售后组件默认标题 key：metadata.afterSalesTitleKeys[0]，缺失为空串（不硬编码）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {string} 默认标题 key
 */
export function resolveNewAfterSalesTitleKey(metadata) {
  const keys = resolveAfterSalesTitleKeys(metadata)
  return keys.length ? keys[0] : ''
}

/**
 * 校验标题文案 key：允许空串或 metadata.afterSalesTitleKeys 中值；其他非空/非字符串阻止保存
 *
 * @param {*} value 标题 key
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean,normalized:*,message:string}} 校验结果
 */
export function validateAfterSalesTitleKey(value, metadata) {
  if (value === undefined || value === null) {
    return { valid: true, normalized: resolveDefaultAfterSalesTitleKey(metadata), message: '' }
  }
  if (typeof value !== 'string') {
    return {
      valid: false,
      normalized: value,
      message: '标题文案 key titleKey 必须为字符串，当前为 ' + String(value)
    }
  }
  const text = value.trim()
  if (!text) {
    return { valid: true, normalized: '', message: '' }
  }
  const allowed = resolveAfterSalesTitleKeys(metadata)
  if (!allowed.includes(text)) {
    return {
      valid: false,
      normalized: value,
      message: '标题文案 key titleKey ' + text + ' 不在售后服务组件标题白名单中' +
        (allowed.length ? '（仅允许 ' + allowed.join('/') + '）' : '（metadata 未配置 afterSalesTitleKeys）')
    }
  }
  return { valid: true, normalized: text, message: '' }
}

/**
 * 标题 key 提交序列化：空串保持 ''，缺省写入默认 key，非法值原样透传不静默纠正
 *
 * @param {*} value 标题 key
 * @param {object} metadata 归一后的 metadata
 * @returns {*} 序列化值
 */
export function serializeAfterSalesTitleKey(value, metadata) {
  const checked = validateAfterSalesTitleKey(value, metadata)
  if (checked.valid) return checked.normalized
  return value
}

/**
 * 解析半径约束（metadata 缺失时安全回退 100/50000/5000）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {{min:number,max:number,default:number}} 半径约束
 */
export function resolveAfterSalesRadiusConstraints(metadata) {
  const source = isPlainObject(metadata) ? metadata : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const raw = isPlainObject(source.raw) ? source.raw : {}
  const rawConstraints = isPlainObject(raw.constraints) ? raw.constraints : {}
  const normalized = isPlainObject(source.afterSalesRadiusMeters) ? source.afterSalesRadiusMeters : null
  const rawRadius = isPlainObject(source.raw) && isPlainObject(source.raw.afterSalesRadiusMeters)
    ? source.raw.afterSalesRadiusMeters
    : null
  const constraintRadius = isPlainObject(constraints.afterSalesRadiusMeters)
    ? constraints.afterSalesRadiusMeters
    : null
  const rawConstraintRadius = isPlainObject(rawConstraints.afterSalesRadiusMeters)
    ? rawConstraints.afterSalesRadiusMeters
    : null
  const radiusObject = normalized || constraintRadius || rawRadius || rawConstraintRadius || {}
  let min = firstNumber([
    radiusObject.min,
    source.afterSalesRadiusMetersMin,
    constraints.afterSalesRadiusMetersMin,
    raw.afterSalesRadiusMetersMin,
    rawConstraints.afterSalesRadiusMetersMin
  ], AFTER_SALES_RADIUS_FALLBACK.min)
  let max = firstNumber([
    radiusObject.max,
    source.afterSalesRadiusMetersMax,
    constraints.afterSalesRadiusMetersMax,
    raw.afterSalesRadiusMetersMax,
    rawConstraints.afterSalesRadiusMetersMax
  ], AFTER_SALES_RADIUS_FALLBACK.max)
  if (!(min > 0)) min = AFTER_SALES_RADIUS_FALLBACK.min
  if (!(max >= min)) max = Math.max(min, AFTER_SALES_RADIUS_FALLBACK.max)
  const defaultRaw = firstNumber([
    radiusObject.default,
    source.afterSalesRadiusMetersDefault,
    constraints.afterSalesRadiusMetersDefault,
    raw.afterSalesRadiusMetersDefault,
    rawConstraints.afterSalesRadiusMetersDefault
  ], AFTER_SALES_RADIUS_FALLBACK.default)
  const defaultValue = Math.min(Math.max(defaultRaw, min), max)
  return { min: min, max: max, default: defaultValue }
}

/**
 * 解析售后目标类型枚举：优先 afterSalesTargetTypes，缺失安全回退 NATIVE/H5/NONE
 *
 * @param {object} metadata 归一后的 metadata（或原始 metadata）
 * @returns {Array<string>} 目标类型枚举
 */
export function resolveAfterSalesTargetTypes(metadata) {
  const source = isPlainObject(metadata) ? metadata : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const raw = isPlainObject(source.raw) ? source.raw : {}
  const rawConstraints = isPlainObject(raw.constraints) ? raw.constraints : {}
  const list = normalizeStringList(firstDefined([
    source.afterSalesTargetTypes,
    constraints.afterSalesTargetTypes,
    raw.afterSalesTargetTypes,
    rawConstraints.afterSalesTargetTypes
  ])).filter(item => AFTER_SALES_TARGET_TYPES.includes(item))
  return list.length ? list : AFTER_SALES_TARGET_TYPES.slice()
}

/**
 * 解析售后固定文案 key 集合（缺失安全回退 10 个固定 key）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {Array<string>} 固定文案 key
 */
export function resolveAfterSalesFixedTextKeys(metadata) {
  const source = isPlainObject(metadata) ? metadata : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const raw = isPlainObject(source.raw) ? source.raw : {}
  const rawConstraints = isPlainObject(raw.constraints) ? raw.constraints : {}
  const provided = firstDefined([
    source.afterSalesFixedTextKeys,
    constraints.afterSalesFixedTextKeys,
    raw.afterSalesFixedTextKeys,
    rawConstraints.afterSalesFixedTextKeys
  ])
  const list = normalizeStringList(provided)
    .filter(item => AFTER_SALES_FIXED_TEXT_KEYS.includes(item))
  return list.length ? list : AFTER_SALES_FIXED_TEXT_KEYS.slice()
}

/**
 * 校验图片地址：必填、HTTPS 绝对 URL、素材白名单 allowedAssetHosts
 *
 * @param {*} value 原始图片地址
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean,normalized:string,message:string,parsed?:object}} 校验结果
 */
export function validateAfterSalesImageUrl(value, metadata) {
  if (value === undefined || value === null ||
    (typeof value === 'string' && value.trim() === '')) {
    return { valid: false, normalized: '', message: '图片 imageUrl 不能为空' }
  }
  if (typeof value !== 'string') {
    return {
      valid: false,
      normalized: value,
      message: '图片 imageUrl 必须为 HTTPS 绝对地址'
    }
  }
  const text = value.trim()
  const parsed = parseHttpsUrl(text)
  if (!parsed.valid) {
    return { valid: false, normalized: text, message: '图片 imageUrl ' + parsed.message }
  }
  const hosts = resolveAfterSalesAssetHosts(metadata)
  if (hosts.length > 0 && !isHostAllowed(parsed, hosts)) {
    return {
      valid: false,
      normalized: text,
      message: '图片域名 ' + parsed.host + ' 不在素材白名单中'
    }
  }
  return { valid: true, normalized: text, message: '', parsed: parsed }
}

/**
 * 校验是否展示 visible（严格布尔；缺省默认 true）
 *
 * @param {*} value 原始值
 * @returns {{valid:boolean,normalized:*,message:string}} 校验结果
 */
export function validateAfterSalesVisible(value) {
  if (value === undefined) {
    return { valid: true, normalized: AFTER_SALES_VISIBLE_DEFAULT, message: '' }
  }
  if (typeof value !== 'boolean') {
    return {
      valid: false,
      normalized: value,
      message: '是否展示 visible 必须为布尔值，当前为 ' + String(value)
    }
  }
  return { valid: true, normalized: value, message: '' }
}

/**
 * 校验搜索半径：缺省补齐默认值；空串/null/非整数/越界不静默纠正
 *
 * @param {*} value 原始值
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean,normalized:*,message:string}} 校验结果
 */
export function validateAfterSalesRadiusMeters(value, metadata) {
  const constraints = resolveAfterSalesRadiusConstraints(metadata)
  if (value === undefined) {
    return { valid: true, normalized: constraints.default, message: '' }
  }
  if (value === null || (typeof value === 'string' && value.trim() === '')) {
    return {
      valid: false,
      normalized: value,
      message: '搜索半径 radiusMeters 不能为空，必须为 ' + constraints.min + '~' + constraints.max + ' 米的整数'
    }
  }
  if (typeof value === 'boolean' || typeof value === 'object') {
    return {
      valid: false,
      normalized: value,
      message: '搜索半径 radiusMeters 必须为 ' + constraints.min + '~' + constraints.max + ' 米的整数，当前为 ' + value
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
 * 归一缺失半径（仅缺省补齐默认值，非法值原样保留以便校验提示）
 *
 * @param {*} value 原始值
 * @param {object} metadata 归一后的 metadata
 * @returns {*} 归一值
 */
export function normalizeAfterSalesRadiusMeters(value, metadata) {
  if (value === undefined) {
    return resolveAfterSalesRadiusConstraints(metadata).default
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
export function serializeAfterSalesRadiusMeters(value, metadata) {
  const checked = validateAfterSalesRadiusMeters(value, metadata)
  if (checked.valid) return checked.normalized
  return value
}

/**
 * 归一单个售后跳转位目标：缺省/null/未传归一为 {type:'NONE'}，非法值原样保留供校验提示
 *
 * @param {*} target 原始目标
 * @returns {object} 归一目标
 */
export function normalizeAfterSalesTarget(target) {
  if (target === undefined || target === null) {
    return { type: 'NONE' }
  }
  if (typeof target !== 'object' || Array.isArray(target)) {
    return target
  }
  return normalizeTarget(target)
}

/**
 * 售后跳转位提交载荷：NONE 仅 type，H5 url，NATIVE routeCode+params，非法值透传
 *
 * @param {*} target 目标
 * @returns {*} 载荷目标
 */
export function afterSalesTargetToPayload(target) {
  const normalized = normalizeAfterSalesTarget(target)
  if (normalized === null || typeof normalized !== 'object' || Array.isArray(normalized)) {
    return normalized
  }
  return targetToPayload(normalized)
}

function collectTargetExtraFieldErrors(target) {
  if (!isPlainObject(target)) return []
  const rawType = target.type === undefined || target.type === null ? '' : String(target.type)
  const type = rawType || 'NONE'
  const allowed = TARGET_ALLOWED_KEYS[type]
  if (!allowed) return []
  const errors = []
  Object.keys(target).forEach(key => {
    if (!allowed.includes(key)) {
      errors.push('跳转目标包含未知字段 ' + key)
    }
  })
  return errors
}

/**
 * 校验单个售后跳转位目标（与后端 105024 及既有 ServiceTarget 同源）
 *
 * @param {string} field imageTarget/storeTarget/bookingTarget/moreTarget
 * @param {*} target 原始目标
 * @param {object} metadata 归一后的 metadata
 * @returns {{valid:boolean,normalized:*,message:string}} 校验结果
 */
export function validateAfterSalesTarget(field, target, metadata) {
  const key = field || 'target'
  const label = AFTER_SALES_TARGET_LABELS[key] || key
  const normalized = normalizeAfterSalesTarget(target)
  const targetTypes = resolveAfterSalesTargetTypes(metadata)
  if (target !== undefined && target !== null &&
    (typeof target !== 'object' || Array.isArray(target))) {
    return {
      valid: false,
      normalized: normalized,
      message: label + ' ' + key + '：跳转目标必须为对象'
    }
  }
  const errors = validateTarget(target, metadata, { targetTypes: targetTypes })
  collectTargetExtraFieldErrors(target).forEach(message => errors.push(message))
  if (!errors.length) {
    return { valid: true, normalized: normalized, message: '' }
  }
  return {
    valid: false,
    normalized: normalized,
    message: label + ' ' + key + '：' + errors.join('；')
  }
}

function readComponentField(component, key) {
  if (!component || typeof component !== 'object') return undefined
  if (Object.prototype.hasOwnProperty.call(component, key) && component[key] !== undefined) {
    return component[key]
  }
  const config = component.config
  if (isPlainObject(config) &&
    Object.prototype.hasOwnProperty.call(config, key) && config[key] !== undefined) {
    return config[key]
  }
  return undefined
}

function inspectTargetExtraFields(target, fieldKey, collector) {
  if (!isPlainObject(target)) return
  const rawType = target.type === undefined || target.type === null ? '' : String(target.type)
  const allowed = TARGET_ALLOWED_KEYS[rawType || 'NONE']
  if (!allowed) return
  Object.keys(target).forEach(key => {
    if (!allowed.includes(key)) {
      collector.push(fieldKey + '.' + key)
    }
  })
}

/**
 * 收集售后服务组件未知字段（顶层字段、嵌套 config 字段、跳转目标多余字段）
 *
 * @param {object} component 组件（原始草稿或归一后组件）
 * @returns {Array<string>} 未知字段路径列表
 */
export function collectAfterSalesUnknownFields(component) {
  const source = component && typeof component === 'object' ? component : {}
  const result = []
  const seen = {}
  const push = path => {
    if (!path || seen[path]) return
    seen[path] = true
    result.push(path)
  }
  if (Array.isArray(source._unknownFields)) {
    source._unknownFields.forEach(item => push(String(item)))
  }
  Object.keys(source).forEach(key => {
    if (key.indexOf('_') === 0) return
    if (!AFTER_SALES_COMPONENT_ALLOWED_KEYS.includes(key)) {
      push(key)
    }
  })
  const config = isPlainObject(source.config) ? source.config : null
  if (config) {
    Object.keys(config).forEach(key => {
      if (key === 'items') {
        push(key)
        return
      }
      if (!AFTER_SALES_NESTED_CONFIG_KEYS.includes(key)) {
        push(key)
      }
    })
  }
  AFTER_SALES_TARGET_FIELD_KEYS.forEach(fieldKey => {
    inspectTargetExtraFields(source[fieldKey], fieldKey, result)
    if (config) {
      inspectTargetExtraFields(config[fieldKey], fieldKey, result)
    }
  })
  // 目标多余字段去重后加入
  const deduped = []
  const visited = {}
  result.forEach(item => {
    if (visited[item]) return
    visited[item] = true
    deduped.push(item)
  })
  return deduped
}

/**
 * 售后服务组件配置校验（字段级，返回 {field,message} 列表）
 *
 * @param {object} component 组件（草稿回显或原始）
 * @param {object} metadata 归一后的 metadata
 * @returns {Array<object>} 校验错误列表
 */
export function collectAfterSalesConfigErrors(component, metadata) {
  const source = component || {}
  const errors = []
  const titleResult = validateAfterSalesTitleKey(readComponentField(source, 'titleKey'), metadata)
  if (!titleResult.valid) {
    errors.push({ field: 'titleKey', message: titleResult.message })
  }
  const imageResult = validateAfterSalesImageUrl(readComponentField(source, 'imageUrl'), metadata)
  if (!imageResult.valid) {
    errors.push({ field: 'imageUrl', message: imageResult.message })
  }
  const visibleValue = readComponentField(source, 'visible')
  if (visibleValue !== undefined) {
    const visibleResult = validateAfterSalesVisible(visibleValue)
    if (!visibleResult.valid) {
      errors.push({ field: 'visible', message: visibleResult.message })
    }
  }
  const radiusResult = validateAfterSalesRadiusMeters(readComponentField(source, 'radiusMeters'), metadata)
  if (!radiusResult.valid) {
    errors.push({ field: 'radiusMeters', message: radiusResult.message })
  }
  AFTER_SALES_TARGET_FIELDS.forEach(field => {
    const targetResult = validateAfterSalesTarget(field.key, readComponentField(source, field.key), metadata)
    if (!targetResult.valid) {
      errors.push({ field: field.key, message: targetResult.message })
    }
  })
  if (Array.isArray(source.items) && source.items.length > 0) {
    errors.push({
      field: 'items',
      message: '售后服务组件为动态零条目组件，不允许配置条目（items 必须为空）'
    })
  }
  const unknownFields = collectAfterSalesUnknownFields(source)
  unknownFields.forEach(field => {
    const targetField = AFTER_SALES_TARGET_FIELD_KEYS.find(key => field.indexOf(key + '.') === 0)
    errors.push({
      field: targetField || field,
      path: field,
      message: '售后服务组件包含未知字段 ' + field
    })
  })
  return errors
}

/**
 * 搜索半径展示文案（如 5000 米（5 km） / 5000 m (5 km)）
 *
 * @param {*} radiusMeters 半径（米）
 * @param {string} locale 语言标识
 * @returns {string} 展示文案
 */
export function formatAfterSalesRadius(radiusMeters, locale) {
  const checked = validateAfterSalesRadiusMeters(radiusMeters, null)
  const value = checked.valid ? checked.normalized : radiusMeters
  const number = Number(value)
  if (!Number.isFinite(number)) return String(value === undefined || value === null ? '' : value)
  const dict = AFTER_SALES_COPY_TEXTS[normalizeAfterSalesLocale(locale)]
  if (number >= 1000 && number % 1000 === 0) {
    return number + ' ' + dict.unitMeter + '（' + (number / 1000) + ' ' + dict.unitKilometer + '）'
  }
  return number + ' ' + dict.unitMeter
}

function resolveAfterSalesTargetSummary(fieldKey, target, locale) {
  const dict = AFTER_SALES_COPY_TEXTS[normalizeAfterSalesLocale(locale)]
  const label = dict.targetLabels[fieldKey] || AFTER_SALES_TARGET_LABELS[fieldKey] || fieldKey
  const normalized = normalizeAfterSalesTarget(target)
  let type = 'NONE'
  let routeCode = ''
  let url = ''
  let params = {}
  if (normalized && typeof normalized === 'object' && !Array.isArray(normalized)) {
    type = normalized.type === undefined || normalized.type === null || String(normalized.type).trim() === ''
      ? 'NONE'
      : String(normalized.type)
    if (type === 'H5') {
      url = normalized.url === undefined || normalized.url === null ? '' : String(normalized.url)
    } else if (type === 'NATIVE') {
      routeCode = normalized.routeCode === undefined || normalized.routeCode === null
        ? ''
        : String(normalized.routeCode)
      params = isPlainObject(normalized.params) ? normalized.params : {}
    }
  }
  const typeLabel = dict.typeLabels[type] || type
  let text
  if (type === 'NONE') {
    text = type + '：' + dict.targetNone
  } else if (type === 'H5') {
    text = 'H5：' + (url || dict.targetUnconfigured)
  } else if (type === 'NATIVE') {
    const paramKeys = Object.keys(params)
    const paramsText = paramKeys.length
      ? '（' + paramKeys.map(key => key + '=' + (params[key] === null ? '' : String(params[key]))).join('&') + '）'
      : ''
    text = 'NATIVE：' + (routeCode || dict.targetUnconfigured) + paramsText
  } else {
    text = type + '：' + dict.targetUnconfigured
  }
  return {
    key: fieldKey,
    label: label,
    type: type,
    typeLabel: typeLabel,
    routeCode: routeCode,
    url: url,
    params: params,
    configured: type !== 'NONE',
    text: text
  }
}

/**
 * 预览占位配置摘要（纯本地，不请求定位/门店数据，不执行跳转）
 * 标题：非空合法 key 展示解析文案；显式 "" 不显示标题行；缺字段旧草稿默认显示 service_after_sales_title 文案。
 *
 * @param {object} component 售后组件
 * @param {string} locale 语言标识
 * @param {object} metadata 归一后的 metadata（可选）
 * @returns {object} 摘要
 */
export function resolveAfterSalesConfigSummary(component, locale, metadata) {
  const source = component || {}
  const dict = AFTER_SALES_COPY_TEXTS[normalizeAfterSalesLocale(locale)]
  const rawTitleKey = readComponentField(source, 'titleKey')
  let showTitle = true
  let titleText = ''
  let resolvedTitleKey = AFTER_SALES_TITLE_KEY
  if (rawTitleKey === undefined || rawTitleKey === null) {
    titleText = resolveAfterSalesTitle(undefined, locale)
  } else if (typeof rawTitleKey === 'string' && rawTitleKey.trim() === '') {
    showTitle = false
    titleText = ''
    resolvedTitleKey = ''
  } else {
    const trimmedTitleKey = String(rawTitleKey).trim()
    if (Object.prototype.hasOwnProperty.call(dict, trimmedTitleKey) &&
      typeof dict[trimmedTitleKey] === 'string') {
      resolvedTitleKey = trimmedTitleKey
    }
    titleText = resolveAfterSalesTitle(rawTitleKey, locale)
  }
  const visibleValue = readComponentField(source, 'visible')
  const visible = visibleValue !== false && visibleValue !== 'false'
  const radiusConstraints = resolveAfterSalesRadiusConstraints(metadata)
  const radiusRaw = readComponentField(source, 'radiusMeters')
  const radiusValue = radiusRaw === undefined || radiusRaw === null
    ? radiusConstraints.default
    : radiusRaw
  const radiusText = formatAfterSalesRadius(radiusValue, locale)
  const imageRaw = readComponentField(source, 'imageUrl')
  const imageCheck = validateAfterSalesImageUrl(imageRaw, metadata)
  const targetSummaries = AFTER_SALES_TARGET_FIELDS.map(field => {
    const value = readComponentField(source, field.key)
    return resolveAfterSalesTargetSummary(field.key, value, locale)
  })
  const targetSummaryText = targetSummaries.map(item => item.label + ' ' + item.text).join(' · ')
  return {
    showTitle: showTitle,
    titleKey: showTitle ? resolvedTitleKey : '',
    titleText: titleText,
    visible: visible,
    imageUrl: imageCheck.valid ? imageCheck.normalized : '',
    imageValid: imageCheck.valid,
    imageError: imageCheck.valid ? '' : imageCheck.message,
    imagePlaceholderText: dict.imagePlaceholder,
    radiusMeters: radiusValue,
    radiusText: radiusText,
    radiusLabel: dict.radiusLabel,
    targetSummaries: targetSummaries,
    targetSummaryText: targetSummaryText,
    placeholderText: dict.placeholder,
    placeholderHint: dict.placeholderHint,
    summaryText: dict.radiusLabel + ' ' + radiusText + ' · ' + targetSummaryText
  }
}

/**
 * metadata 售后约束归一（后端下发优先，缺失安全回退）
 *
 * @param {object} raw 原始 metadata
 * @returns {object} 售后约束字段
 */
export function normalizeAfterSalesMetadata(raw) {
  const source = isPlainObject(raw) ? raw : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const radiusRaw = firstDefined([
    constraints.afterSalesRadiusMeters,
    source.afterSalesRadiusMeters
  ])
  const radiusObject = isPlainObject(radiusRaw) ? radiusRaw : {}
  let min = firstNumber([
    radiusObject.min,
    constraints.afterSalesRadiusMetersMin,
    source.afterSalesRadiusMetersMin
  ], AFTER_SALES_RADIUS_FALLBACK.min)
  let max = firstNumber([
    radiusObject.max,
    constraints.afterSalesRadiusMetersMax,
    source.afterSalesRadiusMetersMax
  ], AFTER_SALES_RADIUS_FALLBACK.max)
  if (!(min > 0)) min = AFTER_SALES_RADIUS_FALLBACK.min
  if (!(max >= min)) max = Math.max(min, AFTER_SALES_RADIUS_FALLBACK.max)
  const defaultRaw = firstNumber([
    radiusObject.default,
    constraints.afterSalesRadiusMetersDefault,
    source.afterSalesRadiusMetersDefault
  ], AFTER_SALES_RADIUS_FALLBACK.default)
  const defaultValue = Math.min(Math.max(defaultRaw, min), max)
  const targetTypesSource = firstDefined([
    constraints.afterSalesTargetTypes,
    source.afterSalesTargetTypes,
    constraints.afterSalesTargetTypeOptions,
    source.afterSalesTargetTypeOptions
  ])
  const targetTypes = normalizeStringList(targetTypesSource)
    .filter(item => AFTER_SALES_TARGET_TYPES.includes(item))
  const fixedKeysSource = firstDefined([
    source.afterSalesFixedTextKeys,
    constraints.afterSalesFixedTextKeys
  ])
  const fixedTextKeys = normalizeStringList(fixedKeysSource)
    .filter(item => AFTER_SALES_FIXED_TEXT_KEYS.includes(item))
  const rawSource = isPlainObject(source.raw) ? source.raw : {}
  const rawConstraints = isPlainObject(rawSource.constraints) ? rawSource.constraints : {}
  const titleKeysSource = firstDefined([
    constraints.afterSalesTitleKeys,
    rawConstraints.afterSalesTitleKeys,
    source.afterSalesTitleKeys,
    rawSource.afterSalesTitleKeys,
    constraints.afterSalesTitleKeyOptions,
    source.afterSalesTitleKeyOptions
  ])
  const titleKeys = normalizeStringList(titleKeysSource)
  return {
    afterSalesRadiusMeters: {
      min: min,
      max: max,
      default: defaultValue
    },
    afterSalesTargetTypes: targetTypes.length ? targetTypes : AFTER_SALES_TARGET_TYPES.slice(),
    afterSalesFixedTextKeys: fixedTextKeys.length
      ? fixedTextKeys
      : AFTER_SALES_FIXED_TEXT_KEYS.slice(),
    afterSalesTitleKeys: titleKeys
  }
}
