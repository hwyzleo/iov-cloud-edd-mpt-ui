const test = require('node:test')
const assert = require('node:assert/strict')

const {
  PUSH_RECORD_STATE_OPTIONS,
  PUSH_RECORD_DETAIL_FIELDS,
  EMPTY_TEXT,
  pushRecordStateLabel,
  pushRecordStateTagType,
  toPushRecordDetail,
  buildPushRecordTimeline,
  buildPushRecordQuery,
  buildTemplateQuery
} = require('../../../src/utils/edd/umr/pushRecord')

test('状态枚举：PENDING/处理中、SENT/至少一台通道受理、FAILED/失败', () => {
  assert.deepEqual(PUSH_RECORD_STATE_OPTIONS.map(item => item.value), ['PENDING', 'SENT', 'FAILED'])
  assert.equal(pushRecordStateLabel('PENDING'), '处理中')
  assert.equal(pushRecordStateLabel('SENT'), '至少一台通道受理')
  assert.equal(pushRecordStateLabel('FAILED'), '失败')
  assert.equal(pushRecordStateLabel('UNKNOWN'), EMPTY_TEXT)
  assert.equal(pushRecordStateTagType('PENDING'), 'warning')
  assert.equal(pushRecordStateTagType('SENT'), 'success')
  assert.equal(pushRecordStateTagType('FAILED'), 'danger')
  assert.equal(pushRecordStateTagType('UNKNOWN'), 'info')
})

test('白名单投影：丢弃 vin_hash、pushToken、extras 原文与内部字段', () => {
  const detail = toPushRecordDetail({
    id: 12,
    operationId: 'OP-1',
    eventType: 'REMOTE_OPERATION_SUCCEEDED',
    accountId: '1000001',
    bizKey: '',
    templateCode: 'REMOTE_OPERATION_SUCCEEDED',
    state: 'SENT',
    retryCount: 1,
    nextRetryTime: null,
    externalCode: '200',
    externalMsgId: 'msg-1',
    failReason: null,
    occurredAt: '2026-12-01T08:00:00Z',
    createTime: '2026-12-01T08:00:01Z',
    sentTime: '2026-12-01T08:00:02Z',
    finishTime: '2026-12-01T08:00:02Z',
    expireTime: '2027-03-01T08:00:00Z',
    vinMasked: 'LSV*********0001',
    vinHash: 'hash-must-not-be-rendered',
    pushToken: 'token-must-not-be-rendered',
    extrasDigest: 'digest',
    extrasKeys: 'operationId,state',
    description: 'internal',
    rowValid: true
  })

  assert.equal(detail.id, 12)
  assert.equal(detail.vinMasked, 'LSV*********0001')
  assert.deepEqual(Object.keys(detail).sort(), [...PUSH_RECORD_DETAIL_FIELDS].sort())
  assert.equal(Object.prototype.hasOwnProperty.call(detail, 'vinHash'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(detail, 'pushToken'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(detail, 'extrasDigest'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(detail, 'extrasKeys'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(detail, 'description'), false)
})

test('详情时间线：按设计顺序返回六个时间点', () => {
  const timeline = buildPushRecordTimeline({
    occurredAt: 'a',
    createTime: 'b',
    nextRetryTime: 'c',
    sentTime: 'd',
    finishTime: 'e',
    expireTime: 'f'
  })
  assert.deepEqual(timeline.map(item => item.key), [
    'occurredAt', 'createTime', 'nextRetryTime', 'sentTime', 'finishTime', 'expireTime'
  ])
  assert.deepEqual(timeline.map(item => item.value), ['a', 'b', 'c', 'd', 'e', 'f'])
})

test('记录分页参数：默认分页、空白条件不传、时间范围透传', () => {
  const query = buildPushRecordQuery({
    operationId: ' OP-1 ',
    accountId: '   ',
    state: 'SENT',
    eventType: '',
    bizKey: null,
    dateRange: ['2026-12-01 00:00:00', '2026-12-02 00:00:00']
  })
  assert.deepEqual(query, {
    pageNum: 1,
    pageSize: 10,
    operationId: 'OP-1',
    state: 'SENT',
    beginTime: '2026-12-01 00:00:00',
    endTime: '2026-12-02 00:00:00'
  })

  assert.deepEqual(buildPushRecordQuery({ pageNum: 3, pageSize: 50 }), {
    pageNum: 3,
    pageSize: 50
  })
})

test('模板分页参数：rowValid 默认为 1，空串回退有效', () => {
  assert.deepEqual(buildTemplateQuery({}), { pageNum: 1, pageSize: 10, rowValid: 1 })
  assert.deepEqual(buildTemplateQuery({ code: ' TPL ', rowValid: '' }), {
    pageNum: 1,
    pageSize: 10,
    rowValid: 1,
    code: 'TPL'
  })
  assert.deepEqual(buildTemplateQuery({ rowValid: 0, type: 'MP' }), {
    pageNum: 1,
    pageSize: 10,
    rowValid: 0,
    type: 'MP'
  })
})
