const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const { normalizeServiceMetadata } = require('../src/utils/cms/serviceMetadata')
const {
  normalizeDraftPage,
  normalizeComponent,
  createEmptyComponent,
  buildServiceDraftPayload,
  validateServiceDraft,
  moveComponent,
  moveComponentTo,
  componentSummary,
  isKnownServiceComponentType
} = require('../src/utils/cms/servicePage')
const { applyTargetingPreview } = require('../src/utils/cms/serviceConditions')
const {
  ENERGY_COPY_KEYS,
  ENERGY_FIXED_COPY_KEYS,
  resolveEnergyTitle,
  resolveEnergyCopyText,
  resolveEnergyConfigSummary,
  energySourceScopeLabel,
  validateEnergyRadiusMeters,
  validateEnergySourceScope,
  validateEnergyTitleKey,
  collectEnergyConfigErrors,
  resolveEnergyRadiusConstraints,
  resolveEnergyTargetTypes,
  normalizeEnergyTarget,
  energyTargetToPayload,
  validateEnergyTarget,
  ENERGY_TARGET_FIELDS,
  ENERGY_TARGET_TYPES
} = require('../src/utils/cms/serviceEnergy')

const root = path.join(__dirname, '..')
const pageSource = fs.readFileSync(path.join(root, 'src/views/cms/service/index.vue'), 'utf8')
const previewSource = fs.readFileSync(
  path.join(root, 'src/views/cms/service/components/ServicePhonePreview.vue'), 'utf8'
)
const targetEditorSource = fs.readFileSync(
  path.join(root, 'src/views/cms/service/components/ServiceTargetEditor.vue'), 'utf8'
)

