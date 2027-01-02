/**
 * IOV-RSMS 模拟平台页面公共 helper（IOV-RSMS-CR-004 / EDD-MPT-CR-015）
 *
 * 仅纯函数、无第三方依赖，便于 Node 单测直接加载。
 * 约定：
 * - 模拟器离线响应为 HTTP 200 业务态 online=false，不可伪造在线状态、统计或列表数据；
 * - 配置中的期望用户名/期望唯一识别码兜底脱敏，密码/Token 绝不回显明文；
 * - 所有列表、详情、导出字段均做缺失/额外字段容错。
 */

export const SIMULATOR_POLICY_OPTIONS = [
  { value: 'SUCCESS', label: '正常应答' },
  { value: 'ERROR', label: '错误应答' },
  { value: 'VIN_DUPLICATE', label: 'VIN 重复' },
  { value: 'NO_RESPONSE', label: '不应答' },
  { value: 'INVALID_ACK', label: '非法应答' },
  { value: 'DELAY', label: '延迟应答' },
  { value: 'REJECT', label: '拒绝应答' },
  { value: 'RATE_LIMIT', label: '触发限流' },
  { value: 'DISCONNECT', label: '断开连接' },
  { value: 'IGNORE', label: '忽略帧' }
]

export const SIMULATOR_POLICY_MAP = {
  SUCCESS: { label: '正常应答', tagType: 'success' },
  ERROR: { label: '错误应答', tagType: 'danger' },
  VIN_DUPLICATE: { label: 'VIN 重复', tagType: 'warning' },
  NO_RESPONSE: { label: '不应答', tagType: 'info' },
  INVALID_ACK: { label: '非法应答', tagType: 'danger' },
  DELAY: { label: '延迟应答', tagType: 'warning' },
  REJECT: { label: '拒绝应答', tagType: 'danger' },
  RATE_LIMIT: { label: '触发限流', tagType: 'warning' },
  DISCONNECT: { label: '断开连接', tagType: 'danger' },
  IGNORE: { label: '忽略帧', tagType: 'info' }
}

export const SIMULATOR_VALIDATION_STATUS_OPTIONS = [
  { value: 'VALID', label: '校验通过' },
  { value: 'WARNING', label: '校验告警' },
  { value: 'INVALID', label: '校验失败' }
]

export const SIMULATOR_VALIDATION_OPTIONS = SIMULATOR_VALIDATION_STATUS_OPTIONS

export const SIMULATOR_INVALID_FRAME_ACTION_OPTIONS = [
  { value: 'IGNORE', label: '忽略非法帧' },
  { value: 'DISCONNECT', label: '断开连接' }
]

export const SIMULATOR_PROTOCOL_VERSION_OPTIONS = [
  { value: '2016', label: 'GB/T 32960-2016' },
  { value: '2025', label: 'GB/T 32960-2025' }
]

export const SIMULATOR_MESSAGE_TYPE_OPTIONS = [
  { value: '0x01', label: '车辆登入 0x01' },
  { value: '0x02', label: '实时信息上报 0x02' },
  { value: '0x03', label: '补发信息上报 0x03' },
  { value: '0x04', label: '车辆登出 0x04' },
  { value: '0x05', label: '平台登入 0x05' },
  { value: '0x06', label: '平台登出 0x06' },
  { value: '0x07', label: '平台心跳 0x07' },
  { value: '0x08', label: '终端校时 0x08' },
  { value: '0x09', label: '激活 0x09' },
  { value: '0x0A', label: '激活应答 0x0A' },
  { value: '0x0B', label: '密钥交换 0x0B' },
  { value: '0x80', label: '下行查询 0x80' },
  { value: '0x81', label: '下行设置 0x81' },
  { value: '0x82', label: '下行控制 0x82' }
]

export const SIMULATOR_CORE_STAT_FIELDS = [
  'totalReceived',
  'validCount',
  'warningCount',
  'invalidCount',
  'abnormalValueFrames',
  'emptyVinCount',
  'emptyRate',
  'abnormalRate'
]

export const SIMULATOR_FRAME_EXPORT_COLUMNS = [
  { key: 'id', label: '帧ID' },
  { key: 'vin', label: '唯一识别码 / VIN' },
  { key: 'messageType', label: '消息类型', formatter: value => simulatorMessageTypeLabel(value) },
  { key: 'protocolVersion', label: '协议版本', formatter: value => simulatorProtocolVersionLabel(value) },
  { key: 'validationStatus', label: '校验状态', formatter: value => simulatorValidationStatusLabel(value) },
  { key: 'responsePolicy', label: '应答策略', formatter: value => simulatorPolicyLabel(value) },
  { key: 'responseAckCode', label: '应答码', formatter: value => simulatorAckCodeLabel(value) },
  { key: 'responseSent', label: '是否发送', formatter: value => simulatorResponseSentLabel(value) },
  { key: 'sourceIp', label: '来源IP' },
  { key: 'receivedAt', label: '接收时间', formatter: value => formatSimulatorTime(value) },
  { key: 'sessionId', label: '会话ID' },
  { key: 'error', label: '错误信息' }
]

