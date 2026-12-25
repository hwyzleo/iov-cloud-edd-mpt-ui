const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const apiSource = fs.readFileSync(path.join(root, 'src/api/cms/service.js'), 'utf8')
const pageSource = fs.readFileSync(path.join(root, 'src/views/cms/service/index.vue'), 'utf8')
const previewSource = fs.readFileSync(path.join(root, 'src/views/cms/service/components/ServicePhonePreview.vue'), 'utf8')
const targetEditorSource = fs.readFileSync(path.join(root, 'src/views/cms/service/components/ServiceTargetEditor.vue'), 'utf8')
const conditionEditorSource = fs.readFileSync(path.join(root, 'src/views/cms/service/components/ServiceConditionEditor.vue'), 'utf8')
const entryEditorSource = fs.readFileSync(path.join(root, 'src/views/cms/service/components/ServiceEntryEditorDialog.vue'), 'utf8')

test('API 封装：全部走服务域独立前缀，不混用探索页路径', () => {
  assert.match(apiSource, /const BASE = '\/mkt-cms\/api\/mpt\/service\/v1'/)
  assert.equal(apiSource.includes('/mkt-cms/api/mpt/explore/v1'), false)
  assert.equal(apiSource.includes('mkt:cms:explore'), false)
  const endpoints = [
    '/service-metadata',
    '/pages/SERVICE',
    `'/action/publish'`,
    `'/action/offline'`,
    `'/action/cancel-schedule'`,
    `'/releases/list'`,
    `'/page-releases/'`,
    `'/action/copy-to-draft'`,
    `'/page-drafts/'`,
    `'/preview'`
  ]
  endpoints.forEach(endpoint => {
    assert.equal(apiSource.includes(endpoint), true, '缺少接口片段 ' + endpoint)
  })
})

test('API 封装：GET/PUT 草稿、发布、下线、取消定时、历史、快照、复制、预览与元数据方法齐全', () => {
  const methods = [
    'getServiceMetadata',
    'getServicePage',
    'saveServicePage',
    'publishServicePage',
    'offlineServicePage',
    'cancelServiceSchedule',
    'listServiceReleases',
    'getServiceRelease',
    'copyServiceReleaseToDraft',
    'previewServiceDraft'
  ]
  methods.forEach(name => {
    assert.match(apiSource, new RegExp('export function ' + name + '\\('))
  })
  assert.match(apiSource, /method: 'put'/)
  assert.match(apiSource, /method: 'post'/)
  assert.match(apiSource, /method: 'get'/)
})

test('草稿预览必须带 preview=true 且仅在草稿预览接口拼接', () => {
  const previewFn = apiSource.slice(apiSource.indexOf('export function previewServiceDraft'))
  assert.match(previewFn, /params: Object\.assign\(\{\}, params \|\| \{\}, \{ preview: true \}\)/)
  assert.match(previewFn, /\/page-drafts\//)
  assert.equal(previewFn.includes('/action/publish'), false)
})

test('页面权限：query/add/edit/publish/offline 全部使用 v-hasPermi 指令', () => {
  const codes = [
    'mkt:cms:service:query',
    'mkt:cms:service:add',
    'mkt:cms:service:edit',
    'mkt:cms:service:publish',
    'mkt:cms:service:offline'
  ]
  codes.forEach(code => {
    assert.equal(pageSource.includes("v-hasPermi=\"['" + code + "'"), true, '缺少权限指令 ' + code)
  })
  assert.equal(pageSource.includes('mkt:cms:explore'), false)
  assert.match(pageSource, /v-hasPermi="\['mkt:cms:service:query'\]"/)
  assert.match(pageSource, /v-hasPermi="\['mkt:cms:service:publish'\]"/)
  assert.match(pageSource, /v-hasPermi="\['mkt:cms:service:offline'\]"/)
})

test('页面接线：发布/下线/取消定时/复制草稿均有二次确认', () => {
  assert.match(pageSource, /await publishServicePage\(payload\)/)
  assert.match(pageSource, /handleOffline[\s\S]*?\$modal\.confirm\(/)
  assert.match(pageSource, /handleCancelSchedule[\s\S]*?\$modal\.confirm\(/)
  assert.match(pageSource, /handleCopyRelease[\s\S]*?\$modal\.confirm\(/)
  assert.match(pageSource, /buildPublishPayload\(this\.publishForm\)/)
  assert.match(pageSource, /expectedReleaseId/)
  assert.match(pageSource, /lockVersion/)
  assert.match(pageSource, /requestId/)
})

test('页面接线：保存草稿遇 105026 重新加载最新草稿，预览不调用发布接口', () => {
  assert.match(pageSource, /resolveServiceErrorPlan/)
  assert.match(pageSource, /shouldReloadDraft/)
  assert.match(pageSource, /reloadLatestDraft/)
  assert.match(pageSource, /previewServiceDraft\(/)
  const previewMethod = pageSource.slice(pageSource.indexOf('async fetchPreview()'), pageSource.indexOf('composePreviewData'))
  assert.equal(previewMethod.includes('publishServicePage'), false)
  assert.match(pageSource, /preview=true/)
  assert.match(pageSource, /预览未发布/)
})

test('页面接线：使用 metadata 驱动组件/列数/间隔/图标/条件，并提示强兜底入口', () => {
  assert.match(pageSource, /getServiceMetadata\(/)
  assert.match(pageSource, /normalizeServiceMetadata/)
  assert.match(pageSource, /metadata\.componentTypes/)
  assert.match(pageSource, /metadata\.columns/)
  assert.match(pageSource, /metadata\.intervalSeconds/)
  assert.match(pageSource, /strongFallbackKey/)
  assert.match(pageSource, /roadside_assistance/)
  assert.match(entryEditorSource, /iconResourceKeys/)
  assert.match(entryEditorSource, /validateItemFields/)
  assert.match(targetEditorSource, /normalizeTarget/)
  assert.match(targetEditorSource, /emit\(\)/)
  assert.match(conditionEditorSource, /metadata\.conditionDimensions/)
})

test('手机预览：SERVICE_GRID/SERVICE_BANNER/SERVICE_NOTICE 契约与未知组件降级', () => {
  assert.match(previewSource, /preview-grid/)
  assert.match(previewSource, /preview-notice/)
  assert.match(previewSource, /component\.bodyKey/)
  assert.match(previewSource, /component\.intervalSeconds/)
  assert.match(previewSource, /item\.imageUrl/)
  assert.match(previewSource, /预览未发布/)
  assert.match(previewSource, /未知组件类型/)
  assert.match(previewSource, /component\.columns/)
  assert.match(previewSource, /item\.loginRequired/)
})
