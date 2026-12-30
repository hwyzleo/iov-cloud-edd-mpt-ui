/**
 * 服务页编排纯逻辑（MKT-CMS-DSN-CR-013 §3、§5、§6）。
 *
 * 责任：
 * - 草稿读取回显归一、组件/条目重排与连续 sortNo（10/20/30…）；
 * - 保存草稿 payload 序列化（仅提交契约允许字段，不伪造后端字段）；
 * - 前端校验（metadata 驱动）：列数、轮播间隔、文案 key、entryKey、icon、target、
 *   conditions、组件/条目上限与强兜底入口 roadside_assistance；
 * - 预览响应归一与展示辅助。
 */

import {
  normalizeServiceMetadata,
  componentTypeLabel as resolveComponentTypeLabel,
  targetTypeLabel as resolveTargetTypeLabel,
  iconKindLabel as resolveIconKindLabel,
  KNOWN_COMPONENT_TYPES,
  STRONG_FALLBACK_ENTRY_KEY
} from './serviceMetadata.js'
import {
  normalizeConditions,
  conditionsToPayload,
  conditionsSummary,
  validateConditions,
  canonicalDimensionKey
} from './serviceConditions.js'
import {
  SERVICE_ENERGY_TYPE,
  collectEnergyConfigErrors,
  resolveEnergyRadiusConstraints,
  resolveEnergyOnlyAvailableDefault,
  normalizeEnergyRadiusMeters,
  normalizeEnergySourceScope,
  normalizeEnergyBoolean,
  normalizeEnergyTarget,
  energyTargetToPayload,
  serializeEnergyRadiusMeters,
  formatEnergyRadius,
  energySourceScopeLabel
} from './serviceEnergy.js'
import {
  SERVICE_AFTER_SALES_TYPE,
  collectAfterSalesConfigErrors,
  collectAfterSalesUnknownFields,
  resolveAfterSalesRadiusConstraints,
  resolveDefaultAfterSalesTitleKey,
  resolveNewAfterSalesTitleKey,
  serializeAfterSalesRadiusMeters,
  serializeAfterSalesTitleKey,
  normalizeAfterSalesTarget,
  afterSalesTargetToPayload,
  formatAfterSalesRadius
} from './serviceAfterSales.js'
import {
  SUPPORTED_TARGET_TYPES,
  normalizeTarget,
  targetToPayload,
  parseHttpsUrl,
  isHostAllowed,
  validateTarget
} from './serviceTarget.js'

export const SORT_STEP = 10
export const SERVICE_PAGE_CODE = 'SERVICE'
export const STRONG_FALLBACK_KEY = STRONG_FALLBACK_ENTRY_KEY
export { SUPPORTED_TARGET_TYPES }
export const SUPPORTED_ICON_KINDS = ['RESOURCE_KEY', 'IMAGE_URL']

const ENTRY_KEY_PATTERN = /^[a-z][a-z0-9_]*$/
const COPY_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_.-]*$/

/**
 * 是否已知组件类型
 *
 * @param {string} type 组件类型
 * @returns {boolean} 是否已知
 */
export function isKnownServiceComponentType(type) {
  return KNOWN_COMPONENT_TYPES.includes(type)
}

/**
 * 组件类型标签
 */
export function componentTypeLabel(type, metadata) {
  return resolveComponentTypeLabel(type, metadata)
}

/**
 * 目标类型标签
 */
export function targetTypeLabel(type) {
  return resolveTargetTypeLabel(type)
}

/**
 * 图标类型标签
 */
export function iconKindLabel(kind) {
  return resolveIconKindLabel(kind)
}

/**
 * 连续 sortNo（10/20/30…），返回新数组不修改原对象
 *
 * @param {Array<object>} list 组件或条目
 * @returns {Array<object>} 新数组
 */
export function withContinuousSortNo(list) {
  return (list || []).map((item, index) => ({
    ...item,
    sortNo: (index + 1) * SORT_STEP
  }))
}

/**
 * 按 sortNo 排序并重排连续 sortNo（回显归一）
 */
export function normalizeOrderedList(list) {
  const source = (list || []).map((item, index) => ({
    item: item,
    index: index,
    sortNo: item && item.sortNo !== undefined && item.sortNo !== null && !isNaN(Number(item.sortNo))
      ? Number(item.sortNo)
      : Number.MAX_SAFE_INTEGER
  }))
  source.sort((left, right) => {
    if (left.sortNo !== right.sortNo) {
      return left.sortNo - right.sortNo
    }
    return left.index - right.index
  })
  return withContinuousSortNo(source.map(entry => entry.item))
}

/**
 * 移动数组项（纯函数）
 *
 * @param {Array} list 列表
 * @param {number} from 原索引
 * @param {number} to 目标索引
 * @returns {Array} 新列表
 */
export function moveArrayItem(list, from, to) {
  const source = (list || []).slice()
  if (from < 0 || from >= source.length || to < 0 || to >= source.length || from === to) {
    return source
  }
  const [current] = source.splice(from, 1)
  source.splice(to, 0, current)
  return source
}

export function moveComponent(components, index, offset) {
  return withContinuousSortNo(moveArrayItem(components, index, index + offset))
}

export function moveComponentTo(components, from, to) {
  return withContinuousSortNo(moveArrayItem(components, from, to))
}

export function moveItem(component, index, offset) {
  if (!component) return component
  return {
    ...component,
    items: withContinuousSortNo(moveArrayItem(component.items || [], index, index + offset))
  }
}

export function moveItemTo(component, from, to) {
  if (!component) return component
  return {
    ...component,
    items: withContinuousSortNo(moveArrayItem(component.items || [], from, to))
  }
}

/**
 * 安全解析 JSON 对象（用于 props/params 兼容字符串输入）
 */
function toPlainObject(value) {
  if (value === null || value === undefined) {
    return {}
  }
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return {}
    try {
      const parsed = JSON.parse(text)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    } catch (error) {
      return {}
    }
  }
  if (typeof value === 'object' && !Array.isArray(value)) {
    return { ...value }
  }
  return {}
}

/**
 * 图标回显归一
 *
 * @param {object|string|null} icon 原始图标
 * @returns {object} 表单图标
 */
