/**
 * IOV-RSMS 国地标监管页面公共 helper（IOV-RSMS-CR-001 / EDD-MPT-CR-014）
 *
 * 仅纯函数，便于 Node 单测直接加载（不含 Vue / DOM 依赖）。
 * 约定：
 * - 后端统一响应信封 { code, message, data }，分页 data 兼容 records/total、items/total、
 *   list/total、rows/total、content/total，或直接返回数组；
 * - 后端返回的凭据仅允许展示 credentialConfigured / 已脱敏值，不展示明文；
 * - 检测报告报告类型明确区分 INTERNAL / PLATFORM_JOINT / THIRD_PARTY，
 *   INTERNAL 不得显示为「主管方认证通过」。
 */

export const RSMS_API_PREFIX = '/iov-rsms/api/mpt/rsms/v1'

export const ENABLED_OPTIONS = [
  { value: true, label: '启用' },
  { value: false, label: '停用' }
]

// 后端 PlatformAccessStatus / VehicleAccessStatus：PENDING / APPROVED / SUSPENDED / REVOKED
export const ACCESS_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待准入' },
  { value: 'APPROVED', label: '已准入' },
  { value: 'SUSPENDED', label: '已暂停' },
  { value: 'REVOKED', label: '已撤销' }
]

// 服务端平台（监管平台）类型：1 国标 / 2 地标 / 3 企标
export const SERVER_PLATFORM_TYPE_OPTIONS = [
  { value: 1, label: '国标' },
  { value: 2, label: '地标' },
  { value: 3, label: '企标' }
]

export const SERVER_PLATFORM_TYPE_MAP = {
  '1': { label: '国标', tagType: 'primary' },
  '2': { label: '地标', tagType: 'info' },
  '3': { label: '企标', tagType: 'warning' },
  NATIONAL: { label: '国标', tagType: 'primary' },
  LOCAL: { label: '地标', tagType: 'info' },
  ENTERPRISE: { label: '企标', tagType: 'warning' }
}

// 后端 PlatformType（1 国标 / 2 地标 / 3 企标）统一别名，避免两套平台类型枚举漂移
export const PLATFORM_TYPE_OPTIONS = SERVER_PLATFORM_TYPE_OPTIONS
export const PLATFORM_TYPE_MAP = SERVER_PLATFORM_TYPE_MAP

// 服务端平台运行状态
export const RUN_STATE_OPTIONS = [
  { value: 'ONLINE', label: '在线' },
  { value: 'OFFLINE', label: '离线' },
  { value: 'DISCONNECTED', label: '断开' },
  { value: 'UNKNOWN', label: '未知' }
]

export const RUN_STATE_MAP = {
  ONLINE: { label: '在线', tagType: 'success' },
  OFFLINE: { label: '离线', tagType: 'info' },
  DISCONNECTED: { label: '断开', tagType: 'danger' },
  UNKNOWN: { label: '未知', tagType: 'info' }
}

// 客户端平台加密方式：1 不加密 / 2 RSA / 3 AES / 4 SM2 / 5 SM4
export const ENCRYPT_TYPE_OPTIONS = [
  { value: 1, label: '不加密' },
  { value: 2, label: 'RSA' },
  { value: 3, label: 'AES' },
  { value: 4, label: 'SM2' },
  { value: 5, label: 'SM4' }
]

export const ENCRYPT_TYPE_MAP = {
  '1': { label: '不加密', tagType: 'info' },
  '2': { label: 'RSA', tagType: 'primary' },
  '3': { label: 'AES', tagType: 'success' },
  '4': { label: 'SM2', tagType: 'warning' },
  '5': { label: 'SM4', tagType: 'warning' }
}

// 客户端平台会话状态
export const SESSION_STATE_OPTIONS = [
  { value: 'DISCONNECTED', label: '未连接' },
  { value: 'CONNECTING', label: '连接中' },
  { value: 'LOGGED_IN', label: '已登录' },
  { value: 'LOGGED_OUT', label: '已登出' },
  { value: 'FAILED', label: '失败' },
  { value: 'UNKNOWN', label: '未知' }
]

export const SESSION_STATE_MAP = {
  DISCONNECTED: { label: '未连接', tagType: 'info' },
  CONNECTING: { label: '连接中', tagType: 'warning' },
  LOGGED_IN: { label: '已登录', tagType: 'success' },
  LOGGED_OUT: { label: '已登出', tagType: 'info' },
  FAILED: { label: '失败', tagType: 'danger' },
  UNKNOWN: { label: '未知', tagType: 'info' }
}

// 下行命令状态
export const COMMAND_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待发送' },
  { value: 'SENT', label: '已发送' },
  { value: 'ACKED', label: '已确认' },
  { value: 'FAILED', label: '失败' },
  { value: 'UNKNOWN', label: '未知' }
]

export const COMMAND_STATUS_MAP = {
  PENDING: { label: '待发送', tagType: 'info' },
  SENT: { label: '已发送', tagType: 'primary' },
  ACKED: { label: '已确认', tagType: 'success' },
  FAILED: { label: '失败', tagType: 'danger' },
  UNKNOWN: { label: '未知', tagType: 'info' }
}

// 下行命令类型（后端 ClientCommandType）
export const COMMAND_TYPE_OPTIONS = [
  { value: 'LOGIN', label: '登录' },
  { value: 'LOGOUT', label: '登出' },
  { value: 'SYNC_PLATFORM', label: '同步平台' },
  { value: 'SYNC_VEHICLE', label: '同步车辆' },
  { value: 'QUERY', label: '查询' },
  { value: 'SETTING', label: '设置' },
  { value: 'CONTROL', label: '控制' },
  { value: 'HEARTBEAT', label: '心跳' },
  { value: 'ACTIVATION_ACK', label: '激活应答' },
  { value: 'KEY_EXCHANGE', label: '密钥交换' }
]

export const COMMAND_TYPE_MAP = {
  LOGIN: '登录',
  LOGOUT: '登出',
  SYNC_PLATFORM: '同步平台',
  SYNC_VEHICLE: '同步车辆',
  QUERY: '查询',
  SETTING: '设置',
  CONTROL: '控制',
  HEARTBEAT: '心跳',
  ACTIVATION_ACK: '激活应答',
  KEY_EXCHANGE: '密钥交换'
}

export const LOGIN_RESULT_MAP = {
  '1': { label: '成功', tagType: 'success' },
  '0': { label: '失败', tagType: 'danger' },
  SUCCESS: { label: '成功', tagType: 'success' },
  FAILED: { label: '失败', tagType: 'danger' },
  FAILURE: { label: '失败', tagType: 'danger' }
}

export const PROTOCOL_VERSION_OPTIONS = [
  { value: '2016', label: 'GB/T 32960-2016' },
  { value: '2025', label: 'GB/T 32960-2025' }
]

// 车辆准入状态（后端 VehicleAccessStatus）
export const VEHICLE_ACCESS_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待准入' },
  { value: 'APPROVED', label: '已准入' },
  { value: 'SUSPENDED', label: '已暂停' },
  { value: 'REVOKED', label: '已撤销' }
]

// 车辆上报状态（后端 VehicleReportStatus）
export const REPORT_STATUS_OPTIONS = [
  { value: 'NEVER', label: '从未上报' },
  { value: 'ONLINE', label: '正常上报' },
  { value: 'OFFLINE', label: '车辆离线' },
  { value: 'ABNORMAL', label: '上报异常' }
]

// 动力类型：与后端 VehicleAppService.POWER_TYPES 枚举保持一致
export const POWER_TYPE_OPTIONS = [
  { value: 'PURE_ELECTRIC', label: '纯电动', labelKey: 'rsms.vehicle.powerTypePureElectric' },
  { value: 'PLUG_IN_HYBRID', label: '插电混动', labelKey: 'rsms.vehicle.powerTypePlugInHybrid' },
  { value: 'FUEL_CELL', label: '燃料电池', labelKey: 'rsms.vehicle.powerTypeFuelCell' },
  { value: 'HYBRID', label: '混动', labelKey: 'rsms.vehicle.powerTypeHybrid' },
  { value: 'OTHER', label: '其他', labelKey: 'rsms.vehicle.powerTypeOther' }
]

const POWER_TYPE_VALUES = POWER_TYPE_OPTIONS.map(item => item.value)
const POWER_TYPE_ALIASES = {
  BEV: 'PURE_ELECTRIC',
  PHEV: 'PLUG_IN_HYBRID',
  FCEV: 'FUEL_CELL'
}

/**
 * 归一化动力类型：兼容历史别名（BEV/PHEV/FCEV，不区分大小写），
 * 标准枚举值规范为大写；未知非空值保留原样，由前端校验或后端拒绝。
 */
export function normalizePowerTypeValue(value) {
  const text = trimText(value)
  if (!text) return ''
  const upper = text.toUpperCase()
  if (POWER_TYPE_ALIASES[upper]) return POWER_TYPE_ALIASES[upper]
  if (POWER_TYPE_VALUES.indexOf(upper) >= 0) return upper
  return text
}

export function isPowerTypeValid(value) {
  const normalized = normalizePowerTypeValue(value)
  return normalized === '' || POWER_TYPE_VALUES.indexOf(normalized) >= 0
}

export function powerTypeLabel(value, translate) {
  const normalized = normalizePowerTypeValue(value)
  if (!normalized) return '--'
  const matched = POWER_TYPE_OPTIONS.find(item => item.value === normalized)
  if (!matched) return normalized
  if (typeof translate === 'function') {
    const translated = translate(matched.labelKey)
    if (translated && translated !== matched.labelKey) return translated
  }
  return matched.label
}

export const MESSAGE_TYPE_OPTIONS = [
  { value: '0x01', label: '车辆登入 0x01' },
  { value: '0x02', label: '实时信息上报 0x02' },
  { value: '0x03', label: '补发信息上报 0x03' },
  { value: '0x04', label: '车辆登出 0x04' },
  { value: '0x05', label: '平台登入 0x05' },
  { value: '0x06', label: '平台登出 0x06' },
  { value: '0x07', label: '心跳 0x07' },
  { value: '0x08', label: '终端校时 0x08' },
  { value: '0x09', label: '激活 0x09' },
  { value: '0x0A', label: '激活应答 0x0A' },
  { value: '0x0B', label: '密钥交换 0x0B' },
  { value: '0x80', label: '下行查询 0x80' },
  { value: '0x81', label: '下行设置 0x81' },
  { value: '0x82', label: '下行控制 0x82' }
]

