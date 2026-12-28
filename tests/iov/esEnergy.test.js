const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const babel = require('@babel/core')

const root = path.resolve(__dirname, '../..')
const read = (...segments) => fs.readFileSync(path.join(root, ...segments), 'utf8')

const helperPath = path.join(root, 'src/views/iov/es/esMeta.js')
const transpiled = babel.transformFileSync(helperPath, {
  babelrc: false,
  configFile: false,
  plugins: ['@babel/plugin-transform-modules-commonjs']
})
const helperModule = { exports: {} }
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transpiled.code)(helperModule, helperModule.exports, require)

const {
  STATION_STATUS_OPTIONS,
  BUSINESS_STATUS_OPTIONS,
  ENTITY_STATUS_OPTIONS,
  GUN_STATUS_OPTIONS,
  SOURCE_TYPE_OPTIONS,
  DEVICE_TYPE_OPTIONS,
  OBJECT_TYPE_OPTIONS,
  optionLabel,
  optionTag,
  actionLabel,
  formatMoney,
  isValidFee,
  feeToNumberOrNull,
  normalizeQuery,
  normalizeOptions,
  normalizeDateTime,
  trimOrNull,
  toNumberOrNull,
  buildStationPayload,
  buildPilePayload,
  buildGunPayload,
  buildPricePayload,
  buildSourcePayload,
  formatSourceOptionLabel,
  normalizeSourceOptions,
  formatSourceDisplay,
  buildSourceSearchParams,
  formatStationOptionLabel,
  normalizeStationOptions,
  buildStationSearchParams,
  formatPileOptionLabel,
  normalizePileOptions,
  buildPileListParams,
  buildGunStatusQueryParams,
  validateNewGunForm,
  hasPermission,
  canManualSetGunStatus,
  isPriceKnown,
  REGION_LEVEL_OPTIONS,
  REGION_SEARCH_LIMIT,
  REGION_SEARCH_DEBOUNCE,
  REGION_UNAVAILABLE_MESSAGE,
  formatRegionOptionLabel,
  normalizeRegionOptions,
  buildRegionSearchParams,
  applyRegionSelection,
  formatRegionFallbackLabel,
  buildRegionSelectOptions,
  REGION_CASCADE_LIMIT,
  REGION_CASCADE_LEVELS,
  REGION_CITY_UNAVAILABLE_MESSAGE,
  REGION_COUNTY_UNAVAILABLE_MESSAGE,
  REGION_FALLBACK_HINT_PREFIX,
  normalizeRegionCode,
  buildRegionOptionsParams,
  parseRegionAdcode,
  matchRegionOption,
  resolveRegionBackfillPath,
  buildRegionSelectionPayload,
  isRegionLevelUnavailable,
  isRegionCascadeUnavailable,
  resolveRegionUnavailableMessage,
  buildRegionCascadeSelectOptions
} = helperModule.exports

const stationApi = read('src/api/iov/es/station.js')
const pileApi = read('src/api/iov/es/pile.js')
const gunApi = read('src/api/iov/es/gun.js')
const gunStatusApi = read('src/api/iov/es/gunStatus.js')
const priceApi = read('src/api/iov/es/price.js')
const sourceApi = read('src/api/iov/es/source.js')
const logApi = read('src/api/iov/es/log.js')
const dictApi = read('src/api/iov/es/dict.js')
const regionApi = read('src/api/iov/es/region.js')

const stationPage = read('src/views/iov/es/station/index.vue')
const gunStatusPage = read('src/views/iov/es/gunStatus/index.vue')
const sourcePage = read('src/views/iov/es/source/index.vue')
const logPage = read('src/views/iov/es/log/index.vue')
const sourceSelect = read('src/views/iov/es/components/SourceSelect.vue')
const stationSelect = read('src/views/iov/es/components/StationSelect.vue')
const regionSelect = read('src/views/iov/es/components/RegionSelect.vue')

const ALL_PERMS = [
  'iov:es:station:list',
  'iov:es:station:query',
  'iov:es:station:add',
  'iov:es:station:edit',
  'iov:es:station:publish',
  'iov:es:station:offline',
  'iov:es:station:delete',
  'iov:es:pile:list',
  'iov:es:pile:query',
  'iov:es:pile:add',
  'iov:es:pile:edit',
  'iov:es:pile:enable',
  'iov:es:pile:disable',
  'iov:es:pile:delete',
  'iov:es:gun:list',
  'iov:es:gun:query',
  'iov:es:gun:add',
  'iov:es:gun:edit',
  'iov:es:gun:enable',
  'iov:es:gun:disable',
  'iov:es:gun:delete',
  'iov:es:gunStatus:list',
  'iov:es:gunStatus:edit',
  'iov:es:price:query',
  'iov:es:price:edit',
  'iov:es:source:list',
  'iov:es:source:add',
  'iov:es:source:edit',
  'iov:es:log:query'
]

function extractPermissions(source) {
  const result = []
  const pattern = /v-hasPermi="\[([^\]]+)\]"/g
  let matched = pattern.exec(source)
  while (matched) {
    const inner = matched[1]
    const itemPattern = /'([^']+)'/g
    let item = itemPattern.exec(inner)
    while (item) {
      result.push(item[1])
      item = itemPattern.exec(inner)
    }
    matched = pattern.exec(source)
  }
  return result
}

test('API 契约：统一 /iov-es/api/mpt/energy 前缀、端点/方法/参数严格对齐 §3.2', () => {
  for (const source of [stationApi, pileApi, gunApi, gunStatusApi, priceApi, sourceApi, logApi, dictApi]) {
    assert.ok(source.includes("'/iov-es/api/mpt/energy'"), '管理端前缀必须为 /iov-es/api/mpt/energy')
    assert.ok(source.includes("from '@/utils/request'"), '统一走 request 封装')
  }

  assert.ok(stationApi.includes("'/station/v1/list'") && stationApi.includes('method: \'get\''))
  assert.ok(stationApi.includes("'/station/v1/' + stationId"))
  assert.ok(stationApi.includes("method: 'post'") && stationApi.includes("method: 'put'") && stationApi.includes("method: 'delete'"))
  assert.ok(stationApi.includes("'/publish'") && stationApi.includes("'/offline'"))
  assert.ok(stationApi.includes('params: query'))

  assert.ok(pileApi.includes("'/pile/v1/list'") && pileApi.includes("'/pile/v1/' + pileId"))
  for (const suffix of ['/enable', '/disable']) {
    assert.ok(pileApi.includes("'" + suffix + "'"), '桩端点缺少 ' + suffix)
  }
  assert.ok(gunApi.includes("'/gun/v1/list'") && gunApi.includes("'/gun/v1/' + gunId"))
  for (const suffix of ['/enable', '/disable']) {
    assert.ok(gunApi.includes("'" + suffix + "'"), '枪端点缺少 ' + suffix)
  }
  assert.ok(gunStatusApi.includes("'/gunStatus/v1/list'"))
  assert.ok(gunStatusApi.includes("'/gunStatus/v1/' + gunId"))
  assert.ok(gunStatusApi.includes('data: { status: status }'), '设置枪状态请求体仅 status')
  assert.ok(priceApi.includes("'/price/v1/' + stationId"))
  assert.ok(sourceApi.includes("'/source/v1/list'") && sourceApi.includes("'/source/v1'"))
  assert.ok(logApi.includes("'/log/v1/list'"))
  assert.ok(dictApi.includes("'/dict/interface-standard/options'"))
  assert.ok(regionApi.includes("'/iov-es/api/mpt/energy'"), '行政区划接口前缀为 /iov-es/api/mpt/energy')
  assert.ok(regionApi.includes("'/region/v1/options'"), '行政区划选项端点对齐 §1.3')
  assert.ok(regionApi.includes("method: 'get'") && regionApi.includes('params: query'))
})

