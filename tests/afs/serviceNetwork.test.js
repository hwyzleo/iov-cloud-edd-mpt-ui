/**
 * 服务网络管理页面契约与纯函数单元测试（EDD-MPT-DSN-CR-012 最终修订版）。
 * 覆盖 API 模块、纯函数工具与页面源码契约；执行：npm run test:unit
 */
const path = require('path')
const fs = require('fs')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  AUTHORIZATION_STATUS,
  AUTHORIZATION_STATUS_LABELS,
  AUTHORIZATION_STATUS_TAGS,
  EFFECTIVE_AUTH_STATUS,
  EFFECTIVE_AUTH_STATUS_TAGS,
  DISPLAY_STATUS,
  DISPLAY_STATUS_TAGS,
  ACCEPT_STATUS,
  ACCEPT_STATUS_TAGS,
  DISPLAY_LABEL,
  CAPABILITY_CODE_PATTERN,
  ROW_VERSION_CONFLICT_MESSAGE,
  CAPABILITY_FALLBACK_HINT,
  authorizationStatusLabel,
  authorizationStatusTag,
  effectiveAuthStatusLabel,
  effectiveAuthStatusTag,
  displayStatusLabel,
  displayStatusTag,
  acceptStatusLabel,
  acceptStatusTag,
  displayLabelText,
  displayLabelTag,
  serviceTypeLabel,
  dealershipStateLabel,
  enableLabel,
  STORE_FORMAT_LABELS,
  storeFormatLabel,
  buildServiceNetworkQuery,
  normalizeCapabilityCodes,
  normalizeCapabilityOptions,
  validateCapabilityCodes,
  formatCapabilityCodes,
  validateAuthorizationPeriod,
  validateRowVersion,
  validateServiceNetworkForm,
  buildServiceNetworkPayload,
  buildPausePayload,
  buildResumePayload,
  isRowVersionConflict,
  canPause,
  canResume,
  resolveBaseSummary,
  resolveDerived,
  displayPauseInfo,
  formatServiceNetworkTime,
  formatDateRange,
  buildDealershipSearchParams,
  normalizeDealershipCandidate,
  mergeDealershipCandidates,
  isValidDealershipSelection
} = require('../../src/utils/afs/serviceNetwork')

const ROOT = path.resolve(__dirname, '../..')
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8')
const repeat = (char, count) => new Array(count + 1).join(char)

test('API 模块：网关前缀与端点契约，新增 capabilities 与 rowVersion 传参', () => {
  const api = read('src/api/afs/serviceNetwork.js')
  assert.match(api, /const BASE = '\/afs-asc\/api\/mpt\/service-network\/v1'/)
  assert.match(api, /export function listServiceNetworks\(params\)[\s\S]*?url: BASE \+ '\/list',\s*method: 'get'/)
  assert.match(api, /export function getServiceNetwork\(dealershipCode\)[\s\S]*?url: BASE \+ '\/' \+ encodeURIComponent\(dealershipCode\),\s*method: 'get'/)
  assert.match(api, /export function addServiceNetwork\(data\)[\s\S]*?url: BASE,\s*method: 'post'/)
  assert.match(api, /export function updateServiceNetwork\(dealershipCode, data\)[\s\S]*?url: BASE \+ '\/' \+ encodeURIComponent\(dealershipCode\),\s*method: 'put'/)
  assert.match(api, /export function pauseAccept\(dealershipCode, data\)[\s\S]*?url: BASE \+ '\/' \+ encodeURIComponent\(dealershipCode\) \+ '\/accept\/pause',\s*method: 'post',\s*data: data/)
  assert.match(api, /export function resumeAccept\(dealershipCode, data\)[\s\S]*?url: BASE \+ '\/' \+ encodeURIComponent\(dealershipCode\) \+ '\/accept\/resume',\s*method: 'post',\s*data: data/)
  assert.match(api, /export function listCapabilities\(params\)[\s\S]*?url: BASE \+ '\/capabilities',\s*method: 'get'/)

  assert.ok(!/export function (delete|export|import)\w*/i.test(api), '不得定义删除/导出/导入接口')
  assert.ok(!/\/delete|\/export|\/import/i.test(api), '不得出现删除/导出/导入端点')
  assert.ok(!api.includes("url: '/api/mpt/service-network/v1"), '不得直连 AFS-ASC 而绕过网关前缀')
  assert.ok(!api.includes('/fs-asc'), '不得出现错误路径 /fs-asc')
  assert.ok(!api.includes('pauseStartTime'), '暂停接单接口模块不传 pauseStartTime')
})