// 逐目标投递状态（后端 DeliveryStatus）
export const DELIVERY_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待发送' },
  { value: 'SENDING', label: '发送中' },
  { value: 'SENT', label: '已发送' },
  { value: 'ACKED', label: '已确认' },
  { value: 'REJECTED', label: '已拒绝' },
  { value: 'FAILED', label: '发送失败' },
  { value: 'UNKNOWN', label: '未知' }
]

// 报警类型（后端 AlarmType）
export const ALARM_TYPE_OPTIONS = [
  { value: 'HIGHEST_LEVEL', label: '最高级别报警' },
  { value: 'GENERAL_FLAG', label: '通用报警标志' },
  { value: 'THERMAL_EVENT', label: '热事件报警' },
  { value: 'FAULT_LIST', label: '故障列表报警' },
  { value: 'LOW_VOLTAGE_MONITORING', label: '低压监测报警' }
]

export const ALARM_TYPE_MAP = {
  HIGHEST_LEVEL: { label: '最高级别报警', tagType: 'danger' },
  GENERAL_FLAG: { label: '通用报警标志', tagType: 'warning' },
  THERMAL_EVENT: { label: '热事件报警', tagType: 'danger' },
  FAULT_LIST: { label: '故障列表报警', tagType: 'warning' },
  LOW_VOLTAGE_MONITORING: { label: '低压监测报警', tagType: 'info' }
}

// 消息校验状态（后端 ValidationStatus；ingestion 与模拟器实际产生 VALID/WARNING/INVALID）
export const VALIDATION_STATUS_OPTIONS = [
  { value: 'VALID', label: '校验通过' },
  { value: 'WARNING', label: '校验告警' },
  { value: 'INVALID', label: '校验失败' }
]

export const VALIDATION_STATUS_MAP = {
  VALID: { label: '校验通过', tagType: 'success' },
  WARNING: { label: '校验告警', tagType: 'warning' },
  INVALID: { label: '校验失败', tagType: 'danger' }
}

export const ALARM_LEVEL_OPTIONS = [
  { value: 1, label: '一级报警' },
  { value: 2, label: '二级报警' },
  { value: 3, label: '三级报警' },
  { value: 4, label: '四级报警' }
]

export const HANDLED_OPTIONS = [
  { value: true, label: '已处理' },
  { value: false, label: '未处理' }
]

// 补报任务状态（后端 ResendTaskStatus）
export const RESEND_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待执行' },
  { value: 'RUNNING', label: '执行中' },
  { value: 'COMPLETED', label: '已完成' },
  { value: 'PARTIAL_SUCCESS', label: '部分成功' },
  { value: 'FAILED', label: '失败' },
  { value: 'NO_RESENDABLE', label: '无可补报' }
]

// 补报明细状态（后端 ResendItemStatus）
export const RESEND_ITEM_STATUS_OPTIONS = [
  { value: 'PENDING', label: '待发送' },
  { value: 'SENT', label: '已发送' },
  { value: 'ACKED', label: '已确认' },
  { value: 'REJECTED', label: '已拒绝' },
  { value: 'FAILED', label: '失败' },
  { value: 'UNKNOWN', label: '未知' },
  { value: 'NOT_RESENDABLE', label: '不可补范围' }
]

export const REPORT_TYPE_OPTIONS = [
  { value: 'INTERNAL', label: '内部测试' },
  { value: 'PLATFORM_JOINT', label: '平台联合测试' },
  { value: 'THIRD_PARTY', label: '第三方检测' }
]

export const REPORT_TYPE_MAP = {
  INTERNAL: { label: '内部测试', tagType: 'info', description: '仅企业内部测试，不代表主管方认证通过' },
  PLATFORM_JOINT: { label: '平台联合测试', tagType: 'warning', description: '与监管平台联合测试，不等同于第三方认证' },
  THIRD_PARTY: { label: '第三方检测', tagType: 'success', description: '由具备资质的第三方检测机构出具' }
}

export const REPORT_RESULT_OPTIONS = [
  { value: 'PASS', label: '通过' },
  { value: 'FAIL', label: '不通过' },
  { value: 'PARTIAL', label: '部分通过' },
  { value: 'PENDING', label: '待检测' }
]

export const FIELD_SOURCE_LABELS = {
  RAW: '原始值',
  DERIVED: '业务衍生值'
}

// ==================== 响应/分页兼容 ====================

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key)
}

/**
 * 解包统一 ApiResponse 信封 { code, message, data } / { code, msg, data }。
 * 兼容已经在调用层解包后的裸数据。
 */
export function unwrapApiData(response) {
  if (response === null || response === undefined) return response
  if (typeof response !== 'object') return response
  if (Array.isArray(response)) return response
  const envelopeKeys = ['code', 'msg', 'message']
  const looksEnvelope = envelopeKeys.some(key => hasOwn(response, key))
  if (looksEnvelope && hasOwn(response, 'data')) {
    return response.data
  }
  if (looksEnvelope && (response.data === undefined)) {
    return response.data === undefined ? undefined : response.data
  }
  if (hasOwn(response, 'data') &&
      !hasOwn(response, 'records') && !hasOwn(response, 'items') &&
      !hasOwn(response, 'rows') && !hasOwn(response, 'list') && !hasOwn(response, 'content')) {
    return response.data
  }
  return response
}

function pickList(data) {
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return []
  const keys = ['records', 'items', 'rows', 'list', 'content']
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i]
    if (Array.isArray(data[key])) return data[key]
  }
  return []
}

/**
 * 归一化分页响应：始终返回 { records, total }。
 * 兼容 { code, message, data: { records, total } }、{ data: { items, total } }、
 * { rows, total } 以及裸数组。
 */
export function normalizePageResponse(response) {
  const data = unwrapApiData(response)
  if (data === null || data === undefined) {
    return { records: [], total: 0 }
  }
  if (Array.isArray(data)) {
    return { records: data, total: data.length }
  }
  const records = pickList(data)
  let total = records.length
  const totalKeys = ['total', 'totalCount', 'totalElements', 'count']
  for (let i = 0; i < totalKeys.length; i += 1) {
    const key = totalKeys[i]
    if (typeof data[key] === 'number' && !isNaN(data[key])) {
      total = data[key]
      break
    } else if (typeof data[key] === 'string' && data[key] !== '' && !isNaN(Number(data[key]))) {
      total = Number(data[key])
      break
    }
  }
  return { records: records, total: total }
}

/**
 * 归一化非分页列表/导出响应（导出接口返回列表 JSON）。
 */
export function normalizeListResponse(response) {
  const data = unwrapApiData(response)
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') return pickList(data)
  return []
}

/**
 * 清理查询参数：移除 undefined / null / 空字符串，保留 false 与 0。
 */
export function cleanQueryParams(params) {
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

// ==================== 时间处理 ====================

/**
 * 墙钟字符串转为 ISO-8601 无时区字符串（yyyy-MM-ddTHH:mm:ss）。
 * 保留后端/选择器墙钟语义，不做本地时区偏移换算。
 */
export function toWallClockIso(value) {
  if (value === null || value === undefined || value === '') return undefined
  if (Array.isArray(value)) {
    return value.map(item => toWallClockIso(item))
  }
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

/**
 * 时间值转为后端 Instant 可解析的 ISO-8601 绝对时刻（UTC，带 Z）。
 * - 空值返回 undefined；
 * - 已带时区（Z / ±HH:MM）的值规范为带 T 的 ISO 形式；
 * - 无时区的墙钟字符串按浏览器本地时间解释后转 UTC ISO；
 * - 非法输入保留原字符串或返回 undefined，避免抛异常。
 */
export function toInstantIso(value) {
  if (value === null || value === undefined || value === '') return undefined
  if (Array.isArray(value)) {
    return value.map(item => toInstantIso(item))
  }
  const text = String(value).trim()
  if (!text) return undefined
  const zoned = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})$/i.exec(text)
  if (zoned) {
    const time = zoned[2].length === 5 ? zoned[2] + ':00' : zoned[2]
    const zone = zoned[3].toUpperCase() === 'Z' ? 'Z' : zoned[3]
    return zoned[1] + 'T' + time + zone
  }
  const local = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(text)
  if (!local) return text
  const year = Number(local[1])
  const month = Number(local[2])
  const day = Number(local[3])
  const hour = Number(local[4])
  const minute = Number(local[5])
  const second = local[6] === undefined ? 0 : Number(local[6])
  const date = new Date(year, month - 1, day, hour, minute, second)
  if (isNaN(date.getTime()) ||
      date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day ||
      date.getHours() !== hour || date.getMinutes() !== minute || date.getSeconds() !== second) {
    return text
  }
  return date.toISOString()
}

/**
 * 将 el-date-picker 的 [start, end] 范围写入 query 的 startKey/endKey。
 * 后端查询参数按 java.time.Instant 解析，统一输出 ISO-8601 Instant。
 */
export function applyTimeRange(query, range, startKey, endKey) {
  if (!query) return query
  if (Array.isArray(range) && range.length === 2) {
    query[startKey] = toInstantIso(range[0])
    query[endKey] = toInstantIso(range[1])
  } else {
    query[startKey] = undefined
    query[endKey] = undefined
  }
  return query
}

// ==================== 枚举文案 ====================

const ACCESS_STATUS_VALUES = ['PENDING', 'APPROVED', 'SUSPENDED', 'REVOKED']

export function normalizeAccessStatusValue(value) {
  return trimText(value).toUpperCase()
}

export function isAccessStatusValid(value) {
  const normalized = normalizeAccessStatusValue(value)
  return normalized === '' || ACCESS_STATUS_VALUES.indexOf(normalized) >= 0
}

function mapLabel(map, value, fallback) {
  if (value === null || value === undefined || value === '') return fallback || '--'
  const key = String(value)
  if (map[key]) return map[key].label || map[key]
  return key
}

export function platformTypeLabel(value) {
  return mapLabel(PLATFORM_TYPE_MAP, value)
}

export function serverPlatformTypeLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  return mapLabel(SERVER_PLATFORM_TYPE_MAP, value)
}

