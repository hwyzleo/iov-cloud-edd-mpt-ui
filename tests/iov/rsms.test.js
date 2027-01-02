const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const babel = require('@babel/core')

const ROOT = path.resolve(__dirname, '../..')
const read = (...segments) => fs.readFileSync(path.resolve(ROOT, ...segments), 'utf8')

function loadEsModule(filePath, customRequire) {
  const transpiled = babel.transformFileSync(filePath, {
    babelrc: false,
    configFile: false,
    plugins: ['@babel/plugin-transform-modules-commonjs']
  })
  const module = { exports: {} }
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transpiled.code)(
    module,
    module.exports,
    customRequire || require
  )
  return module.exports
}

const helperPath = path.resolve(ROOT, 'src/utils/iov/rsms.js')
const helperModule = loadEsModule(helperPath)

const {
  unwrapApiData,
  normalizePageResponse,
  normalizeListResponse,
  cleanQueryParams,
  applyTimeRange,
  toWallClockIso,
  toInstantIso,
  credentialDisplay,
  usernameDisplay,
  maskSensitiveValue,
  isCredentialConfigured,
  encryptKeyDisplay,
  isEncryptKeyConfigured,
  accountPasswordDisplay,
  isAccountPasswordConfigured,
  buildServerPlatformPayload,
  buildClientPlatformPayload,
  buildClientPlatformAccountPayload,
  validateClientPlatformAccountForm,
  buildClientPlatformCommandPayload,
  validateClientPlatformCommandForm,
  validateServerPlatformForm,
  validateClientPlatformForm,
  validatePlatformForm,
  buildVehiclePayload,
  validateVehicleForm,
  isVersionConflictError,
  latestRowVersionOf,
  applyLatestRowVersion,
  POWER_TYPE_OPTIONS,
  normalizePowerTypeValue,
  isPowerTypeValid,
  powerTypeLabel,
  formatModelOptionLabel,
  normalizeModelOptions,
  mergeModelOptions,
  ensureModelOption,
  ACCESS_STATUS_OPTIONS,
  VEHICLE_ACCESS_STATUS_OPTIONS,
  REPORT_STATUS_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  RESEND_STATUS_OPTIONS,
  RESEND_ITEM_STATUS_OPTIONS,
  COMMAND_TYPE_OPTIONS,
  COMMAND_TYPE_MAP,
  ALARM_TYPE_OPTIONS,
  ALARM_TYPE_MAP,
  VALIDATION_STATUS_OPTIONS,
  REPORT_TYPE_OPTIONS,
  REPORT_RESULT_OPTIONS,
  ENCRYPT_TYPE_OPTIONS,
  SESSION_STATE_OPTIONS,
  COMMAND_STATUS_OPTIONS,
  ALARM_LEVEL_OPTIONS,
  HANDLED_OPTIONS,
  ENABLED_OPTIONS,
  PLATFORM_TYPE_OPTIONS,
  PLATFORM_TYPE_MAP,
  SERVER_PLATFORM_TYPE_OPTIONS,
  SERVER_PLATFORM_TYPE_MAP,
  MESSAGE_TYPE_OPTIONS,
  PROTOCOL_VERSION_OPTIONS,
  accessStatusLabel,
  accessStatusTagType,
  reportStatusLabel,
  reportStatusTagType,
  deliveryStatusTagType,
  resendStatusTagType,
  resendItemResultTagType,
  alarmTypeLabel,
  alarmTypeTagType,
  validationStatusLabel,
  validationStatusTagType,
  platformTypeLabel,
  normalizeProtocolVersion,
  isProtocolVersionValid,
  normalizeAccessStatusValue,
  isAccessStatusValid,
  buildResendPayload,
  validateResendForm,
  buildAlarmHandlePayload,
  validateAlarmHandleForm,
  buildReportPayload,
  buildReportItemPayload,
  validateReportForm,
  formatLocalDateTime,
  defaultGenerateReportTimeRange,
  defaultGenerateReportForm,
  buildGenerateReportPayload,
  validateGenerateReportForm,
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
  normalizeIdList,
  serverPlatformTypeLabel,
  serverPlatformTypeTagType,
  runStateLabel,
  runStateTagType,
  encryptTypeLabel,
  encryptTypeTagType,
  sessionStateLabel,
  sessionStateTagType,
  commandStatusLabel,
  commandStatusTagType,
  commandTypeLabel,
  loginResultLabel,
  loginResultTagType,
  targetDisplay,
  messageTargetList,
  messageTargetText,
  messageTargetsText,
  messageTargetTooltip,
  messageDeliveryStatus,
  messageTargetsStatusText,
  alarmOccurredTime,
  alarmClearedTime,
  alarmRowId,
  vehicleRowNeedsTargetDetail,
  vehicleRowTargets,
  mergeVehicleTargetSummary,
  vehicleClientPlatformsText,
  vehicleAbnormalReason
} = helperModule

const apiSource = read('src/api/iov/rsms.js')

// ==================== API 封装静态检查 ====================

test('API 模块：统一前缀 /iov-rsms/api/mpt/rsms/v1 且所有端点路径完整', () => {
  assert.match(apiSource, /RSMS_BASE_URL = '\/iov-rsms\/api\/mpt\/rsms\/v1'/)
  const paths = [
    "'/server-platforms'",
    "'/server-platforms/options'",
    "'/server-platforms/' + id",
    "'/server-platforms/' + id + '/action/test'",
    "'/server-platforms/' + id + '/status'",
    "'/client-platforms'",
    "'/client-platforms/' + id",
    "'/client-platforms/' + id + '/action/test'",
    "'/client-platforms/' + id + '/action/enable'",
    "'/client-platforms/' + id + '/action/disable'",
    "'/client-platforms/' + id + '/accounts'",
    "'/client-platforms/' + id + '/accounts/' + accountId",
    "'/client-platforms/' + id + '/login-history'",
    "'/client-platforms/' + id + '/session'",
    "'/client-platforms/' + id + '/commands'",
    "'/vehicles'",
    "'/vehicles/' + vin",
    "'/vehicles/' + vin + '/history'",
    "'/vehicles/' + vin + '/latest-state'",
    "'/vehicles/' + vin + '/trajectory'",
    "'/vehicles/' + vin + '/energy'",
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
    "'/reports/generate'",
    "'/ops/overview'"
  ]
  paths.forEach(p => {
    assert.ok(apiSource.includes(p), 'API 缺少路径片段: ' + p)
  })
})

test('API 模块：HTTP 方法、参数与请求体严格符合共享契约', () => {
  const expectedFunctions = [
    'listServerPlatforms', 'listServerPlatformOptions', 'getServerPlatform', 'addServerPlatform',
    'updateServerPlatform', 'deleteServerPlatform', 'testServerPlatform', 'getServerPlatformStatus',
    'listClientPlatforms', 'getClientPlatform', 'addClientPlatform', 'updateClientPlatform',
    'deleteClientPlatform', 'testClientPlatform', 'enableClientPlatform', 'disableClientPlatform',
    'listClientPlatformAccounts', 'addClientPlatformAccount', 'updateClientPlatformAccount',
    'deleteClientPlatformAccount', 'listClientPlatformLoginHistory', 'getClientPlatformSession',
    'listClientPlatformCommands', 'createClientPlatformCommand',
    'listVehicles', 'getVehicle', 'addVehicle', 'updateVehicle', 'getVehicleHistory',
    'getVehicleLatestState', 'getVehicleTrajectory', 'getVehicleEnergy', 'exportVehicles',
    'listMessages', 'getMessage', 'exportMessages',
    'addResendTask', 'listResendTasks', 'getResendTask',
    'listAlarms', 'getAlarm', 'handleAlarm', 'exportAlarms',
    'listReports', 'getReport', 'addReport', 'updateReport', 'deleteReport', 'exportReports',
    'generateReport', 'getOpsOverview'
  ]
  expectedFunctions.forEach(name => {
    assert.match(apiSource, new RegExp('export function ' + name + '\\('))
  })
  // 列表类统一 GET + params（options/session/status 为 GET 无参数）
  ;['listServerPlatforms', 'listServerPlatformOptions', 'getServerPlatformStatus',
    'listClientPlatforms', 'listClientPlatformAccounts', 'listClientPlatformLoginHistory',
    'getClientPlatformSession', 'listClientPlatformCommands',
    'listVehicles', 'getVehicleLatestState', 'getVehicleTrajectory', 'getVehicleEnergy',
    'listMessages', 'listResendTasks', 'listAlarms', 'listReports',
    'exportVehicles', 'exportMessages', 'exportAlarms', 'exportReports'].forEach(name => {
    const start = apiSource.indexOf('export function ' + name + '(')
    const end = apiSource.indexOf('\n}', start)
    const fn = apiSource.slice(start, end)
    assert.match(fn, /method: 'get'/, name + ' 必须为 GET')
    const paramGetEndpoints = [
      'listServerPlatforms', 'listClientPlatforms', 'listClientPlatformLoginHistory',
      'listClientPlatformCommands', 'listVehicles', 'listMessages', 'listResendTasks',
      'listAlarms', 'listReports', 'exportVehicles', 'exportMessages', 'exportAlarms',
      'exportReports', 'getVehicleTrajectory', 'getVehicleEnergy'
    ]
    if (paramGetEndpoints.includes(name)) {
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
    ['enableClientPlatform', "method: 'post'", null],
    ['disableClientPlatform', "method: 'post'", null],
    ['addClientPlatformAccount', "method: 'post'", /data: data/],
    ['updateClientPlatformAccount', "method: 'put'", /data: data/],
    ['deleteClientPlatformAccount', "method: 'delete'", null],
    ['createClientPlatformCommand', "method: 'post'", /data: data/],
    ['addVehicle', "method: 'post'", /data: data/],
    ['updateVehicle', "method: 'put'", /data: data/],
    ['addResendTask', "method: 'post'", /data: data/],
    ['handleAlarm', "method: 'post'", /data: data/],
    ['addReport', "method: 'post'", /data: data/],
    ['updateReport', "method: 'put'", /data: data/],
    ['deleteReport', "method: 'delete'", null],
    ['generateReport', "method: 'post'", /data: data/]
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
  assert.ok(apiSource.includes("'/server-platforms/' + id + '/status'"))
  assert.ok(apiSource.includes("'/client-platforms/' + id + '/login-history'"))
  assert.ok(apiSource.includes("'/client-platforms/' + id + '/session'"))
  assert.ok(apiSource.includes("'/vehicles/' + vin + '/latest-state'"))
  const generateStart = apiSource.indexOf('export function generateReport(')
  const generateEnd = apiSource.indexOf('\n}', generateStart)
  const generateFn = apiSource.slice(generateStart, generateEnd)
  assert.ok(generateFn.includes("url: base() + '/reports/generate'"), 'generateReport 必须指向 /reports/generate')
  assert.match(generateFn, /data: data/, 'generateReport 必须直接透传 data')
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

test('时间转换：toWallClockIso 保留墙钟语义，applyTimeRange 输出 ISO Instant', () => {
  assert.equal(toWallClockIso('2026-12-31 10:20:30'), '2026-12-31T10:20:30')
  assert.equal(toWallClockIso('2026-12-31 10:20'), '2026-12-31T10:20:00')

  const expectedStart = new Date(2026, 11, 1, 0, 0, 0).toISOString()
  const expectedEnd = new Date(2026, 11, 31, 23, 59, 59).toISOString()
  const query = {}
  applyTimeRange(query, ['2026-12-01 00:00:00', '2026-12-31 23:59:59'], 'occurStart', 'occurEnd')
  assert.equal(query.occurStart, expectedStart)
  assert.equal(query.occurEnd, expectedEnd)
  assert.ok(query.occurStart.endsWith('Z'))
  assert.ok(query.occurEnd.endsWith('Z'))
  applyTimeRange(query, [], 'occurStart', 'occurEnd')
  assert.equal(query.occurStart, undefined)
  assert.equal(query.occurEnd, undefined)
})

test('toInstantIso：无时区按浏览器本地时间转 UTC，带时区规范为 ISO Instant，空值/非法输入容错', () => {
  assert.equal(toInstantIso(null), undefined)
  assert.equal(toInstantIso(undefined), undefined)
  assert.equal(toInstantIso(''), undefined)
  assert.equal(toInstantIso('   '), undefined)

  const expectedFull = new Date(2026, 11, 31, 22, 20, 11)
  ;['2026-12-31 22:20:11', '2026-12-31T22:20:11'].forEach(input => {
    const result = toInstantIso(input)
    assert.ok(result.endsWith('Z'), input + ' 应输出带 Z 的 ISO Instant')
    assert.equal(new Date(result).getTime(), expectedFull.getTime())
  })
  const expectedMinute = new Date(2026, 11, 31, 22, 20, 0)
  ;['2026-12-31 22:20', '2026-12-31T22:20'].forEach(input => {
    const result = toInstantIso(input)
    assert.ok(result.endsWith('Z'), input + ' 应输出带 Z 的 ISO Instant')
    assert.equal(new Date(result).getTime(), expectedMinute.getTime())
  })

  assert.equal(toInstantIso('2026-12-31T22:20:11Z'), '2026-12-31T22:20:11Z')
  assert.equal(toInstantIso('2026-12-31T22:20:11.123Z'), '2026-12-31T22:20:11.123Z')
  assert.equal(toInstantIso('2026-12-31T22:20:11+08:00'), '2026-12-31T22:20:11+08:00')
  assert.equal(new Date(toInstantIso('2026-12-31T22:20:11+08:00')).toISOString(), '2026-12-31T14:20:11.000Z')
  assert.equal(toInstantIso('2026-12-31T22:20Z'), '2026-12-31T22:20:00Z')

  assert.deepEqual(toInstantIso(['2026-12-31 22:20:11', null]), [expectedFull.toISOString(), undefined])
  assert.equal(toInstantIso('not-a-time'), 'not-a-time')
  assert.equal(toInstantIso('2026-02-30 10:00:00'), '2026-02-30 10:00:00')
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

test('客户端平台密钥与账号密码只写脱敏：仅展示配置状态/脱敏值', () => {
  const keyRow = { encryptKey: 'plain-aes-key-001', encryptKeyConfigured: true, encryptKeyMasked: 'pl****01' }
  assert.equal(isEncryptKeyConfigured(keyRow), true)
  assert.equal(encryptKeyDisplay(keyRow), 'pl****01')
  assert.equal(encryptKeyDisplay(keyRow).includes('plain-aes-key-001'), false)

  const configuredOnly = { encryptKey: 'plain-aes-key-002', encryptKeyConfigured: true }
  const keyDisplay = encryptKeyDisplay(configuredOnly)
  assert.equal(keyDisplay.includes('plain-aes-key-002'), false)
  assert.ok(keyDisplay.includes('已配置'))
  assert.equal(isEncryptKeyConfigured({ encryptKeyConfigured: false }), false)
  assert.equal(encryptKeyDisplay({}), '未配置')

  const account = { username: 'u1', password: 'plain-password-001', passwordConfigured: true }
  assert.equal(isAccountPasswordConfigured(account), true)
  assert.equal(accountPasswordDisplay(account).includes('plain-password-001'), false)
  assert.ok(accountPasswordDisplay(account).includes('已配置'))
  assert.equal(accountPasswordDisplay({ passwordMasked: 'pa****01' }), 'pa****01')
  assert.equal(accountPasswordDisplay({ passwordConfigured: false }), '未配置')
})

test('服务端平台 payload：新语义字段、只写凭据、编辑留空不覆盖', () => {
  const addPayload = buildServerPlatformPayload({
    code: ' NPS-01 ',
    name: ' 国家监管平台 ',
    type: '1',
    url: ' https://example.gov.cn/rsms ',
    port: '8443',
    protocol: '2025',
    readWriteSync: true,
    heartbeat: true,
    description: ' 国家平台 ',
    enabled: true,
    accessStatus: 'APPROVED',
    credentialRef: ' ref-001 ',
    credentialValue: 'secret-token-001',
    connectionParams: '{"timeout":30}',
    networkParams: '{"mode":"tcp"}',
    securityParams: '{"tls":true}',
    certExpireTime: '2027-01-01 00:00:00',
    rowVersion: 3,
    credentialConfigured: true,
    credentialMasked: 'se****01',
    regionCode: 'legacy-not-sent',
    platformType: 'SERVER'
  }, false)
  assert.equal(addPayload.code, 'NPS-01')
  assert.equal(addPayload.name, '国家监管平台')
  assert.equal(addPayload.type, '1')
  assert.equal(addPayload.url, 'https://example.gov.cn/rsms')
  assert.equal(addPayload.port, 8443)
  assert.equal(addPayload.protocol, '2025')
  assert.equal(addPayload.readWriteSync, true)
  assert.equal(addPayload.heartbeat, true)
  assert.equal(addPayload.description, '国家平台')
  assert.equal(addPayload.enabled, true)
  assert.equal(addPayload.accessStatus, 'APPROVED')
  assert.equal(addPayload.credentialRef, 'ref-001')
  assert.equal(addPayload.credentialValue, 'secret-token-001')
  assert.equal(addPayload.connectionParams, '{"timeout":30}')
  assert.equal(addPayload.networkParams, '{"mode":"tcp"}')
  assert.equal(addPayload.securityParams, '{"tls":true}')
  assert.equal(addPayload.certExpireTime, new Date(2027, 0, 1, 0, 0, 0).toISOString())
  assert.ok(addPayload.certExpireTime.endsWith('Z'))
  assert.equal(new Date(addPayload.certExpireTime).getTime(), new Date(2027, 0, 1, 0, 0, 0).getTime())
  assert.equal(addPayload.rowVersion, 3)
  ;['credentialConfigured', 'credentialMasked', 'credentialConfigured', 'regionCode', 'platformType'].forEach(key => {
    assert.equal(Object.prototype.hasOwnProperty.call(addPayload, key), false, '不得提交 ' + key)
  })

  const editPayload = buildServerPlatformPayload({
    code: 'NPS-01',
    name: '国家监管平台',
    type: 2,
    url: 'https://local.example.gov.cn',
    port: 80,
    protocol: '2016',
    readWriteSync: false,
    heartbeat: false,
    description: '',
    enabled: false,
    accessStatus: 'SUSPENDED',
    credentialRef: '',
    credentialValue: '',
    connectionParams: '',
    networkParams: '',
    securityParams: '',
    rowVersion: 5,
    credentialConfigured: true
  }, true)
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'credentialRef'), false, '编辑留空不得提交 credentialRef')
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'credentialValue'), false, '编辑留空不得提交 credentialValue')
  assert.equal(editPayload.connectionParams, '')
  assert.equal(editPayload.enabled, false)
  assert.equal(editPayload.type, '2')
  assert.equal(editPayload.rowVersion, 5)
})

test('服务端平台校验：code/name/type/url/port/protocol 必填且端口合法', () => {
  const valid = {
    code: 'NPS-01', name: '国家平台', type: 1, url: 'https://example.gov.cn', port: 8080, protocol: '2025'
  }
  assert.equal(validateServerPlatformForm(valid), '')
  assert.match(validateServerPlatformForm({ ...valid, name: '' }), /平台名称/)
  assert.match(validateServerPlatformForm({ ...valid, code: '' }), /平台编码/)
  assert.match(validateServerPlatformForm({ ...valid, type: 9 }), /平台类型/)
  assert.match(validateServerPlatformForm({ ...valid, url: '' }), /平台地址/)
  assert.match(validateServerPlatformForm({ ...valid, port: 70000 }), /端口/)
  assert.match(validateServerPlatformForm({ ...valid, protocol: '' }), /协议/)
  assert.equal(validatePlatformForm(valid, { client: false }), '')
})

test('客户端平台 payload：绑定服务端平台、加密方式、密钥只写、编辑留空不覆盖', () => {
  const addPayload = buildClientPlatformPayload({
    serverPlatformCode: ' NPS-01 ',
    uniqueCode: ' UNIQ-001 ',
    collectFrequency: '10',
    reportFrequency: 30,
    encryptType: '3',
    encryptKey: 'aes-secret-key-001',
    enable: true,
    hostname: ' host-1 ',
    description: ' 企业实例 ',
    vehicleScope: '[{"vin":"V1"}]',
    messageMapping: '{"adapter":"TCP"}',
    accessStatus: 'APPROVED',
    encryptKeyConfigured: true,
    encryptKeyMasked: 'ae****01',
    encryptTypeName: 'AES'
  }, false)
  assert.equal(addPayload.serverPlatformCode, 'NPS-01')
  assert.equal(addPayload.uniqueCode, 'UNIQ-001')
  assert.equal(addPayload.collectFrequency, 10)
  assert.equal(addPayload.reportFrequency, 30)
  assert.equal(addPayload.encryptType, 3)
  assert.equal(addPayload.encryptKey, 'aes-secret-key-001')
  assert.equal(addPayload.enable, true)
  assert.equal(addPayload.hostname, 'host-1')
  assert.equal(addPayload.description, '企业实例')
  assert.equal(addPayload.vehicleScope, '[{"vin":"V1"}]')
  assert.equal(addPayload.messageMapping, '{"adapter":"TCP"}')
  assert.equal(addPayload.accessStatus, 'APPROVED')
  ;['encryptKeyConfigured', 'encryptKeyMasked', 'encryptTypeName'].forEach(key => {
    assert.equal(Object.prototype.hasOwnProperty.call(addPayload, key), false, '不得提交 ' + key)
  })

  const editPayload = buildClientPlatformPayload({
    serverPlatformCode: 'NPS-01',
    uniqueCode: 'UNIQ-001',
    collectFrequency: 10,
    reportFrequency: 30,
    encryptType: 5,
    encryptKey: '',
    enable: false,
    hostname: 'host-1',
    description: '',
    vehicleScope: '',
    messageMapping: {},
    accessStatus: 'SUSPENDED',
    rowVersion: 7,
    encryptKeyConfigured: true
  }, true)
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'encryptKey'), false, '编辑留空不得提交 encryptKey')
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'encryptKeyConfigured'), false)
  assert.equal(editPayload.enable, false)
  assert.equal(editPayload.encryptType, 5)
  assert.equal(editPayload.rowVersion, 7)
  assert.equal(editPayload.vehicleScope, '[]')
  assert.equal(editPayload.messageMapping, '{}')
})

