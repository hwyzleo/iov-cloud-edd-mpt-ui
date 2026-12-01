const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const { lastSeenText, EMPTY_PLACEHOLDER } = require('../src/utils/customer/deviceActivity')

const DEVICE_PAGE = path.join(__dirname, '../src/views/customer/account/device/index.vue')

const format = value => `T(${value})`

test('历史 NULL/空值显示占位符，不用登录时间或当前时间伪造', () => {
  assert.equal(EMPTY_PLACEHOLDER, '-')
  assert.equal(lastSeenText(null, format), '-')
  assert.equal(lastSeenText(undefined, format), '-')
  assert.equal(lastSeenText('', format), '-')
  assert.equal(lastSeenText(null), '-')
})

test('有值时沿用页面既有的时间格式化函数', () => {
  assert.equal(lastSeenText(1764572130123, format), 'T(1764572130123)')
  assert.equal(lastSeenText('2026-12-01T10:15:30.123Z', format), 'T(2026-12-01T10:15:30.123Z)')
  // 未注入格式化函数时按原值展示，不静默丢弃
  assert.equal(lastSeenText(1764572130123), '1764572130123')
  // 格式化失败（非法时间被格式化为空/null）时回落占位符
  assert.equal(lastSeenText(1764572130123, () => null), '-')
  assert.equal(lastSeenText(1764572130123, () => ''), '-')
})

test('最近活跃与最后登录是两个独立事实：函数不接受也不回退登录时间', () => {
  // 仅凭 null 的最近活跃时间无法得到任何时间值（没有 Date.now 或 lastLoginTime 兜底）
  assert.equal(lastSeenText(null, format), '-')
  assert.equal(lastSeenText.length, 2, '签名只包含 lastSeenTime 与可选格式化函数')
})

test('页面接线：保留最后登录列并新增最近活跃列，字段来自同一设备查询接口', () => {
  const page = fs.readFileSync(DEVICE_PAGE, 'utf8')
  assert.ok(page.includes('prop="lastLoginTime"'), '必须保留最后登录列')
  assert.ok(page.includes('label="最近活跃时间"'), '必须新增最近活跃列')
  assert.ok(page.includes('prop="lastSeenTime"'), '最近活跃列绑定 lastSeenTime')
  assert.ok(page.includes('lastSeenText(scope.row.lastSeenTime, parseTime)'), '无值显示占位符且沿用既有时间格式')
  assert.ok(page.includes('listDevice('), '仍复用既有 MPT 设备查询接口，不新增端点')
  assert.ok(!page.includes('/devices/activity'), '不得为展示新增 CIAM 端点')
})
