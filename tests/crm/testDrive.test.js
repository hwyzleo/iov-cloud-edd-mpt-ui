const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  APPOINTMENT_STATUS_LABELS,
  VEHICLE_STATUS_LABELS,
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