const VALIDATION_ALIASES = {
  VALID: 'VALID',
  PASS: 'VALID',
  PASSED: 'VALID',
  OK: 'VALID',
  WARNING: 'WARNING',
  WARN: 'WARNING',
  INVALID: 'INVALID',
  FAIL: 'INVALID',
  FAILED: 'INVALID',
  ERROR: 'INVALID'
}

const VALIDATION_TAG_TYPES = {
  VALID: 'success',
  WARNING: 'warning',
  INVALID: 'danger'
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key)
}

function trimValue(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

function normalizeBoolFlag(value) {
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === 1 || value === '1') return true
  if (value === 'false' || value === 0 || value === '0') return false
  return undefined
}

/**
 * 解包统一 ApiResponse 信封 { code, message, data }。
 * 兼容已经在调用层解包后的裸数据（含 online 字段）。
 */
export function unwrapSimulatorResponse(response) {
  if (response === null || response === undefined) return response
  if (typeof response !== 'object' || Array.isArray(response)) return response
  const looksEnvelope = hasOwn(response, 'code') || hasOwn(response, 'msg') || hasOwn(response, 'message')
  if (looksEnvelope && hasOwn(response, 'data')) {
    return response.data
  }
  if (hasOwn(response, 'data') &&
      !hasOwn(response, 'online') &&
      !hasOwn(response, 'records') &&
      !hasOwn(response, 'config') &&
      !hasOwn(response, 'stats') &&
      !hasOwn(response, 'frame')) {
    return response.data
  }
  return response
}

/**
 * 在线判断：只认可明确的在线标记，缺失/未知一律视为离线，避免伪造在线数据。
 */
export function isSimulatorOnline(data) {
  if (!data || typeof data !== 'object') return false
  const flag = data.online
  return flag === true || flag === 'true' || flag === 1 || flag === '1'
}

/**
 * 离线提示：优先后端 message，其次统一兜底文案。
 */
export function getSimulatorOfflineMessage(data, fallback) {
  const defaultMessage = fallback === undefined ? '模拟器未运行或不可达' : fallback
  if (!data || typeof data !== 'object') return defaultMessage
  const message = data.message || data.msg
  if (message !== null && message !== undefined && String(message).trim() !== '') {
    return String(message).trim()
  }
  return defaultMessage
}

// ==================== 脱敏与展示 ====================

/**
 * 通用脱敏：保留首尾少量字符，包含 * 的已脱敏值直接透传。
 */
export function maskSimulatorIdentifier(value, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (value === null || value === undefined || value === '') return emptyText
  if (Array.isArray(value)) {
    const list = value
      .map(item => maskSimulatorIdentifier(item, ''))
      .filter(item => item !== '')
    return list.length > 0 ? list.join(', ') : emptyText
  }
  if (typeof value === 'object') {
    const nested = value.masked || value.value || value.code || value.username || ''
    return maskSimulatorIdentifier(nested, emptyText)
  }
  const text = String(value).trim()
  if (!text) return emptyText
  if (text === '未配置' || text === '已配置' || text === '已脱敏') return text
  if (text.indexOf('*') >= 0) return text
  if (text.length <= 2) return '****'
  if (text.length <= 6) return text.slice(0, 1) + '****' + text.slice(-1)
  return text.slice(0, 2) + '****' + text.slice(-2)
}

export function maskSimulatorUsername(session) {
  const source = session || {}
  if (source && typeof source === 'object') {
    const masked = source.usernameMasked
    if (masked !== null && masked !== undefined && masked !== '') {
      return maskSimulatorIdentifier(masked, '-')
    }
    return maskSimulatorIdentifier(source.username, '-')
  }
  return maskSimulatorIdentifier(session, '-')
}

export function maskSimulatorUniqueCode(value) {
  return maskSimulatorIdentifier(value, '-')
}

export function simulatorConfiguredLabel(value) {
  return normalizeBoolFlag(value) === true ? '已配置' : '未配置'
}

export function simulatorEnabledLabel(value) {
  const flag = normalizeBoolFlag(value)
  if (flag === true) return '启用'
  if (flag === false) return '停用'
  return '--'
}

export function formatSimulatorNumber(value, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (value === null || value === undefined || value === '') return emptyText
  return String(value)
}

function safeText(value, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (value === null || value === undefined || value === '') return emptyText
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch (e) {
      return String(value)
    }
  }
  return String(value)
}

/**
 * 配置安全归一化：只透传脱敏后的白名单字段，绝不返回 expectedPassword/token 等敏感值。
 */
export function normalizeSimulatorConfig(config) {
  if (!config || typeof config !== 'object') return null
  return {
    policy: config.policy,
    delayMs: config.delayMs,
    rateLimitMaxPerWindow: config.rateLimitMaxPerWindow,
    rateLimitWindowMs: config.rateLimitWindowMs,
    invalidFrameAction: config.invalidFrameAction,
    host: config.host,
    port: config.port,
    protocolVersion: config.protocolVersion,
    expectedUniqueCodes: maskSimulatorIdentifier(config.expectedUniqueCodes, '未配置'),
    expectedUsername: maskSimulatorIdentifier(config.expectedUsername, '未配置'),
    expectedPasswordConfigured: normalizeBoolFlag(config.expectedPasswordConfigured),
    persistenceEnabled: normalizeBoolFlag(config.persistenceEnabled),
    tablePrefix: config.tablePrefix,
    retentionDays: config.retentionDays
  }
}