function fallbackGrid(titleKey) {
  return {
    componentId: 'sc_grid',
    type: 'SERVICE_GRID',
    sortNo: 10,
    titleKey: titleKey || 'service_convenient_title',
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

function energyRaw(overrides) {
  return Object.assign({
    componentId: 'sc_energy',
    type: 'SERVICE_ENERGY',
    sortNo: 20,
    titleKey: 'service_energy_title',
    visible: true,
    radiusMeters: 5000,
    onlyAvailable: false,
    sourceScope: 'ALL'
  }, overrides || {})
}

function energyDraft(overrides, metadata, gridTitleKey) {
  return normalizeDraftPage({
    pageId: 'sp_energy',
    lockVersion: 1,
    components: [fallbackGrid(gridTitleKey), energyRaw(overrides)]
  }, metadata || normalizeServiceMetadata(null))
}

function energyTargetMetadata(extraConstraints) {
  return normalizeServiceMetadata({
    componentTypes: ['SERVICE_GRID', 'SERVICE_ENERGY'],
    allowedH5Origins: ['https://h5.example.com'],
    nativeRoutes: [{ code: 'energyStation', paramKeys: ['stationId', 'source', 'mapMode'] }],
    nativeParamKeys: ['stationId', 'source', 'mapMode'],
    constraints: Object.assign({
      energyTargetTypes: ['NATIVE', 'H5', 'NONE']
    }, extraConstraints || {})
  })
}

function rawDraftWithEnergy(energyComponent, metadata) {
  const grid = normalizeDraftPage({ components: [fallbackGrid()] }, metadata).components[0]
  return {
    lockVersion: 1,
    targeting: [],
    components: [grid, energyComponent]
  }
}

test('能源 metadata：后端约束优先，缺省安全回退 100/50000/5000、ALL/REAL/SIMULATED、false、service_energy_title', () => {
  const fallback = normalizeServiceMetadata(null)
  assert.deepEqual(fallback.energyRadiusMeters, { min: 100, max: 50000, default: 5000 })
  assert.deepEqual(fallback.energySourceScopes, ['ALL', 'REAL', 'SIMULATED'])
  assert.equal(fallback.energyOnlyAvailableDefault, false)
  assert.deepEqual(fallback.energyTitleKeys, ['service_energy_title'])
  assert.deepEqual(fallback.energyTargetTypes, ['NATIVE', 'H5', 'NONE'])
  assert.deepEqual(ENERGY_TARGET_TYPES, ['NATIVE', 'H5', 'NONE'])
  assert.equal(isKnownServiceComponentType('SERVICE_ENERGY'), true)

  const custom = normalizeServiceMetadata({
    componentTypes: ['SERVICE_GRID', 'SERVICE_ENERGY'],
    constraints: {
      energyRadiusMeters: { min: 200, max: 10000, default: 3000 },
      energySourceScopes: ['ALL', 'REAL'],
      energyOnlyAvailableDefault: true,
      energyTitleKeys: ['service_energy_title'],
      energyTargetTypes: ['H5', 'NONE']
    }
  })
  assert.deepEqual(custom.componentTypes, ['SERVICE_GRID', 'SERVICE_ENERGY'])
  assert.equal(custom.componentTypeLabels.SERVICE_ENERGY, '能源服务组件')
  assert.deepEqual(custom.energyRadiusMeters, { min: 200, max: 10000, default: 3000 })
  assert.deepEqual(custom.energySourceScopes, ['ALL', 'REAL'])
  assert.equal(custom.energyOnlyAvailableDefault, true)
  assert.deepEqual(custom.energyTitleKeys, ['service_energy_title'])
  assert.deepEqual(custom.energyTargetTypes, ['H5', 'NONE'])
  assert.deepEqual(resolveEnergyTargetTypes(custom), ['H5', 'NONE'])
  const created = createEmptyComponent('SERVICE_ENERGY', custom)
  assert.equal(created.radiusMeters, 3000)
  assert.equal(created.onlyAvailable, true)
  assert.equal(created.sourceScope, 'ALL')
  assert.equal(created.visible, true)
  assert.deepEqual(created.items, [])
  assert.deepEqual(created.mapTarget, { type: 'NONE' })
  assert.deepEqual(created.stationTarget, { type: 'NONE' })
  assert.deepEqual(created.moreTarget, { type: 'NONE' })

  const invalidTypes = normalizeServiceMetadata({
    constraints: { energyTargetTypes: ['EMAIL', 'H5'] }
  })
  assert.deepEqual(invalidTypes.energyTargetTypes, ['H5'])
  const noneValid = normalizeServiceMetadata({
    constraints: { energyTargetTypes: ['EMAIL', 'SMS'] }
  })
  assert.deepEqual(noneValid.energyTargetTypes, ['NATIVE', 'H5', 'NONE'])

  const fixedRejected = normalizeServiceMetadata({
    constraints: { energyTitleKeys: ['service_energy_empty', 'service_energy_more'] }
  })
  assert.deepEqual(fixedRejected.energyTitleKeys, ['service_energy_title'])
})

test('能源组件回显：组件层平铺/嵌套 config 均兼容，缺省补齐默认值，非法值不静默纠正', () => {
  const meta = normalizeServiceMetadata(null)
  const flat = normalizeComponent(energyRaw({
    visible: false,
    radiusMeters: 3000,
    onlyAvailable: true,
    sourceScope: 'REAL',
    items: [{ entryKey: 'legacy_item' }]
  }), meta)
  assert.equal(flat.titleKey, 'service_energy_title')
  assert.equal(flat.visible, false)
  assert.equal(flat.radiusMeters, 3000)
  assert.equal(flat.onlyAvailable, true)
  assert.equal(flat.sourceScope, 'REAL')
  assert.deepEqual(flat.items, [])
  assert.deepEqual(flat.mapTarget, { type: 'NONE' })
  assert.deepEqual(flat.stationTarget, { type: 'NONE' })
  assert.deepEqual(flat.moreTarget, { type: 'NONE' })

  const nested = normalizeComponent({
    componentId: 'c_nested',
    type: 'SERVICE_ENERGY',
    sortNo: 30,
    config: {
      titleKey: 'service_energy_title',
      visible: false,
      radiusMeters: 2500,
      onlyAvailable: true,
      sourceScope: 'SIMULATED',
      mapTarget: { type: 'H5', url: 'https://h5.example.com/map' },
      stationTarget: { type: 'NATIVE', routeCode: 'energyStation', params: { stationId: 's_cfg' }},
      moreTarget: { type: 'NONE' }
    },
    items: [{ entryKey: 'should_drop' }]
  }, meta)
  assert.equal(nested.titleKey, 'service_energy_title')
  assert.equal(nested.visible, false)
  assert.equal(nested.radiusMeters, 2500)
  assert.equal(nested.onlyAvailable, true)
  assert.equal(nested.sourceScope, 'SIMULATED')
  assert.deepEqual(nested.mapTarget, { type: 'H5', url: 'https://h5.example.com/map' })
  assert.deepEqual(nested.stationTarget, {
    type: 'NATIVE', routeCode: 'energyStation', params: { stationId: 's_cfg' }
  })
  assert.deepEqual(nested.moreTarget, { type: 'NONE' })
  assert.deepEqual(nested.items, [])

  const defaults = normalizeComponent({ type: 'SERVICE_ENERGY' }, meta)
  assert.equal(defaults.titleKey, '')
  assert.equal(defaults.visible, true)
  assert.equal(defaults.radiusMeters, 5000)
  assert.equal(defaults.onlyAvailable, false)
  assert.equal(defaults.sourceScope, 'ALL')
  assert.deepEqual(defaults.mapTarget, { type: 'NONE' })
  assert.deepEqual(defaults.stationTarget, { type: 'NONE' })
  assert.deepEqual(defaults.moreTarget, { type: 'NONE' })
  assert.deepEqual(defaults.items, [])

  const explicitNull = normalizeComponent({
    type: 'SERVICE_ENERGY',
    mapTarget: null,
    stationTarget: null,
    moreTarget: null
  }, meta)
  assert.deepEqual(explicitNull.mapTarget, { type: 'NONE' })
  assert.deepEqual(explicitNull.stationTarget, { type: 'NONE' })
  assert.deepEqual(explicitNull.moreTarget, { type: 'NONE' })

  const blankScope = normalizeComponent({ type: 'SERVICE_ENERGY', sourceScope: '' }, meta)
  assert.equal(blankScope.sourceScope, 'ALL')

  const invalidRadius = normalizeComponent({ type: 'SERVICE_ENERGY', radiusMeters: 99 }, meta)
  assert.equal(invalidRadius.radiusMeters, 99)
  const invalidHigh = normalizeComponent({ type: 'SERVICE_ENERGY', radiusMeters: 50001 }, meta)
  assert.equal(invalidHigh.radiusMeters, 50001)
  const invalidFloat = normalizeComponent({ type: 'SERVICE_ENERGY', radiusMeters: 5000.5 }, meta)
  assert.equal(invalidFloat.radiusMeters, 5000.5)
  const invalidEmpty = normalizeComponent({ type: 'SERVICE_ENERGY', radiusMeters: '' }, meta)
  assert.equal(invalidEmpty.radiusMeters, '')
  const invalidScope = normalizeComponent({ type: 'SERVICE_ENERGY', sourceScope: 'MIXED' }, meta)
  assert.equal(invalidScope.sourceScope, 'MIXED')
})

test('表单校验矩阵：radiusMeters 99/100/5000/50000/50001、缺省补齐、非整数/空', () => {
  const meta = normalizeServiceMetadata(null)
  const check = overrides => validateServiceDraft(energyDraft(overrides), meta)

  assert.equal(check({ radiusMeters: 100 }).valid, true)
  assert.equal(check({ radiusMeters: 5000 }).valid, true)
  assert.equal(check({ radiusMeters: 50000 }).valid, true)
  assert.equal(check({ radiusMeters: '5000' }).valid, true)

  ;[99, 50001, 5000.5, 100.2, 'abc', '', true].forEach(value => {
    const result = check({ radiusMeters: value })
    assert.equal(result.valid, false, 'radiusMeters 非法值应校验失败: ' + String(value))
    assert.equal(result.errors.some(item => item.field === 'radiusMeters'), true)
  })

  const missing = energyDraft({ radiusMeters: undefined })
  assert.equal(validateServiceDraft(missing, meta).valid, true)
  assert.equal(missing.components[1].radiusMeters, 5000)
  const payloadMissing = buildServiceDraftPayload(missing, meta)
  assert.equal(payloadMissing.components[1].config.radiusMeters, 5000)

  const nullRadius = energyDraft({ radiusMeters: null })
  assert.equal(nullRadius.components[1].radiusMeters, 5000)
  assert.equal(validateServiceDraft(nullRadius, meta).valid, true)

  const invalidMessage = validateEnergyRadiusMeters(99, meta)
  assert.equal(invalidMessage.valid, false)
  assert.match(invalidMessage.message, /100~50000/)
  assert.match(invalidMessage.message, /整数/)
  assert.equal(validateEnergyRadiusMeters(undefined, meta).normalized, 5000)
  assert.deepEqual(resolveEnergyRadiusConstraints(null), { min: 100, max: 50000, default: 5000 })
})

test('表单校验矩阵：sourceScope 枚举/缺省、onlyAvailable、visible、titleKey 白名单与 items 恒为空', () => {
  const meta = normalizeServiceMetadata(null)
  ;['ALL', 'REAL', 'SIMULATED'].forEach(sourceScope => {
    const draft = energyDraft({ sourceScope })
    assert.equal(validateServiceDraft(draft, meta).valid, true, 'sourceScope 合法: ' + sourceScope)
    assert.equal(draft.components[1].sourceScope, sourceScope)
  })
  ;['MIXED', 'all', 'REAL_ONLY'].forEach(sourceScope => {
    const result = validateServiceDraft(energyDraft({ sourceScope }), meta)
    assert.equal(result.valid, false, 'sourceScope 非法: ' + sourceScope)
    assert.equal(result.errors.some(item => item.field === 'sourceScope'), true)
  })
  const missingScope = energyDraft({ sourceScope: undefined })
  assert.equal(missingScope.components[1].sourceScope, 'ALL')
  assert.equal(validateServiceDraft(missingScope, meta).valid, true)
  const emptyScope = energyDraft({ sourceScope: '' })
  assert.equal(emptyScope.components[1].sourceScope, 'ALL')
  assert.equal(validateEnergySourceScope(undefined, meta).normalized, 'ALL')

  ;[true, false].forEach(onlyAvailable => {
    const draft = energyDraft({ onlyAvailable })
    assert.equal(validateServiceDraft(draft, meta).valid, true)
  })
  const missingOnly = energyDraft({ onlyAvailable: undefined })
  assert.equal(missingOnly.components[1].onlyAvailable, false)
  assert.equal(validateServiceDraft(missingOnly, meta).valid, true)
  const badOnly = validateServiceDraft(energyDraft({ onlyAvailable: 'yes' }), meta)
  assert.equal(badOnly.valid, false)
  assert.equal(badOnly.errors.some(item => item.field === 'onlyAvailable'), true)

  const missingVisible = energyDraft({ visible: undefined })
  assert.equal(missingVisible.components[1].visible, true)
  assert.equal(validateServiceDraft(missingVisible, meta).valid, true)
  assert.equal(validateServiceDraft(energyDraft({ visible: false }), meta).valid, true)
  const badVisible = validateServiceDraft(energyDraft({ visible: 'maybe' }), meta)
  assert.equal(badVisible.valid, false)
  assert.equal(badVisible.errors.some(item => item.field === 'visible'), true)

  assert.equal(validateServiceDraft(energyDraft({ titleKey: '' }), meta).valid, true)
  assert.equal(validateServiceDraft(energyDraft({ titleKey: 'service_energy_title' }), meta).valid, true)
  ;['service_energy_empty', 'service_energy_error', 'service_energy_more', 'other_title_key'].forEach(titleKey => {
    const result = validateServiceDraft(energyDraft({ titleKey }), meta)
    assert.equal(result.valid, false, 'titleKey 非法: ' + titleKey)
    assert.equal(result.errors.some(item => item.field === 'titleKey'), true)
  })
  assert.equal(validateEnergyTitleKey('', meta).valid, true)
  assert.equal(validateEnergyTitleKey('service_energy_empty', meta).valid, false)

  const globalWhitelistMeta = normalizeServiceMetadata({
    allowedTitleKeys: ['other_component_title', 'service_roadside_assistance'],
    constraints: { energyTitleKeys: ['service_energy_title'] }
  })
  assert.equal(validateServiceDraft(
    energyDraft({ titleKey: 'service_energy_title' }, globalWhitelistMeta, 'other_component_title'),
    globalWhitelistMeta
  ).valid, true)

  const withItems = energyDraft({ items: [{ entryKey: 'illegal_item' }] })
  assert.deepEqual(withItems.components[1].items, [])
  const payload = buildServiceDraftPayload(withItems, meta)
  assert.deepEqual(payload.components[1].items, [])

  const rawItems = rawDraftWithEnergy(energyRaw({ items: [{ entryKey: 'illegal_item' }] }), meta)
  const rawResult = validateServiceDraft(rawItems, meta)
  assert.equal(rawResult.valid, false)
  assert.equal(rawResult.errors.some(item => item.field === 'items'), true)
  assert.equal(collectEnergyConfigErrors({ ...energyRaw(), items: [{ entryKey: 'x' }] }, meta)
    .some(item => item.field === 'items'), true)
})

test('序列化 payload：SERVICE_ENERGY 配置平铺字段 + sortNo/items 约定，回显归一', () => {
  const meta = normalizeServiceMetadata(null)
  const draft = energyDraft({
    titleKey: 'service_energy_title',
    visible: false,
    radiusMeters: 3000,
    onlyAvailable: true,
    sourceScope: 'REAL'
  })
  const payload = buildServiceDraftPayload(draft, meta)
  assert.deepEqual(payload.components.map(item => item.type), ['SERVICE_GRID', 'SERVICE_ENERGY'])
  assert.deepEqual(payload.components.map(item => item.sortNo), [10, 20])
  const energy = payload.components[1]
  assert.deepEqual(Object.keys(energy).sort(), ['conditions', 'config', 'items', 'sortNo', 'type'])
  assert.deepEqual(Object.keys(energy.config).sort(), [
    'mapTarget', 'moreTarget', 'onlyAvailable', 'radiusMeters', 'sourceScope',
    'stationTarget', 'titleKey', 'visible'
  ])
  assert.deepEqual(energy.config, {
    titleKey: 'service_energy_title',
    visible: false,
    radiusMeters: 3000,
    onlyAvailable: true,
    sourceScope: 'REAL',
    mapTarget: { type: 'NONE' },
    stationTarget: { type: 'NONE' },
    moreTarget: { type: 'NONE' }
  })
  assert.deepEqual(energy.items, [])
  assert.equal(Object.prototype.hasOwnProperty.call(energy, 'componentId'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(energy, 'radiusMeters'), false)

  const defaultsPayload = buildServiceDraftPayload(energyDraft({
    titleKey: '',
    visible: undefined,
    radiusMeters: undefined,
    onlyAvailable: undefined,
    sourceScope: undefined
  }), meta)
  const defaultEnergy = defaultsPayload.components[1]
  assert.deepEqual(defaultEnergy.config, {
    titleKey: null,
    visible: true,
    radiusMeters: 5000,
    onlyAvailable: false,
    sourceScope: 'ALL',
    mapTarget: { type: 'NONE' },
    stationTarget: { type: 'NONE' },
    moreTarget: { type: 'NONE' }
  })
  assert.deepEqual(defaultEnergy.items, [])

  const restored = normalizeDraftPage({
    pageId: 'sp_restore',
    lockVersion: 2,
    components: [{
      componentId: 'c_energy',
      type: 'SERVICE_ENERGY',
      sortNo: 10,
      config: energy.config,
      conditions: [],
      items: []
    }]
  }, meta)
  assert.equal(restored.components[0].titleKey, 'service_energy_title')
  assert.equal(restored.components[0].visible, false)
  assert.equal(restored.components[0].radiusMeters, 3000)
  assert.equal(restored.components[0].onlyAvailable, true)
  assert.equal(restored.components[0].sourceScope, 'REAL')
  assert.deepEqual(restored.components[0].mapTarget, { type: 'NONE' })
  assert.deepEqual(restored.components[0].stationTarget, { type: 'NONE' })
  assert.deepEqual(restored.components[0].moreTarget, { type: 'NONE' })
  assert.deepEqual(restored.components[0].items, [])

  const moved = moveComponent(draft.components, 1, -1)
  assert.deepEqual(moved.map(item => item.type), ['SERVICE_ENERGY', 'SERVICE_GRID'])
  assert.deepEqual(moved.map(item => item.sortNo), [10, 20])
  const movedTo = moveComponentTo(moved, 0, 1)
  assert.deepEqual(movedTo.map(item => item.type), ['SERVICE_GRID', 'SERVICE_ENERGY'])
  const movedPayload = buildServiceDraftPayload({ ...draft, components: moved }, meta)
  assert.equal(movedPayload.components[0].type, 'SERVICE_ENERGY')
  assert.equal(movedPayload.components[0].sortNo, 10)
  assert.equal(movedPayload.components[1].type, 'SERVICE_GRID')
  assert.equal(movedPayload.components[1].sortNo, 20)
})

test('预览占位纯逻辑：标题回退/隐藏、配置摘要取值、中英 key 集合一致', () => {
  assert.equal(ENERGY_COPY_KEYS.length, 6)
  assert.deepEqual(ENERGY_FIXED_COPY_KEYS, [
    'service_energy_empty',
    'service_energy_no_available',
    'service_energy_error',
    'service_energy_simulated',
    'service_energy_more'
  ])
  ENERGY_COPY_KEYS.forEach(key => {
    assert.ok(resolveEnergyCopyText(key, 'zh-CN'), '中文文案缺失: ' + key)
    assert.ok(resolveEnergyCopyText(key, 'en-US'), '英文文案缺失: ' + key)
  })

  assert.equal(resolveEnergyTitle('service_energy_title', 'zh-CN'), '能源服务')
  assert.equal(resolveEnergyTitle('service_energy_title', 'en-US'), 'Energy Service')
  assert.equal(resolveEnergyTitle('service_energy_missing', 'zh-CN'), '能源服务')
  assert.equal(resolveEnergyTitle('service_energy_missing', 'en-US'), 'Energy Service')
  assert.equal(resolveEnergyTitle('', 'zh-CN'), '')
  assert.equal(resolveEnergyTitle(null, 'zh-CN'), '')

  const titled = resolveEnergyConfigSummary({
    type: 'SERVICE_ENERGY',
    titleKey: 'service_energy_title',
    radiusMeters: 5000,
    onlyAvailable: true,
    sourceScope: 'REAL'
  }, 'zh-CN')
  assert.equal(titled.showTitle, true)
  assert.equal(titled.titleText, '能源服务')
  assert.match(titled.radiusText, /5000/)
  assert.match(titled.radiusText, /km/)
  assert.equal(titled.onlyAvailableText, '仅展示可用站点')
  assert.match(titled.sourceScopeText, /REAL/)
  assert.equal(titled.placeholderText, '能源服务组件')

  const noTitle = resolveEnergyConfigSummary({
    type: 'SERVICE_ENERGY',
    titleKey: '',
    radiusMeters: 500,
    onlyAvailable: false,
    sourceScope: 'SIMULATED'
  }, 'en-US')
  assert.equal(noTitle.showTitle, false)
  assert.equal(noTitle.titleText, '')
  assert.match(noTitle.radiusText, /500/)
  assert.equal(noTitle.onlyAvailableText, 'All stations')
  assert.match(noTitle.sourceScopeText, /SIMULATED/)
  assert.equal(noTitle.placeholderText, 'Energy Service Component')

  const unknownTitle = resolveEnergyConfigSummary({
    type: 'SERVICE_ENERGY',
    titleKey: 'unknown_energy_title_key',
    radiusMeters: 100
  }, 'zh-CN')
  assert.equal(unknownTitle.showTitle, true)
  assert.equal(unknownTitle.titleText, '能源服务')
  assert.equal(unknownTitle.titleText.includes('unknown_energy_title_key'), false)
  assert.equal(unknownTitle.sourceScopeText.includes('ALL'), true)
  assert.equal(energySourceScopeLabel('ALL', 'zh-CN'), '全部（ALL）')
  assert.equal(energySourceScopeLabel('SIMULATED', 'en-US'), 'Simulated (SIMULATED)')
})

test('预览命中：能源组件仅保留占位配置，无 items，visible=false 隐藏', () => {
  const meta = normalizeServiceMetadata(null)
  const draft = energyDraft({ visible: true, titleKey: 'service_energy_title' })
  const preview = applyTargetingPreview(draft, {}, meta, { ignoreConditions: true })
  assert.equal(preview.targetingHit, true)
  const energy = preview.components.find(item => item.type === 'SERVICE_ENERGY')
  assert.ok(energy)
  assert.deepEqual(energy.items, [])
  assert.equal(energy.radiusMeters, 5000)
  assert.equal(energy.sourceScope, 'ALL')

  const hidden = applyTargetingPreview(energyDraft({ visible: false }), {}, meta, { ignoreConditions: true })
  assert.equal(hidden.components.some(item => item.type === 'SERVICE_ENERGY'), false)
  assert.equal(hidden.hiddenComponentCount, 1)
})

test('预览源码：仅展示占位与配置摘要，不引入任何定位/站点/能源 API 调用', () => {
  assert.match(previewSource, /SERVICE_ENERGY/)
  assert.match(previewSource, /preview-energy/)
  assert.match(previewSource, /energy-placeholder/)
  assert.match(previewSource, /能源服务组件/)
  assert.match(previewSource, /resolveEnergyConfigSummary/)
  assert.match(previewSource, /radiusText/)
  assert.match(previewSource, /onlyAvailableText/)
  assert.match(previewSource, /sourceScopeText/)
  assert.equal(previewSource.includes('@/api/'), false)
  assert.equal(previewSource.includes('/iov-es'), false)
  assert.equal(previewSource.includes('/mkt-cms'), false)
  assert.equal(previewSource.includes('getServiceMetadata'), false)
  assert.equal(previewSource.includes('previewServiceDraft'), false)
  assert.equal(previewSource.includes('nearby'), false)
  assert.equal(previewSource.includes('station'), false)
  assert.equal(/fetch\s*\(|axios/.test(previewSource), false)
})

test('编辑器源码：metadata 驱动字段、即时校验、无条目编辑', () => {
  assert.match(pageSource, /metadata\.energyTitleKeys/)
  assert.match(pageSource, /metadata\.energySourceScopes/)
  assert.match(pageSource, /metadata\.energyRadiusMeters/)
  assert.match(pageSource, /radiusMeters/)
  assert.match(pageSource, /onlyAvailable/)
  assert.match(pageSource, /sourceScope/)
  assert.match(pageSource, /energyRadiusError/)
  assert.match(pageSource, /energySourceScopeError/)
  assert.match(pageSource, /energyTitleError/)
  assert.match(pageSource, /component\.type !== 'SERVICE_ENERGY'/)
  assert.match(pageSource, /能源服务组件为动态零条目组件/)
})

test('能源三跳转位缺省/未传/null：回显与 payload 均归一 {type:"NONE"}，合法配置保留', () => {
  const meta = energyTargetMetadata()
  assert.equal(ENERGY_TARGET_FIELDS.length, 3)
  assert.deepEqual(ENERGY_TARGET_FIELDS.map(item => item.key), ['mapTarget', 'stationTarget', 'moreTarget'])
  assert.deepEqual(normalizeEnergyTarget(undefined), { type: 'NONE' })
  assert.deepEqual(normalizeEnergyTarget(null), { type: 'NONE' })
  assert.deepEqual(energyTargetToPayload(undefined), { type: 'NONE' })

  const draft = energyDraft({
    mapTarget: undefined,
    stationTarget: null,
    moreTarget: null
  }, meta)
  assert.deepEqual(draft.components[1].mapTarget, { type: 'NONE' })
  assert.deepEqual(draft.components[1].stationTarget, { type: 'NONE' })
  assert.deepEqual(draft.components[1].moreTarget, { type: 'NONE' })
  assert.equal(validateServiceDraft(draft, meta).valid, true)
  const payload = buildServiceDraftPayload(draft, meta)
  assert.deepEqual(payload.components[1].config.mapTarget, { type: 'NONE' })
  assert.deepEqual(payload.components[1].config.stationTarget, { type: 'NONE' })
  assert.deepEqual(payload.components[1].config.moreTarget, { type: 'NONE' })

  const configured = energyDraft({
    mapTarget: { type: 'H5', url: 'https://h5.example.com/map' },
    stationTarget: {
      type: 'NATIVE',
      routeCode: 'energyStation',
      params: { stationId: 'cfg_station_1', source: 'card' }
    },
    moreTarget: { type: 'NONE' }
  }, meta)
  assert.equal(validateServiceDraft(configured, meta).valid, true)
  const configuredPayload = buildServiceDraftPayload(configured, meta)
  assert.deepEqual(configuredPayload.components[1].config.mapTarget,
    { type: 'H5', url: 'https://h5.example.com/map' })
  assert.deepEqual(configuredPayload.components[1].config.stationTarget, {
    type: 'NATIVE',
    routeCode: 'energyStation',
    params: { stationId: 'cfg_station_1', source: 'card' }
  })
  assert.deepEqual(configuredPayload.components[1].config.moreTarget, { type: 'NONE' })

  const nested = normalizeComponent({
    type: 'SERVICE_ENERGY',
    config: {
      mapTarget: { type: 'H5', url: 'https://h5.example.com/nested-map' },
      stationTarget: { type: 'NATIVE', routeCode: 'energyStation', params: { stationId: 'nested_s' }},
      moreTarget: null
    }
  }, meta)
  assert.deepEqual(nested.mapTarget, { type: 'H5', url: 'https://h5.example.com/nested-map' })
  assert.deepEqual(nested.stationTarget,
    { type: 'NATIVE', routeCode: 'energyStation', params: { stationId: 'nested_s' }})
  assert.deepEqual(nested.moreTarget, { type: 'NONE' })
})

test('能源三跳转位校验矩阵：NONE/H5/NATIVE 合法与非法，非法不静默纠正', () => {
  const meta = energyTargetMetadata()
  const fields = ['mapTarget', 'stationTarget', 'moreTarget']
  fields.forEach(field => {
    const validNone = energyDraft({ [field]: { type: 'NONE' }}, meta)
    assert.equal(validateServiceDraft(validNone, meta).valid, true, field + ' NONE 合法')

    const validH5 = energyDraft({ [field]: { type: 'H5', url: 'https://h5.example.com/energy/' + field }}, meta)
    assert.equal(validateServiceDraft(validH5, meta).valid, true, field + ' H5 合法')

    const validNative = energyDraft({
      [field]: {
        type: 'NATIVE',
        routeCode: 'energyStation',
        params: { stationId: 'cfg_1', source: 'map' }
      }
    }, meta)
    assert.equal(validateServiceDraft(validNative, meta).valid, true, field + ' NATIVE 合法')

    const invalidCases = [
      { label: 'H5 缺失 url', target: { type: 'H5' }},
      { label: 'H5 非 HTTPS', target: { type: 'H5', url: 'http://h5.example.com/a' }},
      { label: 'H5 非白名单 origin', target: { type: 'H5', url: 'https://evil.example.com/a' }},
      { label: 'NATIVE 缺失 routeCode', target: { type: 'NATIVE', params: { source: 'map' }}},
      { label: 'NATIVE 非白名单 routeCode', target: { type: 'NATIVE', routeCode: 'unknownRoute', params: { source: 'map' }}},
      { label: 'NATIVE 非白名单参数键', target: { type: 'NATIVE', routeCode: 'energyStation', params: { evilKey: '1' }}},
      { label: 'NATIVE 敏感参数 token', target: { type: 'NATIVE', routeCode: 'energyStation', params: { token: 'x' }}},
      { label: 'NATIVE 敏感参数 UserId', target: { type: 'NATIVE', routeCode: 'energyStation', params: { UserId: '1' }}},
      {
        label: 'NATIVE 参数值超长',
        target: { type: 'NATIVE', routeCode: 'energyStation', params: { source: 'x'.repeat(257) }}
      },
      { label: '非法目标类型', target: { type: 'ARTICLE', url: 'https://h5.example.com/a' }}
    ]
    invalidCases.forEach(item => {
      const draft = energyDraft({ [field]: item.target }, meta)
      const result = validateServiceDraft(draft, meta)
      assert.equal(result.valid, false, field + ' ' + item.label + ' 应校验失败')
      assert.equal(result.errors.some(error => error.field === field), true,
        field + ' ' + item.label + ' 应返回字段错误')
      assert.equal(draft.components[1][field].type, item.target.type, '非法类型不静默纠正')
      if (item.target.url !== undefined) {
        assert.equal(draft.components[1][field].url, item.target.url)
      }
      if (item.target.routeCode !== undefined) {
        assert.equal(draft.components[1][field].routeCode, item.target.routeCode)
      }
      const payload = buildServiceDraftPayload(draft, meta)
      assert.equal(payload.components[1].config[field].type, item.target.type,
        '非法目标按原值上传以触发后端 105024')
    })
  })

  const sensitive = validateEnergyTarget('mapTarget', {
    type: 'NATIVE', routeCode: 'energyStation', params: { mobile: '13800000000' }
  }, meta)
  assert.equal(sensitive.valid, false)
  assert.match(sensitive.message, /敏感身份参数/)

  const restricted = energyTargetMetadata({ energyTargetTypes: ['H5', 'NONE'] })
  const denied = validateServiceDraft(energyDraft({
    mapTarget: { type: 'NATIVE', routeCode: 'energyStation', params: { source: 'map' }}
  }, restricted), restricted)
  assert.equal(denied.valid, false)
  assert.equal(denied.errors.some(error => error.field === 'mapTarget'), true)
})

test('stationTarget：已有 stationId UI/回显/payload 原样保留，缺失时可保存 NONE 或配置目标', () => {
  const meta = energyTargetMetadata()
  const withStationNative = energyDraft({
    stationTarget: {
      type: 'NATIVE',
      routeCode: 'energyStation',
      params: { stationId: 'cfg_station_001', source: 'card' }
    }
  }, meta)
  assert.equal(validateServiceDraft(withStationNative, meta).valid, true)
  assert.deepEqual(withStationNative.components[1].stationTarget, {
    type: 'NATIVE',
    routeCode: 'energyStation',
    params: { stationId: 'cfg_station_001', source: 'card' }
  })
  const nativePayload = buildServiceDraftPayload(withStationNative, meta)
  assert.deepEqual(nativePayload.components[1].config.stationTarget, {
    type: 'NATIVE',
    routeCode: 'energyStation',
    params: { stationId: 'cfg_station_001', source: 'card' }
  })

  const withStationH5 = energyDraft({
    stationTarget: { type: 'H5', url: 'https://h5.example.com/station?stationId=cfg_station_001&source=card' }
  }, meta)
  assert.equal(validateServiceDraft(withStationH5, meta).valid, true)
  const h5Payload = buildServiceDraftPayload(withStationH5, meta)
  assert.equal(h5Payload.components[1].config.stationTarget.url,
    'https://h5.example.com/station?stationId=cfg_station_001&source=card')

  const withoutStationNone = energyDraft({ stationTarget: undefined }, meta)
  assert.equal(validateServiceDraft(withoutStationNone, meta).valid, true)
  assert.deepEqual(buildServiceDraftPayload(withoutStationNone, meta).components[1].config.stationTarget,
    { type: 'NONE' })

  const withoutStationNative = energyDraft({
    stationTarget: { type: 'NATIVE', routeCode: 'energyStation', params: { source: 'card' }}
  }, meta)
  assert.equal(validateServiceDraft(withoutStationNative, meta).valid, true)
  assert.deepEqual(buildServiceDraftPayload(withoutStationNative, meta).components[1].config.stationTarget, {
    type: 'NATIVE',
    routeCode: 'energyStation',
    params: { source: 'card' }
  })
})

test('预览：三跳转位配置不影响占位与摘要，不请求接口/不执行跳转', () => {
  const meta = energyTargetMetadata()
  const draft = energyDraft({
    titleKey: 'service_energy_title',
    mapTarget: { type: 'H5', url: 'https://h5.example.com/map' },
    stationTarget: {
      type: 'NATIVE',
      routeCode: 'energyStation',
      params: { stationId: 'cfg_1', source: 'card' }
    },
    moreTarget: { type: 'H5', url: 'https://h5.example.com/more' }
  }, meta)
  const preview = applyTargetingPreview(draft, {}, meta, { ignoreConditions: true })
  const energy = preview.components.find(item => item.type === 'SERVICE_ENERGY')
  assert.ok(energy)
  assert.deepEqual(energy.items, [])
  assert.deepEqual(energy.mapTarget, { type: 'H5', url: 'https://h5.example.com/map' })
  assert.deepEqual(energy.stationTarget, {
    type: 'NATIVE', routeCode: 'energyStation', params: { stationId: 'cfg_1', source: 'card' }
  })
  assert.deepEqual(energy.moreTarget, { type: 'H5', url: 'https://h5.example.com/more' })

  const baseSummary = resolveEnergyConfigSummary({
    type: 'SERVICE_ENERGY',
    titleKey: 'service_energy_title',
    radiusMeters: 5000,
    onlyAvailable: false,
    sourceScope: 'ALL'
  }, 'zh-CN')
  const summary = resolveEnergyConfigSummary(energy, 'zh-CN')
  assert.deepEqual(summary, baseSummary)
  assert.equal(JSON.stringify(summary).includes('mapTarget'), false)
  assert.equal(JSON.stringify(summary).includes('stationTarget'), false)
  assert.equal(JSON.stringify(summary).includes('moreTarget'), false)

  assert.equal(previewSource.includes('mapTarget'), false)
  assert.equal(previewSource.includes('stationTarget'), false)
  assert.equal(previewSource.includes('moreTarget'), false)
  assert.equal(previewSource.includes('@click'), false)
  assert.equal(previewSource.includes('@/api/'), false)
  assert.equal(/fetch\s*\(|axios/.test(previewSource), false)
})

test('编辑器源码：SERVICE_ENERGY 三个跳转目标配置控件复用现有目标编辑器并即时校验', () => {
  const targetEditors = pageSource.match(/<service-target-editor/g) || []
  assert.equal(targetEditors.length >= 3, true, 'SERVICE_ENERGY 应复用三个 service-target-editor 控件')
  assert.match(pageSource, /v-model="component\.mapTarget"/)
  assert.match(pageSource, /v-model="component\.stationTarget"/)
  assert.match(pageSource, /v-model="component\.moreTarget"/)
  assert.match(pageSource, /:target-types="metadata\.energyTargetTypes"/)
  assert.match(pageSource, /energyTargetError\(component, 'mapTarget'\)/)
  assert.match(pageSource, /energyTargetError\(component, 'stationTarget'\)/)
  assert.match(pageSource, /energyTargetError\(component, 'moreTarget'\)/)
  assert.match(pageSource, /validateEnergyTarget/)
  assert.match(pageSource, /import ServiceTargetEditor from '\.\/components\/ServiceTargetEditor'/)
  assert.match(pageSource, /ServiceTargetEditor,/)
  assert.match(targetEditorSource, /resolvedTargetTypes/)
  assert.match(targetEditorSource, /targetTypes: \{/)
  assert.match(targetEditorSource, /不在控件层静默纠正非法类型/)
  assert.equal(pageSource.includes('@click="openAddItem('), true)
  assert.match(pageSource, /component\.type !== 'SERVICE_NOTICE' && component\.type !== 'SERVICE_ENERGY'/)
  assert.match(pageSource, /不提供条目编辑/)
})

test('未知组件兼容与既有组件不受影响', () => {
  const meta = normalizeServiceMetadata(null)
  const draft = normalizeDraftPage({
    pageId: 'sp_unknown',
    lockVersion: 1,
    components: [
      fallbackGrid(),
      energyRaw(),
      { type: 'FUTURE_ENERGY_EXT', sortNo: 30, extra: 'keep', config: { foo: 'bar' }}
    ]
  }, meta)
  assert.equal(draft.components.length, 3)
  assert.equal(draft.components[2]._unknownType, true)
  assert.equal(validateServiceDraft(draft, meta).valid, true)
  assert.equal(validateServiceDraft(draft, meta).warnings.some(item => /未知/.test(item)), true)
  const payload = buildServiceDraftPayload(draft, meta)
  assert.equal(payload.components[2].type, 'FUTURE_ENERGY_EXT')
  assert.equal(payload.components[2].extra, 'keep')
  assert.deepEqual(payload.components[2].config, { foo: 'bar' })
  assert.equal(componentSummary(draft.components[1], meta).includes('能源服务组件'), true)
})
