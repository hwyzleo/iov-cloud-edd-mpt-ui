const test = require('node:test')
const assert = require('node:assert/strict')

const {
  PUBLISH_STATE_LABELS,
  resolvePublishState,
  publishStateLabel,
  contentRowActions
} = require('../src/utils/cms/exploreContent')

test('发布状态标签与后端 publishState 口径一致', () => {
  assert.deepEqual(PUBLISH_STATE_LABELS, {
    UNPUBLISHED: '未发布',
    PUBLISHED: '已发布',
    OFFLINE: '已下线'
  })
  assert.equal(publishStateLabel('UNPUBLISHED'), '未发布')
  assert.equal(publishStateLabel('PUBLISHED'), '已发布')
  assert.equal(publishStateLabel('OFFLINE'), '已下线')
  assert.equal(publishStateLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(publishStateLabel(null), '未发布')
})

test('发布状态：后端下发 publishState 时优先使用', () => {
  assert.equal(resolvePublishState({ publishState: 'OFFLINE', status: 'PUBLISHED' }), 'OFFLINE')
  assert.equal(resolvePublishState({ publishState: 'UNPUBLISHED', status: 'PUBLISHED' }), 'UNPUBLISHED')
})

test('发布状态：缺省回退根状态与当前修订组合，新建文章不得显示已发布', () => {
  assert.equal(resolvePublishState({ status: 'PUBLISHED', currentRevisionId: null }), 'UNPUBLISHED')
  assert.equal(resolvePublishState({ status: 'PUBLISHED', currentRevisionId: 'arv_1' }), 'PUBLISHED')
  assert.equal(resolvePublishState({ status: 'OFFLINE', currentRevisionId: 'arv_1' }), 'OFFLINE')
  assert.equal(resolvePublishState(null), 'UNPUBLISHED')
})

test('操作矩阵：草稿仅可发布，已发布可下线，已下线可上线', () => {
  assert.deepEqual(
    contentRowActions({ publishState: 'UNPUBLISHED', revisionStatus: 'DRAFT', deletable: true }),
    { publish: true, online: false, offline: false, remove: true })
  assert.deepEqual(
    contentRowActions({ publishState: 'PUBLISHED', revisionStatus: 'PUBLISHED', deletable: true }),
    { publish: false, online: false, offline: true, remove: false })
  assert.deepEqual(
    contentRowActions({ publishState: 'OFFLINE', revisionStatus: 'PUBLISHED', deletable: true }),
    { publish: false, online: true, offline: false, remove: true })
})

test('操作矩阵：已下线但被页面或卡片引用时不提供删除', () => {
  assert.deepEqual(
    contentRowActions({ publishState: 'OFFLINE', revisionStatus: 'PUBLISHED', deletable: false }),
    { publish: false, online: true, offline: false, remove: false })
})

test('操作矩阵：无 deletable 字段（卡片列表）不提供删除', () => {
  assert.deepEqual(
    contentRowActions({ publishState: 'OFFLINE', revisionStatus: 'PUBLISHED' }),
    { publish: false, online: true, offline: false, remove: false })
  assert.deepEqual(contentRowActions(null), { publish: false, online: false, offline: false, remove: false })
})

test('操作矩阵：已下线且存在草稿时可同时发布与上线', () => {
  assert.deepEqual(
    contentRowActions({ publishState: 'OFFLINE', revisionStatus: 'DRAFT', deletable: false }),
    { publish: true, online: true, offline: false, remove: false })
})
