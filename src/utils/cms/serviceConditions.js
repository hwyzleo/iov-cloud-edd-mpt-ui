/**
 * 服务页定向/灰度条件纯逻辑（MKT-CMS-DSN-CR-013 §3、§5.1、§6）。
 *
 * 契约口径：
 * - 条件维度、可选值、运算符均由 `GET /service-metadata` 下发；metadata 缺省时使用安全回退；
 * - 条件结构统一归一为受控规则数组：`[{ dimension, operator, values: [] }]`，规则之间为 AND；
 * - 默认/兜底版本为空条件（无条件），命中失败/上下文缺失一律不命中条件版本，由默认版本兜底；
 * - 手机响应只下发服务端求值后的 `visible`，不下发 conditions；管理端仅负责编辑与本地命中预览。
 */

export const CONDITION_OPERATOR_LABELS = {
  IN: '属于任一',
  NOT_IN: '不属于',
  EQ: '等于',
  NE: '不等于',
  GTE: '大于等于',
  LTE: '小于等于',
  GT: '大于',
  LT: '小于',
  BETWEEN: '介于'
}

export const OPERATOR_VALUE_COUNTS = {
  IN: -1,
  NOT_IN: -1,
  EQ: 1,
  NE: 1,
  GTE: 1,
  LTE: 1,
  GT: 1,
  LT: 1,
  BETWEEN: 2
}

/**
 * 不同值类型缺省可用运算符（可被 metadata 覆盖）
 *
 * @param {string} type 维度值类型
 * @returns {Array<string>} 运算符
 */
export function defaultOperatorsForType(type) {
  if (type === 'version') {
    return ['GTE', 'LTE', 'EQ', 'IN', 'NOT_IN']
  }
  if (type === 'percent' || type === 'number') {
    return ['LT', 'LTE', 'GTE', 'BETWEEN']
  }
  return ['IN', 'NOT_IN', 'EQ', 'NE']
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
 * 解析受控值数组，兼容 value / values / min+max
 *
 * @param {object} rule 原始规则
 * @param {string} operator 运算符
 * @returns {Array<string>} 值数组
 */
function extractRuleValues(rule, operator) {
  let source
  if (Array.isArray(rule.values)) {
    source = rule.values.slice()
  } else if (rule.values !== undefined && rule.values !== null && rule.values !== '') {
    source = [rule.values]
  } else if (rule.value !== undefined && rule.value !== null && rule.value !== '') {
    source = [rule.value]
  } else if (operator === 'BETWEEN' && (rule.min !== undefined || rule.max !== undefined)) {
    source = [rule.min, rule.max]
  } else {
    source = []
  }
  return source.map(value => (value === null || value === undefined ? '' : String(value).trim()))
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
  const dimension = String(
    rule.dimension || rule.key || rule.field || rule.code || rule.dim || ''
  ).trim()
  if (!dimension) {
    return null
  }
  const dim = findDimension(metadata, dimension)
  const rawOperator = String(rule.operator || rule.op || '').trim().toUpperCase()
  const operator = rawOperator || defaultOperatorForDimension(dim)
  const values = extractRuleValues(rule, operator)
  return {
    dimension: dimension,
    operator: operator,
    values: values
  }
}

/**
 * 维度缺省运算符
 */
function defaultOperatorForDimension(dim) {
  if (dim && Array.isArray(dim.operators) && dim.operators.length > 0) {
    return dim.operators[0]
  }
  const type = dim && dim.type
  if (type === 'percent' || type === 'number') {
    return 'LT'
  }
  return 'IN'
}

/**
 * 在 metadata 中查找维度定义
 *
 * @param {object} metadata 归一后的 metadata
 * @param {string} key 维度 key
 * @returns {object|null} 维度
 */
export function findDimension(metadata, key) {
  const dims = (metadata && metadata.conditionDimensions) || []
  return dims.find(item => item && item.key === key) || null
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
      const dim = findDimension(metadata, key)
      const values = Array.isArray(value)
        ? value.map(item => String(item).trim()).filter(item => item !== '')
        : [String(value).trim()].filter(item => item !== '')
      if (!values.length) {
        return
      }
      result.push({
        dimension: key,
        operator: defaultOperatorForDimension(dim),
        values: values
      })
    })
    return result
  }
  return []
}

/**
 * 条件序列化载荷：只保留受控字段并去掉空规则
 *
 * @param {Array<object>} conditions 规则数组
 * @returns {Array<object>} 请求载荷
 */
