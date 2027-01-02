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

const helperPath = path.resolve(ROOT, 'src/utils/iov/rsmsSimulator.js')
const helper = loadEsModule(helperPath)

const {
  SIMULATOR_POLICY_OPTIONS,
  SIMULATOR_VALIDATION_STATUS_OPTIONS,
  SIMULATOR_MESSAGE_TYPE_OPTIONS,
  SIMULATOR_FRAME_EXPORT_COLUMNS,
  SIMULATOR_CORE_STAT_FIELDS,
  unwrapSimulatorResponse,
  isSimulatorOnline,
  getSimulatorOfflineMessage,
  normalizeSimulatorStatus,
  normalizeSimulatorStats,
  normalizeSimulatorConfigResponse,
  normalizeSimulatorFrameList,
  normalizeSimulatorFrameDetail,
  normalizeSimulatorListResult,
  normalizeSimulatorConfig,
  buildSimulatorConfigSummary,
  maskSimulatorIdentifier,
  maskSimulatorUsername,
  maskSimulatorUniqueCode,
  simulatorConfiguredLabel,
  simulatorPolicyLabel,
  simulatorPolicyTagType,
  simulatorValidationStatusLabel,
  simulatorValidationStatusTagType,
  simulatorInvalidFrameActionLabel,
  simulatorMessageTypeLabel,
  simulatorIdentifierKind,
  simulatorIdentifierRole,
  simulatorIdentifierLabelKey,
  simulatorProtocolVersionLabel,
  simulatorResponseSentLabel,
  simulatorAckCodeLabel,
  simulatorFrameAckDisplay,
  simulatorFrameAckLabel,
  formatSimulatorTime,
  formatSimulatorStatValue,
  formatSimulatorRate,
  buildSimulatorStatCards,
  buildSimulatorExtraStats,
  buildSimulatorLatestByVinList,
  formatSimulatorJson,
  formatSimulatorIssues,
  buildSimulatorFrameDetailDisplay,
  cleanSimulatorFrameQuery,
  buildSimulatorExportQuery,
  buildSimulatorCheckResultQuery,
  buildSimulatorConfigForm,
  buildSimulatorConfigPayload,
  validateSimulatorConfigForm,
  buildSimulatorFramesCsv,
  simulatorCsvFileName
} = helper

const apiSource = read('src/api/iov/rsms/simulator.js')
const pageSource = read('src/views/iov/rsms/simulator/index.vue')

// ==================== API 封装静态检查 ====================

function extractFunction(source, name) {
  const start = source.indexOf('export function ' + name + '(')
  assert.notEqual(start, -1, '缺少导出函数 ' + name)
  const end = source.indexOf('\n}', start)
  return source.slice(start, end)
}

test('模拟器 API：BASE 前缀与全部端点路径/方法/参数符合契约', () => {
  assert.match(apiSource, /SIMULATOR_BASE_URL = '\/iov-rsms\/api\/mpt\/rsms\/v1\/simulator'/)

  const endpoints = [
    ['getSimulatorStatus', "base() + '/status'"],
    ['getSimulatorConfig', "base() + '/config'"],
    ['updateSimulatorConfig', "base() + '/config'"],
    ['getSimulatorStats', "base() + '/stats'"],
    ['listSimulatorFrames', "base() + '/frames'"],
    ['getSimulatorFrame', "base() + '/frames/' + id"],
    ['listSimulatorCheckResults', "base() + '/check-results'"],
    ['listSimulatorSessions', "base() + '/sessions'"],
    ['exportSimulatorFrames', "base() + '/export'"]
  ]
  endpoints.forEach(([name, urlPattern]) => {
    const fn = extractFunction(apiSource, name)
    assert.ok(fn.includes(urlPattern), name + ' 路径应为 ' + urlPattern)
  })

  ;['getSimulatorStatus', 'getSimulatorConfig', 'getSimulatorStats', 'listSimulatorFrames',
    'getSimulatorFrame', 'listSimulatorCheckResults', 'listSimulatorSessions', 'exportSimulatorFrames'].forEach(name => {
    const fn = extractFunction(apiSource, name)
    assert.match(fn, /method: 'get'/, name + ' 必须为 GET')
  })

  ;['listSimulatorFrames', 'listSimulatorCheckResults', 'exportSimulatorFrames'].forEach(name => {
    const fn = extractFunction(apiSource, name)
    assert.match(fn, /params: query/, name + ' 必须携带 params')
  })

  const putFn = extractFunction(apiSource, 'updateSimulatorConfig')
  assert.match(putFn, /method: 'put'/, 'updateSimulatorConfig 必须为 PUT')
  assert.match(putFn, /data: data/, 'updateSimulatorConfig 必须通过 data 提交')
})

// ==================== helper：在线/离线识别与响应归一化 ====================