test('客户端平台校验：服务端平台、企业唯一识别码、频率、加密方式', () => {
  const valid = {
    serverPlatformCode: 'NPS-01', uniqueCode: 'UNIQ-001', collectFrequency: 10, reportFrequency: 30, encryptType: 1
  }
  assert.equal(validateClientPlatformForm(valid), '')
  assert.match(validateClientPlatformForm({ ...valid, serverPlatformCode: '' }), /服务端平台/)
  assert.match(validateClientPlatformForm({ ...valid, uniqueCode: '' }), /唯一识别码/)
  assert.match(validateClientPlatformForm({ ...valid, collectFrequency: -1 }), /采集频率/)
  assert.match(validateClientPlatformForm({ ...valid, reportFrequency: 'abc' }), /上报频率/)
  assert.match(validateClientPlatformForm({ ...valid, encryptType: 6 }), /加密方式/)
  assert.equal(validatePlatformForm(valid, { client: true }), '')
})

test('客户端平台账号与命令 payload/校验：密码与参数只写且可留空', () => {
  const addAccount = buildClientPlatformAccountPayload({
    username: ' operator ',
    password: ' plain-password ',
    useLimit: '2',
    enable: false,
    sort: '5',
    description: ' 账号说明 ',
    passwordConfigured: true,
    passwordMasked: 'pl****rd'
  }, false)
  assert.deepEqual(addAccount, {
    username: 'operator',
    password: 'plain-password',
    useLimit: 2,
    enable: false,
    sort: 5,
    description: '账号说明'
  })
  const editAccount = buildClientPlatformAccountPayload({
    username: 'operator',
    password: '',
    useLimit: 0,
    enable: true,
    sort: 99,
    description: '',
    rowVersion: 2,
    passwordConfigured: true
  }, true)
  assert.equal(Object.prototype.hasOwnProperty.call(editAccount, 'password'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(editAccount, 'passwordConfigured'), false)
  assert.equal(editAccount.rowVersion, 2)
  assert.equal(validateClientPlatformAccountForm({ username: 'operator', password: 'x' }, false), '')
  assert.match(validateClientPlatformAccountForm({ username: '', password: 'x' }, false), /用户名/)
  assert.match(validateClientPlatformAccountForm({ username: 'operator', password: '' }, false), /密码/)
  assert.equal(validateClientPlatformAccountForm({ username: 'operator', password: '' }, true), '')

  assert.deepEqual(buildClientPlatformCommandPayload({
    cmdType: 'SYNC_VEHICLE',
    payload: '{"vin":"V1"}',
    traceId: ' trace-1 '
  }), {
    cmdType: 'SYNC_VEHICLE',
    payload: '{"vin":"V1"}',
    traceId: 'trace-1'
  })
  assert.deepEqual(buildClientPlatformCommandPayload({ cmdType: 'LOGIN' }), { cmdType: 'LOGIN' })
  assert.throws(() => buildClientPlatformCommandPayload({ cmdType: '' }), /命令类型/)
  assert.match(validateClientPlatformCommandForm({ cmdType: '' }), /命令类型/)
  assert.equal(validateClientPlatformCommandForm({ cmdType: 'LOGOUT' }), '')
})

// ==================== 车辆/补报/报警/报告 helper ====================

test('车辆 payload 与校验：VIN 17 位、clientPlatformIds、兼容 targetIds、生效时间', () => {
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
    clientPlatformIds: '1, 2'
  })
  assert.equal(payload.vin, 'LFVW1234567890123')
  assert.deepEqual(payload.clientPlatformIds, ['1', '2'])
  assert.equal(payload.effectiveFrom, new Date(2026, 11, 31, 0, 0, 0).toISOString())
  assert.ok(payload.effectiveFrom.endsWith('Z'))
  assert.equal(new Date(payload.effectiveFrom).getTime(), new Date(2026, 11, 31, 0, 0, 0).getTime())
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'targetIds'), false)

  const compatPayload = buildVehiclePayload({
    vin: 'LFVW1234567890123',
    modelCode: 'M1',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    targetIds: '3,4'
  })
  assert.deepEqual(compatPayload.clientPlatformIds, ['3', '4'])

  assert.equal(validateVehicleForm({
    vin: 'LFVW1234567890123', modelCode: 'M1', protocolVersion: '2025',
    accessStatus: 'APPROVED', effectiveFrom: '2026-12-31 00:00:00', clientPlatformIds: [1]
  }), '')
  assert.match(validateVehicleForm({
    vin: 'SHORT', modelCode: 'M1', protocolVersion: '2025',
    accessStatus: 'APPROVED', effectiveFrom: '2026-12-31 00:00:00', clientPlatformIds: [1]
  }), /17/)
  assert.match(validateVehicleForm({
    vin: 'LFVW1234567890123', modelCode: 'M1', protocolVersion: '2025',
    accessStatus: 'APPROVED', effectiveFrom: '2026-12-31 00:00:00', clientPlatformIds: []
  }), /目标客户端平台/)
  assert.deepEqual(normalizeIdList(' a, b，c\n'), ['a', 'b', 'c'])
})

