const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const babel = require('@babel/core')

const ROOT = path.resolve(__dirname, '../..')
const read = (...segments) => fs.readFileSync(path.resolve(ROOT, ...segments), 'utf8')

const helperPath = path.resolve(ROOT, 'src/utils/iov/rsms.js')
const transpiled = babel.transformFileSync(helperPath, {
  babelrc: false,
  configFile: false,
  plugins: ['@babel/plugin-transform-modules-commonjs']
})
const helperModule = { exports: {}}
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transpiled.code)(helperModule, helperModule.exports, require)

const {
  unwrapApiData,
  normalizePageResponse,
  normalizeListResponse,
  cleanQueryParams,
  applyTimeRange,
  toWallClockIso,
  credentialDisplay,
  usernameDisplay,
  maskSensitiveValue,
  isCredentialConfigured,
  buildServerPlatformPayload,
  buildClientPlatformPayload,
  validatePlatformForm,
  buildVehiclePayload,
  validateVehicleForm,
  buildResendPayload,
  validateResendForm,
  buildAlarmHandlePayload,
  validateAlarmHandleForm,
  buildReportPayload,
  validateReportForm,
  toCsv,
  csvFileName,
  VEHICLE_EXPORT_COLUMNS,
  MESSAGE_EXPORT_COLUMNS,
  ALARM_EXPORT_COLUMNS,
  REPORT_EXPORT_COLUMNS,
  reportTypeLabel,
  reportTypeTagType,
  reportTypeDescription,
  isAuthorityCertifiedPass,
  messageTypeLabel,
  deliveryStatusLabel,
  alarmLevelLabel,
  resendItemResultLabel,
  resendStatusLabel,
  fieldSourceLabel,
  normalizeOpsOverview,
  connectivityResult,
  normalizeIdList
} = helperModule.exports

const apiSource = read('src/api/iov/rsms.js')

// ==================== API 封装静态检查 ====================

test('API 模块：统一前缀 /iov-rsms/api/mpt/rsms/v1 且所有端点路径完整', () => {
  assert.match(apiSource, /RSMS_BASE_URL = '\/iov-rsms\/api\/mpt\/rsms\/v1'/)
  const paths = [
    "'/server-platforms'",
    "'/server-platforms/' + id",
    "'/server-platforms/' + id + '/action/test'",
    "'/client-platforms'",
    "'/client-platforms/' + id",
    "'/client-platforms/' + id + '/action/test'",
    "'/vehicles'",
    "'/vehicles/' + vin",
    "'/vehicles/' + vin + '/history'",
    "'/vehicles/export'",
    "'/messages'",
    "'/messages/' + id",
    "'/messages/export'",
    "'/resend-tasks'",
    "'/resend-tasks/' + id",
    "'/alarms'",
    "'/alarms/' + id",
    "'/alarms/' + id + '/action/handle'",
    "'/alarms/export'",
    "'/reports'",
    "'/reports/' + id",
    "'/reports/export'",
    "'/ops/overview'"
  ]
  paths.forEach(p => {
    assert.ok(apiSource.includes(p), 'API 缺少路径片段: ' + p)
  })
})

