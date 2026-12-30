/**
 * 服务页 metadata 归一（MKT-CMS-DSN-CR-013 §3、§6）。
 *
 * 页面初始化调用 `GET /service-metadata`，下发组件类型、目标类型、图标资源 key 白名单、
 * 条件维度、约束与契约版本。缺省时按契约默认值安全回退；后端下发值始终优先。
 */

import {
  CANONICAL_CONDITION_OPERATORS,
  canonicalDimensionKey,
  normalizeOperatorList
} from './serviceConditions.js'
import { normalizeEnergyMetadata } from './serviceEnergy.js'
import { normalizeAfterSalesMetadata } from './serviceAfterSales.js'

export const SERVICE_PAGE_CODE = 'SERVICE'

// metadata 缺省时保持既有三类组件安全回退（新增 SERVICE_ENERGY / SERVICE_AFTER_SALES 需由后端 metadata 下发）
export const DEFAULT_COMPONENT_TYPES = ['SERVICE_GRID', 'SERVICE_BANNER', 'SERVICE_NOTICE']

export const KNOWN_COMPONENT_TYPES = [
  'SERVICE_GRID',
  'SERVICE_BANNER',
  'SERVICE_NOTICE',
  'SERVICE_ENERGY',
  'SERVICE_AFTER_SALES'
]

export const COMPONENT_TYPE_LABELS = {
  SERVICE_GRID: '宫格入口',
  SERVICE_BANNER: '轮播横幅',
  SERVICE_NOTICE: '公告说明',
  SERVICE_ENERGY: '能源服务组件',
  SERVICE_AFTER_SALES: '售后服务组件'
}

export const TARGET_TYPE_CODES = ['NATIVE', 'H5', 'NONE']

export const TARGET_TYPE_LABELS = {
  NATIVE: '原生页面',
  H5: 'H5 页面',
  NONE: '无跳转'
}

export const ICON_KIND_CODES = ['RESOURCE_KEY', 'IMAGE_URL']

export const ICON_KIND_LABELS = {
  RESOURCE_KEY: '资源 Key',
  IMAGE_URL: '图片 URL'
}

export const STRONG_FALLBACK_ENTRY_KEY = 'roadside_assistance'

export const SERVICE_RELEASE_STATUS_LABELS = {
  DRAFT: '草稿',
  PUBLISHED: '已生效',
  SCHEDULED: '待生效',
  EXPIRED: '已到期',
  OFFLINE: '已下线',
  CANCELED: '已取消'
}

/**
 * 默认条件维度（metadata 缺省时安全回退）
 *
 * @param {object} raw 原始 metadata
 * @returns {Array<object>} 维度定义
 */
export function defaultConditionDimensions(raw) {
  const source = raw || {}
  const channels = normalizeOptions(
    source.channels || source.channelOptions || (source.constraints && source.constraints.channels)
  )
  const vehicleModels = normalizeOptions(
    source.vehicleModels || source.carModels || (source.constraints && source.constraints.vehicleModels)
  )
  const regionCodes = normalizeOptions(
    source.regionCodes || source.provinceCodes || source.regions ||
    (source.constraints && (source.constraints.regionCodes || source.constraints.provinces))
  ).map(option => ({ value: option.value, label: option.label }))
  const bucketCount = resolveBucketCount(source)
  const bucketOptions = []
  for (let index = 0; index < bucketCount; index += 1) {
    const text = String(index)
    bucketOptions.push({ value: text, label: text })
  }
  return [
    {
      key: 'APP_VERSION',
      label: 'App 版本',
      type: 'string',
      operators: CANONICAL_CONDITION_OPERATORS.slice(),
      options: [],
      placeholder: '字符串值，如 5.2.0'
    },
    {
      key: 'CHANNEL',
      label: '渠道',
      type: 'string',
      operators: CANONICAL_CONDITION_OPERATORS.slice(),
      options: channels
    },
    {
      key: 'LOGIN',
      label: '登录态',
      type: 'boolean',
      operators: CANONICAL_CONDITION_OPERATORS.slice(),
      options: [
        { value: 'true', label: '已登录' },
        { value: 'false', label: '匿名' }
      ]
    },
    {
      key: 'OWNER_BOUND',
      label: '车主/是否绑定车辆',
      type: 'boolean',
      operators: CANONICAL_CONDITION_OPERATORS.slice(),
      options: [
        { value: 'true', label: '车主/已绑定车辆' },
        { value: 'false', label: '非车主/未绑定车辆' }
      ]
    },
    {
      key: 'VEHICLE_MODEL',
      label: '车型',
      type: 'string',
      operators: CANONICAL_CONDITION_OPERATORS.slice(),
      options: vehicleModels
    },
    {
      key: 'REGION_CODE',
      label: '地域（省级）',
      type: 'string',
      operators: CANONICAL_CONDITION_OPERATORS.slice(),
      options: regionCodes,
      placeholder: '省级行政区划码，如 310000'
    },
    {
      key: 'AB_BUCKET',
      label: 'AB 分桶（0..' + (bucketCount - 1) + '）',
      type: 'integer',
      operators: CANONICAL_CONDITION_OPERATORS.slice(),
      options: bucketOptions,
      placeholder: '0~' + (bucketCount - 1)
    }
  ]
}