test('车辆动力类型：选项枚举与后端一致、别名归一化、非必填与非法值校验、页面为下拉', () => {
  assert.deepEqual(
    POWER_TYPE_OPTIONS.map(item => item.value).sort(),
    ['FUEL_CELL', 'HYBRID', 'OTHER', 'PLUG_IN_HYBRID', 'PURE_ELECTRIC']
  )
  assert.equal(normalizePowerTypeValue('PURE_ELECTRIC'), 'PURE_ELECTRIC')
  assert.equal(normalizePowerTypeValue('pure_electric'), 'PURE_ELECTRIC')
  assert.equal(normalizePowerTypeValue('BEV'), 'PURE_ELECTRIC')
  assert.equal(normalizePowerTypeValue('bev'), 'PURE_ELECTRIC')
  assert.equal(normalizePowerTypeValue(' PHEV '), 'PLUG_IN_HYBRID')
  assert.equal(normalizePowerTypeValue('fcev'), 'FUEL_CELL')
  assert.equal(normalizePowerTypeValue('plug_in_hybrid'), 'PLUG_IN_HYBRID')
  assert.equal(normalizePowerTypeValue('HYBRID'), 'HYBRID')
  assert.equal(normalizePowerTypeValue('OTHER'), 'OTHER')
  assert.equal(normalizePowerTypeValue(''), '')
  assert.equal(normalizePowerTypeValue('   '), '')
  assert.equal(normalizePowerTypeValue('UNKNOWN'), 'UNKNOWN')
  assert.equal(isPowerTypeValid(''), true)
  assert.equal(isPowerTypeValid('BEV'), true)
  assert.equal(isPowerTypeValid('UNKNOWN'), false)
  assert.equal(powerTypeLabel('PURE_ELECTRIC'), '纯电动')
  assert.equal(powerTypeLabel('bev'), '纯电动')
  assert.equal(powerTypeLabel('PHEV'), '插电混动')
  assert.equal(powerTypeLabel('FCEV'), '燃料电池')
  assert.equal(powerTypeLabel(''), '--')
  assert.equal(powerTypeLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(powerTypeLabel('BEV', key => key === 'rsms.vehicle.powerTypePureElectric' ? 'Pure Electric' : key), 'Pure Electric')

  const base = {
    vin: 'LFVW1234567890123',
    modelCode: 'M1',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    clientPlatformIds: [1]
  }
  assert.equal(buildVehiclePayload({ ...base, powerType: 'PURE_ELECTRIC' }).powerType, 'PURE_ELECTRIC')
  assert.equal(buildVehiclePayload({ ...base, powerType: 'BEV' }).powerType, 'PURE_ELECTRIC')
  assert.equal(buildVehiclePayload({ ...base, powerType: 'phev' }).powerType, 'PLUG_IN_HYBRID')
  assert.equal(buildVehiclePayload({ ...base, powerType: 'FCEV' }).powerType, 'FUEL_CELL')
  assert.equal(buildVehiclePayload({ ...base, powerType: 'HYBRID' }).powerType, 'HYBRID')
  assert.equal(buildVehiclePayload({ ...base, powerType: 'OTHER' }).powerType, 'OTHER')
  assert.equal(buildVehiclePayload({ ...base, powerType: 'UNKNOWN' }).powerType, 'UNKNOWN')
  assert.equal(buildVehiclePayload({ ...base, powerType: '' }).powerType, '')

  assert.equal(validateVehicleForm({ ...base }), '', '可选动力类型为空时不应校验失败')
  assert.equal(validateVehicleForm({ ...base, powerType: '' }), '')
  assert.equal(validateVehicleForm({ ...base, powerType: 'PURE_ELECTRIC' }), '')
  assert.equal(validateVehicleForm({ ...base, powerType: 'BEV' }), '', '历史别名应归一化后通过校验')
  assert.match(validateVehicleForm({ ...base, powerType: 'UNKNOWN' }), /动力类型/)

  const vehicleSource = read('src/views/iov/rsms/vehicle/index.vue')
  assert.equal(vehicleSource.includes('BEV / PHEV / FCEV'), false, '不得再使用误导性的自由输入占位符')
  assert.ok(vehicleSource.includes('POWER_TYPE_OPTIONS'), '动力类型应使用 POWER_TYPE_OPTIONS')
  assert.ok(vehicleSource.includes('v-model="form.powerType"'), '动力类型表单绑定应保留')
  assert.match(vehicleSource, /<el-select[^>]*v-model="form\.powerType"[\s\S]*?clearable/, '动力类型应为可清空下拉选择')
  assert.ok(vehicleSource.includes('v-for="item in powerTypeOptions"'), '动力类型应渲染选项列表')
  assert.ok(vehicleSource.includes('normalizePowerTypeValue(row.powerType'), '编辑回显应归一化历史别名')
  assert.ok(vehicleSource.includes('powerTypeLabel(detail.powerType)'), '详情展示动力类型标签')

  const zh = read('src/lang/zh.js')
  const en = read('src/lang/en.js')
  ;['powerTypePlaceholder', 'powerTypePureElectric', 'powerTypePlugInHybrid',
    'powerTypeFuelCell', 'powerTypeHybrid', 'powerTypeOther'].forEach(key => {
    assert.ok(zh.includes(key + ':'), '中文文案缺少 ' + key)
    assert.ok(en.includes(key + ':'), '英文文案缺少 ' + key)
  })
})

test('Long ID 字符串兼容：车辆/补报/报警/目标展示均保留字符串不丢精度', () => {
  const longId1 = '2138628737221005313'
  const longId2 = '2138628737221005314'
  const vehicleFromArray = buildVehiclePayload({
    vin: 'LFVW1234567890123',
    modelCode: 'M1',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    clientPlatformIds: [longId1, longId2]
  })
  assert.deepEqual(vehicleFromArray.clientPlatformIds, [longId1, longId2])
  const vehicleFromText = buildVehiclePayload({
    vin: 'LFVW1234567890123',
    modelCode: 'M1',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    clientPlatformIds: longId1 + ',' + longId2
  })
  assert.deepEqual(vehicleFromText.clientPlatformIds, [longId1, longId2])
  const vehicleFromLegacy = buildVehiclePayload({
    vin: 'LFVW1234567890123',
    modelCode: 'M1',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    targetIds: [longId1]
  })
  assert.deepEqual(vehicleFromLegacy.clientPlatformIds, [longId1])
  assert.equal(validateVehicleForm({
    vin: 'LFVW1234567890123', modelCode: 'M1', protocolVersion: '2025',
    accessStatus: 'APPROVED', effectiveFrom: '2026-12-31 00:00:00', clientPlatformIds: [longId1]
  }), '')

  assert.deepEqual(normalizeIdList([longId1, longId2]), [longId1, longId2])
  assert.deepEqual(normalizeIdList([1, 2]), ['1', '2'])
  assert.equal(targetDisplay({ clientPlatformId: longId1 }), longId1)
  assert.equal(targetDisplay(longId1), longId1)

  const resend = buildResendPayload({
    vin: 'LFVW1234567890123',
    timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'],
    targetIds: [longId1, longId2],
    messageIds: [longId1],
    reason: '补发'
  })
  assert.deepEqual(resend.targetIds, [longId1, longId2])
  assert.deepEqual(resend.messageIds, [longId1])
  const resendText = buildResendPayload({
    vin: 'LFVW1234567890123',
    timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'],
    targetIds: longId1 + ',' + longId2,
    messageIds: longId1,
    reason: '补发'
  })
  assert.deepEqual(resendText.targetIds, [longId1, longId2])
  assert.deepEqual(resendText.messageIds, [longId1])

  const vehicleSource = read('src/views/iov/rsms/vehicle/index.vue')
  assert.equal(vehicleSource.includes('Number(text)'), false, '车辆目标 ID 不得用 Number 转换')
  const alarmSource = read('src/views/iov/rsms/alarm/index.vue')
  assert.ok(alarmSource.includes('relatedMessageIds'), '报警详情应兼容 relatedMessageIds 字符串数组')
  const clientSource = read('src/views/iov/rsms/clientPlatform/index.vue')
  const serverSource = read('src/views/iov/rsms/serverPlatform/index.vue')
  assert.ok(clientSource.includes('isTesting(scope.row)'), '客户端平台测试加载态应按字符串 ID 比较')
  assert.ok(serverSource.includes('isTesting(scope.row)'), '服务端平台测试加载态应按字符串 ID 比较')
})

test('上报车辆列表目标平台：缺少 targets 时合并详情、已有不覆盖、失败保持 -- 且 Long ID 保真', () => {
  const longId = '2138637185874661378'
  const detail = {
    targets: [{
      clientPlatformId: longId,
      uniqueCode: 'TEST_UNIQUE_001',
      serverPlatformCode: 'SIM-NAT-01',
      serverPlatformName: '国标模拟监管平台'
    }]
  }
  const listRow = { vin: 'LGWEF4A50PH123456', modelCode: 'M1' }
  assert.equal(vehicleRowNeedsTargetDetail(listRow), true)
  assert.equal(vehicleClientPlatformsText(listRow), '--')
  assert.equal(vehicleRowTargets(listRow).length, 0)

  const merged = mergeVehicleTargetSummary(listRow, detail)
  assert.equal(listRow.targets, undefined, '合并不应修改原行')
  assert.equal(merged.targets.length, 1)
  assert.equal(merged.targets[0].clientPlatformId, longId, 'Long ID 保持字符串')
  assert.deepEqual(merged.clientPlatformIds, [longId])
  assert.deepEqual(merged.targetIds, [longId])
  assert.equal(vehicleClientPlatformsText(merged), 'TEST_UNIQUE_001 (SIM-NAT-01)')
  assert.equal(vehicleRowNeedsTargetDetail(merged), false)
  assert.equal(vehicleRowTargets(merged)[0].uniqueCode, 'TEST_UNIQUE_001')

  // 已有 targets 的行不请求、不被详情覆盖
  const existingTargets = [{ clientPlatformId: '1', uniqueCode: 'EXISTING', serverPlatformCode: 'SP-EXIST' }]
  const rowWithTargets = { vin: 'VINEXIST000000001', targets: existingTargets }
  assert.equal(vehicleRowNeedsTargetDetail(rowWithTargets), false)
  const mergedExisting = mergeVehicleTargetSummary(rowWithTargets, detail)
  assert.equal(mergedExisting.targets, existingTargets)
  assert.equal(vehicleClientPlatformsText(mergedExisting), 'EXISTING (SP-EXIST)')

  // 已有 clientPlatformIds 的行也不额外请求
  const rowWithIds = { vin: 'VINIDS00000000001', clientPlatformIds: ['42'] }
  assert.equal(vehicleRowNeedsTargetDetail(rowWithIds), false)
  const mergedIds = mergeVehicleTargetSummary(rowWithIds, detail)
  assert.deepEqual(mergedIds.clientPlatformIds, ['42'])
  assert.equal(vehicleClientPlatformsText(mergedIds), '42')

  // 详情缺失/字段异常：保持 -- 且不抛错
  const emptyRow = { vin: 'VINEMPTY000000001' }
  ;[null, undefined, {}, { targets: null }, { targets: [] }].forEach(badDetail => {
    const result = mergeVehicleTargetSummary(emptyRow, badDetail)
    assert.equal(vehicleClientPlatformsText(result), '--')
  })

  // 详情只有目标 ID 列表时也能展示并保留 Long ID
  const idsOnly = mergeVehicleTargetSummary({ vin: 'VINIDONLY0000001' }, { clientPlatformIds: [longId] })
  assert.equal(idsOnly.clientPlatformIds[0], longId)
  assert.equal(vehicleClientPlatformsText(idsOnly), longId)

  // 直接带 clientPlatformCodes 时优先展示且无需补请求
  const codesRow = { vin: 'VINCODES000000001', clientPlatformCodes: 'CODE-A,CODE-B' }
  assert.equal(vehicleRowNeedsTargetDetail(codesRow), false)
  assert.equal(vehicleClientPlatformsText(codesRow), 'CODE-A,CODE-B')

  // 行内已有 targets 可直接展示
  assert.equal(vehicleClientPlatformsText({ targets: detail.targets }), 'TEST_UNIQUE_001 (SIM-NAT-01)')
})

test('消息补报 payload：vin/timeRange/targetIds/reason 严格映射并校验', () => {
  const payload = buildResendPayload({
    vin: 'lfvw1234567890123',
    timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'],
    targetIds: '1,2',
    messageIds: 'M1, M2',
    reason: ' 链路异常补发 '
  })
  assert.deepEqual(payload, {
    vin: 'LFVW1234567890123',
    startTime: new Date(2026, 11, 1, 0, 0, 0).toISOString(),
    endTime: new Date(2026, 11, 1, 1, 0, 0).toISOString(),
    reason: '链路异常补发',
    messageIds: ['M1', 'M2'],
    targetIds: ['1', '2']
  })
  assert.ok(payload.startTime.endsWith('Z'))
  assert.ok(payload.endTime.endsWith('Z'))
  assert.equal(new Date(payload.startTime).getTime(), new Date(2026, 11, 1, 0, 0, 0).getTime())
  assert.equal(new Date(payload.endTime).getTime(), new Date(2026, 11, 1, 1, 0, 0).getTime())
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
  assert.equal(resendItemResultLabel('ACKED'), '已确认')
  assert.equal(resendItemResultLabel('FAILED'), '失败')
  assert.equal(resendItemResultLabel('NOT_RESENDABLE'), '不可补范围')
  assert.equal(resendStatusLabel('PARTIAL_SUCCESS'), '部分成功')
  assert.equal(resendStatusLabel('COMPLETED'), '已完成')
})

test('检测报告 payload 与校验：INTERNAL/PLATFORM_JOINT/THIRD_PARTY 明确区分，支持 items 子项', () => {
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
    environment: '{"temp":25}',
    cases: '[{"id":"C1","result":"PASS"}]',
    result: 'PASS',
    evidence: '[{"type":"log"}]',
    defects: '[]',
    reportFile: 'https://files.example/report.pdf',
    reportType: 'THIRD_PARTY'
  })
  assert.throws(() => buildReportPayload({ reportType: 'INTERNAL_FAKE' }), /报告类型/)
  assert.match(validateReportForm({ standardVersion: '2025', testObject: 'x', modelCode: 'm', reportType: 'INTERNAL', result: 'PASS' }), /^$/)

  const withItems = buildReportPayload({
    standardVersion: '2025',
    testObject: 'T-Box',
    modelCode: 'M1',
    result: 'PASS',
    reportType: 'PLATFORM_JOINT',
    items: [{
      itemCategory: ' DATA ',
      itemType: 'realtime',
      itemCode: '0x02',
      totalDataCount: '10',
      errorDataCount: '1',
      totalVehicleCount: 2,
      errorVehicleCount: '0',
      description: ' 子项说明 '
    }]
  })
  assert.deepEqual(withItems.items, [{
    itemCategory: 'DATA',
    itemType: 'realtime',
    itemCode: '0x02',
    totalDataCount: 10,
    errorDataCount: 1,
    totalVehicleCount: 2,
    errorVehicleCount: 0,
    description: '子项说明'
  }])
  assert.deepEqual(buildReportItemPayload({}), {
    itemCategory: '',
    itemType: '',
    itemCode: '',
    totalDataCount: null,
    errorDataCount: null,
    totalVehicleCount: null,
    errorVehicleCount: null,
    description: ''
  })
  const emptyItems = buildReportPayload({
    standardVersion: '2025', testObject: 'x', modelCode: 'm', result: 'PASS', reportType: 'INTERNAL', items: []
  })
  assert.deepEqual(emptyItems.items, [])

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

test('生成报告默认时间范围：近 7 天、本地格式 yyyy-MM-dd HH:mm:ss、首尾有序', () => {
  const fixed = new Date(2027, 0, 2, 12, 0, 0)
  assert.equal(formatLocalDateTime(fixed), '2027-01-02 12:00:00')
  assert.equal(formatLocalDateTime(new Date(2027, 0, 2, 3, 4, 5)), '2027-01-02 03:04:05')
  assert.equal(formatLocalDateTime('invalid-date'), '')
  const range = defaultGenerateReportTimeRange(fixed)
  assert.deepEqual(range, ['2026-12-26 12:00:00', '2027-01-02 12:00:00'])
  assert.match(range[0], /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  assert.match(range[1], /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
  assert.ok(new Date(range[0].replace(' ', 'T')).getTime() < new Date(range[1].replace(' ', 'T')).getTime(), 'from 应早于 to')
  const diffDays = Math.round((new Date(range[1].replace(' ', 'T')) - new Date(range[0].replace(' ', 'T'))) / 86400000)
  assert.equal(diffDays, 7)
  const form = defaultGenerateReportForm(fixed)
  assert.deepEqual(form, {
    vin: '',
    modelCode: '',
    timeRange: ['2026-12-26 12:00:00', '2027-01-02 12:00:00'],
    includeSimulator: true,
    protocolVersion: ''
  })
})

test('生成报告 payload：VIN 大写/字段 trim/时间转 UTC ISO/可选字段省略/非法抛错', () => {
  const range = ['2027-01-01 00:00:00', '2027-01-02 23:59:59']
  const payload = buildGenerateReportPayload({
    vin: ' lsvab1234567890ab ',
    modelCode: ' M001 ',
    protocolVersion: ' 2025 ',
    timeRange: range,
    reportType: 'INTERNAL',
    result: 'PASS'
  })
  assert.equal(payload.vin, 'LSVAB1234567890AB')
  assert.equal(payload.modelCode, 'M001')
  assert.equal(payload.protocolVersion, '2025')
  assert.equal(payload.includeSimulator, true, 'includeSimulator 默认 true')
  assert.deepEqual(payload.timeRange, {
    from: toInstantIso(range[0]),
    to: toInstantIso(range[1])
  })
  assert.match(payload.timeRange.from, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  assert.match(payload.timeRange.to, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  assert.equal(payload.reportType, undefined, '不应输出 reportType')
  assert.equal(payload.result, undefined, '不应输出 result')
  assert.deepEqual(Object.keys(payload).sort(), ['includeSimulator', 'modelCode', 'protocolVersion', 'timeRange', 'vin'])

  const minimal = buildGenerateReportPayload({ timeRange: range })
  assert.deepEqual(Object.keys(minimal).sort(), ['includeSimulator', 'timeRange'])
  assert.equal(minimal.includeSimulator, true)

  const emptyOptional = buildGenerateReportPayload({
    vin: '   ',
    modelCode: '  ',
    protocolVersion: '',
    timeRange: range,
    includeSimulator: false
  })
  assert.equal(emptyOptional.vin, undefined)
  assert.equal(emptyOptional.modelCode, undefined)
  assert.equal(emptyOptional.protocolVersion, undefined)
  assert.equal(emptyOptional.includeSimulator, false, 'includeSimulator=false 应透传')

  assert.equal(buildGenerateReportPayload({ timeRange: range, includeSimulator: 'false' }).includeSimulator, false)

  ;[undefined, null, {}, [], ['2027-01-01 00:00:00'], ['', '2027-01-02 00:00:00'],
    ['2027-01-02 00:00:00', '2027-01-01 00:00:00'], ['not-a-date', '2027-01-02 00:00:00']].forEach(bad => {
    assert.throws(() => buildGenerateReportPayload({ timeRange: bad }), /时间范围/, '非法 timeRange 应抛错: ' + JSON.stringify(bad))
  })
})

test('生成报告校验：时间范围必填/合法/顺序，VIN 与车型可空', () => {
  assert.match(validateGenerateReportForm({}), /请选择时间范围/)
  assert.match(validateGenerateReportForm({ timeRange: [] }), /时间范围/)
  assert.match(validateGenerateReportForm({ timeRange: ['2027-01-01 00:00:00'] }), /时间范围/)
  assert.match(validateGenerateReportForm({ timeRange: ['', '2027-01-01 00:00:00'] }), /时间范围/)
  assert.match(validateGenerateReportForm({ timeRange: ['not-a-date', '2027-01-01 00:00:00'] }), /时间范围不合法/)
  assert.match(validateGenerateReportForm({
    timeRange: ['2027-01-02 00:00:00', '2027-01-01 00:00:00']
  }), /时间范围不合法/)
  assert.equal(validateGenerateReportForm({
    timeRange: ['2027-01-01 00:00:00', '2027-01-02 00:00:00']
  }), '')
  assert.equal(validateGenerateReportForm({
    vin: '',
    modelCode: '',
    protocolVersion: '',
    timeRange: ['2027-01-01 00:00:00', '2027-01-02 00:00:00']
  }), '', 'VIN/modelCode/协议可空')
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
  ;['vin', 'modelCode', 'protocolVersion', 'accessStatus', 'reportStatus', 'abnormalReason', 'targetIds'].forEach(k => {
    assert.ok(vehicleKeys.includes(k), '车辆导出缺少列 ' + k)
  })
  assert.equal(vehicleKeys.includes('anomalyReason'), false, '车辆导出异常原因列应使用后端字段 abnormalReason')
  const messageKeys = MESSAGE_EXPORT_COLUMNS.map(c => c.key)
  ;['id', 'vin', 'messageType', 'protocolVersion', 'samplingTime', 'receiveTime',
    'targets', 'deliveryStatus', 'errorCode', 'errorMessage'].forEach(k => {
    assert.ok(messageKeys.includes(k), '消息导出缺少列 ' + k)
  })
  ;['targetId', 'clientPlatformCode', 'uniqueCode', 'serverPlatformCode'].forEach(k => {
    assert.equal(messageKeys.includes(k), false, '消息导出不应保留旧目标字段列 ' + k)
  })
  assert.equal(MESSAGE_EXPORT_COLUMNS.find(c => c.key === 'targets').label, '目标平台')
  assert.equal(MESSAGE_EXPORT_COLUMNS.find(c => c.key === 'deliveryStatus').label, '发送状态')
  const alarmKeys = ALARM_EXPORT_COLUMNS.map(c => c.key)
  ;['alarmId', 'vin', 'level', 'alarmType', 'occurredTime', 'clearedTime', 'status',
    'targets', 'deliveryStatus', 'ackStatus', 'ackTime', 'handled', 'handledTime'].forEach(k => {
    assert.ok(alarmKeys.includes(k), '报警导出缺少列 ' + k)
  })
  ;['occurTime', 'clearTime', 'targetId', 'clientPlatformCode', 'uniqueCode', 'serverPlatformCode', 'note'].forEach(k => {
    assert.equal(alarmKeys.includes(k), false, '报警导出不应保留旧字段列 ' + k)
  })
  assert.equal(ALARM_EXPORT_COLUMNS.find(c => c.key === 'alarmId').label, '报警ID')
  assert.equal(ALARM_EXPORT_COLUMNS.find(c => c.key === 'occurredTime').label, '发生时间')
  assert.equal(ALARM_EXPORT_COLUMNS.find(c => c.key === 'clearedTime').label, '解除时间')
  assert.equal(ALARM_EXPORT_COLUMNS.find(c => c.key === 'targets').label, '目标平台')
  const reportKeys = REPORT_EXPORT_COLUMNS.map(c => c.key)
  ;['id', 'standardVersion', 'testObject', 'modelCode', 'reportType', 'result', 'itemCount'].forEach(k => {
    assert.ok(reportKeys.includes(k), '报告导出缺少列 ' + k)
  })
})

test('车辆异常原因 helper：abnormalReason 优先并兼容 anomalyReason fallback/空值安全/导出取值', () => {
  assert.equal(vehicleAbnormalReason({ abnormalReason: 'FIELD_OUT_OF_RANGE' }), 'FIELD_OUT_OF_RANGE')
  assert.equal(vehicleAbnormalReason({ anomalyReason: 'LEGACY_REASON' }), 'LEGACY_REASON')
  assert.equal(vehicleAbnormalReason({ abnormalReason: 'A', anomalyReason: 'B' }), 'A')
  assert.equal(vehicleAbnormalReason({}), '--')
  assert.equal(vehicleAbnormalReason(null), '--')
  assert.equal(vehicleAbnormalReason(undefined), '--')

  const csv = toCsv(VEHICLE_EXPORT_COLUMNS, [
    { vin: 'VIN1', abnormalReason: 'FIELD_OUT_OF_RANGE' },
    { vin: 'VIN2', anomalyReason: 'LEGACY_REASON' },
    { vin: 'VIN3' }
  ])
  const lines = csv.slice(1).split('\r\n')
  assert.ok(lines[0].includes('异常原因'))
  assert.ok(lines[1].includes('FIELD_OUT_OF_RANGE'), '导出应包含后端 abnormalReason 值')
  assert.ok(lines[2].includes('LEGACY_REASON'), '导出应兼容 anomalyReason fallback')
  assert.ok(lines[3].startsWith('VIN3,'))
  assert.ok(lines[3].endsWith(',--'), '空值导出安全回退 --')
})

test('枚举文案与标签色：消息/发送/报警/字段来源/平台类型/运行状态/加密/会话/命令/目标展示/运维总览', () => {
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

  assert.equal(serverPlatformTypeLabel(1), '国标')
  assert.equal(serverPlatformTypeLabel('2'), '地标')
  assert.equal(serverPlatformTypeLabel(3), '企标')
  assert.equal(serverPlatformTypeTagType(1), 'primary')
  assert.equal(runStateLabel('ONLINE'), '在线')
  assert.equal(runStateLabel('DISCONNECTED'), '断开')
  assert.equal(runStateTagType('ONLINE'), 'success')
  assert.equal(encryptTypeLabel(1), '不加密')
  assert.equal(encryptTypeLabel(2), 'RSA')
  assert.equal(encryptTypeLabel(3), 'AES')
  assert.equal(encryptTypeLabel(4), 'SM2')
  assert.equal(encryptTypeLabel(5), 'SM4')
  assert.equal(encryptTypeTagType(5), 'warning')
  assert.equal(sessionStateLabel('LOGGED_IN'), '已登录')
  assert.equal(sessionStateTagType('FAILED'), 'danger')
  assert.equal(commandStatusLabel('ACKED'), '已确认')
  assert.equal(commandStatusTagType('FAILED'), 'danger')
  assert.equal(commandTypeLabel('SYNC_VEHICLE'), '同步车辆')
  assert.equal(commandTypeLabel('SYNC_PLATFORM'), '同步平台')
  assert.equal(loginResultLabel(1), '成功')
  assert.equal(loginResultLabel(0), '失败')
  assert.equal(loginResultTagType(0), 'danger')

  assert.equal(targetDisplay('42'), '42')
  assert.equal(targetDisplay({ targetId: '5' }), '5')
  const target = { clientPlatformId: 7, clientPlatformCode: 'CP-7', uniqueCode: 'UNIQ-7', serverPlatformCode: 'SP-7' }
  const targetText = targetDisplay(target)
  assert.ok(targetText.includes('UNIQ-7'))
  assert.ok(targetText.includes('CP-7'))
  assert.ok(targetText.includes('SP-7'))
  assert.ok(targetDisplay({ clientPlatformId: 8, uniqueCode: 'U8', serverPlatformCode: 'SP8' }).includes('SP8'))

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
  const conn = connectivityResult({ success: false, message: '超时', testedAt: '2026-12-31T10:00:00' })
  assert.equal(conn.success, false)
  assert.equal(conn.message, '超时')
  assert.equal(conn.diagnostic, '超时')
  assert.equal(conn.testedAt, '2026-12-31T10:00:00')
  assert.equal(connectivityResult({ success: true, message: 'ok', diagnostic: 'TCP 可达' }).diagnostic, 'TCP 可达')
})

// ==================== 消息目标平台 / 投递状态 helper ====================

test('messageTargetList：targets 优先、过滤非法项并归一 deliveryStatus', () => {
  const list = messageTargetList({
    targets: [
      null,
      'bad',
      { clientPlatformId: 1, uniqueCode: 'U1', clientPlatformCode: 'CP1', serverPlatformCode: 'SP1', deliveryStatus: 'ACKED', status: 'SENT' },
      { clientPlatformId: 2, targetId: 20, clientPlatformCode: 'CP2', status: 'FAILED' }
    ]
  })
  assert.equal(list.length, 2)
  assert.equal(list[0].deliveryStatus, 'ACKED')
  assert.equal(list[0].uniqueCode, 'U1')
  assert.equal(list[1].deliveryStatus, 'FAILED')
  assert.equal(list[1].clientPlatformId, 2)
})

test('messageTargetList：无 targets 时从 deliveries 按目标去重合并并取最新状态', () => {
  const row = {
    deliveries: [
      {
        deliveryId: 1, targetId: 10, clientPlatformId: 5, clientPlatformCode: 'CP5', uniqueCode: 'UNIQ5',
        serverPlatformCode: 'SRV5', status: 'SENT', sentTime: '2026-12-01 10:00:00'
      },
      {
        deliveryId: 2, targetId: 20, clientPlatformId: 6, clientPlatformCode: 'CP6', uniqueCode: 'UNIQ6',
        status: 'FAILED', sentTime: '2026-12-01 10:01:00', errorMessage: 'timeout'
      },
      {
        deliveryId: 3, targetId: 10, clientPlatformId: 5, status: 'ACKED', sentTime: '2026-12-01 10:02:00', ackCode: 1
      }
    ]
  }
  const list = messageTargetList(row)
  assert.equal(list.length, 2, '同一目标多次投递只出现一项')
  const first = list.find(t => t.clientPlatformId === 5)
  assert.ok(first)
  assert.equal(first.deliveryStatus, 'ACKED', '取最新一条投递状态')
  assert.equal(first.uniqueCode, 'UNIQ5', '应合并历史投递中的目标显示字段')
  assert.equal(first.clientPlatformCode, 'CP5')
  assert.equal(first.ackCode, 1)
  const second = list.find(t => t.clientPlatformId === 6)
  assert.equal(second.deliveryStatus, 'FAILED')
})

test('messageTargetList：deliveryRecords 兜底、行字段兜底、空值与非法项安全', () => {
  const records = messageTargetList({
    deliveryRecords: [
      { targetId: 9, status: 'SENT', sentTime: '2026-12-01 09:00:00' },
      { targetId: 9, status: 'ACKED', sentTime: '2026-12-01 09:05:00' }
    ]
  })
  assert.equal(records.length, 1)
  assert.equal(records[0].deliveryStatus, 'ACKED')
  assert.equal(records[0].targetId, 9)

  const fallback = messageTargetList({
    clientPlatformId: 7, uniqueCode: 'U7', clientPlatformCode: 'CP7', targetId: 70,
    deliveryStatus: 'SENT'
  })
  assert.equal(fallback.length, 1)
  assert.equal(fallback[0].clientPlatformId, 7)
  assert.equal(fallback[0].uniqueCode, 'U7')
  assert.equal(fallback[0].deliveryStatus, 'SENT')

  assert.deepEqual(messageTargetList({ targets: [] }), [])
  assert.deepEqual(messageTargetList({ targets: [null, 1, 'x'] }), [])
  assert.deepEqual(messageTargetList({ deliveries: [null] }), [])
  assert.deepEqual(messageTargetList({}), [])
  assert.deepEqual(messageTargetList(null), [])
  assert.deepEqual(messageTargetList(undefined), [])
})

test('messageTargetsText / messageTargetText：单目标、多目标中文分号与空值回退', () => {
  const target = {
    clientPlatformId: 1, uniqueCode: 'TEST_UNIQUE_001', clientPlatformCode: 'SIM-NAT-01',
    deliveryStatus: 'ACKED'
  }
  assert.equal(messageTargetText(target), 'TEST_UNIQUE_001 (SIM-NAT-01)')
  assert.equal(messageTargetsText({ targets: [target] }), 'TEST_UNIQUE_001 (SIM-NAT-01)')
  const multi = messageTargetsText({
    targets: [
      target,
      { clientPlatformId: 2, uniqueCode: 'UNIQ2', clientPlatformCode: 'CP2', deliveryStatus: 'SENT' }
    ]
  })
  assert.equal(multi, 'TEST_UNIQUE_001 (SIM-NAT-01)；UNIQ2 (CP2)')
  assert.equal(messageTargetsText({ targets: [] }), '未转发')
  assert.equal(messageTargetsText({}), '未转发')
  assert.equal(messageTargetsText({}, '--'), '--')
})

test('messageTargetTooltip：包含目标文本、状态中文、ackCode 0x 格式与错误摘要', () => {
  const tip = messageTargetTooltip({
    targets: [
      {
        clientPlatformId: 1, uniqueCode: 'U1', clientPlatformCode: 'CP1',
        deliveryStatus: 'ACKED', ackCode: 1
      },
      {
        clientPlatformId: 2, uniqueCode: 'U2', clientPlatformCode: 'CP2',
        deliveryStatus: 'FAILED', errorMessage: '连接超时'
      }
    ]
  })
  assert.ok(tip.includes('U1 (CP1)'))
  assert.ok(tip.includes('已确认'))
  assert.ok(tip.includes('0x01'))
  assert.ok(tip.includes('U2 (CP2)'))
  assert.ok(tip.includes('发送失败'))
  assert.ok(tip.includes('连接超时'))
  assert.ok(tip.includes('；'))
  const sentTip = messageTargetTooltip({
    targets: [{ clientPlatformId: 3, uniqueCode: 'U3', status: 'SENT' }]
  })
  assert.ok(sentTip.includes('已发送'))
  assert.doesNotThrow(() => messageTargetTooltip({}))
  assert.equal(messageTargetTooltip({}), '')
})

test('messageDeliveryStatus：聚合优先级、无目标 null 与 row.deliveryStatus 优先', () => {
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'ACKED' }, { status: 'ACKED' }] }), 'ACKED')
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'ACKED' }, { deliveryStatus: 'SENT' }] }), 'SENT')
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'ACKED' }, { deliveryStatus: 'FAILED' }] }), 'FAILED')
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'REJECTED' }, { deliveryStatus: 'SENT' }] }), 'REJECTED')
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'SENDING' }, { deliveryStatus: 'PENDING' }] }), 'SENDING')
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'PENDING' }, { deliveryStatus: 'ACKED' }] }), 'PENDING')
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'SOMETHING' }, { deliveryStatus: 'ACKED' }] }), 'UNKNOWN')
  assert.equal(messageDeliveryStatus({ targets: [] }), null)
  assert.equal(messageDeliveryStatus({}), null)
  assert.equal(messageDeliveryStatus(null), null)
  assert.equal(messageDeliveryStatus({ deliveryStatus: 'SENT', targets: [{ deliveryStatus: 'ACKED' }] }), 'SENT',
    'row.deliveryStatus 应优先')
})

