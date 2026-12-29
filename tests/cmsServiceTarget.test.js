const test = require('node:test')
const assert = require('node:assert/strict')

const { normalizeServiceMetadata } = require('../src/utils/cms/serviceMetadata')
const {
  normalizeTarget,
  targetToPayload,
  normalizeIcon,
  validateItemFields,
  createEmptyItem
} = require('../src/utils/cms/servicePage')

function richMetadata() {
  return normalizeServiceMetadata({
    targetTypes: ['NATIVE', 'H5', 'NONE'],
    allowedResourceKeys: ['icon_home', 'icon_service_pickup'],
    nativeRoutes: [{ code: 'servicePickup', paramKeys: ['from', 'to'] }],
    allowedH5Origins: ['h5.example.com'],
    allowedAssetHosts: ['cdn.example.com'],
    allowedEntryKeys: ['roadside_assistance', 'banner_1'],
    allowedTitleKeys: ['service_pickup_delivery', 'service_banner_1'],
    allowedSubtitleKeys: ['service_pickup_subtitle'],
    allowedBodyKeys: ['service_notice_body']
  })
}

function gridItem(overrides) {
  return Object.assign({
    entryKey: 'roadside_assistance',
    titleKey: 'service_pickup_delivery',
    subtitleKey: 'service_pickup_subtitle',
    icon: { kind: 'RESOURCE_KEY', value: 'icon_home' },
    target: { type: 'NONE' },
    badge: '新',
    loginRequired: false,
    conditions: []
  }, overrides)
}

test('目标回显归一：NATIVE/H5/NONE 与未知类型保留', () => {
  assert.deepEqual(normalizeTarget(null), { type: 'NONE' })
  assert.deepEqual(normalizeTarget({ type: 'NONE' }), { type: 'NONE' })
  assert.deepEqual(normalizeTarget({ type: 'H5', url: 'https://h5.example.com/a' }),
    { type: 'H5', url: 'https://h5.example.com/a' })
  assert.deepEqual(normalizeTarget({ type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'home' }}),
    { type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'home' }})
  assert.deepEqual(normalizeTarget({ type: 'NATIVE', refId: 'legacyRoute' }),
    { type: 'NATIVE', routeCode: 'legacyRoute', params: {}})
  assert.equal(normalizeTarget({ type: 'FUTURE' }).type, 'FUTURE')
})

test('目标提交载荷只保留判别字段', () => {
  assert.deepEqual(targetToPayload({ type: 'NONE', url: 'https://x', routeCode: 'x' }), { type: 'NONE' })
  assert.deepEqual(targetToPayload({ type: 'H5', url: ' https://h5.example.com/a ' }),
    { type: 'H5', url: 'https://h5.example.com/a' })
  assert.deepEqual(targetToPayload({ type: 'NATIVE', routeCode: ' servicePickup ', params: { from: 'home' }}),
    { type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'home' }})
})

test('目标校验：H5 必须 HTTPS 且在 metadata 域名白名单内', () => {
  const meta = richMetadata()
  const ok = validateItemFields(gridItem({ target: { type: 'H5', url: 'https://h5.example.com/promo' }}),
    'SERVICE_GRID', meta)
  assert.deepEqual(ok, [])
  const http = validateItemFields(gridItem({ target: { type: 'H5', url: 'http://h5.example.com/promo' }}),
    'SERVICE_GRID', meta)
  assert.equal(http.some(item => item.field === 'target'), true)
  const otherHost = validateItemFields(gridItem({ target: { type: 'H5', url: 'https://evil.example.com/promo' }}),
    'SERVICE_GRID', meta)
  assert.equal(otherHost.some(item => /不在白名单/.test(item.message)), true)
})

test('目标校验：NATIVE routeCode 与受控参数 key 白名单', () => {
  const meta = richMetadata()
  const ok = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'home' }}
  }), 'SERVICE_GRID', meta)
  assert.deepEqual(ok, [])
  const badRoute = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'unknownRoute', params: { from: 'home' }}
  }), 'SERVICE_GRID', meta)
  assert.equal(badRoute.some(item => /routeCode/.test(item.message) || /白名单/.test(item.message)), true)
  const badParam = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'servicePickup', params: { token: '1' }}
  }), 'SERVICE_GRID', meta)
  assert.equal(badParam.some(item => /参数键/.test(item.message)), true)
  const badParamFormat = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'servicePickup', params: { 'bad key': '1' }}
  }), 'SERVICE_GRID', meta)
  assert.equal(badParamFormat.some(item => /参数键/.test(item.message)), true)
})

test('目标校验：NATIVE 参数拒绝敏感身份参数与超长值（与后端 105024 同源）', () => {
  const meta = normalizeServiceMetadata({
    nativeRoutes: [{ code: 'servicePickup', paramKeys: ['from', 'to', 'token', 'userId'] }]
  })
  const sensitiveToken = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'servicePickup', params: { token: 'abc' }}
  }), 'SERVICE_GRID', meta)
  assert.equal(sensitiveToken.some(item => /敏感身份参数/.test(item.message)), true)
  const sensitiveUserId = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'servicePickup', params: { userId: 'u_1' }}
  }), 'SERVICE_GRID', meta)
  assert.equal(sensitiveUserId.some(item => /敏感身份参数/.test(item.message)), true)
  const tooLong = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'x'.repeat(257) }}
  }), 'SERVICE_GRID', meta)
  assert.equal(tooLong.some(item => /参数/.test(item.message) && /256/.test(item.message)), true)
  const ok = validateItemFields(gridItem({
    target: { type: 'NATIVE', routeCode: 'servicePickup', params: { from: 'home', to: 'station' }}
  }), 'SERVICE_GRID', meta)
  assert.deepEqual(ok, [])
})