test('API 模块：HTTP 方法、参数与请求体严格符合共享契约', () => {
  const expectedFunctions = [
    'listServerPlatforms', 'getServerPlatform', 'addServerPlatform', 'updateServerPlatform',
    'deleteServerPlatform', 'testServerPlatform',
    'listClientPlatforms', 'getClientPlatform', 'addClientPlatform', 'updateClientPlatform',
    'deleteClientPlatform', 'testClientPlatform',
    'listVehicles', 'getVehicle', 'addVehicle', 'updateVehicle', 'getVehicleHistory',
    'exportVehicles',
    'listMessages', 'getMessage', 'exportMessages',
    'addResendTask', 'listResendTasks', 'getResendTask',
    'listAlarms', 'getAlarm', 'handleAlarm', 'exportAlarms',
    'listReports', 'getReport', 'addReport', 'updateReport', 'deleteReport', 'exportReports',
    'getOpsOverview'
  ]
  expectedFunctions.forEach(name => {
    assert.match(apiSource, new RegExp('export function ' + name + '\\('))
  })
  // 列表类统一 GET + params
  ;['listServerPlatforms', 'listClientPlatforms', 'listVehicles', 'listMessages',
    'listResendTasks', 'listAlarms', 'listReports', 'exportVehicles', 'exportMessages',
    'exportAlarms', 'exportReports'].forEach(name => {
    const start = apiSource.indexOf('export function ' + name + '(')
    const end = apiSource.indexOf('\n}', start)
    const fn = apiSource.slice(start, end)
    assert.match(fn, /method: 'get'/, name + ' 必须为 GET')
    if (name.startsWith('list') || name.startsWith('export')) {
      assert.match(fn, /params:/, name + ' 必须携带 params')
    }
  })
  // 写操作方法与 data
  const checks = [
    ['addServerPlatform', "method: 'post'", /data: data/],
    ['updateServerPlatform', "method: 'put'", /data: data/],
    ['deleteServerPlatform', "method: 'delete'", null],
    ['testServerPlatform', "method: 'post'", null],
    ['addClientPlatform', "method: 'post'", /data: data/],
    ['updateClientPlatform', "method: 'put'", /data: data/],
    ['deleteClientPlatform', "method: 'delete'", null],
    ['testClientPlatform', "method: 'post'", null],
    ['addVehicle', "method: 'post'", /data: data/],
    ['updateVehicle', "method: 'put'", /data: data/],
    ['addResendTask', "method: 'post'", /data: data/],
    ['handleAlarm', "method: 'post'", /data: data/],
    ['addReport', "method: 'post'", /data: data/],
    ['updateReport', "method: 'put'", /data: data/],
    ['deleteReport', "method: 'delete'", null]
  ]
  checks.forEach(([name, method, dataPattern]) => {
    const start = apiSource.indexOf('export function ' + name + '(')
    const end = apiSource.indexOf('\n}', start)
    const fn = apiSource.slice(start, end)
    assert.ok(fn.includes(method), name + ' 方法应为 ' + method)
    if (dataPattern) assert.match(fn, dataPattern, name + ' 必须传 data')
  })
  assert.ok(apiSource.includes("'/alarms/' + id + '/action/handle'"))
  assert.ok(apiSource.includes("'/server-platforms/' + id + '/action/test'"))
  assert.ok(apiSource.includes("'/client-platforms/' + id + '/action/test'"))
})

// ==================== 响应/分页兼容 ====================

test('统一 ApiResponse 与分页形态兼容：{code,message,data} + records/items/rows/list/content/数组', () => {
  assert.deepEqual(unwrapApiData({ code: 200, message: 'ok', data: { id: 1 }}), { id: 1 })
  assert.deepEqual(unwrapApiData({ code: 200, msg: 'ok', data: { id: 2 }}), { id: 2 })
  assert.deepEqual(unwrapApiData({ id: 3 }), { id: 3 })

  const cases = [
    { code: 200, message: 'ok', data: { records: [{ id: 1 }], total: 10 }},
    { code: 200, message: 'ok', data: { items: [{ id: 1 }], total: 10 }},
    { code: 200, message: 'ok', data: { rows: [{ id: 1 }], total: 10 }},
    { code: 200, message: 'ok', data: { list: [{ id: 1 }], total: '10' }},
    { code: 200, message: 'ok', data: { content: [{ id: 1 }], totalElements: 10 }},
    { records: [{ id: 1 }], total: 10 }
  ]
  cases.forEach(item => {
    const page = normalizePageResponse(item)
    assert.equal(page.records.length, 1)
    assert.equal(page.total, 10)
  })
  assert.deepEqual(normalizePageResponse({ code: 0, message: 'success', data: [{ id: 1 }] }), {
    records: [{ id: 1 }],
    total: 1
  })
  assert.deepEqual(normalizePageResponse({ code: 200, message: 'ok', data: null }), { records: [], total: 0 })
  assert.deepEqual(normalizePageResponse(null), { records: [], total: 0 })
  assert.deepEqual(normalizeListResponse({ code: 200, message: 'ok', data: [{ vin: 'A' }] }), [{ vin: 'A' }])
  assert.deepEqual(normalizeListResponse({ code: 200, data: { records: [{ vin: 'B' }] }}), [{ vin: 'B' }])
})

test('查询参数清洗：移除空值但保留 false 与 0', () => {
  const cleaned = cleanQueryParams({
    pageNum: 1,
    pageSize: 20,
    keyword: '',
    vin: null,
    enabled: false,
    level: 0,
    status: undefined,
    emptyArray: []
  })
  assert.deepEqual(cleaned, { pageNum: 1, pageSize: 20, enabled: false, level: 0 })
})