export function serverPlatformTypeTagType(value) {
  if (value === null || value === undefined || value === '') return 'info'
  return (SERVER_PLATFORM_TYPE_MAP[String(value)] || {}).tagType || 'info'
}

export function runStateLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  return mapLabel(RUN_STATE_MAP, value)
}

export function runStateTagType(value) {
  return (RUN_STATE_MAP[String(value)] || {}).tagType || 'info'
}

export function encryptTypeLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  return mapLabel(ENCRYPT_TYPE_MAP, value)
}

export function encryptTypeTagType(value) {
  return (ENCRYPT_TYPE_MAP[String(value)] || {}).tagType || 'info'
}

export function sessionStateLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  return mapLabel(SESSION_STATE_MAP, value)
}

export function sessionStateTagType(value) {
  return (SESSION_STATE_MAP[String(value)] || {}).tagType || 'info'
}

export function commandStatusLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  return mapLabel(COMMAND_STATUS_MAP, value)
}

export function commandStatusTagType(value) {
  return (COMMAND_STATUS_MAP[String(value)] || {}).tagType || 'info'
}

export function commandTypeLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const key = String(value)
  return COMMAND_TYPE_MAP[key] || key
}

export function loginResultLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const key = String(value)
  const item = LOGIN_RESULT_MAP[key] || LOGIN_RESULT_MAP[key.toUpperCase()]
  return item ? item.label : key
}

export function loginResultTagType(value) {
  if (value === null || value === undefined || value === '') return 'info'
  const key = String(value)
  const item = LOGIN_RESULT_MAP[key] || LOGIN_RESULT_MAP[key.toUpperCase()]
  return item ? item.tagType : 'info'
}

/**
 * 客户端平台实例（target）展示：优先 uniqueCode（企业唯一识别码），
 * 附带 clientPlatformCode / serverPlatformCode，兼容旧 targetId。
 */
export function targetDisplay(target) {
  if (target === null || target === undefined || target === '') return '--'
  if (typeof target === 'string' || typeof target === 'number') return String(target)
  const uniqueCode = trimText(target.uniqueCode)
  const clientCode = trimText(target.clientPlatformCode || target.code)
  const platformCode = trimText(target.serverPlatformCode)
  const platformName = trimText(target.serverPlatformName)
  const id = target.clientPlatformId !== undefined && target.clientPlatformId !== null
    ? String(target.clientPlatformId)
    : (target.targetId !== undefined && target.targetId !== null ? String(target.targetId) : '')
  const main = uniqueCode || clientCode || id || trimText(target.targetName || target.name) || '--'
  const extra = []
  if (uniqueCode && clientCode && clientCode !== uniqueCode) extra.push(clientCode)
  if (platformCode) extra.push(platformCode)
  else if (platformName) extra.push(platformName)
  if (extra.length > 0) return main + ' (' + extra.join(' / ') + ')'
  return main
}

/**
 * 判断车辆行是否缺少目标平台信息（需要按 VIN 调详情补充）。
 * 行本身已带 targets / clientPlatformIds（或可直接展示的目标编码）时无需额外请求。
 */
export function vehicleRowNeedsTargetDetail(row) {
  if (!row || typeof row !== 'object') return false
  const targets = row.targets || row.targetAssociations || row.vehicleTargets
  if (Array.isArray(targets) && targets.length > 0) return false
  if (trimText(row.clientPlatformCodes)) return false
  if (trimText(row.uniqueCode) || trimText(row.clientPlatformCode)) return false
  const ids = row.clientPlatformIds || row.targetIds
  if (Array.isArray(ids) && ids.length > 0) return false
  return true
}

function targetIdString(target) {
  if (target === null || target === undefined || target === '') return ''
  if (typeof target === 'string' || typeof target === 'number') return String(target)
  if (typeof target === 'object') {
    const id = target.clientPlatformId !== undefined && target.clientPlatformId !== null
      ? target.clientPlatformId
      : (target.targetId !== undefined && target.targetId !== null ? target.targetId : target.id)
    if (id !== undefined && id !== null && id !== '') return String(id)
  }
  return ''
}

function pickDetailTargets(detail) {
  if (!detail || typeof detail !== 'object') return []
  const keys = ['targets', 'targetAssociations', 'vehicleTargets']
  for (let i = 0; i < keys.length; i += 1) {
    const value = detail[keys[i]]
    if (Array.isArray(value)) return value
  }
  return []
}

/**
 * 提取车辆行用于列表展示的目标列表（targets 优先，其次目标 ID 列表）。
 * 纯函数，不修改入参。
 */
export function vehicleRowTargets(row) {
  if (!row || typeof row !== 'object') return []
  const targets = row.targets || row.targetAssociations || row.vehicleTargets
  if (Array.isArray(targets) && targets.length > 0) return targets
  const ids = row.clientPlatformIds || row.targetIds
  if (Array.isArray(ids) && ids.length > 0) return ids
  return []
}

/**
 * 车辆列表行 + 详情（targets / clientPlatformIds / targetIds）合并出目标摘要。
 * - 纯函数：返回新对象，不修改 row / detail；
 * - 行本身已有 targets 或 clientPlatformIds 时不覆盖；
 * - detail 缺失或异常字段时原样返回行字段，不抛错；
 * - 所有 ID 保持字符串，避免 Long 精度丢失。
 */
export function mergeVehicleTargetSummary(row, detail) {
  const base = row && typeof row === 'object' ? Object.assign({}, row) : {}
  if (!vehicleRowNeedsTargetDetail(base)) return base
  if (!detail || typeof detail !== 'object') return base
  const detailTargets = pickDetailTargets(detail)
  const detailIds = normalizeIdList(detail.clientPlatformIds)
  const detailTargetIds = normalizeIdList(detail.targetIds)
  if (detailTargets.length > 0) {
    base.targets = detailTargets.slice()
    const derivedIds = detailTargets.map(targetIdString).filter(id => id !== '')
    const ids = detailIds.length > 0 ? detailIds : derivedIds
    if (ids.length > 0) base.clientPlatformIds = ids.slice()
    const targetIds = detailTargetIds.length > 0 ? detailTargetIds : ids
    if (targetIds.length > 0) base.targetIds = targetIds.slice()
  } else {
    if (detailIds.length > 0) {
      base.clientPlatformIds = detailIds.slice()
      base.targetIds = (detailTargetIds.length > 0 ? detailTargetIds : detailIds).slice()
    } else if (detailTargetIds.length > 0) {
      base.targetIds = detailTargetIds.slice()
    }
  }
  const passthroughKeys = ['clientPlatformCodes', 'clientPlatformCode', 'uniqueCode']
  passthroughKeys.forEach(key => {
    if (base[key] === undefined || base[key] === null || base[key] === '') {
      const value = detail[key]
      if (value !== undefined && value !== null && value !== '') base[key] = value
    }
  })
  return base
}

/**
 * 车辆列表「目标客户端平台」列展示文本（与页面 clientPlatformsText 等价）。
 * resolver 可选：用于把目标 ID 映射为展示对象/文本。
 */
export function vehicleClientPlatformsText(row, resolver) {
  if (!row) return '--'
  const formatTarget = item => {
    if (typeof resolver === 'function') {
      const resolved = resolver(item)
      if (resolved !== undefined && resolved !== null && resolved !== '') {
        return typeof resolved === 'string' ? resolved : targetDisplay(resolved)
      }
    }
    return targetDisplay(item)
  }
  const targets = row.targets || row.targetAssociations || row.vehicleTargets
  if (Array.isArray(targets) && targets.length > 0) {
    return targets.map(formatTarget).join('；')
  }
  if (row.clientPlatformCodes) return String(row.clientPlatformCodes)
  if (row.uniqueCode || row.clientPlatformCode || row.clientPlatformId) return targetDisplay(row)
  const ids = row.clientPlatformIds || row.targetIds
  if (Array.isArray(ids) && ids.length > 0) {
    return ids.map(formatTarget).join('；')
  }
  return '--'
}

export const platformTargetDisplay = targetDisplay
export const targetLabel = targetDisplay

function hasDisplayValue(value) {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim() !== ''
  return true
}

function messageDeliveryRecordTime(record) {
  if (!record || typeof record !== 'object') return NaN
  const values = [record.sentTime, record.ackTime, record.sendTime, record.confirmTime]
  let latest = NaN
  values.forEach(value => {
    if (value === null || value === undefined || value === '') return
    let ms = NaN
    if (typeof value === 'number') {
      ms = value
    } else {
      const text = String(value).trim()
      if (!text) return
      ms = Date.parse(text.indexOf('T') >= 0 ? text : text.replace(' ', 'T'))
      if (isNaN(ms)) ms = Date.parse(text)
    }
    if (!isNaN(ms) && (isNaN(latest) || ms > latest)) latest = ms
  })
  return latest
}

function isLaterDelivery(candidate, current) {
  const candidateTime = messageDeliveryRecordTime(candidate)
  const currentTime = messageDeliveryRecordTime(current)
  if (!isNaN(candidateTime) && !isNaN(currentTime)) return candidateTime >= currentTime
  if (!isNaN(candidateTime)) return true
  if (!isNaN(currentTime)) return false
  return true
}

function messageDeliveryTargetKey(record, index) {
  const clientPlatformId = trimText(record.clientPlatformId)
  if (clientPlatformId) return 'client:' + clientPlatformId
  const targetId = trimText(record.targetId)
  if (targetId) return 'target:' + targetId
  const code = trimText(record.uniqueCode) || trimText(record.clientPlatformCode)
  if (code) return 'code:' + code
  return 'record:' + index
}

function normalizeMessageTarget(target) {
  const normalized = Object.assign({}, target)
  normalized.deliveryStatus = target.deliveryStatus || target.status
  return normalized
}

/**
 * 归一化国标消息行的目标平台列表（纯函数，不修改入参）。
 * 优先 row.targets，其次按目标去重合并 row.deliveries / row.deliveryRecords，
 * 最后用行本身的单目标字段兜底。
 */