test('枚举文案与标签色覆盖 §7 全部受控值，未知值有兜底', () => {
  assert.equal(optionLabel(STATION_STATUS_OPTIONS, 'DRAFT'), '草稿')
  assert.equal(optionLabel(STATION_STATUS_OPTIONS, 'PUBLISHED'), '已上架')
  assert.equal(optionLabel(STATION_STATUS_OPTIONS, 'OFFLINE'), '已下架')
  assert.equal(optionTag(STATION_STATUS_OPTIONS, 'PUBLISHED'), 'success')
  assert.equal(optionLabel(STATION_STATUS_OPTIONS, 'FUTURE'), 'FUTURE')
  assert.equal(optionTag(STATION_STATUS_OPTIONS, 'FUTURE'), 'info')
  assert.equal(optionLabel(STATION_STATUS_OPTIONS, null), '--')

  assert.equal(optionLabel(BUSINESS_STATUS_OPTIONS, 'OPERATING'), '营业中')
  assert.equal(optionLabel(BUSINESS_STATUS_OPTIONS, 'SUSPENDED'), '暂停营业')
  assert.equal(optionLabel(BUSINESS_STATUS_OPTIONS, 'CLOSED'), '停业')
  assert.equal(optionLabel(BUSINESS_STATUS_OPTIONS, 'UNKNOWN'), '未知')

  assert.equal(optionLabel(ENTITY_STATUS_OPTIONS, 'ENABLED'), '启用')
  assert.equal(optionLabel(ENTITY_STATUS_OPTIONS, 'DISABLED'), '停用')

  assert.equal(optionLabel(GUN_STATUS_OPTIONS, 'IDLE'), '空闲')
  assert.equal(optionLabel(GUN_STATUS_OPTIONS, 'IN_USE'), '使用中')
  assert.equal(optionLabel(GUN_STATUS_OPTIONS, 'FAULT'), '故障')
  assert.equal(optionLabel(GUN_STATUS_OPTIONS, 'OFFLINE'), '离线')
  assert.equal(optionLabel(GUN_STATUS_OPTIONS, 'UNKNOWN'), '未知')

  assert.equal(optionLabel(SOURCE_TYPE_OPTIONS, 'SELF_SIMULATED'), '自建模拟')
  assert.equal(optionLabel(SOURCE_TYPE_OPTIONS, 'SELF_REAL'), '自建真实')
  assert.equal(optionLabel(SOURCE_TYPE_OPTIONS, 'THIRD_PARTY'), '第三方')

  assert.equal(optionLabel(DEVICE_TYPE_OPTIONS, 'AC'), '交流')
  assert.equal(optionLabel(DEVICE_TYPE_OPTIONS, 'DC'), '直流')
  assert.equal(optionLabel(DEVICE_TYPE_OPTIONS, 'AC_DC'), '交直流一体')
  assert.equal(optionLabel(DEVICE_TYPE_OPTIONS, 'OTHER'), '其他')

  assert.deepEqual(OBJECT_TYPE_OPTIONS.map(item => item.value),
    ['STATION', 'PILE', 'GUN', 'PRICE', 'SOURCE', 'GUN_STATUS'])

  assert.equal(actionLabel('CREATE'), '新增')
  assert.equal(actionLabel('GUN_STATUS_SET'), '设置枪状态')
  assert.equal(actionLabel('PRICE_UPDATE'), '更新价格')
  assert.equal(actionLabel('SOURCE_CREATE'), '新增来源')
  assert.equal(actionLabel('FUTURE_ACTION'), 'FUTURE_ACTION')
  assert.equal(actionLabel(null), '--')
})

test('金额展示与精度校验：null=未知，非空固定两位小数，最多两位且非负', () => {
  assert.equal(formatMoney(null), '未知')
  assert.equal(formatMoney(undefined), '未知')
  assert.equal(formatMoney(''), '未知')
  assert.equal(formatMoney(1.2), '1.20')
  assert.equal(formatMoney('0'), '0.00')
  assert.equal(formatMoney(12.345), '12.35')

  assert.equal(isValidFee(''), true)
  assert.equal(isValidFee(null), true)
  assert.equal(isValidFee('0'), true)
  assert.equal(isValidFee('1.23'), true)
  assert.equal(isValidFee('12.3'), true)
  assert.equal(isValidFee('1.234'), false, '超过两位小数非法')
  assert.equal(isValidFee('-1'), false, '负数非法')
  assert.equal(isValidFee('abc'), false)
  assert.equal(isValidFee('1000000'), false, '超过 DECIMAL(8,2) 上限')

  assert.equal(feeToNumberOrNull(''), null)
  assert.equal(feeToNumberOrNull(' 1.20 '), 1.2)
  assert.equal(feeToNumberOrNull(0), 0)
})

test('查询参数与选项归一化：空值不传、字符串去空白、兼容多种选项结构', () => {
  assert.deepEqual(normalizeQuery({
    pageNum: 1,
    nameKeyword: '  站点  ',
    stationCode: '',
    sourceId: null,
    status: undefined,
    adcode: '440300'
  }), {
    pageNum: 1,
    nameKeyword: '站点',
    adcode: '440300'
  })

  assert.deepEqual(normalizeOptions([{ value: 'GB/T 20234.3', label: 'GB/T 20234.3' }]),
    [{ value: 'GB/T 20234.3', label: 'GB/T 20234.3' }])
  assert.deepEqual(normalizeOptions([{ code: 'OTHER', name: '其他' }]),
    [{ value: 'OTHER', label: '其他' }])
  assert.deepEqual(normalizeOptions(['A', 'B']), [{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }])
  assert.deepEqual(normalizeOptions({ items: [{ value: 'A' }] }), [{ value: 'A', label: 'A' }])
  assert.deepEqual(normalizeOptions(null), [])

  const localWall = new Date(2026, 11, 28, 10, 0, 0, 0).toISOString()
  assert.match(localWall, /Z$/)
  assert.equal(normalizeDateTime('2026-12-28 10:00:00'), localWall, '本地墙钟按浏览器本地时区转 UTC ISO')
  assert.equal(normalizeDateTime(' 2026-12-28T10:00:00 '), localWall, '无偏移 ISO 墙钟同样按本地时区转 UTC')
  assert.equal(normalizeDateTime('2026-12-28 10:00'), localWall)
  assert.equal(normalizeDateTime('2026-12-28 10:00:00.5'),
    new Date(2026, 11, 28, 10, 0, 0, 500).toISOString())
  assert.equal(normalizeDateTime('2026-12-28T08:00:00Z'), '2026-12-28T08:00:00.000Z', '已带 Z 按绝对时刻输出')
  assert.equal(normalizeDateTime('2026-12-28T16:00:00+08:00'), '2026-12-28T08:00:00.000Z', '带偏移按绝对时刻输出')
  const instant = Date.UTC(2026, 11, 28, 8, 0, 0)
  assert.equal(normalizeDateTime(new Date(instant)), '2026-12-28T08:00:00.000Z')
  assert.equal(normalizeDateTime(instant), '2026-12-28T08:00:00.000Z')
  assert.equal(normalizeDateTime(String(instant)), '2026-12-28T08:00:00.000Z')
  assert.equal(normalizeDateTime(''), null)
  assert.equal(normalizeDateTime('   '), null)
  assert.equal(normalizeDateTime(null), null)
  assert.equal(normalizeDateTime(undefined), null)
  assert.equal(normalizeDateTime('not-a-time'), null)
  assert.equal(normalizeDateTime(new Date('invalid')), null)
  assert.equal(normalizeDateTime('2026-02-30 10:00:00'), null, '不存在的日期不得滚转')
  assert.equal(normalizeDateTime('2026-12-28 25:00:00'), null)
  assert.equal(trimOrNull('  x '), 'x')
  assert.equal(trimOrNull('   '), null)
  assert.equal(toNumberOrNull(''), null)
  assert.equal(toNumberOrNull('113.944'), 113.944)
  assert.equal(toNumberOrNull('abc'), null)
})