export function normalizeIcon(icon) {
  if (!icon) {
    return { kind: 'RESOURCE_KEY', value: '' }
  }
  if (typeof icon === 'string') {
    return { kind: 'RESOURCE_KEY', value: icon }
  }
  return {
    kind: icon.kind || 'RESOURCE_KEY',
    value: icon.value || ''
  }
}

/**
 * 条目回显归一
 *
 * @param {object} item 原始条目
 * @param {string} componentType 所属组件类型
 * @param {object} metadata 归一后的 metadata
 * @param {number} index 缺省排序索引
 * @returns {object} 归一后的条目
 */
export function normalizeItem(item, componentType, metadata, index) {
  const source = item || {}
  const defaultSort = ((index === undefined ? 0 : index) + 1) * SORT_STEP
  const sortNo = source.sortNo !== undefined && source.sortNo !== null && !isNaN(Number(source.sortNo))
    ? Number(source.sortNo)
    : defaultSort
  const imageUrl = source.imageUrl || (source.image && source.image.url) || ''
  return {
    itemId: source.itemId !== undefined ? source.itemId : null,
    entryKey: source.entryKey || '',
    sortNo: sortNo,
    titleKey: source.titleKey || '',
    subtitleKey: source.subtitleKey || '',
    icon: normalizeIcon(source.icon),
    target: normalizeTarget(source.target),
    badge: source.badge || '',
    loginRequired: source.loginRequired === true,
    conditions: normalizeConditions(source.conditions, metadata),
    imageUrl: componentType === 'SERVICE_BANNER' ? imageUrl : (source.imageUrl || ''),
    _localKey: source._localKey || createLocalKey('item')
  }
}

/**
 * 组件回显归一
 *
 * @param {object} component 原始组件
 * @param {object} metadata 归一后的 metadata
 * @returns {object} 归一后的组件
 */
export function normalizeComponent(component, metadata) {
  const meta = metadata && metadata.componentTypes ? metadata : normalizeServiceMetadata(metadata)
  const source = component || {}
  const nested = source.config && typeof source.config === 'object' ? source.config : {}
  const type = source.type || source.componentType || ''
  const pick = (keys, fallback) => {
    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index]
      if (source[key] !== undefined && source[key] !== null) {
        return source[key]
      }
      if (nested[key] !== undefined && nested[key] !== null) {
        return nested[key]
      }
    }
    return fallback
  }
  const sortRaw = pick(['sortNo'], undefined)
  const sortNo = sortRaw !== undefined && sortRaw !== '' && !isNaN(Number(sortRaw))
    ? Number(sortRaw)
    : SORT_STEP
  const conditions = normalizeConditions(pick(['conditions'], []), meta)
  const rawItems = Array.isArray(source.items) ? source.items : (Array.isArray(nested.items) ? nested.items : [])
  if (type === SERVICE_AFTER_SALES_TYPE) {
    const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key)
    const pickPresent = keys => {
      for (let index = 0; index < keys.length; index += 1) {
        const key = keys[index]
        if (hasOwn(source, key) && source[key] !== undefined) {
          return source[key]
        }
        if (hasOwn(nested, key) && nested[key] !== undefined) {
          return nested[key]
        }
      }
      return undefined
    }
    const rawTitleKey = pickPresent(['titleKey'])
    const rawImageUrl = pickPresent(['imageUrl'])
    const rawVisible = pickPresent(['visible'])
    const rawRadius = pickPresent(['radiusMeters'])
    let titleKey
    if (rawTitleKey === undefined || rawTitleKey === null) {
      // 旧草稿/旧发布版本缺字段（或 null）按默认标题 key 兼容展示，保存时显式写入默认 key
      titleKey = resolveDefaultAfterSalesTitleKey(meta)
    } else if (typeof rawTitleKey === 'string' && rawTitleKey.trim() === '') {
      // 显式清空保持 ""，区别于旧配置缺字段
      titleKey = ''
    } else {
      // 非空值（含非法值/非字符串）原样保留以便校验阻止保存，不静默纠正
      titleKey = rawTitleKey
    }
    const component = {
      componentId: source.componentId !== undefined ? source.componentId : null,
      type: type,
      sortNo: sortNo,
      titleKey: titleKey,
      imageUrl: rawImageUrl === undefined ? '' : rawImageUrl,
      visible: rawVisible === undefined ? true : rawVisible,
      radiusMeters: rawRadius === undefined
        ? resolveAfterSalesRadiusConstraints(meta).default
        : rawRadius,
      imageTarget: normalizeAfterSalesTarget(pickPresent(['imageTarget'])),
      storeTarget: normalizeAfterSalesTarget(pickPresent(['storeTarget'])),
      bookingTarget: normalizeAfterSalesTarget(pickPresent(['bookingTarget'])),
      moreTarget: normalizeAfterSalesTarget(pickPresent(['moreTarget'])),
      conditions: conditions,
      items: [],
      _localKey: source._localKey || createLocalKey('component')
    }
    const unknownFields = collectAfterSalesUnknownFields(source)
    if (unknownFields.length) {
      component._unknownFields = unknownFields
    }
    return component
  }
  if (type === 'SERVICE_NOTICE') {
    return {
      componentId: source.componentId !== undefined ? source.componentId : null,
      ...(source.visible !== undefined ? { visible: source.visible } : {}),
      type: type,
      sortNo: sortNo,
      titleKey: pick(['titleKey'], '') || '',
      bodyKey: pick(['bodyKey'], '') || '',
      conditions: conditions,
      items: [],
      _localKey: source._localKey || createLocalKey('component')
    }
  }
  if (type === SERVICE_ENERGY_TYPE) {
    return {
      componentId: source.componentId !== undefined ? source.componentId : null,
      type: type,
      sortNo: sortNo,
      titleKey: pick(['titleKey'], '') || '',
      visible: normalizeEnergyBoolean(pick(['visible'], undefined), true),
      radiusMeters: normalizeEnergyRadiusMeters(pick(['radiusMeters'], undefined), meta),
      onlyAvailable: normalizeEnergyBoolean(
        pick(['onlyAvailable'], undefined),
        resolveEnergyOnlyAvailableDefault(meta)
      ),
      sourceScope: normalizeEnergySourceScope(pick(['sourceScope'], undefined), meta),
      mapTarget: normalizeEnergyTarget(pick(['mapTarget'], undefined)),
      stationTarget: normalizeEnergyTarget(pick(['stationTarget'], undefined)),
      moreTarget: normalizeEnergyTarget(pick(['moreTarget'], undefined)),
      conditions: conditions,
      items: [],
      _localKey: source._localKey || createLocalKey('component')
    }
  }
  if (type === 'SERVICE_BANNER') {
    const intervalRaw = pick(['intervalSeconds'], undefined)
    return {
      componentId: source.componentId !== undefined ? source.componentId : null,
      ...(source.visible !== undefined ? { visible: source.visible } : {}),
      type: type,
      sortNo: sortNo,
      titleKey: pick(['titleKey'], '') || '',
      intervalSeconds: intervalRaw === undefined || intervalRaw === '' ? meta.intervalSeconds.default : Number(intervalRaw),
      conditions: conditions,
      items: normalizeOrderedList(rawItems.map((item, index) => normalizeItem(item, type, meta, index))),
      _localKey: source._localKey || createLocalKey('component')
    }
  }
  if (type === 'SERVICE_GRID') {
    const columnsRaw = pick(['columns'], undefined)
    const propsRaw = pick(['props'], {})
    return {
      componentId: source.componentId !== undefined ? source.componentId : null,
      ...(source.visible !== undefined ? { visible: source.visible } : {}),
      type: type,
      sortNo: sortNo,
      titleKey: pick(['titleKey'], '') || '',
      columns: columnsRaw === undefined || columnsRaw === '' ? meta.defaultColumns : Number(columnsRaw),
      style: pick(['style'], meta.defaultGridStyle) || meta.defaultGridStyle,
      props: toPlainObject(propsRaw),
      conditions: conditions,
      items: normalizeOrderedList(rawItems.map((item, index) => normalizeItem(item, type, meta, index))),
      _localKey: source._localKey || createLocalKey('component')
    }
  }
  // 未知组件类型：降级保留原结构，预览忽略并提示，不崩溃
  return {
    ...source,
    componentId: source.componentId !== undefined ? source.componentId : null,
    ...(source.visible !== undefined ? { visible: source.visible } : {}),
    type: type,
    sortNo: sortNo,
    titleKey: source.titleKey || '',
    conditions: conditions,
    items: normalizeOrderedList(rawItems.map((item, index) => normalizeItem(item, type, meta, index))),
    _unknownType: true,
    _localKey: source._localKey || createLocalKey('component')
  }
}