/**
 * 配置摘要（安全展示用）：返回 key/value 条目列表，不包含任何密码/Token 字段。
 */
export function buildSimulatorConfigSummary(config) {
  const safe = normalizeSimulatorConfig(config)
  if (!safe) return []
  const passwordCode = safe.expectedPasswordConfigured === true ? 'true' : (safe.expectedPasswordConfigured === false ? 'false' : '')
  const persistenceCode = safe.persistenceEnabled === true ? 'true' : (safe.persistenceEnabled === false ? 'false' : '')
  return [
    { key: 'policy', value: simulatorPolicyLabel(safe.policy), code: normalizeSimulatorPolicyCode(safe.policy) },
    { key: 'delayMs', value: formatSimulatorNumber(safe.delayMs) },
    { key: 'rateLimitMaxPerWindow', value: formatSimulatorNumber(safe.rateLimitMaxPerWindow) },
    { key: 'rateLimitWindowMs', value: formatSimulatorNumber(safe.rateLimitWindowMs) },
    { key: 'invalidFrameAction', value: simulatorInvalidFrameActionLabel(safe.invalidFrameAction), code: normalizeSimulatorInvalidActionCode(safe.invalidFrameAction) },
    { key: 'host', value: safeText(safe.host) },
    { key: 'port', value: formatSimulatorNumber(safe.port) },
    { key: 'protocolVersion', value: simulatorProtocolVersionLabel(safe.protocolVersion), code: safe.protocolVersion || '' },
    { key: 'expectedUniqueCodes', value: safe.expectedUniqueCodes },
    { key: 'expectedUsername', value: safe.expectedUsername },
    { key: 'expectedPasswordConfigured', value: simulatorConfiguredLabel(safe.expectedPasswordConfigured), code: passwordCode },
    { key: 'persistenceEnabled', value: simulatorEnabledLabel(safe.persistenceEnabled), code: persistenceCode },
    { key: 'tablePrefix', value: safeText(safe.tablePrefix) },
    { key: 'retentionDays', value: formatSimulatorNumber(safe.retentionDays) }
  ]
}

// ==================== 响应归一化 ====================

export function normalizeSimulatorStatsData(stats) {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return null
  return Object.assign({}, stats)
}

export function normalizeSimulatorStatus(response) {
  const data = unwrapSimulatorResponse(response)
  if (!data || typeof data !== 'object') {
    return { online: false, message: '模拟器未运行或不可达', config: null, stats: null, checkedAt: '' }
  }
  if (!isSimulatorOnline(data)) {
    return {
      online: false,
      message: getSimulatorOfflineMessage(data),
      config: null,
      stats: null,
      checkedAt: data.checkedAt || ''
    }
  }
  return {
    online: true,
    message: data.message || '',
    config: normalizeSimulatorConfig(data.config),
    stats: normalizeSimulatorStatsData(data.stats),
    checkedAt: data.checkedAt || ''
  }
}

export function normalizeSimulatorStats(response) {
  const data = unwrapSimulatorResponse(response)
  if (!data || typeof data !== 'object') {
    return { online: false, message: '模拟器未运行或不可达', stats: null, checkedAt: '' }
  }
  if (!isSimulatorOnline(data)) {
    return {
      online: false,
      message: getSimulatorOfflineMessage(data),
      stats: null,
      checkedAt: data.checkedAt || ''
    }
  }
  return {
    online: true,
    message: data.message || '',
    stats: normalizeSimulatorStatsData(data.stats),
    checkedAt: data.checkedAt || ''
  }
}

export function normalizeSimulatorConfigResponse(response) {
  const data = unwrapSimulatorResponse(response)
  if (!data || typeof data !== 'object') {
    return { online: false, message: '模拟器未运行或不可达', config: null, updatedBy: '', updatedAt: '' }
  }
  if (!isSimulatorOnline(data)) {
    return {
      online: false,
      message: getSimulatorOfflineMessage(data),
      config: null,
      updatedBy: data.updatedBy || '',
      updatedAt: data.updatedAt || ''
    }
  }
  return {
    online: true,
    message: data.message || '',
    config: normalizeSimulatorConfig(data.config),
    updatedBy: data.updatedBy || '',
    updatedAt: data.updatedAt || ''
  }
}

function toPositiveNumber(value, fallback) {
  if (typeof value === 'number' && !isNaN(value)) return value
  if (typeof value === 'string' && value.trim() !== '' && !isNaN(Number(value))) return Number(value)
  return fallback
}

export function normalizeSimulatorFrameList(response) {
  const data = unwrapSimulatorResponse(response)
  if (!data || typeof data !== 'object') {
    return { online: false, message: '模拟器未运行或不可达', records: [], total: 0, pageNum: 1, pageSize: 20 }
  }
  const pageNum = toPositiveNumber(data.pageNum, 1)
  const pageSize = toPositiveNumber(data.pageSize, 20)
  if (!isSimulatorOnline(data)) {
    return {
      online: false,
      message: getSimulatorOfflineMessage(data),
      records: [],
      total: 0,
      pageNum: pageNum,
      pageSize: pageSize
    }
  }
  const records = Array.isArray(data.records) ? data.records : []
  const total = toPositiveNumber(data.total, records.length)
  return {
    online: true,
    message: data.message || '',
    records: records,
    total: total,
    pageNum: pageNum,
    pageSize: pageSize
  }
}