test('站点请求体：原始坐标+声明坐标系提交、空值转 null、编辑携带 id', () => {
  const payload = buildStationPayload({
    id: 12,
    stationCode: ' ST-SZ-001 ',
    sourceId: ' SELF-1 ',
    stationName: ' 深圳湾充电站 ',
    adcode: '440305',
    regionName: '南山区',
    address: ' 科技园 ',
    longitude: '113.944123',
    latitude: '22.533456',
    coordinateSystem: 'GCJ02',
    entranceLongitude: '113.9442',
    entranceLatitude: '22.5335',
    businessHours: '00:00-24:00',
    servicePhone: '400-000-0000',
    parkingInfo: '首小时免停',
    businessStatus: 'OPERATING',
    externalId: 'EXT-1',
    sourceUpdateTime: '2026-12-28 10:00:00'
  })
  assert.equal(payload.id, 12)
  assert.equal(payload.stationCode, 'ST-SZ-001')
  assert.equal(payload.longitude, 113.944123)
  assert.equal(payload.latitude, 22.533456)
  assert.equal(payload.coordinateSystem, 'GCJ02')
  assert.equal(payload.entranceLongitude, 113.9442)
  assert.equal(payload.businessStatus, 'OPERATING')
  assert.equal(payload.parkingInfo, '首小时免停')
  assert.equal(payload.externalId, 'EXT-1')
  assert.equal(payload.sourceUpdateTime, new Date(2026, 11, 28, 10, 0, 0, 0).toISOString(), '时间入参转带 Z 的 UTC ISO')

  const draft = buildStationPayload({ stationCode: 'ST-1' })
  assert.equal(Object.prototype.hasOwnProperty.call(draft, 'id'), false, '新增不携带 id')
  assert.equal(draft.stationName, null)
  assert.equal(draft.longitude, null)
  assert.equal(draft.businessStatus, null)
  assert.equal(draft.sourceUpdateTime, null)
})

test('桩/枪/价格/来源请求体：字段对齐 §2，停车费不在价格接口', () => {
  const pile = buildPilePayload({
    id: 3,
    stationId: 1,
    pileCode: ' P-1 ',
    pileName: ' 1号桩 ',
    deviceType: 'DC',
    ratedPower: '120.50',
    manufacturer: '厂商',
    sourceId: 'S1',
    externalId: 'E1',
    sourceUpdateTime: '2026-12-28 11:30:00'
  })
  assert.equal(pile.id, 3)
  assert.equal(pile.stationId, 1)
  assert.equal(pile.pileCode, 'P-1')
  assert.equal(pile.ratedPower, 120.5)
  assert.equal(pile.deviceType, 'DC')
  assert.equal(pile.sourceUpdateTime, new Date(2026, 11, 28, 11, 30, 0, 0).toISOString())

  const gun = buildGunPayload({
    id: 4,
    pileId: 3,
    gunCode: ' G-1 ',
    interfaceStandard: 'GB/T 20234.3',
    ratedPower: '60',
    voltageRange: '500-750V',
    currentRange: '0-250A',
    sourceId: '',
    externalId: null,
    sourceUpdateTime: '2026-12-28 12:15:00'
  })
  assert.equal(gun.id, 4)
  assert.equal(gun.pileId, 3)
  assert.equal(gun.gunCode, 'G-1')
  assert.equal(gun.ratedPower, 60)
  assert.equal(gun.interfaceStandard, 'GB/T 20234.3')
  assert.equal(gun.sourceId, null)
  assert.equal(gun.externalId, null)
  assert.equal(gun.sourceUpdateTime, new Date(2026, 11, 28, 12, 15, 0, 0).toISOString())

  const price = buildPricePayload({
    electricityFee: '1.20',
    serviceFee: '',
    effectiveTime: '2026-12-28T12:00:00',
    priceDesc: ' 峰谷电价 ',
    parkingInfo: '不应提交'
  })
  assert.deepEqual(price, {
    electricityFee: 1.2,
    serviceFee: null,
    effectiveTime: new Date(2026, 11, 28, 12, 0, 0, 0).toISOString(),
    priceDesc: '峰谷电价'
  })
  assert.equal(Object.prototype.hasOwnProperty.call(price, 'parkingInfo'), false, '停车费在站点接口维护')

  const source = buildSourcePayload({
    id: 8,
    sourceType: 'THIRD_PARTY',
    sourceId: ' SRC-3 ',
    sourceName: ' 第三方运营商 ',
    sourceDesc: ' 说明 ',
    externalOperatorId: 'OP-1',
    contact: '13800000000'
  })
  assert.equal(source.id, 8)
  assert.equal(source.sourceType, 'THIRD_PARTY')
  assert.equal(source.sourceId, 'SRC-3')
  assert.equal(source.sourceName, '第三方运营商')
  assert.equal(source.externalOperatorId, 'OP-1')
})

test('权限与枪状态规则：29 条权限点全覆盖、真实来源不可手工设置、价格已知判定', () => {
  const stationPerms = extractPermissions(stationPage)
  const gunStatusPerms = extractPermissions(gunStatusPage)
  const sourcePerms = extractPermissions(sourcePage)
  const logPerms = extractPermissions(logPage)

  for (const code of ALL_PERMS) {
    const hit = stationPerms.includes(code) || gunStatusPerms.includes(code)
      || sourcePerms.includes(code) || logPerms.includes(code)
    assert.ok(hit, '页面未绑定权限码: ' + code)
  }
  assert.deepEqual(Array.from(new Set(stationPerms)).sort(),
    ALL_PERMS.filter(code => !/^iov:es:(gunStatus|source|log):/.test(code)).sort(),
    '站点页权限码应覆盖 station/pile/gun/price 共 23 条')
  assert.deepEqual(Array.from(new Set(gunStatusPerms)).sort(),
    ['iov:es:gun:add', 'iov:es:gunStatus:edit', 'iov:es:gunStatus:list'])
  assert.deepEqual(Array.from(new Set(sourcePerms)).sort(),
    ['iov:es:source:add', 'iov:es:source:edit', 'iov:es:source:list'])
  assert.deepEqual(Array.from(new Set(logPerms)), ['iov:es:log:query'])

  assert.equal(hasPermission(['*:*:*'], 'iov:es:station:query'), true)
  assert.equal(hasPermission(['iov:es:station:query'], 'iov:es:station:edit'), false)
  assert.equal(hasPermission(null, 'iov:es:station:query'), false)

  assert.equal(canManualSetGunStatus({ simulated: true }), true)
  assert.equal(canManualSetGunStatus({ simulated: false }), false)
  assert.equal(canManualSetGunStatus({ sourceType: 'SELF_SIMULATED' }), true)
  assert.equal(canManualSetGunStatus({ sourceType: 'SELF_REAL' }), false)
  assert.equal(canManualSetGunStatus({ sourceType: 'THIRD_PARTY' }), false)
  assert.equal(canManualSetGunStatus(null), false)

  assert.equal(isPriceKnown({ known: true, electricityFee: null, serviceFee: null }), true)
  assert.equal(isPriceKnown({ known: false, electricityFee: 1, serviceFee: 1 }), false)
  assert.equal(isPriceKnown({ electricityFee: 1.2, serviceFee: 0.8 }), true)
  assert.equal(isPriceKnown({ electricityFee: 1.2, serviceFee: null }), false)
  assert.equal(isPriceKnown(null), false)
})