function createLocalKey(prefix) {
  return prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)
}

/**
 * 新增组件默认结构
 *
 * @param {string} type 组件类型
 * @param {object} metadata 归一后的 metadata
 * @returns {object} 新组件
 */
export function createEmptyComponent(type, metadata) {
  const meta = metadata && metadata.componentTypes ? metadata : normalizeServiceMetadata(metadata)
  if (type === SERVICE_AFTER_SALES_TYPE) {
    return {
      componentId: null,
      type: type,
      sortNo: SORT_STEP,
      titleKey: resolveNewAfterSalesTitleKey(meta),
      conditions: [],
      imageUrl: '',
      visible: true,
      radiusMeters: resolveAfterSalesRadiusConstraints(meta).default,
      imageTarget: { type: 'NONE' },
      storeTarget: { type: 'NONE' },
      bookingTarget: { type: 'NONE' },
      moreTarget: { type: 'NONE' },
      items: [],
      _localKey: createLocalKey('component')
    }
  }
  const component = {
    componentId: null,
    type: type,
    sortNo: SORT_STEP,
    titleKey: '',
    conditions: [],
    items: [],
    _localKey: createLocalKey('component')
  }
  if (type === 'SERVICE_GRID') {
    return {
      ...component,
      columns: meta.defaultColumns,
      style: meta.defaultGridStyle,
      props: {}
    }
  }
  if (type === 'SERVICE_BANNER') {
    return {
      ...component,
      intervalSeconds: meta.intervalSeconds.default
    }
  }
  if (type === 'SERVICE_NOTICE') {
    return {
      ...component,
      bodyKey: ''
    }
  }
  if (type === SERVICE_ENERGY_TYPE) {
    return {
      ...component,
      visible: true,
      radiusMeters: resolveEnergyRadiusConstraints(meta).default,
      onlyAvailable: resolveEnergyOnlyAvailableDefault(meta),
      sourceScope: 'ALL',
      mapTarget: { type: 'NONE' },
      stationTarget: { type: 'NONE' },
      moreTarget: { type: 'NONE' }
    }
  }
  return { ...component, _unknownType: true }
}

/**
 * 新增条目默认结构
 *
 * @param {string} componentType 组件类型
 * @param {number} index 当前条目数量（用于缺省 sortNo）
 * @returns {object} 新条目
 */
export function createEmptyItem(componentType, index) {
  const sortNo = ((index || 0) + 1) * SORT_STEP
  const item = {
    itemId: null,
    entryKey: '',
    sortNo: sortNo,
    titleKey: '',
    subtitleKey: '',
    icon: { kind: 'RESOURCE_KEY', value: '' },
    target: { type: 'NONE' },
    badge: '',
    loginRequired: false,
    conditions: [],
    _localKey: createLocalKey('item')
  }
  if (componentType === 'SERVICE_BANNER') {
    item.imageUrl = ''
  }
  return item
}

/**
 * 草稿页面回显归一
 *
 * @param {object|null} data GET /pages/SERVICE 响应 data
 * @param {object|null} metadata 归一后的 metadata
 * @returns {object} 归一后的页面草稿
 */
