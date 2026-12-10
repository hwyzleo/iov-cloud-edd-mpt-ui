const test = require('node:test')
const assert = require('node:assert/strict')

const community = require('../src/utils/cms/exploreCommunity')

const {
  ACTIVITY_FEED,
  ACTIVITY_FEED_STYLES,
  ACTIVITY_FEED_COLUMNS,
  ACTIVITY_FEED_MAX_ITEMS_DEFAULT,
  ACTIVITY_FEED_MAX_ITEMS_MAX,
  isActivityFeedType,
  isZeroItemType,
  componentTypeLabel,
  buildDefaultComponentConfig,
  normalizeCommunityConfig,
  communityConfigSummary
} = community

test('活动列表组件类型识别与零条目判定', () => {
  assert.equal(isActivityFeedType(ACTIVITY_FEED), true)
  assert.equal(isActivityFeedType('COMMUNITY_FEED'), false)
  assert.equal(isZeroItemType(ACTIVITY_FEED), true)
  assert.equal(isZeroItemType('COMMUNITY_FEED'), true)
  assert.equal(isZeroItemType('COMMUNITY_GROUP'), true)
  assert.equal(isZeroItemType('CARD_GRID'), false)
  assert.equal(isZeroItemType('ARTICLE_FEED'), false)
  assert.equal(isZeroItemType(undefined), false)
})

test('活动列表组件类型使用中文标签', () => {
  assert.equal(componentTypeLabel(ACTIVITY_FEED), '活动列表')
})

test('活动列表受控配置常量与后端元数据一致', () => {
  assert.deepEqual(ACTIVITY_FEED_STYLES.map(option => option.value),
    ['ADAPTIVE_GRID', 'HORIZONTAL_SCROLL', 'IMAGE_TEXT_LIST'])
  assert.deepEqual(ACTIVITY_FEED_COLUMNS, [2, 3, 4])
  assert.equal(ACTIVITY_FEED_MAX_ITEMS_DEFAULT, 10)
  assert.equal(ACTIVITY_FEED_MAX_ITEMS_MAX, 20)
})

test('新增活动列表组件默认配置：网格 4 列、首屏 10 条、零条目', () => {
  assert.deepEqual(buildDefaultComponentConfig(ACTIVITY_FEED), {
    title: '',
    style: 'ADAPTIVE_GRID',
    columns: 4,
    maxItems: ACTIVITY_FEED_MAX_ITEMS_DEFAULT
  })
})

test('活动列表配置规范化：缺省补齐、非网格剥离列数、非法值回退缺省', () => {
  assert.deepEqual(normalizeCommunityConfig(ACTIVITY_FEED, {}), {
    style: 'ADAPTIVE_GRID',
    columns: 4,
    maxItems: 10
  })
  assert.deepEqual(normalizeCommunityConfig(ACTIVITY_FEED, {
    title: '热门活动',
    style: 'HORIZONTAL_SCROLL',
    columns: 3,
    maxItems: 6
  }), {
    title: '热门活动',
    style: 'HORIZONTAL_SCROLL',
    maxItems: 6
  })
  assert.deepEqual(normalizeCommunityConfig(ACTIVITY_FEED, {
    style: 'CAROUSEL',
    columns: 5,
    maxItems: 21
  }), {
    style: 'ADAPTIVE_GRID',
    columns: 4,
    maxItems: 10
  })
  assert.deepEqual(normalizeCommunityConfig(ACTIVITY_FEED, null), {
    style: 'ADAPTIVE_GRID',
    columns: 4,
    maxItems: 10
  })
  assert.deepEqual(normalizeCommunityConfig(ACTIVITY_FEED, { maxItems: 'abc' }), {
    style: 'ADAPTIVE_GRID',
    columns: 4,
    maxItems: 10
  })
})

test('活动列表配置摘要展示样式、列数与首屏条数', () => {
  assert.equal(communityConfigSummary({
    type: ACTIVITY_FEED,
    config: { style: 'ADAPTIVE_GRID', columns: 3, maxItems: 8 }
  }), '活动实时读取 · 自适应网格 · 3 列 · 首屏 8 条')
  assert.equal(communityConfigSummary({
    type: ACTIVITY_FEED,
    config: { style: 'IMAGE_TEXT_LIST', maxItems: 20 }
  }), '活动实时读取 · 左图右文 · 首屏 20 条')
  assert.equal(communityConfigSummary({ type: ACTIVITY_FEED }), '活动实时读取 · 自适应网格 · 4 列 · 首屏 10 条')
})