test('站点页接线：列表筛选/表单字段/桩枪层级维护/价格/确认与失败提示', () => {
  for (const keyword of ['nameKeyword', 'stationCode', 'adcode', 'sourceId', 'status', 'businessStatus']) {
    assert.ok(stationPage.includes(keyword), '站点筛选缺少 ' + keyword)
  }
  assert.ok(stationPage.includes('v-hasPermi="[\'iov:es:station:list\']"'), '页面自身权限绑定 station:list')
  assert.ok(stationPage.includes('listStation(normalizeQuery(this.queryParams))'))
  assert.ok(stationPage.includes('getStation(row.id)'))
  assert.ok(stationPage.includes('addStation(payload)') && stationPage.includes('updateStation(payload)'))
  assert.ok(stationPage.includes('publishStation(row.id)'))
  assert.ok(stationPage.includes('offlineStation(row.id)'))
  assert.ok(stationPage.includes('deleteStation(row.id)'))
  assert.ok(stationPage.includes("this.$modal.confirm("), '上下架/删除必须确认')
  assert.ok(stationPage.includes('.catch(() => {})'), '操作失败需捕获（错误提示由拦截器统一展示）')

  assert.ok(stationPage.includes('parkingInfo') && stationPage.includes('businessStatus'), '站点字段对齐契约')
  assert.ok(stationPage.includes('coordinateSystem'), '必须支持坐标系选择')
  assert.ok(stationPage.includes('归一化为 WGS-84'), '必须提示坐标由后端归一化')
  assert.ok(stationPage.includes('origLongitude') && stationPage.includes('origLatitude'), '编辑时回填原始坐标')
  assert.ok(stationPage.includes('getInterfaceStandardOptions'), '接口标准选项取字典接口')

  assert.ok(stationPage.includes('listPile({ stationId: this.detailStation.id'))
  assert.ok(stationPage.includes('listGun({ pileId: pile.id'))
  assert.ok(stationPage.includes('addPile(payload)') && stationPage.includes('updatePile(payload)'))
  assert.ok(stationPage.includes('enablePile(row.id)') && stationPage.includes('disablePile(row.id)') && stationPage.includes('deletePile(row.id)'))
  assert.ok(stationPage.includes('getPile(row.id)'))
  assert.ok(stationPage.includes('addGun(payload)') && stationPage.includes('updateGun(payload)'))
  assert.ok(stationPage.includes('enableGun(gun.id)') && stationPage.includes('disableGun(gun.id)') && stationPage.includes('deleteGun(gun.id)'))
  assert.ok(stationPage.includes('getGun(gun.id)'))
  assert.ok(stationPage.includes('getStationPrice(this.detailStation.id)'))
  assert.ok(stationPage.includes('updateStationPrice(this.detailStation.id, payload)'))
  assert.ok(stationPage.includes('buildPricePayload(this.priceForm)'))
  assert.ok(stationPage.includes('formatMoney') && stationPage.includes('留空表示未知'))
  assert.ok(stationPage.includes('el-drawer'), '详情使用右侧抽屉展示层级')
})

test('枪状态/来源/操作记录页接线：筛选、设置状态、来源维护与日志查询', () => {
  assert.ok(gunStatusPage.includes('v-hasPermi="[\'iov:es:gunStatus:list\']"'))
  assert.ok(gunStatusPage.includes('listGunStatus(buildGunStatusQueryParams(this.queryParams))'))
  assert.ok(gunStatusPage.includes('setGunStatus(this.statusForm.gunId, this.statusForm.status)'))
  assert.ok(gunStatusPage.includes('canManualSetGunStatus'))
  assert.ok(gunStatusPage.includes('已过期') && gunStatusPage.includes('模拟') && gunStatusPage.includes('真实'))
  for (const status of ['IDLE', 'IN_USE', 'FAULT', 'OFFLINE', 'UNKNOWN']) {
    assert.ok(JSON.stringify(GUN_STATUS_OPTIONS).includes(status), '枪状态枚举缺少 ' + status)
  }
  assert.ok(gunStatusPage.includes('this.$modal.msgWarning(\'真实来源枪状态不可手工设置\')'))

  assert.ok(sourcePage.includes('v-hasPermi="[\'iov:es:source:list\']"'))
  assert.ok(sourcePage.includes('listSource(normalizeQuery(this.queryParams))'))
  assert.ok(sourcePage.includes('addSource(payload)') && sourcePage.includes('updateSource(payload)'))
  assert.ok(sourcePage.includes('SELF_SIMULATED') || sourcePage.includes('sourceTypeOptions'))
  assert.ok(sourcePage.includes('sourceDesc') && sourcePage.includes('externalOperatorId') && sourcePage.includes('contact'))
  assert.ok(sourcePage.includes('label="来源名称"'), '界面标签保留来源名称')
  assert.ok(sourcePage.includes('v-model="queryParams.keyword"'), '来源名称筛选须提交 keyword')
  assert.ok(sourcePage.includes('placeholder="请输入来源名称/标识/说明"'))
  assert.ok(!sourcePage.includes('queryParams.sourceName'), '不得提交后端忽略的 sourceName')
  assert.ok(sourcePage.includes('keyword: undefined'), 'queryParams/resetQuery 使用 keyword')

  assert.ok(logPage.includes('v-hasPermi="[\'iov:es:log:query\']"'))
  assert.ok(logPage.includes('listLog(this.buildQuery())'))
  assert.ok(logPage.includes('startTime') && logPage.includes('endTime'))
  assert.ok(logPage.includes('normalizeDateTime(this.timeRange[0])'), '开始时间须按本地时区转绝对时刻')
  assert.ok(logPage.includes('normalizeDateTime(this.timeRange[1])'), '结束时间须按本地时区转绝对时刻')
  assert.ok(!logPage.includes(".replace(' ', 'T')"), '不得再直接拼无偏移 ISO 墙钟')
  for (const field of ['objectType', 'objectId', 'operatorId', 'operateTime', 'action', 'detail']) {
    assert.ok(logPage.includes(field), '日志页缺少字段 ' + field)
  }
})

test('来源下拉选项格式化与远程搜索参数：类型标签/名称标识/清空语义', () => {
  const simulated = { sourceType: 'SELF_SIMULATED', sourceId: 'SIM-001', sourceName: '模拟运营商' }
  assert.equal(formatSourceOptionLabel(simulated), '自建模拟 · 模拟运营商（SIM-001）')
  assert.equal(formatSourceOptionLabel({ sourceType: 'SELF_REAL', sourceId: 'REAL-1' }), '自建真实 · REAL-1')
  assert.equal(formatSourceOptionLabel({ sourceType: 'THIRD_PARTY', sourceId: 'TP-1', sourceName: 'TP-1' }), '第三方 · TP-1')
  assert.equal(formatSourceOptionLabel(null), '')

  const options = normalizeSourceOptions({
    items: [
      simulated,
      { sourceType: 'SELF_REAL', sourceId: 'REAL-1', sourceName: '真实运营商' },
      { sourceType: 'SELF_REAL', sourceId: 'REAL-1', sourceName: '重复项' },
      { sourceType: 'THIRD_PARTY', sourceName: '缺少标识' }
    ]
  })
  assert.equal(options.length, 2)
  assert.deepEqual(options[0], {
    value: 'SIM-001',
    label: '自建模拟 · 模拟运营商（SIM-001）',
    displayText: '模拟运营商（SIM-001）',
    sourceId: 'SIM-001',
    sourceName: '模拟运营商',
    sourceType: 'SELF_SIMULATED'
  })
  assert.equal(options[1].value, 'REAL-1')
  assert.equal(options[1].label, '自建真实 · 真实运营商（REAL-1）')
  assert.deepEqual(normalizeSourceOptions(['S-1', 'S-2']).map(item => item.label), ['S-1', 'S-2'])

  assert.equal(formatSourceDisplay('SIM-001', options), '模拟运营商（SIM-001）')
  assert.equal(formatSourceDisplay('UNKNOWN-ID', options), 'UNKNOWN-ID', '映射不到时显示原 id')
  assert.equal(formatSourceDisplay('', options), '--')
  assert.equal(formatSourceDisplay(null, options), '--')

  assert.deepEqual(buildSourceSearchParams('  模拟 '), { keyword: '模拟', pageNum: 1, pageSize: 50 })
  assert.deepEqual(buildSourceSearchParams(''), { keyword: '', pageNum: 1, pageSize: 50 })
  assert.deepEqual(buildSourceSearchParams(undefined), { keyword: '', pageNum: 1, pageSize: 50 })

  // 清空语义：SourceSelect 清空 emit ''，payload 空来源转 null（后端按 SELF_SIMULATED 处理）
  assert.equal(buildStationPayload({ stationCode: 'ST-1', sourceId: '' }).sourceId, null)
  assert.equal(buildPilePayload({ pileCode: 'P-1', sourceId: '   ' }).sourceId, null)
  assert.equal(buildGunPayload({ gunCode: 'G-1', sourceId: null }).sourceId, null)
  assert.equal(buildGunPayload({ gunCode: 'G-1', sourceId: ' SIM-001 ' }).sourceId, 'SIM-001')

  assert.ok(sourceSelect.includes("hasPermission(this.permissions, 'iov:es:source:list')"), '来源下拉须校验 source:list 权限')
  assert.ok(sourceSelect.includes('buildSourceSearchParams(keyword)'), '远程搜索须调用来源列表 keyword 参数')
  assert.ok(sourceSelect.includes('listSource('), '来源选项来自来源管理列表接口')
  assert.ok(sourceSelect.includes('clearable'), '来源下拉支持清空')
  assert.ok(sourceSelect.includes("this.$emit('input', '')"), '清空 emit 空字符串')
  assert.ok(sourceSelect.includes('无可选来源（无来源查看权限）'), '无权限时给出降级提示')
  assert.ok(sourceSelect.includes('来源加载失败，可手动输入来源标识'), '加载失败降级为输入回退')
  assert.ok(sourceSelect.includes('self.sourceId = current') || sourceSelect.includes('value: current'), '编辑回填兜底显示 sourceId')
})

