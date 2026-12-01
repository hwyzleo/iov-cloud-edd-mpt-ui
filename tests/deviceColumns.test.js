const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const DEVICE_PAGE = path.join(__dirname, '../src/views/customer/account/device/index.vue')

const page = () => fs.readFileSync(DEVICE_PAGE, 'utf8')

test('设备管理复用 RightToolbar 显隐列：columns 传入且每列按索引受控', () => {
  const source = page()
  assert.ok(source.includes(':columns="columns"'), 'RightToolbar 必须接收列定义用于显隐列')

  const tableColumns = source.split('<el-table-column').slice(1)
  const gated = tableColumns.filter(block => /columns\[\d+\]\.visible/.test(block))
  assert.equal(gated.length, 16, '16 个数据列均需按 columns[N].visible 控制显隐')

  const indexes = gated
    .map(block => (block.match(/columns\[(\d+)\]\.visible/) || [])[1])
    .filter(Boolean)
  assert.deepEqual(indexes, Array.from({ length: 16 }, (_, i) => String(i)), '列索引必须从 0 连续递增')
})

test('推送相关列同时要求权限点与显隐开关，避免越权/隐藏失效', () => {
  const source = page()
  const pushGated = source.match(/v-if="hasPushPermission && columns\[\d+\]\.visible"/g) || []
  assert.equal(pushGated.length, 5, '推送状态/后缀/通道/appId/最后上报五列需双重门控')
  assert.ok(source.includes("hasPermi('user:account:device:push:view')")
    || source.includes('hasPermi("user:account:device:push:view")'), '仍使用 MPT 推送状态权限点')
})

test('列定义与表格列一一对应，Token 后缀默认隐藏（脱敏优先）', () => {
  const source = page()
  const defaults = source.slice(
    source.indexOf('const DEFAULT_COLUMNS = ['),
    source.indexOf('// 读取本地持久化的列显隐状态')
  )
  const entries = [...defaults.matchAll(/\{ key: (\d+), label: "([^"]+)", visible: (true|false) \}/g)]
  assert.equal(entries.length, 16, '默认列定义必须覆盖全部数据列')

  for (const [, key, label, visible] of entries) {
    assert.ok(source.includes(`label="${label}"`), `表格缺少列：${label}`)
    assert.equal(visible, key === '12' ? 'false' : 'true', `列 ${label} 默认显隐不符合预期`)
  }
  assert.ok(entries.some(([, , label, visible]) => label === 'Token 后缀' && visible === 'false'),
    'Token 后缀默认隐藏')
})

test('显隐状态本地持久化：仅保存 key+visible，读缓存异常回退默认', () => {
  const source = page()
  assert.ok(source.includes("mpt:customer:accountDevice:columns"), '需使用设备页独立持久化键')
  assert.ok(source.includes('cache.local.getJSON(COLUMN_CACHE_KEY)'), '需读取本地持久化状态')
  assert.ok(source.includes('columns.map(({ key, visible }) => ({ key, visible }))'),
    '持久化仅保存 key 与 visible，不保存文案')
  assert.ok(source.includes('try {') && source.includes('saved = null'), '缓存异常需回退默认列')
  assert.ok(/watch:\s*\{[\s\S]*columns:[\s\S]*deep: true/.test(source), '列显隐变化需深度监听并持久化')
})
