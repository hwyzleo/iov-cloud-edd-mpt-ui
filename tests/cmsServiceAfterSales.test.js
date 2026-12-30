const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  normalizeServiceMetadata,
  componentTypeLabel
} = require('../src/utils/cms/serviceMetadata')
const {
  normalizeDraftPage,
  normalizeComponent,
  createEmptyComponent,
  buildServiceDraftPayload,
  validateServiceDraft,
  isKnownServiceComponentType,
  componentSummary,
  moveComponent,
  moveComponentTo
} = require('../src/utils/cms/servicePage')
const { applyTargetingPreview } = require('../src/utils/cms/serviceConditions')
const {
  SERVICE_AFTER_SALES_TYPE,
  AFTER_SALES_TITLE_KEY,
  AFTER_SALES_DEFAULT_TITLE_KEY,
  AFTER_SALES_FIXED_TEXT_KEYS,
  AFTER_SALES_FIXED_COPY_KEYS,
  AFTER_SALES_COPY_KEYS,
  AFTER_SALES_TARGET_FIELDS,
  AFTER_SALES_TARGET_TYPES,
  AFTER_SALES_RADIUS_FALLBACK,
  resolveAfterSalesCopyText,
  resolveAfterSalesTitle,
  afterSalesTitleOptionLabel,
  resolveAfterSalesTitleKeys,
  resolveAfterSalesTitleOptions,
  resolveDefaultAfterSalesTitleKey,
  resolveNewAfterSalesTitleKey,
  validateAfterSalesTitleKey,
  serializeAfterSalesTitleKey,
  resolveAfterSalesRadiusConstraints,
  resolveAfterSalesTargetTypes,
  resolveAfterSalesFixedTextKeys,
  validateAfterSalesImageUrl,
  validateAfterSalesVisible,
  validateAfterSalesRadiusMeters,
  validateAfterSalesTarget,
  collectAfterSalesConfigErrors,
  resolveAfterSalesConfigSummary,
  formatAfterSalesRadius,
  normalizeAfterSalesMetadata
} = require('../src/utils/cms/serviceAfterSales')

const root = path.join(__dirname, '..')
const pageSource = fs.readFileSync(path.join(root, 'src/views/cms/service/index.vue'), 'utf8')
const previewSource = fs.readFileSync(
  path.join(root, 'src/views/cms/service/components/ServicePhonePreview.vue'), 'utf8'
)
const imageUploadSource = fs.readFileSync(
  path.join(root, 'src/views/cms/service/components/ServiceImageUrlField.vue'), 'utf8'
)
const exploreApiSource = fs.readFileSync(path.join(root, 'src/api/cms/explore.js'), 'utf8')
const afterSalesSource = fs.readFileSync(path.join(root, 'src/utils/cms/serviceAfterSales.js'), 'utf8')

const VALID_IMAGE = 'https://cdn.example.com/after-sales.png'
const VALID_H5 = 'https://h5.example.com/after-sales'
const AFTER_SALES_ROUTES = [
  { code: 'service.aftersales.store', paramKeys: ['dealershipCode'] },
  { code: 'service.aftersales.storeList', paramKeys: ['dealershipCode'] },
  { code: 'service.aftersales.booking', paramKeys: ['dealershipCode'] }
]

function afterSalesMetadata(overrides) {
  const base = {
    componentTypes: ['SERVICE_GRID', 'SERVICE_AFTER_SALES'],
    allowedH5Origins: ['h5.example.com'],
    allowedAssetHosts: ['cdn.example.com'],
    nativeRoutes: AFTER_SALES_ROUTES,
    nativeParamKeys: ['dealershipCode'],
    constraints: {
      afterSalesRadiusMeters: { min: 100, max: 50000, default: 5000 },
      afterSalesTargetTypes: ['NATIVE', 'H5', 'NONE'],
      afterSalesTitleKeys: ['service_after_sales_title']
    },
    afterSalesFixedTextKeys: AFTER_SALES_FIXED_TEXT_KEYS.slice()
  }
  const merged = Object.assign({}, base, overrides || {})
  merged.constraints = Object.assign({}, base.constraints, (overrides && overrides.constraints) || {})
  return normalizeServiceMetadata(merged)
}

function fallbackGrid() {
  return {
    componentId: 'sc_grid',
    type: 'SERVICE_GRID',
    sortNo: 10,
    titleKey: 'service_convenient_title',
    columns: 4,
    style: 'GRID',
    items: [
      {
        itemId: 'si_fallback',
        entryKey: 'roadside_assistance',
        titleKey: 'service_roadside_assistance',
        sortNo: 10,
        icon: { kind: 'RESOURCE_KEY', value: 'service_roadside_assistance' },
        target: { type: 'NONE' }
      }
    ]
  }
}

function afterSalesRaw(overrides) {
  return Object.assign({
    componentId: 'sc_after_sales',
    type: SERVICE_AFTER_SALES_TYPE,
    sortNo: 20,
    imageUrl: VALID_IMAGE,
    visible: true,
    radiusMeters: 5000,
    imageTarget: { type: 'NONE' },
    storeTarget: { type: 'NONE' },
    bookingTarget: { type: 'NONE' },
    moreTarget: { type: 'NONE' }
  }, overrides || {})
}

function afterSalesDraft(overrides, metadata) {
  const meta = metadata || afterSalesMetadata()
  return normalizeDraftPage({
    pageId: 'sp_after_sales',
    lockVersion: 1,
    components: [fallbackGrid(), afterSalesRaw(overrides)]
  }, meta)
}

function rawDraftWithAfterSales(component, metadata) {
  const meta = metadata || afterSalesMetadata()
  const grid = normalizeDraftPage({ components: [fallbackGrid()] }, meta).components[0]
  return {
    lockVersion: 1,
    targeting: [],
    components: [grid, component]
  }
}