export function messageTargetList(row) {
  if (!row || typeof row !== 'object') return []
  if (Array.isArray(row.targets)) {
    const targets = row.targets
      .filter(item => item && typeof item === 'object' && !Array.isArray(item))
      .map(normalizeMessageTarget)
    if (targets.length > 0) return targets
  }
  let deliverySource = []
  if (Array.isArray(row.deliveries) && row.deliveries.length > 0) {
    deliverySource = row.deliveries
  } else if (Array.isArray(row.deliveryRecords) && row.deliveryRecords.length > 0) {
    deliverySource = row.deliveryRecords
  }
  const deliveries = deliverySource.filter(item => item && typeof item === 'object' && !Array.isArray(item))
  if (deliveries.length > 0) {
    const groups = []
    const indexByKey = {}
    deliveries.forEach((delivery, index) => {
      const record = normalizeMessageTarget(delivery)
      const key = messageDeliveryTargetKey(record, index)
      if (indexByKey[key] === undefined) {
        indexByKey[key] = groups.length
        groups.push({ key: key, records: [record] })
      } else {
        groups[indexByKey[key]].records.push(record)
      }
    })
    return groups.map(group => {
      let latest = group.records[0]
      for (let i = 1; i < group.records.length; i += 1) {
        if (isLaterDelivery(group.records[i], latest)) latest = group.records[i]
      }
      const merged = Object.assign({}, latest)
      group.records.forEach(record => {
        Object.keys(record).forEach(key => {
          if (key === 'deliveryStatus') return
          if (!hasDisplayValue(merged[key]) && hasDisplayValue(record[key])) {
            merged[key] = record[key]
          }
        })
      })
      merged.deliveryStatus = latest.deliveryStatus || latest.status || merged.deliveryStatus
      return merged
    })
  }
  const hasRowTarget = hasDisplayValue(row.clientPlatformId) || hasDisplayValue(row.uniqueCode) ||
    hasDisplayValue(row.clientPlatformCode) || hasDisplayValue(row.targetId)
  if (hasRowTarget) {
    return [{
      targetId: row.targetId,
      clientPlatformId: row.clientPlatformId,
      clientPlatformCode: row.clientPlatformCode,
      uniqueCode: row.uniqueCode,
      serverPlatformCode: row.serverPlatformCode,
      serverPlatformName: row.serverPlatformName,
      targetName: row.targetName,
      deliveryStatus: row.deliveryStatus || row.status
    }]
  }
  return []
}

export function messageTargetText(target) {
  return targetDisplay(target)
}

export function messageTargetsText(row, emptyText) {
  const fallback = emptyText === undefined ? '未转发' : emptyText
  const targets = messageTargetList(row)
  if (targets.length === 0) return fallback
  return targets.map(messageTargetText).join('；')
}

function formatMessageAckCode(value) {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'number' && !isNaN(value)) {
    const code = Math.abs(Math.trunc(value))
    return '0x' + code.toString(16).toUpperCase().padStart(2, '0')
  }
  const text = String(value).trim()
  if (!text) return ''
  return normalizeHexCode(text)
}

export function messageTargetTooltip(row) {
  const targets = messageTargetList(row)
  if (targets.length === 0) return ''
  return targets.map(target => {
    const status = target.deliveryStatus || target.status
    const parts = [messageTargetText(target) + ' ' + deliveryStatusLabel(status)]
    const ackCode = formatMessageAckCode(target.ackCode)
    if (ackCode) parts.push('应答码 ' + ackCode)
    const errorMessage = trimText(target.errorMessage)
    if (errorMessage) parts.push('错误：' + errorMessage)
    return parts.join(' ')
  }).join('；')
}

export function messageDeliveryStatus(row) {
  if (!row || typeof row !== 'object') return null
  if (hasDisplayValue(row.deliveryStatus)) return trimText(row.deliveryStatus)
  const targets = messageTargetList(row)
  if (targets.length === 0) return null
  const statuses = targets.map(target => trimText(target.deliveryStatus || target.status).toUpperCase())
  if (statuses.every(status => status === 'ACKED')) return 'ACKED'
  const priority = ['FAILED', 'REJECTED', 'SENT', 'SENDING', 'PENDING']
  for (let i = 0; i < priority.length; i += 1) {
    if (statuses.indexOf(priority[i]) >= 0) return priority[i]
  }
  return 'UNKNOWN'
}

export function messageTargetsStatusText(row) {
  const targets = messageTargetList(row)
  if (targets.length === 0) return '未转发'
  return targets.map(target => {
    const status = target.deliveryStatus || target.status
    return messageTargetText(target) + '：' + deliveryStatusLabel(status)
  }).join('；')
}

// ==================== 报警字段兼容 ====================

export function alarmOccurredTime(row) {
  if (!row || typeof row !== 'object') return null
  return row.occurredTime || row.occurTime || null
}

export function alarmClearedTime(row) {
  if (!row || typeof row !== 'object') return null
  return row.clearedTime || row.clearTime || null
}

export function alarmRowId(row) {
  if (!row || typeof row !== 'object') return ''
  return trimText(row.alarmId) || trimText(row.id)
}

/**
 * 归一化协议版本：与后端 ProtocolVersion.fromCode 一致，
 * 兼容 2025.x / 2016.x 后缀（.0/.2/.3/.4）及枚举名 V2025/V2016。
 */
export function normalizeProtocolVersion(value) {
  const text = trimText(value)
  if (!text) return ''
  let normalized = text
  if (/\.(0|2|3|4)$/.test(normalized)) normalized = normalized.slice(0, 4)
  const upper = normalized.toUpperCase()
  if (upper === 'V2016' || normalized === '2016') return '2016'
  if (upper === 'V2025' || normalized === '2025') return '2025'
  return text
}

export function isProtocolVersionValid(value) {
  const normalized = normalizeProtocolVersion(value)
  return normalized === '2016' || normalized === '2025'
}

export function protocolVersionLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const text = String(value)
  if (text.indexOf('2016') >= 0) return 'GB/T 32960-2016'
  if (text.indexOf('2025') >= 0) return 'GB/T 32960-2025'
  return text
}

export const protocolLabel = protocolVersionLabel

const ACCESS_STATUS_MAP = {
  PENDING: { label: '待准入', tagType: 'warning' },
  APPROVED: { label: '已准入', tagType: 'success' },
  SUSPENDED: { label: '已暂停', tagType: 'warning' },
  REVOKED: { label: '已撤销', tagType: 'danger' }
}

export function accessStatusLabel(value) {
  return mapLabel(ACCESS_STATUS_MAP, value)
}

export function accessStatusTagType(value) {
  return (ACCESS_STATUS_MAP[String(value)] || {}).tagType || 'info'
}

export function enabledLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  if (value === true || value === 'true' || value === 1 || value === '1') return '启用'
  return '停用'
}

const REPORT_STATUS_MAP = {
  NEVER: { label: '从未上报', tagType: 'warning' },
  ONLINE: { label: '正常上报', tagType: 'success' },
  OFFLINE: { label: '车辆离线', tagType: 'info' },
  ABNORMAL: { label: '上报异常', tagType: 'danger' }
}

export function reportStatusLabel(value) {
  return mapLabel(REPORT_STATUS_MAP, value)
}

export function reportStatusTagType(value) {
  return (REPORT_STATUS_MAP[String(value)] || {}).tagType || 'info'
}

export function messageTypeLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const text = String(value)
  const normalized = normalizeHexCode(text)
  const map = {
    '0x01': '车辆登入 0x01',
    '0x02': '实时信息上报 0x02',
    '0x03': '补发信息上报 0x03',
    '0x04': '车辆登出 0x04',
    '0x05': '平台登入 0x05',
    '0x06': '平台登出 0x06',
    '0x07': '心跳 0x07',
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
    HEARTBEAT: '心跳 0x07',
    CLOCK_SYNC: '终端校时 0x08',
    ACTIVATION: '激活 0x09',
    ACTIVATION_ACK: '激活应答 0x0A',
    KEY_EXCHANGE: '密钥交换 0x0B'
  }
  return aliases[text.toUpperCase()] || text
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

const DELIVERY_STATUS_MAP = {
  PENDING: { label: '待发送', tagType: 'info' },
  SENDING: { label: '发送中', tagType: 'warning' },
  SENT: { label: '已发送', tagType: 'primary' },
  ACKED: { label: '已确认', tagType: 'success' },
  REJECTED: { label: '已拒绝', tagType: 'danger' },
  FAILED: { label: '发送失败', tagType: 'danger' },
  UNKNOWN: { label: '未知', tagType: 'info' }
}

export function deliveryStatusLabel(value) {
  return mapLabel(DELIVERY_STATUS_MAP, value)
}

export function deliveryStatusTagType(value) {
  return (DELIVERY_STATUS_MAP[String(value)] || {}).tagType || 'info'
}

export function alarmTypeLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const key = String(value)
  return (ALARM_TYPE_MAP[key] || {}).label || key
}

export function alarmTypeTagType(value) {
  return (ALARM_TYPE_MAP[String(value)] || {}).tagType || 'info'
}

export function validationStatusLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const key = String(value)
  return (VALIDATION_STATUS_MAP[key] || {}).label || key
}

export function validationStatusTagType(value) {
  return (VALIDATION_STATUS_MAP[String(value)] || {}).tagType || 'info'
}

export function alarmLevelLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const text = String(value)
  const map = {
    '1': '一级报警',
    '2': '二级报警',
    '3': '三级报警',
    '4': '四级报警',
    LEVEL_1: '一级报警',
    LEVEL_2: '二级报警',
    LEVEL_3: '三级报警',
    LEVEL_4: '四级报警'
  }
  return map[text] || map[text.toUpperCase()] || text
}

export function alarmLevelTagType(value) {
  const map = { '1': 'info', '2': 'warning', '3': 'danger', '4': 'danger' }
  const key = String(value).replace('LEVEL_', '')
  return map[key] || 'warning'
}

export function handledLabel(value) {
  if (value === true || value === 'true' || value === 1 || value === '1') return '已处理'
  if (value === false || value === 'false' || value === 0 || value === '0') return '未处理'
  return value === null || value === undefined || value === '' ? '--' : String(value)
}

const RESEND_STATUS_MAP = {
  PENDING: { label: '待执行', tagType: 'info' },
  RUNNING: { label: '执行中', tagType: 'warning' },
  COMPLETED: { label: '已完成', tagType: 'success' },
  PARTIAL_SUCCESS: { label: '部分成功', tagType: 'warning' },
  FAILED: { label: '失败', tagType: 'danger' },
  NO_RESENDABLE: { label: '无可补报', tagType: 'info' }
}

export function resendStatusLabel(value) {
  return mapLabel(RESEND_STATUS_MAP, value)
}