test('枚举标签与徽章映射：覆盖全部枚举，未知值安全回退', () => {
  assert.deepEqual(AUTHORIZATION_STATUS, { UNAUTHORIZED: '未授权', AUTHORIZED: '已授权', REVOKED: '已撤销' })
  assert.deepEqual(AUTHORIZATION_STATUS_LABELS, AUTHORIZATION_STATUS)
  assert.deepEqual(AUTHORIZATION_STATUS_TAGS, { UNAUTHORIZED: 'offline', AUTHORIZED: 'normal', REVOKED: 'danger' })
  assert.deepEqual(EFFECTIVE_AUTH_STATUS, { VALID: '有效', EXPIRED: '已过期', REVOKED: '已撤销', UNAUTHORIZED: '未授权', UNKNOWN: '未知' })
  assert.deepEqual(EFFECTIVE_AUTH_STATUS_TAGS, { VALID: 'normal', EXPIRED: 'warning', REVOKED: 'danger', UNAUTHORIZED: 'offline', UNKNOWN: 'offline' })
  assert.deepEqual(DISPLAY_STATUS, { SHOW: '展示', HIDDEN: '不展示' })
  assert.deepEqual(DISPLAY_STATUS_TAGS, { SHOW: 'normal', HIDDEN: 'offline' })
  assert.deepEqual(ACCEPT_STATUS, { ACCEPTING: '可接单', PAUSED: '暂不接单', UNAVAILABLE: '不可接单' })
  assert.deepEqual(ACCEPT_STATUS_TAGS, { ACCEPTING: 'normal', PAUSED: 'warning', UNAVAILABLE: 'offline' })
  assert.equal(DISPLAY_LABEL.OPEN, '营业中')
  assert.equal(DISPLAY_LABEL.RESTING, '休息中')
  assert.equal(DISPLAY_LABEL.PAUSED, '暂不接单')
  assert.equal(DISPLAY_LABEL.UNKNOWN, '未知/以门店为准')
  assert.equal(CAPABILITY_CODE_PATTERN.source, '^[A-Za-z0-9_-]{1,32}$')

  assert.equal(authorizationStatusLabel('AUTHORIZED'), '已授权')
  assert.equal(authorizationStatusLabel('X'), 'X')
  assert.equal(authorizationStatusLabel(null), '未知')
  assert.equal(authorizationStatusTag('REVOKED'), 'danger')
  assert.equal(authorizationStatusTag('X'), 'offline')
  assert.equal(effectiveAuthStatusLabel('VALID'), '有效')
  assert.equal(effectiveAuthStatusLabel('X'), 'X')
  assert.equal(effectiveAuthStatusTag('EXPIRED'), 'warning')
  assert.equal(effectiveAuthStatusTag('X'), 'offline')
  assert.equal(displayStatusLabel('SHOW'), '展示')
  assert.equal(displayStatusLabel('X'), 'X')
  assert.equal(displayStatusTag('HIDDEN'), 'offline')
  assert.equal(acceptStatusLabel('PAUSED'), '暂不接单')
  assert.equal(acceptStatusLabel('X'), 'X')
  assert.equal(acceptStatusTag('ACCEPTING'), 'normal')
  assert.equal(acceptStatusTag('X'), 'offline')
  assert.equal(displayLabelText('OPEN'), '营业中')
  assert.equal(displayLabelText('RESTING'), '休息中')
  assert.equal(displayLabelText('PAUSED'), '暂不接单')
  assert.equal(displayLabelText('X'), '未知/以门店为准')
  assert.equal(displayLabelText(null), '未知/以门店为准')
  assert.equal(displayLabelText('OPEN', false), '—')
  assert.equal(displayLabelTag('OPEN'), 'normal')
  assert.equal(displayLabelTag('X'), 'offline')
  assert.equal(serviceTypeLabel('A'), '售后')
  assert.equal(serviceTypeLabel('X'), 'X')
  assert.equal(dealershipStateLabel('1'), '营业')
  assert.equal(enableLabel(true), '启用')
  assert.equal(enableLabel(false), '停用')
  assert.equal(enableLabel(null), '未知')
})

test('经营类型只读映射：1/2/3/未知/空安全回退', () => {
  assert.deepEqual(STORE_FORMAT_LABELS, { '1': '直营', '2': '授权', '3': '经销' })
  assert.equal(storeFormatLabel(1), '直营')
  assert.equal(storeFormatLabel('2'), '授权')
  assert.equal(storeFormatLabel('3'), '经销')
  assert.equal(storeFormatLabel('1'), '直营')
  assert.equal(storeFormatLabel(0), '未知')
  assert.equal(storeFormatLabel(4), '未知')
  assert.equal(storeFormatLabel('bad'), '未知')
  assert.equal(storeFormatLabel(''), '未知')
  assert.equal(storeFormatLabel('  '), '未知')
  assert.equal(storeFormatLabel(null), '未知')
  assert.equal(storeFormatLabel(undefined), '未知')
})