test('在线/离线识别：仅明确 online=true 视为在线，离线响应不伪造统计/列表', () => {
  assert.equal(isSimulatorOnline({ online: true }), true)
  assert.equal(isSimulatorOnline({ online: 'true' }), true)
  assert.equal(isSimulatorOnline({ online: false }), false)
  assert.equal(isSimulatorOnline({}), false)
  assert.equal(isSimulatorOnline(null), false)
  assert.equal(getSimulatorOfflineMessage({ online: false, message: '连接被拒绝' }), '连接被拒绝')
  assert.equal(getSimulatorOfflineMessage({}, '自定义兜底'), '自定义兜底')

  const statusOffline = normalizeSimulatorStatus({
    code: 200,
    message: 'ok',
    data: { online: false, message: '模拟器未启动', config: null, stats: null, checkedAt: '2026-01-01T00:00:00' }
  })
  assert.equal(statusOffline.online, false)
  assert.equal(statusOffline.message, '模拟器未启动')
  assert.equal(statusOffline.config, null)
  assert.equal(statusOffline.stats, null)

  const statusOnline = normalizeSimulatorStatus({
    code: 200,
    data: {
      online: true,
      checkedAt: '2026-01-01T00:00:00',
      config: { policy: 'SUCCESS', port: 9000, expectedUsername: 'operator' },
      stats: { totalReceived: 10 }
    }
  })
  assert.equal(statusOnline.online, true)
  assert.equal(statusOnline.config.port, 9000)
  assert.equal(statusOnline.stats.totalReceived, 10)

  const statsOffline = normalizeSimulatorStats({
    code: 200,
    data: { online: false, message: '离线', stats: null }
  })
  assert.deepEqual(statsOffline, { online: false, message: '离线', stats: null, checkedAt: '' })

  const listOffline = normalizeSimulatorListResult({
    code: 200,
    data: { online: false, message: '离线', records: [] }
  })
  assert.deepEqual(listOffline, { online: false, message: '离线', records: [] })

  const frameListOffline = normalizeSimulatorFrameList({
    code: 200,
    data: { online: false, message: '离线', records: [], total: 0, pageNum: 1, pageSize: 20 }
  })
  assert.equal(frameListOffline.online, false)
  assert.deepEqual(frameListOffline.records, [])
  assert.equal(frameListOffline.total, 0)

  const detailOffline = normalizeSimulatorFrameDetail({
    code: 200,
    data: { online: false, message: '离线', frame: null }
  })
  assert.equal(detailOffline.online, false)
  assert.equal(detailOffline.frame, null)
  assert.equal(detailOffline.notFound, false)

  const detailNotFound = normalizeSimulatorFrameDetail({
    code: 200,
    data: { online: true, frame: null, notFound: true, message: '记录不存在' }
  })
  assert.equal(detailNotFound.online, true)
  assert.equal(detailNotFound.frame, null)
  assert.equal(detailNotFound.notFound, true)
  assert.equal(detailNotFound.message, '记录不存在')
})

test('列表/配置响应归一化：支持信封/裸数据/字段缺失容错', () => {
  const page = normalizeSimulatorFrameList({
    code: 200,
    data: {
      online: true,
      records: [{ id: 'F1' }, { id: 'F2' }],
      total: '2',
      pageNum: 2,
      pageSize: 50
    }
  })
  assert.equal(page.online, true)
  assert.equal(page.records.length, 2)
  assert.equal(page.total, 2)
  assert.equal(page.pageNum, 2)
  assert.equal(page.pageSize, 50)

  const stats = normalizeSimulatorStats({
    code: 200,
    data: { online: true, checkedAt: '2026-01-01T00:00:00', stats: { totalReceived: 3, extraUnknown: { a: 1 } } }
  })
  assert.equal(stats.online, true)
  assert.equal(stats.stats.extraUnknown.a, 1)
  assert.equal(stats.checkedAt, '2026-01-01T00:00:00')

  const config = normalizeSimulatorConfigResponse({
    code: 200,
    data: {
      online: true,
      config: { policy: 'DELAY', delayMs: 500, expectedPassword: 'should-never-leak' },
      updatedBy: 'admin',
      updatedAt: '2026-01-01T00:00:00'
    }
  })
  assert.equal(config.online, true)
  assert.equal(config.config.policy, 'DELAY')
  assert.equal(config.updatedBy, 'admin')
  assert.equal(Object.prototype.hasOwnProperty.call(config.config, 'expectedPassword'), false)
})

// ==================== helper：配置摘要/脱敏/标签 ====================

test('配置摘要：数值/布尔/枚举展示且用户名/唯一识别码/密码绝不回显明文', () => {
  const secretUsername = 'operator@example.com'
  const secretPassword = 'super-secret-password'
  const config = {
    policy: 'RATE_LIMIT',
    delayMs: 300,
    rateLimitMaxPerWindow: 100,
    rateLimitWindowMs: 60000,
    invalidFrameAction: 'DISCONNECT',
    host: '0.0.0.0',
    port: 9000,
    protocolVersion: '2025',
    expectedUniqueCodes: ['UNIQUE-CODE-001'],
    expectedUsername: secretUsername,
    expectedPassword: secretPassword,
    expectedPasswordConfigured: true,
    persistenceEnabled: false,
    tablePrefix: 'sim_',
    retentionDays: 30
  }
  const safe = normalizeSimulatorConfig(config)
  assert.equal(safe.policy, 'RATE_LIMIT')
  assert.equal(safe.delayMs, 300)
  assert.equal(safe.port, 9000)
  assert.equal(safe.expectedPasswordConfigured, true)
  assert.equal(safe.persistenceEnabled, false)
  assert.equal(Object.prototype.hasOwnProperty.call(safe, 'expectedPassword'), false)

  const summary = buildSimulatorConfigSummary(config)
  const byKey = {}
  summary.forEach(item => { byKey[item.key] = item })
  assert.equal(summary.length, 14)
  assert.equal(byKey.policy.value, '触发限流')
  assert.equal(byKey.delayMs.value, '300')
  assert.equal(byKey.rateLimitMaxPerWindow.value, '100')
  assert.equal(byKey.rateLimitWindowMs.value, '60000')
  assert.equal(byKey.invalidFrameAction.value, '断开连接')
  assert.equal(byKey.port.value, '9000')
  assert.equal(byKey.protocolVersion.value, 'GB/T 32960-2025')
  assert.equal(byKey.expectedUsername.value.includes(secretUsername), false)
  assert.ok(byKey.expectedUsername.value.includes('*'))
  assert.equal(byKey.expectedUniqueCodes.value.includes('UNIQUE-CODE-001'), false)
  assert.equal(byKey.expectedPasswordConfigured.value, '已配置')
  assert.equal(byKey.persistenceEnabled.value, '停用')
  const fullText = JSON.stringify(summary)
  assert.equal(fullText.includes(secretUsername), false, '摘要不得回显用户名明文')
  assert.equal(fullText.includes(secretPassword), false, '摘要不得回显密码明文')

  assert.equal(maskSimulatorIdentifier('ab****yz'), 'ab****yz')
  assert.equal(maskSimulatorIdentifier('未配置', '未配置'), '未配置')
  assert.equal(normalizeSimulatorConfig({ expectedUniqueCodes: '未配置', expectedUsername: '未配置' }).expectedUniqueCodes, '未配置')
  assert.equal(maskSimulatorUsername({ username: secretUsername }).includes(secretUsername), false)
  assert.equal(maskSimulatorUsername({ usernameMasked: 'op****om' }), 'op****om')
  assert.equal(maskSimulatorUniqueCode('').length > 0, true)
  assert.equal(maskSimulatorUniqueCode('UNIQUE-CODE-001').includes('UNIQUE-CODE-001'), false)
  assert.equal(simulatorConfiguredLabel(true), '已配置')
  assert.equal(simulatorConfiguredLabel(false), '未配置')
  assert.equal(buildSimulatorConfigSummary(null).length, 0)
})