export function resendStatusTagType(value) {
  return (RESEND_STATUS_MAP[String(value)] || {}).tagType || 'info'
}

const RESEND_ITEM_STATUS_MAP = {
  PENDING: { label: '待发送', tagType: 'info' },
  SENT: { label: '已发送', tagType: 'primary' },
  ACKED: { label: '已确认', tagType: 'success' },
  REJECTED: { label: '已拒绝', tagType: 'danger' },
  FAILED: { label: '失败', tagType: 'danger' },
  UNKNOWN: { label: '未知', tagType: 'info' },
  NOT_RESENDABLE: { label: '不可补范围', tagType: 'warning' }
}

export function resendItemResultLabel(value) {
  return mapLabel(RESEND_ITEM_STATUS_MAP, value)
}

export function resendItemResultTagType(value) {
  return (RESEND_ITEM_STATUS_MAP[String(value)] || {}).tagType || 'info'
}

export function reportTypeLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const item = REPORT_TYPE_MAP[String(value)]
  return item ? item.label : String(value)
}

export function reportTypeTagType(value) {
  const item = REPORT_TYPE_MAP[String(value)]
  return item ? item.tagType : 'info'
}

export function reportTypeDescription(value) {
  const item = REPORT_TYPE_MAP[String(value)]
  return item ? item.description : ''
}

/**
 * 是否可作为「主管方认证通过」展示：仅第三方检测通过可视为外部认证通过，
 * 内部测试（INTERNAL）绝不能显示为主管方认证通过。
 */
export function isAuthorityCertifiedPass(row) {
  if (!row) return false
  return row.reportType === 'THIRD_PARTY' && String(row.result).toUpperCase() === 'PASS'
}

export function reportResultLabel(value) {
  const map = {
    PASS: '通过',
    FAIL: '不通过',
    PARTIAL: '部分通过',
    PENDING: '待检测'
  }
  return mapLabel(map, value)
}

export function reportResultTagType(value) {
  const map = { PASS: 'success', FAIL: 'danger', PARTIAL: 'warning', PENDING: 'info' }
  return map[String(value)] || 'info'
}

export function fieldSourceLabel(value) {
  if (value === null || value === undefined || value === '') return '原始值'
  return FIELD_SOURCE_LABELS[String(value).toUpperCase()] || String(value)
}

export function fieldSourceTagType(value) {
  return String(value || '').toUpperCase() === 'DERIVED' ? 'warning' : 'info'
}

// ==================== 凭据脱敏 ====================

/**
 * 通用脱敏：保留首尾少量字符，其余替换为 ****。
 */
export function maskSensitiveValue(value) {
  if (value === null || value === undefined || value === '') return '未配置'
  const text = String(value)
  if (text.indexOf('*') >= 0) return text
  if (text.length <= 2) return '****'
  if (text.length <= 6) return text.slice(0, 1) + '****' + text.slice(-1)
  return text.slice(0, 2) + '****' + text.slice(-2)
}

export function isCredentialConfigured(row) {
  if (!row) return false
  if (typeof row.credentialConfigured === 'boolean') return row.credentialConfigured
  if (row.credentialConfigured === 'true' || row.credentialConfigured === 1 || row.credentialConfigured === '1') return true
  if (row.credentialConfigured === 'false' || row.credentialConfigured === 0 || row.credentialConfigured === '0') return false
  return Boolean(row.credentialMasked || row.credentialRef)
}

/**
 * 凭据展示：绝不回显明文。
 * - 优先展示后端已返回的脱敏值（含 * 时直接展示，不含 * 时再次脱敏）；
 * - 否则根据 credentialConfigured 展示「已配置（已脱敏）」/「未配置」。
 */
export function credentialDisplay(row) {
  if (!row) return '未配置'
  const masked = row.credentialMasked || row.maskedCredential
  if (masked) return maskSensitiveValue(masked)
  const ref = row.credentialRef
  if (ref && String(ref).indexOf('*') >= 0) return String(ref)
  if (isCredentialConfigured(row)) return '已配置（已脱敏）'
  return '未配置'
}

function normalizeBooleanishFlag(value) {
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === 1 || value === '1') return true
  if (value === 'false' || value === 0 || value === '0') return false
  return undefined
}

/**
 * 客户端平台密钥配置状态：只读 encryptKeyConfigured/encryptKeyMasked，绝不回显 encryptKey 明文。
 */
export function isEncryptKeyConfigured(row) {
  if (!row) return false
  const flag = normalizeBooleanishFlag(row.encryptKeyConfigured)
  if (flag !== undefined) return flag
  return Boolean(row.encryptKeyMasked)
}

export function encryptKeyDisplay(row) {
  if (!row) return '未配置'
  if (row.encryptKeyMasked) return maskSensitiveValue(row.encryptKeyMasked)
  if (isEncryptKeyConfigured(row)) return '已配置（已脱敏）'
  return '未配置'
}

/**
 * 客户端平台账号密码配置状态：只读 passwordConfigured/passwordMasked，绝不回显 password 明文。
 */
export function isAccountPasswordConfigured(account) {
  if (!account) return false
  const flag = normalizeBooleanishFlag(account.passwordConfigured)
  if (flag !== undefined) return flag
  return Boolean(account.passwordMasked || account.password)
}

export function accountPasswordDisplay(account) {
  if (!account) return '未配置'
  if (account.passwordMasked) return maskSensitiveValue(account.passwordMasked)
  if (isAccountPasswordConfigured(account)) return '已配置（已脱敏）'
  return '未配置'
}

export function usernameDisplay(row) {
  if (!row) return '--'
  const masked = row.usernameMasked
  if (masked) return maskSensitiveValue(masked)
  const username = row.username
  if (username === null || username === undefined || username === '') return '--'
  if (String(username).indexOf('*') >= 0) return String(username)
  return maskSensitiveValue(username)
}

/**
 * 平台表单 -> 提交 payload。
 * 编辑时 credentialRef 留空不提交，避免覆盖既有凭据；从不提交响应侧的 credentialConfigured。
 */
function normalizeNumberValue(value) {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'number') return value
  const text = String(value).trim()
  if (text === '') return undefined
  const num = Number(text)
  return isNaN(num) ? text : num
}

function normalizeIntegerOrNull(value) {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return isNaN(num) ? null : num
}

function assignIfPresent(payload, key, value) {
  if (value !== undefined && value !== null && value !== '') payload[key] = value
}

// 后端 JSON 文本字段（TEXT/DTO String）：统一提交字符串，不提交对象
function normalizeStringParam(value, fallback) {
  const fallbackText = fallback === undefined ? '' : String(fallback)
  if (value === null || value === undefined) return fallbackText
  if (typeof value === 'string') {
    const text = value.trim()
    return text === '' ? fallbackText : text
  }
  try {
    return JSON.stringify(value)
  } catch (e) {
    return String(value)
  }
}

function assignStringIfPresent(payload, key, value, fallback) {
  if (value === null || value === undefined) return
  const text = normalizeStringParam(value, fallback)
  if (text === '') return
  payload[key] = text
}

// ==================== 版本冲突（610003）重试辅助 ====================

function readErrorField(payload, key) {
  if (payload === null || payload === undefined) return undefined
  if (typeof payload === 'string') {
    const text = payload.trim()
    if (!text) return undefined
    try {
      const parsed = JSON.parse(text)
      if (parsed && typeof parsed === 'object') return parsed[key]
    } catch (e) {
      // 非 JSON 文本仅作为 message 候选
    }
    return key === 'message' ? payload : undefined
  }
  if (typeof payload !== 'object') return undefined
  return payload[key]
}

function matchesVersionConflictText(value) {
  if (value === null || value === undefined) return false
  const text = String(value).trim()
  if (!text) return false
  if (text === '610003') return true
  const lower = text.toLowerCase()
  return text.indexOf('610003') >= 0 ||
    text.indexOf('版本冲突') >= 0 ||
    lower.indexOf('version conflict') >= 0 ||
    lower.indexOf('version_conflict') >= 0
}

/**
 * 识别 IOV-RSMS 版本冲突（业务码 610003 或消息含「版本冲突」）。
 * 兼容 axios error（response.data / data / err 自身）与直接业务错误对象。
 */
export function isVersionConflictError(err) {
  if (err === null || err === undefined) return false
  const responseData = err && err.response ? err.response.data : undefined
  const nestedData = (responseData && typeof responseData === 'object') ? responseData.data : undefined
  const payloads = [err, err.data, responseData, nestedData]
  const codeKeys = ['code', 'bizCode', 'errorCode']
  const messageKeys = ['message', 'msg', 'errorMessage']
  for (let i = 0; i < payloads.length; i += 1) {
    const payload = payloads[i]
    if (payload === null || payload === undefined) continue
    if (typeof payload === 'string') {
      if (matchesVersionConflictText(payload)) return true
      continue
    }
    if (typeof payload !== 'object') continue
    for (let j = 0; j < codeKeys.length; j += 1) {
      const code = readErrorField(payload, codeKeys[j])
      if (code !== undefined && code !== null && String(code).trim() === '610003') return true
    }
    for (let j = 0; j < messageKeys.length; j += 1) {
      const message = readErrorField(payload, messageKeys[j])
      if (matchesVersionConflictText(message)) return true
    }
  }
  if (err && typeof err === 'object' && typeof err.message === 'string' && matchesVersionConflictText(err.message)) {
    return true
  }
  return false
}

/**
 * 从详情响应中读取最新 rowVersion（兼容 ApiResponse 信封）；缺失返回 undefined，
 * 字符串数字按原值保留，避免破坏后端版本号类型/精度。
 */
export function latestRowVersionOf(data) {
  if (data === null || data === undefined) return undefined
  let source = data
  if (typeof source === 'string') {
    try {
      source = JSON.parse(source)
    } catch (e) {
      return undefined
    }
  }
  const unwrapped = unwrapApiData(source)
  if (!unwrapped || typeof unwrapped !== 'object') return undefined
  const version = unwrapped.rowVersion
  if (version === undefined || version === null || version === '') return undefined
  return version
}

/**
 * 仅把最新详情中的 rowVersion 写入表单，保留用户已编辑的其他字段。
 * 返回是否成功取得并写入版本号。
 */