export const normalizeSimulatorPageResponse = normalizeSimulatorFrameList

export function normalizeSimulatorFrameDetail(response) {
  const data = unwrapSimulatorResponse(response)
  if (!data || typeof data !== 'object') {
    return { online: false, message: '模拟器未运行或不可达', frame: null, notFound: false }
  }
  if (!isSimulatorOnline(data)) {
    return {
      online: false,
      message: getSimulatorOfflineMessage(data),
      frame: null,
      notFound: false
    }
  }
  const frame = data.frame && typeof data.frame === 'object' ? data.frame : null
  const notFound = Boolean(data.notFound) || frame === null
  return {
    online: true,
    message: notFound ? (data.message || '帧记录不存在') : (data.message || ''),
    frame: frame,
    notFound: notFound
  }
}

export function normalizeSimulatorListResult(response) {
  const data = unwrapSimulatorResponse(response)
  if (!data || typeof data !== 'object') {
    return { online: false, message: '模拟器未运行或不可达', records: [] }
  }
  if (!isSimulatorOnline(data)) {
    return {
      online: false,
      message: getSimulatorOfflineMessage(data),
      records: []
    }
  }
  return {
    online: true,
    message: data.message || '',
    records: Array.isArray(data.records) ? data.records : []
  }
}

export const normalizeSimulatorListResponse = normalizeSimulatorListResult

// ==================== 枚举/状态标签 ====================

export function normalizeSimulatorPolicyCode(value) {
  if (value === null || value === undefined || value === '') return ''
  return String(value).trim().toUpperCase()
}

export function simulatorPolicyLabel(value) {
  const code = normalizeSimulatorPolicyCode(value)
  if (!code) return '-'
  return SIMULATOR_POLICY_MAP[code] ? SIMULATOR_POLICY_MAP[code].label : String(value)
}

export function simulatorPolicyTagType(value) {
  const code = normalizeSimulatorPolicyCode(value)
  return (SIMULATOR_POLICY_MAP[code] && SIMULATOR_POLICY_MAP[code].tagType) || 'info'
}

export function normalizeSimulatorValidationCode(value) {
  if (value === null || value === undefined || value === '') return ''
  const code = String(value).trim().toUpperCase()
  return VALIDATION_ALIASES[code] || code
}

export function simulatorValidationStatusLabel(value) {
  const code = normalizeSimulatorValidationCode(value)
  if (!code) return '-'
  if (code === 'VALID') return '校验通过'
  if (code === 'WARNING') return '校验告警'
  if (code === 'INVALID') return '校验失败'
  return String(value)
}

export function simulatorValidationStatusTagType(value) {
  const code = normalizeSimulatorValidationCode(value)
  return VALIDATION_TAG_TYPES[code] || 'info'
}

export function normalizeSimulatorInvalidActionCode(value) {
  if (value === null || value === undefined || value === '') return ''
  return String(value).trim().toUpperCase()
}

export function simulatorInvalidFrameActionLabel(value) {
  const code = normalizeSimulatorInvalidActionCode(value)
  if (!code) return '-'
  if (code === 'IGNORE') return '忽略非法帧'
  if (code === 'DISCONNECT') return '断开连接'
  return String(value)
}

const SIMULATOR_ACK_CODE_MAP = {
  0x01: '成功',
  0x02: '其他错误',
  0x03: 'VIN重复',
  0x04: 'VIN不存在',
  0x05: '验签错误',
  0x06: '数据结构错误',
  0x07: '解密错误',
  0xfe: '命令'
}

function parseSimulatorAckCodeNumber(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') {
    if (!isFinite(value) || Math.floor(value) !== value || value < 0) return null
    return value
  }
  if (typeof value === 'boolean') return null
  if (typeof value !== 'string') return null
  let text = value.trim()
  if (!text) return null
  // 兼容历史旧值，如 "ACK,1"/"ACK,0x01"
  const prefixed = /^ACK\s*,\s*(.+)$/i.exec(text)
  if (prefixed) text = prefixed[1].trim()
  if (!text) return null
  if (/^0x[0-9a-f]+$/i.test(text)) return parseInt(text.slice(2), 16)
  if (/^\d+$/.test(text)) return parseInt(text, 10)
  if (/^[0-9a-f]+$/i.test(text) && /[a-f]/i.test(text)) return parseInt(text, 16)
  return null
}

/**
 * GB/T 32960 表4 AckFlag 友好展示。
 * 已知码返回 "中文 (0xNN)"，未知数字码返回 "0xNN"，空值返回 ''，非数字文本保留原值。
 */
export function simulatorAckCodeLabel(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string' && value.trim() === '') return ''
  const code = parseSimulatorAckCodeNumber(value)
  if (code === null) {
    if (typeof value === 'string') return value.trim()
    return ''
  }
  const hex = '0x' + code.toString(16).toUpperCase().padStart(2, '0')
  const name = SIMULATOR_ACK_CODE_MAP[code]
  return name ? name + ' (' + hex + ')' : hex
}

/**
 * 帧列表「应答策略」列应答码辅助展示：未发送/不应答策略或无应答码时返回 ''。
 */
