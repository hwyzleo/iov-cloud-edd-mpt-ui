/**
 * 消息管理表单与展示工具单元测试（EDD-UMR-DSN-CR-004）。
 * 执行：npm run test:unit
 */
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  MESSAGE_DETAIL_FIELDS,
  buildMessagePayload,
  buildMessageQuery,
  buildParamModel,
  canEditMessage,
  canPublishMessage,
  canRemoveMessage,
  canRevokeMessage,
  emptyMessageForm,
  extractTemplateParams,
  messageSourceLabel,
  messageStateLabel,
  messageStateTagType,
  messageTargetLabel,
  parseAccountIds,
  toMessageDetail,
  toMessageForm,
  validateMessageForm
} = require('../../src/utils/edd/umr/message.js')

test('状态机展示与操作可用性：仅 DRAFT 可编辑/发布/删除，仅 PUBLISHED 可撤回', () => {
  assert.equal(messageStateLabel('DRAFT'), '草稿')
  assert.equal(messageStateLabel('PUBLISHED'), '已发布')
  assert.equal(messageStateLabel('REVOKED'), '已撤回')
  assert.equal(messageStateLabel('UNKNOWN'), '-')
  assert.equal(messageStateTagType('DRAFT'), 'info')
  assert.equal(messageStateTagType('PUBLISHED'), 'success')
  assert.equal(messageStateTagType('REVOKED'), 'warning')
  assert.equal(canEditMessage('DRAFT'), true)
  assert.equal(canEditMessage('PUBLISHED'), false)
  assert.equal(canPublishMessage('DRAFT'), true)
  assert.equal(canPublishMessage('REVOKED'), false)
  assert.equal(canRevokeMessage('PUBLISHED'), true)
  assert.equal(canRevokeMessage('DRAFT'), false)
  assert.equal(canRemoveMessage('DRAFT'), true)
  assert.equal(canRemoveMessage('PUBLISHED'), false)
  assert.equal(messageSourceLabel('API'), '业务接口')
  assert.equal(messageSourceLabel('MPT'), '后台发布')
  assert.equal(messageTargetLabel('ALL'), '全员公告')
  assert.equal(messageTargetLabel('LIST'), '指定账号')
})

test('账号解析：多分隔符、去重保序、空值', () => {
  assert.deepEqual(parseAccountIds('1001\n1002, 1001;1003 ，1004'), ['1001', '1002', '1003', '1004'])
  assert.deepEqual(parseAccountIds(''), [])
  assert.deepEqual(parseAccountIds(null), [])
})

test('模板变量提取：对象/JSON 字符串/非法值', () => {
  assert.deepEqual(extractTemplateParams({ params: ['operationName', 'state'] }), ['operationName', 'state'])
  assert.deepEqual(extractTemplateParams('{"params":["a","b"]}'), ['a', 'b'])
  assert.deepEqual(extractTemplateParams('not-json'), [])
  assert.deepEqual(extractTemplateParams(''), [])
  assert.deepEqual(extractTemplateParams(null), [])
  assert.deepEqual(extractTemplateParams({ params: [1, 'a'] }), ['a'])
})

test('参数模型仅保留声明键', () => {
  assert.deepEqual(buildParamModel(['a', 'b'], { a: '1', c: '3' }), { a: '1' })
  assert.deepEqual(buildParamModel([], { a: '1' }), {})
})

test('分页参数：空白条件不传，时间范围映射 beginTime/endTime', () => {
  const query = buildMessageQuery({
    categoryCode: ' VEHICLE ',
    state: '',
    title: '  ',
    dateRange: ['2026-12-01 00:00:00', '2026-12-02 00:00:00']
  })
  assert.equal(query.categoryCode, 'VEHICLE')
  assert.equal(query.state, undefined)
  assert.equal(query.title, undefined)
  assert.equal(query.beginTime, '2026-12-01 00:00:00')
  assert.equal(query.endTime, '2026-12-02 00:00:00')
  assert.equal(query.rowValid, 1)
})

