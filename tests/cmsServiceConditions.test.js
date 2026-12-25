const test = require('node:test')
const assert = require('node:assert/strict')

const { normalizeServiceMetadata } = require('../src/utils/cms/serviceMetadata')
const {
  normalizeConditions,
  conditionsToPayload,
  validateConditions,
  evaluateConditions,
  applyTargetingPreview,
  conditionsSummary,
  compareVersions,
  buildPreviewContext,
  createEmptyConditionRule
} = require('../src/utils/cms/serviceConditions')

const metadata = normalizeServiceMetadata(null)

test('条件归一：数组、对象映射、{conditions}/{all} 与空值', () => {
  assert.deepEqual(normalizeConditions(null, metadata), [])
  assert.deepEqual(normalizeConditions([
    { dimension: 'loginState', operator: 'in', values: [' LOGGED_IN '] }
  ], metadata), [
    { dimension: 'loginState', operator: 'IN', values: ['LOGGED_IN'] }
  ])
  assert.deepEqual(normalizeConditions({ conditions: [{ key: 'channel', op: 'IN', value: 'APP' }] }, metadata), [
    { dimension: 'channel', operator: 'IN', values: ['APP'] }
  ])
  assert.deepEqual(normalizeConditions({ all: [{ dimension: 'regionCode', operator: 'IN', values: ['310000'] }] }, metadata), [
    { dimension: 'regionCode', operator: 'IN', values: ['310000'] }
  ])
  const mapRules = normalizeConditions({ channel: 'APP', loginState: ['LOGGED_IN'] }, metadata)
  assert.deepEqual(mapRules.map(rule => rule.dimension), ['channel', 'loginState'])
  assert.deepEqual(mapRules[0].values, ['APP'])
  assert.deepEqual(conditionsToPayload([{ dimension: 'channel', operator: 'in', values: [' APP '] }, null]), [
    { dimension: 'channel', operator: 'IN', values: ['APP'] }
  ])
})

test('条件求值：版本/渠道/登录态/车主/车型/地域/AB 分桶', () => {
  assert.equal(compareVersions('5.2.0', '5.10.0') < 0, true)
  assert.equal(compareVersions('v5.2.0', '5.2.0'), 0)
  assert.equal(compareVersions('5.2.1', '5.2.0') > 0, true)

  const conditions = [
    { dimension: 'appVersion', operator: 'GTE', values: ['5.2.0'] },
    { dimension: 'channel', operator: 'IN', values: ['APP', 'H5'] },
    { dimension: 'loginState', operator: 'IN', values: ['LOGGED_IN'] },
    { dimension: 'ownerBound', operator: 'IN', values: ['OWNER', 'BOUND'] },
    { dimension: 'vehicleModel', operator: 'NOT_IN', values: ['OLD_MODEL'] },
    { dimension: 'regionCode', operator: 'IN', values: ['310000'] },
    { dimension: 'abBucket', operator: 'LT', values: ['20'] }
  ]
  const context = {
    appVersion: '5.10.0',
    channel: 'H5',
    loginState: 'LOGGED_IN',
    ownerBound: 'BOUND',
    vehicleModel: 'NEW_MODEL',
    regionCode: '310000',
    abBucket: '12'
  }
  assert.equal(evaluateConditions(conditions, context, metadata), true)
  assert.equal(evaluateConditions(conditions, { ...context, appVersion: '5.1.9' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, loginState: 'ANONYMOUS' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, abBucket: '30' }, metadata), false)
  assert.equal(evaluateConditions([{ dimension: 'abBucket', operator: 'BETWEEN', values: ['10', '20'] }],
    { abBucket: '10' }, metadata), true)
  assert.equal(evaluateConditions([{ dimension: 'abBucket', operator: 'BETWEEN', values: ['10', '20'] }],
    { abBucket: '20' }, metadata), true)
  assert.equal(evaluateConditions([{ dimension: 'abBucket', operator: 'BETWEEN', values: ['10', '20'] }],
    { abBucket: '21' }, metadata), false)
})

test('条件求值：无上下文/缺维度 fail-closed，空条件为默认兜底恒命中', () => {
  assert.equal(evaluateConditions([], {}, metadata), true)
  const rule = [{ dimension: 'loginState', operator: 'IN', values: ['LOGGED_IN'] }]
  assert.equal(evaluateConditions(rule, {}, metadata), false)
  assert.equal(evaluateConditions(rule, { loginState: '' }, metadata), false)
  assert.equal(evaluateConditions(rule, null, metadata), false)
  assert.equal(evaluateConditions(rule, { loginState: 'LOGGED_IN' }, metadata), true)
})