export function normalizeDraftPage(data, metadata) {
  const meta = metadata && metadata.componentTypes ? metadata : normalizeServiceMetadata(metadata)
  const source = data || {}
  const rawComponents = Array.isArray(source.components) ? source.components : []
  const components = normalizeOrderedList(rawComponents.map(component => normalizeComponent(component, meta)))
  const currentRelease = source.current || source.currentRelease || null
  return {
    pageId: source.pageId !== undefined ? source.pageId : null,
    pageCode: source.pageCode || SERVICE_PAGE_CODE,
    pageVersion: source.pageVersion !== undefined ? source.pageVersion : 0,
    status: source.status || 'DRAFT',
    lockVersion: source.lockVersion !== undefined && source.lockVersion !== null ? Number(source.lockVersion) : 0,
    targeting: normalizeConditions(
      source.targeting !== undefined ? source.targeting : (source.targetingConditions !== undefined ? source.targetingConditions : source.conditions),
      meta
    ),
    components: components,
    currentReleaseId: source.currentReleaseId || source.releaseId ||
      (currentRelease && currentRelease.releaseId) || null,
    scheduledReleaseId: source.scheduledReleaseId || source.pendingReleaseId || null,
    effectiveAt: source.effectiveAt || null,
    expireAt: source.expireAt || null,
    publishedAt: source.publishedAt || null
  }
}

/**
 * 归一预览接口响应（与手机契约同构）
 *
 * @param {object|null} data 预览响应 data
 * @param {object|null} metadata 归一后的 metadata
 * @returns {object} 预览数据
 */
export function normalizePreviewResponse(data, metadata) {
  const meta = metadata && metadata.componentTypes ? metadata : normalizeServiceMetadata(metadata)
  const source = data || {}
  const rawComponents = Array.isArray(source.components) ? source.components : []
  return {
    schemaVersion: source.schemaVersion || 1,
    pageCode: source.pageCode || SERVICE_PAGE_CODE,
    releaseId: source.releaseId || null,
    publishedAt: source.publishedAt || null,
    preview: true,
    components: normalizeOrderedList(rawComponents.map(component => normalizeComponent(component, meta)))
  }
}

function propsToPayload(props) {
  const source = toPlainObject(props)
  const result = {}
  Object.keys(source).forEach(key => {
    if (key && key.trim()) {
      result[key.trim()] = source[key]
    }
  })
  return result
}

function itemToPayload(item, componentType) {
  const base = {
    entryKey: (item.entryKey || '').trim(),
    sortNo: Number(item.sortNo),
    titleKey: trimToNull(item.titleKey),
    subtitleKey: trimToNull(item.subtitleKey),
    icon: (item.icon && item.icon.value ? String(item.icon.value).trim() : '')
      ? {
        kind: (item.icon && item.icon.kind) || 'RESOURCE_KEY',
        value: String(item.icon.value).trim()
      }
      : null,
    target: targetToPayload(item.target),
    badge: trimToNull(item.badge),
    loginRequired: item.loginRequired === true,
    conditions: conditionsToPayload(item.conditions)
  }
  if (componentType === 'SERVICE_BANNER') {
    // SERVICE_BANNER 条目不支持 subtitleKey/icon，按契约省略
    delete base.subtitleKey
    delete base.icon
    base.imageUrl = trimToNull(item.imageUrl)
  }
  return base
}

function trimToNull(value) {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  return text === '' ? null : text
}

/**
 * 收集页面全部条目（用于 entryKey 唯一性与强兜底校验）
 */
export function collectAllItems(draft) {
  const result = []
  const components = (draft && draft.components) || []
  components.forEach((component, componentIndex) => {
    const items = component.items || []
    items.forEach((item, itemIndex) => {
      result.push({
        item: item,
        component: component,
        componentIndex: componentIndex,
        itemIndex: itemIndex
      })
    })
  })
  return result
}

/**
 * 是否包含强兜底入口
 *
 * @param {object} draft 草稿
 * @param {string} entryKey 入口 key
 * @returns {boolean} 是否存在
 */
export function hasStrongFallbackEntry(draft, entryKey) {
  const key = entryKey || STRONG_FALLBACK_KEY
  return collectAllItems(draft).some(entry => (entry.item.entryKey || '').trim() === key)
}

/**
 * 校验文案/entry key 长度和格式
 */
function validateKeyValue(value, options) {
  const { label, maxLength, pattern, whitelist, whitelistConfigured, required } = options
  const text = (value || '').trim()
  if (!text) {
    if (required) {
      return label + '不能为空'
    }
    return null
  }
  if (text.length > maxLength) {
    return label + '长度不能超过 ' + maxLength
  }
  if (whitelistConfigured && Array.isArray(whitelist)) {
    if (!whitelist.includes(text)) {
      return label + ' ' + text + ' 不在 metadata 白名单中'
    }
    return null
  }
  if (pattern && !pattern.test(text)) {
    return label + ' ' + text + ' 格式非法'
  }
  return null
}

function validateIcon(icon, metadata, required) {
  const errors = []
  const normalized = normalizeIcon(icon)
  const value = (normalized.value || '').trim()
  const kinds = metadata.iconKinds || SUPPORTED_ICON_KINDS
  if (!kinds.includes(normalized.kind)) {
    errors.push('图标类型必须为 ' + kinds.join('/'))
  }
  if (!value) {
    if (required) {
      errors.push('图标不能为空')
    }
    return errors
  }
  if (normalized.kind === 'RESOURCE_KEY') {
    if (value.length > 128) {
      errors.push('图标资源 key 长度不能超过 128')
    } else if (metadata.iconResourceKeysConfigured) {
      if (!metadata.iconResourceKeys.includes(value)) {
        errors.push('图标资源 key ' + value + ' 不在白名单中')
      }
    } else if (!COPY_KEY_PATTERN.test(value)) {
      errors.push('图标资源 key ' + value + ' 格式非法')
    }
  } else if (normalized.kind === 'IMAGE_URL') {
    const parsed = parseHttpsUrl(value)
    if (!parsed.valid) {
      errors.push('图标图片 URL ' + parsed.message)
    } else if (metadata.imageAllowedHosts && metadata.imageAllowedHosts.length > 0 &&
      !isHostAllowed(parsed, metadata.imageAllowedHosts)) {
      errors.push('图标图片域名 ' + parsed.host + ' 不在白名单中')
    }
  }
  return errors
}

/**
 * 单条目字段校验（供页面与条目编辑弹窗复用）
 *
 * @param {object} item 条目
 * @param {string} componentType 组件类型
 * @param {object} metadata 归一后的 metadata
 * @param {object} options 额外选项（existingEntryKeys 排除自身）
 * @returns {Array<object>} 错误列表
 */