export function simulatorFrameAckDisplay(row) {
  if (!row || typeof row !== 'object') return ''
  if (normalizeSimulatorPolicyCode(row.responsePolicy) === 'NO_RESPONSE') return ''
  if (normalizeBoolFlag(row.responseSent) === false) return ''
  return simulatorAckCodeLabel(row.responseAckCode)
}

export const simulatorFrameAckLabel = simulatorFrameAckDisplay

export function simulatorResponseSentLabel(value) {
  const flag = normalizeBoolFlag(value)
  if (flag === true) return '已发送'
  if (flag === false) return '未发送'
  return '-'
}

export function simulatorResponseSentTagType(value) {
  const flag = normalizeBoolFlag(value)
  if (flag === true) return 'success'
  if (flag === false) return 'info'
  return 'info'
}

export function simulatorLoggedInLabel(value) {
  const flag = normalizeBoolFlag(value)
  if (flag === true) return '已登录'
  if (flag === false) return '未登录'
  return '-'
}

export function simulatorLoggedInTagType(value) {
  const flag = normalizeBoolFlag(value)
  if (flag === true) return 'success'
  if (flag === false) return 'info'
  return 'info'
}

export function simulatorProtocolVersionLabel(value) {
  if (value === null || value === undefined || value === '') return '-'
  const text = String(value)
  if (text.indexOf('2016') >= 0) return 'GB/T 32960-2016'
  if (text.indexOf('2025') >= 0) return 'GB/T 32960-2025'
  return text
}

function normalizeHexCode(text) {
  const trimmed = String(text).trim()
  if (/^0x[0-9a-fA-F]+$/.test(trimmed)) {
    return '0x' + trimmed.slice(2).toUpperCase().padStart(2, '0')
  }
  if (/^[0-9a-fA-F]{1,2}$/.test(trimmed)) {
    return '0x' + trimmed.toUpperCase().padStart(2, '0')
  }
  return trimmed
}

const SIMULATOR_IDENTIFIER_MESSAGE_ALIASES = {
  VEHICLE_LOGIN: 1,
  REALTIME: 2,
  RESEND: 3,
  VEHICLE_LOGOUT: 4,
  PLATFORM_LOGIN: 5,
  PLATFORM_LOGOUT: 6,
  HEARTBEAT: 7
}

const SIMULATOR_IDENTIFIER_KIND_BY_CODE = {
  1: 'vehicle',
  2: 'vehicle',
  3: 'vehicle',
  4: 'vehicle',
  5: 'platform',
  6: 'platform',
  7: 'platform'
}

const SIMULATOR_IDENTIFIER_LABEL_KEYS = {
  vehicle: 'rsms.simulator.frame.identifierVehicle',
  platform: 'rsms.simulator.frame.identifierPlatform',
  generic: 'rsms.simulator.frame.identifierGeneric'
}

function parseSimulatorMessageTypeCode(value) {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') {
    return isFinite(value) && Math.floor(value) === value && value >= 0 ? value : null
  }
  if (typeof value === 'boolean' || typeof value === 'object') return null
  const text = String(value).trim()
  if (!text) return null
  const upper = text.toUpperCase()
  if (hasOwn(SIMULATOR_IDENTIFIER_MESSAGE_ALIASES, upper)) {
    return SIMULATOR_IDENTIFIER_MESSAGE_ALIASES[upper]
  }
  if (/^0X[0-9A-F]+$/.test(upper)) return parseInt(upper.slice(2), 16)
  if (/^\d+$/.test(text)) return parseInt(text, 10)
  if (/^[0-9A-F]+$/i.test(text) && /[A-F]/i.test(text)) return parseInt(text, 16)
  return null
}

/**
 * 判断帧关联标识属于车辆级（VIN）还是平台级（企业唯一识别码）。
 * GB/T 32960.3-2025 表2：车辆数据使用 VIN，其他/平台级数据使用企业唯一识别码。
 * 消息类型 0x01~0x04 为车辆级，0x05~0x07 为平台级，其他/未知为 generic。
 */
export function simulatorIdentifierKind(messageType) {
  const code = parseSimulatorMessageTypeCode(messageType)
  return (code !== null && SIMULATOR_IDENTIFIER_KIND_BY_CODE[code]) || 'generic'
}

export function simulatorIdentifierRole(messageType) {
  return simulatorIdentifierKind(messageType)
}

export function simulatorIdentifierLabelKey(messageType) {
  return SIMULATOR_IDENTIFIER_LABEL_KEYS[simulatorIdentifierKind(messageType)]
}