export function applyLatestRowVersion(form, data) {
  const version = latestRowVersionOf(data)
  if (version === undefined) return false
  if (!form || typeof form !== 'object') return false
  form.rowVersion = version
  return true
}

/**
 * 服务端平台（监管平台配置）表单 -> 提交 payload。
 * - type: 1 国标 / 2 地标 / 3 企标；
 * - credentialRef / credentialValue 只写，编辑留空不覆盖；
 * - 从不提交 credentialConfigured / credentialMasked 等响应侧字段。
 */
export function buildServerPlatformPayload(form, isEdit) {
  const source = form || {}
  const opts = { isEdit: Boolean(isEdit) }
  const payload = {
    code: trimText(source.code),
    name: trimText(source.name),
    type: source.type === null || source.type === undefined || source.type === '' ? undefined : String(source.type).trim(),
    url: trimText(source.url),
    protocol: trimText(source.protocol),
    readWriteSync: normalizeBoolean(source.readWriteSync, false),
    heartbeat: normalizeBoolean(source.heartbeat, false),
    description: trimText(source.description),
    enabled: normalizeBoolean(source.enabled, true),
    accessStatus: source.accessStatus
  }
  const port = normalizeNumberValue(source.port)
  if (port !== undefined) payload.port = port
  if (source.certExpireTime) payload.certExpireTime = toInstantIso(source.certExpireTime)
  if (source.rowVersion !== undefined && source.rowVersion !== null && source.rowVersion !== '') {
    payload.rowVersion = normalizeNumberValue(source.rowVersion)
  }
  if (source.connectionParams !== undefined) {
    payload.connectionParams = normalizeStringParam(source.connectionParams)
  }
  if (source.networkParams !== undefined) {
    payload.networkParams = normalizeStringParam(source.networkParams)
  }
  if (source.securityParams !== undefined) {
    payload.securityParams = normalizeStringParam(source.securityParams)
  }
  const credentialRef = trimText(source.credentialRef)
  if (credentialRef !== '' || !opts.isEdit) {
    if (credentialRef !== '') payload.credentialRef = credentialRef
  }
  const credentialValue = source.credentialValue === null || source.credentialValue === undefined
    ? ''
    : String(source.credentialValue)
  if (credentialValue.trim() !== '') payload.credentialValue = credentialValue.trim()
  return payload
}

/**
 * 客户端平台（企业侧客户端实例）表单 -> 提交 payload。
 * - encryptKey 只写，编辑留空保持原值；不提交 encryptKeyConfigured/encryptKeyMasked；
 * - enable 为启停字段（兼容旧 enabled 输入）。
 */
export function buildClientPlatformPayload(form, isEdit) {
  const source = form || {}
  const opts = { isEdit: Boolean(isEdit) }
  const enableRaw = source.enable !== undefined && source.enable !== null ? source.enable : source.enabled
  const payload = {
    serverPlatformCode: trimText(source.serverPlatformCode),
    uniqueCode: trimText(source.uniqueCode),
    collectFrequency: normalizeNumberValue(source.collectFrequency),
    reportFrequency: normalizeNumberValue(source.reportFrequency),
    encryptType: normalizeNumberValue(source.encryptType),
    enable: normalizeBoolean(enableRaw, true),
    hostname: trimText(source.hostname),
    description: trimText(source.description),
    vehicleScope: normalizeStringParam(source.vehicleScope, '[]'),
    messageMapping: normalizeStringParam(source.messageMapping, '{}'),
    accessStatus: source.accessStatus
  }
  if (payload.collectFrequency === undefined) delete payload.collectFrequency
  if (payload.reportFrequency === undefined) delete payload.reportFrequency
  if (payload.encryptType === undefined) delete payload.encryptType
  if (source.rowVersion !== undefined && source.rowVersion !== null && source.rowVersion !== '') {
    payload.rowVersion = normalizeNumberValue(source.rowVersion)
  }
  const encryptKey = source.encryptKey === null || source.encryptKey === undefined
    ? ''
    : String(source.encryptKey)
  if (encryptKey.trim() !== '') payload.encryptKey = encryptKey.trim()
  // 编辑时留空不提交 encryptKey；添加时为空也不提交。响应侧状态字段绝不提交。
  if (opts.isEdit) delete payload.encryptKeyConfigured
  return payload
}

export function validateServerPlatformForm(form) {
  const source = form || {}
  if (!trimText(source.name)) return '请输入平台名称'
  if (!trimText(source.code)) return '请输入平台编码'
  const type = normalizeNumberValue(source.type)
  if (type !== 1 && type !== 2 && type !== 3) return '请选择平台类型（1 国标/2 地标/3 企标）'
  if (!trimText(source.url)) return '请输入平台地址'
  const port = normalizeNumberValue(source.port)
  if (port === undefined || typeof port !== 'number' || port <= 0 || port > 65535 || Math.floor(port) !== port) {
    return '请输入有效端口（1-65535）'
  }
  const protocol = trimText(source.protocol)
  if (!protocol) return '请输入协议'
  if (!isProtocolVersionValid(protocol)) return '协议版本不合法（仅支持 2016/2025）'
  const accessStatus = normalizeAccessStatusValue(source.accessStatus)
  if (accessStatus && !isAccessStatusValid(accessStatus)) return '请选择有效的准入状态'
  return ''
}

export function validateClientPlatformForm(form) {
  const source = form || {}
  if (!trimText(source.serverPlatformCode)) return '请选择服务端平台'
  if (!trimText(source.uniqueCode)) return '请输入企业唯一识别码'
  const collect = normalizeNumberValue(source.collectFrequency)
  if (collect !== undefined && (
    typeof collect !== 'number' || !isFinite(collect) ||
    Math.floor(collect) !== collect || collect < 1 || collect > 32767
  )) return '采集频率必须在 1~32767 秒'
  const report = normalizeNumberValue(source.reportFrequency)
  if (report !== undefined && (
    typeof report !== 'number' || !isFinite(report) ||
    Math.floor(report) !== report || report < 1 || report > 32767
  )) return '上报频率必须在 1~32767 秒'
  const encryptType = normalizeNumberValue(source.encryptType)
  if (encryptType !== 1 && encryptType !== 2 && encryptType !== 3 && encryptType !== 4 && encryptType !== 5) {
    return '请选择加密方式（1~5）'
  }
  const accessStatus = normalizeAccessStatusValue(source.accessStatus)
  if (accessStatus && !isAccessStatusValid(accessStatus)) return '请选择有效的准入状态'
  return ''
}

/**
 * 客户端平台账号表单 -> 提交 payload。
 * password 只写：编辑留空不提交；绝不提交 passwordConfigured/passwordMasked。
 */
export function buildClientPlatformAccountPayload(form, isEdit) {
  const source = form || {}
  const enableRaw = source.enable !== undefined && source.enable !== null ? source.enable : source.enabled
  const payload = {
    username: trimText(source.username),
    useLimit: normalizeNumberValue(source.useLimit) === undefined ? 0 : normalizeNumberValue(source.useLimit),
    enable: normalizeBoolean(enableRaw, true),
    sort: normalizeNumberValue(source.sort) === undefined ? 99 : normalizeNumberValue(source.sort),
    description: trimText(source.description)
  }
  const password = source.password === null || source.password === undefined ? '' : String(source.password)
  if (password.trim() !== '') payload.password = password.trim()
  if (source.rowVersion !== undefined && source.rowVersion !== null && source.rowVersion !== '') {
    payload.rowVersion = normalizeNumberValue(source.rowVersion)
  }
  return payload
}

export function validateClientPlatformAccountForm(form, isEdit) {
  const source = form || {}
  if (!trimText(source.username)) return '请输入账号用户名'
  if (!isEdit && !trimText(source.password)) return '请输入密码'
  return ''
}

/**
 * 客户端平台下行命令表单 -> 提交 payload：{ cmdType, payload?, traceId? }。
 */
export function buildClientPlatformCommandPayload(form) {
  const source = form || {}
  const cmdType = trimText(source.cmdType)
  if (!cmdType) throw new Error('请选择命令类型')
  const payload = { cmdType: cmdType }
  assignStringIfPresent(payload, 'payload', source.payload)
  const traceId = trimText(source.traceId)
  if (traceId) payload.traceId = traceId
  return payload
}

export function validateClientPlatformCommandForm(form) {
  try {
    buildClientPlatformCommandPayload(form)
    return ''
  } catch (e) {
    return e.message
  }
}

// 兼容旧调用：按语义分发
function buildPlatformPayload(form, options) {
  const opts = options || {}
  if (opts.client) return buildClientPlatformPayload(form, opts.isEdit)
  return buildServerPlatformPayload(form, opts.isEdit)
}

export function validatePlatformForm(form, options) {
  const opts = options || {}
  if (opts.client) return validateClientPlatformForm(form)
  return validateServerPlatformForm(form)
}

// ==================== 上报车辆 ====================

export function normalizeIdList(value) {
  if (value === null || value === undefined || value === '') return []
  if (Array.isArray(value)) {
    return value
      .map(item => {
        if (item === null || item === undefined) return ''
        return typeof item === 'string' ? item.trim() : String(item).trim()
      })
      .filter(item => item !== '')
  }
  if (typeof value === 'string') {
    return value.split(/[,，\n]/).map(item => item.trim()).filter(item => item !== '')
  }
  return [String(value).trim()].filter(item => item !== '')
}

function pickVehicleTargetIds(source) {
  const primary = normalizeIdList(source.clientPlatformIds)
  if (primary.length > 0) return primary
  return normalizeIdList(source.targetIds)
}

export function buildVehiclePayload(form) {
  const source = form || {}
  const payload = {
    vin: trimText(source.vin).toUpperCase(),
    modelCode: trimText(source.modelCode),
    powerType: normalizePowerTypeValue(source.powerType),
    terminalId: trimText(source.terminalId),
    enterpriseCode: trimText(source.enterpriseCode),
    regionCode: trimText(source.regionCode),
    protocolVersion: source.protocolVersion,
    accessStatus: source.accessStatus,
    effectiveFrom: toInstantIso(source.effectiveFrom),
    clientPlatformIds: pickVehicleTargetIds(source)
  }
  if (source.rowVersion !== undefined && source.rowVersion !== null && source.rowVersion !== '') {
    payload.rowVersion = normalizeNumberValue(source.rowVersion)
  }
  return payload
}