/**
 * 解析 AB 分桶数量（constraints.targetingBucketCount，默认 100）
 */
function resolveBucketCount(raw) {
  const source = raw || {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const value = firstDefined([
    constraints.targetingBucketCount,
    source.targetingBucketCount,
    constraints.bucketCount,
    source.bucketCount
  ])
  const count = Number(value)
  return Number.isInteger(count) && count > 0 ? count : 100
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function asArray(value) {
  if (Array.isArray(value)) return value
  if (value === null || value === undefined || value === '') return []
  return [value]
}

function firstArray(candidates) {
  for (let index = 0; index < candidates.length; index += 1) {
    if (Array.isArray(candidates[index])) {
      return candidates[index]
    }
  }
  return null
}

function firstDefined(candidates) {
  for (let index = 0; index < candidates.length; index += 1) {
    if (candidates[index] !== undefined && candidates[index] !== null && candidates[index] !== '') {
      return candidates[index]
    }
  }
  return undefined
}

function firstNumber(candidates, fallback) {
  const value = firstDefined(candidates)
  const number = Number(value)
  return value !== undefined && !isNaN(number) ? number : fallback
}

/**
 * 归一选项：支持字符串、对象 {value/code/key,label/name}
 */
export function normalizeOptions(list, valueKeys, labelKeys) {
  const valueKeyList = valueKeys || ['value', 'code', 'key', 'id', 'type']
  const labelKeyList = labelKeys || ['label', 'name', 'title', 'text']
  const source = Array.isArray(list) ? list : (isPlainObject(list) ? Object.keys(list).map(key => {
    const item = list[key]
    if (isPlainObject(item)) {
      return { ...item, value: item.value || item.code || item.key || key }
    }
    return { value: key, label: item }
  }) : [])
  const result = []
  const seen = {}
  asArray(source).forEach(item => {
    if (item === null || item === undefined) return
    let value
    let label
    if (typeof item === 'object') {
      value = undefined
      for (let index = 0; index < valueKeyList.length; index += 1) {
        const key = valueKeyList[index]
        if (item[key] !== undefined && item[key] !== null && item[key] !== '') {
          value = item[key]
          break
        }
      }
      label = undefined
      for (let index = 0; index < labelKeyList.length; index += 1) {
        const key = labelKeyList[index]
        if (item[key] !== undefined && item[key] !== null && item[key] !== '') {
          label = item[key]
          break
        }
      }
    } else {
      value = item
      label = item
    }
    if (value === undefined || value === null || value === '') return
    const text = String(value)
    if (seen[text]) return
    seen[text] = true
    result.push({
      value: text,
      label: label !== undefined && label !== null && label !== '' ? String(label) : text
    })
  })
  return result
}

function normalizeComponentTypes(raw) {
  const source = raw.componentTypes || raw.components || raw.componentTypeList
  if (!source) {
    return DEFAULT_COMPONENT_TYPES.map(code => ({
      value: code,
      label: COMPONENT_TYPE_LABELS[code] || code
    }))
  }
  if (isPlainObject(source) && !Array.isArray(source)) {
    return Object.keys(source).map(code => {
      const config = source[code]
      const label = isPlainObject(config) ? (config.label || config.name || COMPONENT_TYPE_LABELS[code]) : COMPONENT_TYPE_LABELS[code]
      return { value: code, label: label || code }
    })
  }
  return normalizeOptions(source).map(option => ({
    value: option.value,
    label: COMPONENT_TYPE_LABELS[option.value] || option.label || option.value
  }))
}

function normalizeTargetTypes(raw) {
  const source = raw.configurableTargetTypes || raw.editableTargetTypes || raw.targetTypes
  if (!source || !asArray(source).length) {
    return TARGET_TYPE_CODES.map(code => ({ value: code, label: TARGET_TYPE_LABELS[code] || code }))
  }
  return normalizeOptions(source).map(option => ({
    value: option.value,
    label: TARGET_TYPE_LABELS[option.value] || option.label || option.value
  }))
}

function typeSpecificConfig(raw, type) {
  const containers = [
    raw.componentConfigs,
    raw.componentConfig,
    raw.components,
    raw.componentsMetadata,
    raw.typeConfigs
  ]
  for (let index = 0; index < containers.length; index += 1) {
    const container = containers[index]
    if (isPlainObject(container) && isPlainObject(container[type])) {
      return container[type]
    }
    if (Array.isArray(container)) {
      const hit = container.find(item => item && (item.type === type || item.code === type || item.componentType === type))
      if (hit) return hit
    }
  }
  return {}
}

function normalizePropsWhitelist(raw, typeConfig) {
  const source = firstArray([
    raw.gridPropKeys,
    raw.allowedGridPropKeys,
    typeConfig.propsWhitelist,
    typeConfig.allowedProps,
    typeConfig.props,
    raw.propsWhitelist,
    raw.allowedProps,
    raw.gridProps,
    raw.gridPropsWhitelist,
    raw.constraints && raw.constraints.propsWhitelist,
    raw.constraints && raw.constraints.allowedProps
  ])
  if (!source) {
    return { configured: false, definitions: [] }
  }
  const definitions = []
  source.forEach(item => {
    if (item === null || item === undefined || item === '') return
    if (typeof item === 'string') {
      definitions.push({ key: item, label: item, type: 'string', options: [] })
      return
    }
    if (isPlainObject(item)) {
      const key = item.key || item.name || item.code || item.prop
      if (!key) return
      definitions.push({
        key: String(key),
        label: item.label || item.name || String(key),
        type: item.type || item.valueType || 'string',
        options: normalizeOptions(item.options || item.values || [])
      })
    }
  })
  return { configured: true, definitions: definitions }
}

function normalizeGridStyles(raw, gridConfig) {
  const gridStyles = raw.gridStyles
  const source = firstArray([
    gridStyles,
    raw.allowedGridStyles,
    isPlainObject(gridStyles) && Array.isArray(gridStyles.SERVICE_GRID) ? gridStyles.SERVICE_GRID : null,
    gridConfig.styles,
    gridConfig.allowedStyles,
    raw.gridStyleWhitelist,
    isPlainObject(raw.styles) ? raw.styles.SERVICE_GRID : null,
    raw.styles,
    raw.constraints && raw.constraints.gridStyles,
    raw.constraints && raw.constraints.styles
  ])
  const options = normalizeOptions(source && source.length ? source : ['GRID'])
  return options.length ? options : [{ value: 'GRID', label: '标准宫格' }]
}

function normalizeNativeRoutes(raw) {
  const routeSource = raw.nativeRoutes || raw.routes || raw.nativeRouteCodes || raw.routeCodes ||
    (raw.constraints && (raw.constraints.nativeRoutes || raw.constraints.nativeRouteCodes))
  const globalParamKeys = normalizeOptions(
    raw.nativeParamKeys || raw.nativeParams || raw.routeParamKeys ||
    (raw.constraints && (raw.constraints.nativeParamKeys || raw.constraints.paramKeys)) || []
  ).map(option => option.value)
  const paramMapSource = raw.nativeRouteParams || raw.routeParams || raw.nativeRouteParamsMap
  const paramMap = {}
  if (isPlainObject(paramMapSource)) {
    Object.keys(paramMapSource).forEach(code => {
      paramMap[code] = normalizeOptions(paramMapSource[code] || []).map(option => option.value)
    })
  }
  const routes = []
  const seen = {}
  const pushRoute = (code, paramKeys) => {
    if (!code || seen[code]) return
    seen[code] = true
    let keys = paramKeys
    if (!Array.isArray(keys)) {
      if (Array.isArray(paramMap[code])) {
        keys = paramMap[code]
      } else {
        keys = null
      }
    }
    routes.push({
      code: String(code),
      paramKeys: keys ? keys.map(key => String(key)) : null
    })
  }
  if (Array.isArray(routeSource)) {
    routeSource.forEach(item => {
      if (typeof item === 'string') {
        pushRoute(item, null)
      } else if (isPlainObject(item)) {
        const code = item.code || item.routeCode || item.value || item.key
        const params = item.paramKeys || item.params || item.allowedParams
        let keys = null
        if (Array.isArray(params)) {
          keys = params.map(param => (typeof param === 'string' ? param : (param.key || param.name || param.code)))
        } else if (isPlainObject(params)) {
          keys = Object.keys(params)
        }
        pushRoute(code, keys)
      }
    })
  } else if (isPlainObject(routeSource)) {
    Object.keys(routeSource).forEach(code => {
      const value = routeSource[code]
      let keys = null
      if (Array.isArray(value)) {
        keys = value.map(param => (typeof param === 'string' ? param : (param.key || param.name || param.code)))
      } else if (isPlainObject(value) && Array.isArray(value.paramKeys || value.params)) {
        keys = (value.paramKeys || value.params).map(param => (typeof param === 'string' ? param : (param.key || param.name || param.code)))
      }
      pushRoute(code, keys)
    })
  }
  return {
    configured: routes.length > 0,
    routes: routes,
    routeCodes: routes.map(route => route.code),
    globalParamKeys: globalParamKeys
  }
}

function normalizeConditionDimensions(raw) {
  const source = firstDefined([
    raw.conditionDimensions,
    raw.targetingDimensions,
    raw.dimensions,
    raw.targeting && raw.targeting.dimensions,
    raw.conditions && raw.conditions.dimensions,
    raw.constraints && raw.constraints.conditionDimensions
  ])
  const defaults = defaultConditionDimensions(raw)
  const rawGlobalOperators = raw.conditionOperators !== undefined
    ? raw.conditionOperators
    : (raw.constraints && raw.constraints.conditionOperators)
  const operatorsForDimension = key => {
    if (isPlainObject(rawGlobalOperators)) {
      const matched = Object.keys(rawGlobalOperators).find(item => canonicalDimensionKey(item) === key)
      return normalizeOperatorList(matched ? rawGlobalOperators[matched] : null)
    }
    return normalizeOperatorList(rawGlobalOperators)
  }
  const baseFor = key => {
    const scoped = operatorsForDimension(key)
    return scoped.length ? scoped : CANONICAL_CONDITION_OPERATORS.slice()
  }
  if (!source) {
    return defaults.map(dim => {
      const baseOperators = baseFor(dim.key)
      const narrowed = (dim.operators || []).filter(op => baseOperators.includes(op))
      return {
        ...dim,
        operators: narrowed.length ? narrowed : baseOperators.slice()
      }
    })
  }
  const entries = []
  if (Array.isArray(source)) {
    source.forEach(item => entries.push(item))
  } else if (isPlainObject(source)) {
    Object.keys(source).forEach(key => {
      const value = source[key]
      if (isPlainObject(value)) {
        entries.push({ key: key, ...value })
      } else {
        entries.push({ key: key, label: String(value || key) })
      }
    })
  }
  const normalized = []
  const seen = {}
  entries.forEach(entry => {
    if (entry === null || entry === undefined) return
    const rawKey = typeof entry === 'string'
      ? entry
      : (entry.key || entry.code || entry.dimension || entry.value)
    if (!rawKey) return
    const key = canonicalDimensionKey(rawKey)
    if (!key || seen[key]) return
    seen[key] = true
    const fallback = defaults.find(item => item.key === key) || {}
    const label = (isPlainObject(entry) && (entry.label || entry.name)) || fallback.label || key
    const explicitType = isPlainObject(entry) ? (entry.type || entry.valueType || entry.dataType) : null
    const type = explicitType || fallback.type || 'string'
    const optionSource = isPlainObject(entry)
      ? (entry.options || entry.values || entry.allowedValues || entry.enums || entry.whitelist)
      : null
    let options = normalizeOptions(optionSource)
    if (key === 'LOGIN' || key === 'OWNER_BOUND') {
      const canonicalOptions = options.filter(option => option.value === 'true' || option.value === 'false')
      const fallbackOptions = fallback.options || [
        { value: 'true', label: 'true' },
        { value: 'false', label: 'false' }
      ]
      fallbackOptions.forEach(option => {
        if (!canonicalOptions.some(item => item.value === option.value)) {
          canonicalOptions.push({ ...option })
        }
      })
      options = canonicalOptions.sort((left, right) => (left.value === 'false' ? 1 : 0) - (right.value === 'false' ? 1 : 0))
    } else if (!options.length && fallback.options) {
      options = fallback.options
    }
    const baseOperators = baseFor(key)
    const explicitOperators = isPlainObject(entry)
      ? normalizeOperatorList(entry.operators || entry.allowedOperators)
      : []
    let operators
    if (explicitOperators.length) {
      const narrowed = explicitOperators.filter(op => baseOperators.includes(op))
      operators = narrowed.length ? narrowed : baseOperators.slice()
    } else if (Array.isArray(fallback.operators) && fallback.operators.length) {
      const narrowed = fallback.operators.filter(op => baseOperators.includes(op))
      operators = narrowed.length ? narrowed : baseOperators.slice()
    } else {
      operators = baseOperators.slice()
    }
    normalized.push({
      key: key,
      label: String(label),
      type: type,
      operators: operators,
      options: options,
      placeholder: isPlainObject(entry) ? (entry.placeholder || entry.hint || fallback.placeholder) : fallback.placeholder,
      description: isPlainObject(entry) ? entry.description : undefined
    })
  })
  return normalized.length ? normalized : defaults
}

function normalizeHostList(value) {
  const source = Array.isArray(value)
    ? value
    : (typeof value === 'string' ? value.split(',') : [])
  return source
    .map(item => {
      if (item === null || item === undefined) return ''
      if (typeof item === 'object') {
        return String(item.host || item.origin || item.url || item.value || '').trim()
      }
      return String(item).trim()
    })
    .filter(item => item !== '')
}

/**
 * metadata 归一
 *
 * @param {object|null} raw 服务端下发的 metadata
 * @returns {object} 归一后的 metadata（字段缺失时回退契约默认值）
 */
export function normalizeServiceMetadata(raw) {
  const source = isPlainObject(raw) ? raw : {}
  const constraints = isPlainObject(source.constraints) ? source.constraints : {}
  const gridConfig = typeSpecificConfig(source, 'SERVICE_GRID')
  const bannerConfig = typeSpecificConfig(source, 'SERVICE_BANNER')
  const componentTypes = normalizeComponentTypes(source)
  const targetTypes = normalizeTargetTypes(source)
  const iconKindsSource = firstArray([
    source.iconKinds,
    source.iconTypes,
    constraints.iconKinds
  ])
  const iconKinds = iconKindsSource && iconKindsSource.length
    ? normalizeOptions(iconKindsSource).map(option => ({
      value: option.value,
      label: ICON_KIND_LABELS[option.value] || option.label || option.value
    }))
    : ICON_KIND_CODES.map(code => ({ value: code, label: ICON_KIND_LABELS[code] }))
  const iconResourceKeysSource = firstArray([
    source.allowedResourceKeys,
    source.iconResourceKeys,
    source.iconKeys,
    source.resourceKeys,
    source.iconKeyWhitelist,
    source.iconResourceKeyWhitelist,
    source.icons && isPlainObject(source.icons) ? source.icons.RESOURCE_KEY : null,
    constraints.iconResourceKeys,
    constraints.iconKeys
  ])
  const iconResourceKeys = iconResourceKeysSource
    ? normalizeOptions(iconResourceKeysSource).map(option => option.value)
    : []
  const nativeRoutes = normalizeNativeRoutes(source)
  const h5HostsSource = firstArray([
    source.allowedH5Origins,
    source.h5AllowedHosts,
    source.allowedH5Hosts,
    source.h5Hosts,
    source.h5Origins,
    constraints.h5AllowedHosts,
    constraints.h5Hosts,
    constraints.allowedH5Origins,
    constraints.allowedH5Hosts
  ])
  const imageHostsSource = firstArray([
    source.allowedAssetHosts,
    source.imageAllowedHosts,
    source.allowedImageHosts,
    source.imageHosts,
    source.bannerImageAllowedHosts,
    source.assetHosts,
    constraints.imageAllowedHosts,
    constraints.assetHosts
  ])
  const gridStyles = normalizeGridStyles(source, gridConfig)
  const propsWhitelist = normalizePropsWhitelist(source, gridConfig)
  const columnsSource = firstArray([
    constraints.columns,
    constraints.gridColumns,
    source.columns,
    gridConfig.columns
  ])
  const allowedColumns = columnsSource && columnsSource.length
    ? columnsSource.map(Number).filter(value => [2, 3, 4].includes(value))
    : [2, 3, 4]
  const normalizedColumns = allowedColumns.length ? Array.from(new Set(allowedColumns)) : [2, 3, 4]
  const intervalObject = isPlainObject(constraints.intervalSeconds) ? constraints.intervalSeconds : {}
  const intervalMin = firstNumber([
    constraints.intervalSecondsMin,
    constraints.minIntervalSeconds,
    intervalObject.min,
    bannerConfig.intervalSecondsMin
  ], 3)
  const intervalMax = firstNumber([
    constraints.intervalSecondsMax,
    constraints.maxIntervalSeconds,
    intervalObject.max,
    bannerConfig.intervalSecondsMax
  ], 10)
  const intervalDefault = firstNumber([
    constraints.intervalSecondsDefault,
    constraints.defaultIntervalSeconds,
    intervalObject.default,
    bannerConfig.intervalSecondsDefault
  ], 5)
  const requiredEntryKeysSource = firstArray([
    source.requiredEntryKeys,
    constraints.requiredEntryKeys,
    constraints.requiredFallbackEntryKeys,
    source.strongFallbackEntryKeys
  ])
  const requiredEntryKeys = requiredEntryKeysSource && requiredEntryKeysSource.length
    ? requiredEntryKeysSource.map(item => typeof item === 'object' ? (item.key || item.entryKey || item.value) : item)
      .filter(Boolean)
      .map(String)
    : [STRONG_FALLBACK_ENTRY_KEY]
  const titleKeyWhitelist = firstArray([
    source.allowedTitleKeys,
    source.titleKeys,
    source.titleKeyWhitelist,
    source.copyKeys,
    source.textKeys,
    source.textKeyWhitelist,
    constraints.titleKeys,
    constraints.copyKeys
  ])
  const bodyKeyWhitelist = firstArray([
    source.allowedBodyKeys,
    source.bodyKeys,
    source.bodyKeyWhitelist,
    source.noticeBodyKeys,
    constraints.bodyKeys
  ])
  const subtitleKeyWhitelist = firstArray([
    source.allowedSubtitleKeys,
    source.subtitleKeys,
    source.subtitleKeyWhitelist,
    constraints.subtitleKeys
  ])
  const entryKeyWhitelistSource = firstArray([
    source.allowedEntryKeys,
    source.entryKeys,
    source.entryKeyWhitelist,
    constraints.allowedEntryKeys,
    constraints.entryKeys
  ])
  const entryKeyWhitelist = entryKeyWhitelistSource
    ? normalizeOptions(entryKeyWhitelistSource).map(option => option.value)
    : []
  const rawDimensionCodes = firstArray([
    source.allowedRegionCodes,
    source.regionCodes,
    source.provinceCodes,
    source.regions,
    constraints.regionCodes,
    constraints.provinces
  ])
  const conditionDimensions = normalizeConditionDimensions(source)
  const conditionOperatorsSource = source.conditionOperators !== undefined
    ? source.conditionOperators
    : constraints.conditionOperators
  let conditionOperators = normalizeOperatorList(conditionOperatorsSource)
  if (isPlainObject(conditionOperatorsSource)) {
    Object.keys(conditionOperatorsSource).forEach(key => {
      normalizeOperatorList(conditionOperatorsSource[key]).forEach(op => {
        if (!conditionOperators.includes(op)) {
          conditionOperators.push(op)
        }
      })
    })
    conditionOperators = CANONICAL_CONDITION_OPERATORS.filter(op => conditionOperators.includes(op))
  }
  const regionDim = conditionDimensions.find(dim => dim.key === 'REGION_CODE')
  let regionCodes = normalizeOptions(rawDimensionCodes || []).map(option => option.value)
  if (!regionCodes.length && regionDim && Array.isArray(regionDim.options)) {
    regionCodes = regionDim.options.map(option => option.value)
  }
  const energyMetadata = normalizeEnergyMetadata(source)
  const afterSalesMetadata = normalizeAfterSalesMetadata(source)
  const imageAllowedHosts = normalizeHostList(imageHostsSource || source.assetHosts || [])
  return {
    raw: source,
    contractVersion: source.contractVersion || source.schemaVersion || source.version || '1',
    componentTypes: componentTypes.map(item => item.value),
    componentTypeOptions: componentTypes,
    componentTypeLabels: componentTypes.reduce((labels, item) => {
      labels[item.value] = COMPONENT_TYPE_LABELS[item.value] || item.label || item.value
      return labels
    }, {}),
    targetTypes: targetTypes.map(item => item.value),
    targetTypeOptions: targetTypes,
    iconKinds: iconKinds.map(item => item.value),
    iconKindOptions: iconKinds,
    iconResourceKeys: iconResourceKeys,
    iconResourceKeysConfigured: iconResourceKeysSource !== null && iconResourceKeys.length > 0,
    nativeRoutes: nativeRoutes.routes,
    nativeRouteCodes: nativeRoutes.routeCodes,
    nativeRoutesConfigured: nativeRoutes.configured,
    nativeParamKeys: nativeRoutes.globalParamKeys,
    nativeParamKeysConfigured: nativeRoutes.globalParamKeys.length > 0,
    h5AllowedHosts: normalizeHostList(h5HostsSource || []),
    h5AllowedHostsConfigured: h5HostsSource !== null && normalizeHostList(h5HostsSource).length > 0,
    imageAllowedHosts: imageAllowedHosts,
    imageAllowedHostsConfigured: imageAllowedHosts.length > 0,
    allowedAssetHosts: imageAllowedHosts,
    gridStyles: gridStyles.map(item => item.value),
    gridStyleOptions: gridStyles,
    defaultGridStyle: gridStyles[0] ? gridStyles[0].value : 'GRID',
    gridPropsWhitelist: propsWhitelist.definitions,
    gridPropsConfigured: propsWhitelist.configured,
    conditionDimensions: conditionDimensions,
    conditionDimensionMap: conditionDimensions.reduce((map, dim) => {
      map[dim.key] = dim
      return map
    }, {}),
    conditionOperators: conditionOperators.length ? conditionOperators : CANONICAL_CONDITION_OPERATORS.slice(),
    targetingBucketCount: resolveBucketCount(source),
    columns: normalizedColumns,
    defaultColumns: normalizedColumns.includes(4) ? 4 : normalizedColumns[normalizedColumns.length - 1],
    intervalSeconds: {
      min: intervalMin,
      max: intervalMax,
      default: Math.min(Math.max(intervalDefault, intervalMin), intervalMax)
    },
    maxComponents: Math.max(1, firstNumber([
      constraints.maxComponents,
      constraints.maxComponentCount,
      constraints.componentsMax,
      constraints.maxComponentsPerPage,
      source.maxComponents
    ], 20)),
    maxItemsPerComponent: Math.max(1, firstNumber([
      constraints.maxItemsPerComponent,
      constraints.maxItems,
      constraints.itemsPerComponentMax,
      constraints.maxComponentItems,
      source.maxItemsPerComponent
    ], 50)),
    maxTitleKeyLength: Math.max(1, firstNumber([
      constraints.maxTitleKeyLength,
      constraints.titleKeyMaxLength,
      source.maxTitleKeyLength
    ], 64)),
    maxSubtitleKeyLength: Math.max(1, firstNumber([
      constraints.maxSubtitleKeyLength,
      constraints.subtitleKeyMaxLength,
      source.maxSubtitleKeyLength
    ], 64)),
    maxEntryKeyLength: Math.max(1, firstNumber([
      constraints.maxEntryKeyLength,
      constraints.entryKeyMaxLength,
      source.maxEntryKeyLength
    ], 64)),
    maxBodyKeyLength: Math.max(1, firstNumber([
      constraints.maxBodyKeyLength,
      constraints.bodyKeyMaxLength,
      source.maxBodyKeyLength
    ], 512)),
    maxBadgeLength: Math.max(1, firstNumber([
      constraints.maxBadgeLength,
      constraints.badgeMaxLength,
      source.maxBadgeLength
    ], 32)),
    requiredEntryKeys: requiredEntryKeys,
    strongFallbackEntryKey: firstDefined([
      source.strongFallbackEntryKey,
      constraints.strongFallbackEntryKey,
      requiredEntryKeys[0]
    ]) || STRONG_FALLBACK_ENTRY_KEY,
    titleKeyWhitelist: titleKeyWhitelist,
    titleKeyWhitelistConfigured: titleKeyWhitelist !== null && titleKeyWhitelist.length > 0,
    subtitleKeyWhitelist: subtitleKeyWhitelist,
    subtitleKeyWhitelistConfigured: subtitleKeyWhitelist !== null && subtitleKeyWhitelist.length > 0,
    bodyKeyWhitelist: bodyKeyWhitelist,
    bodyKeyWhitelistConfigured: bodyKeyWhitelist !== null && bodyKeyWhitelist.length > 0,
    regionCodes: regionCodes,
    energyRadiusMeters: energyMetadata.energyRadiusMeters,
    energySourceScopes: energyMetadata.energySourceScopes,
    energyOnlyAvailableDefault: energyMetadata.energyOnlyAvailableDefault,
    energyTitleKeys: energyMetadata.energyTitleKeys,
    energyTargetTypes: energyMetadata.energyTargetTypes,
    afterSalesRadiusMeters: afterSalesMetadata.afterSalesRadiusMeters,
    afterSalesTargetTypes: afterSalesMetadata.afterSalesTargetTypes,
    afterSalesFixedTextKeys: afterSalesMetadata.afterSalesFixedTextKeys,
    afterSalesTitleKeys: afterSalesMetadata.afterSalesTitleKeys,
    entryKeyWhitelist: entryKeyWhitelist,
    entryKeyWhitelistConfigured: entryKeyWhitelistSource !== null && entryKeyWhitelist.length > 0,
    allowedEntryKeys: entryKeyWhitelist,
    metadataLoaded: isPlainObject(raw) && Object.keys(source).length > 0
  }
}

/**
 * 组件类型中文标签
 *
 * @param {string} type 组件类型
 * @param {object} metadata 归一后的 metadata
 * @returns {string} 标签
 */
export function componentTypeLabel(type, metadata) {
  if (metadata && metadata.componentTypeLabels && metadata.componentTypeLabels[type]) {
    return metadata.componentTypeLabels[type]
  }
  return COMPONENT_TYPE_LABELS[type] || type || '-'
}

/**
 * 目标类型中文标签
 *
 * @param {string} type 目标类型
 * @returns {string} 标签
 */
export function targetTypeLabel(type) {
  return TARGET_TYPE_LABELS[type] || type || '-'
}

/**
 * 图标类型中文标签
 *
 * @param {string} kind 图标类型
 * @returns {string} 标签
 */
export function iconKindLabel(kind) {
  return ICON_KIND_LABELS[kind] || kind || '-'
}

/**
 * 发布版本状态中文标签
 *
 * @param {string} status 状态
 * @returns {string} 标签
 */
export function serviceReleaseStatusLabel(status) {
  return SERVICE_RELEASE_STATUS_LABELS[status] || status || '-'
}