test('messageTargetsStatusText：目标展示与投递状态拼接及空值回退', () => {
  assert.equal(messageTargetsStatusText({
    targets: [
      { clientPlatformId: 1, uniqueCode: 'U1', clientPlatformCode: 'CP1', deliveryStatus: 'ACKED' },
      { clientPlatformId: 2, uniqueCode: 'U2', clientPlatformCode: 'CP2', status: 'SENT' }
    ]
  }), 'U1 (CP1)：已确认；U2 (CP2)：已发送')
  assert.equal(messageTargetsStatusText({}), '未转发')
})

test('alarmOccurredTime / alarmClearedTime / alarmRowId：优先新字段并兼容旧字段与空值安全', () => {
  assert.equal(alarmOccurredTime({ occurredTime: '2026-12-01 08:00:00', occurTime: '2026-01-01 00:00:00' }), '2026-12-01 08:00:00')
  assert.equal(alarmOccurredTime({ occurTime: '2026-01-01 00:00:00' }), '2026-01-01 00:00:00')
  assert.equal(alarmOccurredTime({}), null)
  assert.equal(alarmOccurredTime(null), null)
  assert.equal(alarmOccurredTime(undefined), null)
  assert.equal(alarmClearedTime({ clearedTime: '2026-12-01 09:00:00', clearTime: '2026-01-01 00:00:00' }), '2026-12-01 09:00:00')
  assert.equal(alarmClearedTime({ clearTime: '2026-01-01 00:00:00' }), '2026-01-01 00:00:00')
  assert.equal(alarmClearedTime({}), null)
  assert.equal(alarmClearedTime(null), null)
  assert.equal(alarmClearedTime(undefined), null)

  assert.equal(alarmRowId({ alarmId: 'ALM-2026-001', id: 123 }), 'ALM-2026-001', '业务 alarmId 优先')
  assert.equal(alarmRowId({ alarmId: '  ', id: 123 }), '123', '业务 alarmId 为空时回退数字 id')
  assert.equal(alarmRowId({ id: 456 }), '456')
  assert.equal(alarmRowId({ alarmId: ' ALM-2 ' }), 'ALM-2')
  assert.equal(alarmRowId({}), '')
  assert.equal(alarmRowId(null), '')
  assert.equal(alarmRowId(undefined), '')
})

