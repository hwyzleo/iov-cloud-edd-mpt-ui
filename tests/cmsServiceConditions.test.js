const test = require('node:test')
const assert = require('node:assert/strict')

const { normalizeServiceMetadata } = require('../src/utils/cms/serviceMetadata')
const {
  CANONICAL_CONDITION_OPERATORS,
  canonicalDimensionKey,
  normalizeConditions,
  conditionsToPayload,
  validateConditions,
  evaluateConditions,
  applyTargetingPreview,
  conditionsSummary,
  buildPreviewContext,
  createEmptyConditionRule,
  allowedOperatorsForDimension,
  findDimension
} = require('../src/utils/cms/serviceConditions')

const metadata = normalizeServiceMetadata(null)

test('默认条件维度与 metadata 回退对齐 canonical：大写维度、true/false、0..99、四类运算符', () => {
  assert.deepEqual(metadata.conditionDimensions.map(dim => dim.key), [
    'APP_VERSION', 'CHANNEL', 'LOGIN', 'OWNER_BOUND', 'VEHICLE_MODEL', 'REGION_CODE', 'AB_BUCKET'
  ])
  assert.deepEqual(metadata.conditionOperators, CANONICAL_CONDITION_OPERATORS)
  assert.deepEqual(CANONICAL_CONDITION_OPERATORS, ['EQ', 'NE', 'IN', 'NOT_IN'])
  const login = metadata.conditionDimensions.find(dim => dim.key === 'LOGIN')
  assert.deepEqual(login.options.map(option => option.value), ['true', 'false'])
  const ownerBound = metadata.conditionDimensions.find(dim => dim.key === 'OWNER_BOUND')
  assert.deepEqual(ownerBound.options.map(option => option.value), ['true', 'false'])
  const bucket = metadata.conditionDimensions.find(dim => dim.key === 'AB_BUCKET')
  assert.equal(metadata.targetingBucketCount, 100)
  assert.equal(bucket.options.length, 100)
  assert.equal(bucket.options[0].value, '0')
  assert.equal(bucket.options[99].value, '99')
  assert.equal(bucket.label, 'AB 分桶（0..99）')
  assert.deepEqual(bucket.operators, ['EQ', 'NE', 'IN', 'NOT_IN'])
})

test('metadata 实际字段：conditionDimensions/conditionOperators/regionCodes/targetingBucketCount', () => {
  const real = normalizeServiceMetadata({
    regionCodes: ['310000', '110000'],
    conditionOperators: ['EQ', 'IN'],
    constraints: { targetingBucketCount: 10 },
    conditionDimensions: [
      {
        key: 'APP_VERSION',
        label: '应用版本',
        type: 'string',
        operators: ['EQ', 'IN'],
        options: []
      },
      {
        key: 'LOGIN',
        label: '登录态',
        type: 'boolean',
        operators: ['EQ', 'IN'],
        options: [{ value: true, label: '已登录' }, { value: false, label: '未登录' }]
      },
      {
        key: 'REGION_CODE',
        label: '省级地域',
        type: 'string',
        operators: ['IN'],
        options: [{ value: '310000', label: '上海' }, { value: '110000', label: '北京' }]
      },
      {
        key: 'AB_BUCKET',
        label: 'AB 分桶（0..9）',
        type: 'integer',
        operators: ['IN'],
        options: []
      }
    ]
  })
  assert.deepEqual(real.conditionDimensions.map(dim => dim.key), ['APP_VERSION', 'LOGIN', 'REGION_CODE', 'AB_BUCKET'])
  assert.equal(real.conditionDimensions[0].label, '应用版本')
  assert.deepEqual(real.conditionDimensions[0].operators, ['EQ', 'IN'])
  assert.deepEqual(real.conditionDimensions[1].options.map(option => option.value), ['true', 'false'])
  assert.equal(real.conditionDimensions[1].options[0].label, '已登录')
  assert.deepEqual(real.conditionDimensions[2].options.map(option => option.value), ['310000', '110000'])
  assert.equal(real.conditionDimensions[3].options.length, 10)
  assert.equal(real.conditionDimensions[3].options[9].value, '9')
  assert.deepEqual(real.regionCodes, ['310000', '110000'])
  assert.equal(real.targetingBucketCount, 10)
  assert.deepEqual(real.conditionOperators, ['EQ', 'IN'])

  const appDim = findDimension(real, 'appVersion')
  assert.equal(appDim.key, 'APP_VERSION')
  assert.deepEqual(allowedOperatorsForDimension(appDim, real), ['EQ', 'IN'])
})

