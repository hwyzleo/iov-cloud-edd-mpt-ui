/**
 * MKT-CRM 预约试驾管理展示与载荷工具（纯函数，便于单测）。
 */
export const APPOINTMENT_STATUS_LABELS = {
  PENDING_CONFIRM: '待确认',
  CONFIRMED: '已确认',
  COMPLETED: '已完成',
  NO_SHOW: '爽约',
  CANCELLED: '已取消'
}

export const APPOINTMENT_STATUS_TAGS = {
  PENDING_CONFIRM: 'warning',
  CONFIRMED: '',
  COMPLETED: 'success',
  NO_SHOW: 'danger',
  CANCELLED: 'info'
}

export const VEHICLE_STATUS_LABELS = {
  ENABLED: '启用',
  OFFLINE: '下线'
}

export const VEHICLE_STATUS_TAGS = {
  ENABLED: 'success',
  OFFLINE: 'info'
}

function resolveLabel(map, value) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  return map[value] || value
}

export function appointmentStatusLabel(status) {
  return resolveLabel(APPOINTMENT_STATUS_LABELS, status)
}

export function appointmentStatusTag(status) {
  if (!status) return 'info'
  const tag = APPOINTMENT_STATUS_TAGS[status]
  return tag === undefined ? 'info' : tag
}

export function vehicleStatusLabel(status) {
  return resolveLabel(VEHICLE_STATUS_LABELS, status)
}

export function vehicleStatusTag(status) {
  if (!status) return 'info'
  const tag = VEHICLE_STATUS_TAGS[status]
  return tag === undefined ? 'info' : tag
}

/**
 * 预约单可执行动作（与后端状态机一致：待确认可确认/取消；已确认可完成/爽约/取消）
 */
export function appointmentActions(row) {
  const status = row && row.status
  return {
    confirm: status === 'PENDING_CONFIRM',
    complete: status === 'CONFIRMED',
    noShow: status === 'CONFIRMED',
    cancel: status === 'PENDING_CONFIRM' || status === 'CONFIRMED'
  }
}

/**
 * 管理台 1 基分页参数转换为后端 0 基 page + size，并剔除空筛选条件
 */
export function buildPageParams(query) {
  const source = query || {}
  const rawPageNum = Number(source.pageNum)
  const rawPageSize = Number(source.pageSize)
  const pageNum = Number.isFinite(rawPageNum) && rawPageNum > 0 ? Math.floor(rawPageNum) : 1
  const pageSize = Number.isFinite(rawPageSize) && rawPageSize > 0 ? Math.floor(rawPageSize) : 10
  const result = { page: pageNum - 1, size: pageSize }
  Object.keys(source).forEach(function(key) {
    if (key === 'pageNum' || key === 'pageSize' || key === 'page' || key === 'size') return
    const value = source[key]
    if (value === '' || value === null || value === undefined) return
    const normalized = typeof value === 'string' ? value.trim() : value
    if (normalized === '') return
    result[key] = normalized
  })
  return result
}

function trimText(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

/**
 * 试驾车资源保存载荷：门店/车系必填，VIN 可空，默认启用
 */
export function normalizeVehiclePayload(form) {
  const source = form || {}
  return {
    dealershipCode: trimText(source.dealershipCode),
    seriesCode: trimText(source.seriesCode),
    vin: trimText(source.vin),
    status: source.status || 'ENABLED'
  }
}

export function normalizeTimeValue(value) {
  if (value === null || value === undefined) return ''
  if (value instanceof Date && !isNaN(value.getTime())) {
    const pad = function(n) { return n < 10 ? '0' + n : '' + n }
    return pad(value.getHours()) + ':' + pad(value.getMinutes()) + ':' + pad(value.getSeconds())
  }
  return String(value).trim()
}

/**
 * 时段配额保存载荷：时间归一化、配额转为数字，空值保持 null 由后端返回参数校验错误
 */
export function normalizeSlotPayload(form) {
  const source = form || {}
  let quota = null
  if (source.quota !== '' && source.quota !== null && source.quota !== undefined) {
    const parsed = Number(source.quota)
    quota = Number.isFinite(parsed) ? parsed : null
  }
  return {
    dealershipCode: trimText(source.dealershipCode),
    testDriveDate: source.testDriveDate || null,
    slotCode: trimText(source.slotCode),
    startTime: normalizeTimeValue(source.startTime),
    endTime: normalizeTimeValue(source.endTime),
    quota: quota
  }
}

/**
 * 校验时段表单基础约束（后端仍会再次校验）
 */
export function validateSlotForm(form) {
  const source = form || {}
  if (!trimText(source.dealershipCode)) return '请填写门店编码'
  if (!source.testDriveDate) return '请选择试驾日期'
  if (!trimText(source.slotCode)) return '请填写时段编码'
  if (!source.startTime) return '请选择开始时间'
  if (!source.endTime) return '请选择结束时间'
  if (source.startTime >= source.endTime) return '开始时间必须早于结束时间'
  const quota = Number(source.quota)
  if (!Number.isFinite(quota) || quota <= 0) return '配额必须大于 0'
  return ''
}

export default {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_TAGS,
  VEHICLE_STATUS_LABELS,
  VEHICLE_STATUS_TAGS,
  appointmentStatusLabel,
  appointmentStatusTag,
  vehicleStatusLabel,
  vehicleStatusTag,
  appointmentActions,
  buildPageParams,
  normalizeVehiclePayload,
  normalizeTimeValue,
  normalizeSlotPayload,
  validateSlotForm
}
