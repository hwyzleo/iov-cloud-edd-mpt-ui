/**
 * MPT 车辆状态快照展示与测试覆盖校验（IOV-TSP-DSN-CR-026 D026-03/D026-04/D026-10，CR-027 D027-04）。
 *
 * 纯函数模块：无 Vue/请求依赖，便于 node:test 直接单测。
 * 时间口径：后端 MPT VO 输出的是「展示时区墙钟」（CR-015），本模块只做数字排版，
 * 禁止用 new Date() 做时区换算（会二次偏移 8 小时）。
 */

// 33 个 P0 字段分组（顺序即页面展示顺序；P2 空调状态/目标温度不在此列）
export const FIELD_GROUPS = [
  {
    key: 'energy',
    label: '能源',
    fields: ['BATTERY_SOC', 'FUEL_LEVEL_PERCENT', 'TOTAL_RANGE', 'EV_RANGE']
  },
  {
    key: 'body',
    label: '门窗与盖体',
    fields: [
      'LOCK_STATE',
      'DOOR_FRONT_LEFT_LOCK_STATE',
      'DOOR_FRONT_RIGHT_LOCK_STATE',
      'DOOR_REAR_LEFT_LOCK_STATE',
      'DOOR_REAR_RIGHT_LOCK_STATE',
      'WINDOW_FRONT_LEFT_POSITION',
      'WINDOW_FRONT_RIGHT_POSITION',
      'WINDOW_REAR_LEFT_POSITION',
      'WINDOW_REAR_RIGHT_POSITION',
      'CHARGE_PORT_DOOR_STATE',
      'FUEL_DOOR_STATE'
    ]
  },
  {
    key: 'driving',
    label: '行驶与充电',
    fields: ['DRIVING_STATE', 'GEAR_STATE', 'POWER_MODE', 'VEHICLE_SPEED', 'ODOMETER', 'CHARGING_STATE']
  },
  {
    key: 'environment',
    label: '环境',
    fields: ['CLIMATE_CABIN_TEMP', 'OUTSIDE_TEMP', 'CABIN_AIR_QUALITY', 'OUTSIDE_AIR_QUALITY']
  },
  {
    key: 'tire',
    label: '轮胎',
    fields: [
      'TIRE_PRESSURE_FRONT_LEFT',
      'TIRE_PRESSURE_FRONT_RIGHT',
      'TIRE_PRESSURE_REAR_LEFT',
      'TIRE_PRESSURE_REAR_RIGHT'
    ]
  },
  {
    key: 'location',
    label: '位置',
    fields: ['LOCATION_LATITUDE', 'LOCATION_LONGITUDE', 'LOCATION_ALTITUDE', 'VEHICLE_HEADING']
  }
]

// 33 个 P0 字段码（顺序与 FIELD_GROUPS 一致）
export const P0_FIELD_CODES = FIELD_GROUPS.reduce((codes, group) => codes.concat(group.fields), [])

export const FIELD_LABELS = {
  LOCK_STATE: '整车锁态',
  WINDOW_FRONT_LEFT_POSITION: '左前车窗开度',
  WINDOW_FRONT_RIGHT_POSITION: '右前车窗开度',
  WINDOW_REAR_LEFT_POSITION: '左后车窗开度',
  WINDOW_REAR_RIGHT_POSITION: '右后车窗开度',
  BATTERY_SOC: '动力电池SOC',
  FUEL_LEVEL_PERCENT: '燃油液位',
  TOTAL_RANGE: '总续航',
  EV_RANGE: '纯电续航',
  DOOR_FRONT_LEFT_LOCK_STATE: '左前门锁',
  DOOR_FRONT_RIGHT_LOCK_STATE: '右前门锁',
  DOOR_REAR_LEFT_LOCK_STATE: '左后门锁',
  DOOR_REAR_RIGHT_LOCK_STATE: '右后门锁',
  DRIVING_STATE: '行驶状态',
  GEAR_STATE: '挡位',
  POWER_MODE: '电源模式',
  CHARGING_STATE: '充电状态',
  ODOMETER: '里程',
  CHARGE_PORT_DOOR_STATE: '充电口盖',
  FUEL_DOOR_STATE: '加注口盖',
  TIRE_PRESSURE_FRONT_LEFT: '左前胎压',
  TIRE_PRESSURE_FRONT_RIGHT: '右前胎压',
  TIRE_PRESSURE_REAR_LEFT: '左后胎压',
  TIRE_PRESSURE_REAR_RIGHT: '右后胎压',
  LOCATION_LATITUDE: '纬度',
  LOCATION_LONGITUDE: '经度',
  LOCATION_ALTITUDE: '海拔',
  VEHICLE_HEADING: '车头方向',
  VEHICLE_SPEED: '车速',
  CLIMATE_CABIN_TEMP: '车内温度',
  OUTSIDE_TEMP: '车外温度',
  CABIN_AIR_QUALITY: '车内空气质量',
  OUTSIDE_AIR_QUALITY: '车外空气质量'
}

