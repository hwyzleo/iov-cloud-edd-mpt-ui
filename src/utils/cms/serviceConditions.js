/**
 * 服务页定向/灰度条件纯逻辑（MKT-CMS-DSN-CR-013 §3、§5.1、§6）。
 *
 * 与 MKT-CMS `ServicePageAppService` 校验器对齐的 canonical 口径：
 * - 条件结构统一为 `[{ dimension, operator, values }]`，规则之间 AND；
 * - 维度枚举为大写下划线 canonical key：APP_VERSION / CHANNEL / LOGIN / OWNER_BOUND /
 *   VEHICLE_MODEL / REGION_CODE / AB_BUCKET；编辑回显兼容历史 camelCase 别名并映射到 canonical；
 * - 运算符仅 EQ / NE / IN / NOT_IN，或仅使用 metadata.conditionOperators 下发的白名单；
 * - 取值：LOGIN、OWNER_BOUND 仅 true/false；REGION_CODE 在 regionCodes 白名单内；
 *   AB_BUCKET 为 0..bucketCount-1 的整数字符串；其余为字符串；
 * - 默认/兜底版本为空条件（无条件）；命中失败/上下文缺失不命中条件版本，由默认版本兜底；
 * - 手机响应只下发服务端求值后的 visible，不下发 conditions；管理端负责编辑与本地命中预览。
 */

export const CANONICAL_CONDITION_OPERATORS = ['EQ', 'NE', 'IN', 'NOT_IN']

export const CONDITION_OPERATOR_LABELS = {
  EQ: '等于',
  NE: '不等于',
  IN: '属于任一',
  NOT_IN: '不属于'
}

export const OPERATOR_VALUE_COUNTS = {
  IN: -1,
  NOT_IN: -1,
  EQ: 1,
  NE: 1
}

export const CANONICAL_DIMENSION_KEYS = [
  'APP_VERSION',
  'CHANNEL',
  'LOGIN',
  'OWNER_BOUND',
  'VEHICLE_MODEL',
  'REGION_CODE',
  'AB_BUCKET'
]

const DIMENSION_ALIASES = {
  APP_VERSION: 'APP_VERSION',
  appVersion: 'APP_VERSION',
  'app-version': 'APP_VERSION',
  CHANNEL: 'CHANNEL',
  channel: 'CHANNEL',
  LOGIN: 'LOGIN',
  LOGIN_STATE: 'LOGIN',
  LOGIN_STATUS: 'LOGIN',
  login: 'LOGIN',
  loginState: 'LOGIN',
  loginStatus: 'LOGIN',
  OWNER_BOUND: 'OWNER_BOUND',
  OWNER_STATUS: 'OWNER_BOUND',
  VEHICLE_BOUND: 'OWNER_BOUND',
  ownerBound: 'OWNER_BOUND',
  ownerStatus: 'OWNER_BOUND',
  vehicleBound: 'OWNER_BOUND',
  VEHICLE_MODEL: 'VEHICLE_MODEL',
  CAR_MODEL: 'VEHICLE_MODEL',
  vehicleModel: 'VEHICLE_MODEL',
  carModel: 'VEHICLE_MODEL',
  REGION_CODE: 'REGION_CODE',
  REGION: 'REGION_CODE',
  PROVINCE_CODE: 'REGION_CODE',
  regionCode: 'REGION_CODE',
  region: 'REGION_CODE',
  provinceCode: 'REGION_CODE',
  AB_BUCKET: 'AB_BUCKET',
  AB_TEST_BUCKET: 'AB_BUCKET',
  GRAY_BUCKET: 'AB_BUCKET',
  abBucket: 'AB_BUCKET',
  abTestBucket: 'AB_BUCKET',
  grayBucket: 'AB_BUCKET'
}

/**
 * 维度 key 归一为 canonical 大写枚举（兼容历史 camelCase/snake_case 别名）
 *
 * @param {string} key 原始维度 key
 * @returns {string} canonical key 或原值
 */
export function canonicalDimensionKey(key) {
  const text = String(key === null || key === undefined ? '' : key).trim()
  if (!text) {
    return ''
  }
  if (DIMENSION_ALIASES[text]) {
    return DIMENSION_ALIASES[text]
  }
  const upperSnake = text
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[-\s]+/g, '_')
    .toUpperCase()
  if (CANONICAL_DIMENSION_KEYS.includes(upperSnake)) {
    return upperSnake
  }
  return text
}

/**
 * 归一运算符白名单：仅保留 canonical 四类
 *
 * @param {*} source 运算符列表/值
 * @returns {Array<string>} 运算符
 */
