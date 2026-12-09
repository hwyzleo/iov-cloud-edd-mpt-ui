const test = require('node:test')
const assert = require('node:assert/strict')

const {
  CARD_DETAIL,
  CARD_STYLES,
  normalizeCardTarget,
  isArticleListAllowed,
  buildCardTargetPayload,
  normalizeCardImages,
  buildCardSavePayload,
  cardModeLabel
} = require('../src/utils/cms/exploreCard')

test('跳转类型标签：卡片详情默认', () => {
  assert.equal(cardModeLabel('CARD_DETAIL'), '卡片详情（本卡片）')
  assert.equal(cardModeLabel('ARTICLE'), '文章详情')
  assert.equal(cardModeLabel('CARD'), '卡片详情（其他卡片）')
  assert.equal(cardModeLabel('H5'), 'H5 页面')
  assert.equal(cardModeLabel('NATIVE'), '原生页面')
  assert.equal(cardModeLabel('ACTIVITY'), '活动详情')
})

test('卡片四种展示样式常量', () => {
  assert.deepEqual(CARD_STYLES, ['CAROUSEL', 'ADAPTIVE_GRID', 'HORIZONTAL_SCROLL', 'IMAGE_TEXT_LIST'])
})

test('回显：空目标归一为本卡片详情', () => {
  assert.deepEqual(normalizeCardTarget(null), { type: CARD_DETAIL })
  assert.deepEqual(normalizeCardTarget({}), { type: CARD_DETAIL })
  assert.deepEqual(normalizeCardTarget({ type: 'ACTIVITY', activityId: 'act_1' }),
    { type: 'ACTIVITY', activityId: 'act_1' })
  assert.deepEqual(normalizeCardTarget({ type: 'ACTIVITY', refId: 'act_2' }),
    { type: 'ACTIVITY', activityId: 'act_2' })
})

test('回显：文章详情、其他卡片与 H5 目标保持字段', () => {
  assert.deepEqual(normalizeCardTarget({ type: 'ARTICLE', articleId: 'at_1', revisionId: 'arv_1' }),
    { type: 'ARTICLE', articleId: 'at_1', revisionId: 'arv_1' })
  assert.deepEqual(normalizeCardTarget({ type: 'CARD', cardId: 'cd_1', revisionId: 'cr_1' }),
    { type: 'CARD', cardId: 'cd_1', revisionId: 'cr_1' })
  assert.deepEqual(normalizeCardTarget({ type: 'H5', url: 'https://h5.example/a' }),
    { type: 'H5', url: 'https://h5.example/a' })
})

test('提交：本卡片详情提交空 target，其余模式按判别字段提交', () => {
  assert.equal(buildCardTargetPayload({ type: CARD_DETAIL }), null)
  assert.equal(buildCardTargetPayload(null), null)
  assert.deepEqual(buildCardTargetPayload({ type: 'ACTIVITY', activityId: 'act_1' }),
    { type: 'ACTIVITY', activityId: 'act_1' })
  assert.equal(buildCardTargetPayload({ type: 'UNKNOWN_TYPE' }), null)
  assert.deepEqual(buildCardTargetPayload({ type: 'ARTICLE', articleId: 'at_1', revisionId: 'arv_1' }),
    { type: 'ARTICLE', articleId: 'at_1', revisionId: 'arv_1' })
  assert.deepEqual(buildCardTargetPayload({ type: 'CARD', cardId: 'cd_1', revisionId: 'cr_1' }),
    { type: 'CARD', cardId: 'cd_1', revisionId: 'cr_1' })
  assert.deepEqual(buildCardTargetPayload({ type: 'NATIVE', routeCode: 'articleDetail', params: { id: '1' }}),
    { type: 'NATIVE', routeCode: 'articleDetail', params: { id: '1' }})
})

test('文章列表仅在本卡片详情模式参与载荷', () => {
  assert.equal(isArticleListAllowed(CARD_DETAIL), true)
  assert.equal(isArticleListAllowed('ARTICLE'), false)
  assert.equal(isArticleListAllowed('CARD'), false)
  assert.equal(isArticleListAllowed('H5'), false)
  assert.equal(isArticleListAllowed('NATIVE'), false)

  const items = [{ articleRevisionId: 'arv_1' }, { articleRevisionId: 'arv_2' }]
  const detail = buildCardSavePayload({ name: '卡片', summary: '摘要', images: [], lockVersion: 3 },
    items, { type: CARD_DETAIL })
  assert.deepEqual(detail.articleRevisionIds, ['arv_1', 'arv_2'])
  assert.equal(detail.target, null)

  const article = buildCardSavePayload({ name: '卡片', summary: '摘要', images: [], lockVersion: 3 },
    items, { type: 'ARTICLE', articleId: 'at_1', revisionId: 'arv_1' })
  assert.deepEqual(article.articleRevisionIds, [])
  assert.equal(article.target.type, 'ARTICLE')
})

test('图集回显：优先 images，兼容旧封面，并保留显式详情标志', () => {
  const image = { url: 'https://assets.example/a.png', width: 1, height: 1, mime: 'image/png', size: 1 }
  const normalized = normalizeCardImages({ images: [image] })
  assert.equal(normalized.length, 1)
  assert.equal(normalized[0].showInDetail, true)
  assert.equal(normalized[0].url, image.url)

  const legacy = normalizeCardImages({ images: [], cover: image })
  assert.equal(legacy.length, 1)
  assert.equal(legacy[0].showInDetail, true)
  assert.deepEqual(normalizeCardImages({ images: [], cover: null }), [])

  const hidden = normalizeCardImages({ images: [{ ...image, showInDetail: false }] })
  assert.equal(hidden[0].showInDetail, false, '显式 false 必须保留')
})

test('保存载荷不发送独立封面字段，并保留每图详情可见标志', () => {
  const image = { url: 'https://assets.example/a.png', width: 1, height: 1, mime: 'image/png', size: 1 }
  const payload = buildCardSavePayload(
    { name: '卡片', summary: '摘要', images: [image], cover: image, lockVersion: 0 },
    [],
    { type: CARD_DETAIL }
  )
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'cover'), false)
  assert.equal(payload.images.length, 1)
  assert.equal(payload.images[0].showInDetail, true)

  const hiddenPayload = buildCardSavePayload(
    { name: '卡片', summary: '摘要', images: [{ ...image, showInDetail: false }], lockVersion: 0 },
    [],
    { type: CARD_DETAIL }
  )
  assert.equal(hiddenPayload.images[0].showInDetail, false)
})