// 枚举受控值 → 中文展示（未命中保留受控原文，禁止猜译）
const ENUM_LABELS = {
  LOCKED: '已锁',
  UNLOCKED: '未锁',
  STATIONARY: '静止',
  DRIVING: '行驶',
  P: 'P',
  R: 'R',
  N: 'N',
  D: 'D',
  S: 'S',
  OFF: '关闭',
  ACC: '附件',
  ON: '打开',
  READY: '就绪',
  NOT_CHARGING: '未充电',
  CHARGING: '充电中',
  FULL: '已充满',
  FAULT: '故障',
  OPEN: '打开',
  CLOSED: '关闭'
}

const QUALITY_LABELS = {
  VALID: '有效',
  INVALID: '无效',
  UNSUPPORTED: '不支持',
  STALE: '已过期',
  UNKNOWN: '未知'
}

const QUALITY_TAG_TYPES = {
  VALID: 'success',
  INVALID: 'danger',
  UNSUPPORTED: 'info',
  STALE: 'warning',
  UNKNOWN: 'info'
}

const SOURCE_LABELS = {
  VEHICLE_REPORT: '车端上报',
  REFRESH_RESULT: '刷新结果',
  MPT_TEST: '测试覆盖'
}

const SOURCE_TAG_TYPES = {
  VEHICLE_REPORT: 'success',
  REFRESH_RESULT: 'success',
  MPT_TEST: 'warning'
}

const REASON_LABELS = {
  NOT_YET_REPORTED: '尚未上报',
  STALE_BEYOND_TTL: '超过有效期',
  INVALID: '值无效',
  TIME_SKEW: '时钟偏移',
  MISSING_COLLECTED_AT: '缺少采集时刻',
  OUT_OF_ORDER: '乱序丢弃',
  NOT_SUPPORTED: '车型不支持',
  PRIVACY_NOT_GRANTED: '位置未授权'
}

const OVERALL_LABELS = {
  FRESH: '新鲜',
  PARTIAL: '部分有效',
  STALE: '已过期',
  UNKNOWN: '未知'
}

const OVERALL_TAG_TYPES = {
  FRESH: 'success',
  PARTIAL: 'warning',
  STALE: 'warning',
  UNKNOWN: 'info'
}

// 连接状态（CR-027）：由最近上报新鲜度派生，不是实时 MQTT 会话
const LINK_STATUS_LABELS = {
  ONLINE: '在线',
  LIKELY_OFFLINE: '可能离线',
  UNKNOWN: '未知'
}

const LINK_STATUS_TAG_TYPES = {
  ONLINE: 'success',
  LIKELY_OFFLINE: 'warning',
  UNKNOWN: 'info'
}

const EDITABLE_QUALITIES = ['VALID', 'INVALID', 'UNSUPPORTED', 'UNKNOWN']

const VALUE_TYPES = {
  BATTERY_SOC: 'INT',
  FUEL_LEVEL_PERCENT: 'INT',
  WINDOW_FRONT_LEFT_POSITION: 'INT',
  WINDOW_FRONT_RIGHT_POSITION: 'INT',
  WINDOW_REAR_LEFT_POSITION: 'INT',
  WINDOW_REAR_RIGHT_POSITION: 'INT',
  TIRE_PRESSURE_FRONT_LEFT: 'INT',
  TIRE_PRESSURE_FRONT_RIGHT: 'INT',
  TIRE_PRESSURE_REAR_LEFT: 'INT',
  TIRE_PRESSURE_REAR_RIGHT: 'INT',
  CABIN_AIR_QUALITY: 'INT',
  OUTSIDE_AIR_QUALITY: 'INT'
}

// 目录单位（仅用于编辑提示与占位展示；实际单位以后端返回为准）
const FIELD_UNITS = {
  CLIMATE_CABIN_TEMP: 'CELSIUS',
  OUTSIDE_TEMP: 'CELSIUS'
}

