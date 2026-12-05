/**
 * 消息中心 MPT 页面契约测试（EDD-UMR-DSN-CR-004）。
 *
 * 仓库未内置组件测试框架，沿用既有做法对页面源文件做契约断言：
 * 权限点、直连 EDD-UMR 的接口路径与关键交互。
 * 执行：npm run test:unit
 */
const path = require('path')
const fs = require('fs')
const test = require('node:test')
const assert = require('node:assert')

function read(relative) {
  return fs.readFileSync(path.resolve(__dirname, '../..', relative), 'utf8')
}

test('消息分类页：umr:message-category:* 权限与分类接口', () => {
  const page = read('src/views/edd/umr/messageCategory/index.vue')
  assert.match(page, /umr:message-category:add/)
  assert.match(page, /umr:message-category:edit/)
  assert.match(page, /umr:message-category:remove/)
  assert.match(page, /@\/api\/edd\/umr\/messageCategory/)
  const api = read('src/api/edd/umr/messageCategory.js')
  assert.match(api, /\/edd-umr\/api\/mpt\/message-category\/v1\/page/)
  assert.match(api, /method: 'post'/)
  assert.match(api, /method: 'put'/)
  assert.match(api, /method: 'delete'/)
})

test('消息管理页：状态机动作权限与消息接口', () => {
  const page = read('src/views/edd/umr/message/index.vue')
  assert.match(page, /umr:message:add/)
  assert.match(page, /umr:message:edit/)
  assert.match(page, /umr:message:publish/)
  assert.match(page, /umr:message:remove/)
  assert.match(page, /canEditMessage/)
  assert.match(page, /canPublishMessage/)
  assert.match(page, /canRevokeMessage/)
  const api = read('src/api/edd/umr/message.js')
  assert.match(api, /\/edd-umr\/api\/mpt\/message\/v1\/page/)
  assert.match(api, /\/publish/)
  assert.match(api, /\/revoke/)
  assert.match(api, /rowVersion/)
})

test('消息表单抽屉：MC 模板变量动态渲染与推送模板选择', () => {
  const drawer = read('src/views/edd/umr/message/components/MessageFormDrawer.vue')
  assert.match(drawer, /extractTemplateParams/)
  assert.match(drawer, /type: 'MC'/)
  assert.match(drawer, /type: 'MP'/)
  assert.match(drawer, /validateMessageForm/)
  assert.match(drawer, /https:\/\//)
  assert.match(drawer, /iovapp:\/\//)
})

test('发送记录页：记录接口、已读状态与投递记录关联', () => {
  const page = read('src/views/edd/umr/messageRecord/index.vue')
  assert.match(page, /@\/api\/edd\/umr\/messageRecord/)
  assert.match(page, /readState/)
  assert.match(page, /pushRecordId/)
  assert.match(page, /toMessageRecordRow/)
  const api = read('src/api/edd/umr/messageRecord.js')
  assert.match(api, /\/edd-umr\/api\/mpt\/message-record\/v1\/page/)
})