test('列表查询构造：trim/空值省略/枚举透传/分页边界/无基础字段筛选', () => {
  assert.deepEqual(buildServiceNetworkQuery({
    dealershipCode: '  D001 ',
    authorizationStatus: 'AUTHORIZED',
    displayStatus: 'SHOW',
    acceptStatus: 'PAUSED',
    pageNum: 3,
    pageSize: 20,
    name: '不应出现',
    regionCode: 'R1'
  }), {
    dealershipCode: 'D001',
    authorizationStatus: 'AUTHORIZED',
    displayStatus: 'SHOW',
    acceptStatus: 'PAUSED',
    pageNum: 3,
    pageSize: 20
  })

  assert.deepEqual(buildServiceNetworkQuery({}), { pageNum: 1, pageSize: 10 })
  assert.equal(buildServiceNetworkQuery({ pageNum: 0, pageSize: 0 }).pageNum, 1)
  assert.equal(buildServiceNetworkQuery({ pageNum: -2, pageSize: 0 }).pageSize, 1)
  assert.equal(buildServiceNetworkQuery({ pageSize: 1000 }).pageSize, 100)
  assert.equal(buildServiceNetworkQuery({ pageSize: 50 }).pageSize, 50)
  const query = buildServiceNetworkQuery({ dealershipCode: '  ', authorizationStatus: '' })
  assert.ok(!Object.prototype.hasOwnProperty.call(query, 'dealershipCode'))
  assert.ok(!Object.prototype.hasOwnProperty.call(query, 'authorizationStatus'))
  assert.ok(!('name' in query))
  assert.ok(!('regionCode' in query))
})

test('服务能力：规范化/字典清洗/结构校验/展示回退', () => {
  assert.deepEqual(normalizeCapabilityCodes([' A ', 'B', 'A', '', 'bad code', repeat('X', 33), null, 12]), ['A', 'B', '12'])
  assert.deepEqual(normalizeCapabilityCodes('A,B, A'), ['A', 'B'])
  assert.deepEqual(normalizeCapabilityCodes(''), [])
  assert.deepEqual(normalizeCapabilityCodes(null), [])
  assert.deepEqual(normalizeCapabilityCodes({}), [])

  const options = normalizeCapabilityOptions([
    { code: ' B ', label: '', sort: 2 },
    { code: 'A', label: 'Alpha', sort: 1 },
    { code: 'A', label: 'Dup', sort: 0 },
    null,
    { code: '' },
    { code: 'C', label: 'Gamma', sort: 'bad' }
  ])
  assert.deepEqual(options.map(item => item.code), ['C', 'A', 'B'])
  assert.equal(options[0].label, 'Gamma')
  assert.equal(options[1].label, 'Alpha')
  assert.equal(options[2].label, 'B')
  assert.deepEqual(normalizeCapabilityOptions(null), [])
  assert.deepEqual(normalizeCapabilityOptions('not-array'), [])

  assert.equal(validateCapabilityCodes(null), null)
  assert.equal(validateCapabilityCodes([]), null)
  assert.equal(validateCapabilityCodes(['ok_1-2']), null)
  assert.equal(validateCapabilityCodes([repeat('a', 32)]), null)
  assert.ok(validateCapabilityCodes([repeat('a', 33)]))
  assert.ok(validateCapabilityCodes(['bad code']))
  assert.ok(validateCapabilityCodes([{}]))
  assert.equal(validateCapabilityCodes(' A , B '), null)
  assert.ok(validateCapabilityCodes('A,,bad code'))
  assert.ok(validateCapabilityCodes(['A'], [{ code: 'B', label: 'B' }]))
  assert.ok(validateCapabilityCodes(['A'], [{ code: 'B', label: 'B' }]).includes('未在字典'))
  assert.equal(validateCapabilityCodes(['A'], [{ code: 'A', label: 'A' }]), null)
  assert.equal(validateCapabilityCodes(['A'], []), null)

  const dict = [{ code: 'EV', label: '电动车服务' }, { code: 'CAM', label: '摄像头' }]
  assert.equal(formatCapabilityCodes(['EV', 'CAM'], dict), '电动车服务、摄像头')
  assert.equal(formatCapabilityCodes(['EV', 'X1'], dict), '电动车服务、X1（未在字典）')
  assert.equal(formatCapabilityCodes([], dict), '—')
  assert.equal(formatCapabilityCodes('EV,CAM'), 'EV、CAM')
})