test('目标校验：NONE 合法且拒绝未知目标类型', () => {
  const meta = richMetadata()
  assert.deepEqual(validateItemFields(gridItem({ target: { type: 'NONE' }}), 'SERVICE_GRID', meta), [])
  const unknown = validateItemFields(gridItem({ target: { type: 'ARTICLE' }}), 'SERVICE_GRID', meta)
  assert.equal(unknown.some(item => item.field === 'target'), true)
})

test('图标校验：RESOURCE_KEY 使用 metadata 白名单', () => {
  const meta = richMetadata()
  assert.deepEqual(validateItemFields(gridItem({ icon: { kind: 'RESOURCE_KEY', value: 'icon_home' }}),
    'SERVICE_GRID', meta), [])
  const notListed = validateItemFields(gridItem({ icon: { kind: 'RESOURCE_KEY', value: 'sf_symbol_home' }}),
    'SERVICE_GRID', meta)
  assert.equal(notListed.some(item => /图标资源 key/.test(item.message)), true)
  const empty = validateItemFields(gridItem({ icon: { kind: 'RESOURCE_KEY', value: '' }}),
    'SERVICE_GRID', meta)
  assert.equal(empty.some(item => item.field === 'icon'), true)
})

test('图标校验：IMAGE_URL 必须 HTTPS 且在图片域名白名单内', () => {
  const meta = richMetadata()
  const ok = validateItemFields(gridItem({ icon: { kind: 'IMAGE_URL', value: 'https://cdn.example.com/icon.png' }}),
    'SERVICE_GRID', meta)
  assert.deepEqual(ok, [])
  const http = validateItemFields(gridItem({ icon: { kind: 'IMAGE_URL', value: 'http://cdn.example.com/icon.png' }}),
    'SERVICE_GRID', meta)
  assert.equal(http.some(item => item.field === 'icon'), true)
  const badHost = validateItemFields(gridItem({ icon: { kind: 'IMAGE_URL', value: 'https://evil.example.com/icon.png' }}),
    'SERVICE_GRID', meta)
  assert.equal(badHost.some(item => /不在白名单/.test(item.message)), true)
  assert.deepEqual(normalizeIcon('legacy_key'), { kind: 'RESOURCE_KEY', value: 'legacy_key' })
  assert.deepEqual(normalizeIcon(null), { kind: 'RESOURCE_KEY', value: '' })
})

test('文案 key 校验：titleKey/subtitleKey/bodyKey 白名单、格式与长度', () => {
  const meta = richMetadata()
  const ok = validateItemFields(gridItem({}), 'SERVICE_GRID', meta)
  assert.deepEqual(ok, [])
  const badTitle = validateItemFields(gridItem({ titleKey: 'service_not_whitelisted' }), 'SERVICE_GRID', meta)
  assert.equal(badTitle.some(item => /白名单/.test(item.message)), true)
  const badSubtitle = validateItemFields(gridItem({ subtitleKey: '中文' }), 'SERVICE_GRID', meta)
  assert.equal(badSubtitle.some(item => item.field === 'subtitleKey'), true)
  const longBadge = validateItemFields(gridItem({ badge: '123456789012345678901234567890123' }), 'SERVICE_GRID', meta)
  assert.equal(longBadge.some(item => item.field === 'badge'), true)
  const noTitle = validateItemFields(gridItem({ titleKey: '' }), 'SERVICE_GRID', meta)
  assert.equal(noTitle.some(item => item.field === 'titleKey'), true)
})

test('BANNER 条目校验 imageUrl 必填且 HTTPS 白名单', () => {
  const meta = richMetadata()
  const item = Object.assign(createEmptyItem('SERVICE_BANNER', 0), {
    entryKey: 'banner_1',
    titleKey: 'service_banner_1',
    imageUrl: 'https://cdn.example.com/banner.png',
    target: { type: 'NONE' },
    icon: { kind: 'RESOURCE_KEY', value: '' }
  })
  assert.deepEqual(validateItemFields(item, 'SERVICE_BANNER', meta), [])
  const empty = validateItemFields({ ...item, imageUrl: '' }, 'SERVICE_BANNER', meta)
  assert.equal(empty.some(error => error.field === 'imageUrl' && /不能为空/.test(error.message)), true)
  const http = validateItemFields({ ...item, imageUrl: 'http://cdn.example.com/banner.png' }, 'SERVICE_BANNER', meta)
  assert.equal(http.some(error => error.field === 'imageUrl'), true)
  const badHost = validateItemFields({ ...item, imageUrl: 'https://evil.example.com/banner.png' }, 'SERVICE_BANNER', meta)
  assert.equal(badHost.some(error => /不在白名单/.test(error.message)), true)
})

test('entryKey 白名单：allowedEntryKeys 缺失时保持原有格式/重复校验', () => {
  const noWhitelist = normalizeServiceMetadata(null)
  assert.equal(noWhitelist.entryKeyWhitelistConfigured, false)
  const item = gridItem({ entryKey: 'pick_up_and_drop_off' })
  assert.deepEqual(validateItemFields(item, 'SERVICE_GRID', noWhitelist), [])
  const meta = richMetadata()
  const notAllowed = validateItemFields(gridItem({ entryKey: 'pick_up_and_drop_off' }), 'SERVICE_GRID', meta)
  assert.equal(notAllowed.some(error => error.field === 'entryKey' && /白名单/.test(error.message)), true)
  const allowed = validateItemFields(gridItem({ entryKey: 'roadside_assistance' }), 'SERVICE_GRID', meta)
  assert.deepEqual(allowed, [])
})