test('策略/校验状态/消息类型标签与未知值容错', () => {
  assert.equal(SIMULATOR_POLICY_OPTIONS.length, 10)
  ;['SUCCESS', 'ERROR', 'VIN_DUPLICATE', 'NO_RESPONSE', 'INVALID_ACK', 'DELAY', 'REJECT', 'RATE_LIMIT', 'DISCONNECT', 'IGNORE'].forEach(code => {
    assert.ok(SIMULATOR_POLICY_OPTIONS.some(item => item.value === code), '缺少策略选项 ' + code)
    assert.notEqual(simulatorPolicyLabel(code), code)
    assert.notEqual(simulatorPolicyLabel(code), '-')
  })
  assert.equal(simulatorPolicyLabel('success'), '正常应答')
  assert.equal(simulatorPolicyLabel('UNKNOWN_POLICY'), 'UNKNOWN_POLICY')
  assert.equal(simulatorPolicyLabel(''), '-')
  assert.equal(simulatorPolicyTagType('SUCCESS'), 'success')
  assert.equal(simulatorPolicyTagType('ERROR'), 'danger')
  assert.equal(simulatorPolicyTagType('unknown'), 'info')

  assert.equal(SIMULATOR_VALIDATION_STATUS_OPTIONS.length, 3)
  assert.equal(simulatorValidationStatusLabel('VALID'), '校验通过')
  assert.equal(simulatorValidationStatusLabel('WARNING'), '校验告警')
  assert.equal(simulatorValidationStatusLabel('INVALID'), '校验失败')
  assert.equal(simulatorValidationStatusLabel('pass'), '校验通过')
  assert.equal(simulatorValidationStatusLabel('warn'), '校验告警')
  assert.equal(simulatorValidationStatusLabel('failed'), '校验失败')
  assert.equal(simulatorValidationStatusLabel('SOMETHING_NEW'), 'SOMETHING_NEW')
  assert.equal(simulatorValidationStatusTagType('VALID'), 'success')
  assert.equal(simulatorValidationStatusTagType('WARNING'), 'warning')
  assert.equal(simulatorValidationStatusTagType('INVALID'), 'danger')

  assert.equal(simulatorInvalidFrameActionLabel('IGNORE'), '忽略非法帧')
  assert.equal(simulatorInvalidFrameActionLabel('DISCONNECT'), '断开连接')
  assert.equal(simulatorMessageTypeLabel('0x02'), '实时信息上报 0x02')
  assert.equal(simulatorMessageTypeLabel('HEARTBEAT'), '平台心跳 0x07')
  assert.equal(simulatorMessageTypeLabel('0x07'), '平台心跳 0x07')
  assert.equal(simulatorMessageTypeLabel(7), '平台心跳 0x07')
  assert.equal(simulatorProtocolVersionLabel('2016'), 'GB/T 32960-2016')
  assert.equal(simulatorProtocolVersionLabel('2025'), 'GB/T 32960-2025')
  assert.equal(simulatorResponseSentLabel(true), '已发送')
  assert.equal(simulatorResponseSentLabel(false), '未发送')
  assert.equal(simulatorResponseSentLabel(null), '-')
})

// ==================== helper：标识语义（VIN / 企业唯一识别码） ====================

test('标识角色与 i18n key：车辆级 0x01~0x04、平台级 0x05~0x07、其他/未知为 generic', () => {
  const vehicleCases = ['0x01', '0x02', '0x03', '0x04', '1', '2', '3', '4', '01', '04', 1, 4,
    'VEHICLE_LOGIN', 'vehicle_login', 'REALTIME', 'realtime', 'RESEND', 'VEHICLE_LOGOUT']
  vehicleCases.forEach(value => {
    assert.equal(simulatorIdentifierKind(value), 'vehicle', '车辆级: ' + value)
    assert.equal(simulatorIdentifierRole(value), 'vehicle', '角色别名: ' + value)
    assert.equal(simulatorIdentifierLabelKey(value), 'rsms.simulator.frame.identifierVehicle', '车辆级 key: ' + value)
  })
  const platformCases = ['0x05', '0x06', '0x07', '5', '6', '7', '05', '07', 5, 7,
    'PLATFORM_LOGIN', 'platform_login', 'PLATFORM_LOGOUT', 'HEARTBEAT', 'heartbeat']
  platformCases.forEach(value => {
    assert.equal(simulatorIdentifierKind(value), 'platform', '平台级: ' + value)
    assert.equal(simulatorIdentifierRole(value), 'platform', '平台角色别名: ' + value)
    assert.equal(simulatorIdentifierLabelKey(value), 'rsms.simulator.frame.identifierPlatform', '平台级 key: ' + value)
  })
  ;['0x08', '0x09', '0x0A', '0x0B', '0x80', 8, '8', 'CLOCK_SYNC', 'UNKNOWN', '', null, undefined, {}, true].forEach(value => {
    assert.equal(simulatorIdentifierKind(value), 'generic', '其他/未知: ' + String(value))
    assert.equal(simulatorIdentifierRole(value), 'generic', '其他/未知角色: ' + String(value))
    assert.equal(simulatorIdentifierLabelKey(value), 'rsms.simulator.frame.identifierGeneric', '其他/未知 key: ' + String(value))
  })
})

