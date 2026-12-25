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

// ---------------- 时段模板与自动生成（MKT-CRM-DSN-CR-002） ----------------

/** 时段来源：MANUAL 手工配置 / TEMPLATE 模板生成 */
export const SLOT_SOURCE_LABELS = {
  MANUAL: '手工',
  TEMPLATE: '模板'
}

export const SLOT_SOURCE_TAGS = {
  MANUAL: 'info',
  TEMPLATE: ''
}

/** 时段状态：ENABLED 启用（可预约）/ CLOSED 已关闭（不可预约） */
export const SLOT_STATUS_LABELS = {
  ENABLED: '启用',
  CLOSED: '已关闭'
}

export const SLOT_STATUS_TAGS = {
  ENABLED: 'success',
  CLOSED: 'info'
}

/** 模板/规则状态：ENABLED 启用 / DISABLED 停用 */
export const TEMPLATE_STATUS_LABELS = {
  ENABLED: '启用',
  DISABLED: '停用'
}

export const TEMPLATE_STATUS_TAGS = {
  ENABLED: 'success',
  DISABLED: 'info'
}

/** 例外覆盖动作（POST /slots/overrides） */
export const SLOT_ACTION_LABELS = {
  CLOSE: '关闭',
  ENABLE: '启用',
  ADJUST_QUOTA: '调整配额',
  ADD_TEMP: '新增临时时段'
}

export const SLOT_ACTIONS = ['CLOSE', 'ENABLE', 'ADJUST_QUOTA', 'ADD_TEMP']

// 字面量枚举（供表单选项/校验复用）
export const SLOT_SOURCE = ['MANUAL', 'TEMPLATE']
export const SLOT_STATUS = ['ENABLED', 'CLOSED']
export const TEMPLATE_STATUS = ['ENABLED', 'DISABLED']
export const SLOT_ACTION = SLOT_ACTIONS
export const WEEKDAY = [0, 1, 2, 3, 4, 5, 6, 7]

/** 模板名称/备注最大长度（与后端参数校验对齐；备注禁止填写客户信息） */
export const TEMPLATE_NAME_MAX_LENGTH = 128
export const REMARK_MAX_LENGTH = 500

/** 星期：0=每天，1..7=周一..周日 */
export const WEEKDAY_OPTIONS = [
  { value: 0, label: '每天' },
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 7, label: '周日' }
]

/** 批量预览/生成明细动作 */
export const BATCH_ACTION_LABELS = {
  CREATE: '新增',
  RAISE_QUOTA: '调高配额',
  KEEP: '保持不变',
  SKIP_MANUAL: '跳动手工时段',
  NO_TEMPLATE: '无启用模板'
}

export const BATCH_ACTION_TAGS = {
  CREATE: 'success',
  RAISE_QUOTA: 'warning',
  KEEP: 'info',
  SKIP_MANUAL: 'info',
  NO_TEMPLATE: 'info'
}

function resolveLabel(map, value) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  return map[value] || value
}

function resolveTag(map, value) {
  if (value === null || value === undefined || value === '') {
    return 'info'
  }
  const tag = map[value]
  return tag === undefined ? 'info' : tag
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

export function slotSourceLabel(source) {
  return resolveLabel(SLOT_SOURCE_LABELS, source)
}

export function slotSourceTag(source) {
  return resolveTag(SLOT_SOURCE_TAGS, source)
}

export function slotStatusLabel(status) {
  return resolveLabel(SLOT_STATUS_LABELS, status)
}

export function slotStatusTag(status) {
  return resolveTag(SLOT_STATUS_TAGS, status)
}

export function templateStatusLabel(status) {
  return resolveLabel(TEMPLATE_STATUS_LABELS, status)
}

export function templateStatusTag(status) {
  return resolveTag(TEMPLATE_STATUS_TAGS, status)
}

export function slotActionLabel(action) {
  return resolveLabel(SLOT_ACTION_LABELS, action)
}

export function batchActionLabel(action) {
  return resolveLabel(BATCH_ACTION_LABELS, action)
}

export function batchActionTag(action) {
  return resolveTag(BATCH_ACTION_TAGS, action)
}

/** 星期展示：0=每天，1..7=周一..周日，未知回退原值 */
export function weekdayLabel(value) {
  if (value === null || value === undefined || value === '') return '-'
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value)
  const hit = WEEKDAY_OPTIONS.find(function(item) { return item.value === num })
  return hit ? hit.label : String(value)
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

/** 校验 HH:mm（后端时段/规则/临时时段时间格式） */
export function isValidTimeValue(value) {
  const text = normalizeTimeValue(value)
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text)
}