test('售后 metadata：类型/标签/约束/目标类型/固定文案 key 安全回退与后端优先', () => {
  const fallback = normalizeServiceMetadata(null)
  assert.equal(isKnownServiceComponentType(SERVICE_AFTER_SALES_TYPE), true)
  assert.equal(componentTypeLabel(SERVICE_AFTER_SALES_TYPE, fallback), '售后服务组件')
  assert.deepEqual(fallback.afterSalesRadiusMeters, { min: 100, max: 50000, default: 5000 })
  assert.deepEqual(fallback.afterSalesTargetTypes, ['NATIVE', 'H5', 'NONE'])
  assert.deepEqual(fallback.afterSalesFixedTextKeys, AFTER_SALES_FIXED_TEXT_KEYS)
  assert.equal(fallback.afterSalesFixedTextKeys.length, 10)
  // afterSalesTitleKeys 缺失安全回退为空数组（不硬编码选项列表）
  assert.deepEqual(fallback.afterSalesTitleKeys, [])
  assert.deepEqual(resolveAfterSalesTitleKeys(null), [])
  assert.deepEqual(resolveAfterSalesTitleOptions(null, 'zh-CN'), [])
  assert.equal(AFTER_SALES_TITLE_KEY, 'service_after_sales_title')
  assert.equal(AFTER_SALES_DEFAULT_TITLE_KEY, AFTER_SALES_TITLE_KEY)
  assert.deepEqual(AFTER_SALES_RADIUS_FALLBACK, { min: 100, max: 50000, default: 5000 })
  assert.deepEqual(AFTER_SALES_TARGET_TYPES, ['NATIVE', 'H5', 'NONE'])
  assert.deepEqual(resolveAfterSalesRadiusConstraints(null), { min: 100, max: 50000, default: 5000 })
  assert.deepEqual(resolveAfterSalesTargetTypes(null), ['NATIVE', 'H5', 'NONE'])
  assert.deepEqual(resolveAfterSalesFixedTextKeys(null), AFTER_SALES_FIXED_TEXT_KEYS)

  const custom = normalizeServiceMetadata({
    componentTypes: ['SERVICE_GRID', 'SERVICE_AFTER_SALES'],
    allowedAssetHosts: ['cdn.example.com'],
    constraints: {
      afterSalesRadiusMeters: { min: 200, max: 10000, default: 3000 },
      afterSalesTargetTypes: ['H5', 'NONE'],
      afterSalesTitleKeys: ['service_after_sales_title', 'custom_after_sales_title', 'service_after_sales_title', '']
    },
    afterSalesFixedTextKeys: ['service_after_sales_empty', 'not_a_real_key']
  })
  assert.deepEqual(custom.componentTypes, ['SERVICE_GRID', 'SERVICE_AFTER_SALES'])
  assert.equal(custom.componentTypeLabels.SERVICE_AFTER_SALES, '售后服务组件')
  assert.deepEqual(custom.afterSalesRadiusMeters, { min: 200, max: 10000, default: 3000 })
  assert.deepEqual(custom.afterSalesTargetTypes, ['H5', 'NONE'])
  assert.deepEqual(custom.afterSalesFixedTextKeys, ['service_after_sales_empty'])
  assert.deepEqual(custom.afterSalesTitleKeys, ['service_after_sales_title', 'custom_after_sales_title'])
  assert.deepEqual(resolveAfterSalesRadiusConstraints(custom), { min: 200, max: 10000, default: 3000 })
  assert.deepEqual(resolveAfterSalesTargetTypes(custom), ['H5', 'NONE'])
  assert.deepEqual(afterSalesMetadata().afterSalesTitleKeys, ['service_after_sales_title'])

  const rawConstraintsOnly = normalizeServiceMetadata({
    componentTypes: ['SERVICE_GRID', 'SERVICE_AFTER_SALES'],
    constraints: { afterSalesTitleKeys: ['service_after_sales_title', 'legacy_title'] }
  })
  assert.deepEqual(rawConstraintsOnly.afterSalesTitleKeys, ['service_after_sales_title', 'legacy_title'])

  const invalidTypes = normalizeAfterSalesMetadata({
    constraints: { afterSalesTargetTypes: ['EMAIL', 'H5'] }
  })
  assert.deepEqual(invalidTypes.afterSalesTargetTypes, ['H5'])
  const allInvalid = normalizeAfterSalesMetadata({
    afterSalesFixedTextKeys: ['service_energy_more', 'unknown_key']
  })
  assert.deepEqual(allInvalid.afterSalesFixedTextKeys, AFTER_SALES_FIXED_TEXT_KEYS)
  // 原有 energy 回退不回归
  assert.deepEqual(fallback.energyRadiusMeters, { min: 100, max: 50000, default: 5000 })
  assert.deepEqual(fallback.energySourceScopes, ['ALL', 'REAL', 'SIMULATED'])
  assert.equal(fallback.energyOnlyAvailableDefault, false)
  // 默认组件类型列表保持既有三类，不预置售后组件
  assert.deepEqual(fallback.componentTypes, ['SERVICE_GRID', 'SERVICE_BANNER', 'SERVICE_NOTICE'])
})

test('售后组件回显：组件层/嵌套 config 兼容，默认值补齐，非法值不静默纠正', () => {
  const meta = afterSalesMetadata()
  const created = createEmptyComponent(SERVICE_AFTER_SALES_TYPE, meta)
  assert.equal(created.type, SERVICE_AFTER_SALES_TYPE)
  assert.equal(created.imageUrl, '')
  assert.equal(created.visible, true)
  assert.equal(created.radiusMeters, 5000)
  assert.equal(created.titleKey, 'service_after_sales_title')
  assert.deepEqual(created.items, [])
  assert.deepEqual(created.imageTarget, { type: 'NONE' })
  assert.deepEqual(created.storeTarget, { type: 'NONE' })
  assert.deepEqual(created.bookingTarget, { type: 'NONE' })
  assert.deepEqual(created.moreTarget, { type: 'NONE' })

  const flat = normalizeComponent(afterSalesRaw({
    visible: false,
    radiusMeters: 3000,
    imageTarget: { type: 'H5', url: VALID_H5 },
    storeTarget: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { dealershipCode: 'D001' }},
    items: [{ entryKey: 'illegal_item' }]
  }), meta)
  assert.equal(flat.visible, false)
  assert.equal(flat.radiusMeters, 3000)
  assert.deepEqual(flat.items, [])
  // 旧草稿缺少 titleKey 字段 → 默认首项/默认 key
  assert.equal(flat.titleKey, 'service_after_sales_title')
  assert.deepEqual(flat.imageTarget, { type: 'H5', url: VALID_H5 })
  assert.deepEqual(flat.storeTarget, {
    type: 'NATIVE', routeCode: 'service.aftersales.store', params: { dealershipCode: 'D001' }
  })
  assert.deepEqual(flat.bookingTarget, { type: 'NONE' })
  assert.deepEqual(flat.moreTarget, { type: 'NONE' })

  const nested = normalizeComponent({
    componentId: 'c_nested',
    type: SERVICE_AFTER_SALES_TYPE,
    sortNo: 30,
    config: {
      imageUrl: VALID_IMAGE,
      visible: false,
      radiusMeters: 2500,
      imageTarget: { type: 'H5', url: VALID_H5 },
      storeTarget: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { dealershipCode: 'D002' }},
      bookingTarget: { type: 'NATIVE', routeCode: 'service.aftersales.booking', params: { dealershipCode: 'D002' }},
      moreTarget: { type: 'NONE' }
    },
    items: [{ entryKey: 'should_drop' }]
  }, meta)
  assert.equal(nested.imageUrl, VALID_IMAGE)
  assert.equal(nested.visible, false)
  assert.equal(nested.radiusMeters, 2500)
  assert.equal(nested.titleKey, 'service_after_sales_title')
  assert.deepEqual(nested.imageTarget, { type: 'H5', url: VALID_H5 })
  assert.deepEqual(nested.moreTarget, { type: 'NONE' })
  assert.deepEqual(nested.items, [])

  const defaults = normalizeComponent({ type: SERVICE_AFTER_SALES_TYPE }, meta)
  assert.equal(defaults.imageUrl, '')
  assert.equal(defaults.visible, true)
  assert.equal(defaults.radiusMeters, 5000)
  assert.equal(defaults.titleKey, 'service_after_sales_title')
  assert.deepEqual(defaults.imageTarget, { type: 'NONE' })
  assert.deepEqual(defaults.storeTarget, { type: 'NONE' })
  assert.deepEqual(defaults.bookingTarget, { type: 'NONE' })
  assert.deepEqual(defaults.moreTarget, { type: 'NONE' })

  const explicitNullTargets = normalizeComponent({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: VALID_IMAGE,
    imageTarget: null,
    storeTarget: null,
    bookingTarget: null,
    moreTarget: null
  }, meta)
  assert.deepEqual(explicitNullTargets.imageTarget, { type: 'NONE' })
  assert.deepEqual(explicitNullTargets.storeTarget, { type: 'NONE' })
  assert.deepEqual(explicitNullTargets.bookingTarget, { type: 'NONE' })
  assert.deepEqual(explicitNullTargets.moreTarget, { type: 'NONE' })

  ;[99, 50001, 5000.5, '', null].forEach(value => {
    const normalized = normalizeComponent({
      type: SERVICE_AFTER_SALES_TYPE,
      imageUrl: VALID_IMAGE,
      radiusMeters: value
    }, meta)
    assert.deepEqual(normalized.radiusMeters, value, '非法半径不应被静默纠正: ' + String(value))
  })
  const invalidVisible = normalizeComponent({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: VALID_IMAGE,
    visible: 'maybe'
  }, meta)
  assert.equal(invalidVisible.visible, 'maybe')
})