test('授权有效期与表单校验', () => {
  assert.equal(validateAuthorizationPeriod('AUTHORIZED', '2026-01-01', '2026-12-31'), null)
  assert.equal(validateAuthorizationPeriod('AUTHORIZED', '2026-01-01', '2026-01-01'), null)
  assert.ok(validateAuthorizationPeriod('AUTHORIZED', '', '2026-12-31'))
  assert.ok(validateAuthorizationPeriod('AUTHORIZED', '2026-01-01', ''))
  assert.ok(validateAuthorizationPeriod('AUTHORIZED', '2026-12-31', '2026-01-01'))
  assert.equal(validateAuthorizationPeriod('UNAUTHORIZED', '', ''), null)
  assert.equal(validateAuthorizationPeriod('REVOKED', '', ''), null)
  assert.ok(validateAuthorizationPeriod('UNAUTHORIZED', '2026-12-31', '2026-01-01'))
  assert.ok(validateAuthorizationPeriod('AUTHORIZED', '2026-02-30', '2026-12-31'))
  assert.ok(validateAuthorizationPeriod('AUTHORIZED', '2026/01/01', '2026-12-31'))
  assert.ok(validateAuthorizationPeriod('UNAUTHORIZED', 'bad', ''))
  assert.equal(validateRowVersion(1), null)
  assert.equal(validateRowVersion('2'), null)
  assert.ok(validateRowVersion(''))
  assert.ok(validateRowVersion(null))
  assert.ok(validateRowVersion(-1))
  assert.ok(validateRowVersion(1.5))
  assert.ok(validateRowVersion('abc'))

  const baseAdd = {
    dealershipCode: 'D001',
    authorizationStatus: 'AUTHORIZED',
    authorizationStartDate: '2026-01-01',
    authorizationEndDate: '2026-12-31',
    displayStatus: 'SHOW',
    capabilityCodes: ['EV']
  }
  assert.deepEqual(validateServiceNetworkForm(baseAdd, 'add', []), {})
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseAdd, { dealershipCode: '  ' }), 'add', {}).dealershipCode)
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseAdd, { dealershipCode: repeat('D', 65) }), 'add', {}).dealershipCode)
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseAdd, { authorizationStatus: 'BAD' }), 'add', {}).authorizationStatus)
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseAdd, { displayStatus: 'BAD' }), 'add', {}).displayStatus)
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseAdd, { authorizationEndDate: '' }), 'add', {}).authorizationStartDate)
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseAdd, { capabilityCodes: ['bad code'] }), 'add', {}).capabilityCodes)
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseAdd, { capabilityCodes: ['EV'] }), 'add', [{ code: 'OTHER' }]).capabilityCodes)

  const baseEdit = {
    dealershipCode: 'D001',
    authorizationStatus: 'UNAUTHORIZED',
    displayStatus: 'HIDDEN',
    capabilityCodes: [],
    rowVersion: 3
  }
  assert.deepEqual(validateServiceNetworkForm(baseEdit, 'edit', []), {})
  assert.ok(validateServiceNetworkForm(Object.assign({}, baseEdit, { rowVersion: null }), 'edit', []).rowVersion)
  assert.deepEqual(validateServiceNetworkForm(Object.assign({}, baseEdit, { dealershipCode: '', rowVersion: 3 }), 'edit', []), {})
})

test('载荷构造：白名单字段/日期与能力规范化/rowVersion/暂停恢复载荷', () => {
  const form = {
    dealershipCode: ' D001 ',
    authorizationStatus: 'AUTHORIZED',
    authorizationStartDate: ' 2026-01-01 ',
    authorizationEndDate: '2026-12-31',
    displayStatus: 'SHOW',
    capabilityCodes: ['EV', ' EV ', 'bad code'],
    rowVersion: 5,
    name: '不应输出',
    address: '不应输出',
    serviceType: 'A',
    baseInfo: { name: 'X' },
    baseUnavailable: true,
    acceptStatus: 'PAUSED',
    pauseReason: '原因',
    effectiveVisible: true,
    canAcceptOrder: true,
    canInitiateBooking: true,
    displayLabel: 'OPEN',
    unknownReason: 'X'
  }

  const addPayload = buildServiceNetworkPayload(form, 'add')
  assert.deepEqual(Object.keys(addPayload).sort(), [
    'authorizationEndDate', 'authorizationStartDate', 'authorizationStatus', 'capabilityCodes', 'dealershipCode', 'displayStatus'
  ])
  assert.equal(addPayload.dealershipCode, 'D001')
  assert.equal(addPayload.authorizationStartDate, '2026-01-01')
  assert.deepEqual(addPayload.capabilityCodes, ['EV'])
  assert.ok(!('rowVersion' in addPayload))
  assert.ok(!('baseInfo' in addPayload))
  assert.ok(!('acceptStatus' in addPayload))

  const editPayload = buildServiceNetworkPayload(form, 'edit')
  assert.deepEqual(Object.keys(editPayload).sort(), [
    'authorizationEndDate', 'authorizationStartDate', 'authorizationStatus', 'capabilityCodes', 'displayStatus', 'rowVersion'
  ])
  assert.ok(!('dealershipCode' in editPayload))
  assert.equal(editPayload.rowVersion, 5)
  ;['name', 'address', 'serviceType', 'baseInfo', 'baseUnavailable', 'acceptStatus', 'pauseReason',
    'effectiveVisible', 'canAcceptOrder', 'canInitiateBooking', 'displayLabel', 'unknownReason'].forEach(function(key) {
    assert.ok(!(key in editPayload), 'edit payload 不得输出 ' + key)
    assert.ok(!(key in addPayload), 'add payload 不得输出 ' + key)
  })

  const emptyDates = buildServiceNetworkPayload({
    dealershipCode: 'D002',
    authorizationStatus: 'UNAUTHORIZED',
    authorizationStartDate: '',
    authorizationEndDate: '  ',
    displayStatus: 'HIDDEN',
    capabilityCodes: []
  }, 'add')
  assert.equal(emptyDates.authorizationStartDate, null)
  assert.equal(emptyDates.authorizationEndDate, null)

  const pause = buildPausePayload({ pauseReason: '  设备维护  ', rowVersion: 7, pauseStartTime: '2026-12-29 10:00:00' })
  assert.deepEqual(pause, { pauseReason: '设备维护', rowVersion: 7 })
  assert.ok(!('pauseStartTime' in pause))
  assert.ok(buildPausePayload({ pauseReason: '', rowVersion: 7 }).error)
  assert.ok(buildPausePayload({ pauseReason: '   ', rowVersion: 7 }).error)
  assert.ok(buildPausePayload({ pauseReason: repeat('a', 255), rowVersion: 7 }).pauseReason)
  assert.ok(buildPausePayload({ pauseReason: repeat('a', 256), rowVersion: 7 }).error)
  assert.ok(buildPausePayload({ pauseReason: '原因', rowVersion: null }).error)
  assert.ok(buildPausePayload({ pauseReason: '原因', rowVersion: 'abc' }).error)

  assert.deepEqual(buildResumePayload(9), { rowVersion: 9 })
  assert.ok(buildResumePayload(null).error)
  assert.ok(buildResumePayload(-1).error)
})

