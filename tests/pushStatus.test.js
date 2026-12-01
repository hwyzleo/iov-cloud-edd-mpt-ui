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
  configuredCount,
  EMPTY_TEXT_ACCOUNT,
  EMPTY_TEXT_DEVICE
} = require('../src/utils/customer/pushStatus')

const DEVICE_PAGE = path.join(__dirname, '../src/views/customer/account/device/index.vue')
const ACCOUNT_PAGE = path.join(__dirname, '../src/views/customer/account/info/index.vue')
const DRAWER_COMPONENT = path.join(__dirname, '../src/views/customer/account/components/PushStatusDrawer.vue')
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
      userId: 'U-1',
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
  assert.equal(rows[0].userId, 'U-1')
  assert.equal(rows[0].pushConfiguredText, '已配置')
  assert.equal(rows[0].pushTokenSuffixText, '****1234')
  assert.equal(rows[0].channelText, 'JPUSH')
  assert.equal(rows[0].appIdText, 'android-capp')
  assert.equal(rows[0].deviceStatusText, '正常')
  assert.equal(rows[1].pushConfiguredText, '未配置')
  assert.equal(rows[1].pushTokenSuffixText, '-')
  assert.equal(rows[1].channelText, '-')
  assert.equal(rows[1].deviceStatusText, '失效')
  assert.equal(rows[1].userId, '-', '设备维度缺账号时不得伪造')
  assert.equal(configuredCount(rows), 1)
  assert.equal(configuredCount(null), 0)
})

test('空态/失败态/加载态文案', () => {
  assert.equal(pushStatusPlaceholder(true, null, 0), '加载中…')
  assert.ok(pushStatusPlaceholder(false, '网络异常', 0).includes('加载失败'))
  assert.ok(pushStatusPlaceholder(false, '网络异常', 0).includes('网络异常'))
  assert.equal(EMPTY_TEXT_ACCOUNT, '该账号暂无设备推送记录')
  assert.equal(EMPTY_TEXT_DEVICE, '该设备暂无账号或推送记录')
  assert.equal(pushStatusPlaceholder(false, null, 0), EMPTY_TEXT_ACCOUNT)
  assert.equal(pushStatusPlaceholder(false, null, 0, EMPTY_TEXT_DEVICE), EMPTY_TEXT_DEVICE)
  assert.equal(pushStatusPlaceholder(false, null, 2, EMPTY_TEXT_DEVICE), null)
  assert.equal(pushStatusPlaceholder(false, null, 2), null)
})

test('设备页：推送状态随设备列表内联展示（设备维度唯一），不再打开抽屉', () => {
  const page = fs.readFileSync(DEVICE_PAGE, 'utf8')
  assert.ok(page.includes('label="推送状态"'), '设备列表需内联展示推送状态列')
  assert.ok(page.includes('pushConfiguredTagType(scope.row.pushConfigured)'), '推送状态列使用统一标签口径')
  assert.ok(page.includes('pushTokenSuffixText(scope.row.pushConfigured'), 'Token 后缀必须脱敏展示')
  assert.ok(page.includes('pushChannelText(scope.row.pushConfigured'), '通道按配置状态展示')
  assert.ok(page.includes('pushAppIdText(scope.row.pushConfigured'), 'appId 按配置状态展示')
  assert.ok(page.includes('pushUpdatedTime'), '展示最后上报时间')
  assert.ok(page.includes('loadPushStatus('), '列表加载后按当前页批量补齐推送状态')
  assert.ok(page.includes('getDevicePushStatuses('), '必须使用批量只读接口，避免逐行请求')
  assert.ok(page.includes('hasPushPermission'), '推送列与批量请求必须受权限点控制')
  assert.ok(page.includes("hasPermi('user:account:device:push:view')")
    || page.includes('hasPermi("user:account:device:push:view")'), '权限点必须为 MPT 推送状态权限')
  assert.ok(page.includes('pushStatusError'), '加载失败需显式提示，不伪装为未配置')
  assert.ok(!page.includes('<push-status-drawer'), '设备维度唯一，不再需要单独抽屉')
  assert.ok(!page.includes('openPushStatus'), '不再提供推送状态入口按钮')

  // 设备页不得出现完整 token 复制、编辑、清除或测试推送（按钮级断言）
  const buttonBlocks = page.split('<el-button').slice(1).map(block => block.split('</el-button>')[0])
  for (const forbidden of ['测试推送', '清除推送', '编辑推送', 'pushToken', 'copyText(scope.row.pushToken']) {
    assert.ok(!buttonBlocks.some(block => block.includes(forbidden)), `不得提供 ${forbidden} 操作按钮`)
  }
})