test('条件校验：未知维度/运算符/白名单/regionCode/百分比区间', () => {
  assert.deepEqual(validateConditions([], metadata), [])
  const valid = validateConditions([
    { dimension: 'loginState', operator: 'IN', values: ['LOGGED_IN'] },
    { dimension: 'abBucket', operator: 'BETWEEN', values: ['10', '20'] },
    { dimension: 'regionCode', operator: 'IN', values: ['310000'] }
  ], metadata)
  assert.deepEqual(valid, [])

  assert.equal(validateConditions([{ dimension: 'unknownDim', operator: 'IN', values: ['x'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'loginState', operator: 'GTE', values: ['LOGGED_IN'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'loginState', operator: 'IN', values: ['BAD'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'regionCode', operator: 'IN', values: ['999'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'abBucket', operator: 'LT', values: ['120'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'abBucket', operator: 'BETWEEN', values: ['30', '20'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'channel', operator: 'IN', values: [] }], metadata).length, 1)
})

test('命中预览：页面/组件/条目条件过滤、默认兜底与忽略条件', () => {
  const draft = {
    targeting: [],
    components: [
      {
        componentId: 'sc_1',
        type: 'SERVICE_GRID',
        titleKey: 'grid_title',
        columns: 4,
        items: [
          { entryKey: 'roadside_assistance', titleKey: 'roadside_title', conditions: [] },
          {
            entryKey: 'pickup_delivery',
            titleKey: 'pickup_title',
            conditions: [{ dimension: 'loginState', operator: 'IN', values: ['LOGGED_IN'] }]
          }
        ]
      },
      {
        componentId: 'sc_2',
        type: 'SERVICE_BANNER',
        conditions: [{ dimension: 'channel', operator: 'IN', values: ['APP'] }],
        items: [{ entryKey: 'banner_1', imageUrl: 'https://cdn.example.com/banner.png' }]
      },
      {
        componentId: 'sc_3',
        type: 'SERVICE_NOTICE',
        titleKey: 'notice_title',
        bodyKey: 'notice_body',
        items: []
      },
      {
        componentId: 'sc_4',
        type: 'UNKNOWN_NEW_TYPE',
        items: []
      }
    ]
  }
  const anonymous = applyTargetingPreview(draft, {}, metadata)
  assert.equal(anonymous.targetingHit, true)
  assert.equal(anonymous.hiddenComponentCount, 1)
  assert.equal(anonymous.hiddenItemCount, 1)
  assert.equal(anonymous.components.length, 3)
  assert.deepEqual(anonymous.components[0].items.map(item => item.entryKey), ['roadside_assistance'])
  assert.equal(anonymous.components[1].type, 'SERVICE_NOTICE')
  assert.equal(anonymous.components[2].unsupported, true)
  assert.equal(anonymous.components[2].visible, false)

  const loggedInApp = applyTargetingPreview(draft, { loginState: 'LOGGED_IN', channel: 'APP' }, metadata)
  assert.equal(loggedInApp.hiddenComponentCount, 0)
  assert.equal(loggedInApp.hiddenItemCount, 0)
  assert.deepEqual(loggedInApp.components[0].items.map(item => item.entryKey),
    ['roadside_assistance', 'pickup_delivery'])
  assert.equal(loggedInApp.components.length, 4)

  const ignored = applyTargetingPreview(draft, {}, metadata, { ignoreConditions: true })
  assert.equal(ignored.components[0].items.length, 2)
  assert.equal(ignored.components[1].visible, true)
})

test('命中预览：页面级定向未命中回退默认版本（不展示定向草稿）', () => {
  const draft = {
    targeting: [{ dimension: 'abBucket', operator: 'LT', values: ['20'] }],
    components: [
      { type: 'SERVICE_GRID', items: [{ entryKey: 'roadside_assistance', conditions: [] }] }
    ]
  }
  const miss = applyTargetingPreview(draft, { abBucket: '50' }, metadata)
  assert.equal(miss.targetingHit, false)
  assert.equal(miss.fallbackToDefault, true)
  assert.deepEqual(miss.components, [])
  const hit = applyTargetingPreview(draft, { abBucket: '10' }, metadata)
  assert.equal(hit.targetingHit, true)
  assert.equal(hit.components.length, 1)
})

test('条件摘要中文与预览上下文构建', () => {
  assert.equal(conditionsSummary([], metadata), '默认（无条件）')
  assert.equal(conditionsSummary([
    { dimension: 'loginState', operator: 'IN', values: ['LOGGED_IN'] },
    { dimension: 'appVersion', operator: 'GTE', values: ['5.2.0'] }
  ], metadata), '登录态 属于任一 已登录；App 版本 大于等于 5.2.0')

  assert.deepEqual(buildPreviewContext({
    appVersion: ' 5.2.0 ',
    channel: ['APP', 'H5'],
    loginState: '',
    abBucket: 12
  }), {
    appVersion: '5.2.0',
    channel: ['APP', 'H5'],
    abBucket: 12
  })
  const emptyRule = createEmptyConditionRule(metadata)
  assert.equal(emptyRule.dimension, metadata.conditionDimensions[0].key)
  assert.deepEqual(emptyRule.values, [])
})