test('标识相关导出列与消息类型选项：表头不歧义、0x07 明确为平台心跳', () => {
  const vinColumn = SIMULATOR_FRAME_EXPORT_COLUMNS.find(col => col.key === 'vin')
  assert.ok(vinColumn, '导出列仍使用后端字段 key=vin')
  assert.equal(vinColumn.label, '唯一识别码 / VIN')
  const heartbeatOption = SIMULATOR_MESSAGE_TYPE_OPTIONS.find(item => item.value === '0x07')
  assert.ok(heartbeatOption)
  assert.equal(heartbeatOption.label, '平台心跳 0x07')
  const platformLogin = SIMULATOR_MESSAGE_TYPE_OPTIONS.find(item => item.value === '0x05')
  assert.equal(platformLogin.label, '平台登入 0x05')
  const platformLogout = SIMULATOR_MESSAGE_TYPE_OPTIONS.find(item => item.value === '0x06')
  assert.equal(platformLogout.label, '平台登出 0x06')
})

// ==================== helper：过滤参数/统计/详情/导出 ====================

test('过滤参数清理：去除空值、保留分页/过滤字段、导出不含分页参数', () => {
  const frameQuery = cleanSimulatorFrameQuery({
    pageNum: 2,
    pageSize: 50,
    vin: ' LFW123 ',
    messageType: '0x02',
    protocolVersion: '2025',
    validationStatus: 'VALID',
    sourceIp: '',
    startTime: '2026-12-01 00:00:00',
    endTime: '2026-12-31 23:59:59',
    unknown: 'ignored'
  })
  assert.deepEqual(frameQuery, {
    pageNum: 2,
    pageSize: 50,
    vin: 'LFW123',
    messageType: '0x02',
    protocolVersion: '2025',
    validationStatus: 'VALID',
    startTime: '2026-12-01T00:00:00',
    endTime: '2026-12-31T23:59:59'
  })
  const rangeQuery = cleanSimulatorFrameQuery({
    pageNum: 1,
    pageSize: 20,
    timeRange: ['2026-01-01 01:02', '2026-01-02 03:04:05']
  })
  assert.equal(rangeQuery.startTime, '2026-01-01T01:02:00')
  assert.equal(rangeQuery.endTime, '2026-01-02T03:04:05')

  const exportQuery = buildSimulatorExportQuery({
    pageNum: 3,
    pageSize: 10,
    vin: 'VIN',
    validationStatus: 'INVALID',
    timeRange: ['2026-01-01 00:00:00', '2026-01-02 00:00:00']
  })
  assert.equal(Object.prototype.hasOwnProperty.call(exportQuery, 'pageNum'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(exportQuery, 'pageSize'), false)
  assert.equal(exportQuery.vin, 'VIN')
  assert.equal(exportQuery.validationStatus, 'INVALID')
  assert.equal(exportQuery.startTime, '2026-01-01T00:00:00')

  const checkQuery = buildSimulatorCheckResultQuery({ vin: ' V1 ', validationStatus: 'WARNING', messageType: '', extra: 'x' })
  assert.deepEqual(checkQuery, { vin: 'V1', validationStatus: 'WARNING' })
})

test('模拟器帧详情 Long ID 字符串保留：id/currentFrameId 展示与请求路径不丢精度', () => {
  const longFrameId = '2138628737221005313'
  const display = buildSimulatorFrameDetailDisplay({ id: longFrameId, sessionId: longFrameId })
  assert.equal(display.id, longFrameId)
  assert.equal(display.sessionId, longFrameId)
  const detail = normalizeSimulatorFrameDetail({ data: { online: true, frame: { id: longFrameId } } })
  assert.equal(detail.frame.id, longFrameId)
  assert.match(apiSource, /base\(\) \+ '\/frames\/' \+ id/, '帧详情路径直接拼接字符串 ID')
  assert.ok(pageSource.includes('getSimulatorFrame(id)'))
  assert.ok(pageSource.includes('this.currentFrameId = row && row.id !== undefined && row.id !== null ? row.id : \'\''))
})

test('统计/时间/详情格式化：缺失与额外字段容错、JSON pretty 纯文本', () => {
  const cards = buildSimulatorStatCards({
    totalReceived: 12,
    validCount: 10,
    warningCount: 1,
    invalidCount: 1,
    abnormalValueFrames: 2,
    emptyVinCount: 3,
    emptyRate: 0.25,
    abnormalRate: 2,
    unknownExtra: 'abc'
  })
  assert.equal(cards.length, SIMULATOR_CORE_STAT_FIELDS.length)
  const cardMap = {}
  cards.forEach(card => { cardMap[card.key] = card.value })
  assert.equal(cardMap.totalReceived, '12')
  assert.equal(cardMap.emptyRate, '25.00%')
  assert.equal(cardMap.abnormalRate, '2.00%')
  const missingCards = buildSimulatorStatCards({})
  missingCards.forEach(card => assert.equal(card.value, '-'))

  const extras = buildSimulatorExtraStats({ totalReceived: 1, byType: { '0x02': 3 }, note: 'x' })
  assert.equal(extras.length, 2)
  assert.ok(extras.some(item => item.key === 'byType' && item.value.includes('0x02: 3')))
  assert.equal(formatSimulatorStatValue([1, 2]), '1, 2')
  assert.equal(formatSimulatorRate('not-a-number'), 'not-a-number')

  assert.equal(formatSimulatorTime('2026-01-01T10:20:30.123Z'), '2026-01-01 10:20:30')
  assert.equal(formatSimulatorTime('2026-01-01 10:20:30'), '2026-01-01 10:20:30')
  assert.equal(formatSimulatorTime(''), '-')

  assert.equal(formatSimulatorJson(''), '-')
  assert.equal(formatSimulatorJson({ b: 2, a: 1 }), '{\n  "b": 2,\n  "a": 1\n}')
  assert.equal(formatSimulatorJson('not-json'), 'not-json')
  assert.equal(formatSimulatorIssues(['bad vin', { code: 'E2' }]), '1. bad vin\n2. {"code":"E2"}')
  assert.equal(formatSimulatorIssues([]), '-')

  const display = buildSimulatorFrameDetailDisplay({
    id: 'F1',
    sessionId: 'S1',
    sourceIp: '10.0.0.1',
    protocolVersion: '2016',
    vin: 'VIN1',
    messageType: '0x02',
    commandFlag: 0,
    ackFlag: '1',
    encryptionMethod: 1,
    validationStatus: 'INVALID',
    receivedAt: '2026-01-01T00:00:00',
    rawHex: '0102',
    rawBase64: 'AQI=',
    parsedFields: { a: 1 },
    validationIssues: ['bad'],
    responsePolicy: 'ERROR',
    responseAckCode: '0x02',
    responseSent: true,
    error: 'oops'
  })
  assert.equal(display.protocolVersion, 'GB/T 32960-2016')
  assert.equal(display.messageType, '实时信息上报 0x02')
  assert.equal(display.validationStatus, '校验失败')
  assert.equal(display.responsePolicy, '错误应答')
  assert.equal(display.responseAckCode, '其他错误 (0x02)')
  assert.equal(display.responseSent, '已发送')
  assert.equal(buildSimulatorFrameDetailDisplay({ responseAckCode: 1 }).responseAckCode, '成功 (0x01)')
  assert.equal(buildSimulatorFrameDetailDisplay({ responseAckCode: '1' }).responseAckCode, '成功 (0x01)')
  assert.equal(buildSimulatorFrameDetailDisplay({ responseAckCode: '0x01' }).responseAckCode, '成功 (0x01)')
  assert.equal(buildSimulatorFrameDetailDisplay({}).responseAckCode, '-')
  assert.equal(display.rawHex, '0102')
  assert.equal(display.parsedFieldsText, '{\n  "a": 1\n}')
  assert.equal(display.validationIssuesText, '1. bad')
  assert.equal(display.receivedAt, '2026-01-01 00:00:00')
})

test('CSV 导出：BOM、列映射、逗号/引号/换行转义与文件名', () => {
  const keys = SIMULATOR_FRAME_EXPORT_COLUMNS.map(col => col.key)
  ;['id', 'vin', 'messageType', 'protocolVersion', 'validationStatus', 'responsePolicy',
    'responseAckCode', 'responseSent', 'sourceIp', 'receivedAt', 'sessionId', 'error'].forEach(key => {
    assert.ok(keys.includes(key), '导出列缺少 ' + key)
  })
  const csv = buildSimulatorFramesCsv([
    {
      id: 'F1',
      vin: 'VIN1',
      messageType: '0x02',
      protocolVersion: '2025',
      validationStatus: 'VALID',
      responsePolicy: 'SUCCESS',
      responseAckCode: 'ACK,1',
      responseSent: true,
      sourceIp: '10.0.0.1',
      receivedAt: '2026-01-01T00:00:00',
      sessionId: 'S1',
      error: '含"引号"\n换行'
    }
  ])
  assert.equal(csv.charCodeAt(0), 0xFEFF)
  const lines = csv.slice(1).split('\r\n')
  assert.ok(lines[0].startsWith('帧ID,唯一识别码 / VIN,消息类型,协议版本,校验状态,应答策略'))
  assert.ok(lines[1].includes('F1,VIN1,实时信息上报 0x02,GB/T 32960-2025,校验通过,正常应答,成功 (0x01),已发送,10.0.0.1,2026-01-01 00:00:00,S1,"含""引号""'))
  assert.ok(csv.includes('"含""引号""\n换行"'))
  assert.match(simulatorCsvFileName(), /^rsms_simulator_frames_\d{14}\.csv$/)
})

// ==================== helper：应答码友好展示 ====================

test('应答码友好展示：已知码/十六进制/未知码/旧值/空值/非数字容错', () => {
  assert.equal(simulatorAckCodeLabel(1), '成功 (0x01)')
  assert.equal(simulatorAckCodeLabel('1'), '成功 (0x01)')
  assert.equal(simulatorAckCodeLabel(0x01), '成功 (0x01)')
  assert.equal(simulatorAckCodeLabel('0x01'), '成功 (0x01)')
  assert.equal(simulatorAckCodeLabel('0X01'), '成功 (0x01)')
  assert.equal(simulatorAckCodeLabel(2), '其他错误 (0x02)')
  assert.equal(simulatorAckCodeLabel('0x02'), '其他错误 (0x02)')
  assert.equal(simulatorAckCodeLabel('0x03'), 'VIN重复 (0x03)')
  assert.equal(simulatorAckCodeLabel('0x04'), 'VIN不存在 (0x04)')
  assert.equal(simulatorAckCodeLabel('0x05'), '验签错误 (0x05)')
  assert.equal(simulatorAckCodeLabel('0x06'), '数据结构错误 (0x06)')
  assert.equal(simulatorAckCodeLabel('0x07'), '解密错误 (0x07)')
  assert.equal(simulatorAckCodeLabel('0xFE'), '命令 (0xFE)')
  assert.equal(simulatorAckCodeLabel('fe'), '命令 (0xFE)')
  assert.equal(simulatorAckCodeLabel('0xfe'), '命令 (0xFE)')
  assert.equal(simulatorAckCodeLabel('ACK,1'), '成功 (0x01)')
  assert.equal(simulatorAckCodeLabel(0x0A), '0x0A')
  assert.equal(simulatorAckCodeLabel(99), '0x63')
  assert.equal(simulatorAckCodeLabel(153), '0x99')
  assert.equal(simulatorAckCodeLabel('0x99'), '0x99')
  assert.equal(simulatorAckCodeLabel(''), '')
  assert.equal(simulatorAckCodeLabel('   '), '')
  assert.equal(simulatorAckCodeLabel(null), '')
  assert.equal(simulatorAckCodeLabel(undefined), '')
  assert.equal(simulatorAckCodeLabel('not-a-code'), 'not-a-code')
  assert.equal(simulatorAckCodeLabel({}), '')
})

test('帧列表应答码展示：未发送/不应答/空值不显示，正常时返回友好文本', () => {
  assert.equal(simulatorFrameAckLabel, simulatorFrameAckDisplay)
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: 1, responseSent: true, responsePolicy: 'SUCCESS' }), '成功 (0x01)')
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: '0x02', responseSent: true, responsePolicy: 'ERROR' }), '其他错误 (0x02)')
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: 1, responseSent: false, responsePolicy: 'SUCCESS' }), '')
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: 1, responseSent: 'false', responsePolicy: 'SUCCESS' }), '')
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: 1, responseSent: true, responsePolicy: 'NO_RESPONSE' }), '')
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: 1, responseSent: true, responsePolicy: 'no_response' }), '')
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: '', responseSent: true, responsePolicy: 'SUCCESS' }), '')
  assert.equal(simulatorFrameAckDisplay({ responseAckCode: null, responseSent: true }), '')
  assert.equal(simulatorFrameAckDisplay(null), '')
})