export function validateItemFields(item, componentType, metadata, options) {
  const meta = metadata && metadata.componentTypes ? metadata : normalizeServiceMetadata(metadata)
  const opts = options || {}
  const errors = []
  const source = item || {}
  const entryKey = (source.entryKey || '').trim()
  const entryKeyError = validateKeyValue(entryKey, {
    label: '入口标识 entryKey',
    maxLength: meta.maxEntryKeyLength,
    pattern: ENTRY_KEY_PATTERN,
    whitelist: meta.entryKeyWhitelist,
    whitelistConfigured: meta.entryKeyWhitelistConfigured,
    required: true
  })
  if (entryKeyError) {
    errors.push({ field: 'entryKey', message: entryKeyError })
  } else if (Array.isArray(opts.existingEntryKeys) && opts.existingEntryKeys.includes(entryKey)) {
    errors.push({ field: 'entryKey', message: '入口标识 entryKey ' + entryKey + ' 在页内重复' })
  }
  const titleRequired = componentType === 'SERVICE_GRID'
  const titleError = validateKeyValue(source.titleKey, {
    label: '标题文案 key titleKey',
    maxLength: meta.maxTitleKeyLength,
    pattern: COPY_KEY_PATTERN,
    whitelist: meta.titleKeyWhitelist,
    whitelistConfigured: meta.titleKeyWhitelistConfigured,
    required: titleRequired
  })
  if (titleError) {
    errors.push({ field: 'titleKey', message: titleError })
  }
  if (componentType === 'SERVICE_BANNER') {
    const imageUrl = (source.imageUrl || '').trim()
    if (!imageUrl) {
      errors.push({ field: 'imageUrl', message: '轮播图片 imageUrl 不能为空' })
    } else {
      const parsed = parseHttpsUrl(imageUrl)
      if (!parsed.valid) {
        errors.push({ field: 'imageUrl', message: '轮播图片 imageUrl ' + parsed.message })
      } else if (meta.imageAllowedHosts && meta.imageAllowedHosts.length > 0 &&
        !isHostAllowed(parsed, meta.imageAllowedHosts)) {
        errors.push({ field: 'imageUrl', message: '轮播图片域名 ' + parsed.host + ' 不在白名单中' })
      }
    }
  }
  const subtitleError = validateKeyValue(source.subtitleKey, {
    label: '副标题文案 key subtitleKey',
    maxLength: meta.maxSubtitleKeyLength,
    pattern: COPY_KEY_PATTERN,
    whitelist: meta.subtitleKeyWhitelist,
    whitelistConfigured: meta.subtitleKeyWhitelistConfigured,
    required: false
  })
  if (subtitleError) {
    errors.push({ field: 'subtitleKey', message: subtitleError })
  }
  const badge = (source.badge || '').trim()
  if (badge.length > meta.maxBadgeLength) {
    errors.push({ field: 'badge', message: '角标 badge 长度不能超过 ' + meta.maxBadgeLength })
  }
  const iconErrors = validateIcon(source.icon, meta, componentType === 'SERVICE_GRID')
  iconErrors.forEach(message => errors.push({ field: 'icon', message: message }))
  const targetErrors = validateTarget(source.target, meta)
  targetErrors.forEach(message => errors.push({ field: 'target', message: message }))
  const conditionErrors = validateConditions(source.conditions, meta)
  conditionErrors.forEach(issue => errors.push({ field: 'conditions', message: issue.message }))
  return errors
}

function validateGlobalConditions(conditions, metadata, path, errors) {
  validateConditions(conditions, metadata).forEach(issue => {
    errors.push({
      path: path + '[' + issue.index + ']',
      field: 'conditions',
      message: issue.message
    })
  })
}

/**
 * 草稿整体校验（metadata 驱动；保存与发布前调用）
 *
 * @param {object} draft 归一后的草稿
 * @param {object} metadata 归一后的 metadata
 * @returns {object} { valid, errors, warnings }
 */