test('站点/桩/枪来源下拉与列表来源名称映射接线', () => {
  assert.equal(formatStationOptionLabel({ id: 1, stationName: '深圳湾站', stationCode: 'ST-001' }), '深圳湾站（ST-001）')
  assert.equal(formatStationOptionLabel({ id: 1, stationCode: 'ST-001' }), 'ST-001')
  const stationOptions = normalizeStationOptions({ items: [{ id: 1, stationName: '深圳湾站', stationCode: 'ST-001' }, { id: 2, stationName: '科技园站' }] })
  assert.equal(stationOptions[0].label, '深圳湾站（ST-001）')
  assert.equal(stationOptions[1].label, '科技园站（2）')
  assert.deepEqual(buildStationSearchParams(' 深圳 '), { nameKeyword: '深圳', pageNum: 1, pageSize: 50 })
  assert.equal(formatPileOptionLabel({ id: 8, pileName: '1号桩', pileCode: 'P-001' }), '1号桩（P-001）')
  assert.equal(formatPileOptionLabel({ id: 8, pileCode: 'P-001' }), 'P-001')
  const pileOptions = normalizePileOptions({ items: [{ id: 8, pileName: '1号桩', pileCode: 'P-001' }] })
  assert.deepEqual(pileOptions, [{ value: 8, label: '1号桩（P-001）' }])
  assert.deepEqual(buildPileListParams(3), { stationId: 3, pageNum: 1, pageSize: 100 })

  assert.ok(stationPage.includes('label-width="88px"'), '搜索栏标签宽度需容纳四字标签不换行')
  assert.ok(stationPage.includes('label="站点名称"'), '搜索标签改为站点名称')
  assert.ok(stationPage.includes('placeholder="请输入站点名称关键字"'))
  assert.ok(stationPage.includes('<source-select v-model="queryParams.sourceId"'), '搜索栏来源标识改为来源下拉')
  assert.ok(stationPage.includes('<source-select v-model="stationForm.sourceId"'), '站点表单来源改为来源下拉')
  assert.ok(stationPage.includes('<source-select v-model="pileForm.sourceId"'), '桩表单来源改为来源下拉')
  assert.ok(stationPage.includes('<source-select v-model="gunForm.sourceId"'), '枪表单来源改为来源下拉')
  assert.ok(!/<el-input[^>]*v-model="(queryParams|stationForm|pileForm|gunForm)\.sourceId"/.test(stationPage),
    '来源字段不得再使用手填文本输入框')
  assert.ok(stationPage.includes('loadSourceCatalog'), '站点页加载来源列表供列表映射')
  assert.ok(stationPage.includes('formatSourceDisplay'), '列表/详情来源展示复用映射函数')
  assert.ok(stationPage.includes('sourceText(scope.row.sourceId)'), '站点/桩/枪列表映射显示来源名称+标识')
  assert.ok(stationPage.includes('sourceText(detailStation.sourceId)'), '站点详情展示来源名称+标识')
  assert.ok(stationPage.includes('sourceText(pileDetail.sourceId)') && stationPage.includes('sourceText(gunDetail.sourceId)'))
  assert.ok(stationPage.includes('iov:es:source:list'), '来源目录加载受 source:list 权限控制')
  assert.ok(sourcePage.includes('来源登记用于站点/桩/枪的『来源标识』下拉选择，请先在此维护来源'), '来源页顶部说明')

  assert.ok(stationSelect.includes("hasPermission(this.permissions, 'iov:es:station:list')"), '站点下拉校验 station:list 权限')
  assert.ok(stationSelect.includes('buildStationSearchParams(keyword)'), '站点远程搜索走 nameKeyword')
  assert.ok(stationSelect.includes('listStation('))
  assert.ok(stationSelect.includes('无可选站点（无站点查看权限）'), '无权限站点下拉提示')
})

test('枪状态查询参数与新增枪表单校验/payload 组装', () => {
  assert.deepEqual(buildGunStatusQueryParams({
    pageNum: 1,
    pageSize: 20,
    stationId: 5,
    gunCode: '  G-001 ',
    status: 'IDLE',
    gunId: 'ignored'
  }), { pageNum: 1, pageSize: 20, stationId: 5, gunCode: 'G-001', status: 'IDLE' })
  assert.deepEqual(buildGunStatusQueryParams({
    pageNum: 2,
    pageSize: 20,
    stationId: '',
    gunCode: '   ',
    status: undefined
  }), { pageNum: 2, pageSize: 20 })

  assert.deepEqual(validateNewGunForm({
    stationId: 1,
    pileId: 8,
    gunCode: 'G-1',
    interfaceStandard: 'GB/T 20234.3',
    ratedPower: '60.5'
  }), [])
  assert.deepEqual(validateNewGunForm({}), [
    '请选择所属站点',
    '请选择所属桩',
    '枪编码不能为空',
    '请选择接口标准'
  ])
  assert.deepEqual(validateNewGunForm({
    stationId: 1,
    pileId: 8,
    gunCode: 'G-1',
    interfaceStandard: 'GB/T 20234.3',
    ratedPower: '60.555'
  }), ['额定功率须为非负数字，最多两位小数'])

  const localTime = '2026-12-28 12:15:00'
  const payload = buildGunPayload({
    stationId: 1,
    pileId: 8,
    gunCode: ' G-1 ',
    interfaceStandard: 'GB/T 20234.3',
    ratedPower: '60',
    voltageRange: '500-750V',
    currentRange: '0-250A',
    sourceId: '',
    externalId: 'EXT-G1',
    sourceUpdateTime: localTime
  })
  assert.deepEqual(payload, {
    pileId: 8,
    gunCode: 'G-1',
    interfaceStandard: 'GB/T 20234.3',
    ratedPower: 60,
    voltageRange: '500-750V',
    currentRange: '0-250A',
    sourceId: null,
    externalId: 'EXT-G1',
    sourceUpdateTime: new Date(2026, 11, 28, 12, 15, 0, 0).toISOString()
  })
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'stationId'), false, '枪保存 payload 不包含页面辅助字段 stationId')
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'id'), false)

  assert.ok(gunStatusPage.includes("v-hasPermi=\"['iov:es:gun:add']\""), '新增枪按钮绑定 gun:add 权限')
  assert.ok(gunStatusPage.includes('listGunStatus(buildGunStatusQueryParams(this.queryParams))'))
  assert.ok(gunStatusPage.includes('addGun(payload)'), '新增枪复用 gun POST 接口')
  assert.ok(gunStatusPage.includes('buildGunPayload(this.gunForm)'), '新增枪复用 buildGunPayload')
  assert.ok(gunStatusPage.includes('validateNewGunForm(this.gunForm)'), '新增枪校验复用纯函数')
  assert.ok(gunStatusPage.includes('SourceSelect') && gunStatusPage.includes('StationSelect'), '新增枪复用来源/站点下拉组件')
  assert.ok(gunStatusPage.includes('getInterfaceStandardOptions'), '接口标准取字典选项接口')
  assert.ok(gunStatusPage.includes('listPile(normalizeQuery(buildPileListParams(stationId)))'), '所属桩按站点加载')
  assert.ok(gunStatusPage.includes('handleGunStationChange'), '站点切换清空桩选择')
  assert.ok(gunStatusPage.includes('sourceUpdateTime'), '新增枪表单含来源更新时间')
  for (const field of ['stationId', 'pileId', 'gunCode', 'interfaceStandard', 'ratedPower', 'voltageRange', 'currentRange', 'sourceId', 'externalId']) {
    assert.ok(gunStatusPage.includes(field), '新增枪表单缺少字段 ' + field)
  }
  assert.ok(gunStatusPage.includes('prop="stationId"') && gunStatusPage.includes('prop="gunCode"'), '筛选条件改为所属站点/枪编码')
  assert.ok(!gunStatusPage.includes('v-model="queryParams.gunId"'), '枪状态筛选不再使用 gunId 输入框')
  assert.ok(gunStatusPage.includes('gunCode: undefined') && gunStatusPage.includes('stationId: undefined'))
})