export function normalizeOperatorList(source) {
  let list
  if (Array.isArray(source)) {
    list = source
  } else if (typeof source === 'string') {
    list = source.split(',')
  } else {
    list = []
  }
  const result = []
  list.forEach(item => {
    if (item === null || item === undefined) return
    const op = String(item).trim().toUpperCase()
    if (CANONICAL_CONDITION_OPERATORS.includes(op) && !result.includes(op)) {
      result.push(op)
    }
  })
  return result
}

/**
 * 维度可用运算符：仅使用 canonical 四类（可由 metadata.conditionOperators/dim.operators 收窄）
 *
 * @param {string} type 兼容旧签名（忽略）
 * @returns {Array<string>} 运算符
 */
export function defaultOperatorsForType(type) {
  return CANONICAL_CONDITION_OPERATORS.slice()
}

/**
 * 维度允许的运算符
 *
 * @param {object|null} dim 维度定义
 * @param {object|null} metadata 归一后的 metadata
 * @returns {Array<string>} 运算符
 */
export function allowedOperatorsForDimension(dim, metadata) {
  const globalOps = normalizeOperatorList(metadata && metadata.conditionOperators)
  const base = globalOps.length ? globalOps : CANONICAL_CONDITION_OPERATORS
  const dimOps = normalizeOperatorList(dim && dim.operators)
  if (!dimOps.length) {
    return base.slice()
  }
  const narrowed = dimOps.filter(op => base.includes(op))
  return narrowed.length ? narrowed : base.slice()
}

/**
 * 运算符中文标签
 *
 * @param {string} operator 运算符
 * @returns {string} 中文标签
 */
export function conditionOperatorLabel(operator) {
  return CONDITION_OPERATOR_LABELS[operator] || operator || '-'
}

/**
 * 解析受控值数组，兼容 values / value
 *
 * @param {object} rule 原始规则
 * @returns {Array<string>} 值数组
 */
function extractRuleValues(rule) {
  let source
  if (Array.isArray(rule.values)) {
    source = rule.values.slice()
  } else if (rule.values !== undefined && rule.values !== null && rule.values !== '') {
    source = [rule.values]
  } else if (rule.value !== undefined && rule.value !== null && rule.value !== '') {
    source = [rule.value]
  } else {
    source = []
  }
  return source
    .map(value => (value === null || value === undefined ? '' : String(value).trim()))
    .filter(value => value !== '')
}

/**
 * 缺省运算符：按 metadata 白名单与取值数量选择
 */
function defaultOperatorForDimension(dim, metadata, valueCount) {
  const allowed = allowedOperatorsForDimension(dim, metadata)
  if (valueCount > 1 && allowed.includes('IN')) {
    return 'IN'
  }
  if (allowed.includes('EQ')) {
    return 'EQ'
  }
  return allowed[0] || 'EQ'
}

/**
 * 归一单条条件规则
 *
 * @param {object} rule 原始规则
 * @param {object} metadata 归一后的 metadata
 * @returns {object|null} 规则
 */
export function normalizeConditionRule(rule, metadata) {
  if (!rule || typeof rule !== 'object') {
    return null
  }
  const rawDimension = String(
    rule.dimension || rule.key || rule.field || rule.code || rule.dim || ''
  ).trim()
  if (!rawDimension) {
    return null
  }
  const dimension = canonicalDimensionKey(rawDimension)
  const dim = findDimension(metadata, dimension)
  const values = extractRuleValues(rule)
  const rawOperator = String(rule.operator || rule.op || '').trim().toUpperCase()
  const operator = rawOperator || defaultOperatorForDimension(dim, metadata, values.length)
  return {
    dimension: dimension,
    operator: operator,
    values: values
  }
}

/**
 * 在 metadata 中查找维度定义（按 canonical key 匹配）
 *
 * @param {object} metadata 归一后的 metadata
 * @param {string} key 维度 key（可传别名）
 * @returns {object|null} 维度
 */
export function findDimension(metadata, key) {
  const dims = (metadata && metadata.conditionDimensions) || []
  const target = canonicalDimensionKey(key)
  return dims.find(item => item && (item.key === key || canonicalDimensionKey(item.key) === target)) || null
}

/**
 * 条件归一：兼容空值、数组、{conditions}/{rules}/{all} 与维度映射对象
 *
 * @param {*} raw 原始条件
 * @param {object} metadata 归一后的 metadata
 * @returns {Array<object>} 受控规则数组
 */