// ==================== helper：额外统计与 latestByVin 归一化 ====================

test('额外统计：排除 latestByVin/数组/复杂对象，保留标量与简单分布且限制长度', () => {
  const longValue = 'x'.repeat(500)
  const extras = buildSimulatorExtraStats({
    totalReceived: 10,
    verifiedCount: 8,
    byType: { '0x02': 3, '0x07': 1 },
    byValidation: { VALID: 5 },
    latestByVin: [{ vin: 'VIN1', lastReceivedAt: '2026-01-01 00:00:00' }],
    recentFrames: [1, 2, 3],
    nested: { a: { b: 1 } },
    longNote: longValue,
    empty: ''
  })
  const byKey = {}
  extras.forEach(item => { byKey[item.key] = item.value })
  assert.equal(Object.prototype.hasOwnProperty.call(byKey, 'latestByVin'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(byKey, 'recentFrames'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(byKey, 'nested'), false)
  assert.equal(byKey.verifiedCount, '8')
  assert.equal(byKey.byType, '0x02: 3; 0x07: 1')
  assert.equal(byKey.byValidation, 'VALID: 5')
  assert.equal(byKey.empty, '-')
  assert.ok(byKey.longNote.length <= 300)
  assert.ok(byKey.longNote.endsWith('…'))
  assert.deepEqual(buildSimulatorExtraStats(null), [])
  assert.deepEqual(buildSimulatorExtraStats([]), [])
})

test('latestByVin 归一化：数组/单对象/JSON 字符串/空值与字段容错', () => {
  const expected = {
    vin: 'VIN1',
    lastSamplingTime: '2026-01-01 10:00:00',
    lastReceivedAt: '2026-01-01 10:01:00',
    messageType: '0x02',
    protocolVersion: '2025',
    validationStatus: 'VALID'
  }
  assert.deepEqual(buildSimulatorLatestByVinList({
    latestByVin: [{ vin: 'VIN1', lastSamplingTime: '2026-01-01T10:00:00', lastReceivedAt: '2026-01-01 10:01:00', messageType: '0x02', protocolVersion: '2025', validationStatus: 'VALID' }]
  }), [expected])
  assert.deepEqual(buildSimulatorLatestByVinList({
    latestByVin: { vin: 'VIN1', lastSamplingTime: '2026-01-01 10:00:00', lastReceivedAt: '2026-01-01 10:01:00', messageType: '0x02', protocolVersion: '2025', validationStatus: 'VALID' }
  }), [expected])
  assert.deepEqual(buildSimulatorLatestByVinList({
    latestByVin: JSON.stringify([expected])
  }), [expected])
  assert.deepEqual(buildSimulatorLatestByVinList({
    latestByVin: [{ vin: 'VIN2', parsedFields: { samplingTime: '2026-01-02 08:00:00' }, receivedAt: '2026-01-02 08:00:01' }]
  }), [{
    vin: 'VIN2',
    lastSamplingTime: '2026-01-02 08:00:00',
    lastReceivedAt: '2026-01-02 08:00:01',
    messageType: '',
    protocolVersion: '',
    validationStatus: ''
  }])
  assert.deepEqual(buildSimulatorLatestByVinList({ latestByVin: '[]' }), [])
  assert.deepEqual(buildSimulatorLatestByVinList({ latestByVin: '' }), [])
  assert.deepEqual(buildSimulatorLatestByVinList({ latestByVin: null }), [])
  assert.deepEqual(buildSimulatorLatestByVinList({ latestByVin: [] }), [])
  assert.deepEqual(buildSimulatorLatestByVinList({}), [])
  assert.deepEqual(buildSimulatorLatestByVinList(null), [])
})

// ==================== helper：策略表单 ====================

test('策略表单构造/校验/payload 仅包含契约 5 字段', () => {
  const form = buildSimulatorConfigForm({
    policy: 'DELAY',
    delayMs: 100,
    rateLimitMaxPerWindow: 5,
    rateLimitWindowMs: 1000,
    invalidFrameAction: 'IGNORE',
    expectedPassword: 'never'
  })
  assert.deepEqual(form, {
    policy: 'DELAY',
    delayMs: 100,
    rateLimitMaxPerWindow: 5,
    rateLimitWindowMs: 1000,
    invalidFrameAction: 'IGNORE'
  })
  const payload = buildSimulatorConfigPayload(form)
  assert.deepEqual(Object.keys(payload).sort(), [
    'delayMs', 'invalidFrameAction', 'policy', 'rateLimitMaxPerWindow', 'rateLimitWindowMs'
  ])
  assert.equal(payload.policy, 'DELAY')
  assert.equal(payload.delayMs, 100)

  assert.equal(validateSimulatorConfigForm(form), '')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { policy: '' })), 'policyRequired')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { policy: 'BAD' })), 'policyInvalid')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { delayMs: -1 })), 'delayMsInvalid')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { delayMs: 1.5 })), 'delayMsInvalid')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { rateLimitMaxPerWindow: '' })), 'rateLimitMaxInvalid')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { rateLimitWindowMs: -5 })), 'rateLimitWindowInvalid')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { invalidFrameAction: '' })), 'invalidFrameActionRequired')
  assert.equal(validateSimulatorConfigForm(Object.assign({}, form, { invalidFrameAction: 'DROP' })), 'invalidFrameActionInvalid')
})

