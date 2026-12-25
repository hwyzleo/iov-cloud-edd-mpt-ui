const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  APPOINTMENT_STATUS_LABELS,
  VEHICLE_STATUS_LABELS,
  SLOT_SOURCE_LABELS,
  SLOT_STATUS_LABELS,
  TEMPLATE_STATUS_LABELS,
  SLOT_ACTION_LABELS,
  BATCH_ACTION_LABELS,
  SLOT_SOURCE,
  SLOT_STATUS,
  TEMPLATE_STATUS,
  SLOT_ACTION,
  SLOT_ACTIONS,
  WEEKDAY,
  WEEKDAY_OPTIONS,
  TEMPLATE_NAME_MAX_LENGTH,
  REMARK_MAX_LENGTH,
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
} = require('../../src/utils/crm/testDrive')

const ROOT = path.resolve(__dirname, '../..')
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8')

test('预约单状态标签与 tag 覆盖五种状态，未知值回退', () => {
  assert.deepEqual(APPOINTMENT_STATUS_LABELS, {
    PENDING_CONFIRM: '待确认',
    CONFIRMED: '已确认',
    COMPLETED: '已完成',
    NO_SHOW: '爽约',
    CANCELLED: '已取消'
  })
  assert.equal(appointmentStatusLabel('PENDING_CONFIRM'), '待确认')
  assert.equal(appointmentStatusLabel('CANCELLED'), '已取消')
  assert.equal(appointmentStatusLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(appointmentStatusLabel(null), '-')
  assert.equal(appointmentStatusTag('PENDING_CONFIRM'), 'warning')
  assert.equal(appointmentStatusTag('CONFIRMED'), '')
  assert.equal(appointmentStatusTag('COMPLETED'), 'success')
  assert.equal(appointmentStatusTag('NO_SHOW'), 'danger')
  assert.equal(appointmentStatusTag('CANCELLED'), 'info')
  assert.equal(appointmentStatusTag('UNKNOWN'), 'info')
  assert.equal(appointmentStatusTag(undefined), 'info')
})

test('试驾车资源状态标签与 tag', () => {
  assert.deepEqual(VEHICLE_STATUS_LABELS, { ENABLED: '启用', OFFLINE: '下线' })
  assert.equal(vehicleStatusLabel('ENABLED'), '启用')
  assert.equal(vehicleStatusLabel('OFFLINE'), '下线')
  assert.equal(vehicleStatusLabel(''), '-')
  assert.equal(vehicleStatusTag('ENABLED'), 'success')
  assert.equal(vehicleStatusTag('OFFLINE'), 'info')
  assert.equal(vehicleStatusTag('UNKNOWN'), 'info')
})

test('预约单动作：待确认仅确认/取消，已确认完成/爽约/取消，终态无动作', () => {
  assert.deepEqual(appointmentActions({ status: 'PENDING_CONFIRM' }), {
    confirm: true, complete: false, noShow: false, cancel: true
  })
  assert.deepEqual(appointmentActions({ status: 'CONFIRMED' }), {
    confirm: false, complete: true, noShow: true, cancel: true
  })
  for (const status of ['COMPLETED', 'NO_SHOW', 'CANCELLED']) {
    assert.deepEqual(appointmentActions({ status }), {
      confirm: false, complete: false, noShow: false, cancel: false
    })
  }
  assert.deepEqual(appointmentActions(null), {
    confirm: false, complete: false, noShow: false, cancel: false
  })
})

test('分页参数：1 基 pageNum 转后端 0 基 page，剔除空筛选并 trim', () => {
  assert.deepEqual(buildPageParams({
    pageNum: 1,
    pageSize: 20,
    status: '',
    dealershipCode: '  D_1 ',
    testDriveDate: null,
    page: 99
  }), {
    page: 0,
    size: 20,
    dealershipCode: 'D_1'
  })
  assert.deepEqual(buildPageParams({ pageNum: 3, pageSize: 10 }), { page: 2, size: 10 })
  assert.deepEqual(buildPageParams({ pageNum: 0, pageSize: 0 }), { page: 0, size: 10 })
  assert.deepEqual(buildPageParams(null), { page: 0, size: 10 })
})

test('试驾车资源载荷：必填字段与 VIN trim，默认启用', () => {
  assert.deepEqual(normalizeVehiclePayload({
    dealershipCode: ' D_1 ',
    seriesCode: ' CL_1 ',
    vin: ' VIN1 '
  }), {
    dealershipCode: 'D_1',
    seriesCode: 'CL_1',
    vin: 'VIN1',
    status: 'ENABLED'
  })
  assert.deepEqual(normalizeVehiclePayload({ dealershipCode: 'D', seriesCode: 'C', status: 'OFFLINE' }), {
    dealershipCode: 'D',
    seriesCode: 'C',
    vin: '',
    status: 'OFFLINE'
  })
})

test('时段载荷：时间归一化、配额转为数字，空值保持 null', () => {
  assert.equal(normalizeTimeValue(' 09:00 '), '09:00')
  assert.equal(normalizeTimeValue(''), '')
  assert.equal(normalizeTimeValue(null), '')
  assert.equal(normalizeTimeValue(new Date(2026, 0, 1, 9, 5, 3)), '09:05:03')
  assert.deepEqual(normalizeSlotPayload({
    dealershipCode: ' D_1 ',
    testDriveDate: '2026-12-25',
    slotCode: ' AM ',
    startTime: '09:00',
    endTime: '10:00',
    quota: '3'
  }), {
    dealershipCode: 'D_1',
    testDriveDate: '2026-12-25',
    slotCode: 'AM',
    startTime: '09:00',
    endTime: '10:00',
    quota: 3
  })
  const emptyQuota = normalizeSlotPayload({ quota: '' })
  assert.equal(emptyQuota.quota, null)
  assert.equal(normalizeSlotPayload({ quota: 'abc' }).quota, null)
})

test('时段表单基础校验：必填、时间顺序、配额 > 0', () => {
  const valid = {
    dealershipCode: 'D_1', testDriveDate: '2026-12-25', slotCode: 'AM',
    startTime: '09:00', endTime: '10:00', quota: 2
  }
  assert.equal(validateSlotForm(valid), '')
  assert.equal(validateSlotForm({ ...valid, dealershipCode: ' ' }), '请填写门店编码')
  assert.equal(validateSlotForm({ ...valid, testDriveDate: '' }), '请选择试驾日期')
  assert.equal(validateSlotForm({ ...valid, slotCode: '' }), '请填写时段编码')
  assert.equal(validateSlotForm({ ...valid, startTime: '' }), '请选择开始时间')
  assert.equal(validateSlotForm({ ...valid, endTime: '' }), '请选择结束时间')
  assert.equal(validateSlotForm({ ...valid, startTime: '10:00', endTime: '10:00' }), '开始时间必须早于结束时间')
  assert.equal(validateSlotForm({ ...valid, quota: 0 }), '配额必须大于 0')
})

test('API 模块：CRM MPT 网关前缀与全部管理端点', () => {
  const api = read('src/api/crm/index.js')
  assert.match(api, /const BASE = '\/mkt-crm\/api\/mpt\/crm\/v1\/test-drive'/)
  assert.match(api, /url: BASE \+ '\/appointments'/)
  assert.match(api, /\/action\/confirm'/)
  assert.match(api, /\/action\/complete'/)
  assert.match(api, /\/action\/no-show'/)
  assert.match(api, /\/action\/cancel'/)
  assert.match(api, /url: BASE \+ '\/vehicles'/)
  assert.match(api, /url: BASE \+ '\/slots'/)
})

test('三个管理页面：路由组件、权限点与后端接口调用齐备', () => {
  const appointment = read('src/views/crm/appointment/index.vue')
  assert.match(appointment, /mkt:crm:manage/)
  assert.match(appointment, /confirmCrmAppointment/)
  assert.match(appointment, /completeCrmAppointment/)
  assert.match(appointment, /noShowCrmAppointment/)
  assert.match(appointment, /cancelCrmAppointment/)
  assert.match(appointment, /v-hasPermi="\['mkt:crm:manage'\]"/)

  const vehicle = read('src/views/crm/vehicle/index.vue')
  assert.match(vehicle, /listCrmVehicles/)
  assert.match(vehicle, /createCrmVehicle/)
  assert.match(vehicle, /updateCrmVehicle/)
  assert.match(vehicle, /deleteCrmVehicle/)
  assert.match(vehicle, /v-hasPermi="\['mkt:crm:manage'\]"/)
  assert.match(vehicle, /DealershipSelect/)
  assert.match(vehicle, /<dealership-select v-model="query\.dealershipCode"/)
  assert.match(vehicle, /<dealership-select[\s\S]*v-model="dialog\.form\.dealershipCode"/)
  assert.match(vehicle, /<series-select v-model="query\.seriesCode"/)
  assert.match(vehicle, /<series-select[\s\S]*v-model="dialog\.form\.seriesCode"/)
  assert.match(vehicle, /:allow-create="true"/)
  assert.match(vehicle, /请选择门店/)
  assert.match(vehicle, /请选择车系/)
  assert.doesNotMatch(vehicle, /<el-input v-model="query\.dealershipCode"/)
  assert.doesNotMatch(vehicle, /<el-input v-model="dialog\.form\.dealershipCode"/)
  assert.doesNotMatch(vehicle, /<el-input v-model="query\.seriesCode"/)
  assert.doesNotMatch(vehicle, /<el-input v-model="dialog\.form\.seriesCode"/)

  const slot = read('src/views/crm/slot/index.vue')
  assert.match(slot, /listCrmSlots/)
  assert.match(slot, /createCrmSlot/)
  assert.match(slot, /updateCrmSlot/)
  assert.match(slot, /deleteCrmSlot/)
  assert.match(slot, /validateSlotForm/)
  assert.match(slot, /v-hasPermi="\['mkt:crm:manage'\]"/)
})

test('页面文件路径与菜单迁移 component 一致', () => {
  for (const page of ['appointment', 'vehicle', 'slot']) {
    assert.equal(fs.existsSync(path.join(ROOT, 'src/views/crm/' + page + '/index.vue')), true)
  }
})

test('时段来源/状态/模板状态/动作/星期常量与标签映射', () => {
  assert.deepEqual(SLOT_SOURCE_LABELS, { MANUAL: '手工', TEMPLATE: '模板' })
  assert.deepEqual(SLOT_STATUS_LABELS, { ENABLED: '启用', CLOSED: '已关闭' })
  assert.deepEqual(TEMPLATE_STATUS_LABELS, { ENABLED: '启用', DISABLED: '停用' })
  assert.deepEqual(SLOT_ACTION_LABELS, { CLOSE: '关闭', ENABLE: '启用', ADJUST_QUOTA: '调整配额', ADD_TEMP: '新增临时时段' })
  assert.deepEqual(SLOT_SOURCE, ['MANUAL', 'TEMPLATE'])
  assert.deepEqual(SLOT_STATUS, ['ENABLED', 'CLOSED'])
  assert.deepEqual(TEMPLATE_STATUS, ['ENABLED', 'DISABLED'])
  assert.deepEqual(SLOT_ACTION, SLOT_ACTIONS)
  assert.deepEqual(WEEKDAY, [0, 1, 2, 3, 4, 5, 6, 7])
  assert.equal(WEEKDAY_OPTIONS.length, 8)
  assert.equal(WEEKDAY_OPTIONS[0].label, '每天')
  assert.equal(WEEKDAY_OPTIONS[7].label, '周日')

  assert.equal(slotSourceLabel('MANUAL'), '手工')
  assert.equal(slotSourceLabel('TEMPLATE'), '模板')
  assert.equal(slotSourceLabel(null), '-')
  assert.equal(slotSourceTag('MANUAL'), 'info')
  assert.equal(slotSourceTag('TEMPLATE'), '')
  assert.equal(slotSourceTag('UNKNOWN'), 'info')
  assert.equal(slotStatusLabel('ENABLED'), '启用')
  assert.equal(slotStatusLabel('CLOSED'), '已关闭')
  assert.equal(slotStatusTag('ENABLED'), 'success')
  assert.equal(slotStatusTag('CLOSED'), 'info')
  assert.equal(templateStatusLabel('DISABLED'), '停用')
  assert.equal(templateStatusTag('ENABLED'), 'success')
  assert.equal(slotActionLabel('CLOSE'), '关闭')
  assert.equal(slotActionLabel('ADD_TEMP'), '新增临时时段')
  assert.equal(batchActionLabel('CREATE'), '新增')
  assert.equal(batchActionLabel('RAISE_QUOTA'), '调高配额')
  assert.equal(batchActionTag('CREATE'), 'success')
  assert.equal(batchActionTag('NO_TEMPLATE'), 'info')
  assert.equal(BATCH_ACTION_LABELS.SKIP_MANUAL, '跳动手工时段')
  assert.equal(weekdayLabel(0), '每天')
  assert.equal(weekdayLabel(1), '周一')
  assert.equal(weekdayLabel(7), '周日')
  assert.equal(weekdayLabel(''), '-')
  assert.equal(weekdayLabel(9), '9')
})

test('时段模板载荷与校验：weekday 0..7、状态默认 ENABLED', () => {
  assert.deepEqual(normalizeTemplatePayload({
    dealershipCode: ' D_1 ',
    weekday: '2',
    templateName: ' 工作日模板 ',
    remark: ' 备注 '
  }), {
    dealershipCode: 'D_1',
    weekday: 2,
    templateName: '工作日模板',
    status: 'ENABLED',
    remark: '备注'
  })
  assert.deepEqual(normalizeTemplatePayload({ dealershipCode: 'D', weekday: 0, templateName: 'N', status: 'DISABLED' }), {
    dealershipCode: 'D',
    weekday: 0,
    templateName: 'N',
    status: 'DISABLED',
    remark: ''
  })
  const valid = { dealershipCode: 'D_1', weekday: 0, templateName: '每天模板' }
  assert.equal(validateTemplateForm(valid), '')
  assert.equal(validateTemplateForm({ ...valid, dealershipCode: ' ' }), '请填写门店编码')
  assert.equal(validateTemplateForm({ ...valid, weekday: '' }), '请选择星期（0=每天，1~7=周一至周日）')
  assert.equal(validateTemplateForm({ ...valid, weekday: 8 }), '请选择星期（0=每天，1~7=周一至周日）')
  assert.equal(validateTemplateForm({ ...valid, weekday: -1 }), '请选择星期（0=每天，1~7=周一至周日）')
  assert.equal(validateTemplateForm({ ...valid, weekday: 1.5 }), '请选择星期（0=每天，1~7=周一至周日）')
  assert.equal(validateTemplateForm({ ...valid, templateName: ' ' }), '请填写模板名称')
  assert.equal(validateTemplateForm({ ...valid, status: 'OFFLINE' }), '模板状态非法')
  assert.equal(TEMPLATE_NAME_MAX_LENGTH, 128)
  assert.equal(REMARK_MAX_LENGTH, 500)
  assert.equal(validateTemplateForm({ ...valid, templateName: 'A'.repeat(128) }), '')
  assert.equal(validateTemplateForm({ ...valid, templateName: 'A'.repeat(129) }), '模板名称不能超过 128 个字符')
  assert.equal(validateTemplateForm({ ...valid, remark: 'B'.repeat(500) }), '')
  assert.equal(validateTemplateForm({ ...valid, remark: 'B'.repeat(501) }), '备注不能超过 500 个字符')
})

test('时段规则载荷与校验：HH:mm、start<end、配额>0、生效日期顺序', () => {
  assert.equal(isValidTimeValue('09:00'), true)
  assert.equal(isValidTimeValue('23:59'), true)
  assert.equal(isValidTimeValue('24:00'), false)
  assert.equal(isValidTimeValue('9:00'), false)
  assert.equal(isValidDateValue('2026-12-25'), true)
  assert.equal(isValidDateValue('2026/12/25'), false)
  assert.deepEqual(normalizeSlotRulePayload({
    slotCode: ' AM ',
    startTime: '09:00',
    endTime: '10:00',
    quota: '3',
    effectiveStartDate: '',
    effectiveEndDate: ' 2026-12-31 '
  }), {
    slotCode: 'AM',
    startTime: '09:00',
    endTime: '10:00',
    quota: 3,
    effectiveStartDate: null,
    effectiveEndDate: '2026-12-31',
    status: 'ENABLED'
  })
  const valid = {
    slotCode: 'AM', startTime: '09:00', endTime: '10:00', quota: 2,
    effectiveStartDate: '2026-01-01', effectiveEndDate: '2026-12-31'
  }
  assert.equal(validateSlotRuleForm(valid), '')
  assert.equal(validateSlotRuleForm({ ...valid, slotCode: ' ' }), '请填写时段编码')
  assert.equal(validateSlotRuleForm({ ...valid, startTime: '' }), '请选择开始时间')
  assert.equal(validateSlotRuleForm({ ...valid, endTime: '' }), '请选择结束时间')
  assert.equal(validateSlotRuleForm({ ...valid, startTime: '9:00' }), '时间格式必须为 HH:mm')
  assert.equal(validateSlotRuleForm({ ...valid, startTime: '10:00', endTime: '10:00' }), '开始时间必须早于结束时间')
  assert.equal(validateSlotRuleForm({ ...valid, quota: 0 }), '配额必须大于 0')
  assert.equal(validateSlotRuleForm({ ...valid, effectiveStartDate: '2026/01/01' }), '生效开始日期格式必须为 yyyy-MM-dd')
  assert.equal(validateSlotRuleForm({ ...valid, effectiveEndDate: '2026/13/01' }), '生效结束日期格式必须为 yyyy-MM-dd')
  assert.equal(validateSlotRuleForm({ ...valid, effectiveStartDate: '2026-12-31', effectiveEndDate: '2026-01-01' }), '生效开始日期不能晚于生效结束日期')
})

test('批量生成载荷与校验：全部门店 / 显式 dealershipCodes / 日期范围', () => {
  assert.deepEqual(normalizeDealershipCodes([' D_1 ', 'D_1', '', null, 'D_2']), ['D_1', 'D_2'])
  assert.deepEqual(normalizeDealershipCodes('D_1'), [])
  // 显式 dealershipCodes 展开时必须关闭 allDealerships，避免后端忽略 codes
  assert.deepEqual(normalizeBatchPayload({
    allDealerships: true,
    dealershipCodes: [' D_1 ', 'D_1', 'D_2'],
    startDate: '2026-12-26',
    endDate: '2026-12-31'
  }), {
    allDealerships: false,
    dealershipCodes: ['D_1', 'D_2'],
    startDate: '2026-12-26',
    endDate: '2026-12-31'
  })
  assert.deepEqual(normalizeBatchPayload({
    allDealerships: true,
    dealershipCodes: [],
    startDate: '2026-12-26',
    endDate: '2026-12-31'
  }), {
    allDealerships: true,
    dealershipCodes: [],
    startDate: '2026-12-26',
    endDate: '2026-12-31'
  })
  assert.deepEqual(normalizeBatchPayload({}), {
    allDealerships: false,
    dealershipCodes: [],
    startDate: null,
    endDate: null
  })
  const valid = {
    allDealerships: false,
    dealershipCodes: ['D_1'],
    startDate: '2026-12-26',
    endDate: '2026-12-31'
  }
  assert.equal(validateBatchForm(valid), '')
  assert.equal(validateBatchForm({ ...valid, allDealerships: true, dealershipCodes: [] }), '')
  assert.equal(validateBatchForm({ ...valid, startDate: '' }), '请选择开始日期')
  assert.equal(validateBatchForm({ ...valid, endDate: '' }), '请选择结束日期')
  assert.equal(validateBatchForm({ ...valid, startDate: '2026-12-31', endDate: '2026-12-26' }), '开始日期不能晚于结束日期')
  assert.equal(validateBatchForm({ ...valid, dealershipCodes: [] }), '请选择至少一个门店，或勾选「全部门店」')
})

test('例外覆盖校验与载荷：CLOSE/ENABLE 仅键+action；ADJUST_QUOTA/ADD_TEMP 按需字段', () => {
  const base = {
    dealershipCode: 'D_1',
    testDriveDate: '2026-12-26',
    slotCode: 'AM'
  }
  assert.equal(validateOverrideAction({ ...base, action: 'CLOSE' }), '')
  assert.equal(validateOverrideAction({ ...base, action: 'ENABLE' }), '')
  assert.equal(validateOverrideAction({ ...base, action: 'UNKNOWN' }), '请选择例外操作')
  assert.equal(validateOverrideAction({ ...base, action: 'CLOSE', dealershipCode: '' }), '请填写门店编码')
  assert.equal(validateOverrideAction({ ...base, action: 'CLOSE', testDriveDate: '' }), '请选择试驾日期')
  assert.equal(validateOverrideAction({ ...base, action: 'CLOSE', slotCode: '' }), '请填写时段编码')

  assert.equal(validateOverrideAction({ ...base, action: 'ADJUST_QUOTA', quota: 3, bookedCount: 2 }), '')
  assert.equal(validateOverrideAction({ ...base, action: 'ADJUST_QUOTA', quota: 0 }), '配额必须大于 0')
  assert.equal(validateOverrideAction({ ...base, action: 'ADJUST_QUOTA', quota: 1, bookedCount: 2 }), '配额不得低于已预约数量')
  assert.equal(validateOverrideAction({ ...base, action: 'ADD_TEMP', startTime: '09:00', endTime: '10:00', quota: 1 }), '')
  assert.equal(validateOverrideAction({ ...base, action: 'ADD_TEMP', startTime: '9:00', endTime: '10:00', quota: 1 }), '时间格式必须为 HH:mm')
  assert.equal(validateOverrideAction({ ...base, action: 'ADD_TEMP', startTime: '10:00', endTime: '10:00', quota: 1 }), '开始时间必须早于结束时间')
  assert.equal(validateOverrideAction({ ...base, action: 'ADD_TEMP', startTime: '09:00', endTime: '10:00', quota: 0 }), '配额必须大于 0')
  assert.equal(validateOverrideAction({ ...base, action: 'CLOSE', remark: 'B'.repeat(500) }), '')
  assert.equal(validateOverrideAction({ ...base, action: 'CLOSE', remark: 'B'.repeat(501) }), '备注不能超过 500 个字符')

  assert.deepEqual(normalizeOverridePayload({ ...base, action: 'CLOSE', quota: 5, startTime: '09:00', remark: ' 临时闭店 ' }), {
    dealershipCode: 'D_1',
    testDriveDate: '2026-12-26',
    slotCode: 'AM',
    action: 'CLOSE',
    remark: '临时闭店'
  })
  assert.deepEqual(normalizeOverridePayload({ ...base, action: 'ADJUST_QUOTA', quota: '4', bookedCount: 2 }), {
    dealershipCode: 'D_1',
    testDriveDate: '2026-12-26',
    slotCode: 'AM',
    action: 'ADJUST_QUOTA',
    quota: 4
  })
  assert.deepEqual(normalizeOverridePayload({ ...base, action: 'ADD_TEMP', startTime: ' 09:00 ', endTime: '10:00', quota: '2' }), {
    dealershipCode: 'D_1',
    testDriveDate: '2026-12-26',
    slotCode: 'AM',
    action: 'ADD_TEMP',
    startTime: '09:00',
    endTime: '10:00',
    quota: 2
  })
})

test('门店视图工具：全部门店展开为显式 dealershipCodes 与本地过滤', () => {
  const list = [
    { code: 'D_1', name: '上海一店' },
    { dealershipCode: 'D_2', dealershipName: '北京二店' },
    { code: 'D_1', name: '重复门店' }
  ]
  assert.equal(dealershipOptionValue(list[0]), 'D_1')
  assert.equal(dealershipOptionValue(list[1]), 'D_2')
  assert.equal(dealershipOptionValue(null), '')
  assert.equal(dealershipOptionLabel(list[0]), 'D_1 - 上海一店')
  assert.equal(dealershipOptionLabel(list[1]), 'D_2 - 北京二店')
  assert.equal(dealershipOptionLabel({ code: 'D_3' }), 'D_3')
  assert.deepEqual(resolveDealershipCodes(list), ['D_1', 'D_2'])
  assert.deepEqual(resolveDealershipCodes(null), [])
  assert.deepEqual(filterDealerships(list, '上海'), [list[0]])
  assert.deepEqual(filterDealerships(list, 'd_2'), [list[1]])
  assert.equal(filterDealerships(list, '').length, 3)
})

test('门店下拉展示与兜底选项：门店名称（code）、缺省回退与当前值兜底', () => {
  const list = [
    { code: 'D_1', name: '上海一店' },
    { dealershipCode: 'D_2', dealershipName: '北京二店' },
    { code: 'D_3' },
    { name: '无名店' },
    { code: 'D_1', name: '重复门店' }
  ]
  assert.equal(dealershipSelectLabel(list[0]), '上海一店（D_1）')
  assert.equal(dealershipSelectLabel(list[1]), '北京二店（D_2）')
  assert.equal(dealershipSelectLabel(list[2]), 'D_3')
  assert.equal(dealershipSelectLabel(list[3]), '无名店')
  assert.equal(dealershipSelectLabel(null), '')
  assert.deepEqual(buildDealershipSelectOptions(list, ''), [
    { value: 'D_1', label: '上海一店（D_1）' },
    { value: 'D_2', label: '北京二店（D_2）' },
    { value: 'D_3', label: 'D_3' }
  ])
  assert.deepEqual(buildDealershipSelectOptions(list, 'D_9'), [
    { value: 'D_1', label: '上海一店（D_1）' },
    { value: 'D_2', label: '北京二店（D_2）' },
    { value: 'D_3', label: 'D_3' },
    { value: 'D_9', label: 'D_9' }
  ])
  assert.deepEqual(buildDealershipSelectOptions(list, 'D_1').filter(item => item.value === 'D_1'), [
    { value: 'D_1', label: '上海一店（D_1）' }
  ])
  assert.deepEqual(buildDealershipSelectOptions(null, 'D_9'), [{ value: 'D_9', label: 'D_9' }])
  assert.deepEqual(buildDealershipSelectOptions([], ''), [])
})

test('车系下拉展示与兜底选项：车系名称（code）、缺省回退与当前值兜底', () => {
  const list = [
    { code: 'S_1', name: '汉EV' },
    { seriesCode: 'S_2', seriesName: '唐DM' },
    { code: 'S_3' },
    { name: '无码车系' },
    { code: 'S_1', name: '重复车系' }
  ]
  assert.equal(seriesOptionValue(list[0]), 'S_1')
  assert.equal(seriesOptionValue(list[1]), 'S_2')
  assert.equal(seriesOptionValue(null), '')
  assert.equal(seriesOptionLabel(list[0]), 'S_1 - 汉EV')
  assert.equal(seriesOptionLabel(list[1]), 'S_2 - 唐DM')
  assert.equal(seriesOptionLabel({ code: 'S_4' }), 'S_4')
  assert.equal(seriesSelectLabel(list[0]), '汉EV（S_1）')
  assert.equal(seriesSelectLabel(list[1]), '唐DM（S_2）')
  assert.equal(seriesSelectLabel(list[2]), 'S_3')
  assert.equal(seriesSelectLabel(list[3]), '无码车系')
  assert.equal(seriesSelectLabel(null), '')
  assert.deepEqual(buildSeriesSelectOptions(list, ''), [
    { value: 'S_1', label: '汉EV（S_1）' },
    { value: 'S_2', label: '唐DM（S_2）' },
    { value: 'S_3', label: 'S_3' }
  ])
  assert.deepEqual(buildSeriesSelectOptions(list, 'S_9'), [
    { value: 'S_1', label: '汉EV（S_1）' },
    { value: 'S_2', label: '唐DM（S_2）' },
    { value: 'S_3', label: 'S_3' },
    { value: 'S_9', label: 'S_9' }
  ])
  assert.deepEqual(buildSeriesSelectOptions(list, 'S_1').filter(item => item.value === 'S_1'), [
    { value: 'S_1', label: '汉EV（S_1）' }
  ])
  assert.deepEqual(buildSeriesSelectOptions(null, 'S_9'), [{ value: 'S_9', label: 'S_9' }])
  assert.deepEqual(buildSeriesSelectOptions([], ''), [])
  assert.deepEqual(filterSeries(list, '汉'), [list[0]])
  assert.deepEqual(filterSeries(list, 's_2'), [list[1]])
  assert.equal(filterSeries(list, '').length, 5)
  assert.deepEqual(filterSeries(null, '汉'), [])
})

test('车系下拉组件 SeriesSelect：可搜索、可手工输入、加载失败降级与兜底', () => {
  const seriesSelectPath = 'src/views/crm/slot/components/SeriesSelect.vue'
  assert.equal(fs.existsSync(path.join(ROOT, seriesSelectPath)), true)
  const select = read(seriesSelectPath)
  assert.match(select, /<el-select/)
  assert.match(select, /filterable/)
  assert.match(select, /:clearable="clearable"/)
  assert.match(select, /:allow-create="allowCreate"/)
  assert.match(select, /:default-first-option="allowCreate"/)
  assert.match(select, /listCrmMetaSeries/)
  assert.match(select, /buildSeriesSelectOptions/)
  assert.match(select, /loadFailed/)
  assert.match(select, /catch \(err\)/)
  assert.match(select, /请选择车系/)
  assert.doesNotMatch(select, /listCrmMetaDealerships/)
})

test('试驾车资源页车系筛选/表单接入 SeriesSelect 且不再使用 el-input', () => {
  const vehicle = read('src/views/crm/vehicle/index.vue')
  assert.match(vehicle, /import SeriesSelect from '@\/views\/crm\/slot\/components\/SeriesSelect\.vue'/)
  assert.match(vehicle, /components: \{ DealershipSelect, SeriesSelect \}/)
  assert.match(vehicle, /<series-select v-model="query\.seriesCode"/)
  assert.match(vehicle, /<series-select[\s\S]*v-model="dialog\.form\.seriesCode"/)
  assert.match(vehicle, /series-select[^>]*width="180px"/)
  assert.match(vehicle, /series-select[\s\S]*placeholder="请选择车系"/)
  assert.match(vehicle, /series-select[\s\S]*@change="handleSearch"/)
  assert.match(vehicle, /:allow-create="true"/)
  assert.match(vehicle, /请选择车系/)
  assert.doesNotMatch(vehicle, /<el-input v-model="query\.seriesCode"/)
  assert.doesNotMatch(vehicle, /<el-input v-model="dialog\.form\.seriesCode"/)
})

test('时段 PUT 载荷不再下发 status 字段', () => {
  const payload = normalizeSlotPayload({
    dealershipCode: 'D_1',
    testDriveDate: '2026-12-26',
    slotCode: 'AM',
    startTime: '09:00',
    endTime: '10:00',
    quota: 2,
    status: 'CLOSED',
    source: 'TEMPLATE'
  })
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'status'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'source'), false)
})

test('CRM CR-002 新增 13 个 API 路径与既有 /slots 兼容', () => {
  const api = read('src/api/crm/index.js')
  const names = [
    'listCrmSlotTemplates',
    'getCrmSlotTemplate',
    'createCrmSlotTemplate',
    'updateCrmSlotTemplate',
    'deleteCrmSlotTemplate',
    'createCrmSlotRule',
    'updateCrmSlotRule',
    'deleteCrmSlotRule',
    'previewCrmSlotBatch',
    'generateCrmSlotBatch',
    'rollCrmSlotGeneration',
    'overrideCrmSlot',
    'listCrmMetaDealerships'
  ]
  names.forEach(name => assert.match(api, new RegExp('export function ' + name + '\\(')))
  assert.match(api, /url: BASE \+ '\/slot-templates'/)
  assert.match(api, /BASE \+ '\/slot-templates\/' \+ encodeURIComponent\(id\)/)
  assert.match(api, /'\/slot-templates\/' \+ encodeURIComponent\(templateId\) \+ '\/rules'/)
  assert.match(api, /BASE \+ '\/slot-rules\/' \+ encodeURIComponent\(id\)/)
  assert.match(api, /url: BASE \+ '\/slots\/batch\/preview'/)
  assert.match(api, /url: BASE \+ '\/slots\/batch\/generate'/)
  assert.match(api, /url: BASE \+ '\/slots\/roll'/)
  assert.match(api, /url: BASE \+ '\/slots\/overrides'/)
  assert.match(api, /url: BASE \+ '\/meta\/dealerships'/)
  assert.match(api, /export function listCrmMetaSeries\(params\)/)
  assert.match(api, /url: BASE \+ '\/meta\/series'/)
  assert.match(api, /method: 'get'\s*,\s*params: params/)
  assert.match(api, /listCrmMetaSeries/)
  assert.match(api, /listCrmSlots/)
  assert.match(api, /createCrmSlot/)
  assert.match(api, /updateCrmSlot/)
  assert.match(api, /deleteCrmSlot/)
})

test('时段配额页三 tab 契约与规范：来源/状态列、关闭/启用、列显隐与分页', () => {
  const slot = read('src/views/crm/slot/index.vue')
  assert.match(slot, /<el-tabs/)
  assert.match(slot, /label="时段配额"/)
  assert.match(slot, /label="时段模板"/)
  assert.match(slot, /label="批量生成"/)
  assert.match(slot, /<slot-template-tab/)
  assert.match(slot, /<slot-batch-tab/)
  assert.match(slot, /overrideCrmSlot/)
  assert.match(slot, /handleToggleStatus/)
  assert.match(slot, /103022/)
  assert.match(slot, /label="来源"/)
  assert.match(slot, /label="状态"/)
  assert.match(slot, /slotSourceLabel/)
  assert.match(slot, /slotStatusLabel/)
  assert.match(slot, /关闭|启用/)
  assert.match(slot, /:page-sizes="\[10, 20, 30, 50\]"/)
  assert.match(slot, /fixed="right"/)
  assert.match(slot, /right-toolbar/)
  assert.match(slot, /v-hasPermi="\['mkt:crm:manage'\]"/)
  assert.match(slot, /禁止填写客户信息/)
})

test('时段模板 tab/抽屉：分页列表、columns2、规则行内新增/编辑/删除', () => {
  const tabPath = 'src/views/crm/slot/components/SlotTemplateTab.vue'
  const drawerPath = 'src/views/crm/slot/components/SlotTemplateFormDrawer.vue'
  assert.equal(fs.existsSync(path.join(ROOT, tabPath)), true)
  assert.equal(fs.existsSync(path.join(ROOT, drawerPath)), true)
  const tab = read(tabPath)
  assert.match(tab, /listCrmSlotTemplates/)
  assert.match(tab, /deleteCrmSlotTemplate/)
  assert.match(tab, /CrmTestDriveSlot#columns2/)
  assert.match(tab, /columns2\[0\]\.visible/)
  assert.match(tab, /right-toolbar/)
  assert.match(tab, /:page-sizes="\[10, 20, 30, 50\]"/)
  assert.match(tab, /fixed="right"/)
  assert.match(tab, /SlotTemplateFormDrawer/)
  assert.match(tab, /v-hasPermi="\['mkt:crm:manage'\]"/)

  const drawer = read(drawerPath)
  assert.match(drawer, /createCrmSlotTemplate/)
  assert.match(drawer, /updateCrmSlotTemplate/)
  assert.match(drawer, /getCrmSlotTemplate/)
  assert.match(drawer, /createCrmSlotRule/)
  assert.match(drawer, /updateCrmSlotRule/)
  assert.match(drawer, /deleteCrmSlotRule/)
  assert.match(drawer, /validateTemplateForm/)
  assert.match(drawer, /validateSlotRuleForm/)
  assert.match(drawer, /CrmTestDriveSlot#columns4/)
  assert.match(drawer, /handleAddRule/)
  assert.match(drawer, /handleEditRule/)
  assert.match(drawer, /handleDeleteRule/)
  assert.match(drawer, /v-hasPermi="\['mkt:crm:manage'\]"/)
  assert.match(drawer, /maxlength="128"/)
  assert.match(drawer, /maxlength="500"/)
  assert.match(drawer, /禁止填写客户信息/)
})

test('时段模板/配额/筛选门店改为可搜索门店下拉（复用 DealershipSelect）', () => {
  const selectPath = 'src/views/crm/slot/components/DealershipSelect.vue'
  assert.equal(fs.existsSync(path.join(ROOT, selectPath)), true)
  const select = read(selectPath)
  assert.match(select, /<el-select/)
  assert.match(select, /filterable/)
  assert.match(select, /:clearable="clearable"/)
  assert.match(select, /:allow-create="allowCreate"/)
  assert.match(select, /:default-first-option="allowCreate"/)
  assert.match(select, /listCrmMetaDealerships/)
  assert.match(select, /buildDealershipSelectOptions/)
  assert.match(select, /loadFailed/)
  assert.match(select, /catch \(err\)/)

  const drawer = read('src/views/crm/slot/components/SlotTemplateFormDrawer.vue')
  assert.doesNotMatch(drawer, /<el-input v-model="form\.dealershipCode"/)
  assert.match(drawer, /<dealership-select/)
  assert.match(drawer, /v-model="form\.dealershipCode"/)
  assert.match(drawer, /allow-create/)
  assert.match(drawer, /请选择门店/)

  const slot = read('src/views/crm/slot/index.vue')
  assert.match(slot, /<dealership-select v-model="query\.dealershipCode"/)
  assert.match(slot, /<dealership-select[\s\S]*v-model="dialog\.form\.dealershipCode"/)
  assert.match(slot, /:disabled="keyLocked"/)
  assert.match(slot, /allow-create/)
  assert.match(slot, /请选择门店/)
  assert.match(slot, /@change="handleSearch"/)
  assert.doesNotMatch(slot, /<el-input v-model="query\.dealershipCode"/)
  assert.doesNotMatch(slot, /<el-input v-model="dialog\.form\.dealershipCode"/)

  const tab = read('src/views/crm/slot/components/SlotTemplateTab.vue')
  assert.match(tab, /<dealership-select v-model="query\.dealershipCode"/)
  assert.match(tab, /@change="handleSearch"/)
  assert.doesNotMatch(tab, /<el-input[^>]*v-model="query\.dealershipCode"/)
})

test('批量生成 tab：全部门店展开、预览/生成/滚动、columns3 与截断提示', () => {
  const batchPath = 'src/views/crm/slot/components/SlotBatchTab.vue'
  assert.equal(fs.existsSync(path.join(ROOT, batchPath)), true)
  const batch = read(batchPath)
  assert.match(batch, /listCrmMetaDealerships/)
  assert.match(batch, /previewCrmSlotBatch/)
  assert.match(batch, /generateCrmSlotBatch/)
  assert.match(batch, /rollCrmSlotGeneration/)
  assert.match(batch, /全部门店/)
  assert.match(batch, /resolveDealershipCodes/)
  assert.match(batch, /CrmTestDriveSlot#columns3/)
  assert.match(batch, /columns3\[0\]\.visible/)
  assert.match(batch, /right-toolbar/)
  assert.match(batch, /truncated/)
  assert.match(batch, /failedCount/)
  assert.match(batch, /dealershipCodes/)
  assert.match(batch, /raw\.allDealerships = false/)
  assert.match(batch, /v-hasPermi="\['mkt:crm:manage'\]"/)
  assert.match(batch, /type="daterange"/)

  const listStyle = read('src/assets/styles/list.scss')
  assert.match(listStyle, /\.el-date-editor\.el-input__inner\.el-date-editor--daterange[\s\S]*width:\s*380px\s*!important/)
})

test('预约试驾确认弹窗销售顾问改为门店员工可搜索下拉（StaffSelect）', () => {
  const staffSelectPath = 'src/views/crm/slot/components/StaffSelect.vue'
  assert.equal(fs.existsSync(path.join(ROOT, staffSelectPath)), true)
  const select = read(staffSelectPath)
  assert.match(select, /<el-select/)
  assert.match(select, /filterable/)
  assert.match(select, /:clearable="clearable"/)
  assert.match(select, /:allow-create="allowCreate"/)
  assert.match(select, /:default-first-option="allowCreate"/)
  assert.match(select, /listDealershipStaff/)
  assert.match(select, /buildStaffSelectOptions/)
  assert.match(select, /dealershipCode/)
  assert.match(select, /loadFailed/)
  assert.match(select, /catch \(err\)/)

  const appointment = read('src/views/crm/appointment/index.vue')
  assert.match(appointment, /StaffSelect/)
  assert.match(appointment, /<staff-select[\s\S]*v-model="confirmDialog\.salesStaffId"/)
  assert.match(appointment, /:dealership-code="confirmDialog\.dealershipCode"/)
  assert.match(appointment, /:allow-create="true"/)
  assert.match(appointment, /请选择销售顾问/)
  assert.doesNotMatch(appointment, /<el-input v-model="confirmDialog\.salesStaffId"/)
  assert.match(appointment, /dealershipCode: row\.dealershipCode/)

  const api = read('src/api/org/dealership/staff.js')
  assert.match(api, /export function listDealershipStaff/)
  assert.match(api, /\/edd-org\/api\/mpt\/dealershipStaff\/v1\/list/)

  const staff = [
    { id: 1, employeeId: 101, employeeCode: 'E001', employeeName: '张三', dealershipCode: 'D_1' },
    { id: 2, employeeId: '102', employeeCode: 'E002', employeeName: '李四', dealershipCode: 'D_1' }
  ]
  assert.equal(staffOptionValue(staff[0]), '101')
  assert.equal(staffOptionValue(staff[1]), '102')
  assert.equal(staffOptionLabel(staff[0]), '张三（E001）')
  assert.equal(staffOptionLabel({ employeeId: 103 }), '103')
  assert.deepEqual(buildStaffSelectOptions(staff, ''), [
    { value: '101', label: '张三（E001）' },
    { value: '102', label: '李四（E002）' }
  ])
  assert.deepEqual(buildStaffSelectOptions(staff, '999'), [
    { value: '101', label: '张三（E001）' },
    { value: '102', label: '李四（E002）' },
    { value: '999', label: '999' }
  ])
  assert.deepEqual(buildStaffSelectOptions(null, 'OLD'), [{ value: 'OLD', label: 'OLD' }])
  assert.equal(filterStaff(staff, '张').length, 1)
  assert.equal(filterStaff(staff, 'E002').length, 1)
  assert.equal(filterStaff(staff, '102').length, 1)
  assert.equal(filterStaff(staff, '').length, 2)
})