export function validateServiceDraft(draft, metadata) {
  const meta = metadata && metadata.componentTypes ? metadata : normalizeServiceMetadata(metadata)
  const source = draft || {}
  const components = source.components || []
  const errors = []
  const warnings = []
  validateGlobalConditions(source.targeting, meta, 'targeting', errors)
  if ((source.targeting || []).length > 0) {
    warnings.push('页面级定向条件已启用：请确认线上保留默认/兜底版本（无条件版本），命中失败时将回退默认版本。')
  }
  if (components.length === 0) {
    errors.push({ path: 'components', field: 'components', message: '服务页至少需要 1 个组件（含强兜底入口）' })
  }
  if (components.length > meta.maxComponents) {
    errors.push({
      path: 'components',
      field: 'components',
      message: '组件数量超过上限：最多 ' + meta.maxComponents + ' 个组件'
    })
  }
  const allItems = collectAllItems({ components: components })
  const entryKeyCount = {}
  allItems.forEach(entry => {
    const key = (entry.item.entryKey || '').trim()
    if (key) {
      entryKeyCount[key] = (entryKeyCount[key] || 0) + 1
    }
  })
  components.forEach((component, componentIndex) => {
    const prefix = 'components[' + componentIndex + ']'
    if (!component || !component.type) {
      errors.push({ path: prefix, field: 'type', message: '组件类型不能为空' })
      return
    }
    if (!isKnownServiceComponentType(component.type)) {
      warnings.push('第 ' + (componentIndex + 1) + ' 个组件类型 ' + component.type + ' 未知：预览/手机端将忽略，请确认客户端兼容性。')
      return
    }
    const componentLabel = componentTypeLabel(component.type, meta) + '（第 ' + (componentIndex + 1) + ' 个）'
    if (component.type === SERVICE_ENERGY_TYPE) {
      collectEnergyConfigErrors(component, meta).forEach(issue => {
        errors.push({
          path: prefix + '.' + issue.field,
          field: issue.field,
          componentIndex: componentIndex,
          message: componentLabel + ' ' + issue.message
        })
      })
    } else if (component.type === SERVICE_AFTER_SALES_TYPE) {
      collectAfterSalesConfigErrors(component, meta).forEach(issue => {
        errors.push({
          path: prefix + '.' + issue.field,
          field: issue.field,
          componentIndex: componentIndex,
          message: componentLabel + ' ' + issue.message
        })
      })
    } else {
      const titleError = validateKeyValue(component.titleKey, {
        label: componentLabel + ' 标题文案 key titleKey',
        maxLength: meta.maxTitleKeyLength,
        pattern: COPY_KEY_PATTERN,
        whitelist: meta.titleKeyWhitelist,
        whitelistConfigured: meta.titleKeyWhitelistConfigured,
        required: false
      })
      if (titleError) {
        errors.push({ path: prefix + '.titleKey', field: 'titleKey', componentIndex: componentIndex, message: titleError })
      }
    }
    validateGlobalConditions(component.conditions, meta, prefix + '.conditions', errors)
    if (component.type === 'SERVICE_GRID') {
      const columns = Number(component.columns)
      if (!meta.columns.includes(columns)) {
        errors.push({
          path: prefix + '.columns',
          field: 'columns',
          componentIndex: componentIndex,
          message: componentLabel + ' 宫格列数仅支持 ' + meta.columns.join('/') + '，当前为 ' + component.columns
        })
      }
      const styles = meta.gridStyles || []
      if (styles.length && !styles.includes(component.style)) {
        errors.push({
          path: prefix + '.style',
          field: 'style',
          componentIndex: componentIndex,
          message: componentLabel + ' 样式 ' + component.style + ' 不在 metadata 白名单中'
        })
      }
      const props = toPlainObject(component.props)
      if (meta.gridPropsConfigured) {
        const allowedKeys = (meta.gridPropsWhitelist || []).map(item => item.key)
        Object.keys(props).forEach(key => {
          if (!allowedKeys.includes(key)) {
            errors.push({
              path: prefix + '.props.' + key,
              field: 'props',
              componentIndex: componentIndex,
              message: componentLabel + ' 配置项 ' + key + ' 不在 metadata props 白名单中'
            })
          }
        })
      } else if (Object.keys(props).length > 0) {
        errors.push({
          path: prefix + '.props',
          field: 'props',
          componentIndex: componentIndex,
          message: componentLabel + ' 当前 metadata 未提供可配置 props 白名单'
        })
      }
    }
    if (component.type === 'SERVICE_BANNER') {
      const interval = Number(component.intervalSeconds)
      if (!Number.isInteger(interval) || interval < meta.intervalSeconds.min || interval > meta.intervalSeconds.max) {
        errors.push({
          path: prefix + '.intervalSeconds',
          field: 'intervalSeconds',
          componentIndex: componentIndex,
          message: componentLabel + ' 轮播间隔必须为 ' + meta.intervalSeconds.min + '~' +
            meta.intervalSeconds.max + ' 秒的整数，当前为 ' + component.intervalSeconds
        })
      }
    }
    if (component.type === 'SERVICE_NOTICE') {
      const bodyError = validateKeyValue(component.bodyKey, {
        label: componentLabel + ' 公告正文 key bodyKey',
        maxLength: meta.maxBodyKeyLength,
        pattern: COPY_KEY_PATTERN,
        whitelist: meta.bodyKeyWhitelist,
        whitelistConfigured: meta.bodyKeyWhitelistConfigured,
        required: true
      })
      if (bodyError) {
        errors.push({ path: prefix + '.bodyKey', field: 'bodyKey', componentIndex: componentIndex, message: bodyError })
      }
      if ((component.items || []).length > 0) {
        errors.push({
          path: prefix + '.items',
          field: 'items',
          componentIndex: componentIndex,
          message: componentLabel + ' 公告组件为纯静态，不允许配置条目'
        })
      }
    }
    if (component.type !== 'SERVICE_NOTICE' && component.type !== SERVICE_ENERGY_TYPE &&
      component.type !== SERVICE_AFTER_SALES_TYPE) {
      const items = component.items || []
      if (items.length > meta.maxItemsPerComponent) {
        errors.push({
          path: prefix + '.items',
          field: 'items',
          componentIndex: componentIndex,
          message: componentLabel + ' 条目数量超过上限：最多 ' + meta.maxItemsPerComponent + ' 条'
        })
      }
      if (items.length === 0) {
        warnings.push(componentLabel + ' 暂无条目。')
      }
      items.forEach((item, itemIndex) => {
        const itemPrefix = prefix + '.items[' + itemIndex + ']'
        const entryKey = (item.entryKey || '').trim()
        const itemErrors = validateItemFields(item, component.type, meta, {
          existingEntryKeys: []
        })
        itemErrors.forEach(issue => {
          errors.push({
            path: itemPrefix + '.' + issue.field,
            field: issue.field,
            componentIndex: componentIndex,
            itemIndex: itemIndex,
            entryKey: entryKey || undefined,
            message: (entryKey ? '条目 ' + entryKey + '：' : '条目 #' + (itemIndex + 1) + '：') + issue.message
          })
        })
        if (entryKey && entryKeyCount[entryKey] > 1) {
          errors.push({
            path: itemPrefix + '.entryKey',
            field: 'entryKey',
            componentIndex: componentIndex,
            itemIndex: itemIndex,
            entryKey: entryKey,
            message: '条目 ' + entryKey + '：入口标识 entryKey 在页内重复'
          })
        }
      })
    }
  })
  // 强兜底入口必填且必须是无条件默认兜底
  const requiredKeys = meta.requiredEntryKeys && meta.requiredEntryKeys.length
    ? meta.requiredEntryKeys
    : [STRONG_FALLBACK_KEY]
  requiredKeys.forEach(requiredKey => {
    const hits = allItems.filter(entry => (entry.item.entryKey || '').trim() === requiredKey)
    if (!hits.length) {
      errors.push({
        path: 'components.requiredEntry',
        field: 'entryKey',
        entryKey: requiredKey,
        message: '缺少强兜底入口 ' + requiredKey + '（发布前必填）'
      })
      return
    }
    hits.forEach(entry => {
      const hasConditions = (entry.item.conditions || []).length > 0 ||
        (entry.component.conditions || []).length > 0
      if (hasConditions) {
        errors.push({
          path: 'components[' + entry.componentIndex + '].items[' + entry.itemIndex + '].conditions',
          field: 'conditions',
          componentIndex: entry.componentIndex,
          itemIndex: entry.itemIndex,
          entryKey: requiredKey,
          message: '强兜底入口 ' + requiredKey + ' 必须为默认兜底，不能配置页面/组件/条目条件'
        })
      }
    })
  })
  return {
    valid: errors.length === 0,
    errors: errors,
    warnings: warnings
  }
}