test('状态流转、冲突识别与基础摘要/派生判定', () => {
  assert.equal(canPause('ACCEPTING'), true)
  assert.equal(canPause('PAUSED'), false)
  assert.equal(canPause('UNAVAILABLE'), false)
  assert.equal(canResume('PAUSED'), true)
  assert.equal(canResume('UNAVAILABLE'), true)
  assert.equal(canResume('ACCEPTING'), false)

  assert.equal(ROW_VERSION_CONFLICT_MESSAGE, '数据已被他人更新，请刷新后重试')
  assert.ok(CAPABILITY_FALLBACK_HINT.includes('allow') || CAPABILITY_FALLBACK_HINT.includes('结构校验'))
  assert.equal(isRowVersionConflict('ROW_VERSION_CONFLICT'), true)
  assert.equal(isRowVersionConflict(new Error('交易失败：ROW_VERSION_CONFLICT')), true)
  assert.equal(isRowVersionConflict({ businessCode: 'ROW_VERSION_CONFLICT' }), true)
  assert.equal(isRowVersionConflict({ response: { status: 409 }}), true)
  assert.equal(isRowVersionConflict({ code: 409 }), true)
  assert.equal(isRowVersionConflict(new Error('数据已被他人更新，请刷新后重试')), false)
  assert.equal(isRowVersionConflict(new Error('版本冲突')), true)
  assert.equal(isRowVersionConflict(new Error('network error')), false)
  assert.equal(isRowVersionConflict(null), false)

  const normalRow = {
    dealershipCode: 'D001',
    baseUnavailable: false,
    baseInfo: {
      code: 'D001',
      name: '上海体验中心',
      shortName: '沪店',
      serviceType: 'S,A',
      storeFormat: 2,
      state: '1',
      enable: true,
      businessHours: '09:00-18:00',
      address: '浦东新区某路'
    },
    effectiveVisible: true,
    canAcceptOrder: true,
    canInitiateBooking: true,
    displayLabel: 'OPEN',
    acceptStatus: 'PAUSED',
    pauseReason: '设备维护',
    pauseStartTime: '2026-12-29 10:00:00'
  }
  const summary = resolveBaseSummary(normalRow)
  assert.equal(summary.available, true)
  assert.equal(summary.nameText, '上海体验中心')
  assert.equal(summary.shortNameText, '沪店')
  assert.equal(summary.serviceTypeText, '销售、售后')
  assert.equal(summary.storeFormatText, '授权')
  assert.equal(summary.stateText, '营业')
  assert.equal(summary.enableText, '启用')
  assert.equal(summary.businessHoursText, '09:00-18:00')
  assert.equal(summary.addressText, '浦东新区某路')
  assert.ok(!Object.prototype.hasOwnProperty.call(summary, 'rowValid'))

  const missing = resolveBaseSummary({ dealershipCode: 'D002', baseInfo: {}})
  assert.equal(missing.available, true)
  assert.equal(missing.nameText, '未知')
  assert.equal(missing.serviceTypeText, '未知')
  assert.equal(missing.storeFormatText, '未知')
  assert.equal(missing.stateText, '未知')
  assert.equal(missing.enableText, '未知')
  assert.equal(missing.addressText, '—')
  assert.equal(missing.businessHoursText, '—')
  assert.ok(!('rowValid' in missing))

  const unavailable = resolveBaseSummary({ dealershipCode: 'D003', baseUnavailable: true, baseInfo: { name: '不应采用' }})
  assert.equal(unavailable.available, false)
  assert.equal(unavailable.text, '基础资料暂不可用（未知）')
  assert.equal(unavailable.nameText, '未知')
  assert.equal(unavailable.serviceTypeText, '未知')
  assert.equal(unavailable.storeFormatText, '未知')
  assert.equal(unavailable.stateText, '未知')
  assert.equal(unavailable.enableText, '未知')
  assert.equal(unavailable.addressText, '—')
  assert.ok(!('rowValid' in unavailable))

  const nullBase = resolveBaseSummary({ dealershipCode: 'D004', baseInfo: null })
  assert.equal(nullBase.available, false)
  assert.equal(nullBase.nameText, '未知')
  assert.equal(nullBase.storeFormatText, '未知')

  const derived = resolveDerived(normalRow)
  assert.equal(derived.effectiveVisible, true)
  assert.equal(derived.canAcceptOrder, true)
  assert.equal(derived.canInitiateBooking, true)
  assert.equal(derived.displayLabelText, '营业中')
  assert.equal(derived.effectiveVisibleText, '是')

  const strict = resolveDerived({
    effectiveVisible: 'true',
    canAcceptOrder: 1,
    canInitiateBooking: null,
    displayLabel: 'WHATEVER'
  })
  assert.equal(strict.effectiveVisible, false)
  assert.equal(strict.canAcceptOrder, false)
  assert.equal(strict.canInitiateBooking, false)
  assert.equal(strict.displayLabelText, '—')

  const visibleUnknownLabel = resolveDerived({ effectiveVisible: true, displayLabel: 'WHATEVER' })
  assert.equal(visibleUnknownLabel.displayLabelText, '未知/以门店为准')

  const pauseInfo = displayPauseInfo(normalRow)
  assert.equal(pauseInfo.reasonText, '设备维护')
  assert.equal(pauseInfo.startTimeText, '2026-12-29 10:00:00')
  assert.ok(pauseInfo.text.includes('设备维护'))
  const notPaused = displayPauseInfo({ acceptStatus: 'ACCEPTING', pauseReason: '旧原因' })
  assert.equal(notPaused.reasonText, '—')
  assert.equal(notPaused.startTimeText, '—')
  assert.equal(notPaused.text, '—')
})

