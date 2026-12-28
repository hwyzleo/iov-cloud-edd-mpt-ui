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
  resolveEnergyRadiusConstraints
} = require('../src/utils/cms/serviceEnergy')

const root = path.join(__dirname, '..')
const pageSource = fs.readFileSync(path.join(root, 'src/views/cms/service/index.vue'), 'utf8')
const previewSource = fs.readFileSync(
  path.join(root, 'src/views/cms/service/components/ServicePhonePreview.vue'), 'utf8'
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
  assert.equal(isKnownServiceComponentType('SERVICE_ENERGY'), true)

  const custom = normalizeServiceMetadata({
    componentTypes: ['SERVICE_GRID', 'SERVICE_ENERGY'],
    constraints: {
      energyRadiusMeters: { min: 200, max: 10000, default: 3000 },
      energySourceScopes: ['ALL', 'REAL'],
      energyOnlyAvailableDefault: true,
      energyTitleKeys: ['service_energy_title']
    }
  })
  assert.deepEqual(custom.componentTypes, ['SERVICE_GRID', 'SERVICE_ENERGY'])
  assert.equal(custom.componentTypeLabels.SERVICE_ENERGY, '能源服务组件')
  assert.deepEqual(custom.energyRadiusMeters, { min: 200, max: 10000, default: 3000 })
  assert.deepEqual(custom.energySourceScopes, ['ALL', 'REAL'])
  assert.equal(custom.energyOnlyAvailableDefault, true)
  assert.deepEqual(custom.energyTitleKeys, ['service_energy_title'])
  const created = createEmptyComponent('SERVICE_ENERGY', custom)
  assert.equal(created.radiusMeters, 3000)
  assert.equal(created.onlyAvailable, true)
  assert.equal(created.sourceScope, 'ALL')
  assert.equal(created.visible, true)
  assert.deepEqual(created.items, [])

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

  const nested = normalizeComponent({
    componentId: 'c_nested',
    type: 'SERVICE_ENERGY',
    sortNo: 30,
    config: {
      titleKey: 'service_energy_title',
      visible: false,
      radiusMeters: 2500,
      onlyAvailable: true,
      sourceScope: 'SIMULATED'
    },
    items: [{ entryKey: 'should_drop' }]
  }, meta)
  assert.equal(nested.titleKey, 'service_energy_title')
  assert.equal(nested.visible, false)
  assert.equal(nested.radiusMeters, 2500)
  assert.equal(nested.onlyAvailable, true)
  assert.equal(nested.sourceScope, 'SIMULATED')
  assert.deepEqual(nested.items, [])

  const defaults = normalizeComponent({ type: 'SERVICE_ENERGY' }, meta)
  assert.equal(defaults.titleKey, '')
  assert.equal(defaults.visible, true)
  assert.equal(defaults.radiusMeters, 5000)
  assert.equal(defaults.onlyAvailable, false)
  assert.equal(defaults.sourceScope, 'ALL')
  assert.deepEqual(defaults.items, [])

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
    'onlyAvailable', 'radiusMeters', 'sourceScope', 'titleKey', 'visible'
  ])
  assert.deepEqual(energy.config, {
    titleKey: 'service_energy_title',
    visible: false,
    radiusMeters: 3000,
    onlyAvailable: true,
    sourceScope: 'REAL'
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
    sourceScope: 'ALL'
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