/**
 * 构造保存草稿载荷（保存时写入连续 sortNo：组件与各组件条目均 10/20/30…）
 *
 * @param {object} draft 归一后的草稿
 * @param {object} metadata 归一后的 metadata（可选，仅用于兜底默认）
 * @returns {object} PUT /pages/SERVICE 请求载荷
 */
export function buildServiceDraftPayload(draft, metadata) {
  const meta = metadata && metadata.componentTypes ? metadata : normalizeServiceMetadata(metadata)
  const source = draft || {}
  const components = normalizeOrderedList(source.components || [])
  return {
    lockVersion: source.lockVersion !== undefined && source.lockVersion !== null ? Number(source.lockVersion) : 0,
    targeting: conditionsToPayload(source.targeting || []),
    components: components.map(component => {
      const normalized = normalizeComponent(component, meta)
      // 严格对齐 MKT-CMS ServicePageSaveRequest.Component：{ type, sortNo, config, conditions, items }
      const componentPayload = {
        type: normalized.type,
        sortNo: normalized.sortNo,
        config: {},
        conditions: conditionsToPayload(normalized.conditions),
        items: (normalized.items || []).map(item => itemToPayload(item, normalized.type))
      }
      if (normalized.type === 'SERVICE_GRID') {
        componentPayload.config = {
          titleKey: trimToNull(normalized.titleKey),
          columns: Number(normalized.columns),
          style: normalized.style,
          props: propsToPayload(normalized.props)
        }
      } else if (normalized.type === 'SERVICE_BANNER') {
        componentPayload.config = {
          titleKey: trimToNull(normalized.titleKey),
          intervalSeconds: Number(normalized.intervalSeconds)
        }
      } else if (normalized.type === 'SERVICE_NOTICE') {
        componentPayload.config = {
          titleKey: trimToNull(normalized.titleKey),
          bodyKey: trimToNull(normalized.bodyKey)
        }
        componentPayload.items = []
      } else if (normalized.type === SERVICE_AFTER_SALES_TYPE) {
        componentPayload.config = {
          titleKey: serializeAfterSalesTitleKey(normalized.titleKey, meta),
          imageUrl: trimToNull(normalized.imageUrl),
          visible: normalized.visible,
          radiusMeters: serializeAfterSalesRadiusMeters(normalized.radiusMeters, meta),
          imageTarget: afterSalesTargetToPayload(normalized.imageTarget),
          storeTarget: afterSalesTargetToPayload(normalized.storeTarget),
          bookingTarget: afterSalesTargetToPayload(normalized.bookingTarget),
          moreTarget: afterSalesTargetToPayload(normalized.moreTarget)
        }
        componentPayload.items = []
      } else if (normalized.type === SERVICE_ENERGY_TYPE) {
        componentPayload.config = {
          titleKey: trimToNull(normalized.titleKey),
          visible: normalized.visible !== false && normalized.visible !== 'false',
          radiusMeters: serializeEnergyRadiusMeters(normalized.radiusMeters, meta),
          onlyAvailable: normalized.onlyAvailable === true || normalized.onlyAvailable === 'true',
          sourceScope: normalized.sourceScope === undefined || normalized.sourceScope === null ||
            (typeof normalized.sourceScope === 'string' && normalized.sourceScope.trim() === '')
            ? 'ALL'
            : normalized.sourceScope,
          mapTarget: energyTargetToPayload(normalized.mapTarget),
          stationTarget: energyTargetToPayload(normalized.stationTarget),
          moreTarget: energyTargetToPayload(normalized.moreTarget)
        }
        componentPayload.items = []
      } else {
        // 未知类型保留原结构，config 透传，不编造新字段
        if (normalized.config !== undefined) {
          componentPayload.config = normalized.config
        } else {
          delete componentPayload.config
        }
        if (normalized.titleKey) {
          componentPayload.titleKey = normalized.titleKey
        }
        Object.keys(normalized).forEach(key => {
          if (key.indexOf('_') === 0 ||
            ['items', 'type', 'sortNo', 'titleKey', 'conditions', 'componentId', 'config'].includes(key)) {
            return
          }
          componentPayload[key] = normalized[key]
        })
      }
      return componentPayload
    })
  }
}

/**
 * 组件配置摘要
 */
export function componentSummary(component, metadata) {
  if (!component) return ''
  const meta = metadata || normalizeServiceMetadata({})
  const label = componentTypeLabel(component.type, meta)
  if (component.type === 'SERVICE_GRID') {
    return label + ' · ' + (component.columns || meta.defaultColumns) + ' 列 · 样式 ' + (component.style || meta.defaultGridStyle)
  }
  if (component.type === 'SERVICE_BANNER') {
    return label + ' · 轮播 ' + (component.intervalSeconds || meta.intervalSeconds.default) + ' 秒'
  }
  if (component.type === 'SERVICE_NOTICE') {
    return label + ' · 纯静态公告'
  }
  if (component.type === SERVICE_ENERGY_TYPE) {
    const radiusText = formatEnergyRadius(component.radiusMeters, 'zh-CN')
    const onlyAvailable = component.onlyAvailable === true || component.onlyAvailable === 'true'
    const scope = component.sourceScope || 'ALL'
    return label + ' · 半径 ' + radiusText + ' · ' +
      (onlyAvailable ? '仅展示可用站点' : '展示全部站点') + ' · 来源 ' + energySourceScopeLabel(scope, 'zh-CN')
  }
  if (component.type === SERVICE_AFTER_SALES_TYPE) {
    const radiusText = formatAfterSalesRadius(component.radiusMeters, 'zh-CN')
    return label + ' · 半径 ' + radiusText + ' · 四个可配置跳转位 · 动态零条目'
  }
  return label
}