test('门店候选搜索与选择：参数/过滤/去重/选中保留/选中校验', () => {
  const emptyParams = buildDealershipSearchParams('')
  assert.equal(emptyParams.length, 1)
  assert.deepEqual(emptyParams[0], {
    serviceType: 'A',
    state: '1',
    enable: true,
    pageNum: 1,
    pageSize: 20
  })

  const params = buildDealershipSearchParams(' 上海 ')
  assert.equal(params.length, 2)
  assert.equal(params[0].code, '上海')
  assert.equal(params[0].name, undefined)
  assert.equal(params[1].name, '上海')
  assert.equal(params[1].code, undefined)
  params.forEach(function(item) {
    assert.equal(item.serviceType, 'A')
    assert.equal(item.state, '1')
    assert.equal(item.enable, true)
    assert.equal(item.pageNum, 1)
    assert.equal(item.pageSize, 20)
  })
  assert.equal(buildDealershipSearchParams(null).length, 1)

  const eligible = { code: ' D001 ', name: ' 上海店 ', serviceType: 'S,A', storeFormat: 2, state: '1', enable: true }
  const candidate = normalizeDealershipCandidate(eligible)
  assert.deepEqual(candidate, {
    code: 'D001',
    name: '上海店',
    label: 'D001 - 上海店',
    serviceType: 'S,A',
    storeFormat: 2,
    state: '1',
    enable: true
  })
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { code: 'D002', name: '' })).label, 'D002')
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { serviceType: ['A', 'S'] })).code, 'D001')
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { serviceType: 'S,D' })), null)
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { serviceType: '' })), null)
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { state: 0 })), null)
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { state: '2' })), null)
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { enable: false })), null)
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { enable: 'true' })), null)
  assert.equal(normalizeDealershipCandidate(Object.assign({}, eligible, { code: '' })), null)
  assert.equal(normalizeDealershipCandidate(null), null)
  assert.equal(normalizeDealershipCandidate('bad'), null)

  const merged = mergeDealershipCandidates([
    [
      { code: 'D001', name: '上海店', serviceType: 'A', state: '1', enable: true },
      { code: 'D002', name: '无售后店', serviceType: 'S', state: '1', enable: true }
    ],
    [
      { code: 'D001', name: '上海店', serviceType: 'A', state: '1', enable: true },
      { code: 'D003', name: '苏州店', serviceType: 'A,D', state: 1, enable: true },
      { code: 'D004', name: '停业店', serviceType: 'A', state: '0', enable: true }
    ]
  ])
  assert.deepEqual(merged.map(function(item) { return item.code }), ['D001', 'D003'])
  assert.equal(merged[0].label, 'D001 - 上海店')

  const selectedOnly = mergeDealershipCandidates([[]], { code: 'D009', name: '已选店', label: 'D009 - 已选店' })
  assert.equal(selectedOnly.length, 1)
  assert.equal(selectedOnly[0].code, 'D009')
  assert.equal(selectedOnly[0].label, 'D009 - 已选店')
  const selectedWithoutLabel = mergeDealershipCandidates([], { code: 'D010', name: '仅名称' })
  assert.equal(selectedWithoutLabel[0].label, 'D010 - 仅名称')

  const selectedDup = mergeDealershipCandidates([
    [{ code: 'D001', name: '上海店', serviceType: 'A', state: '1', enable: true }]
  ], { code: 'D001', name: '旧名', label: 'D001 - 旧名' })
  assert.equal(selectedDup.length, 1)
  assert.equal(selectedDup[0].label, 'D001 - 上海店')
  assert.deepEqual(mergeDealershipCandidates(null), [])

  assert.equal(isValidDealershipSelection('D001', { code: 'D001' }), true)
  assert.equal(isValidDealershipSelection(' D001 ', { code: 'D001' }), true)
  assert.equal(isValidDealershipSelection('D002', { code: 'D001' }), false)
  assert.equal(isValidDealershipSelection('', null), false)
  assert.equal(isValidDealershipSelection('D001', null), false)
  assert.equal(isValidDealershipSelection('D001', 'D001'), false)
})