// ==================== 页面静态检查 ====================

test('模拟平台页面：name/权限码/无 v-html/离线提示/二次确认/详情抽屉/导出/i18n', () => {
  assert.ok(pageSource.includes("name: 'RsmsSimulator'"))
  assert.ok(pageSource.includes('iov:rsms:simulator:list'))
  assert.ok(pageSource.includes("v-hasPermi=\"['iov:rsms:simulator:query']\""))
  assert.ok(pageSource.includes("v-hasPermi=\"['iov:rsms:simulator:config']\""))
  assert.equal(pageSource.includes('v-html'), false, '禁止使用 v-html')
  assert.ok(pageSource.includes('rsms.simulator.offlineTitle'))
  assert.ok(pageSource.includes('updateSimulatorConfig('))
  assert.ok(pageSource.includes('$modal.confirm'))
  assert.ok(pageSource.includes('policyConfirm'))
  assert.ok(pageSource.includes('detail-drawer'))
  assert.ok(pageSource.includes('handleExport'))
  assert.ok(pageSource.includes('buildSimulatorFramesCsv'))
  assert.ok(pageSource.includes('SIMULATOR_FRAME_EXPORT_COLUMNS'))
  assert.ok(pageSource.includes('el-drawer') || pageSource.includes('detail-drawer'))
  assert.ok(pageSource.includes('v-loading'))
  assert.ok(pageSource.includes('empty-text'))
  assert.ok(pageSource.includes('pageNum') && pageSource.includes('pageSize'))
  assert.ok(pageSource.includes("from '@/api/iov/rsms/simulator'"))
  ;['getSimulatorStatus', 'getSimulatorConfig', 'updateSimulatorConfig', 'getSimulatorStats',
    'listSimulatorFrames', 'getSimulatorFrame', 'listSimulatorCheckResults', 'listSimulatorSessions',
    'exportSimulatorFrames'].forEach(name => {
    assert.ok(pageSource.includes(name), '页面应使用 API ' + name)
  })
})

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

