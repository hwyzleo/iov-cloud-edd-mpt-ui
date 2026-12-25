const test = require('node:test')
const assert = require('node:assert/strict')

const {
  normalizeServiceMetadata
} = require('../src/utils/cms/serviceMetadata')
const {
  normalizeDraftPage,
  normalizeComponent,
  normalizeItem,
  createEmptyComponent,
  createEmptyItem,
  withContinuousSortNo,
  moveComponent,
  moveComponentTo,
  moveItem,
  moveItemTo,
  buildServiceDraftPayload,
  validateServiceDraft,
  hasStrongFallbackEntry,
  buildPreviewRequestParams,
  parseHttpsUrl,
  isHostAllowed
} = require('../src/utils/cms/servicePage')

function baseDraft() {
  return normalizeDraftPage({
    pageId: 'sp_1',
    lockVersion: 3,
    components: [
      {
        componentId: 'sc_1',
        type: 'SERVICE_GRID',
        sortNo: 20,
        titleKey: 'service_convenient_title',
        columns: 4,
        style: 'GRID',
        items: [
          {
            itemId: 'si_1',
            entryKey: 'roadside_assistance',
            titleKey: 'service_roadside_assistance',
            sortNo: 20,
            icon: { kind: 'RESOURCE_KEY', value: 'service_roadside_assistance' },
            target: { type: 'NONE' },
            loginRequired: true
          },
          {
            itemId: 'si_2',
            entryKey: 'pickup_delivery',
            titleKey: 'service_pickup_delivery',
            sortNo: 10,
            icon: { kind: 'RESOURCE_KEY', value: 'service_pickup_delivery' },
            target: { type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'home' }}
          }
        ]
      },
      {
        componentId: 'sc_2',
        type: 'SERVICE_BANNER',
        sortNo: 10,
        titleKey: 'service_banner_title',
        intervalSeconds: 5,
        items: [
          {
            itemId: 'si_3',
            entryKey: 'banner_1',
            imageUrl: 'https://cdn.example.com/banner.png',
            titleKey: 'service_banner_1',
            target: { type: 'H5', url: 'https://h5.example.com/promo' }
          }
        ]
      },
      {
        componentId: 'sc_3',
        type: 'SERVICE_NOTICE',
        sortNo: 30,
        titleKey: 'service_notice_title',
        bodyKey: 'service_notice_body',
        items: [{ entryKey: 'should_be_ignored' }]
      }
    ]
  }, normalizeServiceMetadata(null))
}

test('metadata 缺省安全回退：契约默认类型/列数/间隔/上限/强兜底', () => {
  const metadata = normalizeServiceMetadata(null)
  assert.deepEqual(metadata.componentTypes, ['SERVICE_GRID', 'SERVICE_BANNER', 'SERVICE_NOTICE'])
  assert.deepEqual(metadata.columns, [2, 3, 4])
  assert.equal(metadata.defaultColumns, 4)
  assert.deepEqual(metadata.intervalSeconds, { min: 3, max: 10, default: 5 })
  assert.equal(metadata.maxComponents, 20)
  assert.equal(metadata.maxItemsPerComponent, 50)
  assert.equal(metadata.maxTitleKeyLength, 64)
  assert.equal(metadata.maxBodyKeyLength, 512)
  assert.equal(metadata.strongFallbackEntryKey, 'roadside_assistance')
  assert.deepEqual(metadata.targetTypes, ['NATIVE', 'H5', 'NONE'])
  assert.deepEqual(metadata.iconKinds, ['RESOURCE_KEY', 'IMAGE_URL'])
  assert.deepEqual(metadata.conditionDimensions.map(dim => dim.key), [
    'APP_VERSION', 'CHANNEL', 'LOGIN', 'OWNER_BOUND', 'VEHICLE_MODEL', 'REGION_CODE', 'AB_BUCKET'
  ])
  assert.deepEqual(metadata.conditionOperators, ['EQ', 'NE', 'IN', 'NOT_IN'])
  assert.equal(metadata.targetingBucketCount, 100)
  const bucket = metadata.conditionDimensions.find(dim => dim.key === 'AB_BUCKET')
  assert.equal(bucket.options.length, 100)
  assert.equal(bucket.options[0].value, '0')
  assert.equal(bucket.options[99].value, '99')
  assert.equal(metadata.metadataLoaded, false)
})

