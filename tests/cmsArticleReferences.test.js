const test = require('node:test')
const assert = require('node:assert/strict')

const {
  REFERENCE_SOURCE_TYPE_LABELS,
  TARGET_TYPE_LABELS,
  referenceSourceTypeLabel,
  referencePageVersionLabel,
  referencePageLocation,
  referenceComponentText,
  referenceCardText,
  referenceTargetText,
  articleHasReferences,
  articleRowActions
} = require('../src/utils/cms/articleReference')

test('引用来源类型与后端枚举同源', () => {
  assert.deepEqual(REFERENCE_SOURCE_TYPE_LABELS, {
    PAGE_ITEM: '页面条目',
    PAGE_TARGET: '页面跳转目标',
    CARD_ITEM: '卡片条目',
    CARD_TARGET: '卡片跳转目标'
  })
  assert.equal(referenceSourceTypeLabel('PAGE_TARGET'), '页面跳转目标')
  assert.equal(referenceSourceTypeLabel('UNKNOWN'), 'UNKNOWN')
  assert.equal(referenceSourceTypeLabel(null), '-')
  assert.equal(TARGET_TYPE_LABELS.ARTICLE, '文章详情')
})

test('页面版本：草稿 / 第 N 版 / 当前生效', () => {
  assert.equal(referencePageVersionLabel({ draft: true, pageVersion: 0 }), '草稿')
  assert.equal(referencePageVersionLabel({ pageVersion: 3, current: true }), '第 3 版 · 当前生效')
  assert.equal(referencePageVersionLabel({ pageVersion: 2, current: false }), '第 2 版')
  assert.equal(referencePageVersionLabel({ pageVersion: null, current: false }), '历史版本')
})

test('页面定位：频道名称 + 编码 + 版本', () => {
  assert.equal(
    referencePageLocation({ channelCode: 'RECOMMEND', channelName: '推荐', pageVersion: 7, current: true }),
    '推荐(RECOMMEND) · 第 7 版 · 当前生效')
  assert.equal(
    referencePageLocation({ channelCode: 'ACTIVITY', pageVersion: 0, draft: true }),
    'ACTIVITY · 草稿')
  assert.equal(referencePageLocation({}), '-')
})

test('组件、卡片与跳转目标定位', () => {
  assert.equal(referenceComponentText({ componentType: 'ARTICLE_FEED', sortNo: 10 }), 'ARTICLE_FEED · 第 10 条')
  assert.equal(referenceComponentText({ componentType: 'CARD_GRID' }), 'CARD_GRID')
  assert.equal(referenceComponentText({}), '-')

  assert.equal(
    referenceCardText({ cardId: 'cd_1', cardName: '春季活动', revisionNo: 2, cardCurrent: true }),
    '春季活动 · 修订 2 · 当前发布修订')
  assert.equal(referenceCardText({ cardId: 'cd_1' }), 'cd_1')
  assert.equal(referenceCardText({}), '-')

  assert.equal(referenceTargetText({ targetType: 'ARTICLE' }), '文章详情')
  assert.equal(referenceTargetText({ targetType: 'CUSTOM' }), 'CUSTOM')
  assert.equal(referenceTargetText({}), '-')
})

test('是否存在引用：非已发布且后端 deletable=false', () => {
  assert.equal(articleHasReferences({ publishState: 'OFFLINE', deletable: false }), true)
  assert.equal(articleHasReferences({ publishState: 'UNPUBLISHED', deletable: false }), true)
  assert.equal(articleHasReferences({ publishState: 'PUBLISHED', deletable: false }), false)
  assert.equal(articleHasReferences({ publishState: 'OFFLINE', deletable: true }), false)
  assert.equal(articleHasReferences(null), false)
})

test('按钮矩阵：发布/上线/下线/删除/查看引用互斥', () => {
  assert.deepEqual(
    articleRowActions({ publishState: 'UNPUBLISHED', revisionStatus: 'DRAFT', deletable: true }),
    { publish: true, online: false, offline: false, remove: true, references: false })
  assert.deepEqual(
    articleRowActions({ publishState: 'PUBLISHED', revisionStatus: 'PUBLISHED', deletable: false }),
    { publish: false, online: false, offline: true, remove: false, references: false })
  assert.deepEqual(
    articleRowActions({ publishState: 'OFFLINE', revisionStatus: 'PUBLISHED', deletable: true }),
    { publish: false, online: true, offline: false, remove: true, references: false })
  assert.deepEqual(
    articleRowActions({ publishState: 'OFFLINE', revisionStatus: 'PUBLISHED', deletable: false }),
    { publish: false, online: true, offline: false, remove: false, references: true })
  assert.deepEqual(
    articleRowActions({ publishState: 'PUBLISHED', revisionStatus: 'DRAFT', deletable: true }),
    { publish: true, online: false, offline: true, remove: false, references: false })
})