test('时间范围转换保留墙钟语义：yyyy-MM-dd HH:mm:ss -> yyyy-MM-ddTHH:mm:ss', () => {
  assert.equal(toWallClockIso('2026-12-31 10:20:30'), '2026-12-31T10:20:30')
  assert.equal(toWallClockIso('2026-12-31 10:20'), '2026-12-31T10:20:00')
  const query = {}
  applyTimeRange(query, ['2026-12-01 00:00:00', '2026-12-31 23:59:59'], 'occurStart', 'occurEnd')
  assert.equal(query.occurStart, '2026-12-01T00:00:00')
  assert.equal(query.occurEnd, '2026-12-31T23:59:59')
  applyTimeRange(query, [], 'occurStart', 'occurEnd')
  assert.equal(query.occurStart, undefined)
  assert.equal(query.occurEnd, undefined)
})

// ==================== 凭据脱敏 ====================

test('凭据脱敏：只展示 credentialConfigured 或脱敏值，绝不回显明文', () => {
  const secret = 'super-secret-plain-token'
  const configuredRow = { credentialConfigured: true, credentialRef: secret }
  const display = credentialDisplay(configuredRow)
  assert.equal(display.includes(secret), false, '不得回显 credentialRef 明文')
  assert.ok(display.includes('已配置') || display.includes('*'))
  assert.equal(isCredentialConfigured(configuredRow), true)
  assert.equal(credentialDisplay({ credentialConfigured: false }), '未配置')
  assert.equal(credentialDisplay({ credentialMasked: 'ab****yz' }), 'ab****yz')
  assert.equal(maskSensitiveValue(secret).includes(secret), false)
  const username = 'operator@example.com'
  const maskedUser = usernameDisplay({ username: username })
  assert.equal(maskedUser.includes(username), false)
  assert.ok(maskedUser.includes('*'))
  assert.equal(usernameDisplay({ usernameMasked: 'op****om' }), 'op****om')
})

test('平台表单 payload：凭据可写但编辑留空不覆盖，不提交 credentialConfigured', () => {
  const addPayload = buildServerPlatformPayload({
    name: ' 国家平台 ',
    code: 'NAT-01',
    regionCode: '310000',
    protocolVersion: '2025',
    endpointUrl: 'https://example.gov.cn/rsms',
    credentialRef: 'ref-001',
    vehicleScope: '[{"vin":"V1"}]',
    messageMapping: '{"0x02":"realtime"}',
    enabled: true,
    accessStatus: 'APPROVED',
    credentialConfigured: true
  }, false)
  assert.equal(addPayload.name, '国家平台')
  assert.equal(addPayload.credentialRef, 'ref-001')
  assert.equal(addPayload.vehicleScope[0].vin, 'V1')
  assert.equal(addPayload.messageMapping['0x02'], 'realtime')
  assert.equal(Object.prototype.hasOwnProperty.call(addPayload, 'credentialConfigured'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(addPayload, 'platformType'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(addPayload, 'username'), false)

  const editPayload = buildServerPlatformPayload({
    name: '国家平台',
    code: 'NAT-01',
    regionCode: '310000',
    protocolVersion: '2025',
    endpointUrl: 'https://example.gov.cn/rsms',
    credentialRef: '',
    vehicleScope: '',
    messageMapping: {},
    enabled: false,
    accessStatus: 'APPROVED'
  }, true)
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'credentialRef'), false, '编辑留空不得提交 credentialRef')
  assert.equal(editPayload.enabled, false)
  assert.deepEqual(editPayload.vehicleScope, [])
})