test('报警 targets 复用消息目标 helpers：展示、分隔、tooltip 与投递状态聚合', () => {
  const alarm = {
    id: '1001',
    alarmId: 'ALM-2026-001',
    targets: [
      {
        targetId: 'T1', clientPlatformId: 1, uniqueCode: 'TEST_UNIQUE_001', clientPlatformCode: 'SIM-NAT-01',
        deliveryStatus: 'ACKED', ackCode: 1
      }
    ]
  }
  assert.equal(messageTargetList(alarm).length, 1)
  assert.equal(messageTargetText(alarm.targets[0]), 'TEST_UNIQUE_001 (SIM-NAT-01)')
  assert.equal(messageTargetsText(alarm), 'TEST_UNIQUE_001 (SIM-NAT-01)')
  assert.equal(messageTargetsText({ targets: [] }), '未转发')
  assert.equal(messageTargetsText({}), '未转发')

  const multiAlarm = {
    targets: [
      alarm.targets[0],
      { clientPlatformId: 2, uniqueCode: 'UNIQ2', clientPlatformCode: 'CP2', deliveryStatus: 'FAILED', errorMessage: '连接超时' }
    ]
  }
  assert.equal(messageTargetsText(multiAlarm), 'TEST_UNIQUE_001 (SIM-NAT-01)；UNIQ2 (CP2)')
  const tooltip = messageTargetTooltip(multiAlarm)
  assert.ok(tooltip.includes('已确认'))
  assert.ok(tooltip.includes('0x01'))
  assert.ok(tooltip.includes('连接超时'))
  assert.ok(tooltip.includes('；'))

  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'ACKED' }, { deliveryStatus: 'ACKED' }] }), 'ACKED')
  assert.equal(messageDeliveryStatus({ targets: [{ deliveryStatus: 'ACKED' }, { deliveryStatus: 'FAILED' }] }), 'FAILED')
  assert.equal(messageDeliveryStatus({ deliveryStatus: 'SENT', targets: [{ deliveryStatus: 'FAILED' }] }), 'SENT',
    '报警行 deliveryStatus 优先于 targets 聚合')
  assert.equal(messageDeliveryStatus({ targets: [] }), null)
})