test('模拟平台 i18n：zh/en 对称且页面使用的所有文案 key 均存在', () => {
  const stubRequire = () => ({ __esModule: true, default: {} })
  const zhModule = loadEsModule(path.resolve(ROOT, 'src/lang/zh.js'), stubRequire)
  const enModule = loadEsModule(path.resolve(ROOT, 'src/lang/en.js'), stubRequire)
  const zhRsms = (zhModule.default || zhModule).rsms
  const enRsms = (enModule.default || enModule).rsms
  assert.ok(zhRsms.simulator, 'zh 缺少 rsms.simulator')
  assert.ok(enRsms.simulator, 'en 缺少 rsms.simulator')
  const zhKeys = flattenKeys(zhRsms.simulator, 'rsms.simulator')
  const enKeys = flattenKeys(enRsms.simulator, 'rsms.simulator')
  assert.deepEqual(zhKeys, enKeys, '模拟平台中英文 key 必须对称')

  const expectedDynamic = [
    'rsms.simulator.config.policy',
    'rsms.simulator.config.delayMs',
    'rsms.simulator.config.rateLimitMaxPerWindow',
    'rsms.simulator.config.rateLimitWindowMs',
    'rsms.simulator.config.invalidFrameAction',
    'rsms.simulator.config.host',
    'rsms.simulator.config.port',
    'rsms.simulator.config.protocolVersion',
    'rsms.simulator.config.expectedUniqueCodes',
    'rsms.simulator.config.expectedUsername',
    'rsms.simulator.config.expectedPasswordConfigured',
    'rsms.simulator.config.persistenceEnabled',
    'rsms.simulator.config.tablePrefix',
    'rsms.simulator.config.retentionDays',
    'rsms.simulator.policyOptions.SUCCESS',
    'rsms.simulator.policyOptions.ERROR',
    'rsms.simulator.policyOptions.VIN_DUPLICATE',
    'rsms.simulator.policyOptions.NO_RESPONSE',
    'rsms.simulator.policyOptions.INVALID_ACK',
    'rsms.simulator.policyOptions.DELAY',
    'rsms.simulator.policyOptions.REJECT',
    'rsms.simulator.policyOptions.RATE_LIMIT',
    'rsms.simulator.policyOptions.DISCONNECT',
    'rsms.simulator.policyOptions.IGNORE',
    'rsms.simulator.validationOptions.VALID',
    'rsms.simulator.validationOptions.WARNING',
    'rsms.simulator.validationOptions.INVALID',
    'rsms.simulator.invalidFrameActions.IGNORE',
    'rsms.simulator.invalidFrameActions.DISCONNECT',
    'rsms.simulator.validation.policyRequired',
    'rsms.simulator.validation.policyInvalid',
    'rsms.simulator.validation.delayMsInvalid',
    'rsms.simulator.validation.rateLimitMaxInvalid',
    'rsms.simulator.validation.rateLimitWindowInvalid',
    'rsms.simulator.validation.invalidFrameActionRequired',
    'rsms.simulator.validation.invalidFrameActionInvalid',
    'rsms.simulator.frame.identifier',
    'rsms.simulator.frame.identifierPlaceholder',
    'rsms.simulator.frame.identifierHint',
    'rsms.simulator.frame.identifierVehicle',
    'rsms.simulator.frame.identifierPlatform',
    'rsms.simulator.frame.identifierGeneric',
    'rsms.simulator.checkResult.identifier',
    'rsms.simulator.checkResult.identifierPlaceholder'
  ]
  expectedDynamic.forEach(key => {
    assert.ok(zhKeys.includes(key), 'zh 缺少 ' + key)
    assert.ok(enKeys.includes(key), 'en 缺少 ' + key)
  })

  const regex = /\$t\('([^']+)'/g
  let match
  const usedKeys = new Set()
  while ((match = regex.exec(pageSource)) !== null) {
    const key = match[1]
    if (!key.endsWith('.')) usedKeys.add(key)
  }
  assert.ok(usedKeys.size > 30, '应解析到页面 i18n key')
  usedKeys.forEach(key => {
    const localKey = key.replace(/^rsms\./, '')
    assert.ok(zhRsms && flattenKeys(zhRsms, 'rsms').includes(key), 'zh 缺少页面文案 ' + key)
    assert.ok(enRsms && flattenKeys(enRsms, 'rsms').includes(key), 'en 缺少页面文案 ' + key)
    assert.ok(localKey.length > 0)
  })

  ;[
    'rsms.simulator.stats.latestTitle',
    'rsms.simulator.stats.latestEmpty',
    'rsms.simulator.stats.latestVin',
    'rsms.simulator.stats.latestSamplingTime',
    'rsms.simulator.stats.latestReceivedAt',
    'rsms.simulator.stats.latestMessageType',
    'rsms.simulator.stats.latestProtocolVersion',
    'rsms.simulator.stats.latestValidationStatus'
  ].forEach(key => {
    assert.ok(zhKeys.includes(key), 'zh 缺少 ' + key)
    assert.ok(enKeys.includes(key), 'en 缺少 ' + key)
  })
})

