/**
 * 消息发送记录展示工具单元测试（EDD-UMR-DSN-CR-004）。
 * 执行：npm run test:unit
 */
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  MESSAGE_RECORD_FIELDS,
  buildMessageRecordQuery,
  readStateLabel,
  readStateTagType,
  toMessageRecordRow
} = require('../../src/utils/edd/umr/messageRecord.js')

test('分页参数：条件下沉后端，空白条件不传', () => {
  const query = buildMessageRecordQuery({
    messageId: '12',
    accountId: ' 1001 ',
    categoryCode: '',
    readState: 'UNREAD',
    dateRange: ['2026-12-01 00:00:00', '2026-12-02 00:00:00']
  })
  assert.equal(query.messageId, 12)
  assert.equal(query.accountId, '1001')
  assert.equal(query.categoryCode, undefined)
  assert.equal(query.readState, 'UNREAD')
  assert.equal(query.beginTime, '2026-12-01 00:00:00')
  assert.equal(query.endTime, '2026-12-02 00:00:00')
  assert.equal(query.rowValid, 1)
})

test('非法消息ID不下传', () => {
  assert.equal(buildMessageRecordQuery({ messageId: 'abc' }).messageId, undefined)
  assert.equal(buildMessageRecordQuery({ messageId: 0 }).messageId, undefined)
  assert.equal(buildMessageRecordQuery({ messageId: '' }).messageId, undefined)
})

test('已读状态展示', () => {
  assert.equal(readStateLabel(null), '未读')
  assert.equal(readStateLabel('2026-12-02T08:00:00Z'), '已读')
  assert.equal(readStateTagType(null), 'warning')
  assert.equal(readStateTagType('2026-12-02T08:00:00Z'), 'success')
})

test('白名单投影：丢弃 pushToken/VIN 等敏感字段', () => {
  const row = toMessageRecordRow({
    id: 1,
    messageId: 2,
    accountId: '1001',
    title: '标题',
    pushToken: 'secret',
    vin: 'LSV0000',
    params: { a: 1 }
  })
  assert.equal(row.id, 1)
  assert.equal(row.messageId, 2)
  assert.equal(Object.prototype.hasOwnProperty.call(row, 'pushToken'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(row, 'vin'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(row, 'params'), false)
  assert.equal(MESSAGE_RECORD_FIELDS.includes('pushRecordId'), true)
})
