const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const API = path.join(__dirname, '../src/api/customer/account/appkey.js')
const PAGE = path.join(__dirname, '../src/views/customer/account/appkey/index.vue')

const api = () => fs.readFileSync(API, 'utf8')
const page = () => fs.readFileSync(PAGE, 'utf8')

test('API 契约：查询/吊销走 CIAM MPT 端点，权限点注释与后端一致', () => {
  const source = api()
  assert.ok(source.includes("url: '/sec-ciam/api/mpt/app-key/v1/app-keys'"), '查询端点必须直连 CIAM MPT')
  assert.ok(source.includes('/sec-ciam/api/mpt/app-key/v1/app-keys/${appId}/revoke'), '吊销端点必须带 appId')
  assert.ok(source.includes('user:account:app-key:view'), '查询权限点需与后端一致')
  assert.ok(source.includes('user:account:app-key:revoke'), '吊销权限点需与后端一致')
  assert.ok(!/appSecret|ciphertext/i.test(source), 'API 层不得出现 Secret 字段')
})

test('页面接线：吊销按钮受权限点控制且已吊销行禁用', () => {
  const source = page()
  assert.ok(source.includes("v-hasPermi=\"['user:account:app-key:revoke']\""),
    '吊销入口必须使用后端同名权限点控制可见性')
  assert.ok(source.includes(":disabled=\"scope.row.status === 'REVOKED'\""),
    '已吊销行不得再次发起吊销操作')
  assert.ok(source.includes('confirm('), '吊销必须二次确认')
})

test('状态展示覆盖四种生命周期状态，未知值有兜底', () => {
  const source = page()
  for (const status of ['ACTIVE', 'ROTATED', 'REVOKED', 'EXPIRED']) {
    assert.ok(source.includes(status), `状态映射缺少 ${status}`)
  }
  assert.ok(source.includes("return STATUS_LABELS[status] || status || '-'"), '未知/空状态必须有兜底展示')
  assert.ok(source.includes("return STATUS_TAGS[status] || 'info'"), '未知状态 tag 类型需兜底')
})

test('空态/失败态/无权限态：失败显式提示，不静默为空数据', () => {
  const source = page()
  assert.ok(source.includes('loadError'), '失败态必须有显式标记')
  assert.ok(source.includes('AppKey 加载失败'), '失败态必须有可读提示')
  assert.ok(source.includes('this.loadError = true'), '请求失败必须置失败态')
  assert.ok(source.includes('<el-table'), '必须有列表与空态容器')
  assert.ok(!/appSecret|ciphertext|vault:v1/i.test(source), '页面不得引用任何 Secret 材料')
})

test('查询条件仅按 userId/appId，分页沿用 MPT 约定', () => {
  const source = page()
  assert.ok(source.includes('userId: undefined'))
  assert.ok(source.includes('appId: undefined'))
  assert.ok(source.includes('pageNum: 1'))
  assert.ok(source.includes('pageSize: 20'))
  assert.ok(!/deviceId: undefined/.test(source), '设备 ID 不作为检索条件（后端仅支持 userId/appId）')
})