test('条件归一：历史 camelCase 维度映射 canonical 大写枚举，值保持字符串数组', () => {
  assert.equal(canonicalDimensionKey('appVersion'), 'APP_VERSION')
  assert.equal(canonicalDimensionKey('channel'), 'CHANNEL')
  assert.equal(canonicalDimensionKey('loginState'), 'LOGIN')
  assert.equal(canonicalDimensionKey('ownerBound'), 'OWNER_BOUND')
  assert.equal(canonicalDimensionKey('vehicleModel'), 'VEHICLE_MODEL')
  assert.equal(canonicalDimensionKey('regionCode'), 'REGION_CODE')
  assert.equal(canonicalDimensionKey('abBucket'), 'AB_BUCKET')
  assert.equal(canonicalDimensionKey('APP_VERSION'), 'APP_VERSION')

  assert.deepEqual(normalizeConditions(null, metadata), [])
  assert.deepEqual(normalizeConditions([
    { dimension: 'loginState', operator: 'in', values: ['true'] }
  ], metadata), [
    { dimension: 'LOGIN', operator: 'IN', values: ['true'] }
  ])
  assert.deepEqual(normalizeConditions({ conditions: [{ key: 'channel', op: 'IN', value: 'APP' }] }, metadata), [
    { dimension: 'CHANNEL', operator: 'IN', values: ['APP'] }
  ])
  assert.deepEqual(normalizeConditions({ all: [{ dimension: 'regionCode', operator: 'IN', values: ['310000'] }] }, metadata), [
    { dimension: 'REGION_CODE', operator: 'IN', values: ['310000'] }
  ])
  const mapRules = normalizeConditions({
    channel: 'APP',
    loginState: 'true',
    ownerBound: false,
    abBucket: ['0', '12']
  }, metadata)
  assert.deepEqual(mapRules.map(rule => rule.dimension), ['CHANNEL', 'LOGIN', 'OWNER_BOUND', 'AB_BUCKET'])
  assert.deepEqual(mapRules[0], { dimension: 'CHANNEL', operator: 'EQ', values: ['APP'] })
  assert.deepEqual(mapRules[1], { dimension: 'LOGIN', operator: 'EQ', values: ['true'] })
  assert.deepEqual(mapRules[2], { dimension: 'OWNER_BOUND', operator: 'EQ', values: ['false'] })
  assert.deepEqual(mapRules[3], { dimension: 'AB_BUCKET', operator: 'IN', values: ['0', '12'] })
  assert.deepEqual(conditionsToPayload([
    { dimension: 'regionCode', operator: 'in', values: [' 310000 '] },
    { dimension: 'loginState', operator: 'EQ', values: [true] }
  ]), [
    { dimension: 'REGION_CODE', operator: 'IN', values: ['310000'] },
    { dimension: 'LOGIN', operator: 'EQ', values: ['true'] }
  ])
})

test('条件求值：canonical 上下文 EQ/NE/IN/NOT_IN 覆盖全部维度', () => {
  const conditions = [
    { dimension: 'APP_VERSION', operator: 'EQ', values: ['5.2.0'] },
    { dimension: 'CHANNEL', operator: 'IN', values: ['APP', 'H5'] },
    { dimension: 'LOGIN', operator: 'EQ', values: ['true'] },
    { dimension: 'OWNER_BOUND', operator: 'NE', values: ['false'] },
    { dimension: 'VEHICLE_MODEL', operator: 'NOT_IN', values: ['OLD_MODEL'] },
    { dimension: 'REGION_CODE', operator: 'IN', values: ['310000'] },
    { dimension: 'AB_BUCKET', operator: 'IN', values: ['0', '12'] }
  ]
  const context = {
    APP_VERSION: '5.2.0',
    CHANNEL: 'H5',
    LOGIN: 'true',
    OWNER_BOUND: 'true',
    VEHICLE_MODEL: 'NEW_MODEL',
    REGION_CODE: '310000',
    AB_BUCKET: '12'
  }
  assert.equal(evaluateConditions(conditions, context, metadata), true)
  assert.equal(evaluateConditions(conditions, { ...context, APP_VERSION: '5.2.1' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, CHANNEL: 'MINI' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, LOGIN: 'false' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, OWNER_BOUND: 'false' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, VEHICLE_MODEL: 'OLD_MODEL' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, REGION_CODE: '110000' }, metadata), false)
  assert.equal(evaluateConditions(conditions, { ...context, AB_BUCKET: '13' }, metadata), false)
  assert.equal(evaluateConditions([
    { dimension: 'LOGIN', operator: 'EQ', values: ['true'] }
  ], { LOGIN: true }, metadata), true)
  assert.equal(evaluateConditions([
    { dimension: 'OWNER_BOUND', operator: 'EQ', values: ['false'] }
  ], { OWNER_BOUND: false }, metadata), true)
  assert.equal(evaluateConditions([
    { dimension: 'AB_BUCKET', operator: 'EQ', values: ['0'] }
  ], { AB_BUCKET: 0 }, metadata), true)
})