/** 校验 yyyy-MM-dd（可选生效起止日期） */
export function isValidDateValue(value) {
  const text = trimText(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const date = new Date(text + 'T00:00:00')
  return !isNaN(date.getTime())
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

function toNumberOrNull(value) {
  if (value === '' || value === null || value === undefined) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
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

/**
 * 时段模板保存载荷：weekday 整数 0..7、状态默认 ENABLED、备注 trim
 */
export function normalizeTemplatePayload(form) {
  const source = form || {}
  return {
    dealershipCode: trimText(source.dealershipCode),
    weekday: toNumberOrNull(source.weekday),
    templateName: trimText(source.templateName),
    status: source.status || 'ENABLED',
    remark: trimText(source.remark)
  }
}

/**
 * 校验时段模板表单（后端仍会再次校验，含同门店同星期冲突 103019）
 */
export function validateTemplateForm(form) {
  const source = form || {}
  if (!trimText(source.dealershipCode)) return '请填写门店编码'
  const weekday = toNumberOrNull(source.weekday)
  if (weekday === null || !Number.isInteger(weekday) || weekday < 0 || weekday > 7) {
    return '请选择星期（0=每天，1~7=周一至周日）'
  }
  const templateName = trimText(source.templateName)
  if (!templateName) return '请填写模板名称'
  if (templateName.length > TEMPLATE_NAME_MAX_LENGTH) return '模板名称不能超过 128 个字符'
  if (source.status && !TEMPLATE_STATUS_LABELS[source.status]) return '模板状态非法'
  if (trimText(source.remark).length > REMARK_MAX_LENGTH) return '备注不能超过 500 个字符'
  return ''
}

/**
 * 时段规则保存载荷：时间归一化、配额转数字、生效起止日期可空、状态默认 ENABLED
 */
export function normalizeSlotRulePayload(form) {
  const source = form || {}
  return {
    slotCode: trimText(source.slotCode),
    startTime: normalizeTimeValue(source.startTime),
    endTime: normalizeTimeValue(source.endTime),
    quota: toNumberOrNull(source.quota),
    effectiveStartDate: trimText(source.effectiveStartDate) || null,
    effectiveEndDate: trimText(source.effectiveEndDate) || null,
    status: source.status || 'ENABLED'
  }
}

/**
 * 校验时段规则行（与时段配额基础约束一致，另校验生效起止顺序）
 */
export function validateSlotRuleForm(form) {
  const source = form || {}
  if (!trimText(source.slotCode)) return '请填写时段编码'
  const startTime = normalizeTimeValue(source.startTime)
  const endTime = normalizeTimeValue(source.endTime)
  if (!startTime) return '请选择开始时间'
  if (!endTime) return '请选择结束时间'
  if (!isValidTimeValue(startTime) || !isValidTimeValue(endTime)) return '时间格式必须为 HH:mm'
  if (startTime >= endTime) return '开始时间必须早于结束时间'
  const quota = Number(source.quota)
  if (!Number.isFinite(quota) || quota <= 0) return '配额必须大于 0'
  const startDate = trimText(source.effectiveStartDate)
  const endDate = trimText(source.effectiveEndDate)
  if (startDate && !isValidDateValue(startDate)) return '生效开始日期格式必须为 yyyy-MM-dd'
  if (endDate && !isValidDateValue(endDate)) return '生效结束日期格式必须为 yyyy-MM-dd'
  if (startDate && endDate && startDate > endDate) return '生效开始日期不能晚于生效结束日期'
  return ''
}

/**
 * 门店编码去重归一（剔除空值并 trim）
 */
export function normalizeDealershipCodes(codes) {
  if (!Array.isArray(codes)) return []
  const result = []
  codes.forEach(function(code) {
    const trimmed = trimText(code)
    if (trimmed && result.indexOf(trimmed) === -1) {
      result.push(trimmed)
    }
  })
  return result
}

/**
 * 批量预览/生成载荷：allDealerships + 显式 dealershipCodes + 日期范围（yyyy-MM-dd）
 * 注意：后端 allDealerships=true 时会忽略 dealershipCodes，因此前端「全部门店」展开为
 * 显式 dealershipCodes 时必须同时下发 allDealerships=false，确保覆盖全量门店。
 */
export function normalizeBatchPayload(form) {
  const source = form || {}
  const dealershipCodes = normalizeDealershipCodes(source.dealershipCodes)
  return {
    allDealerships: source.allDealerships === true && dealershipCodes.length === 0,
    dealershipCodes: dealershipCodes,
    startDate: trimText(source.startDate) || null,
    endDate: trimText(source.endDate) || null
  }
}

/**
 * 校验批量预览/生成表单（后端返回 103021）
 */
export function validateBatchForm(form) {
  const source = form || {}
  const startDate = trimText(source.startDate)
  const endDate = trimText(source.endDate)
  if (!startDate) return '请选择开始日期'
  if (!endDate) return '请选择结束日期'
  if (startDate > endDate) return '开始日期不能晚于结束日期'
  if (source.allDealerships !== true && normalizeDealershipCodes(source.dealershipCodes).length === 0) {
    return '请选择至少一个门店，或勾选「全部门店」'
  }
  return ''
}

/**
 * 例外覆盖动作校验（POST /slots/overrides）
 * CLOSE/ENABLE：仅需 dealershipCode+testDriveDate+slotCode+action；
 * ADJUST_QUOTA：+ quota（>0 且 >= bookedCount）；
 * ADD_TEMP：+ startTime/endTime（start<end）/quota。
 */
export function validateOverrideAction(form) {
  const source = form || {}
  if (!source.action || SLOT_ACTIONS.indexOf(source.action) === -1) return '请选择例外操作'
  if (!trimText(source.dealershipCode)) return '请填写门店编码'
  if (!source.testDriveDate) return '请选择试驾日期'
  if (!trimText(source.slotCode)) return '请填写时段编码'
  if (source.action === 'ADJUST_QUOTA') {
    const quota = Number(source.quota)
    if (!Number.isFinite(quota) || quota <= 0) return '配额必须大于 0'
    const booked = toNumberOrNull(source.bookedCount)
    if (booked !== null && quota < booked) return '配额不得低于已预约数量'
  }
  if (source.action === 'ADD_TEMP') {
    const startTime = normalizeTimeValue(source.startTime)
    const endTime = normalizeTimeValue(source.endTime)
    if (!startTime) return '请选择开始时间'
    if (!endTime) return '请选择结束时间'
    if (!isValidTimeValue(startTime) || !isValidTimeValue(endTime)) return '时间格式必须为 HH:mm'
    if (startTime >= endTime) return '开始时间必须早于结束时间'
    const quota = Number(source.quota)
    if (!Number.isFinite(quota) || quota <= 0) return '配额必须大于 0'
  }
  if (trimText(source.remark).length > REMARK_MAX_LENGTH) return '备注不能超过 500 个字符'
  return ''
}

/**
 * 例外覆盖载荷：按 action 只下发必要字段
 */
export function normalizeOverridePayload(form) {
  const source = form || {}
  const action = trimText(source.action)
  const payload = {
    dealershipCode: trimText(source.dealershipCode),
    testDriveDate: source.testDriveDate || null,
    slotCode: trimText(source.slotCode),
    action: action
  }
  if (action === 'ADJUST_QUOTA') {
    payload.quota = toNumberOrNull(source.quota)
  }
  if (action === 'ADD_TEMP') {
    payload.startTime = normalizeTimeValue(source.startTime)
    payload.endTime = normalizeTimeValue(source.endTime)
    payload.quota = toNumberOrNull(source.quota)
  }
  const remark = trimText(source.remark)
  if (remark) payload.remark = remark
  return payload
}

/** 门店视图取值（既有 CrmDealershipView：code/name/address） */
export function dealershipOptionValue(item) {
  if (!item) return ''
  return trimText(item.code || item.dealershipCode)
}

export function dealershipOptionLabel(item) {
  if (!item) return ''
  const code = trimText(item.code || item.dealershipCode)
  const name = trimText(item.name || item.dealershipName)
  if (code && name) return code + ' - ' + name
  return code || name || ''
}

/**
 * 门店下拉展示：门店名称（code）；缺名称回退 code，缺 code 回退 name，空值回退空串
 */
export function dealershipSelectLabel(item) {
  if (!item) return ''
  const code = trimText(item.code || item.dealershipCode)
  const name = trimText(item.name || item.dealershipName)
  if (name && code) return name + '（' + code + '）'
  return name || code || ''
}

/**
 * 门店下拉选项：去重并以 code 为值；当前值不在列表中时补兜底选项以正确回显
 */
export function buildDealershipSelectOptions(list, currentValue) {
  const options = []
  const seen = Object.create(null)
  const source = Array.isArray(list) ? list : []
  source.forEach(function(item) {
    const value = dealershipOptionValue(item)
    if (!value || seen[value]) return
    seen[value] = true
    options.push({ value: value, label: dealershipSelectLabel(item) })
  })
  const current = trimText(currentValue)
  if (current && !seen[current]) {
    options.push({ value: current, label: current })
  }
  return options
}

/**
 * 门店列表展开为显式 dealershipCodes（MPT-UI「全部门店」前端展开）
 */
export function resolveDealershipCodes(list) {
  if (!Array.isArray(list)) return []
  return normalizeDealershipCodes(list.map(function(item) {
    return dealershipOptionValue(item)
  }))
}

/**
 * 门店下拉本地过滤（GET /meta/dealerships 无关键字参数，远程搜索后本地过滤）
 */
export function filterDealerships(list, keyword) {
  if (!Array.isArray(list)) return []
  const kw = trimText(keyword).toLowerCase()
  if (!kw) return list
  return list.filter(function(item) {
    return dealershipOptionLabel(item).toLowerCase().indexOf(kw) !== -1
  })
}

/** 车系视图取值（code/name 或 seriesCode/seriesName） */
export function seriesOptionValue(item) {
  if (!item) return ''
  return trimText(item.code || item.seriesCode)
}

export function seriesOptionLabel(item) {
  if (!item) return ''
  const code = trimText(item.code || item.seriesCode)
  const name = trimText(item.name || item.seriesName)
  if (code && name) return code + ' - ' + name
  return code || name || ''
}

/**
 * 车系下拉展示：车系名称（code）；缺名称回退 code，缺 code 回退 name，空值回退空串
 */
export function seriesSelectLabel(item) {
  if (!item) return ''
  const code = trimText(item.code || item.seriesCode)
  const name = trimText(item.name || item.seriesName)
  if (name && code) return name + '（' + code + '）'
  return name || code || ''
}

/**
 * 车系下拉选项：去重并以 code 为值；当前值不在列表中时补兜底选项以正确回显
 */
export function buildSeriesSelectOptions(list, currentValue) {
  const options = []
  const seen = Object.create(null)
  const source = Array.isArray(list) ? list : []
  source.forEach(function(item) {
    const value = seriesOptionValue(item)
    if (!value || seen[value]) return
    seen[value] = true
    options.push({ value: value, label: seriesSelectLabel(item) })
  })
  const current = trimText(currentValue)
  if (current && !seen[current]) {
    options.push({ value: current, label: current })
  }
  return options
}

/**
 * 车系下拉本地过滤（GET /meta/series 无关键字参数，远程搜索后本地过滤）
 */
export function filterSeries(list, keyword) {
  if (!Array.isArray(list)) return []
  const kw = trimText(keyword).toLowerCase()
  if (!kw) return list
  return list.filter(function(item) {
    return seriesOptionLabel(item).toLowerCase().indexOf(kw) !== -1
  })
}

/** 门店员工视图取值：销售顾问记录 employeeId（字符串化），缺省回退 id */
export function staffOptionValue(item) {
  if (!item) return ''
  const employeeId = item.employeeId !== null && item.employeeId !== undefined ? item.employeeId : item.id
  return trimText(employeeId)
}

export function staffOptionLabel(item) {
  if (!item) return ''
  const name = trimText(item.employeeName || item.name)
  const code = trimText(item.employeeCode)
  if (name && code) return name + '（' + code + '）'
  return name || code || staffOptionValue(item)
}

/**
 * 销售顾问下拉选项：去重并以 employeeId 为值；当前值不在列表中时补兜底选项以正确回显
 */
export function buildStaffSelectOptions(list, currentValue) {
  const options = []
  const seen = Object.create(null)
  const source = Array.isArray(list) ? list : []
  source.forEach(function(item) {
    const value = staffOptionValue(item)
    if (!value || seen[value]) return
    seen[value] = true
    options.push({ value: value, label: staffOptionLabel(item) })
  })
  const current = trimText(currentValue)
  if (current && !seen[current]) {
    options.push({ value: current, label: current })
  }
  return options
}

/**
 * 销售顾问下拉本地过滤（按员工姓名/工号/员工标识）
 */
export function filterStaff(list, keyword) {
  if (!Array.isArray(list)) return []
  const kw = trimText(keyword).toLowerCase()
  if (!kw) return list
  return list.filter(function(item) {
    const text = (staffOptionLabel(item) + ' ' + staffOptionValue(item)).toLowerCase()
    return text.indexOf(kw) !== -1
  })
}

export default {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_TAGS,
  VEHICLE_STATUS_LABELS,
  VEHICLE_STATUS_TAGS,
  SLOT_SOURCE_LABELS,
  SLOT_SOURCE_TAGS,
  SLOT_STATUS_LABELS,
  SLOT_STATUS_TAGS,
  TEMPLATE_STATUS_LABELS,
  TEMPLATE_STATUS_TAGS,
  SLOT_ACTION_LABELS,
  SLOT_ACTIONS,
  SLOT_SOURCE,
  SLOT_STATUS,
  TEMPLATE_STATUS,
  SLOT_ACTION,
  WEEKDAY,
  WEEKDAY_OPTIONS,
  TEMPLATE_NAME_MAX_LENGTH,
  REMARK_MAX_LENGTH,
  BATCH_ACTION_LABELS,
  BATCH_ACTION_TAGS,
  appointmentStatusLabel,
  appointmentStatusTag,
  vehicleStatusLabel,
  vehicleStatusTag,
  slotSourceLabel,
  slotSourceTag,
  slotStatusLabel,
  slotStatusTag,
  templateStatusLabel,
  templateStatusTag,
  slotActionLabel,
  batchActionLabel,
  batchActionTag,
  weekdayLabel,
  appointmentActions,
  buildPageParams,
  normalizeVehiclePayload,
  normalizeTimeValue,
  isValidTimeValue,
  isValidDateValue,
  normalizeSlotPayload,
  validateSlotForm,
  normalizeTemplatePayload,
  validateTemplateForm,
  normalizeSlotRulePayload,
  validateSlotRuleForm,
  normalizeDealershipCodes,
  normalizeBatchPayload,
  validateBatchForm,
  validateOverrideAction,
  normalizeOverridePayload,
  dealershipOptionValue,
  dealershipOptionLabel,
  dealershipSelectLabel,
  buildDealershipSelectOptions,
  resolveDealershipCodes,
  filterDealerships,
  seriesOptionValue,
  seriesOptionLabel,
  seriesSelectLabel,
  buildSeriesSelectOptions,
  filterSeries,
  staffOptionValue,
  staffOptionLabel,
  buildStaffSelectOptions,
  filterStaff
}