test('账号页入口：受同一权限控制，按账号维度打开抽屉组件', () => {
  const page = fs.readFileSync(ACCOUNT_PAGE, 'utf8')
  assert.ok(page.includes(`v-hasPermi="['${PUSH_PERMISSION}']"`), '账号页推送状态入口必须受权限控制')
  assert.ok(page.includes('推送状态'))
  assert.ok(page.includes('<push-status-drawer'), '抽屉必须复用公共组件')
  assert.ok(page.includes('mode="account"'), '账号页必须使用账号维度')
  assert.ok(page.includes(':target-id="pushDrawer.userId"'), '账号维度以 userId 查询该账号全部设备')
  assert.ok(page.includes('openPushStatus'))
})

test('抽屉组件：账号维度查询、脱敏展示且不提供完整 token 复制/编辑/清除能力', () => {
  const component = fs.readFileSync(DRAWER_COMPONENT, 'utf8')
  assert.ok(component.includes('getDevicePushTargets('), '账号维度调用按 userId 的只读接口')
  assert.ok(!component.includes('getDevicePushStatus('), '设备维度已内联到列表，抽屉不再按设备查询')
  assert.ok(component.includes('pushConfiguredText'))
  assert.ok(component.includes('pushTokenSuffixText'))
  assert.ok(component.includes('channelText'))
  assert.ok(component.includes('appIdText'))
  assert.ok(component.includes('pushUpdatedTime'))
  assert.ok(component.includes('lastLoginTime'))
  assert.ok(component.includes('placeholder'), '需覆盖加载/空/失败态')

  // 不得出现完整 token 复制、编辑、清除或测试推送的操作入口（按钮级断言，说明性文案不算）
  assert.ok(!/copyText\(\s*scope\.row\.pushToken/.test(component), '不得提供完整 token 复制')
  const buttonBlocks = component.split('<el-button').slice(1).map(block => block.split('</el-button>')[0])
  for (const forbidden of ['测试推送', '清除推送', '编辑推送', 'pushToken']) {
    assert.ok(!buttonBlocks.some(block => block.includes(forbidden)),
      `不得提供 ${forbidden} 操作按钮`)
  }
})

test('设备 API 新增只读推送状态查询，不修改既有列表接口', () => {
  const api = fs.readFileSync(DEVICE_API, 'utf8')
  assert.ok(api.includes("'/sec-ciam/api/mpt/device/v1/devices/push-targets'"))
  assert.ok(api.includes('export function getDevicePushTargets(userId)'))
  assert.ok(api.includes("'/sec-ciam/api/mpt/device/v1/devices/push-status'"), '新增设备维度只读查询')
  assert.ok(api.includes('export function getDevicePushStatuses(deviceIds)'), '设备维度批量只读查询')
  assert.ok(api.includes("'/sec-ciam/api/mpt/device/v1/devices'"), '既有列表接口必须保留')
  assert.ok(api.includes("'/sec-ciam/api/mpt/device/v1/devices/user'"), '既有用户设备接口必须保留')
  assert.ok(!/method:\s*'post'/.test(api), '推送状态接口必须只读（GET）')
})