test('载荷：参数字典仅保留声明键；LIST 转账号数组，ALL 传 null', () => {
  const form = emptyMessageForm()
  form.categoryCode = 'VEHICLE'
  form.templateCode = 'MC_REMOTE_OPERATION_RESULT'
  form.declaredParams = ['operationName', 'state']
  form.params = { operationName: ' 远程锁车 ', state: 'SUCCEEDED', unknown: 'x' }
  form.bizParams = { operationName: '远程锁车' }
  form.deepLink = 'iovapp://message/detail'
  form.targetType = 'LIST'
  form.accountIdsText = '1001\n1001,1002'
  form.ttlDays = '30'
  form.pushEnabled = true
  form.pushTemplateCode = 'MESSAGE_CENTER_NOTIFY'
  form.bizKey = ' BIZ-1 '

  const payload = buildMessagePayload(form)
  assert.deepEqual(payload.params, { operationName: '远程锁车', state: 'SUCCEEDED' })
  assert.deepEqual(payload.bizParams, { operationName: '远程锁车' })
  assert.deepEqual(payload.targetAccountIds, ['1001', '1002'])
  assert.equal(payload.ttlDays, 30)
  assert.equal(payload.pushEnabled, true)
  assert.equal(payload.pushTemplateCode, 'MESSAGE_CENTER_NOTIFY')
  assert.equal(payload.bizKey, 'BIZ-1')
  assert.equal(payload.id, undefined)

  const allPayload = buildMessagePayload({ ...form, targetType: 'ALL', pushEnabled: false })
  assert.equal(allPayload.targetAccountIds, null)
  assert.equal(allPayload.pushTemplateCode, undefined)
})

test('表单校验：必填、变量、deepLink、目标账号、有效期与推送模板', () => {
  const form = emptyMessageForm()
  form.categoryCode = 'VEHICLE'
  form.templateCode = 'MC_REMOTE_OPERATION_RESULT'
  form.declaredParams = ['operationName']
  form.params = { operationName: '远程锁车' }
  assert.equal(validateMessageForm(form), '')

  assert.equal(validateMessageForm({ ...form, categoryCode: '' }), '请选择消息分类')
  assert.equal(validateMessageForm({ ...form, templateCode: '' }), '请选择消息模板（type=MC）')
  assert.equal(validateMessageForm({ ...form, params: {} }), '模板变量不能为空：operationName')
  assert.equal(validateMessageForm({ ...form, deepLink: 'http://a.com' }), 'deepLink 仅允许 https:// 或 iovapp:// 前缀')
  assert.equal(validateMessageForm({ ...form, targetType: 'LIST', accountIdsText: '  ' }), 'targetType=LIST 时必须填写至少一个账号')
  assert.equal(validateMessageForm({ ...form, ttlDays: 0 }), '有效期天数必须为 1～365 的整数')
  assert.equal(validateMessageForm({ ...form, ttlDays: 400 }), '有效期天数必须为 1～365 的整数')
  assert.equal(validateMessageForm({ ...form, pushEnabled: true }), '开启推送时必须选择推送模板（type=MP）')
  assert.equal(validateMessageForm({ ...form, bizKey: 'B'.repeat(65) }), 'bizKey 长度不能超过 64')
  assert.equal(validateMessageForm({ ...form, deepLink: 'https://app.example.com/m' }), '')
})

test('详情白名单投影：丢弃未约定字段', () => {
  const detail = toMessageDetail({ id: 1, title: 'T', content: 'C', pushToken: 'secret', vin: 'LSV0000' })
  assert.equal(detail.id, 1)
  assert.equal(detail.title, 'T')
  assert.equal(Object.prototype.hasOwnProperty.call(detail, 'pushToken'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(detail, 'vin'), false)
  assert.equal(MESSAGE_DETAIL_FIELDS.includes('content'), true)
})

test('编辑回填：账号数组转多行文本，变量需重新填写', () => {
  const form = toMessageForm({
    id: 7,
    rowVersion: 2,
    categoryCode: 'VEHICLE',
    templateCode: 'MC_REMOTE_OPERATION_RESULT',
    targetType: 'LIST',
    targetAccountIds: ['1001', '1002'],
    bizParams: { operationName: '远程锁车' }
  }, ['operationName'])
  assert.equal(form.accountIdsText, '1001\n1002')
  assert.deepEqual(form.params, {})
  assert.deepEqual(form.bizParams, { operationName: '远程锁车' })
  assert.equal(form.rowVersion, 2)
})
