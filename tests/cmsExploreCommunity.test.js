const test = require('node:test')
const assert = require('node:assert/strict')

const community = require('../src/utils/cms/exploreCommunity')

const {
  COMMUNITY_FEED,
  COMMUNITY_GROUP,
  isCommunityType,
  componentTypeLabel,
  communityGroupTypeLabel,
  buildDefaultComponentConfig,
  normalizeCommunityConfig,
  communityConfigSummary
} = community

test('社区组件类型识别', () => {
  assert.equal(isCommunityType('COMMUNITY_FEED'), true)
  assert.equal(isCommunityType('COMMUNITY_GROUP'), true)
  assert.equal(isCommunityType('CARD_GRID'), false)
  assert.equal(isCommunityType('ARTICLE_FEED'), false)
  assert.equal(isCommunityType(undefined), false)
})

test('组件类型全部使用中文标签', () => {
  assert.equal(componentTypeLabel('CARD_GRID'), '卡片组件')
  assert.equal(componentTypeLabel('ARTICLE_FEED'), '文章信息流')
  assert.equal(componentTypeLabel('COMMUNITY_FEED'), '社区信息流')
  assert.equal(componentTypeLabel('COMMUNITY_GROUP'), '社区群组')
  assert.equal(componentTypeLabel('UNKNOWN_TYPE'), 'UNKNOWN_TYPE')
  assert.equal(componentTypeLabel(null), '-')
})

test('群组类型标签：空值表示全部群组', () => {
  assert.equal(communityGroupTypeLabel(''), '全部群组')
  assert.equal(communityGroupTypeLabel(undefined), '全部群组')
  assert.equal(communityGroupTypeLabel('CAR_FRIEND'), '车友群')
  assert.equal(communityGroupTypeLabel('INTEREST'), '兴趣圈')
  assert.equal(communityGroupTypeLabel('OTHER'), 'OTHER')
})

test('新增组件默认配置：社区组件不带内容条目', () => {
  assert.deepEqual(buildDefaultComponentConfig(COMMUNITY_FEED), { title: '', sort: 'latest' })
  assert.deepEqual(buildDefaultComponentConfig(COMMUNITY_GROUP),
    { title: '', groupType: '', style: 'ADAPTIVE_GRID', columns: 4 })
  assert.deepEqual(buildDefaultComponentConfig('CARD_GRID'),
    { title: '', style: 'ADAPTIVE_GRID', columns: 4 })
  assert.deepEqual(buildDefaultComponentConfig('ARTICLE_FEED'), { title: '' })
})

test('信息流配置规范化：只保留标题与排序，排序缺省 latest', () => {
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_FEED, {}), { sort: 'latest' })
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_FEED, { sort: 'hot', title: '社区热帖' }),
    { title: '社区热帖', sort: 'hot' })
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_FEED,
    { sort: 'random', style: 'CAROUSEL', columns: 3, groupType: 'INTEREST' }), { sort: 'latest' })
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_FEED, null), { sort: 'latest' })
})

test('群组配置规范化：空类型不提交，非网格样式不提交列数', () => {
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_GROUP, {}),
    { style: 'ADAPTIVE_GRID', columns: 4 })
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_GROUP,
    { groupType: 'CAR_FRIEND', style: 'ADAPTIVE_GRID', columns: 3 }),
  { groupType: 'CAR_FRIEND', style: 'ADAPTIVE_GRID', columns: 3 })
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_GROUP,
    { groupType: '', style: 'HORIZONTAL_SCROLL', columns: 2 }),
  { style: 'HORIZONTAL_SCROLL' })
  assert.deepEqual(normalizeCommunityConfig(COMMUNITY_GROUP,
    { style: 'CAROUSEL', columns: 9 }),
  { style: 'ADAPTIVE_GRID', columns: 4 })
})

test('非社区组件配置原样透传', () => {
  const config = { title: '轮播', style: 'CAROUSEL', intervalSeconds: 5 }
  assert.deepEqual(normalizeCommunityConfig('CARD_GRID', config), config)
})

test('组件摘要使用中文且体现实时读取', () => {
  assert.equal(communityConfigSummary({ type: COMMUNITY_FEED, config: { sort: 'hot' } }),
    '社区实时读取 · 热门')
  assert.equal(communityConfigSummary({ type: COMMUNITY_FEED, config: {} }), '社区实时读取 · 最新')
  assert.equal(communityConfigSummary({
    type: COMMUNITY_GROUP,
    config: { groupType: 'CAR_FRIEND', style: 'ADAPTIVE_GRID', columns: 3 }
  }), '社区实时读取 · 车友群 · 自适应网格 · 3 列')
  assert.equal(communityConfigSummary({
    type: COMMUNITY_GROUP,
    config: { style: 'IMAGE_TEXT_LIST' }
  }), '社区实时读取 · 全部群组 · 左图右文')
  assert.equal(communityConfigSummary(null), '')
})