test('售后配置校验矩阵：imageUrl 缺省/非法/非 HTTPS/非白名单/带凭证', () => {
  const meta = afterSalesMetadata()
  assert.equal(validateServiceDraft(afterSalesDraft({ imageUrl: VALID_IMAGE }), meta).valid, true)
  ;[undefined, null, '', '   '].forEach(imageUrl => {
    const overrides = {}
    overrides.imageUrl = imageUrl
    const draft = afterSalesDraft(overrides)
    const result = validateServiceDraft(draft, meta)
    assert.equal(result.valid, false, 'imageUrl 缺失应失败: ' + String(imageUrl))
    assert.equal(result.errors.some(item => item.field === 'imageUrl'), true)
  })
  ;[
    'http://cdn.example.com/a.png',
    'https://evil.example.com/a.png',
    'https://user:pass@cdn.example.com/a.png',
    'cdn.example.com/a.png',
    'javascript:alert(1)'
  ].forEach(imageUrl => {
    const result = validateServiceDraft(afterSalesDraft({ imageUrl }), meta)
    assert.equal(result.valid, false, 'imageUrl 非法应失败: ' + imageUrl)
    assert.equal(result.errors.some(item => item.field === 'imageUrl'), true)
  })
  assert.equal(validateAfterSalesImageUrl(VALID_IMAGE, meta).valid, true)
  assert.equal(validateAfterSalesImageUrl('https://evil.example.com/a.png', meta).valid, false)
})

test('售后配置校验矩阵：visible 默认 true/布尔校验', () => {
  const meta = afterSalesMetadata()
  const missing = normalizeDraftPage({
    components: [fallbackGrid(), { type: SERVICE_AFTER_SALES_TYPE, imageUrl: VALID_IMAGE }]
  }, meta)
  assert.equal(missing.components[1].visible, true)
  assert.equal(validateServiceDraft(missing, meta).valid, true)
  assert.equal(validateServiceDraft(afterSalesDraft({ visible: false }), meta).valid, true)
  assert.equal(validateServiceDraft(afterSalesDraft({ visible: true }), meta).valid, true)
  ;['yes', 'true', 1, null].forEach(visible => {
    const result = validateServiceDraft(afterSalesDraft({ visible }), meta)
    assert.equal(result.valid, false, 'visible 非布尔应失败: ' + String(visible))
    assert.equal(result.errors.some(item => item.field === 'visible'), true)
  })
  assert.equal(validateAfterSalesVisible(undefined).valid, true)
  assert.equal(validateAfterSalesVisible(false).valid, true)
})

test('售后配置校验矩阵：radiusMeters 99/100/5000/50000/50001/非整数/空串/缺省', () => {
  const meta = afterSalesMetadata()
  const check = overrides => validateServiceDraft(afterSalesDraft(overrides), meta)
  ;[100, 5000, 50000, '100', '5000', '50000'].forEach(radiusMeters => {
    assert.equal(check({ radiusMeters }).valid, true, '半径合法: ' + String(radiusMeters))
  })
  ;[99, 50001, 5000.5, 100.2, '', '   ', 'abc', null, true, false].forEach(radiusMeters => {
    const result = check({ radiusMeters })
    assert.equal(result.valid, false, '半径非法: ' + String(radiusMeters))
    assert.equal(result.errors.some(item => item.field === 'radiusMeters'), true)
  })
  const missing = afterSalesDraft({ radiusMeters: undefined })
  assert.equal(missing.components[1].radiusMeters, 5000)
  assert.equal(validateServiceDraft(missing, meta).valid, true)
  const payload = buildServiceDraftPayload(missing, meta)
  assert.equal(payload.components[1].config.radiusMeters, 5000)

  const invalid = validateAfterSalesRadiusMeters(99, meta)
  assert.equal(invalid.valid, false)
  assert.match(invalid.message, /100~50000/)
  assert.match(invalid.message, /整数/)
  assert.equal(validateAfterSalesRadiusMeters(undefined, meta).normalized, 5000)

  const customMeta = afterSalesMetadata({
    constraints: { afterSalesRadiusMeters: { min: 200, max: 10000, default: 3000 }}
  })
  assert.equal(validateServiceDraft(afterSalesDraft({ radiusMeters: 200 }, customMeta), customMeta).valid, true)
  assert.equal(validateServiceDraft(afterSalesDraft({ radiusMeters: 199 }, customMeta), customMeta).valid, false)
  assert.equal(createEmptyComponent(SERVICE_AFTER_SALES_TYPE, customMeta).radiusMeters, 3000)
})

test('售后配置校验矩阵：四目标 NONE/H5/NATIVE 合法、非法、缺省归一与未知字段拒绝', () => {
  const meta = afterSalesMetadata()
  assert.equal(AFTER_SALES_TARGET_FIELDS.length, 4)
  assert.deepEqual(AFTER_SALES_TARGET_FIELDS.map(item => item.key), [
    'imageTarget', 'storeTarget', 'bookingTarget', 'moreTarget'
  ])
  const fields = AFTER_SALES_TARGET_FIELDS.map(item => item.key)

  fields.forEach(field => {
    assert.equal(validateServiceDraft(afterSalesDraft({ [field]: { type: 'NONE' }}), meta).valid, true)
    assert.equal(validateServiceDraft(afterSalesDraft({
      [field]: { type: 'H5', url: VALID_H5 + '/' + field }
    }), meta).valid, true)
    assert.equal(validateServiceDraft(afterSalesDraft({
      [field]: {
        type: 'NATIVE',
        routeCode: 'service.aftersales.store',
        params: { dealershipCode: 'D001' }
      }
    }), meta).valid, true)
    const missing = afterSalesDraft({ [field]: undefined })
    assert.deepEqual(missing.components[1][field], { type: 'NONE' })
    assert.equal(validateServiceDraft(missing, meta).valid, true)
    const nullTarget = afterSalesDraft({ [field]: null })
    assert.deepEqual(nullTarget.components[1][field], { type: 'NONE' })
    assert.equal(validateServiceDraft(nullTarget, meta).valid, true)

    const invalidCases = [
      { label: 'H5 缺失 url', target: { type: 'H5' }},
      { label: 'H5 非 HTTPS', target: { type: 'H5', url: 'http://h5.example.com/a' }},
      { label: 'H5 非白名单 origin', target: { type: 'H5', url: 'https://evil.example.com/a' }},
      { label: 'H5 多余字段', target: { type: 'H5', url: VALID_H5, routeCode: 'x' }},
      { label: 'NONE 多余字段', target: { type: 'NONE', url: VALID_H5 }},
      { label: 'NATIVE 缺失 routeCode', target: { type: 'NATIVE', params: { dealershipCode: 'D001' }}},
      { label: 'NATIVE 非白名单 routeCode', target: { type: 'NATIVE', routeCode: 'unknownRoute', params: { dealershipCode: 'D001' }}},
      { label: 'NATIVE 路由大小写不匹配', target: { type: 'NATIVE', routeCode: 'SERVICE.AFTERSALES.STORE', params: { dealershipCode: 'D001' }}},
      { label: 'NATIVE 非白名单参数键', target: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { evilKey: '1' }}},
      { label: 'NATIVE 参数键大小写不匹配', target: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { dealershipcode: 'D001' }}},
      { label: 'NATIVE 敏感参数', target: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { token: 'x' }}},
      { label: 'NATIVE 参数值超长', target: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { dealershipCode: 'x'.repeat(257) }}},
      { label: 'NATIVE 多余字段', target: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { dealershipCode: 'D001' }, url: VALID_H5 }},
      { label: '非法目标类型', target: { type: 'ARTICLE', url: VALID_H5 }}
    ]
    invalidCases.forEach(item => {
      const draft = afterSalesDraft({ [field]: item.target })
      const result = validateServiceDraft(draft, meta)
      assert.equal(result.valid, false, field + ' ' + item.label + ' 应校验失败')
      assert.equal(result.errors.some(error => error.field === field), true,
        field + ' ' + item.label + ' 应返回字段错误')
      const payload = buildServiceDraftPayload(draft, meta)
      if (item.target.type && ['H5', 'NATIVE'].includes(item.target.type)) {
        assert.equal(payload.components[1].config[field].type, item.target.type,
          '非法目标按原值上传以触发后端 105024')
      }
    })
  })

  const restrictedMeta = afterSalesMetadata({
    constraints: { afterSalesTargetTypes: ['H5', 'NONE'] }
  })
  const denied = validateServiceDraft(afterSalesDraft({
    imageTarget: { type: 'NATIVE', routeCode: 'service.aftersales.store', params: { dealershipCode: 'D001' }}
  }, restrictedMeta), restrictedMeta)
  assert.equal(denied.valid, false)
  assert.equal(denied.errors.some(error => error.field === 'imageTarget'), true)
  const targetResult = validateAfterSalesTarget('storeTarget', { type: 'H5' }, meta)
  assert.equal(targetResult.valid, false)
})