// 编辑值域（与后端 VehicleFieldValueDomain 同源，CR-027 环境字段）
const VALUE_RANGES = {
  CLIMATE_CABIN_TEMP: { min: -40, max: 85 },
  OUTSIDE_TEMP: { min: -40, max: 85 },
  CABIN_AIR_QUALITY: { min: 0, max: 500 },
  OUTSIDE_AIR_QUALITY: { min: 0, max: 500 }
}

const DECIMAL_SCALES = {
  TOTAL_RANGE: 1,
  EV_RANGE: 1,
  ODOMETER: 1,
  VEHICLE_SPEED: 1,
  LOCATION_ALTITUDE: 1,
  VEHICLE_HEADING: 1,
  LOCATION_LATITUDE: 6,
  LOCATION_LONGITUDE: 6,
  CLIMATE_CABIN_TEMP: 1,
  OUTSIDE_TEMP: 1
}

const ENUM_VALUES = {
  LOCK_STATE: ['LOCKED', 'UNLOCKED'],
  DOOR_FRONT_LEFT_LOCK_STATE: ['LOCKED', 'UNLOCKED'],
  DOOR_FRONT_RIGHT_LOCK_STATE: ['LOCKED', 'UNLOCKED'],
  DOOR_REAR_LEFT_LOCK_STATE: ['LOCKED', 'UNLOCKED'],
  DOOR_REAR_RIGHT_LOCK_STATE: ['LOCKED', 'UNLOCKED'],
  DRIVING_STATE: ['STATIONARY', 'DRIVING'],
  GEAR_STATE: ['P', 'R', 'N', 'D', 'S'],
  POWER_MODE: ['OFF', 'ACC', 'ON', 'READY'],
  CHARGING_STATE: ['NOT_CHARGING', 'CHARGING', 'FULL', 'FAULT'],
  CHARGE_PORT_DOOR_STATE: ['OPEN', 'CLOSED'],
  FUEL_DOOR_STATE: ['OPEN', 'CLOSED']
}

/**
 * 字段中文名（目录外保留原字段码，便于排障）
 * @param {string} fieldCode 字段码
 * @returns {string} 中文名
 */
export function fieldLabel(fieldCode) {
  return FIELD_LABELS[fieldCode] || fieldCode || '--'
}

/**
 * 字段值类型（测试编辑时决定输入控件与数值校验）
 * @param {string} fieldCode 字段码
 * @returns {string} ENUM/INT/DECIMAL
 */
export function fieldValueType(fieldCode) {
  if (ENUM_VALUES[fieldCode]) {
    return 'ENUM'
  }
  return VALUE_TYPES[fieldCode] ? VALUE_TYPES[fieldCode] : 'DECIMAL'
}

/**
 * 枚举可选值（非枚举字段返回空数组）
 * @param {string} fieldCode 字段码
 * @returns {string[]} 受控值集合
 */
export function fieldEnumValues(fieldCode) {
  return ENUM_VALUES[fieldCode] || []
}

/**
 * 枚举展示文案
 * @param {string} value 受控值
 * @returns {string} 展示文案
 */
export function enumLabel(value) {
  if (value === null || value === undefined || value === '') {
    return '--'
  }
  return ENUM_LABELS[value] || String(value)
}

export function qualityLabel(quality) {
  return QUALITY_LABELS[quality] || quality || '未知'
}

export function qualityTagType(quality) {
  return QUALITY_TAG_TYPES[quality] || 'info'
}

export function sourceLabel(source) {
  return SOURCE_LABELS[source] || source || '--'
}

export function sourceTagType(source) {
  return SOURCE_TAG_TYPES[source] || 'info'
}

export function reasonLabel(reasonCode) {
  return REASON_LABELS[reasonCode] || reasonCode || '--'
}

export function overallQualityLabel(quality) {
  return OVERALL_LABELS[quality] || quality || '未知'
}

export function overallQualityTagType(quality) {
  return OVERALL_TAG_TYPES[quality] || 'info'
}

/**
 * 连接状态文案（CR-027：最近上报新鲜度派生，非实时 MQTT 会话）
 * @param {string} status ONLINE/LIKELY_OFFLINE/UNKNOWN
 * @returns {string} 中文文案
 */
export function linkStatusLabel(status) {
  return LINK_STATUS_LABELS[status] || status || '未知'
}

/**
 * 连接状态标签色
 * @param {string} status 连接状态
 * @returns {string} tag type
 */
export function linkStatusTagType(status) {
  return LINK_STATUS_TAG_TYPES[status] || 'info'
}