test('metadata 后端下发优先：类型/白名单/约束/条件维度覆盖缺省值', () => {
  const metadata = normalizeServiceMetadata({
    contractVersion: '2',
    componentTypes: ['SERVICE_GRID', 'SERVICE_NOTICE'],
    targetTypes: ['NATIVE', 'NONE'],
    allowedResourceKeys: ['icon_a', 'icon_b'],
    nativeRoutes: [{ code: 'svcDetail', paramKeys: ['id', 'source'] }],
    allowedH5Origins: ['h5.example.com'],
    allowedAssetHosts: ['cdn.example.com'],
    gridStyles: [{ value: 'GRID', label: '标准宫格' }, { value: 'CARD', label: '卡片' }],
    gridPropKeys: ['showDivider', { key: 'theme', label: '主题', type: 'enum', options: ['dark', 'light'] }],
    allowedEntryKeys: ['roadside_assistance', 'pick_up_and_drop_off'],
    allowedTitleKeys: ['pick_up_and_drop_off'],
    allowedSubtitleKeys: ['pick_up_and_drop_off_sub'],
    allowedBodyKeys: ['service_notice_body'],
    conditionOperators: ['EQ', 'NE'],
    conditionDimensions: [
      { key: 'APP_VERSION', label: '应用版本', type: 'string', operators: ['EQ'], options: [] },
      { key: 'REGION_CODE', label: '省份', type: 'string', operators: ['IN'], options: [{ value: '310000', label: '上海' }] }
    ],
    regionCodes: ['310000', '110000'],
    constraints: {
      maxComponents: 5,
      maxItemsPerComponent: 12,
      columns: [2, 4],
      intervalSecondsMin: 4,
      intervalSecondsMax: 8,
      intervalSecondsDefault: 6,
      maxTitleKeyLength: 32,
      targetingBucketCount: 20,
      requiredEntryKeys: ['roadside_assistance', 'customer_service']
    }
  })
  assert.equal(metadata.contractVersion, '2')
  assert.deepEqual(metadata.componentTypes, ['SERVICE_GRID', 'SERVICE_NOTICE'])
  assert.deepEqual(metadata.targetTypes, ['NATIVE', 'NONE'])
  assert.deepEqual(metadata.iconResourceKeys, ['icon_a', 'icon_b'])
  assert.deepEqual(metadata.nativeRouteCodes, ['svcDetail'])
  assert.deepEqual(metadata.nativeRoutes[0].paramKeys, ['id', 'source'])
  assert.deepEqual(metadata.h5AllowedHosts, ['h5.example.com'])
  assert.deepEqual(metadata.imageAllowedHosts, ['cdn.example.com'])
  assert.deepEqual(metadata.columns, [2, 4])
  assert.deepEqual(metadata.intervalSeconds, { min: 4, max: 8, default: 6 })
  assert.equal(metadata.maxComponents, 5)
  assert.equal(metadata.maxItemsPerComponent, 12)
  assert.equal(metadata.maxTitleKeyLength, 32)
  assert.equal(metadata.gridPropsConfigured, true)
  assert.equal(metadata.gridPropsWhitelist.length, 2)
  assert.equal(metadata.conditionDimensions.length, 2)
  assert.equal(metadata.conditionDimensions[0].key, 'APP_VERSION')
  assert.equal(metadata.conditionDimensions[1].key, 'REGION_CODE')
  assert.equal(metadata.conditionDimensions[1].options[0].value, '310000')
  assert.deepEqual(metadata.conditionOperators, ['EQ', 'NE'])
  assert.equal(metadata.targetingBucketCount, 20)
  assert.deepEqual(metadata.regionCodes, ['310000', '110000'])
  assert.deepEqual(metadata.requiredEntryKeys, ['roadside_assistance', 'customer_service'])
  assert.deepEqual(metadata.allowedEntryKeys, ['roadside_assistance', 'pick_up_and_drop_off'])
  assert.equal(metadata.entryKeyWhitelistConfigured, true)
  assert.deepEqual(metadata.titleKeyWhitelist, ['pick_up_and_drop_off'])
  assert.deepEqual(metadata.subtitleKeyWhitelist, ['pick_up_and_drop_off_sub'])
  assert.deepEqual(metadata.bodyKeyWhitelist, ['service_notice_body'])
})