test('售后配置校验：items 非空拒绝，归一后恒为空，未知字段拒绝且 payload 剥离', () => {
  const meta = afterSalesMetadata()
  const raw = rawDraftWithAfterSales(afterSalesRaw({
    items: [{ entryKey: 'illegal_item' }],
    unknownField: 'x',
    config: {
      imageUrl: VALID_IMAGE,
      titleKey: 'not_allowed',
      sourceScope: 'ALL'
    },
    imageTarget: { type: 'NONE', extra: 'x' }
  }), meta)
  const rawResult = validateServiceDraft(raw, meta)
  assert.equal(rawResult.valid, false)
  assert.equal(rawResult.errors.some(item => item.field === 'items'), true)
  assert.equal(rawResult.errors.some(item => /unknownField/.test(item.message)), true)
  assert.equal(rawResult.errors.some(item => /titleKey/.test(item.message)), true)
  assert.equal(rawResult.errors.some(item => /sourceScope/.test(item.message)), true)
  assert.equal(rawResult.errors.some(item => /extra/.test(item.message)), true)
  const rawPayload = buildServiceDraftPayload(raw, meta)
  const rawPayloadComponent = rawPayload.components.find(item => item.type === SERVICE_AFTER_SALES_TYPE)
  assert.deepEqual(Object.keys(rawPayloadComponent).sort(), ['conditions', 'config', 'items', 'sortNo', 'type'])
  assert.deepEqual(Object.keys(rawPayloadComponent.config).sort(), [
    'bookingTarget', 'imageTarget', 'imageUrl', 'moreTarget', 'radiusMeters', 'storeTarget', 'titleKey', 'visible'
  ])
  assert.equal(rawPayloadComponent.config.titleKey, 'not_allowed')
  assert.deepEqual(rawPayloadComponent.items, [])

  const normalizedDraft = afterSalesDraft({
    items: [{ entryKey: 'illegal_item' }],
    unknownField: 'x',
    config: { imageUrl: VALID_IMAGE, titleKey: 'not_allowed' },
    storeTarget: { type: 'NONE', extra: 'x' }
  })
  assert.deepEqual(normalizedDraft.components[1].items, [])
  const normalizedResult = validateServiceDraft(normalizedDraft, meta)
  assert.equal(normalizedResult.valid, false)
  assert.equal(normalizedResult.errors.some(item => /unknownField/.test(item.message)), true)
  assert.equal(normalizedResult.errors.some(item => /titleKey/.test(item.message)), true)
  assert.equal(normalizedResult.errors.some(item => /extra/.test(item.message)), true)
  assert.equal(collectAfterSalesConfigErrors({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: VALID_IMAGE,
    items: [{ entryKey: 'x' }]
  }, meta).some(item => item.field === 'items'), true)
})