export function simulatorMessageTypeLabel(value) {
  if (value === null || value === undefined || value === '') return '-'
  const text = String(value)
  const normalized = normalizeHexCode(text)
  const map = {
    '0x01': '车辆登入 0x01',
    '0x02': '实时信息上报 0x02',
    '0x03': '补发信息上报 0x03',
    '0x04': '车辆登出 0x04',
    '0x05': '平台登入 0x05',
    '0x06': '平台登出 0x06',
    '0x07': '平台心跳 0x07',
    '0x08': '终端校时 0x08',
    '0x09': '激活 0x09',
    '0x0A': '激活应答 0x0A',
    '0x0B': '密钥交换 0x0B',
    '0x80': '下行查询 0x80',
    '0x81': '下行设置 0x81',
    '0x82': '下行控制 0x82'
  }
  if (map[normalized]) return map[normalized]
  const aliases = {
    VEHICLE_LOGIN: '车辆登入 0x01',
    REALTIME: '实时信息上报 0x02',
    RESEND: '补发信息上报 0x03',
    VEHICLE_LOGOUT: '车辆登出 0x04',
    PLATFORM_LOGIN: '平台登入 0x05',
    PLATFORM_LOGOUT: '平台登出 0x06',
    HEARTBEAT: '平台心跳 0x07',
    CLOCK_SYNC: '终端校时 0x08',
    ACTIVATION: '激活 0x09',
    ACTIVATION_ACK: '激活应答 0x0A',
    KEY_EXCHANGE: '密钥交换 0x0B'
  }
  return aliases[text.trim().toUpperCase()] || text
}

// ==================== 时间/统计/格式化 ====================

export function formatSimulatorTime(value, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (value === null || value === undefined || value === '') return emptyText
  let text = String(value).trim()
  if (!text) return emptyText
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) {
    text = text.replace('T', ' ')
    text = text.replace(/\.\d+/, '')
    text = text.replace(/(Z|[+-]\d{2}:?\d{2})$/, '')
  }
  return text
}

export function formatSimulatorStatValue(value, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (value === null || value === undefined || value === '') return emptyText
  if (Array.isArray(value)) {
    if (value.length === 0) return emptyText
    return value.map(item => (item !== null && typeof item === 'object' ? safeText(item) : String(item))).join(', ')
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value)
    if (keys.length === 0) return emptyText
    return keys.map(key => key + ': ' + safeText(value[key])).join('; ')
  }
  return String(value)
}

export function formatSimulatorRate(value, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (value === null || value === undefined || value === '') return emptyText
  const num = Number(value)
  if (isNaN(num)) return String(value)
  const pct = num > 1 ? num : num * 100
  return pct.toFixed(2) + '%'
}

export function buildSimulatorStatCards(stats) {
  const source = stats && typeof stats === 'object' ? stats : {}
  return SIMULATOR_CORE_STAT_FIELDS.map(key => {
    const isRate = key === 'emptyRate' || key === 'abnormalRate'
    return {
      key: key,
      value: isRate
        ? formatSimulatorRate(source[key])
        : formatSimulatorStatValue(source[key])
    }
  })
}

const SIMULATOR_STAT_VALUE_MAX_LENGTH = 300

function truncateStatValue(text) {
  const value = String(text)
  if (value.length <= SIMULATOR_STAT_VALUE_MAX_LENGTH) return value
  return value.slice(0, SIMULATOR_STAT_VALUE_MAX_LENGTH - 1) + '…'
}

function isSimpleDistributionObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = Object.keys(value)
  if (keys.length === 0) return false
  return keys.every(key => {
    const item = value[key]
    return item === null || item === undefined || typeof item !== 'object'
  })
}

export function buildSimulatorExtraStats(stats) {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return []
  const result = []
  Object.keys(stats).forEach(key => {
    if (key === 'latestByVin') return
    if (SIMULATOR_CORE_STAT_FIELDS.indexOf(key) >= 0) return
    const value = stats[key]
    if (Array.isArray(value)) return
    if (value && typeof value === 'object') {
      if (!isSimpleDistributionObject(value)) return
      const text = Object.keys(value)
        .map(itemKey => itemKey + ': ' + safeText(value[itemKey]))
        .join('; ')
      result.push({ key: key, value: truncateStatValue(text) })
      return
    }
    result.push({ key: key, value: truncateStatValue(formatSimulatorStatValue(value)) })
  })
  return result
}

function pickFirstText(source, keys) {
  for (let i = 0; i < keys.length; i++) {
    const value = source[keys[i]]
    if (value !== null && value !== undefined && String(value).trim() !== '') {
      return String(value).trim()
    }
  }
  return ''
}

function parseLooseObject(value) {
  if (!value) return null
  if (typeof value === 'object') return value
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return null
    if (/^[\[{]/.test(text)) {
      try {
        return JSON.parse(text)
      } catch (e) {
        return null
      }
    }
    // 逗号分隔的 VIN 列表等非结构化字符串不展示为最新车辆状态
    return null
  }
  return null
}

/**
 * 归一化 stats.latestByVin 为页面小表格列表，兼容数组/单对象/JSON 字符串/空值。
 */
export function buildSimulatorLatestByVinList(stats) {
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return []
  const raw = parseLooseObject(stats.latestByVin)
  if (!raw) return []
  let items = []
  if (Array.isArray(raw)) {
    items = raw
  } else if (raw && typeof raw === 'object') {
    const signalKeys = ['vin', 'lastSamplingTime', 'lastReceivedAt', 'messageType', 'protocolVersion', 'validationStatus', 'parsedFields']
    const hasSignal = signalKeys.some(key => hasOwn(raw, key))
    if (hasSignal) {
      items = [raw]
    } else {
      items = Object.keys(raw).map(key => {
        const item = raw[key]
        if (!item || typeof item !== 'object' || Array.isArray(item)) return null
        if (!hasOwn(item, 'vin')) return Object.assign({ vin: key }, item)
        return item
      }).filter(Boolean)
    }
  }
  return items.map(item => {
    if (!item || typeof item !== 'object') return null
    const parsedFields = parseLooseObject(item.parsedFields)
    const samplingTimeRaw = pickFirstText(item, ['lastSamplingTime', 'samplingTime']) ||
      (parsedFields ? pickFirstText(parsedFields, ['samplingTime']) : '')
    const receivedRaw = pickFirstText(item, ['lastReceivedAt', 'receivedAt'])
    return {
      vin: pickFirstText(item, ['vin']),
      lastSamplingTime: formatSimulatorTime(samplingTimeRaw, ''),
      lastReceivedAt: formatSimulatorTime(receivedRaw, ''),
      messageType: pickFirstText(item, ['messageType', 'lastMessageType']),
      protocolVersion: pickFirstText(item, ['protocolVersion']),
      validationStatus: pickFirstText(item, ['validationStatus'])
    }
  }).filter(item => item !== null && Object.keys(item).some(key => item[key] !== ''))
}

export function formatSimulatorJson(value, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (value === null || value === undefined || value === '') return emptyText
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return emptyText
    try {
      return JSON.stringify(JSON.parse(text), null, 2)
    } catch (e) {
      return value
    }
  }
  try {
    return JSON.stringify(value, null, 2)
  } catch (e) {
    return String(value)
  }
}