test('客户端平台 payload：platformType/username 可写，编辑留空不覆盖，表单校验区分', () => {
  const addPayload = buildClientPlatformPayload({
    name: '地方平台',
    code: 'LOC-01',
    platformType: 'LOCAL',
    regionCode: '330100',
    protocolVersion: '2016',
    endpointUrl: 'https://local.example.gov.cn',
    username: 'client-user',
    credentialRef: 'ref-9',
    vehicleScope: '全部车辆',
    messageMapping: {},
    enabled: true,
    accessStatus: 'PENDING'
  }, false)
  assert.equal(addPayload.platformType, 'LOCAL')
  assert.equal(addPayload.username, 'client-user')
  assert.equal(addPayload.credentialRef, 'ref-9')
  assert.equal(validatePlatformForm({
    name: '地方平台', code: 'LOC-01', platformType: 'LOCAL', protocolVersion: '2025',
    endpointUrl: 'https://x', username: 'u'
  }, { client: true, isEdit: false }), '')
  assert.match(validatePlatformForm({ name: '', code: 'x' }, { client: false }), /平台名称/)
  assert.match(validatePlatformForm({
    name: 'n', code: 'c', protocolVersion: '2025', endpointUrl: 'https://x'
  }, { client: true, isEdit: false }), /平台类型|用户名/)

  const editPayload = buildClientPlatformPayload({
    name: '地方平台',
    code: 'LOC-01',
    platformType: 'NATIONAL',
    regionCode: '330100',
    protocolVersion: '2025',
    endpointUrl: 'https://local.example.gov.cn',
    username: '',
    credentialRef: '',
    vehicleScope: '',
    messageMapping: {},
    enabled: true,
    accessStatus: 'APPROVED'
  }, true)
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'credentialRef'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'username'), false)
})

// ==================== 车辆/补报/报警/报告 helper ====================

test('车辆 payload 与校验：VIN 17 位、targetIds 归一化、生效时间', () => {
  const payload = buildVehiclePayload({
    vin: ' lfvw1234567890123 ',
    modelCode: 'M1',
    powerType: 'BEV',
    terminalId: 'T1',
    enterpriseCode: 'E1',
    regionCode: '310000',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    targetIds: 'T-1, T-2'
  })
  assert.equal(payload.vin, 'LFVW1234567890123')
  assert.deepEqual(payload.targetIds, ['T-1', 'T-2'])
  assert.equal(payload.effectiveFrom, '2026-12-31T00:00:00')
  assert.equal(validateVehicleForm({
    vin: 'LFVW1234567890123', modelCode: 'M1', protocolVersion: '2025',
    accessStatus: 'APPROVED', effectiveFrom: '2026-12-31 00:00:00', targetIds: ['T-1']
  }), '')
  assert.match(validateVehicleForm({
    vin: 'SHORT', modelCode: 'M1', protocolVersion: '2025',
    accessStatus: 'APPROVED', effectiveFrom: '2026-12-31 00:00:00', targetIds: ['T-1']
  }), /17/)
  assert.match(validateVehicleForm({
    vin: 'LFVW1234567890123', modelCode: 'M1', protocolVersion: '2025',
    accessStatus: 'APPROVED', effectiveFrom: '2026-12-31 00:00:00', targetIds: []
  }), /目标平台/)
  assert.deepEqual(normalizeIdList(' a, b，c\n'), ['a', 'b', 'c'])
})

