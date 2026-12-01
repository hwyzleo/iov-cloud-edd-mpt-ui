const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  PUSH_PERMISSION,
  PUSH_CHANNELS,
  FULL_MASK,
  deviceStatusLabel,
  pushConfiguredLabel,
  pushConfiguredTagType,
  pushTokenSuffixText,
  pushChannelText,
  pushAppIdText,
  normalizePushStatusRows,
  pushStatusPlaceholder,
  configuredCount
} = require('../src/utils/customer/pushStatus')

const DEVICE_PAGE = path.join(__dirname, '../src/views/customer/account/device/index.vue')
const DEVICE_API = path.join(__dirname, '../src/api/customer/account/device.js')

test('权限点与通道枚举固定', () => {
  assert.equal(PUSH_PERMISSION, 'user:account:device:push:view')
  assert.equal(PUSH_CHANNELS.length, 8)
  assert.deepEqual(PUSH_CHANNELS, ['JPUSH', 'APNS', 'FCM', 'HMS', 'XIAOMI', 'OPPO', 'VIVO', 'HONOR'])
})

test('设备状态与配置状态文案', () => {
  assert.equal(deviceStatusLabel(1), '正常')
  assert.equal(deviceStatusLabel('1'), '正常')
  assert.equal(deviceStatusLabel(0), '失效')
  assert.equal(deviceStatusLabel(null), '未知')
  assert.equal(pushConfiguredLabel(true), '已配置')
  assert.equal(pushConfiguredLabel(false), '未配置')
  assert.equal(pushConfiguredTagType(true), 'success')
  assert.equal(pushConfiguredTagType(false), 'info')
})

test('脱敏后缀：未配置为占位符，短 token 保持全掩码，绝不还原完整 token', () => {
  assert.equal(pushTokenSuffixText(false, null), '-')
  assert.equal(pushTokenSuffixText(true, null), FULL_MASK)
  assert.equal(pushTokenSuffixText(true, FULL_MASK), FULL_MASK)
  assert.equal(pushTokenSuffixText(true, '1234'), '****1234')
  assert.ok(!pushTokenSuffixText(true, '1234').includes('full-token'))
})

test('通道与 appId：未配置为占位符，未知通道显式标注', () => {
  assert.equal(pushChannelText(false, 'JPUSH'), '-')
  assert.equal(pushChannelText(true, 'JPUSH'), 'JPUSH')
  assert.equal(pushChannelText(true, 'BAIDU'), 'BAIDU（未知）')
  assert.equal(pushChannelText(true, null), '未知通道')
  assert.equal(pushAppIdText(false, 'android-capp'), '-')
  assert.equal(pushAppIdText(true, 'android-capp'), 'android-capp')
  assert.equal(pushAppIdText(true, null), '-')
})

test('列表归一化：空值/异常结构不导致页面报错', () => {
  assert.deepEqual(normalizePushStatusRows(null), [])
  assert.deepEqual(normalizePushStatusRows(undefined), [])
  assert.deepEqual(normalizePushStatusRows({}), [])
  assert.deepEqual(normalizePushStatusRows({ items: [] }), [])

  const rows = normalizePushStatusRows([
    {
      deviceId: 'DEV-1',
      clientId: 'android-capp',
      clientType: 'MOBILE',
      deviceOs: 'Android 15',
      deviceStatus: 1,
      pushConfigured: true,
      pushTokenSuffix: '1234',
      channel: 'JPUSH',
      appId: 'android-capp',
      pushUpdatedTime: 1764547200000,
      lastLoginTime: 1764460800000
    },
    { deviceId: 'DEV-2', deviceStatus: 0, pushConfigured: false, pushTokenSuffix: null }
  ])

  assert.equal(rows.length, 2)
  assert.equal(rows[0].pushConfiguredText, '已配置')
  assert.equal(rows[0].pushTokenSuffixText, '****1234')
  assert.equal(rows[0].channelText, 'JPUSH')
  assert.equal(rows[0].appIdText, 'android-capp')
  assert.equal(rows[0].deviceStatusText, '正常')
  assert.equal(rows[1].pushConfiguredText, '未配置')
  assert.equal(rows[1].pushTokenSuffixText, '-')
  assert.equal(rows[1].channelText, '-')
  assert.equal(rows[1].deviceStatusText, '失效')
  assert.equal(configuredCount(rows), 1)
  assert.equal(configuredCount(null), 0)
})

test('空态/失败态/加载态文案', () => {
  assert.equal(pushStatusPlaceholder(true, null, 0), '加载中…')
  assert.ok(pushStatusPlaceholder(false, '网络异常', 0).includes('加载失败'))
  assert.ok(pushStatusPlaceholder(false, '网络异常', 0).includes('网络异常'))
  assert.equal(pushStatusPlaceholder(false, null, 0), '该账号暂无设备推送记录')
  assert.equal(pushStatusPlaceholder(false, null, 2), null)
})

test('前端入口受权限控制且不提供完整 token 复制/编辑/清除能力', () => {
  const page = fs.readFileSync(DEVICE_PAGE, 'utf8')
  assert.ok(page.includes(`v-hasPermi="['${PUSH_PERMISSION}']"`), '推送状态入口必须受权限指令控制')
  assert.ok(page.includes('推送状态'))
  assert.ok(page.includes('getDevicePushTargets('), '入口应调用推送状态接口')
  assert.ok(page.includes('pushConfiguredText'))
  assert.ok(page.includes('pushTokenSuffixText'))
  assert.ok(page.includes('channelText'))
  assert.ok(page.includes('appIdText'))
  assert.ok(page.includes('pushUpdatedTime'))
  assert.ok(page.includes('lastLoginTime'))
  assert.ok(page.includes('pushPlaceholder'), '需覆盖加载/空/失败态')

  // 不得出现完整 token 复制、编辑、清除或测试推送的操作入口（按钮级断言，说明性文案不算）
  assert.ok(!/copyText\(\s*scope\.row\.pushToken/.test(page), '不得提供完整 token 复制')
  const buttonBlocks = page.split('<el-button').slice(1).map(block => block.split('</el-button>')[0])
  for (const forbidden of ['测试推送', '清除推送', '编辑推送', 'pushToken']) {
    assert.ok(!buttonBlocks.some(block => block.includes(forbidden)),
      `不得提供 ${forbidden} 操作按钮`)
  }
})

test('设备 API 新增只读推送状态查询，不修改既有列表接口', () => {
  const api = fs.readFileSync(DEVICE_API, 'utf8')
  assert.ok(api.includes("'/sec-ciam/api/mpt/device/v1/devices/push-targets'"))
  assert.ok(api.includes('export function getDevicePushTargets(userId)'))
  assert.ok(api.includes("'/sec-ciam/api/mpt/device/v1/devices'"), '既有列表接口必须保留')
  assert.ok(api.includes("'/sec-ciam/api/mpt/device/v1/devices/user'"), '既有用户设备接口必须保留')
  assert.ok(!/method:\s*'post'/.test(api), '推送状态接口必须只读（GET）')
})