/**
 * MPT 展示墙钟排版：只取「年月日时分秒」，剥离 Z/偏移与毫秒，不做时区换算。
 * 严禁使用 new Date()（后端墙钟 17:00:50Z 若再本地化会被二次 +8 小时）。
 *
 * @param {*} value 后端墙钟字符串
 * @returns {string} 'yyyy-MM-dd HH:mm:ss' 或 '-'
 */
export function formatVehicleStateWallClock(value) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  const text = String(value).trim()
  const matched = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(text)
  if (!matched) {
    return text
  }
  const seconds = matched[6] || '00'
  return matched[1] + '-' + matched[2] + '-' + matched[3] + ' ' + matched[4] + ':' + matched[5] + ':' + seconds
}

/**
 * 字段值展示（枚举中文化；数值原样；无值 '--'）
 * @param {object} field 字段结果
 * @returns {string} 展示值
 */
export function formatFieldValue(field) {
  if (!field || field.value === null || field.value === undefined) {
    return '--'
  }
  const unit = field.unit ? ' ' + field.unit : ''
  if (field.valueType === 'ENUM') {
    return enumLabel(field.value)
  }
  return String(field.value) + unit
}

/**
 * 按分组归集字段；目录外字段进入「其他」分组，保证不静默丢弃
 * @param {object[]} fields 后端字段列表
 * @returns {object[]} [{key,label,fields}]
 */
export function groupFields(fields) {
  const remaining = {}
  ;(fields || []).forEach(field => {
    if (field && field.fieldCode) {
      remaining[field.fieldCode] = field
    }
  })
  const groups = FIELD_GROUPS.map(group => ({
    key: group.key,
    label: group.label,
    fields: group.fields.map(code => remaining[code] || emptyField(code)).filter(Boolean)
  }))
  const known = new Set(P0_FIELD_CODES)
  const other = Object.keys(remaining)
    .filter(code => !known.has(code))
    .sort()
    .map(code => remaining[code])
  if (other.length > 0) {
    groups.push({ key: 'other', label: '其他', fields: other })
  }
  return groups
}

/**
 * 后端未返回的目录字段占位（quality=UNKNOWN，reasonCode=NOT_YET_REPORTED）
 * @param {string} fieldCode 字段码
 * @returns {object} 占位字段
 */
export function emptyField(fieldCode) {
  return {
    fieldCode,
    value: null,
    valueType: fieldValueType(fieldCode),
    unit: FIELD_UNITS[fieldCode] || null,
    quality: 'UNKNOWN',
    source: null,
    collectedAt: null,
    receivedAt: null,
    expiresAt: null,
    reasonCode: 'NOT_YET_REPORTED'
  }
}

/**
 * 快照摘要（车辆详情快捷入口使用，不含完整字段列表）
 * @param {object} snapshot 快照 VO
 * @returns {object} 摘要
 */
export function snapshotSummary(snapshot) {
  const fields = (snapshot && snapshot.fields) || []
  const validCount = fields.filter(field => field.quality === 'VALID' || field.quality === 'STALE').length
  return {
    vin: snapshot ? snapshot.vin : '',
    overallQuality: snapshot ? snapshot.overallQuality : 'UNKNOWN',
    snapshotAt: formatVehicleStateWallClock(snapshot && snapshot.snapshotAt),
    snapshotVersion: (snapshot && snapshot.snapshotVersion) || '--',
    linkStatus: (snapshot && snapshot.linkStatus) || 'UNKNOWN',
    lastReportedAt: formatVehicleStateWallClock(snapshot && snapshot.lastReportedAt),
    fieldCount: fields.length,
    validCount,
    testOverrideActive: !!(snapshot && snapshot.testOverrideActive),
    testOverrideEnabled: !!(snapshot && snapshot.testOverrideEnabled)
  }
}

/**
 * 是否允许打开测试编辑入口（服务端开关，默认 false）
 * @param {object} snapshot 快照 VO
 * @returns {boolean} 可编辑
 */
export function canEditTestOverrides(snapshot) {
  return !!(snapshot && snapshot.testOverrideEnabled === true)
}

/**
 * 测试覆盖行 → 请求体（整批提交，任一非法返回 errors 且 fields 为空）
 * 规则与后端一致：非 VALID 值必须为 null；VALID 必填值与带时区的绝对采集时刻；
 * 枚举精确大小写；INT 必须整数；DECIMAL 精度不得超目录。
 *
 * @param {object[]} rows 编辑行
 * @returns {{fields: object[], errors: string[]}} 请求体与错误
 */
