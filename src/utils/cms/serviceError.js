/**
 * 服务页错误码与错误信息处理（MKT-CMS-DSN-CR-013 §7 / MKT-CMS-错误码 105024~105030）。
 *
 * 统一约束：
 * - 后端 ApiResponse 为 { code, message, data, traceId, timestamp }；
 * - 前端统一展示 message + data 中的具体字段/条目错误，禁止展示原始堆栈；
 * - 错误码映射给出可操作提示（重载草稿、刷新版本、重新生成 requestId、取消定时等）。
 */

export const SERVICE_ERROR_CODES = {
  105024: {
    name: 'SERVICE_INVALID_ARGUMENT',
    httpStatus: 400,
    title: '配置校验失败',
    hint: '请按错误详情修正对应组件或条目后重试。',
    action: 'edit'
  },
  105025: {
    name: 'SERVICE_PAGE_NOT_FOUND',
    httpStatus: 404,
    title: '服务页尚无当前发布版本',
    hint: '请先保存并发布服务页草稿。',
    action: 'publish'
  },
  105026: {
    name: 'SERVICE_VERSION_CONFLICT',
    httpStatus: 409,
    title: '草稿版本冲突（lockVersion 已变化）',
    hint: '已重新加载最新草稿，请对比后重新保存。',
    action: 'reloadDraft'
  },
  105027: {
    name: 'SERVICE_PUBLISH_CONFLICT',
    httpStatus: 409,
    title: '发布前提冲突（expectedReleaseId 已过期或发布前提变化）',
    hint: '已刷新当前发布版本与草稿，请确认后重新发布。',
    action: 'refreshBeforePublish'
  },
  105028: {
    name: 'SERVICE_IDEMPOTENCY_CONFLICT',
    httpStatus: 409,
    title: '幂等命令冲突（requestId 对应不同命令）',
    hint: '已重新生成 requestId，请确认后重试。',
    action: 'regenerateRequestId'
  },
  105029: {
    name: 'SERVICE_SCHEDULE_CONFLICT',
    httpStatus: 409,
    title: '调度冲突（已存在待生效版本或调度状态不允许）',
    hint: '请先取消定时发布或等待待生效版本结束后再操作。',
    action: 'cancelSchedule'
  },
  105030: {
    name: 'SERVICE_TEMPORARILY_UNAVAILABLE',
    httpStatus: 503,
    title: '服务暂不可用（定向上下文数据源异常）',
    hint: '系统已回退默认版本，请稍后重试。',
    action: 'retry'
  }
}

const SENSITIVE_KEYS = ['stack', 'stackTrace', 'trace', 'traceId', 'timestamp', 'code', 'msg']

/**
 * 清理文本：去除原始堆栈痕迹并限制长度
 *
 * @param {*} value 原始文本
 * @param {number} maxLength 最大长度
 * @returns {string} 安全文本
 */
export function sanitizeErrorText(value, maxLength) {
  if (value === null || value === undefined) {
    return ''
  }
  let text = String(value)
  text = text
    .split(/\r?\n/)
    .filter(line => !/^\s+at\s+/.test(line) && !/^\s*at\s+[\w$.]+\s*\(/.test(line))
    .filter(line => !/^(Caused by:|Suppressed:|at\s)/.test(line.trim()))
    .join('\n')
    .replace(/\s{2,}/g, ' ')
    .trim()
  const limit = maxLength || 500
  if (text.length > limit) {
    text = text.slice(0, limit) + '…'
  }
  return text
}

function parseMaybeJson(value) {
  if (typeof value !== 'string') {
    return value
  }
  const text = value.trim()
  if (!text) return ''
  if ((text.charAt(0) === '{' && text.charAt(text.length - 1) === '}') ||
    (text.charAt(0) === '[' && text.charAt(text.length - 1) === ']')) {
    try {
      return JSON.parse(text)
    } catch (error) {
      return text
    }
  }
  return text
}

function formatEntry(value) {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'object') {
    return sanitizeErrorText(value)
  }
  const entryKey = value.entryKey || value.itemKey
  const path = value.path || value.property
  const field = value.field
  const dimension = value.dimension
  const message = value.message || value.msg || value.reason || value.detail || value.error || ''
  const prefixes = []
  if (entryKey) prefixes.push('条目 ' + entryKey)
  if (path) prefixes.push(path)
  if (field && field !== path) prefixes.push(field)
  if (dimension) prefixes.push('维度 ' + dimension)
  const safeMessage = sanitizeErrorText(message)
  if (safeMessage) {
    return prefixes.length ? prefixes.join(' / ') + '：' + safeMessage : safeMessage
  }
  return formatObject(value)
}

function formatObject(value) {
  const parts = []
  Object.keys(value).forEach(key => {
    if (SENSITIVE_KEYS.includes(key) || key === 'message' || key === 'msg') {
      return
    }
    if (['entryKey', 'field', 'path', 'property', 'reason', 'detail', 'dimension', 'itemKey'].includes(key)) {
      return
    }
    const item = value[key]
    if (item === null || item === undefined || item === '') return
    if (typeof item === 'object') {
      const nested = Array.isArray(item) ? item.map(formatEntry).filter(Boolean).join('；') : formatEntry(item)
      if (nested) {
        parts.push(key + '=' + nested)
      }
    } else {
      parts.push(key + '=' + sanitizeErrorText(item, 200))
    }
  })
  return parts.join('，')
}

/**
 * 提取 data 中的具体错误信息（禁止堆栈）
 *
 * @param {*} rawData 错误响应 data
 * @returns {Array<string>} 错误明细行
 */