test('回显归一：组件/条目按 sortNo 排序并写入连续 sortNo；NOTICE 丢弃 items', () => {
  const draft = baseDraft()
  assert.equal(draft.pageId, 'sp_1')
  assert.equal(draft.lockVersion, 3)
  assert.deepEqual(draft.components.map(item => item.componentId), ['sc_2', 'sc_1', 'sc_3'])
  assert.deepEqual(draft.components.map(item => item.sortNo), [10, 20, 30])
  const grid = draft.components[1]
  assert.deepEqual(grid.items.map(item => item.entryKey), ['pickup_delivery', 'roadside_assistance'])
  assert.deepEqual(grid.items.map(item => item.sortNo), [10, 20])
  assert.equal(grid.items[0].target.routeCode, 'servicePickup')
  assert.deepEqual(grid.items[0].target.params, { from: 'home' })
  assert.equal(grid.items[1].loginRequired, true)
  const notice = draft.components[2]
  assert.deepEqual(notice.items, [])
  assert.equal(notice.bodyKey, 'service_notice_body')
  assert.equal(draft.components[0].items[0].imageUrl, 'https://cdn.example.com/banner.png')
})

test('组件/条目重排（按钮与拖拽）保持连续 sortNo', () => {
  const draft = baseDraft()
  const moved = moveComponent(draft.components, 1, -1)
  assert.deepEqual(moved.map(item => item.componentId), ['sc_1', 'sc_2', 'sc_3'])
  assert.deepEqual(moved.map(item => item.sortNo), [10, 20, 30])
  const dropped = moveComponentTo(moved, 2, 0)
  assert.deepEqual(dropped.map(item => item.componentId), ['sc_3', 'sc_1', 'sc_2'])
  assert.deepEqual(dropped.map(item => item.sortNo), [10, 20, 30])
  const grid = dropped[1]
  const movedItem = moveItem(grid, 0, 1)
  assert.deepEqual(movedItem.items.map(item => item.entryKey), ['roadside_assistance', 'pickup_delivery'])
  assert.deepEqual(movedItem.items.map(item => item.sortNo), [10, 20])
  const droppedItem = moveItemTo(movedItem, 1, 0)
  assert.deepEqual(droppedItem.items.map(item => item.entryKey), ['pickup_delivery', 'roadside_assistance'])
  assert.deepEqual(droppedItem.items.map(item => item.sortNo), [10, 20])
  assert.deepEqual(withContinuousSortNo([{ sortNo: 99 }, { sortNo: 1 }]).map(item => item.sortNo), [10, 20])
})