test('模拟平台页面：应答码友好展示与 latestByVin 独立小表格布局', () => {
  assert.equal(pageSource.includes('safeText(scope.row.responseAckCode)'), false, '列表不得裸展示应答码')
  assert.ok(pageSource.includes('frameAckLabel(scope.row)'))
  assert.ok(pageSource.includes('simulatorFrameAckLabel'))
  assert.ok(pageSource.includes('{{ detailDisplay.responseAckCode }}'))
  assert.equal(pageSource.includes('safeText(detailDisplay.responseAckCode)'), false)
  assert.ok(pageSource.includes('buildSimulatorLatestByVinList'))
  assert.ok(pageSource.includes('latestByVinList'))
  assert.ok(pageSource.includes('sim-latest-section'))
  assert.ok(pageSource.includes('max-height="240"'))
  assert.ok(pageSource.includes('size="mini"'))
  assert.ok(pageSource.includes('show-overflow-tooltip'))
  assert.ok(pageSource.includes('table-layout: fixed'))
  assert.ok(pageSource.includes('word-break: break-all'))
  assert.ok(pageSource.includes('sim-extra-desc'))
  assert.equal(pageSource.includes('formatSimulatorStatValue(stats.latestByVin)'), false)
})


test('模拟平台标识语义：页面使用不歧义列名/占位/提示与动态详情标签，API 字段仍为 vin', () => {
  // 帧留痕查询与列表
  assert.ok(pageSource.includes("$t('rsms.simulator.frame.identifier')"))
  assert.ok(pageSource.includes("$t('rsms.simulator.frame.identifierPlaceholder')"))
  assert.ok(pageSource.includes("$t('rsms.simulator.frame.identifierHint')"))
  assert.equal(pageSource.includes("$t('rsms.simulator.frame.vin')"), false, '帧查询/列表不得再只写 VIN label')
  assert.equal(pageSource.includes("$t('rsms.simulator.frame.vinPlaceholder')"), false, '帧查询 placeholder 不得只写 VIN')
  assert.equal(pageSource.includes('请输入 VIN'), false)
  // 帧列表第一列表头 tooltip 与 prop=vin
  assert.ok(pageSource.includes('<el-table-column prop="vin"'))
  assert.ok(pageSource.includes('slot="header"'))
  assert.ok(pageSource.includes('el-tooltip'))
  // 详情动态标签基于 messageType
  assert.ok(pageSource.includes('simulatorIdentifierLabelKey'))
  assert.ok(pageSource.includes('detail.messageType'))
  assert.ok(pageSource.includes('$t(detailIdentifierLabelKey)'))
  assert.ok(pageSource.includes('safeText(detailDisplay.vin)'))
  // 校验结果 tab 同步不歧义
  assert.ok(pageSource.includes("$t('rsms.simulator.checkResult.identifier')"))
  assert.ok(pageSource.includes("$t('rsms.simulator.checkResult.identifierPlaceholder')"))
  assert.equal(pageSource.includes("$t('rsms.simulator.checkResult.vin')"), false, '校验结果不得再只写 VIN label')
  assert.equal(pageSource.includes("$t('rsms.simulator.checkResult.vinPlaceholder')"), false, '校验结果 placeholder 不得只写 VIN')
  // API/过滤字段不变
  assert.ok(pageSource.includes('v-model="frameQuery.vin"'))
  assert.ok(pageSource.includes('v-model="checkQuery.vin"'))
  assert.ok(pageSource.includes('prop="vin"'))
  assert.ok(pageSource.includes('buildSimulatorCheckResultQuery(this.checkQuery)'))
  // i18n 文案不歧义
  const stubRequire = () => ({ __esModule: true, default: {} })
  const zhModule = loadEsModule(path.resolve(ROOT, 'src/lang/zh.js'), stubRequire)
  const enModule = loadEsModule(path.resolve(ROOT, 'src/lang/en.js'), stubRequire)
  const zh = (zhModule.default || zhModule).rsms.simulator
  const en = (enModule.default || enModule).rsms.simulator
  assert.equal(zh.frame.identifier, '唯一识别码')
  assert.equal(zh.frame.identifierPlaceholder, '请输入唯一识别码 / VIN')
  assert.ok(zh.frame.identifierHint.includes('车辆数据为 VIN'))
  assert.ok(zh.frame.identifierHint.includes('平台级报文'))
  assert.equal(zh.frame.identifierVehicle, 'VIN')
  assert.equal(zh.frame.identifierPlatform, '企业唯一识别码')
  assert.equal(zh.frame.identifierGeneric, '唯一识别码 / VIN')
  assert.equal(zh.checkResult.identifier, '唯一识别码')
  assert.equal(zh.checkResult.identifierPlaceholder, '请输入唯一识别码 / VIN')
  assert.equal(zh.stats.latestVin, '唯一识别码 / VIN')
  assert.equal(en.frame.identifier, 'Unique Identifier')
  assert.equal(en.frame.identifierPlaceholder, 'Please enter unique identifier / VIN')
  assert.ok(en.frame.identifierHint.length > 0)
  assert.equal(en.frame.identifierVehicle, 'VIN')
  assert.equal(en.frame.identifierPlatform, 'Enterprise Unique Code')
  assert.equal(en.frame.identifierGeneric, 'Unique Identifier / VIN')
  assert.equal(en.checkResult.identifier, 'Unique Identifier')
  assert.equal(en.stats.latestVin, 'Unique Identifier / VIN')
  assert.ok(pageSource.includes("$t('rsms.simulator.stats.latestVin')"))
})