export function formatSimulatorIssues(issues, fallback) {
  const emptyText = fallback === undefined ? '-' : fallback
  if (issues === null || issues === undefined || issues === '') return emptyText
  if (Array.isArray(issues)) {
    if (issues.length === 0) return emptyText
    return issues.map((item, index) => {
      let text
      if (item === null || item === undefined) text = '-'
      else if (typeof item === 'string') text = item
      else if (typeof item === 'object') {
        try {
          text = JSON.stringify(item)
        } catch (e) {
          text = String(item)
        }
      } else text = String(item)
      return (index + 1) + '. ' + text
    }).join('\n')
  }
  if (typeof issues === 'string') {
    const text = issues.trim()
    if (!text) return emptyText
    if (/^[\[{]/.test(text)) return formatSimulatorJson(text, emptyText)
    return issues
  }
  return formatSimulatorJson(issues, emptyText)
}

export function buildSimulatorFrameDetailDisplay(frame) {
  const source = frame && typeof frame === 'object' ? frame : {}
  return {
    id: safeText(source.id),
    sessionId: safeText(source.sessionId),
    sourceIp: safeText(source.sourceIp),
    protocolVersion: simulatorProtocolVersionLabel(source.protocolVersion),
    vin: safeText(source.vin),
    messageType: simulatorMessageTypeLabel(source.messageType),
    commandFlag: safeText(source.commandFlag),
    ackFlag: safeText(source.ackFlag),
    encryptionMethod: safeText(source.encryptionMethod),
    validationStatus: simulatorValidationStatusLabel(source.validationStatus),
    receivedAt: formatSimulatorTime(source.receivedAt),
    rawHex: safeText(source.rawHex),
    rawBase64: safeText(source.rawBase64),
    parsedFieldsText: formatSimulatorJson(source.parsedFields),
    validationIssuesText: formatSimulatorIssues(source.validationIssues),
    responsePolicy: simulatorPolicyLabel(source.responsePolicy),
    responseAckCode: simulatorAckCodeLabel(source.responseAckCode) || '-',
    responseSent: simulatorResponseSentLabel(source.responseSent),
    error: safeText(source.error)
  }
}

export const normalizeSimulatorFrameDisplay = buildSimulatorFrameDetailDisplay

// ==================== 查询参数清理 ====================

export function cleanSimulatorParams(params) {
  const out = {}
  if (!params || typeof params !== 'object') return out
  Object.keys(params).forEach(key => {
    const value = params[key]
    if (value === undefined || value === null) return
    if (typeof value === 'string' && value.trim() === '') return
    if (Array.isArray(value) && value.length === 0) return
    out[key] = value
  })
  return out
}

export function toSimulatorWallClockIso(value) {
  if (value === null || value === undefined || value === '') return undefined
  if (Array.isArray(value)) return value.map(item => toSimulatorWallClockIso(item))
  const text = String(value).trim()
  if (!text) return undefined
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(text)) {
    return text.length === 16 ? text + ':00' : text
  }
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(text)) {
    const iso = text.replace(' ', 'T')
    return iso.length === 16 ? iso + ':00' : iso
  }
  return text
}

function pickTimeRange(query) {
  const source = query && typeof query === 'object' ? query : {}
  let startTime = source.startTime
  let endTime = source.endTime
  if (Array.isArray(source.timeRange) && source.timeRange.length === 2) {
    startTime = source.timeRange[0]
    endTime = source.timeRange[1]
  }
  return {
    startTime: toSimulatorWallClockIso(startTime),
    endTime: toSimulatorWallClockIso(endTime)
  }
}

export function cleanSimulatorFrameQuery(query) {
  const source = query && typeof query === 'object' ? query : {}
  const time = pickTimeRange(source)
  return cleanSimulatorParams({
    pageNum: source.pageNum,
    pageSize: source.pageSize,
    vin: trimValue(source.vin),
    messageType: trimValue(source.messageType),
    protocolVersion: trimValue(source.protocolVersion),
    validationStatus: trimValue(source.validationStatus),
    sourceIp: trimValue(source.sourceIp),
    startTime: time.startTime,
    endTime: time.endTime
  })
}