test('条件求值：无上下文/缺维度 fail-closed，空条件为默认兜底恒命中', () => {
  assert.equal(evaluateConditions([], {}, metadata), true)
  const rule = [{ dimension: 'LOGIN', operator: 'IN', values: ['true'] }]
  assert.equal(evaluateConditions(rule, {}, metadata), false)
  assert.equal(evaluateConditions(rule, { LOGIN: '' }, metadata), false)
  assert.equal(evaluateConditions(rule, null, metadata), false)
  assert.equal(evaluateConditions(rule, { LOGIN: 'true' }, metadata), true)
  const legacyRule = [{ dimension: 'loginState', operator: 'IN', values: ['true'] }]
  assert.equal(evaluateConditions(legacyRule, { LOGIN: 'true' }, metadata), true)
})

test('条件校验：仅 EQ/NE/IN/NOT_IN；LOGIN/OWNER_BOUND 仅 true/false；regionCodes 白名单；AB 分桶范围', () => {
  const real = normalizeServiceMetadata({
    regionCodes: ['310000'],
    constraints: { targetingBucketCount: 10 }
  })
  assert.deepEqual(validateConditions([
    { dimension: 'LOGIN', operator: 'IN', values: ['true'] },
    { dimension: 'OWNER_BOUND', operator: 'EQ', values: ['false'] },
    { dimension: 'REGION_CODE', operator: 'IN', values: ['310000'] },
    { dimension: 'AB_BUCKET', operator: 'IN', values: ['0', '9'] },
    { dimension: 'APP_VERSION', operator: 'EQ', values: ['5.2.0'] },
    { dimension: 'CHANNEL', operator: 'IN', values: ['APP'] },
    { dimension: 'VEHICLE_MODEL', operator: 'NE', values: ['ES6'] }
  ], real), [])

  const unsupportedOps = ['GTE', 'LTE', 'GT', 'LT', 'BETWEEN']
  unsupportedOps.forEach(operator => {
    const result = validateConditions([
      { dimension: 'APP_VERSION', operator: operator, values: ['5.2.0'] }
    ], metadata)
    assert.equal(result.length, 1, operator + ' 应被拒绝')
    assert.match(result[0].message, /仅支持运算符/)
  })
  assert.equal(validateConditions([{ dimension: 'LOGIN', operator: 'IN', values: ['LOGGED_IN'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'OWNER_BOUND', operator: 'EQ', values: ['OWNER'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'LOGIN', operator: 'EQ', values: ['true', 'false'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'REGION_CODE', operator: 'IN', values: ['110000'] }], real).length, 1)
  assert.match(validateConditions([{ dimension: 'REGION_CODE', operator: 'IN', values: ['110000'] }], real)[0].message, /白名单/)
  assert.equal(validateConditions([{ dimension: 'AB_BUCKET', operator: 'EQ', values: ['10'] }], real).length, 1)
  assert.equal(validateConditions([{ dimension: 'AB_BUCKET', operator: 'EQ', values: ['-1'] }], real).length, 1)
  assert.equal(validateConditions([{ dimension: 'AB_BUCKET', operator: 'EQ', values: ['1.5'] }], real).length, 1)
  assert.equal(validateConditions([{ dimension: 'AB_BUCKET', operator: 'EQ', values: ['abc'] }], real).length, 1)
  assert.equal(validateConditions([{ dimension: 'UNKNOWN_DIM', operator: 'IN', values: ['x'] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'CHANNEL', operator: 'IN', values: [] }], metadata).length, 1)
  assert.equal(validateConditions([{ dimension: 'CHANNEL', operator: 'IN', values: [''] }], metadata).length, 1)

  const narrowed = normalizeServiceMetadata({
    conditionOperators: ['EQ', 'IN'],
    conditionDimensions: [{ key: 'CHANNEL', label: '渠道', operators: ['IN'], options: ['APP'] }]
  })
  assert.equal(validateConditions([{ dimension: 'CHANNEL', operator: 'EQ', values: ['APP'] }], narrowed).length, 1)
  assert.equal(validateConditions([{ dimension: 'CHANNEL', operator: 'IN', values: ['APP'] }], narrowed).length, 0)
})

test('命中预览：canonical 上下文按页面/组件/条目条件过滤，未知组件降级', () => {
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
            entryKey: 'pick_up_and_drop_off',
            titleKey: 'pick_up_and_drop_off',
            conditions: [{ dimension: 'LOGIN', operator: 'IN', values: ['true'] }]
          }
        ]
      },
      {
        componentId: 'sc_2',
        type: 'SERVICE_BANNER',
        conditions: [{ dimension: 'CHANNEL', operator: 'IN', values: ['APP'] }],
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

  const loggedInApp = applyTargetingPreview(draft, { LOGIN: 'true', CHANNEL: 'APP' }, metadata)
  assert.equal(loggedInApp.hiddenComponentCount, 0)
  assert.equal(loggedInApp.hiddenItemCount, 0)
  assert.deepEqual(loggedInApp.components[0].items.map(item => item.entryKey),
    ['roadside_assistance', 'pick_up_and_drop_off'])
  assert.equal(loggedInApp.components.length, 4)

  const ignored = applyTargetingPreview(draft, {}, metadata, { ignoreConditions: true })
  assert.equal(ignored.components[0].items.length, 2)
  assert.equal(ignored.components[1].visible, true)
})

test('命中预览：页面级定向未命中回退默认版本（不展示定向草稿）', () => {
  const draft = {
    targeting: [{ dimension: 'AB_BUCKET', operator: 'EQ', values: ['12'] }],
    components: [
      { type: 'SERVICE_GRID', items: [{ entryKey: 'roadside_assistance', conditions: [] }] }
    ]
  }
  const miss = applyTargetingPreview(draft, { AB_BUCKET: '50' }, metadata)
  assert.equal(miss.targetingHit, false)
  assert.equal(miss.fallbackToDefault, true)
  assert.deepEqual(miss.components, [])
  const hit = applyTargetingPreview(draft, { AB_BUCKET: '12' }, metadata)
  assert.equal(hit.targetingHit, true)
  assert.equal(hit.components.length, 1)
})

test('条件摘要与预览上下文 canonical 构建', () => {
  assert.equal(conditionsSummary([], metadata), '默认（无条件）')
  assert.equal(conditionsSummary([
    { dimension: 'LOGIN', operator: 'EQ', values: ['true'] },
    { dimension: 'APP_VERSION', operator: 'IN', values: ['5.2.0', '5.3.0'] }
  ], metadata), '登录态 等于 已登录；App 版本 属于任一 5.2.0、5.3.0')

  assert.deepEqual(buildPreviewContext({
    appVersion: ' 5.2.0 ',
    channel: ['APP', 'H5'],
    loginState: 'true',
    ownerBound: false,
    regionCode: '310000',
    abBucket: 12,
    unknownKey: 'ignored?'
  }), {
    APP_VERSION: '5.2.0',
    CHANNEL: ['APP', 'H5'],
    LOGIN: 'true',
    OWNER_BOUND: 'false',
    REGION_CODE: '310000',
    AB_BUCKET: '12',
    unknownKey: 'ignored?'
  })
  const emptyRule = createEmptyConditionRule(metadata)
  assert.equal(emptyRule.dimension, 'APP_VERSION')
  assert.deepEqual(emptyRule.values, [])
  assert.equal(CANONICAL_CONDITION_OPERATORS.includes(emptyRule.operator), true)
})