test('时间与日期区间展示', () => {
  assert.equal(formatServiceNetworkTime(''), '—')
  assert.equal(formatServiceNetworkTime(null), '—')
  assert.equal(formatServiceNetworkTime('2026-12-29 10:00:00'), '2026-12-29 10:00:00')
  assert.equal(formatServiceNetworkTime('2026-12-29T00:00:00Z'), '2026-12-29 08:00:00')
  assert.equal(formatDateRange('2026-01-01', '2026-12-31'), '2026-01-01 ~ 2026-12-31')
  assert.equal(formatDateRange('', ''), '—')
  assert.equal(formatDateRange('2026-01-01', ''), '2026-01-01 ~ —')
  assert.equal(formatDateRange(null, '2026-12-31'), '— ~ 2026-12-31')
})

test('页面源码：权限/筛选/列/分页/详情抽屉/表单/能力字典回退/暂停恢复/冲突刷新', () => {
  const page = read('src/views/afs/serviceNetwork/index.vue')

  ;[
    'afs:serviceNetwork:info:list',
    'afs:serviceNetwork:info:query',
    'afs:serviceNetwork:info:add',
    'afs:serviceNetwork:info:edit',
    'afs:serviceNetwork:accept:pause',
    'afs:serviceNetwork:accept:resume'
  ].forEach(function(code) {
    assert.ok(page.includes(code), '页面缺少权限码 ' + code)
  })
  ;['query', 'add', 'edit'].forEach(function(action) {
    assert.ok(page.includes("v-hasPermi=\"['afs:serviceNetwork:info:" + action + "']\""), '缺少按钮权限 info:' + action)
  })
  assert.ok(page.includes("v-hasPermi=\"['afs:serviceNetwork:accept:pause']\""))
  assert.ok(page.includes("v-hasPermi=\"['afs:serviceNetwork:accept:resume']\""))

  ;['dealershipCode', 'authorizationStatus', 'displayStatus', 'acceptStatus'].forEach(function(field) {
    assert.ok(page.includes('queryParams.' + field), '缺少查询绑定 queryParams.' + field)
  })
  assert.match(page, /loadListColumns\('AfsServiceNetwork#columns2', COLUMN_DEFS\)/)
  assert.match(page, /key: 12, label: '展示标签'/)
  ;['门店代码', '门店名称', '服务类型', '经营类型', '授权状态', '授权有效期', '展示状态', '服务能力', '接单状态', '对外可见', '可接单', '可发起预约', '展示标签'].forEach(function(label) {
    assert.ok(page.includes("label: '" + label + "'"), 'COLUMN_DEFS 缺少 ' + label)
  })
  assert.match(page, /v-if="columns\[12\]\.visible"/)
  assert.match(page, /v-if="columns\[3\]\.visible" label="经营类型"/)
  assert.ok(!page.includes("loadListColumns('AfsServiceNetwork', COLUMN_DEFS)"))
  assert.match(page, /fixed="right"/)
  assert.match(page, /<pagination/)
  assert.match(page, /response\.data\.items/)
  assert.match(page, /response\.data\.total/)
  assert.match(page, /this\.list = \[\]/)
  assert.match(page, /this\.total = 0/)
  assert.match(page, /this\.loading = false/)
  assert.ok(!page.includes('v-html'), '页面不得使用 v-html')
  assert.ok(!page.includes('/iov-es'), '不得引用 IOV-ES 区域接口')

  assert.match(page, /<el-drawer/)
  assert.ok(page.includes('openDetail') && page.includes('getServiceNetwork('))
  assert.ok(page.includes('listCapabilities('))
  assert.ok(page.includes('capabilityOptions'))
  assert.ok(page.includes(':allow-create="capabilityAllowCreate"'))
  assert.ok(page.includes('服务能力字典未配置/加载失败') || page.includes('capabilityFallbackHint'))
  assert.ok(page.includes('未在字典'))
  assert.ok(page.includes('基础资料暂不可用'))
  assert.ok(page.includes('未知'))

  assert.match(page, /v-model="form\.dealershipCode"/)
  assert.match(page, /<el-select[\s\S]{0,120}v-if="!isEdit"[\s\S]{0,200}v-model="form\.dealershipCode"/)
  assert.match(page, /<el-input\s+v-else\s+v-model="form\.dealershipCode"\s+disabled\s*\/>/)
  assert.match(page, /v-model="form\.authorizationStatus"/)
  assert.match(page, /v-model="form\.authorizationStartDate"/)
  assert.match(page, /v-model="form\.authorizationEndDate"/)
  assert.match(page, /v-model="form\.displayStatus"/)
  assert.match(page, /v-model="form\.capabilityCodes"/)
  assert.ok(!/v-model="form\.(name|address|serviceType|storeFormat|state|enable|regionCode|areaCode|baseInfo|rowValid)"/.test(page), '表单不得包含门店基础资料字段')
  assert.match(page, /resolveBaseSummary\(scope\.row\)\.storeFormatText/)
  assert.match(page, /detailBaseSummary\.storeFormatText/)
  assert.ok(page.includes('经营类型：'))
  assert.ok(page.includes('来自 EDD-ORG'))
  assert.ok(page.includes('不可在 AFS 页面编辑'))
  assert.ok(page.includes('storeFormatLabel('))
  assert.ok(page.includes('editBaseInfo'))
  assert.ok(page.includes('editBaseSummary'))

  assert.match(page, /v-model="pauseForm\.pauseReason"[\s\S]{0,160}maxlength="255"/)
  assert.ok(page.includes('buildPausePayload('))
  assert.ok(page.includes('pauseAccept('))
  assert.ok(page.includes('buildResumePayload('))
  assert.ok(page.includes('resumeAccept('))
  assert.ok(page.includes('确认恢复接单'))
  assert.ok(page.includes('pauseStartTime'))
  assert.ok(page.includes('rowVersion'))
  assert.ok(page.includes('ROW_VERSION_CONFLICT'))
  assert.ok(page.includes('isRowVersionConflict'))
  assert.ok(page.includes('handleConflict'))
  assert.ok(page.includes('buildServiceNetworkPayload('))
  assert.ok(page.includes('validateServiceNetworkForm('))
  assert.ok(page.includes('resolveBaseSummary('))
  assert.ok(page.includes('resolveDerived('))
  assert.ok(page.includes('StatusBadge'))
})