test('行政区划纯函数：选项归一化/展示 label/搜索参数/回填与兜底显示', () => {
  assert.deepEqual(REGION_LEVEL_OPTIONS.map(item => item.value), ['PROVINCE', 'CITY', 'COUNTY'])
  assert.equal(REGION_SEARCH_LIMIT, 30)
  assert.equal(REGION_SEARCH_DEBOUNCE, 250)
  assert.equal(REGION_UNAVAILABLE_MESSAGE, '行政区划数据暂不可用，可手动输入 6 位行政区划代码')

  assert.equal(formatRegionOptionLabel({ code: '440305', name: '南山区', fullName: '广东省 深圳市 南山区' }),
    '广东省 深圳市 南山区（440305）')
  assert.equal(formatRegionOptionLabel({ code: '110101', name: '东城区' }), '东城区（110101）', '缺 fullName 退回 name')
  assert.equal(formatRegionOptionLabel({ code: '440305' }), '440305')
  assert.equal(formatRegionOptionLabel(null), '')
  assert.equal(formatRegionOptionLabel({ code: ' 440305 ', fullName: ' 广东省 深圳市 南山区 ' }), '广东省 深圳市 南山区（440305）')

  const options = normalizeRegionOptions({
    data: [
      {
        code: '440305',
        name: '南山区',
        fullName: '广东省 深圳市 南山区',
        level: 'COUNTY',
        provinceCode: '440000',
        cityCode: '440300',
        provinceName: '广东省',
        cityName: '深圳市'
      },
      { code: '110101', name: '东城区', fullName: '北京市 东城区', level: 'COUNTY' },
      { code: '440305', name: '重复项' },
      { code: '', name: '无代码' },
      null
    ]
  })
  assert.equal(options.length, 2)
  assert.deepEqual(options[0], {
    value: '440305',
    code: '440305',
    name: '南山区',
    fullName: '广东省 深圳市 南山区',
    level: 'COUNTY',
    provinceCode: '440000',
    cityCode: '440300',
    provinceName: '广东省',
    cityName: '深圳市',
    label: '广东省 深圳市 南山区（440305）'
  })
  assert.equal(options[1].label, '北京市 东城区（110101）')
  assert.equal(options[1].provinceCode, '')
  assert.deepEqual(normalizeRegionOptions([{ code: '440300', name: '深圳市' }])[0].label, '深圳市（440300）')
  assert.deepEqual(normalizeRegionOptions({ items: [{ code: '440000', fullName: '广东省' }] })[0].value, '440000')
  const virtualCountyOption = normalizeRegionOptions([{
    code: '441900',
    name: '东莞市',
    fullName: '广东省 东莞市',
    level: 'COUNTY',
    provinceCode: '440000',
    cityCode: '441900',
    provinceName: '广东省',
    cityName: '东莞市'
  }])[0]
  assert.equal(virtualCountyOption.label, '广东省 东莞市（441900）', '无区县市虚拟县节点按普通 COUNTY 展示')
  assert.equal(virtualCountyOption.level, 'COUNTY')
  assert.deepEqual(normalizeRegionOptions(null), [])

  assert.deepEqual(buildRegionSearchParams(' 南山 '), { keyword: '南山', limit: 30 })
  assert.deepEqual(buildRegionSearchParams(''), { keyword: '', limit: 30 })
  assert.deepEqual(buildRegionSearchParams(undefined), { keyword: '', limit: 30 })
  assert.deepEqual(buildRegionSearchParams('深圳', 50), { keyword: '深圳', limit: 50 })
  assert.deepEqual(buildRegionSearchParams('深圳', 100), { keyword: '深圳', limit: 50 }, 'limit 上限 50')
  assert.deepEqual(buildRegionSearchParams('深圳', 0), { keyword: '深圳', limit: 30 }, 'limit 非法回退默认')

  assert.deepEqual(applyRegionSelection({ code: '440305', fullName: '广东省 深圳市 南山区', name: '南山区' }),
    { adcode: '440305', regionName: '广东省 深圳市 南山区' })
  assert.deepEqual(applyRegionSelection({ code: '110101', name: '东城区' }), { adcode: '110101', regionName: '东城区' })
  assert.deepEqual(applyRegionSelection({ value: '440300' }), { adcode: '440300', regionName: '' })
  assert.deepEqual(applyRegionSelection(null), { adcode: '', regionName: '' })
  assert.deepEqual(applyRegionSelection({ code: '' }), { adcode: '', regionName: '' })

  assert.equal(formatRegionFallbackLabel('440305', '广东省 深圳市 南山区'), '广东省 深圳市 南山区（440305）')
  assert.equal(formatRegionFallbackLabel('440305', ''), '440305')
  assert.equal(formatRegionFallbackLabel('', '南山区'), '南山区')
  assert.equal(formatRegionFallbackLabel(' ', '  '), '')

  const baseOptions = [{ value: '440305', code: '440305', label: '广东省 深圳市 南山区（440305）' }]
  const matched = buildRegionSelectOptions(baseOptions, '440305', '南山区')
  assert.equal(matched.length, 1)
  assert.equal(matched[0].label, '广东省 深圳市 南山区（440305）')
  const fallback = buildRegionSelectOptions(baseOptions, '500103', '重庆市 渝中区')
  assert.equal(fallback.length, 2)
  assert.equal(fallback[0].value, '500103')
  assert.equal(fallback[0].label, '重庆市 渝中区（500103）')
  assert.equal(baseOptions.length, 1, '不得修改原选项数组')
  const codeOnly = buildRegionSelectOptions([], '500103', '')
  assert.equal(codeOnly[0].label, '500103')

  const stationPayload = buildStationPayload({
    stationCode: 'ST-1',
    adcode: '440305',
    regionName: '广东省 深圳市 南山区'
  })
  assert.equal(stationPayload.adcode, '440305')
  assert.equal(stationPayload.regionName, '广东省 深圳市 南山区')
})