test('消息补报 payload：vin/timeRange/targetIds/reason 严格映射并校验', () => {
  const payload = buildResendPayload({
    vin: 'lfvw1234567890123',
    timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'],
    targetIds: 'T1,T2',
    messageIds: 'M1, M2',
    reason: ' 链路异常补发 '
  })
  assert.deepEqual(payload, {
    vin: 'LFVW1234567890123',
    startTime: '2026-12-01T00:00:00',
    endTime: '2026-12-01T01:00:00',
    reason: '链路异常补发',
    messageIds: ['M1', 'M2'],
    targetIds: ['T1', 'T2']
  })
  const minimal = buildResendPayload({
    vin: 'VIN1',
    startTime: '2026-12-01 00:00:00',
    endTime: '2026-12-01 01:00:00',
    reason: 'r'
  })
  assert.equal(Object.prototype.hasOwnProperty.call(minimal, 'targetIds'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(minimal, 'messageIds'), false)
  assert.throws(() => buildResendPayload({ vin: '', reason: 'x' }), /VIN/)
  assert.throws(() => buildResendPayload({ vin: 'V', timeRange: [], reason: 'x' }), /时间范围/)
  assert.throws(() => buildResendPayload({
    vin: 'V', timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'], reason: ''
  }), /原因/)
  assert.notEqual(validateResendForm({ vin: 'V', timeRange: [], reason: 'x' }), '')
})

test('报警处理 payload：{handled,note} 且校验备注，补报结果文案含不可补范围', () => {
  assert.deepEqual(buildAlarmHandlePayload({ handled: true, note: ' 已现场确认 ' }), { handled: true, note: '已现场确认' })
  assert.deepEqual(buildAlarmHandlePayload({ handled: 'false', note: '误报' }), { handled: false, note: '误报' })
  assert.equal(validateAlarmHandleForm({ handled: true, note: '' }), '请输入处理说明')
  assert.equal(validateAlarmHandleForm({ handled: false, note: '已确认误报' }), '')
  assert.equal(resendItemResultLabel('SUCCESS'), '成功')
  assert.equal(resendItemResultLabel('FAILED'), '失败')
  assert.equal(resendItemResultLabel('NOT_ALLOWED'), '不可补范围')
  assert.equal(resendItemResultLabel('OUT_OF_RANGE'), '不可补范围')
  assert.equal(resendStatusLabel('PARTIAL'), '部分成功')
})

test('检测报告 payload 与校验：INTERNAL/PLATFORM_JOINT/THIRD_PARTY 明确区分', () => {
  const payload = buildReportPayload({
    standardVersion: '2025',
    testObject: 'T-Box',
    modelCode: 'M1',
    environment: '{"temp":25}',
    cases: '[{"id":"C1","result":"PASS"}]',
    result: 'PASS',
    evidence: '[{"type":"log"}]',
    defects: '[]',
    reportFile: 'https://files.example/report.pdf',
    reportType: 'THIRD_PARTY'
  })
  assert.deepEqual(payload, {
    standardVersion: '2025',
    testObject: 'T-Box',
    modelCode: 'M1',
    environment: { temp: 25 },
    cases: [{ id: 'C1', result: 'PASS' }],
    result: 'PASS',
    evidence: [{ type: 'log' }],
    defects: [],
    reportFile: 'https://files.example/report.pdf',
    reportType: 'THIRD_PARTY'
  })
  assert.throws(() => buildReportPayload({ reportType: 'INTERNAL_FAKE' }), /报告类型/)
  assert.match(validateReportForm({ standardVersion: '2025', testObject: 'x', modelCode: 'm', reportType: 'INTERNAL', result: 'PASS' }), /^$/)

  assert.equal(reportTypeLabel('INTERNAL'), '内部测试')
  assert.equal(reportTypeLabel('PLATFORM_JOINT'), '平台联合测试')
  assert.equal(reportTypeLabel('THIRD_PARTY'), '第三方检测')
  assert.notEqual(reportTypeLabel('INTERNAL'), reportTypeLabel('THIRD_PARTY'))
  assert.equal(reportTypeTagType('INTERNAL'), 'info')
  assert.equal(reportTypeTagType('THIRD_PARTY'), 'success')
  assert.ok(reportTypeDescription('INTERNAL').length > 0)
  assert.equal(isAuthorityCertifiedPass({ reportType: 'INTERNAL', result: 'PASS' }), false, '内部测试不得显示为主管方认证通过')
  assert.equal(isAuthorityCertifiedPass({ reportType: 'PLATFORM_JOINT', result: 'PASS' }), false)
  assert.equal(isAuthorityCertifiedPass({ reportType: 'THIRD_PARTY', result: 'PASS' }), true)
  assert.equal(reportTypeLabel('INTERNAL').includes('认证'), false)
})

// ==================== 导出 / 枚举 / 运维总览 ====================

test('导出 CSV helper：BOM、表头、转义与必要列完整', () => {
  const csv = toCsv([
    { key: 'vin', label: 'VIN' },
    { key: 'reason', label: '异常原因' }
  ], [
    { vin: 'VIN1', reason: '含,逗号' },
    { vin: 'VIN2', reason: '含"引号"\n换行' }
  ])
  assert.equal(csv.charCodeAt(0), 0xFEFF)
  const lines = csv.slice(1).split('\r\n')
  assert.equal(lines[0], 'VIN,异常原因')
  assert.equal(lines[1], 'VIN1,"含,逗号"')
  assert.equal(lines[2], 'VIN2,"含""引号""\n换行"')
  assert.match(csvFileName('rsms_vehicles'), /^rsms_vehicles_\d{14}\.csv$/)

  const vehicleKeys = VEHICLE_EXPORT_COLUMNS.map(c => c.key)
  ;['vin', 'modelCode', 'protocolVersion', 'accessStatus', 'reportStatus', 'anomalyReason'].forEach(k => {
    assert.ok(vehicleKeys.includes(k), '车辆导出缺少列 ' + k)
  })
  const messageKeys = MESSAGE_EXPORT_COLUMNS.map(c => c.key)
  ;['id', 'vin', 'messageType', 'protocolVersion', 'samplingTime', 'deliveryStatus', 'errorCode'].forEach(k => {
    assert.ok(messageKeys.includes(k), '消息导出缺少列 ' + k)
  })
  const alarmKeys = ALARM_EXPORT_COLUMNS.map(c => c.key)
  ;['id', 'vin', 'level', 'alarmType', 'occurTime', 'clearTime', 'deliveryStatus', 'handled'].forEach(k => {
    assert.ok(alarmKeys.includes(k), '报警导出缺少列 ' + k)
  })
  const reportKeys = REPORT_EXPORT_COLUMNS.map(c => c.key)
  ;['id', 'standardVersion', 'testObject', 'modelCode', 'reportType', 'result'].forEach(k => {
    assert.ok(reportKeys.includes(k), '报告导出缺少列 ' + k)
  })
})

test('枚举文案与标签色：消息/发送/报警/字段来源/运维总览', () => {
  assert.equal(messageTypeLabel('0x02'), '实时信息上报 0x02')
  assert.equal(messageTypeLabel('3'), '补发信息上报 0x03')
  assert.equal(messageTypeLabel('HEARTBEAT'), '心跳 0x07')
  assert.equal(messageTypeLabel('UNKNOWN_X'), 'UNKNOWN_X')
  assert.equal(deliveryStatusLabel('ACKED'), '已确认')
  assert.equal(deliveryStatusLabel('FAILED'), '发送失败')
  assert.equal(alarmLevelLabel(3), '三级报警')
  assert.equal(alarmLevelLabel('LEVEL_4'), '四级报警')
  assert.equal(fieldSourceLabel('RAW'), '原始值')
  assert.equal(fieldSourceLabel('DERIVED'), '业务衍生值')

  const overview = normalizeOpsOverview({
    code: 200,
    message: 'ok',
    data: {
      platformConnection: { online: 2, total: 3 },
      reportBacklog: 12,
      failureRate: 0.035,
      offlineVehicles: 4,
      certExpiring: 1,
      resendTasks: { total: 5, failed: 1, running: 2 }
    }
  })
  assert.equal(overview.platformConnection, '2/3')
  assert.equal(overview.backlog, 12)
  assert.equal(overview.failureRate, '3.50%')
  assert.equal(overview.offlineVehicles, 4)
  assert.equal(overview.certExpiring, 1)
  assert.match(overview.resendTasks, /总 5/)
  assert.deepEqual(connectivityResult({ success: false, message: '超时', testedAt: '2026-12-31T10:00:00' }), {
    success: false,
    message: '超时',
    testedAt: '2026-12-31T10:00:00'
  })
})

// ==================== 六类页面静态检查 ====================

const PAGES = [
  {
    key: 'serverPlatform',
    file: 'src/views/iov/rsms/serverPlatform/index.vue',
    name: 'RsmsServerPlatform',
    perms: ['query', 'add', 'edit', 'delete', 'test']
  },
  {
    key: 'clientPlatform',
    file: 'src/views/iov/rsms/clientPlatform/index.vue',
    name: 'RsmsClientPlatform',
    perms: ['query', 'add', 'edit', 'delete', 'test']
  },
  {
    key: 'vehicle',
    file: 'src/views/iov/rsms/vehicle/index.vue',
    name: 'RsmsVehicle',
    perms: ['query', 'add', 'edit', 'export']
  },
  {
    key: 'message',
    file: 'src/views/iov/rsms/message/index.vue',
    name: 'RsmsMessage',
    perms: ['query', 'resend', 'export']
  },
  {
    key: 'alarm',
    file: 'src/views/iov/rsms/alarm/index.vue',
    name: 'RsmsAlarm',
    perms: ['query', 'handle', 'export']
  },
  {
    key: 'report',
    file: 'src/views/iov/rsms/report/index.vue',
    name: 'RsmsReport',
    perms: ['query', 'add', 'edit', 'delete', 'export']
  }
]

test('六类页面存在、name 正确、路由 component 路径与菜单约定一致', () => {
  PAGES.forEach(page => {
    assert.equal(fs.existsSync(path.resolve(ROOT, page.file)), true, '缺少页面 ' + page.file)
    const source = read(page.file)
    assert.ok(source.includes("name: '" + page.name + "'"), page.file + ' name 应为 ' + page.name)
    assert.ok(source.includes("$t('rsms."), page.file + ' 应接入 i18n')
    assert.ok(source.includes('pageNum') && source.includes('pageSize'), page.file + ' 应使用 pageNum/pageSize 分页')
    assert.ok(source.includes('v-loading'), page.file + ' 应有加载态')
    assert.ok(source.includes('empty-text') || source.includes('noData'), page.file + ' 应有空态')
    assert.ok(source.includes('loadError') || source.includes('detailError'), page.file + ' 应有错误态与重试')
    assert.ok(source.includes('normalizePageResponse'), page.file + ' 应兼容分页响应')
    assert.ok(source.includes('<pagination'), page.file + ' 应使用分页组件')
  })
})

test('六类按钮权限码精确：v-hasPermi 使用契约同名权限且无跨类混用', () => {
  PAGES.forEach(page => {
    const source = read(page.file)
    page.perms.forEach(action => {
      const code = 'iov:rsms:' + page.key + ':' + action
      assert.ok(source.includes("'" + code + "'"), page.file + ' 缺少权限码 ' + code)
    })
    // 页面权限 list 仅作为菜单权限在注释中声明
    assert.ok(source.includes('iov:rsms:' + page.key + ':list'), page.file + ' 应声明页面 list 权限')
    const otherKeys = PAGES.map(p => p.key).filter(k => k !== page.key)
    otherKeys.forEach(other => {
      assert.equal(source.includes('iov:rsms:' + other + ':'), false, page.file + ' 不应混用 ' + other + ' 权限')
    })
    // 每个按钮权限均以 v-hasPermi 数组形式绑定
    page.perms.forEach(action => {
      const code = 'iov:rsms:' + page.key + ':' + action
      assert.match(source, new RegExp('v-hasPermi="\\[\'' + code.replace(/:/g, ':') + '\'\\]"'), page.file + ' 权限未通过 v-hasPermi 绑定: ' + code)
    })
  })
})

test('服务端/客户端平台页面：筛选、表单、凭据不回显、连通性测试结果展示', () => {
  const server = read('src/views/iov/rsms/serverPlatform/index.vue')
  ;['keyword', 'regionCode', 'enabled', 'accessStatus', 'protocolVersion', 'endpointUrl',
    'credentialRef', 'vehicleScope', 'messageMapping', 'name', 'code'].forEach(field => {
    assert.ok(server.includes(field), '服务端平台缺少字段 ' + field)
  })
  assert.ok(server.includes('credentialDisplay'))
  assert.ok(server.includes('buildServerPlatformPayload'))
  assert.ok(server.includes('testServerPlatform'))
  assert.ok(server.includes('connectivityResult'))
  assert.ok(server.includes('testDialog'))
  assert.ok(server.includes('handleDelete'))
  assert.ok(server.includes('$modal.confirm'))
  assert.ok(server.includes('credentialConfigured') || server.includes('currentCredential'))

  const client = read('src/views/iov/rsms/clientPlatform/index.vue')
  ;['platformType', 'username', 'credentialRef', 'platformTypeOptions', 'usernameDisplay'].forEach(s => {
    assert.ok(client.includes(s), '客户端平台缺少 ' + s)
  })
  assert.ok(client.includes("'NATIONAL'") || client.includes('PLATFORM_TYPE_OPTIONS'))
  assert.ok(client.includes('buildClientPlatformPayload'))
  assert.ok(client.includes('testClientPlatform'))
  assert.ok(client.includes('credentialDisplay'))
  assert.ok(client.includes('handleDelete'))
})

test('上报车辆页面：运维总览卡片、筛选、详情/历史、准入编辑与 CSV 导出', () => {
  const source = read('src/views/iov/rsms/vehicle/index.vue')
  ;['getOpsOverview', 'normalizeOpsOverview', 'overviewCards', 'platformConnection', 'backlog',
    'failureRate', 'offlineVehicles', 'certExpiring', 'resendTasks',
    'vin', 'modelCode', 'terminalId', 'regionCode', 'accessStatus', 'reportStatus',
    'getVehicle(', 'getVehicleHistory(', 'targetIds', 'protocolVersion', 'effectiveFrom',
    'exportVehicles', 'toCsv', 'VEHICLE_EXPORT_COLUMNS', 'saveAs', 'csvFileName',
    'lastSamplingTime', 'lastReceiveTime', 'lastForwardTime', 'lastAckTime', 'anomalyReason'].forEach(s => {
    assert.ok(source.includes(s), '上报车辆页面缺少 ' + s)
  })
  assert.ok(source.includes('historyTitle') || source.includes('historyTitle'))
  assert.ok(source.includes('accessHistory') && source.includes('targetHistory'))
})

test('国标消息历史页面：全筛选、原始报文/解析字段 raw-derived、逐跳记录、补报与任务列表/详情、导出', () => {
  const source = read('src/views/iov/rsms/message/index.vue')
  ;['vin', 'messageType', 'protocolVersion', 'samplingTimeStart', 'samplingTimeEnd', 'targetId',
    'deliveryStatus', 'errorCode', 'keyword',
    'rawHexDisplay', 'rawBase64Display', 'parsedFieldRows', 'fieldSourceLabel',
    'fieldSourceTagType', 'deliveryRecords',
    'buildResendPayload', 'validateResendForm', 'addResendTask', 'listResendTasks', 'getResendTask',
    'resendForm', 'resendResultItems', 'resendDetailItems', 'resendItemResultLabel',
    'exportMessages', 'MESSAGE_EXPORT_COLUMNS', 'toCsv'].forEach(s => {
    assert.ok(source.includes(s), '消息页面缺少 ' + s)
  })
  assert.ok(source.includes('type="datetimerange"'))
  assert.ok(source.includes('applyTimeRange'))
  assert.ok(source.includes('samplingTimeStart') && source.includes('samplingTimeEnd'))
})

test('国标报警历史页面：全筛选、详情数据/关联报文/转发确认/处理记录、标记处理与导出', () => {
  const source = read('src/views/iov/rsms/alarm/index.vue')
  ;['vin', 'level', 'alarmType', 'occurStart', 'occurEnd', 'clearStart', 'clearEnd',
    'deliveryStatus', 'handled', 'getAlarm(', 'beforeData', 'afterData', 'relatedMessages',
    'forwardAck', 'handleRecords', 'buildAlarmHandlePayload', 'validateAlarmHandleForm',
    'handleAlarm(', 'exportAlarms', 'ALARM_EXPORT_COLUMNS', 'toCsv'].forEach(s => {
    assert.ok(source.includes(s), '报警页面缺少 ' + s)
  })
  assert.ok(source.includes('applyTimeRange'))
  assert.ok(source.includes('occurRange') && source.includes('clearRange'))
  assert.ok(source.includes('不改变原始报警事实'))
})

test('国标检测报告页面：筛选、表单字段、报告类型区分与内部测试提示、删除/导出', () => {
  const source = read('src/views/iov/rsms/report/index.vue')
  ;['standardVersion', 'testObject', 'modelCode', 'reportType', 'result', 'keyword',
    'environment', 'cases', 'evidence', 'defects', 'reportFile',
    'buildReportPayload', 'validateReportForm', 'reportTypeLabel', 'reportTypeDescription',
    'isAuthorityCertifiedPass', 'deleteReport', 'exportReports', 'REPORT_EXPORT_COLUMNS', 'toCsv'].forEach(s => {
    assert.ok(source.includes(s), '报告页面缺少 ' + s)
  })
  assert.ok(source.includes('internalNotice'))
  assert.ok(source.includes('INTERNAL'))
  assert.ok(source.includes('PLATFORM_JOINT'))
  assert.ok(source.includes('THIRD_PARTY'))
})

test('i18n：rsms 命名空间在中英文语言包对称存在', () => {
  const zhSource = read('src/lang/zh.js')
  const enSource = read('src/lang/en.js')
  assert.ok(zhSource.includes('rsms: {'))
  assert.ok(enSource.includes('rsms: {'))
  ;['serverPlatform', 'clientPlatform', 'vehicle', 'message', 'alarm', 'report'].forEach(key => {
    assert.ok(zhSource.includes(key + ': {'), 'zh 缺少 rsms.' + key)
    assert.ok(enSource.includes(key + ': {'), 'en 缺少 rsms.' + key)
  })
})
