const test = require('node:test')
const assert = require('node:assert/strict')

const {
  REVISION_STATUS_LABELS,
  CONTENT_STATUS_LABELS,
  RELEASE_STATUS_LABELS,
  SOURCE_TYPE_LABELS,
  revisionStatusLabel,
  contentStatusLabel,
  releaseStatusLabel,
  sourceTypeLabel
} = require('../src/utils/cms/exploreContent')

test('修订状态标签：草稿与已发布', () => {
  assert.deepEqual(REVISION_STATUS_LABELS, { DRAFT: '草稿', PUBLISHED: '已发布' })
  assert.equal(revisionStatusLabel('DRAFT'), '草稿')
  assert.equal(revisionStatusLabel('PUBLISHED'), '已发布')
})

test('根状态标签：已发布与已下线', () => {
  assert.deepEqual(CONTENT_STATUS_LABELS, { PUBLISHED: '已发布', OFFLINE: '已下线' })
  assert.equal(contentStatusLabel('PUBLISHED'), '已发布')
  assert.equal(contentStatusLabel('OFFLINE'), '已下线')
})

test('发布版本状态标签：覆盖 ExplorePageStatus 全部取值', () => {
  assert.deepEqual(RELEASE_STATUS_LABELS, {
    DRAFT: '草稿',
    SCHEDULED: '待生效',
    PUBLISHED: '已生效',
    EXPIRED: '已到期',
    OFFLINE: '已下线',
    CANCELED: '已取消'
  })
  assert.equal(releaseStatusLabel('PUBLISHED'), '已生效')
  assert.equal(releaseStatusLabel('SCHEDULED'), '待生效')
  assert.equal(releaseStatusLabel('EXPIRED'), '已到期')
  assert.equal(releaseStatusLabel('OFFLINE'), '已下线')
  assert.equal(releaseStatusLabel('CANCELED'), '已取消')
})

test('文章来源标签：官方文章与用户内容引用', () => {
  assert.deepEqual(SOURCE_TYPE_LABELS, { OFFICIAL: '官方文章', UGC_REFERENCE: '用户内容引用' })
  assert.equal(sourceTypeLabel('OFFICIAL'), '官方文章')
  assert.equal(sourceTypeLabel('UGC_REFERENCE'), '用户内容引用')
})

test('未知或空值回退：保留原文，空值显示占位符', () => {
  assert.equal(revisionStatusLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(contentStatusLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(releaseStatusLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(sourceTypeLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(revisionStatusLabel(null), '-')
  assert.equal(contentStatusLabel(undefined), '-')
  assert.equal(releaseStatusLabel(''), '-')
  assert.equal(sourceTypeLabel(''), '-')
})