export function normalizeConditions(raw, metadata) {
  if (raw === null || raw === undefined || raw === '') {
    return []
  }
  if (Array.isArray(raw)) {
    return raw
      .map(rule => normalizeConditionRule(rule, metadata))
      .filter(Boolean)
  }
  if (typeof raw === 'object') {
    if (Array.isArray(raw.conditions)) {
      return normalizeConditions(raw.conditions, metadata)
    }
    if (Array.isArray(raw.rules)) {
      return normalizeConditions(raw.rules, metadata)
    }
    if (Array.isArray(raw.all)) {
      return normalizeConditions(raw.all, metadata)
    }
    const result = []
    Object.keys(raw).forEach(key => {
      if (key === 'match' || key === 'operator' || key === 'logic') {
        return
      }
      const value = raw[key]
      if (value === null || value === undefined || value === '') {
        return
      }
      const values = Array.isArray(value)
        ? value.map(item => String(item).trim()).filter(item => item !== '')
        : [String(value).trim()].filter(item => item !== '')
      if (!values.length) {
        return
      }
      const dimension = canonicalDimensionKey(key)
      const dim = findDimension(metadata, dimension)
      result.push({
        dimension: dimension,
        operator: defaultOperatorForDimension(dim, metadata, values.length),
        values: values
      })
    })
    return result
  }
  return []
}

/**
 * 条件序列化载荷：canonical 维度与受控字段，去掉空规则
 *
 * @param {Array<object>} conditions 规则数组
 * @returns {Array<object>} 请求载荷
 */
export function conditionsToPayload(conditions) {
  return (conditions || [])
    .filter(rule => rule && rule.dimension)
    .map(rule => ({
      dimension: canonicalDimensionKey(rule.dimension),
      operator: String(rule.operator || '').trim().toUpperCase(),
      values: (rule.values || []).map(value => String(value).trim())
    }))
}

/**
 * 条件中文摘要
 *
 * @param {Array<object>} conditions 规则数组
 * @param {object} metadata 归一后的 metadata
 * @returns {string} 摘要
 */
export function conditionsSummary(conditions, metadata) {
  const rules = conditions || []
  if (!rules.length) {
    return '默认（无条件）'
  }
  return rules.map(rule => {
    const dimension = canonicalDimensionKey(rule.dimension)
    const dim = findDimension(metadata, dimension)
    const label = dim ? dim.label : dimension
    const opLabel = conditionOperatorLabel(rule.operator)
    const values = (rule.values || []).filter(value => value !== '' && value !== null && value !== undefined)
    let valueText = values.join('、')
    const optionMap = {}
    if (dim && Array.isArray(dim.options)) {
      dim.options.forEach(option => {
        optionMap[String(option.value)] = option.label || String(option.value)
      })
    }
    if (values.length && Object.keys(optionMap).length) {
      valueText = values.map(value => optionMap[String(value)] || String(value)).join('、')
    }
    return label + ' ' + opLabel + ' ' + (valueText || '（未设置值）')
  }).join('；')
}

/**
 * 归一化单个上下文值
 *
 * @param {*} value 上下文值
 * @returns {string} 文本值
 */
function contextValueToText(value) {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false'
  }
  return String(value).trim()
}

function matchesOperator(operator, contextText, values) {
  const cleaned = (values || []).map(value => String(value).trim()).filter(value => value !== '')
  if (operator === 'EQ') {
    return cleaned.length === 1 && contextText === cleaned[0]
  }
  if (operator === 'NE') {
    return cleaned.length === 1 && contextText !== cleaned[0]
  }
  if (operator === 'IN') {
    return cleaned.includes(contextText)
  }
  if (operator === 'NOT_IN') {
    return cleaned.length > 0 && !cleaned.includes(contextText)
  }
  return false
}

/**
 * 求值单条规则：缺少上下文维度时 fail-closed（不命中条件版本，由默认版本兜底）
 *
 * @param {object} rule 规则
 * @param {object} context 上下文（canonical 大写 key）
 * @param {object} metadata 归一后的 metadata
 * @returns {boolean} 是否命中
 */
export function evaluateConditionRule(rule, context, metadata) {
  if (!rule || !rule.dimension) {
    return false
  }
  const canonicalKey = canonicalDimensionKey(rule.dimension)
  const dim = findDimension(metadata, canonicalKey)
  const dimensionKey = dim ? dim.key : canonicalKey
  let rawValue = context ? context[dimensionKey] : undefined
  if (rawValue === undefined && context && rule.dimension !== dimensionKey) {
    rawValue = context[rule.dimension]
  }
  if (Array.isArray(rawValue)) {
    return rawValue.some(value => {
      const text = contextValueToText(value)
      return text !== '' && matchesOperator(rule.operator, text, rule.values)
    })
  }
  const contextText = contextValueToText(rawValue)
  if (contextText === '') {
    return false
  }
  return matchesOperator(rule.operator, contextText, rule.values)
}