/**
 * 条目摘要（图标/目标/角标/条件）
 */
export function itemSummary(item, metadata) {
  if (!item) return '-'
  const meta = metadata || normalizeServiceMetadata({})
  const parts = []
  if (item.imageUrl) {
    parts.push('图片 ' + item.imageUrl)
  }
  const icon = normalizeIcon(item.icon)
  if (icon.value) {
    parts.push('图标 ' + icon.kind + ':' + icon.value)
  }
  parts.push('目标 ' + describeTarget(item.target))
  if (item.badge) {
    parts.push('角标 ' + item.badge)
  }
  if (item.loginRequired) {
    parts.push('需登录')
  }
  const cond = conditionsSummary(item.conditions, meta)
  if ((item.conditions || []).length) {
    parts.push('条件 ' + cond)
  }
  return parts.join(' · ')
}

export function describeTarget(target) {
  const normalized = normalizeTarget(target)
  if (normalized.type === 'H5') {
    return 'H5：' + (normalized.url || '-')
  }
  if (normalized.type === 'NATIVE') {
    const params = normalized.params || {}
    const keys = Object.keys(params)
    return '原生：' + (normalized.routeCode || '-') + (keys.length ? '（' + keys.join(',') + '）' : '')
  }
  if (normalized.type === 'NONE') {
    return '无跳转'
  }
  return normalized.type || '-'
}

/**
 * 条件摘要
 */
export function conditionText(conditions, metadata) {
  return conditionsSummary(conditions, metadata)
}

/**
 * 预览上下文参数：仅在预览接口上传 preview=true 与受控维度上下文
 *
 * @param {object} context 上下文
 * @param {object} metadata 归一后的 metadata
 * @returns {object} 查询参数
 */
export const PREVIEW_CONTEXT_PARAM_MAP = {
  APP_VERSION: 'appVersion',
  CHANNEL: 'channel',
  LOGIN: 'login',
  OWNER_BOUND: 'ownerBound',
  VEHICLE_MODEL: 'vehicleModel',
  REGION_CODE: 'regionCode',
  AB_BUCKET: 'abBucket'
}

export function buildPreviewRequestParams(context) {
  const params = { preview: true }
  Object.keys(context || {}).forEach(rawKey => {
    const canonicalKey = canonicalDimensionKey(rawKey)
    const paramName = PREVIEW_CONTEXT_PARAM_MAP[canonicalKey]
    if (!paramName) {
      return
    }
    const value = context[rawKey]
    if (value === null || value === undefined) {
      return
    }
    let text
    if (Array.isArray(value)) {
      text = value.map(item => String(item).trim()).filter(item => item !== '').join(',')
    } else {
      text = String(value).trim()
    }
    if (text !== '') {
      params[paramName] = text
    }
  })
  return params
}

// 能源服务组件纯逻辑统一从 serviceEnergy.js 实现，此处透出便于页面与测试复用
export {
  SERVICE_ENERGY_TYPE,
  ENERGY_RADIUS_FALLBACK,
  ENERGY_SOURCE_SCOPES,
  ENERGY_ONLY_AVAILABLE_DEFAULT,
  ENERGY_TITLE_KEY,
  ENERGY_TITLE_KEYS,
  ENERGY_FIXED_COPY_KEYS,
  ENERGY_COPY_KEYS,
  resolveEnergyCopyText,
  resolveEnergyTitle,
  energySourceScopeLabel,
  validateEnergyRadiusMeters,
  validateEnergySourceScope,
  validateEnergyTitleKey,
  collectEnergyConfigErrors,
  resolveEnergyConfigSummary,
  formatEnergyRadius,
  normalizeEnergyMetadata,
  ENERGY_TARGET_TYPES,
  ENERGY_TARGET_FIELDS,
  ENERGY_TARGET_LABELS,
  resolveEnergyTargetTypes,
  normalizeEnergyTarget,
  energyTargetToPayload,
  validateEnergyTarget
} from './serviceEnergy.js'

export {
  normalizeTarget,
  targetToPayload,
  parseHttpsUrl,
  isHostAllowed,
  validateTarget
} from './serviceTarget.js'

// 售后服务组件纯逻辑统一从 serviceAfterSales.js 实现，此处透出便于页面与测试复用
export {
  SERVICE_AFTER_SALES_TYPE,
  AFTER_SALES_TITLE_KEY,
  AFTER_SALES_DEFAULT_TITLE_KEY,
  AFTER_SALES_TARGET_TYPES,
  AFTER_SALES_TARGET_FIELD_KEYS,
  AFTER_SALES_TARGET_FIELDS,
  AFTER_SALES_TARGET_LABELS,
  AFTER_SALES_RADIUS_FALLBACK,
  AFTER_SALES_VISIBLE_DEFAULT,
  AFTER_SALES_FIXED_TEXT_KEYS,
  AFTER_SALES_FIXED_COPY_KEYS,
  AFTER_SALES_COPY_KEYS,
  AFTER_SALES_CONFIG_KEYS,
  AFTER_SALES_PAYLOAD_CONFIG_KEYS,
  normalizeAfterSalesLocale,
  resolveAfterSalesCopyText,
  resolveAfterSalesTitle,
  afterSalesTitleOptionLabel,
  resolveAfterSalesTitleKeys,
  resolveAfterSalesTitleOptions,
  resolveDefaultAfterSalesTitleKey,
  resolveNewAfterSalesTitleKey,
  validateAfterSalesTitleKey,
  serializeAfterSalesTitleKey,
  resolveAfterSalesRadiusConstraints,
  resolveAfterSalesTargetTypes,
  resolveAfterSalesFixedTextKeys,
  validateAfterSalesImageUrl,
  validateAfterSalesVisible,
  validateAfterSalesRadiusMeters,
  normalizeAfterSalesRadiusMeters,
  serializeAfterSalesRadiusMeters,
  normalizeAfterSalesTarget,
  afterSalesTargetToPayload,
  validateAfterSalesTarget,
  collectAfterSalesConfigErrors,
  collectAfterSalesUnknownFields,
  resolveAfterSalesConfigSummary,
  formatAfterSalesRadius,
  normalizeAfterSalesMetadata
} from './serviceAfterSales.js'