export function buildSimulatorExportQuery(filter) {
  const full = cleanSimulatorFrameQuery(filter)
  const allowed = ['vin', 'messageType', 'validationStatus', 'protocolVersion', 'sourceIp', 'startTime', 'endTime']
  const out = {}
  allowed.forEach(key => {
    if (hasOwn(full, key)) out[key] = full[key]
  })
  return out
}

export function buildSimulatorCheckResultQuery(filter) {
  const source = filter && typeof filter === 'object' ? filter : {}
  return cleanSimulatorParams({
    vin: trimValue(source.vin),
    validationStatus: trimValue(source.validationStatus),
    messageType: trimValue(source.messageType)
  })
}

export const cleanSimulatorCheckResultQuery = buildSimulatorCheckResultQuery

export function cleanSimulatorFilterParams(params, allowedKeys) {
  const cleaned = cleanSimulatorParams(params)
  if (!Array.isArray(allowedKeys)) return cleaned
  const out = {}
  allowedKeys.forEach(key => {
    if (hasOwn(cleaned, key)) out[key] = cleaned[key]
  })
  return out
}

// ==================== 策略表单 ====================

export function buildSimulatorConfigForm(config) {
  const source = config && typeof config === 'object' ? config : {}
  const toNonNegativeNumber = value => {
    if (value === null || value === undefined || value === '') return 0
    const num = Number(value)
    return isNaN(num) ? 0 : num
  }
  return {
    policy: source.policy !== undefined && source.policy !== null && source.policy !== ''
      ? String(source.policy)
      : 'SUCCESS',
    delayMs: toNonNegativeNumber(source.delayMs),
    rateLimitMaxPerWindow: toNonNegativeNumber(source.rateLimitMaxPerWindow),
    rateLimitWindowMs: toNonNegativeNumber(source.rateLimitWindowMs),
    invalidFrameAction: source.invalidFrameAction !== undefined && source.invalidFrameAction !== null && source.invalidFrameAction !== ''
      ? String(source.invalidFrameAction)
      : 'IGNORE'
  }
}

export function buildSimulatorConfigPayload(form) {
  const source = form || {}
  const toNumber = value => {
    if (value === null || value === undefined || value === '') return null
    const num = Number(value)
    return isNaN(num) ? value : num
  }
  return {
    policy: trimValue(source.policy),
    delayMs: toNumber(source.delayMs),
    rateLimitMaxPerWindow: toNumber(source.rateLimitMaxPerWindow),
    rateLimitWindowMs: toNumber(source.rateLimitWindowMs),
    invalidFrameAction: trimValue(source.invalidFrameAction)
  }
}

function isNonNegativeInteger(value) {
  if (value === null || value === undefined || value === '') return false
  const num = Number(value)
  return !isNaN(num) && isFinite(num) && num >= 0 && Math.floor(num) === num
}

/**
 * 策略表单校验：返回空字符串表示通过，否则返回 i18n key 后缀。
 */
export function validateSimulatorConfigForm(form) {
  const source = form || {}
  const policy = trimValue(source.policy).toUpperCase()
  if (!policy) return 'policyRequired'
  if (!SIMULATOR_POLICY_MAP[policy]) return 'policyInvalid'
  if (!isNonNegativeInteger(source.delayMs)) return 'delayMsInvalid'
  if (!isNonNegativeInteger(source.rateLimitMaxPerWindow)) return 'rateLimitMaxInvalid'
  if (!isNonNegativeInteger(source.rateLimitWindowMs)) return 'rateLimitWindowInvalid'
  const action = trimValue(source.invalidFrameAction).toUpperCase()
  if (!action) return 'invalidFrameActionRequired'
  if (action !== 'IGNORE' && action !== 'DISCONNECT') return 'invalidFrameActionInvalid'
  return ''
}

// ==================== CSV 导出 ====================

function csvCell(value) {
  if (value === null || value === undefined) return ''
  let text
  if (typeof value === 'object') {
    try {
      text = JSON.stringify(value)
    } catch (e) {
      text = String(value)
    }
  } else {
    text = String(value)
  }
  if (/[",\r\n]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"'
  }
  return text
}

export function toSimulatorCsv(columns, rows) {
  const cols = Array.isArray(columns) ? columns : []
  const list = Array.isArray(rows) ? rows : []
  const lines = []
  lines.push(cols.map(col => csvCell(col.label || col.key)).join(','))
  list.forEach(row => {
    const values = cols.map(col => {
      const raw = row ? row[col.key] : ''
      const value = typeof col.formatter === 'function' ? col.formatter(raw, row) : raw
      return csvCell(value)
    })
    lines.push(values.join(','))
  })
  return '\ufeff' + lines.join('\r\n')
}

export function simulatorCsvFileName(prefix) {
  const pad = n => (n < 10 ? '0' + n : '' + n)
  const now = new Date()
  const stamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) +
    pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds())
  return (prefix || 'rsms_simulator_frames') + '_' + stamp + '.csv'
}

export function buildSimulatorFramesCsv(rows, columns) {
  return toSimulatorCsv(Array.isArray(columns) ? columns : SIMULATOR_FRAME_EXPORT_COLUMNS, rows)
}