export function buildTestOverridePayload(rows) {
  const errors = []
  const fields = []
  const seen = new Set()
  ;(rows || []).forEach((row, index) => {
    const position = '第' + (index + 1) + '项'
    const fieldCode = row && row.fieldCode
    if (!fieldCode) {
      errors.push(position + '：请选择字段')
      return
    }
    if (P0_FIELD_CODES.indexOf(fieldCode) < 0) {
      errors.push(position + '：字段不在 P0 目录内（P2/目录外不可编辑）')
      return
    }
    if (seen.has(fieldCode)) {
      errors.push(position + '：字段重复（' + fieldLabel(fieldCode) + '）')
      return
    }
    seen.add(fieldCode)
    const quality = row.quality
    if (EDITABLE_QUALITIES.indexOf(quality) < 0) {
      errors.push(position + '：质量仅允许 VALID/INVALID/UNSUPPORTED/UNKNOWN')
      return
    }
    if (quality !== 'VALID') {
      fields.push({ fieldCode, value: null, quality, collectedAt: null })
      return
    }
    const parsed = parseOverrideValue(fieldCode, row.value)
    if (parsed.error) {
      errors.push(position + '：' + parsed.error)
      return
    }
    const collectedAt = toIsoInstant(row.collectedAt)
    if (!collectedAt) {
      errors.push(position + '：VALID 必须填写带时区的模拟采集时刻')
      return
    }
    fields.push({ fieldCode, value: parsed.value, quality, collectedAt })
  })
  if (errors.length > 0) {
    return { fields: [], errors }
  }
  if (fields.length === 0) {
    return { fields: [], errors: ['请至少添加一个测试覆盖字段'] }
  }
  return { fields, errors: [] }
}

/**
 * 按字段目录解析测试值（不做隐式字符串数字转换）
 * @param {string} fieldCode 字段码
 * @param {*} rawValue 输入值
 * @returns {{value?: *, error?: string}} 解析结果
 */
export function parseOverrideValue(fieldCode, rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return { error: 'VALID 必须填写值' }
  }
  const valueType = fieldValueType(fieldCode)
  if (valueType === 'ENUM') {
    const text = String(rawValue)
    if (fieldEnumValues(fieldCode).indexOf(text) < 0) {
      return { error: '枚举值不在受控集合内' }
    }
    return { value: text }
  }
  const text = String(rawValue).trim()
  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    return { error: '值必须为数字' }
  }
  if (valueType === 'INT') {
    if (!/^-?\d+$/.test(text)) {
      return { error: '整数字段必须输入整数' }
    }
    const intValue = parseInt(text, 10)
    const intRange = VALUE_RANGES[fieldCode]
    if (intRange && (intValue < intRange.min || intValue > intRange.max)) {
      return { error: '值必须在 ' + intRange.min + '..' + intRange.max + ' 之间' }
    }
    return { value: intValue }
  }
  const scale = DECIMAL_SCALES[fieldCode] || 1
  const dot = text.indexOf('.')
  if (dot >= 0 && text.length - dot - 1 > scale) {
    return { error: '小数位不得超过 ' + scale + ' 位' }
  }
  const decimalValue = Number(text)
  const range = VALUE_RANGES[fieldCode]
  if (range && (decimalValue < range.min || decimalValue > range.max)) {
    return { error: '值必须在 ' + range.min + '..' + range.max + ' 之间' }
  }
  return { value: decimalValue }
}

/**
 * 绝对时刻输入 → 带 Z 的 ISO-8601（后端拒绝无时区墙钟）
 * 支持 Date、epoch 毫秒、带 Z/偏移的 ISO 字符串。
 *
 * @param {*} value 输入值
 * @returns {string|null} ISO 字符串
 */
export function toIsoInstant(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (typeof value === 'number') {
    return isFinite(value) ? new Date(value).toISOString() : null
  }
  const text = String(value).trim()
  if (/^\d{10,}$/.test(text)) {
    return new Date(parseInt(text, 10)).toISOString()
  }
  if (!/(Z|[+-]\d{2}:\d{2})$/.test(text)) {
    return null
  }
  const parsed = new Date(text)
  return isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

/**
 * 编辑行默认值
 * @returns {object} 空行
 */
export function emptyOverrideRow() {
  return { fieldCode: '', quality: 'VALID', value: '', collectedAt: null }
}