export function validateVehicleForm(form) {
  const source = form || {}
  if (!trimText(source.vin)) return '请输入 VIN'
  if (!/^[A-Za-z0-9]{17}$/.test(trimText(source.vin))) return 'VIN 必须为 17 位字母或数字'
  if (!trimText(source.modelCode)) return '请输入车型编码'
  if (!isPowerTypeValid(source.powerType)) return '动力类型不合法，请选择有效选项或清空'
  if (!trimText(source.protocolVersion)) return '请选择协议版本'
  if (!isProtocolVersionValid(source.protocolVersion)) return '协议版本不合法（仅支持 2016/2025）'
  if (!trimText(source.accessStatus)) return '请选择准入状态'
  if (!isAccessStatusValid(source.accessStatus)) return '准入状态不合法，请选择有效选项'
  if (!trimText(source.effectiveFrom)) return '请选择生效时间'
  const targets = pickVehicleTargetIds(source)
  if (targets.length === 0) return '请至少选择一个目标客户端平台'
  return ''
}

/**
 * 车辆异常原因安全文本：后端字段为 abnormalReason，兼容历史别名 anomalyReason。
 * 空值返回 '--'，列表/详情/导出复用。
 */
export function vehicleAbnormalReason(source) {
  const row = source && typeof source === 'object' ? source : {}
  return safeText(row.abnormalReason || row.anomalyReason)
}

// ==================== EDD-MDM 车型下拉选项 ====================

// 防御性兜底的停用/失效状态（includeInactive=false 时后端通常已过滤）
const MODEL_INACTIVE_STATUSES = ['INACTIVE', 'DEPRECATED', 'DISABLED', 'DELETED', 'ARCHIVED']

/**
 * 车型下拉 option 展示：优先 "code - nameLocal(name)"，名称缺失时逐级降级，
 * 始终保留 code 以便区分车型编码。
 */
export function formatModelOptionLabel(model) {
  if (model === null || model === undefined || model === '') return ''
  if (typeof model !== 'object') return trimText(model)
  const code = trimText(model.code)
  const nameLocal = trimText(model.nameLocal)
  const name = trimText(model.name)
  let nameText = ''
  if (nameLocal && name) nameText = nameLocal + '(' + name + ')'
  else nameText = nameLocal || name
  if (code && nameText) return code + ' - ' + nameText
  return code || nameText || ''
}

/**
 * 归一化 MDM 车型列表响应为下拉选项：按 code 去重、过滤停用状态、生成 label。
 * 兼容分页信封 { rows/total } 或裸数组。
 */
export function normalizeModelOptions(raw) {
  const list = normalizeListResponse(raw)
  const options = []
  const seen = {}
  list.forEach(item => {
    if (item === null || item === undefined || item === '') return
    let code = ''
    let source = null
    if (typeof item === 'object') {
      code = trimText(item.code)
      if (!code) return
      const status = trimText(item.status).toUpperCase()
      if (status && MODEL_INACTIVE_STATUSES.indexOf(status) >= 0) return
      source = item
    } else {
      code = trimText(item)
      if (!code) return
    }
    if (seen[code]) return
    seen[code] = true
    const option = source
      ? { code: code, name: trimText(source.name), nameLocal: trimText(source.nameLocal), status: source.status }
      : { code: code, name: '', nameLocal: '', status: '' }
    option.label = formatModelOptionLabel(source || option)
    options.push(option)
  })
  return options
}

/**
 * 合并两组车型选项（按 code 去重，先出现的优先），兼容裸字符串 code 选项。
 */
export function mergeModelOptions(baseOptions, extraOptions) {
  const merged = []
  const seen = {}
  const push = item => {
    if (item === null || item === undefined || item === '') return
    if (typeof item === 'object') {
      const code = trimText(item.code)
      if (!code || seen[code]) return
      seen[code] = true
      const option = Object.assign({}, item)
      option.code = code
      option.label = trimText(item.label) || formatModelOptionLabel(item)
      merged.push(option)
      return
    }
    const code = trimText(item)
    if (!code || seen[code]) return
    seen[code] = true
    merged.push({ code: code, name: '', nameLocal: '', status: '', label: code })
  }
  ;(Array.isArray(baseOptions) ? baseOptions : []).forEach(push)
  ;(Array.isArray(extraOptions) ? extraOptions : []).forEach(push)
  return merged
}

/**
 * 编辑回显兜底：当前 modelCode 不在 MDM 选项中（已停用/不存在/加载失败）时，
 * 补入一条带「当前值」标识的选项，避免下拉空白，且不改变表单值。
 */
export function ensureModelOption(options, code) {
  const list = Array.isArray(options) ? options.slice() : []
  const currentCode = trimText(code)
  if (!currentCode) return list
  const exists = list.some(item => {
    if (!item) return false
    const itemCode = typeof item === 'object' ? trimText(item.code) : trimText(item)
    return itemCode === currentCode
  })
  if (exists) return list
  list.push({
    code: currentCode,
    name: '',
    nameLocal: '',
    status: '',
    label: currentCode + '（当前值）',
    isCurrentValue: true
  })
  return list
}

// ==================== 消息补报 ====================

export function buildResendPayload(form) {
  const source = form || {}
  const vin = trimText(source.vin).toUpperCase()
  if (!vin) throw new Error('请选择或输入 VIN')
  let startTime = source.startTime
  let endTime = source.endTime
  if (Array.isArray(source.timeRange) && source.timeRange.length === 2) {
    startTime = source.timeRange[0]
    endTime = source.timeRange[1]
  }
  startTime = toInstantIso(startTime)
  endTime = toInstantIso(endTime)
  if (!startTime || !endTime) throw new Error('请选择补报时间范围')
  const startMs = new Date(startTime).getTime()
  const endMs = new Date(endTime).getTime()
  if (!isNaN(startMs) && !isNaN(endMs) && startMs > endMs) {
    throw new Error('开始时间不能晚于结束时间')
  }
  const reason = trimText(source.reason)
  if (!reason) throw new Error('请输入补报原因')
  const payload = {
    vin: vin,
    startTime: startTime,
    endTime: endTime,
    reason: reason
  }
  const messageIds = normalizeIdList(source.messageIds)
  if (messageIds.length > 0) payload.messageIds = messageIds
  const targetIds = normalizeIdList(source.targetIds)
  if (targetIds.length > 0) payload.targetIds = targetIds
  return payload
}

export function validateResendForm(form) {
  try {
    buildResendPayload(form)
    return ''
  } catch (e) {
    return e.message
  }
}

// ==================== 报警处理 ====================

export function normalizeBoolean(value, defaultValue) {
  if (value === true || value === 'true' || value === 1 || value === '1') return true
  if (value === false || value === 'false' || value === 0 || value === '0') return false
  return defaultValue
}

export function buildAlarmHandlePayload(form) {
  const source = form || {}
  return {
    handled: normalizeBoolean(source.handled, true),
    note: trimText(source.note)
  }
}

export function validateAlarmHandleForm(form) {
  const source = form || {}
  if (source.handled === undefined || source.handled === null || source.handled === '') {
    return '请选择处理状态'
  }
  if (!trimText(source.note)) return '请输入处理说明'
  return ''
}

// ==================== 检测报告 ====================

export function buildReportItemPayload(item) {
  const source = item || {}
  return {
    itemCategory: trimText(source.itemCategory),
    itemType: trimText(source.itemType),
    itemCode: trimText(source.itemCode),
    totalDataCount: normalizeIntegerOrNull(source.totalDataCount),
    errorDataCount: normalizeIntegerOrNull(source.errorDataCount),
    totalVehicleCount: normalizeIntegerOrNull(source.totalVehicleCount),
    errorVehicleCount: normalizeIntegerOrNull(source.errorVehicleCount),
    description: trimText(source.description)
  }
}

export function buildReportPayload(form) {
  const source = form || {}
  const reportType = trimText(source.reportType)
  if (REPORT_TYPE_MAP[reportType] === undefined) {
    throw new Error('请选择有效的报告类型（INTERNAL/PLATFORM_JOINT/THIRD_PARTY）')
  }
  const payload = {
    standardVersion: trimText(source.standardVersion),
    testObject: trimText(source.testObject),
    modelCode: trimText(source.modelCode),
    environment: normalizeStringParam(source.environment, '{}'),
    cases: normalizeStringParam(source.cases, '[]'),
    result: trimText(source.result),
    evidence: normalizeStringParam(source.evidence, '[]'),
    defects: normalizeStringParam(source.defects, '[]'),
    reportFile: trimText(source.reportFile),
    reportType: reportType
  }
  if (Array.isArray(source.items)) {
    payload.items = source.items.map(buildReportItemPayload)
  }
  return payload
}

export function validateReportForm(form) {
  const source = form || {}
  if (!trimText(source.standardVersion)) return '请选择标准版本'
  if (!trimText(source.testObject)) return '请输入测试对象'
  if (!trimText(source.modelCode)) return '请输入车型编码'
  const reportType = trimText(source.reportType)
  if (!REPORT_TYPE_MAP[reportType]) return '请选择有效的报告类型'
  if (!trimText(source.result)) return '请选择检测结果'
  return ''
}

// ==================== 从已有数据生成检测报告 ====================

/**
 * 将 Date 格式化为本地时间 yyyy-MM-dd HH:mm:ss（零填充）。
 */
export function formatLocalDateTime(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (isNaN(date.getTime())) return ''
  const pad = n => (n < 10 ? '0' + n : '' + n)
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
    ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
}

/**
 * 默认生成报告时间范围：近 7 天（本地时间 yyyy-MM-dd HH:mm:ss，[from, to]）。
 */
export function defaultGenerateReportTimeRange(now) {
  const base = now instanceof Date ? new Date(now.getTime()) : (now ? new Date(now) : new Date())
  const toDate = isNaN(base.getTime()) ? new Date() : base
  const fromDate = new Date(toDate.getTime())
  fromDate.setDate(fromDate.getDate() - 7)
  return [formatLocalDateTime(fromDate), formatLocalDateTime(toDate)]
}

/**
 * 生成报告弹窗默认表单。
 */
export function defaultGenerateReportForm(now) {
  return {
    vin: '',
    modelCode: '',
    timeRange: defaultGenerateReportTimeRange(now),
    includeSimulator: true,
    protocolVersion: ''
  }
}