/**
 * 条件集合求值：规则之间为 AND；空条件恒命中（默认/兜底）
 *
 * @param {Array<object>} conditions 规则
 * @param {object} context 上下文
 * @param {object} metadata 归一后的 metadata
 * @returns {boolean} 是否命中
 */
export function evaluateConditions(conditions, context, metadata) {
  const rules = conditions || []
  if (!rules.length) {
    return true
  }
  return rules.every(rule => evaluateConditionRule(rule, context, metadata))
}

/**
 * 校验条件规则（前端提交前校验，最终以后端 105024 为准）
 *
 * @param {Array<object>} conditions 规则
 * @param {object} metadata 归一后的 metadata
 * @returns {Array<object>} 错误列表
 */
export function validateConditions(conditions, metadata) {
  const errors = []
  const rules = conditions || []
  const bucketCount = Math.max(1, Number(metadata && metadata.targetingBucketCount) || 100)
  rules.forEach((rule, index) => {
    const canonicalKey = canonicalDimensionKey(rule && rule.dimension)
    const dim = findDimension(metadata, canonicalKey)
    if (!rule || !rule.dimension) {
      errors.push({ index: index, dimension: '', message: '条件维度不能为空' })
      return
    }
    if (!dim) {
      errors.push({
        index: index,
        dimension: canonicalKey,
        message: '条件维度 ' + canonicalKey + ' 不在 metadata 白名单中'
      })
      return
    }
    const operator = String(rule.operator || '').trim().toUpperCase()
    const allowedOperators = allowedOperatorsForDimension(dim, metadata)
    if (!allowedOperators.includes(operator)) {
      errors.push({
        index: index,
        dimension: canonicalKey,
        message: '条件维度 ' + dim.label + ' 仅支持运算符 ' + allowedOperators.join('/')
      })
      return
    }
    const values = (rule.values || []).map(value => String(value).trim())
    if (values.some(value => value === '')) {
      errors.push({
        index: index,
        dimension: canonicalKey,
        message: '条件维度 ' + dim.label + ' 取值不能为空'
      })
      return
    }
    const valueCount = OPERATOR_VALUE_COUNTS[operator]
    if (valueCount === 1 && values.length !== 1) {
      errors.push({
        index: index,
        dimension: canonicalKey,
        message: '条件维度 ' + dim.label + ' 运算符 ' + operator + ' 仅支持单个取值'
      })
      return
    }
    if (valueCount === -1 && values.length === 0) {
      errors.push({
        index: index,
        dimension: canonicalKey,
        message: '条件维度 ' + dim.label + ' 至少需要一个取值'
      })
      return
    }
    if (canonicalKey === 'LOGIN' || canonicalKey === 'OWNER_BOUND') {
      const invalid = values.find(value => value !== 'true' && value !== 'false')
      if (invalid !== undefined) {
        errors.push({
          index: index,
          dimension: canonicalKey,
          message: '条件维度 ' + dim.label + ' 仅支持 true/false，当前取值 ' + invalid
        })
        return
      }
    }
    if (canonicalKey === 'REGION_CODE') {
      const whitelist = []
      if (Array.isArray(metadata && metadata.regionCodes)) {
        metadata.regionCodes.forEach(code => {
          if (!whitelist.includes(String(code))) whitelist.push(String(code))
        })
      }
      if (!whitelist.length && Array.isArray(dim.options)) {
        dim.options.forEach(option => {
          if (!whitelist.includes(String(option.value))) whitelist.push(String(option.value))
        })
      }
      if (whitelist.length) {
        const invalid = values.find(value => !whitelist.includes(value))
        if (invalid !== undefined) {
          errors.push({
            index: index,
            dimension: canonicalKey,
            message: '条件维度 ' + dim.label + ' 取值 ' + invalid + ' 不在 regionCodes 白名单中'
          })
          return
        }
      } else {
        const invalid = values.find(value => !/^\d{6}$/.test(value))
        if (invalid !== undefined) {
          errors.push({
            index: index,
            dimension: canonicalKey,
            message: '条件维度 ' + dim.label + ' 必须为 6 位省级行政区划码'
          })
          return
        }
      }
    }
    if (canonicalKey === 'AB_BUCKET') {
      const invalid = values.find(value => !/^\d+$/.test(value) ||
        String(Number(value)) !== value ||
        !Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) >= bucketCount)
      if (invalid !== undefined) {
        errors.push({
          index: index,
          dimension: canonicalKey,
          message: '条件维度 ' + dim.label + ' 取值必须为 0~' + (bucketCount - 1) + ' 的整数字符串'
        })
        return
      }
    }
  })
  return errors
}