test('页面源码：门店代码远程搜索选择（EDD-ORG 门店列表、过滤条件、去重保留、无自由文本）', () => {
  const page = read('src/views/afs/serviceNetwork/index.vue')
  assert.ok(page.includes("import { listDealership } from '@/api/org/dealership/info'"))
  assert.ok(page.includes('listDealership('))
  assert.ok(page.includes('buildDealershipSearchParams('))
  assert.ok(page.includes('mergeDealershipCandidates('))
  assert.ok(page.includes('isValidDealershipSelection('))
  assert.ok(page.includes('dealershipSearchSeq'))
  assert.ok(page.includes('dealershipCandidatesLoaded'))
  assert.ok(page.includes(':loading="dealershipLoading"'))
  assert.ok(page.includes('@focus="handleDealershipFocus"'))
  assert.ok(page.includes('@change="handleDealershipChange"'))
  assert.ok(page.includes('门店候选查询失败，请确认具有门店查询权限或稍后重试'))
  assert.ok(page.includes('请从门店候选列表中选择门店代码'))
  assert.ok(page.includes('已选门店：'))
  assert.ok(page.includes('editBaseSummary.storeFormatText'))
  assert.ok(page.includes('dealershipOptions'))
  assert.ok(page.includes('selectedDealershipSummary'))

  const dialogStart = page.indexOf('<!-- 新增/修改弹窗 -->')
  assert.ok(dialogStart > 0)
  const codeFieldStart = page.indexOf('label="门店代码" prop="dealershipCode"', dialogStart)
  const codeFieldEnd = page.indexOf('label="授权状态"', codeFieldStart)
  assert.ok(codeFieldStart > 0 && codeFieldEnd > codeFieldStart)
  const codeFieldBlock = page.slice(codeFieldStart, codeFieldEnd)

  assert.ok(codeFieldBlock.includes('<el-select'))
  assert.ok(codeFieldBlock.includes('filterable'))
  assert.ok(codeFieldBlock.includes('remote'))
  assert.ok(codeFieldBlock.includes('reserve-keyword'))
  assert.ok(codeFieldBlock.includes('default-first-option'))
  assert.ok(codeFieldBlock.includes(':remote-method="searchDealerships"'))
  assert.ok(codeFieldBlock.includes('@focus="handleDealershipFocus"'))
  assert.ok(codeFieldBlock.includes('@change="handleDealershipChange"'))
  assert.ok(codeFieldBlock.includes('v-model="form.dealershipCode"'))
  assert.ok(!codeFieldBlock.includes('allow-create'), '门店代码选择不得允许自由文本输入')
  assert.ok(codeFieldBlock.includes('<el-input v-else v-model="form.dealershipCode" disabled />'), '修改模式门店代码只读')

  const util = read('src/utils/afs/serviceNetwork.js')
  assert.ok(util.includes("serviceType: 'A'"))
  assert.ok(util.includes("state: '1'"))
  assert.ok(util.includes('enable: true'))
  assert.ok(util.includes('Object.assign({ code: kw }, base)'))
  assert.ok(util.includes('Object.assign({ name: kw }, base)'))
})