function resolveGenerateReportTimeRange(range) {
  if (!Array.isArray(range) || range.length !== 2) return null
  if (!trimText(range[0]) || !trimText(range[1])) return null
  const from = toInstantIso(range[0])
  const to = toInstantIso(range[1])
  if (!from || !to) return null
  const fromMs = new Date(from).getTime()
  const toMs = new Date(to).getTime()
  if (String(from).indexOf('T') < 0 || String(to).indexOf('T') < 0) return null
  if (isNaN(fromMs) || isNaN(toMs)) return null
  return { from: from, to: to, fromMs: fromMs, toMs: toMs }
}

/**
 * 生成报告表单 -> 请求 payload：
 * - vin trim + 大写，空则省略；
 * - modelCode / protocolVersion trim，空则省略；
 * - timeRange 必须为 [from, to]，转 ISO-8601 UTC 后作为 { from, to } 提交；
 * - includeSimulator 默认 true；
 * - 只输出上述字段，不输出 reportType/result 等。
 */
export function buildGenerateReportPayload(form) {
  const source = form || {}
  const range = source.timeRange
  if (!Array.isArray(range) || range.length !== 2 || !trimText(range[0]) || !trimText(range[1])) {
    throw new Error('请选择时间范围')
  }
  const resolved = resolveGenerateReportTimeRange(range)
  if (!resolved) throw new Error('时间范围不合法（开始时间不能晚于结束时间）')
  if (resolved.fromMs > resolved.toMs) throw new Error('时间范围不合法（开始时间不能晚于结束时间）')
  const payload = {}
  const vin = trimText(source.vin).toUpperCase()
  if (vin) payload.vin = vin
  const modelCode = trimText(source.modelCode)
  if (modelCode) payload.modelCode = modelCode
  payload.timeRange = { from: resolved.from, to: resolved.to }
  payload.includeSimulator = normalizeBoolean(source.includeSimulator, true)
  const protocolVersion = trimText(source.protocolVersion)
  if (protocolVersion) payload.protocolVersion = protocolVersion
  return payload
}

/**
 * 生成报告表单校验：时间范围必填且合法、from<=to；VIN/车型/协议均可空。
 * 返回错误文案或空字符串。
 */
export function validateGenerateReportForm(form) {
  const source = form || {}
  const range = source.timeRange
  if (!Array.isArray(range) || range.length !== 2 || !trimText(range[0]) || !trimText(range[1])) {
    return '请选择时间范围'
  }
  const resolved = resolveGenerateReportTimeRange(range)
  if (!resolved) return '时间范围不合法（开始时间不能晚于结束时间）'
  if (resolved.fromMs > resolved.toMs) return '时间范围不合法（开始时间不能晚于结束时间）'
  return ''
}

// ==================== 导出 CSV ====================

export const VEHICLE_EXPORT_COLUMNS = [
  { key: 'vin', label: 'VIN' },
  { key: 'modelCode', label: '车型编码' },
  { key: 'powerType', label: '动力类型' },
  { key: 'terminalId', label: '终端编号' },
  { key: 'enterpriseCode', label: '企业代码' },
  { key: 'regionCode', label: '地区编码' },
  { key: 'protocolVersion', label: '协议版本' },
  { key: 'accessStatus', label: '准入状态' },
  { key: 'reportStatus', label: '上报状态' },
  { key: 'effectiveFrom', label: '生效时间' },
  { key: 'targetIds', label: '目标客户端平台' },
  { key: 'lastSamplingTime', label: '最近采样时间' },
  { key: 'lastReceiveTime', label: '最近接收时间' },
  { key: 'lastForwardTime', label: '最近转发时间' },
  { key: 'lastAckTime', label: '最近确认时间' },
  {
    key: 'abnormalReason',
    label: '异常原因',
    formatter: (value, row) => vehicleAbnormalReason(row || { abnormalReason: value })
  }
]

export const MESSAGE_EXPORT_COLUMNS = [
  { key: 'id', label: '消息ID' },
  { key: 'vin', label: 'VIN' },
  { key: 'messageType', label: '消息类型' },
  { key: 'protocolVersion', label: '协议版本' },
  { key: 'samplingTime', label: '采样时间' },
  { key: 'receiveTime', label: '接收时间' },
  { key: 'targets', label: '目标平台' },
  { key: 'deliveryStatus', label: '发送状态' },
  { key: 'errorCode', label: '错误码' },
  { key: 'errorMessage', label: '错误信息' }
]

export const ALARM_EXPORT_COLUMNS = [
  { key: 'alarmId', label: '报警ID' },
  { key: 'vin', label: 'VIN' },
  { key: 'level', label: '报警等级' },
  { key: 'alarmType', label: '报警类型' },
  { key: 'occurredTime', label: '发生时间' },
  { key: 'clearedTime', label: '解除时间' },
  { key: 'status', label: '状态' },
  { key: 'targets', label: '目标平台' },
  { key: 'deliveryStatus', label: '转发状态' },
  { key: 'ackStatus', label: '确认状态' },
  { key: 'ackTime', label: '确认时间' },
  { key: 'handled', label: '是否已处理' },
  { key: 'handledTime', label: '处理时间' }
]

export const REPORT_EXPORT_COLUMNS = [
  { key: 'id', label: '报告ID' },
  { key: 'standardVersion', label: '标准版本' },
  { key: 'testObject', label: '测试对象' },
  { key: 'modelCode', label: '车型编码' },
  { key: 'reportType', label: '报告类型' },
  { key: 'result', label: '检测结果' },
  { key: 'environment', label: '测试环境' },
  { key: 'cases', label: '测试用例' },
  { key: 'evidence', label: '证据材料' },
  { key: 'defects', label: '缺陷记录' },
  { key: 'reportFile', label: '报告文件' },
  { key: 'itemCount', label: '报告子项数' },
  { key: 'createTime', label: '创建时间' }
]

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

/**
 * 根据列定义将 JSON 列表转 CSV 文本（含 UTF-8 BOM，便于 Excel 打开中文不乱码）。
 * columns: [{ key, label, formatter? }]
 */
export function toCsv(columns, rows) {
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

export function csvFileName(prefix) {
  const pad = n => (n < 10 ? '0' + n : '' + n)
  const now = new Date()
  const stamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) +
    pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds())
  return (prefix || 'rsms_export') + '_' + stamp + '.csv'
}

// ==================== 其他 ====================

export function trimText(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

export function normalizeMaybeJson(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return fallback
    try {
      return JSON.parse(text)
    } catch (e) {
      return text
    }
  }
  return value
}

export function prettyJson(value) {
  if (value === null || value === undefined || value === '') return '--'
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2)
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

export function safeText(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback || '--'
  return String(value)
}

export function connectivityResult(result) {
  const data = result || {}
  const success = normalizeBoolean(data.success, false)
  const message = data.message || (success ? '连通性正常' : '连通性测试失败')
  return {
    success: success,
    message: message,
    diagnostic: data.diagnostic || data.diagnostics || message,
    testedAt: data.testedAt || ''
  }
}

// ==================== 运维总览 ====================

function pickFirst(obj, keys, fallback) {
  if (!obj || typeof obj !== 'object') return fallback
  for (let i = 0; i < keys.length; i += 1) {
    const value = obj[keys[i]]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return fallback
}

export function normalizeOpsOverview(response) {
  const raw = unwrapApiData(response)
  const data = raw && typeof raw === 'object' ? raw : {}
  const platformConnection = pickFirst(data, [
    'platformConnection', 'platformConnectionStatus', 'platformStatus',
    'connectedPlatforms', 'platformConnectedCount', 'platformOnlineCount',
    'connectedCount'
  ], null)
  const backlog = pickFirst(data, [
    'reportBacklog', 'backlog', 'backlogCount', 'pendingReportCount',
    'pendingMessages', 'uplinkBacklog'
  ], 0)
  const failureRate = pickFirst(data, [
    'failureRate', 'reportFailureRate', 'failedRate', 'errorRate'
  ], 0)
  const offlineVehicles = pickFirst(data, [
    'offlineVehicles', 'offlineVehicleCount', 'vehicleOfflineCount', 'offlineCount'
  ], 0)
  const certExpiring = pickFirst(data, [
    'certExpiring', 'certExpiringCount', 'certificateExpiringCount',
    'expiringCertificateCount', 'certExpireCount'
  ], 0)
  const resendTasks = pickFirst(data, [
    'resendTasks', 'resendTaskCount', 'resendTaskStats', 'pendingResendTasks',
    'resendStats'
  ], 0)
  let connectionText
  if (platformConnection === null || platformConnection === undefined) {
    connectionText = '--'
  } else if (typeof platformConnection === 'boolean') {
    connectionText = platformConnection ? '正常' : '异常'
  } else if (typeof platformConnection === 'object') {
    const online = pickFirst(platformConnection, ['online', 'onlineCount', 'connected', 'normal'], 0)
    const total = pickFirst(platformConnection, ['total', 'totalCount', 'count'], '')
    connectionText = total !== '' ? (online + '/' + total) : String(online)
  } else {
    connectionText = String(platformConnection)
  }
  const rateNumber = typeof failureRate === 'number' ? failureRate : Number(failureRate)
  const rateText = isNaN(rateNumber)
    ? String(failureRate)
    : (rateNumber > 1 ? rateNumber.toFixed(2) + '%' : (rateNumber * 100).toFixed(2) + '%')
  let resendText
  if (resendTasks && typeof resendTasks === 'object') {
    const total = pickFirst(resendTasks, ['total', 'totalCount', 'count'], 0)
    const failed = pickFirst(resendTasks, ['failed', 'failedCount'], 0)
    const pending = pickFirst(resendTasks, ['pending', 'pendingCount', 'running'], 0)
    resendText = '总 ' + total + ' / 失败 ' + failed + ' / 进行中 ' + pending
  } else {
    resendText = String(resendTasks)
  }
  return {
    platformConnection: connectionText,
    backlog: typeof backlog === 'number' ? backlog : Number(backlog) || backlog,
    failureRate: rateText,
    offlineVehicles: typeof offlineVehicles === 'number' ? offlineVehicles : Number(offlineVehicles) || offlineVehicles,
    certExpiring: typeof certExpiring === 'number' ? certExpiring : Number(certExpiring) || certExpiring,
    resendTasks: resendText,
    raw: data
  }
}