/**
 * 从预览上下文表单构建 canonical 上下文对象（空值不传）
 *
 * @param {object} contextForm 上下文表单
 * @returns {object} 上下文
 */
export function buildPreviewContext(contextForm) {
  const context = {}
  Object.keys(contextForm || {}).forEach(rawKey => {
    const key = canonicalDimensionKey(rawKey)
    if (!key) return
    const value = contextForm[rawKey]
    if (value === null || value === undefined) {
      return
    }
    if (typeof value === 'string' && value.trim() === '') {
      return
    }
    if (Array.isArray(value)) {
      const list = value.map(item => String(item).trim()).filter(item => item !== '')
      if (list.length) {
        context[key] = list
      }
      return
    }
    if (typeof value === 'string') {
      const parts = value.split(',').map(item => item.trim()).filter(item => item !== '')
      if (!parts.length) return
      context[key] = parts.length > 1 ? parts : parts[0]
      return
    }
    if (typeof value === 'boolean') {
      context[key] = value ? 'true' : 'false'
      return
    }
    context[key] = String(value).trim()
  })
  return context
}

/**
 * 手机/预览可见性求值：逐组件/条目按条件过滤，未知组件降级忽略
 *
 * @param {object} draft 归一后的草稿
 * @param {object} context 定向上下文（canonical key）
 * @param {object} metadata 归一后的 metadata
 * @param {object} options 选项：ignoreConditions 忽略条件（查看全量草稿）
 * @returns {object} 命中结果
 */
export function applyTargetingPreview(draft, context, metadata, options) {
  const opts = options || {}
  const ignoreConditions = opts.ignoreConditions === true
  const targeting = (draft && draft.targeting) || []
  const targetingHit = ignoreConditions || evaluateConditions(targeting, context, metadata)
  const components = []
  let hiddenComponentCount = 0
  let hiddenItemCount = 0
  if (!targetingHit) {
    return {
      targetingHit: false,
      fallbackToDefault: true,
      context: context || {},
      components: [],
      hiddenComponentCount: ((draft && draft.components) || []).length,
      hiddenItemCount: 0
    }
  }
  const sourceComponents = (draft && draft.components) || []
  sourceComponents.forEach(component => {
    const known = isKnownServiceComponentType(component.type)
    const componentVisible = ignoreConditions || evaluateConditions(component.conditions, context, metadata)
    if (!known) {
      components.push({
        ...component,
        visible: false,
        unsupported: true,
        items: []
      })
      return
    }
    if (!componentVisible || ((component.type === 'SERVICE_ENERGY' ||
      component.type === 'SERVICE_AFTER_SALES') &&
      (component.visible === false || component.visible === 'false'))) {
      hiddenComponentCount += 1
      return
    }
    const rawItems = component.type === 'SERVICE_NOTICE' || component.type === 'SERVICE_ENERGY' ||
      component.type === 'SERVICE_AFTER_SALES'
      ? []
      : (component.items || [])
    const visibleItems = []
    rawItems.forEach(item => {
      const visible = ignoreConditions || evaluateConditions(item.conditions, context, metadata)
      if (visible) {
        visibleItems.push({ ...item, visible: true })
      } else {
        hiddenItemCount += 1
      }
    })
    components.push({
      ...component,
      visible: true,
      items: visibleItems
    })
  })
  return {
    targetingHit: true,
    fallbackToDefault: false,
    context: context || {},
    components: components,
    hiddenComponentCount: hiddenComponentCount,
    hiddenItemCount: hiddenItemCount
  }
}

function isKnownServiceComponentType(type) {
  return type === 'SERVICE_GRID' || type === 'SERVICE_BANNER' ||
    type === 'SERVICE_NOTICE' || type === 'SERVICE_ENERGY' ||
    type === 'SERVICE_AFTER_SALES'
}

/**
 * 空条件规则（UI 新增规则默认值）
 *
 * @param {object} metadata 归一后的 metadata
 * @returns {object} 规则
 */
export function createEmptyConditionRule(metadata) {
  const dims = (metadata && metadata.conditionDimensions) || []
  const dim = dims[0] || null
  const operators = dim ? allowedOperatorsForDimension(dim, metadata) : CANONICAL_CONDITION_OPERATORS.slice()
  return {
    dimension: dim ? canonicalDimensionKey(dim.key) : '',
    operator: operators[0] || 'EQ',
    values: []
  }
}