test('保存载荷：lockVersion/targeting/组件与条目连续 sortNo、按类型仅提交受控字段', () => {
  const draft = baseDraft()
  draft.components.find(item => item.type === 'SERVICE_GRID').props = { showDivider: true }
  draft.lockVersion = 7
  draft.targeting = [{ dimension: 'loginState', operator: 'IN', values: ['LOGGED_IN'] }]
  const payload = buildServiceDraftPayload(draft, normalizeServiceMetadata(null))
  assert.equal(payload.lockVersion, 7)
  assert.deepEqual(payload.targeting, [{ dimension: 'LOGIN', operator: 'IN', values: ['LOGGED_IN'] }])
  assert.deepEqual(payload.components.map(item => item.type), ['SERVICE_BANNER', 'SERVICE_GRID', 'SERVICE_NOTICE'])
  assert.deepEqual(payload.components.map(item => item.sortNo), [10, 20, 30])
  const banner = payload.components[0]
  assert.equal(banner.intervalSeconds, 5)
  assert.equal(Object.prototype.hasOwnProperty.call(banner, 'columns'), false)
  assert.equal(banner.items[0].imageUrl, 'https://cdn.example.com/banner.png')
  assert.deepEqual(banner.items[0].target, { type: 'H5', url: 'https://h5.example.com/promo' })
  const grid = payload.components[1]
  assert.equal(grid.columns, 4)
  assert.equal(grid.style, 'GRID')
  assert.deepEqual(grid.props, { showDivider: true })
  assert.deepEqual(grid.items.map(item => item.sortNo), [10, 20])
  assert.deepEqual(grid.items[0].target, { type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'home' }})
  assert.deepEqual(grid.items[1].target, { type: 'NONE' })
  assert.equal(grid.items[1].loginRequired, true)
  const notice = payload.components[2]
  assert.equal(notice.bodyKey, 'service_notice_body')
  assert.deepEqual(notice.items, [])
  assert.equal(notice.titleKey, 'service_notice_title')
})

test('保存载荷：换行/空白 key 归一与空 titleKey 为 null', () => {
  const grid = normalizeComponent({
    type: 'SERVICE_GRID',
    titleKey: '  ',
    columns: 3,
    style: 'GRID',
    items: [
      {
        entryKey: ' pickup_delivery ',
        titleKey: ' service_pickup ',
        subtitleKey: ' ',
        badge: ' 新 ',
        icon: { kind: 'RESOURCE_KEY', value: ' icon_a ' },
        target: { type: 'NONE' }
      }
    ]
  }, normalizeServiceMetadata(null))
  const draft = normalizeDraftPage({ lockVersion: 0, components: [grid] }, normalizeServiceMetadata(null))
  const payload = buildServiceDraftPayload(draft, normalizeServiceMetadata(null))
  const item = payload.components[0].items[0]
  assert.equal(item.entryKey, 'pickup_delivery')
  assert.equal(item.titleKey, 'service_pickup')
  assert.equal(item.subtitleKey, null)
  assert.equal(item.badge, '新')
  assert.equal(item.icon.value, 'icon_a')
  assert.equal(payload.components[0].titleKey, null)
})

test('配置校验：columns 2/3/4 与 intervalSeconds 3~10，不静默纠正', () => {
  const meta = normalizeServiceMetadata(null)
  const base = baseDraft()
  assert.equal(validateServiceDraft(base, meta).valid, true)

  const invalidColumns = baseDraft()
  invalidColumns.components[1].columns = 5
  const columnsResult = validateServiceDraft(invalidColumns, meta)
  assert.equal(columnsResult.valid, false)
  assert.equal(columnsResult.errors.some(item => item.field === 'columns'), true)

  const invalidIntervalLow = baseDraft()
  invalidIntervalLow.components[0].intervalSeconds = 2
  assert.equal(validateServiceDraft(invalidIntervalLow, meta).valid, false)
  const invalidIntervalHigh = baseDraft()
  invalidIntervalHigh.components[0].intervalSeconds = 11
  assert.equal(validateServiceDraft(invalidIntervalHigh, meta).valid, false)
  const invalidIntervalFloat = baseDraft()
  invalidIntervalFloat.components[0].intervalSeconds = 5.5
  assert.equal(validateServiceDraft(invalidIntervalFloat, meta).valid, false)
})

