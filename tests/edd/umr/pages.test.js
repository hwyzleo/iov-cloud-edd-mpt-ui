const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const ROOT = path.join(__dirname, '../../..')
const TEMPLATE_API = path.join(ROOT, 'src/api/edd/umr/template.js')
const RECORD_API = path.join(ROOT, 'src/api/edd/umr/pushRecord.js')
const TEMPLATE_PAGE = path.join(ROOT, 'src/views/edd/umr/template/index.vue')
const TEMPLATE_FORM = path.join(ROOT, 'src/views/edd/umr/template/components/TemplateFormDrawer.vue')
const TEST_PUSH_DIALOG = path.join(ROOT, 'src/views/edd/umr/template/components/TestPushDialog.vue')
const RECORD_PAGE = path.join(ROOT, 'src/views/edd/umr/record/index.vue')
const RECORD_DETAIL = path.join(ROOT, 'src/views/edd/umr/record/components/PushRecordDetailDrawer.vue')

function read(file) {
  return fs.readFileSync(file, 'utf8')
}

function assertAbsent(source, patterns, label) {
  patterns.forEach(pattern => {
    assert.equal(source.includes(pattern), false, `${label} 不应出现 ${pattern}`)
  })
}

test('模板 API：路径、方法与测试推送端点符合设计', () => {
  const source = read(TEMPLATE_API)
  assert.match(source, /\/edd-umr\/api\/mpt\/template\/v1\/page/)
  assert.match(source, /\/edd-umr\/api\/mpt\/template\/v1'/)
  assert.match(source, /\/edd-umr\/api\/mpt\/template\/v1\/' \+ id/)
  assert.match(source, /\/edd-umr\/api\/mpt\/template\/v1\/' \+ id \+ '\/test-push'/)
  assert.match(source, /method: 'post'/)
  assert.match(source, /method: 'put'/)
  assert.match(source, /method: 'delete'/)
})

test('记录 API：分页与按 id 详情，无写操作', () => {
  const source = read(RECORD_API)
  assert.match(source, /\/edd-umr\/api\/mpt\/push-record\/v1\/page/)
  assert.match(source, /\/edd-umr\/api\/mpt\/push-record\/v1\/' \+ id/)
  assert.equal(source.includes("method: 'put'"), false)
  assert.equal(source.includes("method: 'delete'"), false)
})

test('模板页面：权限点、筛选、分页与抽屉集成', () => {
  const source = read(TEMPLATE_PAGE)
  assert.match(source, /umr:template:add/)
  assert.match(source, /umr:template:edit/)
  assert.match(source, /umr:template:remove/)
  assert.match(source, /umr:template:test/)
  assert.match(source, /v-if="scope\.row\.type === 'MP'"[\s\S]*?umr:template:test/)
  assert.match(source, /pageTemplate\(buildTemplateQuery\(this\.queryParams\)\)/)
  assert.match(source, /data\.items/)
  assert.match(source, /data\.total/)
  assert.match(source, /TemplateFormDrawer/)
  assert.match(source, /TestPushDialog/)
})

test('模板表单：编辑携带 id/rowVersion，msgConfig 由结构化表单生成', () => {
  const source = read(TEMPLATE_FORM)
  assert.match(source, /getTemplate\(this\.templateId\)/)
  assert.match(source, /buildTemplatePayload\(this\.form\)/)
  assert.match(source, /validateTemplateForm\(this\.form\)/)
  assert.match(source, /data\.rowVersion/)
  assert.match(source, /isNotification/)
  assert.match(source, /isMessage/)
  assert.match(source, /extras/)
  assert.match(source, /payload\.id \? updateTemplate\(payload\) : addTemplate\(payload\)/)
})

test('测试推送：仅账号输入，成功展示成功设备数，不持久化账号', () => {
  const source = read(TEST_PUSH_DIALOG)
  assert.match(source, /testPushTemplate\(this\.template\.id, \{ accountId \}\)/)
  assert.match(source, /成功设备数/)
  assert.equal(source.includes('localStorage'), false)
  assert.equal(source.includes('sessionStorage'), false)
  assert.equal(source.includes('pushToken'), false)
})

test('记录页面：条件分页、行 id 详情与只读约束', () => {
  const source = read(RECORD_PAGE)
  assert.match(source, /pagePushRecord\(query\)/)
  assert.match(source, /buildPushRecordQuery\(/)
  assert.match(source, /this\.currentRecordId = row\.id/)
  assert.match(source, /:record-id="currentRecordId"/)
  assert.match(source, /PushRecordDetailDrawer/)
  assert.match(source, /不提供重发、编辑、删除、导出与统计能力/)
  assertAbsent(source, [
    'handleResend',
    'handleExport',
    'handleDelete',
    'handleUpdate',
    '<el-upload'
  ], '推送记录页面')
  assertAbsent(source, ['vinHash', 'pushToken', 'extrasDigest', 'extrasKeys'], '推送记录页面')
})

test('记录详情抽屉：640px、按 id 查询、白名单投影与失败分支', () => {
  const source = read(RECORD_DETAIL)
  assert.match(source, /size="640px"/)
  assert.match(source, /getPushRecord\(this\.recordId\)/)
  assert.match(source, /toPushRecordDetail\(data\)/)
  assert.match(source, /buildPushRecordTimeline\(this\.detail\)/)
  assert.match(source, /vinMasked/)
  assert.match(source, /投递记录加载失败/)
  assert.match(source, /投递记录不存在或已被保留期清理/)
  assertAbsent(source, [
    'detail.vinHash',
    'detail.vin_hash',
    'detail.pushToken',
    'detail.extrasDigest',
    'detail.extrasKeys',
    'row.vinHash',
    'row.pushToken'
  ], '记录详情抽屉')
})
