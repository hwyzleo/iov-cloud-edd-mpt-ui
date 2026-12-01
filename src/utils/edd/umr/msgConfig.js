/**
 * EDD-UMR 消息模板 msgConfig 表单工具（EDD-UMR-DSN-CR-003 §5.2）。
 *
 * msgConfig 根字段仅允许 isNotification/isMessage/extras；浏览器侧校验与
 * EDD-UMR MsgConfigValidator 同构，但不能替代后端最终校验。
 */

export const TEMPLATE_TYPE_MP = 'MP'
export const EXTRAS_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/
export const MAX_EXTRAS_KEYS = 32
export const MAX_NAME_LENGTH = 255
export const MAX_CODE_LENGTH = 50
export const MAX_TITLE_LENGTH = 255
export const MAX_CONTENT_LENGTH = 4000
export const MAX_DESCRIPTION_LENGTH = 255

export function emptyMsgConfig() {
  return { isNotification: false, isMessage: false, extras: [] }
}

export function defaultTemplateForm() {
  return {
    id: undefined,
    rowVersion: undefined,
    name: '',
    code: '',
    type: TEMPLATE_TYPE_MP,
    msgTitle: '',
    msgContent: '',
    description: '',
    isNotification: false,
    isMessage: false,
    extras: []
  }
}

/**
 * 标量值转输入框文本。
 */
export function extraValueToText(value) {
  if (value === null) {
    return 'null'
  }
  if (value === undefined) {
    return ''
  }
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return String(value)
}

/**
 * 解析后端 msgConfig（对象或 JSON 字符串）为表单片段。
 * 空值或非法 JSON 返回空配置，不抛出异常。
 */
export function parseMsgConfig(raw) {
  const config = emptyMsgConfig()
  let source = raw
  if (typeof raw === 'string') {
    if (!raw.trim()) {
      return config
    }
    try {
      source = JSON.parse(raw)
    } catch (e) {
      return config
    }
  }
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return config
  }
  config.isNotification = source.isNotification === true
  config.isMessage = source.isMessage === true
  if (source.extras && typeof source.extras === 'object' && !Array.isArray(source.extras)) {
    Object.keys(source.extras).forEach(key => {
      config.extras.push({ key, value: extraValueToText(source.extras[key]) })
    })
  }
  return config
}

/**
 * 输入框文本还原为标量：true/false/null、数字、其余保持字符串。
 */
export function normalizeExtraValue(value) {
  if (typeof value !== 'string') {
    return value
  }
  const text = value.trim()
  if (text === 'true') {
    return true
  }
  if (text === 'false') {
    return false
  }
  if (text === 'null') {
    return null
  }
  if (/^-?\d+(\.\d+)?$/.test(text)) {
    return Number(text)
  }
  return text
}

/**
 * 表单片段构建 msgConfig JSON 字符串；空白键名行忽略。
 */
export function buildMsgConfig(form) {
  const source = form || {}
  const extras = {}
  const rows = Array.isArray(source.extras) ? source.extras : []
  rows.forEach(row => {
    const key = (row.key || '').trim()
    if (!key) {
      return
    }
    extras[key] = normalizeExtraValue(row.value)
  })
  const config = {
    isNotification: source.isNotification === true,
    isMessage: source.isMessage === true
  }
  if (Object.keys(extras).length > 0) {
    config.extras = extras
  }
  return JSON.stringify(config)
}

/**
 * extras 键值行校验。
 */
export function validateExtras(rows) {
  const errors = []
  const list = Array.isArray(rows) ? rows : []
  const seen = {}
  let keyCount = 0
  list.forEach((row, index) => {
    const key = (row.key || '').trim()
    const hasValue = row.value !== undefined && row.value !== null && String(row.value).trim() !== ''
    if (!key) {
      if (hasValue) {
        errors.push(`extras 第 ${index + 1} 行缺少键名`)
      }
      return
    }
    keyCount += 1
    if (!EXTRAS_KEY_PATTERN.test(key)) {
      errors.push(`extras 键名非法: ${key}`)
    }
    if (seen[key]) {
      errors.push(`extras 键名重复: ${key}`)
    }
    seen[key] = true
  })
  if (keyCount > MAX_EXTRAS_KEYS) {
    errors.push(`extras 键数量不能超过 ${MAX_EXTRAS_KEYS}`)
  }
  return errors
}

/**
 * 模板表单校验；返回错误信息数组，空数组表示通过。
 */
export function validateTemplateForm(form) {
  const data = form || {}
  const errors = []
  const name = (data.name || '').trim()
  const code = (data.code || '').trim()
  const msgTitle = (data.msgTitle || '').trim()
  const msgContent = (data.msgContent || '').trim()
  const type = data.type || TEMPLATE_TYPE_MP

  if (!name) {
    errors.push('模板名称不能为空')
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.push(`模板名称不能超过 ${MAX_NAME_LENGTH} 个字符`)
  }
  if (!code) {
    errors.push('模板代码不能为空')
  } else if (code.length > MAX_CODE_LENGTH) {
    errors.push(`模板代码不能超过 ${MAX_CODE_LENGTH} 个字符`)
  }
  if (type !== TEMPLATE_TYPE_MP) {
    errors.push('模板类型仅接受 MP')
  }
  if (msgTitle.length > MAX_TITLE_LENGTH) {
    errors.push(`消息标题不能超过 ${MAX_TITLE_LENGTH} 个字符`)
  }
  if (msgContent.length > MAX_CONTENT_LENGTH) {
    errors.push(`消息内容不能超过 ${MAX_CONTENT_LENGTH} 个字符`)
  }
  if ((data.description || '').length > MAX_DESCRIPTION_LENGTH) {
    errors.push(`备注不能超过 ${MAX_DESCRIPTION_LENGTH} 个字符`)
  }
  if (data.isNotification !== true && data.isMessage !== true) {
    errors.push('通知与消息至少开启一个')
  }
  if (data.isNotification === true && !msgTitle) {
    errors.push('开启通知时消息标题必填')
  }
  if (data.isMessage === true && (!msgTitle || !msgContent)) {
    errors.push('开启消息时消息标题、消息内容必填')
  }
  validateExtras(data.extras).forEach(error => errors.push(error))
  return errors
}

/**
 * 新增/修改提交体；新增时 id/rowVersion 为空，修改时携带乐观锁版本。
 */
export function buildTemplatePayload(form) {
  const data = form || {}
  const payload = {
    name: (data.name || '').trim(),
    code: (data.code || '').trim(),
    type: TEMPLATE_TYPE_MP,
    msgTitle: (data.msgTitle || '').trim(),
    msgContent: (data.msgContent || '').trim(),
    description: (data.description || '').trim(),
    msgConfig: JSON.parse(buildMsgConfig(data))
  }
  if (data.id !== undefined && data.id !== null) {
    payload.id = data.id
  }
  if (data.rowVersion !== undefined && data.rowVersion !== null) {
    payload.rowVersion = data.rowVersion
  }
  return payload
}