test('组件/条目数量上限与 NOTICE 纯静态校验', () => {
  const meta = normalizeServiceMetadata({ constraints: { maxComponents: 2, maxItemsPerComponent: 1 }})
  const draft = baseDraft()
  const result = validateServiceDraft(draft, meta)
  assert.equal(result.errors.some(item => item.field === 'components' && /上限/.test(item.message)), true)
  assert.equal(result.errors.some(item => item.field === 'items' && /条目数量超过上限/.test(item.message)), true)

  const noticeDraft = normalizeDraftPage({
    components: [
      {
        type: 'SERVICE_NOTICE',
        bodyKey: '',
        items: []
      }
    ]
  }, normalizeServiceMetadata(null))
  const noticeResult = validateServiceDraft(noticeDraft, normalizeServiceMetadata(null))
  assert.equal(noticeResult.errors.some(item => item.field === 'bodyKey'), true)
  assert.equal(noticeResult.errors.some(item => item.field === 'entryKey'), true)
})

test('强兜底入口 roadside_assistance 必填且不得配置条件', () => {
  const meta = normalizeServiceMetadata(null)
  const noFallback = normalizeDraftPage({
    components: [
      {
        type: 'SERVICE_GRID',
        items: [
          {
            entryKey: 'pickup_delivery',
            titleKey: 'service_pickup_delivery',
            icon: { kind: 'RESOURCE_KEY', value: 'icon_a' },
            target: { type: 'NONE' }
          }
        ]
      }
    ]
  }, meta)
  assert.equal(hasStrongFallbackEntry(noFallback), false)
  const missing = validateServiceDraft(noFallback, meta)
  assert.equal(missing.valid, false)
  assert.equal(missing.errors.some(item => item.entryKey === 'roadside_assistance' && /缺少强兜底/.test(item.message)), true)

  const conditional = baseDraft()
  conditional.components[1].items[1].conditions = [{ dimension: 'LOGIN', operator: 'IN', values: ['true'] }]
  const conditionalResult = validateServiceDraft(conditional, meta)
  assert.equal(conditionalResult.valid, false)
  assert.equal(conditionalResult.errors.some(item => item.entryKey === 'roadside_assistance' && /默认兜底/.test(item.message)), true)
})

test('重复 entryKey 与文案 key 非法/超长校验', () => {
  const meta = normalizeServiceMetadata(null)
  const draft = baseDraft()
  draft.components.find(item => item.type === 'SERVICE_GRID').items[0].entryKey = 'banner_1'
  const duplicate = validateServiceDraft(draft, meta)
  assert.equal(duplicate.valid, false)
  assert.equal(duplicate.errors.some(item => /entryKey 在页内重复/.test(item.message)), true)

  const invalidKey = baseDraft()
  invalidKey.components[1].items[1].titleKey = '中文 key!'
  invalidKey.components[1].items[1].entryKey = 'Bad-Key'
  const result = validateServiceDraft(invalidKey, meta)
  assert.equal(result.valid, false)
  assert.equal(result.errors.some(item => item.field === 'titleKey'), true)
  assert.equal(result.errors.some(item => item.field === 'entryKey'), true)
})

test('未知组件类型不崩溃：回显保留、预览降级、校验给出警告', () => {
  const meta = normalizeServiceMetadata(null)
  const draft = normalizeDraftPage({
    components: [
      { type: 'SERVICE_GRID', items: [{ entryKey: 'roadside_assistance', titleKey: 'service_roadside', icon: { kind: 'RESOURCE_KEY', value: 'icon_a' }, target: { type: 'NONE' }}] },
      { type: 'FUTURE_DYNAMIC_BLOCK', sortNo: 20, extra: 'keep' }
    ]
  }, meta)
  assert.equal(draft.components[1].type, 'FUTURE_DYNAMIC_BLOCK')
  assert.equal(draft.components[1]._unknownType, true)
  const result = validateServiceDraft(draft, meta)
  assert.equal(result.valid, true)
  assert.equal(result.warnings.some(item => /未知/.test(item)), true)
  const payload = buildServiceDraftPayload(draft, meta)
  assert.equal(payload.components[1].type, 'FUTURE_DYNAMIC_BLOCK')
  assert.equal(payload.components[1].extra, 'keep')
})