test('报警页面静态检查：ID/时间/目标/详情/处理与导出对齐后端契约', () => {
  const source = read('src/views/iov/rsms/alarm/index.vue')
  assert.ok(source.includes('alarmRowId(scope.row)'), '列表报警ID应使用 alarmRowId')
  assert.ok(source.includes('formatTime(alarmOccurredTime(scope.row))'), '列表发生时间应兼容 occurredTime')
  assert.ok(source.includes('formatTime(alarmClearedTime(scope.row))'), '列表解除时间应兼容 clearedTime')
  assert.ok(source.includes('messageTargetList(scope.row)'), '列表目标平台应复用 messageTargetList')
  assert.ok(source.includes('messageTargetText(target)'), '列表目标平台应复用 messageTargetText')
  assert.ok(source.includes('messageTargetTooltip(scope.row)'), '列表目标平台应展示 tooltip')
  assert.ok(source.includes('messageDeliveryStatus(scope.row) || scope.row.deliveryStatus'), '列表转发状态应复用 messageDeliveryStatus')
  assert.ok(source.includes("$t('rsms.alarm.notForwarded')"), '无投递时应显示未转发 i18n 文案')

  assert.ok(source.includes('safeText(detail.alarmId || detail.id || currentId)'), '详情报警ID应优先展示业务 alarmId')
  assert.ok(source.includes('formatTime(alarmOccurredTime(detail))'), '详情发生时间应兼容 occurredTime')
  assert.ok(source.includes('formatTime(alarmClearedTime(detail))'), '详情解除时间应兼容 clearedTime')
  assert.ok(source.includes('messageTargetList(detail)'), '详情目标平台应复用 messageTargetList')
  assert.ok(source.includes('messageDeliveryStatus(detail) || detail.deliveryStatus'), '详情转发状态应复用 messageDeliveryStatus')
  assert.ok(source.includes('detail.ackStatus || detail.deliveryStatus'), '详情确认状态应对齐 ackStatus')
  assert.ok(source.includes('formatTime(detail.ackTime)'), '详情确认时间应对齐 ackTime')
  assert.ok(source.includes('detail.deliveries'), '详情应答信息应兼容 deliveries 投递记录')
  assert.ok(source.includes('detail.beforeData || detail.preData'), '详情前数据应对齐 beforeData')
  assert.ok(source.includes('detail.handleRecords || detail.handlingRecords || detail.handlings'), '处理记录应兼容 handlingRecords')
  assert.ok(source.includes('loadAlarmDetail(currentId)'), '详情错误重试应使用 currentId')
  assert.ok(source.includes('this.loadAlarmDetail(this.currentId)'), '详情打开时提交应刷新当前报警详情')

  assert.ok(source.includes('handleDetail(row)'), '应保留 handleDetail')
  assert.ok(source.includes('handleOpenHandle(row)'), '应保留 handleOpenHandle')
  assert.ok(source.includes('this.loadAlarmDetail(alarmRowId(row))'), 'handleDetail 应传 alarmRowId')
  assert.ok(source.includes('this.handleForm.id = alarmRowId(row)'), 'handleOpenHandle 应使用 alarmRowId')
  assert.ok(source.includes('handleAlarm(this.handleForm.id, payload)'), '处理提交应使用 handleForm.id')
  assert.ok(source.includes("const returnedId = updated.alarmId || updated.id || this.currentId || this.handleForm.id"), '提交后 currentId 应优先更新为返回 alarmId')
  assert.ok(source.includes('this.currentId = returnedId'))

  const exportStart = source.indexOf('handleExport() {')
  const exportEnd = source.indexOf('\n    }', exportStart)
  const exportBlock = source.slice(exportStart, exportEnd)
  ;["col.key === 'occurredTime'", "col.key === 'clearedTime'", "col.key === 'targets'",
    "col.key === 'deliveryStatus'", "col.key === 'ackStatus'", "col.key === 'ackTime'",
    "col.key === 'handledTime'", "col.key === 'alarmId'"].forEach(token => {
    assert.ok(exportBlock.includes(token), '导出需要格式化 ' + token)
  })
  assert.ok(exportBlock.includes('alarmOccurredTime('), '导出发生时间应使用 alarmOccurredTime')
  assert.ok(exportBlock.includes('alarmClearedTime('), '导出解除时间应使用 alarmClearedTime')
  assert.ok(exportBlock.includes('messageTargetsText(row'), '导出目标平台应使用 messageTargetsText')
  assert.ok(exportBlock.includes('messageDeliveryStatus(row'), '导出转发状态应使用 messageDeliveryStatus')
  assert.ok(exportBlock.includes('deliveryStatusLabel(status)'), '导出转发状态应使用 deliveryStatusLabel')
  assert.ok(exportBlock.includes("'未转发'"), '导出转发状态空值应回退未转发')
  assert.ok(exportBlock.includes('deliveryStatusLabel'), '导出确认状态应使用 deliveryStatusLabel')
  assert.ok(!exportBlock.includes('occurTime'), '导出不应残留旧 occurTime formatter')
  assert.ok(!exportBlock.includes('clearTime'), '导出不应残留旧 clearTime formatter')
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

test('服务端平台页面：监管平台配置列/筛选/表单/只写凭据/运行状态/连通性测试', () => {
  const server = read('src/views/iov/rsms/serverPlatform/index.vue')
  ;['keyword', 'type', 'enabled', 'accessStatus',
    'code', 'name', 'url', 'port', 'protocol', 'readWriteSync', 'heartbeat',
    'runState', 'connectionCount', 'lastTest', 'credentialRef', 'credentialValue',
    'connectionParams', 'networkParams', 'securityParams', 'certExpireTime',
    'description', 'rowVersion', 'accessStatus'].forEach(field => {
    assert.ok(server.includes(field), '服务端平台缺少字段 ' + field)
  })
  assert.ok(server.includes('credentialDisplay'))
  assert.ok(server.includes('currentCredential'))
  assert.ok(server.includes('buildServerPlatformPayload'))
  assert.ok(server.includes('validateServerPlatformForm'))
  assert.ok(server.includes('testServerPlatform'))
  assert.ok(server.includes('getServerPlatformStatus'))
  assert.ok(server.includes('connectivityResult'))
  assert.ok(server.includes('testDialog'))
  assert.ok(server.includes('statusOpen'))
  assert.ok(server.includes('diagnostic'))
  assert.ok(server.includes('handleDelete'))
  assert.ok(server.includes('$modal.confirm'))
  assert.ok(server.includes('SERVER_PLATFORM_TYPE_OPTIONS'))
  assert.ok(server.includes("type=\"password\""))
  // 不再使用旧语义字段
  assert.equal(server.includes('endpointUrl'), false)
  assert.equal(server.includes('regionCode'), false)
  assert.equal(server.includes('protocolVersion'), false)
})

test('客户端平台页面：绑定服务端平台/唯一识别码/加密/启停/账号/登录历史/会话命令', () => {
  const client = read('src/views/iov/rsms/clientPlatform/index.vue')
  ;['keyword', 'serverPlatformCode', 'uniqueCode', 'enable', 'accessStatus',
    'serverPlatformName', 'collectFrequency', 'reportFrequency', 'encryptType',
    'encryptKey', 'encryptKeyPlaceholder', 'encryptKeyDisplay', 'currentEncryptKey',
    'hostname', 'description', 'sessionState', 'accountCount', 'lastTest',
    'rowVersion', 'serverPlatformOptions', 'listServerPlatformOptions',
    'buildClientPlatformPayload', 'validateClientPlatformForm',
    'enableClientPlatform', 'disableClientPlatform', 'testClientPlatform',
    'listClientPlatformAccounts', 'addClientPlatformAccount', 'updateClientPlatformAccount',
    'deleteClientPlatformAccount', 'accountPasswordDisplay', 'currentAccountPassword',
    'listClientPlatformLoginHistory', 'loginHistoryOpen', 'loginHistoryQuery',
    'getClientPlatformSession', 'sessionOpen', 'sessionData', 'listClientPlatformCommands',
    'createClientPlatformCommand', 'commandTypeOptions', 'buildClientPlatformCommandPayload',
    'validateClientPlatformCommandForm', 'commandForm', 'sessionTitle', 'accountsTitle',
    'loginResultLabel', 'commandStatusLabel', 'sessionStateLabel', 'connectivityResult',
    'handleDelete', '$modal.confirm'].forEach(s => {
    assert.ok(client.includes(s), '客户端平台缺少 ' + s)
  })
  assert.ok(client.includes('ENCRYPT_TYPE_OPTIONS'))
  assert.ok(client.includes('COMMAND_TYPE_OPTIONS'))
  assert.ok(client.includes("type=\"password\""))
  assert.ok(client.includes('v-hasPermi="[\'iov:rsms:clientPlatform:add\']"'))
  assert.ok(client.includes('v-hasPermi="[\'iov:rsms:clientPlatform:edit\']"'))
  assert.ok(client.includes('v-hasPermi="[\'iov:rsms:clientPlatform:delete\']"'))
})

test('上报车辆页面：客户端平台实例目标关联、详情 targets、latest-state/trajectory/energy、运维总览与导出', () => {
  const source = read('src/views/iov/rsms/vehicle/index.vue')
  ;['getOpsOverview', 'normalizeOpsOverview', 'overviewCards', 'platformConnection', 'backlog',
    'failureRate', 'offlineVehicles', 'certExpiring', 'resendTasks',
    'vin', 'modelCode', 'terminalId', 'regionCode', 'accessStatus', 'reportStatus',
    'getVehicle(', 'getVehicleHistory(', 'targetIds', 'clientPlatformIds', 'clientPlatformId',
    'clientPlatformCode', 'uniqueCode', 'serverPlatformCode', 'serverPlatformName',
    'listClientPlatforms', 'clientPlatformOptions', 'targetDisplay', 'protocolVersion', 'effectiveFrom',
    'getVehicleLatestState', 'getVehicleTrajectory', 'getVehicleEnergy',
    'latestState', 'trajectoryData', 'energyData', 'dataTimeRange',
    'exportVehicles', 'toCsv', 'VEHICLE_EXPORT_COLUMNS', 'saveAs', 'csvFileName',
    'lastSamplingTime', 'lastReceiveTime', 'lastForwardTime', 'lastAckTime',
    'abnormalReason', 'vehicleAbnormalReason'].forEach(s => {
    assert.ok(source.includes(s), '上报车辆页面缺少 ' + s)
  })
  assert.ok(source.includes('prop="abnormalReason"'), '表格异常原因列应绑定 abnormalReason')
  assert.ok(source.includes('vehicleAbnormalReason(scope.row)'), '表格异常原因应兼容 anomalyReason fallback')
  assert.ok(source.includes('vehicleAbnormalReason(detail)'), '详情异常原因应兼容 anomalyReason fallback')
  assert.equal(source.includes('prop="anomalyReason"'), false)
  assert.equal(source.includes('scope.row.anomalyReason') || source.includes('detail.anomalyReason'), false)
  assert.ok(source.includes('historyTitle'))
  assert.ok(source.includes('accessHistory') && source.includes('targetHistory'))
})

test('上报车辆页面：列表缺少目标信息时按 VIN 调 getVehicle 补充并用 $set 响应式赋值', () => {
  const source = read('src/views/iov/rsms/vehicle/index.vue')
  ;['mergeVehicleTargetSummary', 'vehicleRowNeedsTargetDetail', 'vehicleClientPlatformsText',
    'loadMissingVehicleTargets', 'listRequestSeq', 'targetDetailRequested'].forEach(s => {
    assert.ok(source.includes(s), '上报车辆列表目标补充缺少 ' + s)
  })
  const start = source.indexOf('loadMissingVehicleTargets(rows, requestSeq) {')
  assert.ok(start >= 0, '缺少 loadMissingVehicleTargets 方法')
  const end = source.indexOf('\n    },', start)
  const method = source.slice(start, end)
  assert.match(method, /getVehicle\(vin\)/, '应通过 getVehicle 按 VIN 补充目标信息')
  assert.match(method, /this\.\$set\(/, '应使用 $set 做 Vue 2 响应式赋值')
  assert.match(method, /catch\(/, '单行失败需捕获且不影响其他行')
  assert.match(method, /targetDetailRequested\[vin\]/, '应避免同一行重复请求')
  const getListStart = source.indexOf('getList() {')
  const getListEnd = source.indexOf('\n    },', getListStart)
  const getListMethod = source.slice(getListStart, getListEnd)
  assert.match(getListMethod, /loadMissingVehicleTargets\(this\.list, requestSeq\)/, '列表加载后应补充目标信息')
})

test('国标消息历史页面：全筛选、原始报文/解析字段 raw-derived、逐跳记录、补报与任务列表/详情、目标展示、导出', () => {
  const source = read('src/views/iov/rsms/message/index.vue')
  ;['vin', 'messageType', 'protocolVersion', 'samplingTimeStart', 'samplingTimeEnd', 'targetId',
    'deliveryStatus', 'errorCode', 'keyword',
    'rawHexDisplay', 'rawBase64Display', 'parsedFieldRows', 'fieldSourceLabel',
    'fieldSourceTagType', 'deliveryRecords',
    'buildResendPayload', 'validateResendForm', 'addResendTask', 'listResendTasks', 'getResendTask',
    'resendForm', 'resendResultItems', 'resendDetailItems', 'resendItemResultLabel',
    'targetDisplay', 'targetLabel',
    'messageTargetList', 'messageTargetText', 'messageTargetsText', 'messageTargetTooltip',
    'messageDeliveryStatus', 'messageTargetsStatusText', 'notForwarded',
    'exportMessages', 'MESSAGE_EXPORT_COLUMNS', 'toCsv'].forEach(s => {
    assert.ok(source.includes(s), '消息页面缺少 ' + s)
  })
  assert.ok(source.includes('type="datetimerange"'))
  assert.ok(source.includes('applyTimeRange'))
  assert.ok(source.includes('samplingTimeStart') && source.includes('samplingTimeEnd'))
  assert.ok(source.includes("messageTargetTooltip(scope.row)"), '目标平台列应通过 tooltip 展示完整摘要')
  assert.ok(source.includes("$t('rsms.message.notForwarded')"), '无投递时应显示未转发 i18n 文案')
  assert.ok(source.includes('messageDeliveryStatus(scope.row)'), '发送状态列应消费 messageDeliveryStatus')
  const exportStart = source.indexOf('handleExport() {')
  const exportEnd = source.indexOf('\n    }', exportStart)
  const exportBlock = source.slice(exportStart, exportEnd)
  assert.ok(exportBlock.includes("col.key === 'targets'"), '导出 target 列应单独格式化')
  assert.ok(exportBlock.includes('messageTargetsText(row'), 'targets 导出应调用 messageTargetsText')
  assert.ok(exportBlock.includes('messageDeliveryStatus(row'), 'deliveryStatus 导出应调用 messageDeliveryStatus')
  assert.ok(exportBlock.includes('deliveryStatusLabel(status)'), 'deliveryStatus 导出应使用 deliveryStatusLabel')
  assert.ok(exportBlock.includes("'未转发'"), 'deliveryStatus 空值导出应回退未转发')
})

test('国标报警历史页面：全筛选、详情数据/关联报文/转发确认/处理记录、目标展示、标记处理与导出', () => {
  const source = read('src/views/iov/rsms/alarm/index.vue')
  ;['vin', 'level', 'alarmType', 'occurStart', 'occurEnd', 'clearStart', 'clearEnd',
    'deliveryStatus', 'handled', 'getAlarm(', 'beforeData', 'afterData', 'relatedMessages',
    'forwardAck', 'handleRecords', 'buildAlarmHandlePayload', 'validateAlarmHandleForm',
    'handleAlarm(', 'exportAlarms', 'ALARM_EXPORT_COLUMNS', 'toCsv',
    'alarmRowId', 'alarmOccurredTime', 'alarmClearedTime',
    'messageTargetList', 'messageTargetText', 'messageTargetTooltip', 'messageDeliveryStatus'].forEach(s => {
    assert.ok(source.includes(s), '报警页面缺少 ' + s)
  })
  assert.equal(source.includes('targetDisplay'), false, '报警页面不应再使用旧 targetDisplay')
  assert.equal(source.includes('targetLabel'), false, '报警页面不应再使用旧 targetLabel')
  assert.ok(source.includes('applyTimeRange'))
  assert.ok(source.includes('occurRange') && source.includes('clearRange'))
  assert.ok(source.includes('不改变原始报警事实'))
})

test('国标检测报告页面：筛选、表单字段、报告类型区分、items 子项编辑/展示、删除/导出', () => {
  const source = read('src/views/iov/rsms/report/index.vue')
  ;['standardVersion', 'testObject', 'modelCode', 'reportType', 'result', 'keyword',
    'environment', 'cases', 'evidence', 'defects', 'reportFile',
    'items', 'itemCount', 'itemCategory', 'itemType', 'itemCode',
    'totalDataCount', 'errorDataCount', 'totalVehicleCount', 'errorVehicleCount',
    'addReportItem', 'removeReportItem', 'detailItems',
    'buildReportPayload', 'validateReportForm', 'reportTypeLabel', 'reportTypeDescription',
    'isAuthorityCertifiedPass', 'deleteReport', 'exportReports', 'REPORT_EXPORT_COLUMNS', 'toCsv'].forEach(s => {
    assert.ok(source.includes(s), '报告页面缺少 ' + s)
  })
  assert.ok(source.includes('internalNotice'))
  assert.ok(source.includes('INTERNAL'))
  assert.ok(source.includes('PLATFORM_JOINT'))
  assert.ok(source.includes('THIRD_PARTY'))
})

test('国标检测报告页面：从已有数据生成弹窗、车型下拉、时间范围与详情联动', () => {
  const source = read('src/views/iov/rsms/report/index.vue')
  ;['generateReport(', 'handleOpenGenerate', 'submitGenerate', 'generateOpen', 'generateForm',
    'defaultGenerateReportForm', 'defaultGenerateReportTimeRange', 'buildGenerateReportPayload',
    'validateGenerateReportForm', 'listModel', 'normalizeModelOptions', 'ensureModelOption',
    'formatModelOptionLabel', 'PROTOCOL_VERSION_OPTIONS', 'includeSimulator', 'timeRange',
    'loadReportDetail', 'v-hasPermi="[\'iov:rsms:report:add\']"', "$t('rsms.report.generateReport')",
    'generateModelOptions', 'loadModelOptions', 'modelOptionsError'].forEach(s => {
    assert.ok(source.includes(s), '报告生成入口缺少 ' + s)
  })
  assert.ok(source.includes('generateOpen') && source.includes('append-to-body'), '生成弹窗应独立且 append-to-body')
  assert.ok(source.includes(':close-on-click-modal="false"'), '生成弹窗不应点击遮罩关闭')
  assert.ok(source.includes('listModel({ page: 1, size: 1000, includeInactive: false })'), '车型下拉应按约定参数加载')
  assert.ok(source.includes('value-format="yyyy-MM-dd HH:mm:ss"'), '时间范围值格式应为 yyyy-MM-dd HH:mm:ss')
  assert.ok(source.includes('datetimerange'), '时间范围应为 datetimerange')
  assert.ok(source.includes('simulatorAvailable') && source.includes('simulatorMessage'), '模拟器离线提示应可展示')
  assert.equal(source.includes('iov:rsms:report:generate'), false, '不应新增权限码')
  assert.equal(source.includes('iov:rsms:report:list'), true, '页面 list 权限声明应保留')
})

// ==================== 后端枚举全量对齐 ====================

test('枚举 OPTIONS 值与后端完全一致、无重复 value/label', () => {
  const cases = [
    ['ACCESS_STATUS', ACCESS_STATUS_OPTIONS, ['APPROVED', 'PENDING', 'REVOKED', 'SUSPENDED']],
    ['VEHICLE_ACCESS_STATUS', VEHICLE_ACCESS_STATUS_OPTIONS, ['APPROVED', 'PENDING', 'REVOKED', 'SUSPENDED']],
    ['REPORT_STATUS', REPORT_STATUS_OPTIONS, ['ABNORMAL', 'NEVER', 'OFFLINE', 'ONLINE']],
    ['DELIVERY_STATUS', DELIVERY_STATUS_OPTIONS,
      ['ACKED', 'FAILED', 'PENDING', 'REJECTED', 'SENDING', 'SENT', 'UNKNOWN']],
    ['RESEND_STATUS', RESEND_STATUS_OPTIONS,
      ['COMPLETED', 'FAILED', 'NO_RESENDABLE', 'PARTIAL_SUCCESS', 'PENDING', 'RUNNING']],
    ['RESEND_ITEM_STATUS', RESEND_ITEM_STATUS_OPTIONS,
      ['ACKED', 'FAILED', 'NOT_RESENDABLE', 'PENDING', 'REJECTED', 'SENT', 'UNKNOWN']],
    ['COMMAND_TYPE', COMMAND_TYPE_OPTIONS,
      ['ACTIVATION_ACK', 'CONTROL', 'HEARTBEAT', 'KEY_EXCHANGE', 'LOGIN', 'LOGOUT', 'QUERY', 'SETTING',
        'SYNC_PLATFORM', 'SYNC_VEHICLE']],
    ['ALARM_TYPE', ALARM_TYPE_OPTIONS,
      ['FAULT_LIST', 'GENERAL_FLAG', 'HIGHEST_LEVEL', 'LOW_VOLTAGE_MONITORING', 'THERMAL_EVENT']],
    ['REPORT_TYPE', REPORT_TYPE_OPTIONS, ['INTERNAL', 'PLATFORM_JOINT', 'THIRD_PARTY']],
    ['REPORT_RESULT', REPORT_RESULT_OPTIONS, ['FAIL', 'PARTIAL', 'PASS', 'PENDING']],
    ['POWER_TYPE', POWER_TYPE_OPTIONS,
      ['FUEL_CELL', 'HYBRID', 'OTHER', 'PLUG_IN_HYBRID', 'PURE_ELECTRIC']],
    ['PROTOCOL_VERSION', PROTOCOL_VERSION_OPTIONS, ['2016', '2025']],
    ['ENCRYPT_TYPE', ENCRYPT_TYPE_OPTIONS, ['1', '2', '3', '4', '5']],
    ['SESSION_STATE', SESSION_STATE_OPTIONS,
      ['CONNECTING', 'DISCONNECTED', 'FAILED', 'LOGGED_IN', 'LOGGED_OUT', 'UNKNOWN']],
    ['COMMAND_STATUS', COMMAND_STATUS_OPTIONS, ['ACKED', 'FAILED', 'PENDING', 'SENT', 'UNKNOWN']],
    ['ALARM_LEVEL', ALARM_LEVEL_OPTIONS, ['1', '2', '3', '4']],
    ['SERVER_PLATFORM_TYPE', SERVER_PLATFORM_TYPE_OPTIONS, ['1', '2', '3']],
    ['PLATFORM_TYPE', PLATFORM_TYPE_OPTIONS, ['1', '2', '3']],
    ['VALIDATION_STATUS', VALIDATION_STATUS_OPTIONS, ['INVALID', 'VALID', 'WARNING']],
    ['ENABLED', ENABLED_OPTIONS, ['false', 'true']],
    ['HANDLED', HANDLED_OPTIONS, ['false', 'true']],
    ['MESSAGE_TYPE', MESSAGE_TYPE_OPTIONS,
      ['0x01', '0x02', '0x03', '0x04', '0x05', '0x06', '0x07', '0x08', '0x09', '0x0A', '0x0B',
        '0x80', '0x81', '0x82']]
  ]
  cases.forEach(([name, options, expectedValues]) => {
    assert.ok(Array.isArray(options) && options.length > 0, name + ' 选项不能为空')
    const values = options.map(item => String(item.value))
    assert.deepEqual(values.slice().sort(), expectedValues.slice().sort(), name + ' 值集合应与后端一致')
    assert.equal(new Set(values).size, values.length, name + ' 存在重复 value')
    const labels = options.map(item => String(item.label))
    assert.equal(new Set(labels).size, labels.length, name + ' 存在重复 label: ' + labels.join('/'))
    options.forEach(item => {
      assert.ok(String(item.label || '').trim() !== '', name + ' 选项 label 不能为空')
    })
  })
  // 平台类型别名与 SERVER_PLATFORM_TYPE_* 保持同一后端 PlatformType 口径
  assert.deepEqual(PLATFORM_TYPE_OPTIONS, SERVER_PLATFORM_TYPE_OPTIONS)
  assert.equal(PLATFORM_TYPE_MAP, SERVER_PLATFORM_TYPE_MAP)
  assert.equal(platformTypeLabel(1), '国标')
  assert.equal(platformTypeLabel('LOCAL'), '地标')
  assert.equal(platformTypeLabel('ENTERPRISE'), '企标')
  // 命令类型映射与选项一致
  assert.deepEqual(Object.keys(COMMAND_TYPE_MAP).sort(), COMMAND_TYPE_OPTIONS.map(i => i.value).sort())
  COMMAND_TYPE_OPTIONS.forEach(item => {
    assert.equal(commandTypeLabel(item.value), item.label)
  })
})

test('准入/上报/投递/补报/报警/校验状态标签与色值对齐后端，旧值不再映射', () => {
  ;['PENDING', 'APPROVED', 'SUSPENDED', 'REVOKED'].forEach(v => {
    assert.notEqual(accessStatusLabel(v), v, v + ' 应映射中文')
    assert.notEqual(accessStatusTagType(v), 'info', v + ' 应有明确 tag 色')
  })
  assert.equal(accessStatusLabel('PENDING'), '待准入')
  assert.equal(accessStatusLabel('APPROVED'), '已准入')
  assert.equal(accessStatusLabel('SUSPENDED'), '已暂停')
  assert.equal(accessStatusLabel('REVOKED'), '已撤销')
  assert.equal(accessStatusTagType('APPROVED'), 'success')
  assert.equal(accessStatusTagType('REVOKED'), 'danger')
  ;['ACTIVE', 'ENABLED', 'DISABLED', 'REJECTED'].forEach(old => {
    assert.equal(accessStatusLabel(old), old, '旧准入状态 ' + old + ' 不应再映射到已准入等文案')
    assert.equal(accessStatusTagType(old), 'info')
  })

  assert.equal(reportStatusLabel('NEVER'), '从未上报')
  assert.equal(reportStatusLabel('ONLINE'), '正常上报')
  assert.equal(reportStatusLabel('OFFLINE'), '车辆离线')
  assert.equal(reportStatusLabel('ABNORMAL'), '上报异常')
  ;['NEVER', 'ONLINE', 'ABNORMAL'].forEach(v => {
    assert.notEqual(reportStatusTagType(v), 'info', v + ' 上报状态应有明确 tag 色')
  })
  assert.equal(reportStatusTagType('OFFLINE'), 'info')
  ;['NORMAL', 'REPORTING', 'TIMEOUT', 'NEVER_REPORTED', 'FAILED'].forEach(old => {
    assert.equal(reportStatusLabel(old), old, '旧上报状态 ' + old + ' 不应再映射')
  })

  const deliveryLabels = {
    PENDING: '待发送', SENDING: '发送中', SENT: '已发送', ACKED: '已确认',
    REJECTED: '已拒绝', FAILED: '发送失败', UNKNOWN: '未知'
  }
  Object.keys(deliveryLabels).forEach(v => {
    assert.equal(deliveryStatusLabel(v), deliveryLabels[v])
    assert.notEqual(deliveryStatusTagType(v), undefined)
  })
  ;['SUCCESS', 'DELIVERED', 'ACK', 'TIMEOUT', 'RETRYING', 'SKIPPED'].forEach(old => {
    assert.equal(deliveryStatusLabel(old), old, '旧投递状态 ' + old + ' 不应再映射')
  })

  const resendLabels = {
    PENDING: '待执行', RUNNING: '执行中', COMPLETED: '已完成',
    PARTIAL_SUCCESS: '部分成功', FAILED: '失败', NO_RESENDABLE: '无可补报'
  }
  Object.keys(resendLabels).forEach(v => {
    assert.equal(resendStatusLabel(v), resendLabels[v])
    assert.notEqual(resendStatusTagType(v), undefined)
  })
  ;['SUCCESS', 'PARTIAL'].forEach(old => {
    assert.equal(resendStatusLabel(old), old, '旧补报任务状态 ' + old + ' 不应再映射')
  })

  const itemLabels = {
    PENDING: '待发送', SENT: '已发送', ACKED: '已确认', REJECTED: '已拒绝',
    FAILED: '失败', UNKNOWN: '未知', NOT_RESENDABLE: '不可补范围'
  }
  Object.keys(itemLabels).forEach(v => {
    assert.equal(resendItemResultLabel(v), itemLabels[v])
    assert.ok(['success', 'primary', 'warning', 'danger', 'info'].includes(resendItemResultTagType(v)))
  })
  ;['SUCCESS', 'NOT_ALLOWED', 'OUT_OF_RANGE', 'SKIPPED'].forEach(old => {
    assert.equal(resendItemResultLabel(old), old, '旧补报明细状态 ' + old + ' 不应再映射')
  })

  const alarmLabels = {
    HIGHEST_LEVEL: '最高级别报警', GENERAL_FLAG: '通用报警标志', THERMAL_EVENT: '热事件报警',
    FAULT_LIST: '故障列表报警', LOW_VOLTAGE_MONITORING: '低压监测报警'
  }
  Object.keys(alarmLabels).forEach(v => {
    assert.equal(alarmTypeLabel(v), alarmLabels[v])
    assert.notEqual(alarmTypeTagType(v), undefined)
    assert.ok(ALARM_TYPE_MAP[v])
  })
  assert.equal(alarmTypeLabel('UNKNOWN_ALARM'), 'UNKNOWN_ALARM')
  assert.equal(alarmTypeTagType('UNKNOWN_ALARM'), 'info')
  assert.equal(alarmTypeLabel(''), '--')

  assert.equal(validationStatusLabel('VALID'), '校验通过')
  assert.equal(validationStatusLabel('WARNING'), '校验告警')
  assert.equal(validationStatusLabel('INVALID'), '校验失败')
  assert.equal(validationStatusTagType('VALID'), 'success')
  assert.equal(validationStatusTagType('WARNING'), 'warning')
  assert.equal(validationStatusTagType('INVALID'), 'danger')
})

test('协议版本与准入状态归一化/校验与后端一致', () => {
  assert.equal(normalizeProtocolVersion('2025'), '2025')
  assert.equal(normalizeProtocolVersion('2016'), '2016')
  assert.equal(normalizeProtocolVersion('2025.2'), '2025')
  assert.equal(normalizeProtocolVersion('2016.0'), '2016')
  assert.equal(normalizeProtocolVersion('V2025'), '2025')
  assert.equal(normalizeProtocolVersion('V2016'), '2016')
  assert.equal(isProtocolVersionValid('2025'), true)
  assert.equal(isProtocolVersionValid('2016'), true)
  assert.equal(isProtocolVersionValid('2025.3'), true)
  assert.equal(isProtocolVersionValid('2099'), false)
  assert.equal(isProtocolVersionValid(''), false)
  assert.equal(normalizeAccessStatusValue(' approved '), 'APPROVED')
  assert.equal(isAccessStatusValid('REVOKED'), true)
  assert.equal(isAccessStatusValid(''), true)
  ;['ACTIVE', 'REJECTED', 'ENABLED', 'DISABLED', 'UNKNOWN'].forEach(v => {
    assert.equal(isAccessStatusValid(v), false, v + ' 不是后端准入状态')
  })
})

test('表单校验对齐后端约束：准入状态/协议/端口/频率/加密/补报时间/报告必填', () => {
  const serverBase = {
    code: 'NPS-01', name: '国家平台', type: 1, url: 'https://example.gov.cn', port: 8080, protocol: '2025'
  }
  assert.equal(validateServerPlatformForm(serverBase), '')
  ;['PENDING', 'APPROVED', 'SUSPENDED', 'REVOKED'].forEach(status => {
    assert.equal(validateServerPlatformForm({ ...serverBase, accessStatus: status }), '', status + ' 应被接受')
  })
  ;['ACTIVE', 'REJECTED', 'ENABLED', 'DISABLED'].forEach(status => {
    assert.match(validateServerPlatformForm({ ...serverBase, accessStatus: status }), /准入状态/, status + ' 应被拒绝')
  })
  ;['2016', '2025'].forEach(protocol => {
    assert.equal(validateServerPlatformForm({ ...serverBase, protocol }), '', protocol + ' 应被接受')
  })
  ;['2099', 'GB/T', '2020'].forEach(protocol => {
    assert.match(validateServerPlatformForm({ ...serverBase, protocol }), /协议/, protocol + ' 应被拒绝')
  })
  assert.equal(validateServerPlatformForm({ ...serverBase, port: 1 }), '')
  assert.equal(validateServerPlatformForm({ ...serverBase, port: 65535 }), '')
  ;[0, -1, 65536, 1.5].forEach(port => {
    assert.match(validateServerPlatformForm({ ...serverBase, port }), /端口/, '非法端口应拒绝: ' + port)
  })
  ;[1, 2, 3].forEach(type => assert.equal(validateServerPlatformForm({ ...serverBase, type }), ''))
  assert.match(validateServerPlatformForm({ ...serverBase, type: 4 }), /平台类型/)

  const clientBase = {
    serverPlatformCode: 'NPS-01', uniqueCode: 'UNIQ-001', collectFrequency: 10, reportFrequency: 30, encryptType: 1
  }
  assert.equal(validateClientPlatformForm(clientBase), '')
  assert.equal(validateClientPlatformForm({ ...clientBase, collectFrequency: 1, reportFrequency: 32767 }), '')
  assert.equal(validateClientPlatformForm({ ...clientBase, collectFrequency: undefined, reportFrequency: undefined }), '')
  ;[0, -1, 32768, 1.5, 'abc'].forEach(freq => {
    assert.match(validateClientPlatformForm({ ...clientBase, collectFrequency: freq }), /采集频率/, '非法采集频率: ' + freq)
    assert.match(validateClientPlatformForm({ ...clientBase, reportFrequency: freq }), /上报频率/, '非法上报频率: ' + freq)
  })
  ;[1, 2, 3, 4, 5].forEach(encryptType => {
    assert.equal(validateClientPlatformForm({ ...clientBase, encryptType }), '', '加密方式 ' + encryptType + ' 应被接受')
  })
  ;[0, 6, 'AES'].forEach(encryptType => {
    assert.match(validateClientPlatformForm({ ...clientBase, encryptType }), /加密方式/)
  })
  ;['PENDING', 'APPROVED', 'SUSPENDED', 'REVOKED'].forEach(status => {
    assert.equal(validateClientPlatformForm({ ...clientBase, accessStatus: status }), '', status + ' 应被接受')
  })
  ;['ACTIVE', 'REJECTED'].forEach(status => {
    assert.match(validateClientPlatformForm({ ...clientBase, accessStatus: status }), /准入状态/)
  })

  const vehicleBase = {
    vin: 'LFVW1234567890123',
    modelCode: 'M1',
    powerType: 'PURE_ELECTRIC',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    clientPlatformIds: [1]
  }
  assert.equal(validateVehicleForm(vehicleBase), '')
  ;['PENDING', 'APPROVED', 'SUSPENDED', 'REVOKED'].forEach(status => {
    assert.equal(validateVehicleForm({ ...vehicleBase, accessStatus: status }), '', status + ' 应被接受')
  })
  ;['ACTIVE', 'REJECTED', 'ENABLED', 'DISABLED'].forEach(status => {
    assert.match(validateVehicleForm({ ...vehicleBase, accessStatus: status }), /准入状态/, status + ' 应被拒绝')
  })
  ;['2016', '2025'].forEach(protocolVersion => {
    assert.equal(validateVehicleForm({ ...vehicleBase, protocolVersion }), '')
  })
  assert.match(validateVehicleForm({ ...vehicleBase, protocolVersion: '2099' }), /协议/)
  assert.match(validateVehicleForm({ ...vehicleBase, powerType: 'UNKNOWN' }), /动力类型/)
  assert.match(validateVehicleForm({ ...vehicleBase, vin: 'SHORT' }), /17/)
  assert.match(validateVehicleForm({ ...vehicleBase, clientPlatformIds: [] }), /目标客户端平台/)

  assert.equal(validateResendForm({
    vin: 'V1', timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'], reason: '补报'
  }), '')
  assert.match(validateResendForm({ vin: '', timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'], reason: 'r' }), /VIN/)
  assert.match(validateResendForm({ vin: 'V1', timeRange: [], reason: 'r' }), /时间范围/)
  assert.match(validateResendForm({ vin: 'V1', timeRange: ['2026-12-01 00:00:00', '2026-12-01 01:00:00'], reason: '' }), /原因/)
  assert.match(validateResendForm({
    vin: 'V1', timeRange: ['2026-12-01 02:00:00', '2026-12-01 01:00:00'], reason: 'r'
  }), /开始时间/)

  assert.equal(validateReportForm({
    standardVersion: '2025', testObject: 'x', modelCode: 'm', reportType: 'INTERNAL', result: 'PASS'
  }), '')
  assert.match(validateReportForm({
    standardVersion: '', testObject: 'x', modelCode: 'm', reportType: 'INTERNAL', result: 'PASS'
  }), /标准版本/)
  assert.match(validateReportForm({
    standardVersion: '2025', testObject: '', modelCode: 'm', reportType: 'INTERNAL', result: 'PASS'
  }), /测试对象/)
  assert.match(validateReportForm({
    standardVersion: '2025', testObject: 'x', modelCode: '', reportType: 'INTERNAL', result: 'PASS'
  }), /车型编码/)
  assert.match(validateReportForm({
    standardVersion: '2025', testObject: 'x', modelCode: 'm', reportType: 'FAKE', result: 'PASS'
  }), /报告类型/)
  assert.match(validateReportForm({
    standardVersion: '2025', testObject: 'x', modelCode: 'm', reportType: 'INTERNAL', result: ''
  }), /检测结果/)
})

test('七类页面枚举接入与旧枚举清理静态检查', () => {
  const alarmSource = read('src/views/iov/rsms/alarm/index.vue')
  assert.ok(alarmSource.includes('ALARM_TYPE_OPTIONS'), '报警页应使用 ALARM_TYPE_OPTIONS')
  assert.ok(alarmSource.includes('alarmTypeOptions'), '报警页查询应渲染报警类型下拉')
  assert.ok(alarmSource.includes('v-model="queryParams.alarmType"'), '报警类型查询保持 raw 值绑定')
  assert.ok(alarmSource.includes('alarmTypeLabel(scope.row.alarmType)'), '报警列表应展示报警类型中文')
  assert.ok(alarmSource.includes('alarmTypeLabel(detail.alarmType)'), '报警详情应展示报警类型中文')
  assert.ok(alarmSource.includes("col.key === 'alarmType'"), '报警导出应格式化报警类型')

  const messageSource = read('src/views/iov/rsms/message/index.vue')
  ;['NOT_ALLOWED', 'OUT_OF_RANGE', "'SUCCESS'", "'PARTIAL'"].forEach(old => {
    assert.equal(messageSource.includes(old), false, '消息页不应残留旧补报状态 ' + old)
  })
  assert.ok(messageSource.includes("scope.row.result || scope.row.status"), '补报明细展示应兼容 result/status')
  assert.ok(messageSource.includes('validationStatusLabel'), '消息详情校验状态应展示中文标签')
  assert.ok(messageSource.includes("col.key === 'protocolVersion'"), '消息导出应格式化协议版本')

  const vehicleSource = read('src/views/iov/rsms/vehicle/index.vue')
  assert.ok(vehicleSource.includes('VEHICLE_ACCESS_STATUS_OPTIONS'))
  assert.ok(vehicleSource.includes('REPORT_STATUS_OPTIONS'))
  assert.ok(vehicleSource.includes('PROTOCOL_VERSION_OPTIONS'))
  assert.ok(vehicleSource.includes("col.key === 'accessStatus'"), '车辆导出应格式化准入状态')
  assert.ok(vehicleSource.includes("col.key === 'reportStatus'"), '车辆导出应格式化上报状态')

  const serverSource = read('src/views/iov/rsms/serverPlatform/index.vue')
  assert.ok(serverSource.includes('PROTOCOL_VERSION_OPTIONS'), '服务端平台协议应使用协议版本下拉选项')
  assert.ok(serverSource.includes('protocolOptions'), '服务端平台协议应渲染选项列表')
  assert.equal(/queryParams\.protocolVersion|form\.protocolVersion/.test(serverSource), false,
    '服务端平台字段应为 protocol 而非 protocolVersion')

  const clientSource = read('src/views/iov/rsms/clientPlatform/index.vue')
  assert.ok(clientSource.includes('COMMAND_TYPE_OPTIONS'))
  assert.ok(clientSource.includes(':min="1"') && clientSource.includes(':max="32767"'),
    '客户端平台频率输入应限制 1~32767')
  assert.ok(clientSource.includes('ENCRYPT_TYPE_OPTIONS'))

  const reportSource = read('src/views/iov/rsms/report/index.vue')
  assert.ok(reportSource.includes("col.key === 'standardVersion'"), '报告导出应格式化标准版本')

  const simulatorSource = read('src/views/iov/rsms/simulator/index.vue')
  ;['ACTIVE', 'REPORTING', 'NEVER_REPORTED'].forEach(old => {
    assert.equal(simulatorSource.includes("'" + old + "'"), false, '模拟平台不应出现旧枚举 ' + old)
  })

  const views = [
    'src/views/iov/rsms/serverPlatform/index.vue',
    'src/views/iov/rsms/clientPlatform/index.vue',
    'src/views/iov/rsms/vehicle/index.vue',
    'src/views/iov/rsms/message/index.vue',
    'src/views/iov/rsms/alarm/index.vue',
    'src/views/iov/rsms/report/index.vue',
    'src/views/iov/rsms/simulator/index.vue'
  ]
  views.forEach(file => {
    const source = read(file)
    ;['ACTIVE', 'REPORTING', 'NEVER_REPORTED', 'DELIVERED', 'RETRYING', 'NOT_ALLOWED', 'OUT_OF_RANGE'].forEach(old => {
      assert.equal(source.includes("'" + old + "'"), false, file + ' 不应硬编码旧枚举值 ' + old)
    })
  })
})

// ==================== i18n ====================

function flattenKeys(obj, prefix) {
  const keys = []
  if (!obj || typeof obj !== 'object') return keys
  Object.keys(obj).forEach(key => {
    const value = obj[key]
    const pathKey = prefix ? prefix + '.' + key : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flattenKeys(value, pathKey))
    } else {
      keys.push(pathKey)
    }
  })
  return keys.sort()
}

test('i18n：rsms 命名空间在中英文语言包对称存在且无空缺', () => {
  const zhSource = read('src/lang/zh.js')
  const enSource = read('src/lang/en.js')
  assert.ok(zhSource.includes('rsms: {'))
  assert.ok(enSource.includes('rsms: {'))
  ;['serverPlatform', 'clientPlatform', 'vehicle', 'message', 'alarm', 'report'].forEach(key => {
    assert.ok(zhSource.includes(key + ': {'), 'zh 缺少 rsms.' + key)
    assert.ok(enSource.includes(key + ': {'), 'en 缺少 rsms.' + key)
  })
  const stubRequire = () => ({ __esModule: true, default: {} })
  const zhModule = loadEsModule(path.resolve(ROOT, 'src/lang/zh.js'), stubRequire)
  const enModule = loadEsModule(path.resolve(ROOT, 'src/lang/en.js'), stubRequire)
  const zhRsms = (zhModule.default || zhModule).rsms
  const enRsms = (enModule.default || enModule).rsms
  assert.ok(zhRsms && enRsms, 'rsms 语言包应存在')
  const zhKeys = flattenKeys(zhRsms, 'rsms')
  const enKeys = flattenKeys(enRsms, 'rsms')
  assert.deepEqual(zhKeys, enKeys, '中英文 rsms key 必须完全对称')
  ;['rsms.serverPlatform.type', 'rsms.serverPlatform.runState', 'rsms.serverPlatform.connectionParams',
    'rsms.clientPlatform.uniqueCode', 'rsms.clientPlatform.encryptType', 'rsms.clientPlatform.encryptKey',
    'rsms.clientPlatform.accounts', 'rsms.clientPlatform.loginHistory', 'rsms.clientPlatform.sessionTitle',
    'rsms.clientPlatform.cmdType', 'rsms.vehicle.clientPlatformIds', 'rsms.vehicle.latestState',
    'rsms.alarm.target', 'rsms.report.items', 'rsms.report.itemCategory',
    'rsms.report.generateReport', 'rsms.report.generateTitle', 'rsms.report.generateVinPlaceholder',
    'rsms.report.generateTimeRange', 'rsms.report.generateIncludeSimulator',
    'rsms.report.generateSimulatorTip', 'rsms.report.generateProtocolVersion',
    'rsms.report.generateSuccess', 'rsms.report.generateFailed',
    'rsms.report.generateTimeRequired', 'rsms.report.generateTimeInvalid',
    'rsms.report.generateTip', 'rsms.report.modelOptionsLoadFailed'].forEach(key => {
    assert.ok(zhKeys.includes(key), 'zh 缺少 ' + key)
    assert.ok(enKeys.includes(key), 'en 缺少 ' + key)
  })
})

// ==================== EDD-MDM 车型下拉 ====================

test('车型下拉选项：formatModelOptionLabel 名称/编码降级与编码保留', () => {
  assert.equal(formatModelOptionLabel({ code: 'M001', nameLocal: '本地名', name: 'English' }), 'M001 - 本地名(English)')
  assert.equal(formatModelOptionLabel({ code: 'M001', nameLocal: '本地名', name: '' }), 'M001 - 本地名')
  assert.equal(formatModelOptionLabel({ code: 'M001', name: 'English' }), 'M001 - English')
  assert.equal(formatModelOptionLabel({ code: 'M001', nameLocal: '  ', name: '' }), 'M001')
  assert.equal(formatModelOptionLabel({ code: 'M001' }), 'M001')
  assert.equal(formatModelOptionLabel({ nameLocal: '本地名', name: 'English' }), '本地名(English)')
  assert.equal(formatModelOptionLabel({}), '')
  assert.equal(formatModelOptionLabel(null), '')
  assert.equal(formatModelOptionLabel(undefined), '')
  assert.equal(formatModelOptionLabel('M001'), 'M001')
})

test('车型下拉选项：normalizeModelOptions 去重、过滤停用状态并兼容响应信封', () => {
  const response = {
    code: 200,
    data: {
      total: 5,
      rows: [
        { id: 1, code: 'M001', nameLocal: '本地一', name: 'Model One', status: 'ACTIVE' },
        { id: 2, code: 'M001', nameLocal: '重复项', name: 'Duplicate', status: 'ACTIVE' },
        { id: 3, code: 'M002', nameLocal: '停用', name: 'Inactive', status: 'INACTIVE' },
        { id: 4, code: 'M003', name: 'Draft', status: 'DRAFT' },
        { id: 5, code: 'M004', nameLocal: 'NoStatus' }
      ]
    }
  }
  const options = normalizeModelOptions(response)
  assert.deepEqual(options.map(item => item.code), ['M001', 'M003', 'M004'])
  assert.equal(options[0].label, 'M001 - 本地一(Model One)')
  assert.equal(options[1].label, 'M003 - Draft')
  assert.equal(options[2].label, 'M004 - NoStatus')
  assert.equal(options[0].isCurrentValue, undefined)
  // 裸数组/字符串也应兼容
  const bare = normalizeModelOptions(['A1', 'A1', 'A2', ''])
  assert.deepEqual(bare.map(item => item.code), ['A1', 'A2'])
  assert.equal(bare[0].label, 'A1')
  assert.deepEqual(normalizeModelOptions(null), [])
  assert.deepEqual(normalizeModelOptions(undefined), [])
})

test('车型下拉选项：ensureModelOption 编辑回显补值与去重、空值处理', () => {
  const base = [{ code: 'M001', label: 'M001 - 本地一(Model One)' }]
  const missing = ensureModelOption(base, 'OLD-001')
  assert.equal(missing.length, 2)
  assert.equal(missing[1].code, 'OLD-001')
  assert.equal(missing[1].label, 'OLD-001（当前值）')
  assert.equal(missing[1].isCurrentValue, true)
  assert.equal(base.length, 1, '不应修改原选项数组')

  const exists = ensureModelOption(base, 'M001')
  assert.equal(exists.length, 1)
  assert.equal(exists.filter(item => item.code === 'M001').length, 1, '已在列表中时不应重复追加')

  assert.deepEqual(ensureModelOption(base, ''), base)
  assert.deepEqual(ensureModelOption(base, '   '), base)
  assert.deepEqual(ensureModelOption(base, null), base)
  assert.deepEqual(ensureModelOption(base, undefined), base)
  const empty = ensureModelOption([], 'M999')
  assert.deepEqual(empty.map(item => item.code), ['M999'])
})

test('车型下拉选项：mergeModelOptions 合并去重并保留先出现的 label', () => {
  const merged = mergeModelOptions(
    [{ code: 'M001', label: 'M001 - 首选' }, { code: 'M002' }],
    [{ code: 'M001', label: 'M001 - 重复忽略' }, { code: 'M003', nameLocal: '本地三', name: 'Three' }]
  )
  assert.deepEqual(merged.map(item => item.code), ['M001', 'M002', 'M003'])
  assert.equal(merged[0].label, 'M001 - 首选')
  assert.equal(merged[1].label, 'M002')
  assert.equal(merged[2].label, 'M003 - 本地三(Three)')
  assert.deepEqual(mergeModelOptions(null, null), [])
})

test('上报车辆页面：车型编码改为 EDD-MDM 车型下拉（查询/表单/回显/失败重试/校验/payload）', () => {
  const source = read('src/views/iov/rsms/vehicle/index.vue')
  assert.ok(source.includes("import { listModel } from '@/api/mdm/model'"), '应引入 MDM listModel API')
  assert.ok(source.includes('listModel({ page: 1, size: 1000, includeInactive: false })'),
    '默认只拉取启用车型（includeInactive=false）')
  assert.ok(source.includes('normalizeModelOptions'), '应使用 normalizeModelOptions 处理选项')
  assert.ok(source.includes('ensureModelOption'), '应使用 ensureModelOption 补全回显当前值')
  assert.ok(source.includes('formModelOptions'), '编辑回显应使用补值后的选项')

  const querySelect = source.match(/<el-select[^>]*v-model="queryParams\.modelCode"[^>]*>/)
  assert.ok(querySelect, '查询条件 modelCode 应改为 el-select')
  assert.ok(/\bclearable\b/.test(querySelect[0]), '查询车型下拉应 clearable')
  assert.ok(/\bfilterable\b/.test(querySelect[0]), '查询车型下拉应 filterable')
  assert.ok(source.includes(':value="item.code"'), '选项值应为 item.code')
  assert.ok(source.includes('v-model="queryParams.modelCode"'), '查询参数仍绑定 modelCode')

  const formSelect = source.match(/<el-select[^>]*v-model="form\.modelCode"[^>]*>/)
  assert.ok(formSelect, '表单 modelCode 应改为 el-select')
  assert.ok(/\bfilterable\b/.test(formSelect[0]), '表单车型下拉应可搜索 filterable')
  assert.equal(source.includes('<el-input v-model="queryParams.modelCode"'), false, '不应保留查询车型文本输入')
  assert.equal(source.includes('<el-input v-model="form.modelCode"'), false, '不应保留表单车型文本输入')

  assert.match(source, /modelCode:\s*\[\{\s*required:\s*true[^}]*trigger:\s*'(change|blur)'/, 'modelCode 必填校验应保留')
  assert.ok(source.includes('buildVehiclePayload(this.form)'), '提交 payload 仍走 buildVehiclePayload')
  assert.equal(buildVehiclePayload({ modelCode: ' M001 ' }).modelCode, 'M001', 'payload modelCode 提交 code 文本')

  assert.ok(source.includes('modelOptionsLoading'), '应有车型加载中状态')
  assert.ok(source.includes('modelOptionsError'), '应有车型加载失败提示')
  assert.ok(source.includes('loadModelOptions'), '应有可复用的重试加载方法')
  assert.ok(source.includes("$t('rsms.common.retry')"), '失败提示应提供重试按钮')
  const createdStart = source.indexOf('created() {')
  const createdEnd = source.indexOf('\n  },', createdStart)
  const createdBlock = source.slice(createdStart, createdEnd)
  assert.ok(createdBlock.includes('this.loadModelOptions()'), 'created 应调用一次 loadModelOptions')
  const handleEditStart = source.indexOf('handleEdit(row) {')
  const handleEditEnd = source.indexOf('\n    },', handleEditStart)
  const handleEditBlock = source.slice(handleEditStart, handleEditEnd)
  assert.equal(handleEditBlock.includes('loadModelOptions'), false, '打开编辑弹窗不应重复请求车型列表')
  assert.equal(handleEditBlock.includes('listModel('), false, '打开编辑弹窗不应重复请求车型列表')
})

// ==================== 610003 版本冲突自动刷新 rowVersion 并重试一次 ====================

test('版本冲突识别：610003 业务码、中文/英文版本冲突消息与非冲突错误', () => {
  assert.equal(isVersionConflictError({ response: { status: 409, data: { code: '610003', message: '版本冲突' } } }), true)
  assert.equal(isVersionConflictError({ response: { status: 409, data: { code: 610003 } } }), true)
  assert.equal(isVersionConflictError({ response: { data: { message: '数据已被修改，版本冲突' } } }), true)
  assert.equal(isVersionConflictError({ response: { data: { code: '409', message: 'VERSION CONFLICT' } } }), true)
  assert.equal(isVersionConflictError({ data: { code: '610003' } }), true)
  assert.equal(isVersionConflictError({ code: 610003 }), true)
  assert.equal(isVersionConflictError({ message: '保存失败：版本冲突' }), true)
  assert.equal(isVersionConflictError(new Error('版本冲突，请刷新后重试')), true)
  assert.equal(isVersionConflictError({ response: { status: 500, data: { code: '500', message: '系统异常' } } }), false)
  assert.equal(isVersionConflictError({ code: '500', message: '服务器错误' }), false)
  assert.equal(isVersionConflictError(new Error('Network Error')), false)
  assert.equal(isVersionConflictError('普通错误'), false)
  assert.equal(isVersionConflictError(null), false)
  assert.equal(isVersionConflictError(undefined), false)
  assert.equal(isVersionConflictError({}), false)
})

test('rowVersion 提取与只更新版本号：不覆盖用户已填字段、缺失不破坏', () => {
  assert.equal(latestRowVersionOf({ code: 200, data: { rowVersion: 5 } }), 5)
  assert.equal(latestRowVersionOf({ rowVersion: '7' }), '7')
  assert.equal(latestRowVersionOf({ code: 200, data: { rowVersion: '12' } }), '12')
  assert.equal(latestRowVersionOf({ code: 200, data: {} }), undefined)
  assert.equal(latestRowVersionOf({ code: 200, data: { rowVersion: null } }), undefined)
  assert.equal(latestRowVersionOf({ code: 200, data: { rowVersion: '' } }), undefined)
  assert.equal(latestRowVersionOf(null), undefined)
  assert.equal(latestRowVersionOf(undefined), undefined)

  const form = {
    id: 99,
    vin: 'LSVAA000000000001',
    modelCode: 'USER-EDITED',
    terminalId: 'T-EDITED',
    rowVersion: 3
  }
  const updated = applyLatestRowVersion(form, { code: 200, data: { rowVersion: 8, modelCode: 'SERVER-OLD', terminalId: 'T-OLD' } })
  assert.equal(updated, true)
  assert.equal(form.rowVersion, 8)
  assert.equal(form.modelCode, 'USER-EDITED', '不得覆盖用户已编辑的车型')
  assert.equal(form.terminalId, 'T-EDITED', '不得覆盖用户已编辑的终端')
  assert.equal(form.vin, 'LSVAA000000000001')
  assert.equal(form.id, 99)

  const stringForm = { code: 'C-1', rowVersion: 3 }
  assert.equal(applyLatestRowVersion(stringForm, { code: 200, data: { rowVersion: '9' } }), true)
  assert.equal(stringForm.rowVersion, '9', '字符串数字版本号按原值保留')
  assert.equal(stringForm.code, 'C-1')

  const missingForm = { code: 'KEEP', rowVersion: 4 }
  assert.equal(applyLatestRowVersion(missingForm, { code: 200, data: {} }), false)
  assert.equal(missingForm.rowVersion, 4, '详情缺失 rowVersion 时不得破坏现有版本号')
  assert.equal(missingForm.code, 'KEEP')
  assert.equal(applyLatestRowVersion(null, { rowVersion: 1 }), false)
})

test('车辆/服务端平台/客户端平台编辑保存：610003 冲突刷新 rowVersion 后仅重试一次', () => {
  const pages = [
    {
      file: 'src/views/iov/rsms/vehicle/index.vue',
      detailCall: 'getVehicle(this.form.vin)',
      updateCall: 'updateVehicle(this.form.vin, payload)'
    },
    {
      file: 'src/views/iov/rsms/serverPlatform/index.vue',
      detailCall: 'getServerPlatform(this.form.id)',
      updateCall: 'updateServerPlatform(this.form.id, payload)'
    },
    {
      file: 'src/views/iov/rsms/clientPlatform/index.vue',
      detailCall: 'getClientPlatform(this.form.id)',
      updateCall: 'updateClientPlatform(this.form.id, payload)'
    }
  ]
  pages.forEach(page => {
    const source = read(page.file)
    assert.ok(source.includes('isVersionConflictError'), page.file + ' 应引入版本冲突判断')
    assert.ok(source.includes('applyLatestRowVersion'), page.file + ' 应引入仅更新 rowVersion 的 helper')
    const start = source.indexOf('submitForm() {')
    assert.ok(start >= 0, page.file + ' 缺少 submitForm')
    const end = source.indexOf('\n    },', start)
    const block = source.slice(start, end)
    assert.ok(block.includes('isVersionConflictError(err)'), page.file + ' submitForm 应判断版本冲突')
    assert.ok(block.includes(page.detailCall), page.file + ' 冲突后应重新获取详情: ' + page.detailCall)
    assert.ok(block.includes('applyLatestRowVersion(this.form, response)'), page.file + ' 仅把最新 rowVersion 写回表单')
    assert.ok(block.includes('submitOnce(false)'), page.file + ' 重试一次后不再继续重试')
    assert.ok(block.includes('allowRetry'), page.file + ' 应限制最多重试一次')
    assert.equal(block.includes('while ('), false, page.file + ' 不应使用无限循环重试')
    assert.equal(block.includes('for ('), false, page.file + ' 不应使用循环重试')
    assert.equal((block.match(/submitOnce\(false\)/g) || []).length, 1, page.file + ' 仅重试一次调用')
    assert.ok(block.includes(page.updateCall), page.file + ' 应使用更新后的 form 重新构建 payload 提交')
    assert.ok(block.includes('submitLoading = true'), page.file + ' 提交开始应设置 loading')
    assert.ok(block.includes('this.submitLoading = false'), page.file + ' finally 应复位 submitLoading')
  })
})