export function conditionsToPayload(conditions) {
  return (conditions || [])
    .filter(rule => rule && rule.dimension)
    .map(rule => ({
      dimension: String(rule.dimension).trim(),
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
    const dim = findDimension(metadata, rule.dimension)
    const label = dim ? dim.label : rule.dimension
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

/**
 * 版本号比较（数字段逐段比较，非数字段退化为字符串比较）
 *
 * @param {string} left 左值
 * @param {string} right 右值
 * @returns {number} -1/0/1
 */
export function compareVersions(left, right) {
  const normalize = value => String(value || '').trim().replace(/^v/i, '').split(/[.\-+_]/)
  const leftParts = normalize(left)
  const rightParts = normalize(right)
  const length = Math.max(leftParts.length, rightParts.length)
  for (let index = 0; index < length; index += 1) {
    const a = leftParts[index] || '0'
    const b = rightParts[index] || '0'
    const aNumber = /^\d+$/.test(a) ? Number(a) : NaN
    const bNumber = /^\d+$/.test(b) ? Number(b) : NaN
    if (!isNaN(aNumber) && !isNaN(bNumber)) {
      if (aNumber !== bNumber) {
        return aNumber > bNumber ? 1 : -1
      }
      continue
    }
    if (a !== b) {
      return a > b ? 1 : -1
    }
  }
  return 0
}

/**
 * 比较上下文值与阈值
 */
function compareWithType(type, contextText, threshold) {
  if (type === 'version') {
    return compareVersions(contextText, threshold)
  }
  if (type === 'percent' || type === 'number') {
    const a = Number(contextText)
    const b = Number(threshold)
    if (isNaN(a) || isNaN(b)) {
      return NaN
    }
    return a === b ? 0 : (a > b ? 1 : -1)
  }
  return contextText === threshold ? 0 : (contextText > threshold ? 1 : -1)
}

function matchesOperator(operator, type, contextText, values) {
  const cleaned = (values || []).map(value => String(value).trim())
  if (operator === 'IN') {
    return cleaned.includes(contextText)
  }
  if (operator === 'NOT_IN') {
    return cleaned.length > 0 && !cleaned.includes(contextText)
  }
  if (operator === 'BETWEEN') {
    if (cleaned.length < 2 || cleaned[0] === '' || cleaned[1] === '') {
      return false
    }
    const low = compareWithType(type, contextText, cleaned[0])
    const high = compareWithType(type, contextText, cleaned[1])
    if (isNaN(low) || isNaN(high)) {
      return false
    }
    return low >= 0 && high <= 0
  }
  if (cleaned.length === 0 || cleaned[0] === '') {
    return false
  }
  const compared = compareWithType(type, contextText, cleaned[0])
  if (isNaN(compared)) {
    return false
  }
  if (operator === 'EQ') return compared === 0
  if (operator === 'NE') return compared !== 0
  if (operator === 'GTE') return compared >= 0
  if (operator === 'LTE') return compared <= 0
  if (operator === 'GT') return compared > 0
  if (operator === 'LT') return compared < 0
  return false
}

/**
 * 求值单条规则：缺少上下文维度时 fail-closed（不命中条件版本，由默认版本兜底）
 *
 * @param {object} rule 规则
 * @param {object} context 上下文
 * @param {object} metadata 归一后的 metadata
 * @returns {boolean} 是否命中
 */
export function evaluateConditionRule(rule, context, metadata) {
  if (!rule || !rule.dimension) {
    return false
  }
  const dim = findDimension(metadata, rule.dimension)
  const dimensionKey = dim ? dim.key : rule.dimension
  const rawValue = context ? context[dimensionKey] : undefined
  if (Array.isArray(rawValue)) {
    return rawValue.some(value => {
      const text = contextValueToText(value)
      return text !== '' && matchesOperator(rule.operator, dim && dim.type, text, rule.values)
    })
  }
  const contextText = contextValueToText(rawValue)
  if (contextText === '') {
    return false
  }
  return matchesOperator(rule.operator, dim && dim.type, contextText, rule.values)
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
  rules.forEach((rule, index) => {
    const dim = findDimension(metadata, rule && rule.dimension)
    if (!rule || !rule.dimension) {
      errors.push({ index: index, dimension: '', message: '条件维度不能为空' })
      return
    }
    if (!dim) {
      errors.push({
        index: index,
        dimension: rule.dimension,
        message: '条件维度 ' + rule.dimension + ' 不在 metadata 白名单中'
      })
      return
    }
    const allowedOperators = dim.operators || defaultOperatorsForType(dim.type)
    if (!allowedOperators.includes(rule.operator)) {
      errors.push({
        index: index,
        dimension: rule.dimension,
        message: '条件维度 ' + dim.label + ' 不支持运算符 ' + rule.operator
      })
      return
    }
    const values = (rule.values || []).map(value => String(value).trim())
    const valueCount = OPERATOR_VALUE_COUNTS[rule.operator]
    if (valueCount === 1 && (values.length !== 1 || values[0] === '')) {
      errors.push({
        index: index,
        dimension: rule.dimension,
        message: '条件维度 ' + dim.label + ' 需要且仅需要一个取值'
      })
      return
    }
    if (valueCount === -1 && (values.length === 0 || values.some(value => value === ''))) {
      errors.push({
        index: index,
        dimension: rule.dimension,
        message: '条件维度 ' + dim.label + ' 至少需要一个取值'
      })
      return
    }
    if (rule.operator === 'BETWEEN') {
      if (values.length !== 2 || values[0] === '' || values[1] === '') {
        errors.push({
          index: index,
          dimension: rule.dimension,
          message: '条件维度 ' + dim.label + ' 需要填写区间上下限'
        })
        return
      }
    }
    if (rule.operator === 'BETWEEN' || dim.type === 'percent' || dim.type === 'number') {
      const notNumeric = values.some(value => value === '' || isNaN(Number(value)))
      if (notNumeric) {
        errors.push({
          index: index,
          dimension: rule.dimension,
          message: '条件维度 ' + dim.label + ' 取值必须为数字'
        })
        return
      }
      const outOfRange = values.some(value => Number(value) < 0 || Number(value) > 100)
      if (dim.type === 'percent' && outOfRange) {
        errors.push({
          index: index,
          dimension: rule.dimension,
          message: '条件维度 ' + dim.label + ' 比例必须在 0~100 之间'
        })
        return
      }
    }
    if (rule.operator === 'BETWEEN') {
      if (Number(values[0]) > Number(values[1])) {
        errors.push({
          index: index,
          dimension: rule.dimension,
          message: '条件维度 ' + dim.label + ' 区间下限不能大于上限'
        })
        return
      }
    }
    if (dim.type === 'region' && rule.dimension === 'regionCode') {
      const invalidRegion = values.find(value => !/^(\d{2}|\d{6})$/.test(value))
      if (invalidRegion) {
        errors.push({
          index: index,
          dimension: rule.dimension,
          message: 'regionCode 必须为省级行政区划码（如 310000/31）'
        })
        return
      }
    }
    const options = Array.isArray(dim.options) ? dim.options : []
    if (options.length > 0 && ['IN', 'NOT_IN', 'EQ', 'NE'].includes(rule.operator)) {
      const allowedValues = options.map(option => String(option.value))
      const invalid = values.find(value => !allowedValues.includes(value))
      if (invalid) {
        errors.push({
          index: index,
          dimension: rule.dimension,
          message: '条件维度 ' + dim.label + ' 取值 ' + invalid + ' 不在白名单中'
        })
      }
    }
  })
  return errors
}

/**
 * 从预览上下文表单构建上下文对象（空值不传）
 *
 * @param {object} contextForm 上下文表单
 * @returns {object} 上下文
 */
export function buildPreviewContext(contextForm) {
  const context = {}
  Object.keys(contextForm || {}).forEach(key => {
    const value = contextForm[key]
    if (value === null || value === undefined) {
      return
    }
    const text = typeof value === 'string' ? value.trim() : value
    if (text === '') {
      return
    }
    const values = Array.isArray(text) ? text : String(text).split(',')
    if (values.length > 1) {
      context[key] = values.map(item => String(item).trim()).filter(item => item !== '')
    } else {
      context[key] = Array.isArray(text) ? String(text[0]).trim() : text
    }
  })
  return context
}

/**
 * 手机/预览可见性求值：逐组件/条目按条件过滤，未知组件降级忽略
 *
 * @param {object} draft 归一后的草稿
 * @param {object} context 定向上下文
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
    if (!componentVisible) {
      hiddenComponentCount += 1
      return
    }
    const rawItems = component.type === 'SERVICE_NOTICE' ? [] : (component.items || [])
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
  return type === 'SERVICE_GRID' || type === 'SERVICE_BANNER' || type === 'SERVICE_NOTICE'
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
  return {
    dimension: dim ? dim.key : '',
    operator: dim ? defaultOperatorForDimension(dim) : 'IN',
    values: []
  }
}