test('售后 payload 平铺 config 且 sortNo 在组件层；回显→保存回环一致', () => {
  const meta = afterSalesMetadata()
  const draft = afterSalesDraft({
    visible: false,
    radiusMeters: 3000,
    imageTarget: { type: 'H5', url: VALID_H5 },
    storeTarget: {
      type: 'NATIVE',
      routeCode: 'service.aftersales.store',
      params: { dealershipCode: 'D888' }
    },
    bookingTarget: {
      type: 'NATIVE',
      routeCode: 'service.aftersales.booking',
      params: { dealershipCode: 'D888' }
    },
    moreTarget: { type: 'NATIVE', routeCode: 'service.aftersales.storeList', params: { dealershipCode: 'D888' }}
  })
  assert.equal(validateServiceDraft(draft, meta).valid, true)
  const payload = buildServiceDraftPayload(draft, meta)
  assert.deepEqual(payload.components.map(item => item.type), ['SERVICE_GRID', 'SERVICE_AFTER_SALES'])
  assert.deepEqual(payload.components.map(item => item.sortNo), [10, 20])
  const afterSales = payload.components[1]
  assert.deepEqual(Object.keys(afterSales).sort(), ['conditions', 'config', 'items', 'sortNo', 'type'])
  assert.deepEqual(Object.keys(afterSales.config).sort(), [
    'bookingTarget', 'imageTarget', 'imageUrl', 'moreTarget', 'radiusMeters', 'storeTarget', 'titleKey', 'visible'
  ])
  assert.equal(Object.prototype.hasOwnProperty.call(afterSales.config, 'sortNo'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(afterSales.config, 'titleKey'), true)
  assert.equal(afterSales.config.titleKey, 'service_after_sales_title')
  assert.equal(Object.prototype.hasOwnProperty.call(afterSales.config, 'sourceScope'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(afterSales.config, 'onlyAvailable'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(afterSales.config, 'conditions'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(afterSales.config, 'targeting'), false)
  assert.equal(afterSales.sortNo, 20)
  assert.deepEqual(afterSales.items, [])
  assert.deepEqual(afterSales.config, {
    titleKey: 'service_after_sales_title',
    imageUrl: VALID_IMAGE,
    visible: false,
    radiusMeters: 3000,
    imageTarget: { type: 'H5', url: VALID_H5 },
    storeTarget: {
      type: 'NATIVE',
      routeCode: 'service.aftersales.store',
      params: { dealershipCode: 'D888' }
    },
    bookingTarget: {
      type: 'NATIVE',
      routeCode: 'service.aftersales.booking',
      params: { dealershipCode: 'D888' }
    },
    moreTarget: {
      type: 'NATIVE',
      routeCode: 'service.aftersales.storeList',
      params: { dealershipCode: 'D888' }
    }
  })

  const defaults = afterSalesDraft({
    imageUrl: VALID_IMAGE,
    visible: undefined,
    radiusMeters: undefined,
    imageTarget: undefined,
    storeTarget: null,
    bookingTarget: undefined,
    moreTarget: undefined
  })
  const defaultsPayload = buildServiceDraftPayload(defaults, meta)
  assert.deepEqual(defaultsPayload.components[1].config, {
    titleKey: 'service_after_sales_title',
    imageUrl: VALID_IMAGE,
    visible: true,
    radiusMeters: 5000,
    imageTarget: { type: 'NONE' },
    storeTarget: { type: 'NONE' },
    bookingTarget: { type: 'NONE' },
    moreTarget: { type: 'NONE' }
  })

  // 模拟后端草稿响应：config 嵌套 + 必要字段，回显归一后再序列化保持一致
  const serverResponse = {
    pageCode: 'SERVICE',
    pageId: 'sp_after_sales',
    lockVersion: 2,
    components: [
      {
        componentId: 'cms_grid',
        type: 'SERVICE_GRID',
        sortNo: 10,
        config: { titleKey: 'service_convenient_title', columns: 4, style: 'GRID' },
        conditions: [],
        contentHash: 'h_grid',
        items: [
          {
            itemId: 'cms_item',
            entryKey: 'roadside_assistance',
            titleKey: 'service_roadside_assistance',
            sortNo: 10,
            icon: { kind: 'RESOURCE_KEY', value: 'service_roadside_assistance' },
            target: { type: 'NONE' },
            conditions: []
          }
        ]
      },
      {
        componentId: 'cms_after_sales',
        type: SERVICE_AFTER_SALES_TYPE,
        sortNo: 20,
        config: afterSales.config,
        conditions: [],
        contentHash: 'h_after_sales',
        items: []
      }
    ]
  }
  const restored = normalizeDraftPage(serverResponse, meta)
  assert.equal(validateServiceDraft(restored, meta).valid, true)
  const restoredAfterSales = restored.components[1]
  assert.equal(restoredAfterSales.imageUrl, VALID_IMAGE)
  assert.equal(restoredAfterSales.visible, false)
  assert.equal(restoredAfterSales.radiusMeters, 3000)
  assert.deepEqual(restoredAfterSales.imageTarget, { type: 'H5', url: VALID_H5 })
  assert.deepEqual(restoredAfterSales.storeTarget, afterSales.config.storeTarget)
  assert.deepEqual(restoredAfterSales.bookingTarget, afterSales.config.bookingTarget)
  assert.deepEqual(restoredAfterSales.moreTarget, afterSales.config.moreTarget)
  assert.equal(restoredAfterSales.titleKey, 'service_after_sales_title')
  const rebuilt = buildServiceDraftPayload({ ...restored, lockVersion: 1 }, meta)
  assert.deepEqual(rebuilt.components[1], afterSales)

  // 排序移动后 payload sortNo 连续，仍在组件层
  const moved = moveComponent(draft.components, 1, -1)
  assert.deepEqual(moved.map(item => item.type), ['SERVICE_AFTER_SALES', 'SERVICE_GRID'])
  assert.deepEqual(moved.map(item => item.sortNo), [10, 20])
  const movedTo = moveComponentTo(moved, 0, 1)
  assert.deepEqual(movedTo.map(item => item.type), ['SERVICE_GRID', 'SERVICE_AFTER_SALES'])
  const movedPayload = buildServiceDraftPayload({ ...draft, components: moved }, meta)
  assert.equal(movedPayload.components[0].type, SERVICE_AFTER_SALES_TYPE)
  assert.equal(movedPayload.components[0].sortNo, 10)
  assert.equal(Object.prototype.hasOwnProperty.call(movedPayload.components[0].config, 'sortNo'), false)
})

test('售后预览：纯本地占位与配置摘要（标题/图片/半径/四目标），不发起请求', () => {
  const meta = afterSalesMetadata()
  const draft = afterSalesDraft({
    visible: true,
    radiusMeters: 3000,
    imageTarget: { type: 'H5', url: VALID_H5 },
    storeTarget: {
      type: 'NATIVE',
      routeCode: 'service.aftersales.store',
      params: { dealershipCode: 'D001' }
    },
    bookingTarget: { type: 'NONE' },
    moreTarget: {
      type: 'NATIVE',
      routeCode: 'service.aftersales.storeList',
      params: { dealershipCode: 'D001' }
    }
  })
  const preview = applyTargetingPreview(draft, {}, meta, { ignoreConditions: true })
  assert.equal(preview.targetingHit, true)
  const afterSales = preview.components.find(item => item.type === SERVICE_AFTER_SALES_TYPE)
  assert.ok(afterSales)
  assert.deepEqual(afterSales.items, [])
  assert.equal(afterSales.unsupported, undefined)
  assert.equal(afterSales.titleKey, 'service_after_sales_title')

  let fetchCalls = 0
  const originalFetch = global.fetch
  global.fetch = () => {
    fetchCalls += 1
    throw new Error('预览不应发起网络请求')
  }
  try {
    const summary = resolveAfterSalesConfigSummary(afterSales, 'zh-CN', meta)
    assert.equal(fetchCalls, 0)
    assert.equal(summary.showTitle, true)
    assert.equal(summary.titleKey, 'service_after_sales_title')
    assert.equal(summary.titleText, '售后服务')
    assert.equal(summary.placeholderText, '售后服务组件')
    assert.match(summary.placeholderHint, /不请求定位/)
    assert.equal(summary.imageValid, true)
    assert.equal(summary.imageUrl, VALID_IMAGE)
    assert.equal(summary.radiusMeters, 3000)
    assert.match(summary.radiusText, /3000/)
    assert.match(summary.radiusText, /3 km/)
    assert.equal(summary.targetSummaries.length, 4)
    const byKey = {}
    summary.targetSummaries.forEach(item => {
      byKey[item.key] = item
    })
    assert.equal(byKey.imageTarget.type, 'H5')
    assert.match(byKey.imageTarget.text, /H5/)
    assert.match(byKey.imageTarget.text, /https:\/\/h5\.example\.com\/after-sales/)
    assert.equal(byKey.storeTarget.type, 'NATIVE')
    assert.match(byKey.storeTarget.text, /NATIVE/)
    assert.match(byKey.storeTarget.text, /service\.aftersales\.store/)
    assert.match(byKey.storeTarget.text, /dealershipCode=D001/)
    assert.equal(byKey.bookingTarget.type, 'NONE')
    assert.match(byKey.bookingTarget.text, /不跳转/)
    assert.match(byKey.bookingTarget.text, /未配置/)
    assert.match(byKey.moreTarget.text, /service\.aftersales\.storeList/)

    const enSummary = resolveAfterSalesConfigSummary(afterSales, 'en-US', meta)
    assert.equal(enSummary.showTitle, true)
    assert.equal(enSummary.titleText, 'After-Sales Service')
    assert.equal(enSummary.placeholderText, 'After-Sales Service Component')
    assert.match(enSummary.radiusText, /3000 m/)
    assert.match(enSummary.summaryText, /Search radius/)
  } finally {
    global.fetch = originalFetch
  }

  const invalidImage = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: 'http://evil.example.com/a.png',
    radiusMeters: 5000
  }, 'zh-CN', meta)
  assert.equal(invalidImage.imageValid, false)
  assert.equal(invalidImage.imageUrl, '')
  assert.ok(invalidImage.imagePlaceholderText)
  assert.equal(invalidImage.imagePlaceholderText.includes('service_after_sales'), false)
  const invalidImageWithoutTitleKey = { ...invalidImage }
  delete invalidImageWithoutTitleKey.titleKey
  assert.equal(JSON.stringify(invalidImageWithoutTitleKey).includes('service_after_sales_'), false)
  assert.equal(invalidImage.showTitle, true)
  assert.equal(invalidImage.titleText, '售后服务')

  const missingImage = resolveAfterSalesConfigSummary({ type: SERVICE_AFTER_SALES_TYPE }, 'zh-CN')
  assert.equal(missingImage.imageValid, false)
  assert.equal(missingImage.radiusMeters, 5000)
  assert.equal(missingImage.targetSummaries.every(item => item.type === 'NONE'), true)

  const hidden = applyTargetingPreview(afterSalesDraft({ visible: false }), {}, meta, { ignoreConditions: true })
  assert.equal(hidden.components.some(item => item.type === SERVICE_AFTER_SALES_TYPE), false)
  assert.equal(hidden.hiddenComponentCount >= 1, true)

  const unknownDraft = {
    targeting: [],
    components: [
      fallbackGrid(),
      { componentId: 'sc_future', type: 'FUTURE_AFTER_SALES_EXT', sortNo: 30, config: { foo: 'bar' }}
    ]
  }
  const unknownPreview = applyTargetingPreview(unknownDraft, {}, meta)
  const unknown = unknownPreview.components.find(item => item.type === 'FUTURE_AFTER_SALES_EXT')
  assert.ok(unknown)
  assert.equal(unknown.unsupported, true)
  assert.equal(unknown.visible, false)
})

test('售后固定文案：10 个 service_after_sales_* key 中英齐全，缺失回退默认文案不暴露原始 key', () => {
  assert.equal(AFTER_SALES_FIXED_TEXT_KEYS.length, 10)
  assert.deepEqual(AFTER_SALES_FIXED_COPY_KEYS, AFTER_SALES_FIXED_TEXT_KEYS)
  assert.deepEqual(AFTER_SALES_COPY_KEYS, AFTER_SALES_FIXED_TEXT_KEYS)
  AFTER_SALES_FIXED_TEXT_KEYS.forEach(key => {
    assert.match(key, /^service_after_sales_/)
    const zh = resolveAfterSalesCopyText(key, 'zh-CN')
    const en = resolveAfterSalesCopyText(key, 'en-US')
    assert.ok(zh, '中文文案缺失: ' + key)
    assert.ok(en, '英文文案缺失: ' + key)
    assert.notEqual(zh, key)
    assert.notEqual(en, key)
  })
  assert.equal(resolveAfterSalesCopyText('service_after_sales_unknown', 'zh-CN').includes('unknown'), false)
  assert.ok(resolveAfterSalesCopyText('service_after_sales_unknown', 'en-US').length > 0)
  assert.equal(resolveAfterSalesCopyText('', 'zh-CN'), '')
  assert.equal(afterSalesSource.includes('service_energy_'), false)
  assert.equal(formatAfterSalesRadius(-1, 'zh-CN').includes('service_'), false)
})

test('售后组件编译摘要与源码接线：编辑器/上传/预览/无网络请求', () => {
  const meta = afterSalesMetadata()
  const summary = componentSummary(afterSalesRaw(), meta)
  assert.match(summary, /售后服务组件/)
  assert.match(summary, /半径/)

  assert.match(pageSource, /SERVICE_AFTER_SALES/)
  assert.match(pageSource, /metadata\.afterSalesRadiusMeters/)
  assert.match(pageSource, /metadata\.afterSalesTargetTypes/)
  assert.match(pageSource, /metadata\.imageAllowedHosts \|\| metadata\.allowedAssetHosts/)
  assert.match(pageSource, /ServiceImageUrlField/)
  assert.match(pageSource, /service-image-url-field/)
  assert.match(pageSource, /@input="setAfterSalesImageUrl\(ci, \$event\)"/)
  assert.match(pageSource, /afterSalesImageError/)
  assert.match(pageSource, /afterSalesVisibleError/)
  assert.match(pageSource, /afterSalesRadiusError/)
  assert.match(pageSource, /afterSalesTargetError/)
  assert.match(pageSource, /afterSalesTitleError/)
  assert.match(pageSource, /metadata\.afterSalesTitleKeys/)
  assert.match(pageSource, /afterSalesTitleLabel/)
  assert.match(pageSource, /setAfterSalesTitleKey/)
  assert.equal(pageSource.includes('service_after_sales_title'), false)
  assert.match(pageSource, /v-model="component\.imageUrl"/)
  assert.match(pageSource, /v-model="component\.visible"/)
  assert.match(pageSource, /v-model="component\.radiusMeters"/)
  assert.match(pageSource, /v-model="component\.imageTarget"/)
  assert.match(pageSource, /v-model="component\.storeTarget"/)
  assert.match(pageSource, /v-model="component\.bookingTarget"/)
  assert.match(pageSource, /v-model="component\.moreTarget"/)
  assert.match(pageSource, /component\.type !== 'SERVICE_NOTICE' && component\.type !== 'SERVICE_ENERGY' && component\.type !== 'SERVICE_AFTER_SALES'/)
  assert.match(pageSource, /售后服务组件为动态零条目组件/)
  assert.match(pageSource, /不支持条目编辑/)
  assert.equal(pageSource.includes('stationId 由端侧运行时附加/覆盖'), true) // 既有能源说明保持，不用于售后
  const afterSalesHintIndex = pageSource.indexOf('售后服务组件为动态零条目组件')
  const hintText = pageSource.slice(afterSalesHintIndex, afterSalesHintIndex + 400)
  assert.equal(hintText.includes('stationId'), false)

  assert.match(imageUploadSource, /generateExploreAsset/)
  assert.match(imageUploadSource, /completeExploreAsset/)
  assert.match(imageUploadSource, /@\/api\/cms\/explore/)
  assert.match(imageUploadSource, /this\.\$emit\('input', object\.accessUrl\)/)
  assert.match(imageUploadSource, /uploading/)
  assert.match(imageUploadSource, /:disabled="disabled \|\| uploading"/)
  assert.match(imageUploadSource, /allowedHosts/)
  assert.match(imageUploadSource, /msgError/)
  // 只回填 URL 字符串，不生成宽高/MIME/size 配置对象
  assert.equal(imageUploadSource.includes('width:'), false)
  assert.equal(imageUploadSource.includes('mime:'), false)
  assert.equal(imageUploadSource.includes('size: object'), false)
  assert.match(exploreApiSource, /BASE \+ '\/assets\/uploads'/)
  assert.match(exploreApiSource, /'\/assets\/uploads\/' \+ objectId \+ '\/complete'/)

  assert.match(previewSource, /SERVICE_AFTER_SALES/)
  assert.match(previewSource, /preview-after-sales/)
  assert.match(previewSource, /resolveAfterSalesConfigSummary/)
  assert.match(previewSource, /afterSalesSummary/)
  assert.match(previewSource, /componentTitle\(component\)/)
  assert.match(previewSource, /v-if="componentTitle\(component\)"/)
  assert.match(previewSource, /imageValid/)
  assert.match(previewSource, /targetSummaries/)
  assert.match(previewSource, /售后服务组件/)
  assert.match(previewSource, /不请求定位与门店数据/)
  assert.equal(previewSource.includes('@click'), false)
  assert.equal(previewSource.includes('@/api/'), false)
  assert.equal(previewSource.includes('window.location'), false)
  assert.equal(previewSource.includes('href='), false)
  assert.equal(previewSource.includes('station'), false)
  assert.equal(previewSource.includes('nearby'), false)
  assert.equal(/fetch\s*\(|axios/.test(previewSource), false)
})

test('售后标题文案 key：metadata 驱动下拉、新建默认、旧草稿兼容与校验矩阵', () => {
  const meta = afterSalesMetadata()
  assert.deepEqual(resolveAfterSalesTitleKeys(meta), ['service_after_sales_title'])
  assert.deepEqual(resolveAfterSalesTitleOptions(meta, 'zh-CN'), [
    { value: 'service_after_sales_title', label: '售后服务' }
  ])
  assert.deepEqual(resolveAfterSalesTitleOptions(meta, 'en-US'), [
    { value: 'service_after_sales_title', label: 'After-Sales Service' }
  ])
  assert.equal(resolveAfterSalesTitle('service_after_sales_title', 'zh-CN'), '售后服务')
  assert.equal(resolveAfterSalesTitle('service_after_sales_title', 'en-US'), 'After-Sales Service')
  assert.equal(resolveAfterSalesTitle('', 'zh-CN'), '')
  assert.equal(resolveAfterSalesTitle(undefined, 'zh-CN'), '售后服务')
  assert.equal(resolveAfterSalesTitle(null, 'en-US'), 'After-Sales Service')
  assert.equal(resolveAfterSalesTitle('unknown_title_key', 'zh-CN'), '售后服务')
  assert.equal(resolveAfterSalesTitle('unknown_title_key', 'en-US'), 'After-Sales Service')
  assert.equal(resolveAfterSalesTitle('unknown_title_key', 'zh-CN').includes('unknown_title_key'), false)
  assert.equal(afterSalesTitleOptionLabel('service_after_sales_title', 'zh-CN'), '售后服务')
  assert.equal(afterSalesTitleOptionLabel('service_after_sales_title', 'en-US'), 'After-Sales Service')
  assert.equal(afterSalesTitleOptionLabel('custom_title_key', 'zh-CN'), 'custom_title_key')

  // 选项完全由 metadata 驱动（含自定义 key），不硬编码
  const customMeta = afterSalesMetadata({
    constraints: { afterSalesTitleKeys: ['custom_title_a', 'service_after_sales_title'] }
  })
  assert.deepEqual(resolveAfterSalesTitleOptions(customMeta, 'zh-CN'), [
    { value: 'custom_title_a', label: 'custom_title_a' },
    { value: 'service_after_sales_title', label: '售后服务' }
  ])
  assert.equal(createEmptyComponent(SERVICE_AFTER_SALES_TYPE, customMeta).titleKey, 'custom_title_a')
  assert.equal(createEmptyComponent(SERVICE_AFTER_SALES_TYPE, meta).titleKey, 'service_after_sales_title')

  // metadata 缺失 titleKeys：安全回退空数组，下拉为空，新建默认 ""
  const noTitleMeta = afterSalesMetadata({ constraints: { afterSalesTitleKeys: undefined }})
  assert.deepEqual(noTitleMeta.afterSalesTitleKeys, [])
  assert.deepEqual(resolveAfterSalesTitleOptions(noTitleMeta, 'zh-CN'), [])
  assert.equal(createEmptyComponent(SERVICE_AFTER_SALES_TYPE, noTitleMeta).titleKey, '')
  assert.equal(resolveNewAfterSalesTitleKey(noTitleMeta), '')
  assert.equal(resolveDefaultAfterSalesTitleKey(noTitleMeta), 'service_after_sales_title')

  // 旧草稿缺字段（顶层/config 缺 titleKey 或 null）→ 默认 key；显式 "" → 保持 ""
  const missing = normalizeComponent({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: VALID_IMAGE
  }, meta)
  assert.equal(missing.titleKey, 'service_after_sales_title')
  const nullTitle = normalizeComponent({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: VALID_IMAGE,
    titleKey: null
  }, meta)
  assert.equal(nullTitle.titleKey, 'service_after_sales_title')
  const missingNested = normalizeComponent({
    type: SERVICE_AFTER_SALES_TYPE,
    sortNo: 10,
    config: { imageUrl: VALID_IMAGE }
  }, meta)
  assert.equal(missingNested.titleKey, 'service_after_sales_title')
  const explicitEmpty = normalizeComponent({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: VALID_IMAGE,
    titleKey: ''
  }, meta)
  assert.equal(explicitEmpty.titleKey, '')
  const explicitEmptyNested = normalizeComponent({
    type: SERVICE_AFTER_SALES_TYPE,
    sortNo: 10,
    config: { imageUrl: VALID_IMAGE, titleKey: '' }
  }, meta)
  assert.equal(explicitEmptyNested.titleKey, '')

  // 校验矩阵：允许 "" 或 metadata.afterSalesTitleKeys 中值；非法非空/非字符串阻止保存
  assert.equal(validateAfterSalesTitleKey('', meta).valid, true)
  assert.equal(validateAfterSalesTitleKey('', meta).normalized, '')
  assert.equal(validateAfterSalesTitleKey(undefined, meta).valid, true)
  assert.equal(validateAfterSalesTitleKey(undefined, meta).normalized, 'service_after_sales_title')
  assert.equal(validateAfterSalesTitleKey('service_after_sales_title', meta).valid, true)
  assert.equal(validateAfterSalesTitleKey('custom_title_a', customMeta).valid, true)
  assert.equal(validateAfterSalesTitleKey('service_after_sales_title', customMeta).valid, true)
  ;['other_title_key', 'service_after_sales_empty', ' service_after_sales_title_x ', 123, true, {}].forEach(value => {
    const result = validateAfterSalesTitleKey(value, meta)
    assert.equal(result.valid, false, '非法 titleKey 应失败: ' + String(value))
    assert.ok(result.message)
  })
  assert.equal(serializeAfterSalesTitleKey(undefined, meta), 'service_after_sales_title')
  assert.equal(serializeAfterSalesTitleKey('', meta), '')
  assert.equal(serializeAfterSalesTitleKey('service_after_sales_title', meta), 'service_after_sales_title')
  assert.equal(serializeAfterSalesTitleKey('not_allowed', meta), 'not_allowed')

  assert.equal(validateServiceDraft(afterSalesDraft({ titleKey: '' }), meta).valid, true)
  assert.equal(validateServiceDraft(afterSalesDraft({ titleKey: 'service_after_sales_title' }), meta).valid, true)
  ;['not_allowed', 'service_after_sales_empty', 123, true].forEach(titleKey => {
    const result = validateServiceDraft(afterSalesDraft({ titleKey }), meta)
    assert.equal(result.valid, false, '非法 titleKey 应阻止保存: ' + String(titleKey))
    assert.equal(result.errors.some(item => item.field === 'titleKey'), true)
  })
  const rawInvalid = rawDraftWithAfterSales({
    type: SERVICE_AFTER_SALES_TYPE,
    imageUrl: VALID_IMAGE,
    titleKey: 'not_allowed'
  }, meta)
  const rawInvalidResult = validateServiceDraft(rawInvalid, meta)
  assert.equal(rawInvalidResult.valid, false)
  assert.equal(rawInvalidResult.errors.some(item => item.field === 'titleKey'), true)
})

test('售后标题 key payload/回环：平铺 config.titleKey、旧草稿保存显式写入默认 key、显式空保持 ""', () => {
  const meta = afterSalesMetadata()

  // 旧草稿缺 titleKey：回显默认显示文案，保存 payload 显式写入默认 key，sortNo 仍在组件顶层
  const oldDraft = afterSalesDraft({})
  assert.equal(oldDraft.components[1].titleKey, 'service_after_sales_title')
  assert.equal(validateServiceDraft(oldDraft, meta).valid, true)
  const oldPayload = buildServiceDraftPayload(oldDraft, meta)
  assert.equal(oldPayload.components[1].config.titleKey, 'service_after_sales_title')
  assert.equal(Object.prototype.hasOwnProperty.call(oldPayload.components[1].config, 'sortNo'), false)
  assert.equal(oldPayload.components[1].sortNo, 20)

  // 显式清空：回显空、校验通过、payload 存 ""（不得省略字段）
  const emptyDraft = afterSalesDraft({ titleKey: '' })
  assert.equal(emptyDraft.components[1].titleKey, '')
  assert.equal(validateServiceDraft(emptyDraft, meta).valid, true)
  const emptyPayload = buildServiceDraftPayload(emptyDraft, meta)
  assert.equal(Object.prototype.hasOwnProperty.call(emptyPayload.components[1].config, 'titleKey'), true)
  assert.equal(emptyPayload.components[1].config.titleKey, '')

  // 显式空回环：后端 config.titleKey = "" 回显保持空，再保存仍为 ""
  const emptyServer = normalizeDraftPage({
    pageId: 'sp_after_sales',
    lockVersion: 2,
    components: [
      {
        componentId: 'cms_grid',
        type: 'SERVICE_GRID',
        sortNo: 10,
        config: { titleKey: 'service_convenient_title', columns: 4, style: 'GRID' },
        conditions: [],
        items: [
          {
            itemId: 'cms_item',
            entryKey: 'roadside_assistance',
            titleKey: 'service_roadside_assistance',
            sortNo: 10,
            icon: { kind: 'RESOURCE_KEY', value: 'service_roadside_assistance' },
            target: { type: 'NONE' },
            conditions: []
          }
        ]
      },
      {
        componentId: 'cms_after_sales',
        type: SERVICE_AFTER_SALES_TYPE,
        sortNo: 20,
        config: { ...emptyPayload.components[1].config, titleKey: '' },
        conditions: [],
        items: []
      }
    ]
  }, meta)
  assert.equal(emptyServer.components[1].titleKey, '')
  assert.equal(validateServiceDraft(emptyServer, meta).valid, true)
  assert.equal(buildServiceDraftPayload(emptyServer, meta).components[1].config.titleKey, '')

  // 旧发布版本 config 缺 titleKey：回显默认、保存写入默认 key
  const oldConfig = { ...emptyPayload.components[1].config }
  delete oldConfig.titleKey
  const restoredOld = normalizeDraftPage({
    pageId: 'sp_after_sales',
    lockVersion: 3,
    components: [
      {
        componentId: 'cms_after_sales',
        type: SERVICE_AFTER_SALES_TYPE,
        sortNo: 20,
        config: oldConfig,
        conditions: [],
        items: []
      }
    ]
  }, meta)
  assert.equal(restoredOld.components[0].titleKey, 'service_after_sales_title')
  assert.equal(validateServiceDraft(restoredOld, meta).errors.some(item => item.field === 'titleKey'), false)
  assert.equal(buildServiceDraftPayload(restoredOld, meta).components[0].config.titleKey, 'service_after_sales_title')
})

test('售后标题预览：合法 key/缺字段默认/显式空隐藏且不占标题行/缺文案回退默认不显示原始 key', () => {
  const meta = afterSalesMetadata()
  const componentTitle = source => source // 仅用于说明测试目标（模板 v-if 由源码测试断言）

  const valid = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    titleKey: 'service_after_sales_title',
    imageUrl: VALID_IMAGE
  }, 'zh-CN', meta)
  assert.equal(valid.showTitle, true)
  assert.equal(valid.titleText, '售后服务')
  assert.equal(valid.titleKey, 'service_after_sales_title')
  const validEn = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    titleKey: 'service_after_sales_title',
    imageUrl: VALID_IMAGE
  }, 'en-US', meta)
  assert.equal(validEn.showTitle, true)
  assert.equal(validEn.titleText, 'After-Sales Service')

  // 旧草稿 config 缺少 titleKey → 默认显示 service_after_sales_title 文案
  const missingTitle = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    config: { imageUrl: VALID_IMAGE }
  }, 'zh-CN', meta)
  assert.equal(missingTitle.showTitle, true)
  assert.equal(missingTitle.titleText, '售后服务')
  assert.equal(missingTitle.titleKey, 'service_after_sales_title')
  const missingTitleEn = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    config: { imageUrl: VALID_IMAGE }
  }, 'en-US', meta)
  assert.equal(missingTitleEn.showTitle, true)
  assert.equal(missingTitleEn.titleText, 'After-Sales Service')

  // 显式 titleKey === "" → 不显示标题行（showTitle=false/titleText 为空）
  const explicitEmpty = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    titleKey: '',
    imageUrl: VALID_IMAGE
  }, 'zh-CN', meta)
  assert.equal(explicitEmpty.showTitle, false)
  assert.equal(explicitEmpty.titleText, '')
  assert.equal(explicitEmpty.titleKey, '')
  const explicitEmptyNested = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    config: { titleKey: '', imageUrl: VALID_IMAGE }
  }, 'zh-CN', meta)
  assert.equal(explicitEmptyNested.showTitle, false)
  assert.equal(explicitEmptyNested.titleText, '')

  // 文案缺失回退默认文案，不显示原始 key
  const unknownTitle = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    titleKey: 'service_after_sales_unknown_title',
    imageUrl: VALID_IMAGE
  }, 'zh-CN', meta)
  assert.equal(unknownTitle.showTitle, true)
  assert.equal(unknownTitle.titleText, '售后服务')
  assert.equal(JSON.stringify(unknownTitle).includes('service_after_sales_unknown_title'), false)
  const invalidTypeTitle = resolveAfterSalesConfigSummary({
    type: SERVICE_AFTER_SALES_TYPE,
    titleKey: 123,
    imageUrl: VALID_IMAGE
  }, 'en-US', meta)
  assert.equal(invalidTypeTitle.showTitle, true)
  assert.equal(invalidTypeTitle.titleText, 'After-Sales Service')

  // 标题行由通用 v-if 控制：空标题不渲染 DOM 因而不占间距
  assert.match(previewSource, /v-if="componentTitle\(component\)" class="phone-component-title"/)
  assert.equal(componentTitle('售后服务'), '售后服务')
})

test('售后标题文案 key：service_after_sales_title 中英文案已加入解析且固定 10 key 不增删', () => {
  assert.equal(AFTER_SALES_FIXED_TEXT_KEYS.length, 10)
  assert.equal(AFTER_SALES_FIXED_TEXT_KEYS.includes('service_after_sales_title'), false)
  assert.equal(AFTER_SALES_COPY_KEYS.length, 10)
  assert.equal(resolveAfterSalesCopyText('service_after_sales_title', 'zh-CN'), '售后服务')
  assert.equal(resolveAfterSalesCopyText('service_after_sales_title', 'en-US'), 'After-Sales Service')
  assert.equal(AFTER_SALES_FIXED_TEXT_KEYS.every(key => key !== 'service_after_sales_title'), true)
})