test('预览请求参数：canonical 维度映射为后端查询参数名，只传有值项并保持 preview=true', () => {
  const params = buildPreviewRequestParams({
    APP_VERSION: '5.2.0',
    CHANNEL: 'APP',
    LOGIN: 'true',
    OWNER_BOUND: 'false',
    VEHICLE_MODEL: 'ES6',
    REGION_CODE: '310000',
    AB_BUCKET: '12',
    UNKNOWN_DIM: 'should-not-send',
    EMPTY_DIM: ''
  })
  assert.deepEqual(params, {
    preview: true,
    appVersion: '5.2.0',
    channel: 'APP',
    login: 'true',
    ownerBound: 'false',
    vehicleModel: 'ES6',
    regionCode: '310000',
    abBucket: '12'
  })
  const aliasParams = buildPreviewRequestParams({
    appVersion: '5.2.0',
    loginState: 'true',
    abBucket: []
  })
  assert.deepEqual(aliasParams, {
    preview: true,
    appVersion: '5.2.0',
    login: 'true'
  })
  assert.deepEqual(buildPreviewRequestParams(null), { preview: true })
})

test('entryKey 白名单：metadata.allowedEntryKeys 存在时按白名单校验', () => {
  const meta = normalizeServiceMetadata({
    allowedEntryKeys: ['roadside_assistance', 'pick_up_and_drop_off', 'banner_1']
  })
  const draft = baseDraft()
  const grid = draft.components.find(item => item.type === 'SERVICE_GRID')
  grid.items[0].entryKey = 'pick_up_and_drop_off'
  grid.items[0].titleKey = 'service_pickup_delivery'
  const result = validateServiceDraft(draft, meta)
  assert.equal(result.errors.some(item => item.field === 'entryKey'), false)

  grid.items[0].entryKey = 'not_allowed_entry'
  const bad = validateServiceDraft(draft, meta)
  assert.equal(bad.valid, false)
  assert.equal(bad.errors.some(item => item.field === 'entryKey' && /不在 metadata 白名单/.test(item.message)), true)
})

test('HTTPS 地址与域名白名单匹配', () => {
  const parsed = parseHttpsUrl('https://cdn.example.com/a.png')
  assert.equal(parsed.valid, true)
  assert.equal(isHostAllowed(parsed, ['cdn.example.com']), true)
  assert.equal(isHostAllowed(parsed, ['*.example.com']), true)
  assert.equal(isHostAllowed(parsed, ['https://cdn.example.com']), true)
  assert.equal(isHostAllowed(parsed, ['other.example.com']), false)
  assert.equal(parseHttpsUrl('http://cdn.example.com/a.png').valid, false)
  assert.equal(parseHttpsUrl('javascript:alert(1)').valid, false)
  assert.equal(parseHttpsUrl('https://user:pass@cdn.example.com/a.png').valid, false)
})

test('新增组件/条目默认结构符合契约', () => {
  const meta = normalizeServiceMetadata(null)
  const grid = createEmptyComponent('SERVICE_GRID', meta)
  assert.equal(grid.columns, 4)
  assert.equal(grid.style, 'GRID')
  assert.deepEqual(grid.props, {})
  assert.deepEqual(grid.items, [])
  const banner = createEmptyComponent('SERVICE_BANNER', meta)
  assert.equal(banner.intervalSeconds, 5)
  const notice = createEmptyComponent('SERVICE_NOTICE', meta)
  assert.equal(notice.bodyKey, '')
  const item = createEmptyItem('SERVICE_BANNER', 2)
  assert.equal(item.sortNo, 30)
  assert.equal(item.imageUrl, '')
  assert.deepEqual(item.target, { type: 'NONE' })
  assert.equal(normalizeItem(null, 'SERVICE_GRID', meta, 0).sortNo, 10)
})