test('行政区划三级联动纯函数：加载参数/路径解析/回填兜底/降级判断', () => {
  assert.equal(REGION_CASCADE_LIMIT, 50)
  assert.deepEqual(REGION_CASCADE_LEVELS, ['PROVINCE', 'CITY', 'COUNTY'])
  assert.equal(REGION_CITY_UNAVAILABLE_MESSAGE, '该省下属市级行政区划加载失败或为空，可手动输入 6 位行政区划代码')
  assert.equal(REGION_COUNTY_UNAVAILABLE_MESSAGE, '该市下属区县行政区划加载失败或为空，可手动输入 6 位行政区划代码')
  assert.equal(REGION_FALLBACK_HINT_PREFIX, '未匹配到完整行政区划，已保留当前值：')
  assert.equal(normalizeRegionCode(' 440305 '), '440305')
  assert.equal(normalizeRegionCode(null), '')

  assert.deepEqual(buildRegionOptionsParams('PROVINCE'), { level: 'PROVINCE', limit: 50 }, '省列表忽略 parentCode')
  assert.deepEqual(buildRegionOptionsParams('PROVINCE', '44'), { level: 'PROVINCE', limit: 50 })
  assert.deepEqual(buildRegionOptionsParams('PROVINCE', '', 100), { level: 'PROVINCE', limit: 50 }, 'limit 上限 50')
  assert.deepEqual(buildRegionOptionsParams('province', '', 0), { level: 'PROVINCE', limit: 50 }, 'level 大小写归一/非法 limit 回退')
  assert.deepEqual(buildRegionOptionsParams('CITY', '44'), { level: 'CITY', parentCode: '44', limit: 50 })
  assert.deepEqual(buildRegionOptionsParams('CITY', '440000'), { level: 'CITY', parentCode: '44', limit: 50 }, '6 位省码取前 2 位')
  assert.deepEqual(buildRegionOptionsParams('COUNTY', '4403'), { level: 'COUNTY', parentCode: '4403', limit: 50 })
  assert.deepEqual(buildRegionOptionsParams('COUNTY', '440300'), { level: 'COUNTY', parentCode: '4403', limit: 50 }, '6 位市码取前 4 位')
  assert.equal(buildRegionOptionsParams('CITY', ''), null, '市缺少 parentCode')
  assert.equal(buildRegionOptionsParams('COUNTY', '44'), null, '区县 parentCode 不足 4 位')
  assert.equal(buildRegionOptionsParams('TOWN', '44'), null, '非法 level')

  assert.deepEqual(parseRegionAdcode('440305'), {
    adcode: '440305',
    provinceCode: '44',
    cityCode: '4403',
    countyCode: '440305'
  })
  assert.deepEqual(parseRegionAdcode(' 441900 ').cityCode, '4419')
  assert.equal(parseRegionAdcode('4403'), null)
  assert.equal(parseRegionAdcode('abcdef'), null)
  assert.equal(parseRegionAdcode(''), null)

  const provinces = [
    { value: '440000', code: '440000', label: '广东省（440000）' },
    { value: '110000', code: '110000', label: '北京市（110000）' }
  ]
  const cities = [
    { value: '440300', code: '440300', label: '广东省 深圳市（440300）' },
    { value: '441900', code: '441900', label: '广东省 东莞市（441900）' }
  ]
  const counties = [
    { value: '440305', code: '440305', name: '南山区', fullName: '广东省 深圳市 南山区', level: 'COUNTY', provinceCode: '440000', cityCode: '440300', provinceName: '广东省', cityName: '深圳市', label: '广东省 深圳市 南山区（440305）' },
    { value: '441900', code: '441900', name: '东莞市', fullName: '广东省 东莞市', level: 'COUNTY', provinceCode: '440000', cityCode: '441900', provinceName: '广东省', cityName: '东莞市', label: '广东省 东莞市（441900）' }
  ]
  assert.equal(matchRegionOption(provinces, '44', 'PROVINCE').value, '440000')
  assert.equal(matchRegionOption(provinces, '440000', 'PROVINCE').value, '440000')
  assert.equal(matchRegionOption(cities, '4403', 'CITY').value, '440300')
  assert.equal(matchRegionOption(cities, '4419', 'CITY').value, '441900')
  assert.equal(matchRegionOption(counties, '440305', 'COUNTY').value, '440305')
  assert.equal(matchRegionOption(counties, '441900', 'COUNTY').value, '441900', '无区县市虚拟县节点精确命中')
  assert.equal(matchRegionOption(counties, '4419', 'COUNTY'), null)
  assert.equal(matchRegionOption(provinces, '', 'PROVINCE'), null)

  const fullPath = resolveRegionBackfillPath('440305', '广东省 深圳市 南山区', provinces, cities, counties)
  assert.equal(fullPath.valid, true)
  assert.equal(fullPath.complete, true)
  assert.equal(fullPath.missingLevel, '')
  assert.equal(fullPath.province.value, '440000')
  assert.equal(fullPath.city.value, '440300')
  assert.equal(fullPath.county.value, '440305')
  assert.equal(fullPath.fallbackLabel, '广东省 深圳市 南山区（440305）')

  const virtualCounty = resolveRegionBackfillPath('441900', '广东省 东莞市', provinces, cities, counties)
  assert.equal(virtualCounty.complete, true)
  assert.equal(virtualCounty.county.value, '441900', '虚拟县节点按普通 COUNTY 回填')

  const missCounty = resolveRegionBackfillPath('440399', '广东省 深圳市 未知区', provinces, cities, counties)
  assert.equal(missCounty.valid, true)
  assert.equal(missCounty.complete, false)
  assert.equal(missCounty.missingLevel, 'COUNTY')
  assert.equal(missCounty.province.value, '440000')
  assert.equal(missCounty.city.value, '440300')
  assert.equal(missCounty.county, null)
  assert.equal(missCounty.fallbackLabel, '广东省 深圳市 未知区（440399）')

  const missProvince = resolveRegionBackfillPath('500103', '重庆市 渝中区', provinces, cities, counties)
  assert.equal(missProvince.complete, false)
  assert.equal(missProvince.missingLevel, 'PROVINCE')
  const oldInvalid = resolveRegionBackfillPath('4403', '旧数据', provinces, cities, counties)
  assert.equal(oldInvalid.valid, false)
  assert.equal(oldInvalid.complete, false)
  assert.equal(oldInvalid.fallbackLabel, '旧数据（4403）')

  const payload = buildRegionSelectionPayload(counties[0])
  assert.deepEqual(payload, {
    adcode: '440305',
    regionName: '广东省 深圳市 南山区',
    code: '440305',
    name: '南山区',
    fullName: '广东省 深圳市 南山区',
    level: 'COUNTY',
    provinceCode: '440000',
    cityCode: '440300',
    provinceName: '广东省',
    cityName: '深圳市'
  })
  const virtualPayload = buildRegionSelectionPayload(counties[1])
  assert.equal(virtualPayload.adcode, '441900')
  assert.equal(virtualPayload.regionName, '广东省 东莞市')
  assert.equal(buildRegionSelectionPayload(null), null)

  assert.equal(isRegionLevelUnavailable({ loading: true, failed: true, empty: true }), false, '加载中不算不可用')
  assert.equal(isRegionLevelUnavailable({ failed: true }), true)
  assert.equal(isRegionLevelUnavailable({ empty: true }), true)
  assert.equal(isRegionLevelUnavailable({}), false)
  assert.equal(isRegionCascadeUnavailable({ province: { failed: true } }), true)
  assert.equal(isRegionCascadeUnavailable({ province: { empty: true } }), true)
  assert.equal(isRegionCascadeUnavailable({ province: { loading: true } }), false)
  assert.equal(isRegionCascadeUnavailable({ province: {}, city: { failed: true }, provinceCode: '440000' }), true)
  assert.equal(isRegionCascadeUnavailable({ province: {}, city: { failed: true }, provinceCode: '' }), false, '未选省时不因市状态降级')
  assert.equal(isRegionCascadeUnavailable({ province: {}, city: {}, county: { empty: true }, provinceCode: '440000', cityCode: '440300' }), true)
  assert.equal(isRegionCascadeUnavailable({ province: {}, city: {}, county: { empty: true }, provinceCode: '440000', cityCode: '' }), false)

  assert.equal(resolveRegionUnavailableMessage({ province: { failed: true } }), REGION_UNAVAILABLE_MESSAGE)
  assert.equal(resolveRegionUnavailableMessage({ province: {}, city: { empty: true }, provinceCode: '440000' }), REGION_CITY_UNAVAILABLE_MESSAGE)
  assert.equal(resolveRegionUnavailableMessage({ province: {}, city: {}, county: { failed: true }, provinceCode: '440000', cityCode: '440300' }), REGION_COUNTY_UNAVAILABLE_MESSAGE)
  assert.equal(resolveRegionUnavailableMessage({ province: {}, city: {}, county: {} }), '')

  const cascadeOptions = [{ value: '440305', label: '广东省 深圳市 南山区（440305）' }]
  const cascadeMatched = buildRegionCascadeSelectOptions(cascadeOptions, '440305', '兜底')
  assert.equal(cascadeMatched.length, 1)
  const cascadeFallback = buildRegionCascadeSelectOptions(cascadeOptions, '440399', '广东省 深圳市 未知区（440399）')
  assert.equal(cascadeFallback.length, 2)
  assert.equal(cascadeFallback[0].value, '440399')
  assert.equal(cascadeFallback[0].label, '广东省 深圳市 未知区（440399）')
  assert.equal(buildRegionCascadeSelectOptions(cascadeOptions, '', '兜底').length, 1)
  assert.equal(cascadeOptions.length, 1, '不得修改原选项数组')
})

