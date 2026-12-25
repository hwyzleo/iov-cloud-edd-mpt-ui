const test = require('node:test')
const assert = require('node:assert/strict')

const {
  createPublishForm,
  validatePublishForm,
  buildPublishPayload,
  generateRequestId,
  releaseStatusLabel,
  isCurrentReleaseRow,
  inferCurrentReleaseId
} = require('../src/utils/cms/serviceActions')

test('requestId 幂等键：生成稳定前缀、长度 ≤64 且每次不同', () => {
  const fixedNow = () => 1766650000000
  let seed = 0
  const random = () => {
    seed += 1
    return seed / 10
  }
  const first = generateRequestId('svc_pub', fixedNow, random)
  const second = generateRequestId('svc_pub', fixedNow, random)
  assert.match(first, /^svc_pub_/)
  assert.equal(first.length <= 64, true)
  assert.notEqual(first, second)
})

test('发布表单初始化：expectedReleaseId 字段始终存在（首次为 null）', () => {
  const form = createPublishForm(null, 0, { now: () => 1766650000000, random: () => 0.123 })
  assert.equal(Object.prototype.hasOwnProperty.call(form, 'expectedReleaseId'), true)
  assert.equal(form.expectedReleaseId, null)
  assert.equal(form.lockVersion, 0)
  assert.equal(form.publishType, 'IMMEDIATE')
  assert.equal(form.effectiveAt, null)
  assert.equal(form.expireAt, null)
  const existing = createPublishForm('sr_1', 5)
  assert.equal(existing.expectedReleaseId, 'sr_1')
  assert.equal(existing.lockVersion, 5)
})

test('发布表单校验：定时生效必须晚于当前时间，到期必须晚于生效时间', () => {
  const now = new Date('2026-12-25T10:00:00.000Z')
  const valid = {
    requestId: 'req-1',
    publishType: 'SCHEDULED',
    effectiveAt: '2026-12-25T11:00:00.000Z',
    expireAt: '2026-12-26T11:00:00.000Z'
  }
  assert.deepEqual(validatePublishForm(valid, now), [])
  assert.equal(validatePublishForm({ ...valid, effectiveAt: '2026-12-25T09:00:00.000Z' }, now)
    .some(message => /生效时间/.test(message)), true)
  assert.equal(validatePublishForm({ ...valid, effectiveAt: '' }, now)
    .some(message => /生效时间/.test(message)), true)
  assert.equal(validatePublishForm({ ...valid, expireAt: '2026-12-25T10:30:00.000Z' }, now)
    .some(message => /到期时间/.test(message)), true)
  assert.equal(validatePublishForm({ ...valid, expireAt: '' }, now).length, 0)
  assert.equal(validatePublishForm({ ...valid, requestId: '' }, now)
    .some(message => /requestId/.test(message)), true)
  assert.equal(validatePublishForm({ ...valid, publishType: 'BAD' }, now)
    .some(message => /发布类型/.test(message)), true)
  const immediate = { requestId: 'req-2', publishType: 'IMMEDIATE', effectiveAt: null, expireAt: '' }
  assert.deepEqual(validatePublishForm(immediate, now), [])
  assert.equal(validatePublishForm({ ...immediate, expireAt: '2026-12-25T09:00:00.000Z' }, now)
    .some(message => /到期时间/.test(message)), true)
})

test('发布载荷：requestId/expectedReleaseId/lockVersion/publishType/effectiveAt/expireAt 字段齐全', () => {
  const payload = buildPublishPayload({
    requestId: ' req-1 ',
    expectedReleaseId: 'sr_1',
    lockVersion: 4,
    publishType: 'SCHEDULED',
    effectiveAt: new Date('2026-12-25T11:00:00.000Z'),
    expireAt: '2026-12-26T11:00:00.000Z'
  })
  assert.deepEqual(payload, {
    requestId: 'req-1',
    expectedReleaseId: 'sr_1',
    lockVersion: 4,
    publishType: 'SCHEDULED',
    effectiveAt: '2026-12-25T11:00:00.000Z',
    expireAt: '2026-12-26T11:00:00.000Z'
  })
  assert.deepEqual(Object.keys(payload).sort(), [
    'effectiveAt', 'expectedReleaseId', 'expireAt', 'lockVersion', 'publishType', 'requestId'
  ])
  const immediate = buildPublishPayload({
    requestId: 'req-2',
    expectedReleaseId: null,
    lockVersion: 0,
    publishType: 'IMMEDIATE',
    effectiveAt: null,
    expireAt: null
  })
  assert.equal(immediate.expectedReleaseId, null)
  assert.equal(immediate.effectiveAt, null)
  assert.equal(immediate.expireAt, null)
  assert.equal(Object.prototype.hasOwnProperty.call(immediate, 'expectedReleaseId'), true)
})

test('发布历史状态标签与当前版本推断', () => {
  assert.equal(releaseStatusLabel('PUBLISHED'), '已生效')
  assert.equal(releaseStatusLabel('SCHEDULED'), '待生效')
  assert.equal(releaseStatusLabel('EXPIRED'), '已到期')
  assert.equal(releaseStatusLabel('OFFLINE'), '已下线')
  assert.equal(releaseStatusLabel('CANCELED'), '已取消')
  assert.equal(releaseStatusLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(isCurrentReleaseRow({ current: true }), true)
  assert.equal(isCurrentReleaseRow({ status: 'PUBLISHED' }), false)
  assert.equal(inferCurrentReleaseId([
    { releaseId: 'sr_old', status: 'EXPIRED' },
    { releaseId: 'sr_cur', status: 'PUBLISHED' }
  ]), 'sr_cur')
  assert.equal(inferCurrentReleaseId([
    { releaseId: 'sr_old', status: 'EXPIRED' },
    { releaseId: 'sr_marked', status: 'SCHEDULED', current: true }
  ]), 'sr_marked')
  assert.equal(inferCurrentReleaseId(null), null)
})