export function extractErrorDetails(rawData) {
  const data = parseMaybeJson(rawData)
  if (data === null || data === undefined || data === '') {
    return []
  }
  if (typeof data === 'string') {
    const text = sanitizeErrorText(data)
    return text ? [text] : []
  }
  if (Array.isArray(data)) {
    return data.map(formatEntry).filter(Boolean).slice(0, 12)
  }
  if (typeof data === 'object') {
    const details = []
    if (typeof data.message === 'string' && data.message.trim()) {
      details.push(sanitizeErrorText(data.message))
    }
    if (typeof data.detail === 'string' && data.detail.trim() && !details.includes(sanitizeErrorText(data.detail))) {
      details.push(sanitizeErrorText(data.detail))
    }
    const list = data.errors || data.details || data.fieldErrors || data.violations || data.items
    if (Array.isArray(list)) {
      list.forEach(item => {
        const text = formatEntry(item)
        if (text) details.push(text)
      })
    }
    if (!details.length) {
      const isSingleEntry = data.entryKey || data.itemKey || data.field || data.path || data.reason || data.dimension
      const single = isSingleEntry ? formatEntry(data) : ''
      if (single) {
        details.push(single)
      } else {
        const generic = formatObject(data)
        if (generic) details.push(generic)
      }
    }
    const seen = {}
    return details.filter(item => {
      if (!item || seen[item]) return false
      seen[item] = true
      return true
    }).slice(0, 12)
  }
  return [sanitizeErrorText(data)]
}

/**
 * 提取后端错误响应体
 */
export function extractErrorPayload(error) {
  if (!error) return {}
  if (error.response && error.response.data) {
    const responseData = parseMaybeJson(error.response.data)
    if (responseData && typeof responseData === 'object') {
      return responseData
    }
    if (typeof responseData === 'string' && responseData) {
      return { message: responseData }
    }
  }
  if (error.data && typeof error.data === 'object') {
    return error.data
  }
  if (typeof error === 'object') {
    return error
  }
  return {}
}

/**
 * 提取错误码（兼容数字/字符串与 HTTP 响应体）
 *
 * @param {*} error 错误
 * @returns {number|null} 错误码
 */
export function extractServiceErrorCode(error) {
  const payload = extractErrorPayload(error)
  const candidates = [
    payload.code,
    payload.errorCode,
    error && error.code,
    error && error.response && error.response.status
  ]
  for (let index = 0; index < candidates.length; index += 1) {
    const value = candidates[index]
    if (value === null || value === undefined || value === '') continue
    const code = Number(value)
    if (!isNaN(code) && SERVICE_ERROR_CODES[code]) {
      return code
    }
  }
  return null
}

/**
 * 将错误归一为可展示结构
 *
 * @param {*} error 捕获到的错误
 * @param {string} fallbackMessage 兜底提示
 * @returns {object} 归一错误信息
 */
export function resolveServiceError(error, fallbackMessage) {
  const payload = extractErrorPayload(error)
  const code = extractServiceErrorCode(error)
  const definition = code ? SERVICE_ERROR_CODES[code] : null
  const hasBackendPayload = !!(
    (error && error.response && error.response.data) ||
    (error && error.data && (typeof error.data === 'object' || typeof error.data === 'string')) ||
    typeof error === 'string'
  )
  const rawMessage = hasBackendPayload
    ? (payload.message || payload.msg || (typeof error === 'string' ? error : ''))
    : ''
  const backendMessage = sanitizeErrorText(rawMessage)
  const message = backendMessage || fallbackMessage || (definition ? definition.title : '操作失败，请稍后重试')
  const details = extractErrorDetails(payload.data !== undefined ? payload.data : (payload.detail !== undefined ? payload.detail : null))
  const title = definition
    ? definition.title + '（' + code + ' ' + definition.name + '）'
    : (code ? '服务页错误（' + code + '）' : '操作失败')
  const hint = definition ? definition.hint : ''
  const displayLines = []
  if (message) {
    displayLines.push(code ? message + '（错误码 ' + code + '）' : message)
  }
  details.forEach(line => {
    if (line && line !== message && !displayLines.includes(line)) {
      displayLines.push(line)
    }
  })
  if (hint) {
    displayLines.push('处理建议：' + hint)
  }
  return {
    code: code,
    name: definition ? definition.name : null,
    httpStatus: definition ? definition.httpStatus : (error && error.response && error.response.status) || null,
    title: title,
    message: message,
    details: details,
    hint: hint,
    action: definition ? definition.action : 'none',
    displayText: displayLines.join('\n'),
    rawTraceId: payload.traceId || (error && error.traceId) || null
  }
}

/**
 * 错误处理计划（纯函数，页面据此执行动作）
 *
 * @param {*} error 错误
 * @returns {object} 处理计划
 */
export function resolveServiceErrorPlan(error) {
  const resolved = resolveServiceError(error)
  const code = resolved.code
  return {
    code: code,
    action: resolved.action,
    shouldReloadDraft: code === 105026,
    shouldRefreshBeforePublish: code === 105027,
    shouldRegenerateRequestId: code === 105028,
    shouldCancelSchedule: code === 105029,
    shouldRetryLater: code === 105030,
    shouldReloadPage: code === 105025 || code === 105026 || code === 105027 || code === 105029,
    shouldKeepPublishDialog: code === 105026 || code === 105027 || code === 105028 || code === 105029 || code === 105030
  }
}

/**
 * 是否锁冲突 105026
 */
export function isDraftLockConflict(error) {
  return extractServiceErrorCode(error) === 105026
}