test('行政区划组件与站点页接线：三级联动/回填/清空/降级手工输入/虚拟县展示', () => {
  assert.ok(regionSelect.includes("import { listRegionOptions } from '@/api/iov/es/region'"), '调用 region options 接口封装')
  assert.ok(regionSelect.includes('buildRegionOptionsParams(level, parentCode)'), '按 level/parentCode 生成加载参数')
  assert.ok(regionSelect.includes('listRegionOptions(normalizeQuery(params))'), '请求携带 level/parentCode/limit')
  assert.ok(regionSelect.includes("fetchRegionOptions('PROVINCE')"), '初始化加载省列表')
  assert.ok(regionSelect.includes("fetchRegionOptions('CITY', provinceCode)"), '省选中加载市列表')
  assert.ok(regionSelect.includes("fetchRegionOptions('COUNTY', cityCode)"), '市选中加载区县列表')
  assert.ok(regionSelect.includes('provinceSelectOptions') && regionSelect.includes('citySelectOptions') && regionSelect.includes('countySelectOptions'), '三个省市区下拉')
  assert.equal((regionSelect.match(/filterable/g) || []).length, 3, '三个下拉均可本地过滤')
  assert.ok(!regionSelect.includes('remote-method'), '不再使用平铺远程搜索')
  assert.ok(regionSelect.includes('@change="handleProvinceChange"') && regionSelect.includes('@change="handleCityChange"') && regionSelect.includes('@change="handleCountyChange"'), '三级联动 change 处理')
  assert.ok(regionSelect.includes('handleProvinceChange(value)') && regionSelect.includes('handleCityChange(value)') && regionSelect.includes('handleCountyChange(value)'))
  assert.ok(regionSelect.includes('this.emitRegionClear()'), '切换上级/清空同步清空 adcode/regionName')
  assert.ok(regionSelect.includes("this.$emit('region-change', null)"), '清空同步通知表单清空')
  assert.ok(regionSelect.includes("this.$emit('input', selection.adcode)") && regionSelect.includes("this.$emit('region-change', selection)"), '选中区县回填 6 位 adcode 与 fullName')
  assert.ok(regionSelect.includes('buildRegionSelectionPayload(hit)'), '回填 payload 复用纯函数')
  assert.ok(regionSelect.includes('parseRegionAdcode(raw)') && regionSelect.includes("matchRegionOption(this.provinceOptions, parsed.provinceCode, 'PROVINCE')"), '编辑回填按前 2 位定位省')
  assert.ok(regionSelect.includes("matchRegionOption(this.cityOptions, parsed.cityCode, 'CITY')"), '编辑回填按前 4 位定位市')
  assert.ok(regionSelect.includes("matchRegionOption(this.countyOptions, parsed.adcode, 'COUNTY')"), '编辑回填按 6 位定位区县')
  assert.ok(regionSelect.includes('backfillIncomplete') && regionSelect.includes('REGION_FALLBACK_HINT_PREFIX'), '未命中保留兜底提示')
  assert.ok(regionSelect.includes('buildRegionCascadeSelectOptions') && regionSelect.includes('formatRegionFallbackLabel'), '编辑回填兜底选项 label')
  assert.ok(regionSelect.includes('normalizeRegionOptions(response && response.data)'), '选项归一化')
  assert.ok(regionSelect.includes('isRegionCascadeUnavailable') && regionSelect.includes('resolveRegionUnavailableMessage'), '任一层失败/为空降级判断')
  assert.ok(regionSelect.includes('REGION_UNAVAILABLE_MESSAGE'), '失败/空目录提示')
  assert.ok(regionSelect.includes('<el-input') && regionSelect.includes('maxlength="6"'), '失败/空目录降级手工输入 6 位 adcode')
  assert.ok(regionSelect.includes('handleManualInput'), '手工输入 adcode 不阻断')
  assert.ok(regionSelect.includes('手动输入行政区划代码') && regionSelect.includes('返回区划搜索'), '始终保留手工输入入口')
  assert.ok(regionSelect.includes('retryCascade'), '返回区划搜索时重试目录加载')
  assert.ok(regionSelect.includes('this.resetCascadeState()') && regionSelect.includes('this.manualMode = false'), '外部清空重置级联状态')
  assert.ok(regionSelect.includes('if (next === normalizeRegionCode(this.countyCode))'), '编辑回填过程不误清空已有 adcode')

  assert.ok(stationPage.includes('placeholder="行政区划代码或名称"'), '搜索栏 placeholder 改为行政区划代码或名称')
  assert.ok(!stationPage.includes('placeholder="请输入6位行政区划代码"'), '搜索栏旧 placeholder 已移除')
  assert.ok(stationPage.includes('v-model="queryParams.adcode"'), '搜索字段仍为 adcode')
  assert.ok(stationPage.includes('width: 220px'), '行政区划搜索框适当加宽')
  assert.ok(stationPage.includes("import RegionSelect from '../components/RegionSelect.vue'"))
  assert.ok(stationPage.includes('components: { SourceSelect, RegionSelect }'))
  assert.ok(stationPage.includes('<region-select'), '站点表单行政区划使用三级联动组件')
  assert.ok(stationPage.includes('v-model="stationForm.adcode"'), '下拉绑定 adcode')
  assert.ok(stationPage.includes(':region-name="stationForm.regionName"'), '下拉接收 regionName 兜底显示')
  assert.ok(stationPage.includes('@region-change="handleRegionChange"'), '选中事件回填 regionName')
  assert.ok(stationPage.includes('v-model="stationForm.regionName"'), 'regionName 字段保留可见可微调')
  assert.ok(!stationPage.includes('<el-input v-model="stationForm.adcode"'), 'adcode 不再使用独立手填输入框（兜底手工输入由组件降级承载）')
  assert.ok(stationPage.includes('handleRegionChange(region)'))
  assert.ok(stationPage.includes("this.stationForm.adcode = ''") && stationPage.includes("this.stationForm.regionName = ''"), '清空时同步清空 adcode/regionName')
  assert.ok(stationPage.includes("this.stationForm.regionName = region.regionName || ''"), '选中回填 fullName')
  assert.ok(stationPage.includes('buildStationPayload(this.stationForm)'), '保存 payload 继续提交 adcode 与 regionName')
})
