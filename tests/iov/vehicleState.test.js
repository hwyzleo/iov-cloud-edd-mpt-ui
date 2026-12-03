const path = require('node:path')
const fs = require('node:fs')
const test = require('node:test')
const assert = require('node:assert')

const babel = require('@babel/core')

const read = (...segments) => fs.readFileSync(path.resolve(__dirname, '../..', ...segments), 'utf8')

const helperPath = path.resolve(__dirname, '../../src/views/iov/tsp/vehicleState/vehicleStateDisplay.js')
const transpiled = babel.transformFileSync(helperPath, {
  babelrc: false,
  configFile: false,
  plugins: ['@babel/plugin-transform-modules-commonjs']
})
const helperModule = { exports: {} }
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transpiled.code)(helperModule, helperModule.exports, require)

const {
  FIELD_GROUPS,
  P0_FIELD_CODES,
  FIELD_LABELS,
  fieldLabel,
  fieldValueType,
  fieldEnumValues,
  enumLabel,
  qualityLabel,
  qualityTagType,
  sourceLabel,
  sourceTagType,
  reasonLabel,
  overallQualityLabel,
  overallQualityTagType,
  linkStatusLabel,
  linkStatusTagType,
  formatVehicleStateWallClock,
  formatFieldValue,
  groupFields,
  emptyField,
  snapshotSummary,
  canEditTestOverrides,
  buildTestOverridePayload,
  parseOverrideValue,
  toIsoInstant
} = helperModule.exports

const helperSource = read('src/views/iov/tsp/vehicleState/vehicleStateDisplay.js')
const page = read('src/views/iov/tsp/vehicleState/index.vue')
const api = read('src/api/iov/tsp/vehicleState.js')
const vehicleInfo = read('src/views/vmd/vehicleInfo/index.vue')

test('P0 字段分组覆盖 33 项、含环境分组、不含 P2 占位、无重复', () => {
  assert.equal(FIELD_GROUPS.length, 6, '能源/门窗盖体/行驶充电/环境/轮胎/位置六组')
  assert.equal(P0_FIELD_CODES.length, 33, 'CR-027 P0 目录共 33 项')
  assert.equal(new Set(P0_FIELD_CODES).size, 33, '字段码不得重复')
  assert.deepEqual(
    P0_FIELD_CODES.filter(code => code.indexOf('CLIMATE_') === 0),
    ['CLIMATE_CABIN_TEMP'],
    '仅座舱温度解冻入 P0，空调状态与目标温度仍为 P2'
  )
  const environment = FIELD_GROUPS.find(group => group.key === 'environment')
  assert.deepEqual(environment.fields, [
    'CLIMATE_CABIN_TEMP',
    'OUTSIDE_TEMP',
    'CABIN_AIR_QUALITY',
    'OUTSIDE_AIR_QUALITY'
  ], 'CR-027 环境分组四个字段')
  P0_FIELD_CODES.forEach(code => {
    assert.ok(FIELD_LABELS[code], '缺少中文名的字段: ' + code)
    assert.equal(fieldLabel(code), FIELD_LABELS[code])
  })
  assert.equal(fieldLabel('UNKNOWN_CODE'), 'UNKNOWN_CODE', '目录外字段保留原码便于排障')
})

test('groupFields 按分组顺序归集，缺失字段占位 UNKNOWN，目录外字段进「其他」', () => {
  const groups = groupFields([
    { fieldCode: 'BATTERY_SOC', value: 88, quality: 'VALID', valueType: 'INT' },
    { fieldCode: 'EXTRA_FIELD', value: 'x', quality: 'VALID' }
  ])
  assert.deepEqual(groups.map(group => group.key),
    ['energy', 'body', 'driving', 'environment', 'tire', 'location', 'other'])
  const energy = groups.find(group => group.key === 'energy')
  assert.equal(energy.fields.length, 4, '分组内字段数固定，未返回字段以占位补齐')
  assert.equal(energy.fields[0].value, 88)
  assert.equal(energy.fields[1].quality, 'UNKNOWN')
  assert.equal(energy.fields[1].reasonCode, 'NOT_YET_REPORTED')
  assert.equal(groups[6].fields[0].fieldCode, 'EXTRA_FIELD')

  const placeholder = emptyField('LOCATION_LATITUDE')
  assert.equal(placeholder.quality, 'UNKNOWN')
  assert.equal(placeholder.valueType, 'DECIMAL')
  assert.equal(emptyField('OUTSIDE_TEMP').valueType, 'DECIMAL')
  assert.equal(emptyField('OUTSIDE_TEMP').unit, 'CELSIUS')
  assert.equal(emptyField('CABIN_AIR_QUALITY').valueType, 'INT')
})

test('质量/来源/原因码/整体质量文案与标签色一致', () => {
  assert.equal(qualityLabel('VALID'), '有效')
  assert.equal(qualityTagType('VALID'), 'success')
  assert.equal(qualityLabel('STALE'), '已过期')
  assert.equal(qualityTagType('STALE'), 'warning')
  assert.equal(qualityLabel('UNKNOWN'), '未知')
  assert.equal(qualityLabel(undefined), '未知')

  assert.equal(sourceLabel('VEHICLE_REPORT'), '车端上报')
  assert.equal(sourceLabel('REFRESH_RESULT'), '刷新结果')
  assert.equal(sourceLabel('MPT_TEST'), '测试覆盖')
  assert.equal(sourceTagType('MPT_TEST'), 'warning', '测试来源必须与真实来源视觉区分')

  assert.equal(reasonLabel('PRIVACY_NOT_GRANTED'), '位置未授权')
  assert.equal(reasonLabel('STALE_BEYOND_TTL'), '超过有效期')
  assert.equal(reasonLabel('NOT_SUPPORTED'), '车型不支持')
  assert.equal(reasonLabel('NOT_YET_REPORTED'), '尚未上报')
  assert.equal(reasonLabel('UNKNOWN_REASON'), 'UNKNOWN_REASON')

  assert.equal(overallQualityLabel('PARTIAL'), '部分有效')
  assert.equal(overallQualityTagType('FRESH'), 'success')
  assert.equal(overallQualityTagType('UNKNOWN'), 'info')
})

test('枚举值中文化并保留受控原文回退', () => {
  assert.equal(enumLabel('LOCKED'), '已锁')
  assert.equal(enumLabel('UNLOCKED'), '未锁')
  assert.equal(enumLabel('CHARGING'), '充电中')
  assert.equal(enumLabel('D'), 'D')
  assert.equal(enumLabel('FUTURE_VALUE'), 'FUTURE_VALUE')
  assert.equal(enumLabel(null), '--')
  assert.deepEqual(fieldEnumValues('GEAR_STATE'), ['P', 'R', 'N', 'D', 'S'])
  assert.deepEqual(fieldEnumValues('BATTERY_SOC'), [])
})

test('MPT 墙钟只排版：剥离 Z/偏移与毫秒，禁止 new Date 二次换算', () => {
  assert.equal(formatVehicleStateWallClock('2026-12-02T17:00:50.000Z'), '2026-12-02 17:00:50')
  assert.equal(formatVehicleStateWallClock('2026-12-02T17:00:50+08:00'), '2026-12-02 17:00:50')
  assert.equal(formatVehicleStateWallClock('2026-12-02T17:00:50'), '2026-12-02 17:00:50')
  assert.equal(formatVehicleStateWallClock('2026-12-02 17:00'), '2026-12-02 17:00:00')
  assert.equal(formatVehicleStateWallClock(null), '-')
  assert.equal(formatVehicleStateWallClock(''), '-')

  const start = helperSource.indexOf('export function formatVehicleStateWallClock')
  const end = helperSource.indexOf('export function formatFieldValue')
  assert.ok(start > 0 && end > start, '墙钟函数必须存在')
  assert.doesNotMatch(helperSource.slice(start, end), /new\s+Date\s*\(/, '墙钟函数不得使用 new Date（会二次 +8 小时）')
})

test('字段值展示：枚举中文化、数值带单位、无值 --', () => {
  assert.equal(formatFieldValue({ value: 'LOCKED', valueType: 'ENUM' }), '已锁')
  assert.equal(formatFieldValue({ value: 88, valueType: 'INT', unit: 'PERCENT' }), '88 PERCENT')
  assert.equal(formatFieldValue({ value: '31.230416', valueType: 'DECIMAL', unit: 'DEGREE' }), '31.230416 DEGREE')
  assert.equal(formatFieldValue({ value: null, valueType: 'INT', unit: 'PERCENT' }), '--')
  assert.equal(formatFieldValue(null), '--')
})

test('测试覆盖校验：合法批量保留受控值/绝对值，非 VALID 强制 null', () => {
  const built = buildTestOverridePayload([
    { fieldCode: 'BATTERY_SOC', quality: 'VALID', value: '88', collectedAt: 1764668400000 },
    { fieldCode: 'GEAR_STATE', quality: 'VALID', value: 'D', collectedAt: 1764668400000 },
    { fieldCode: 'TOTAL_RANGE', quality: 'VALID', value: '1234.5', collectedAt: 1764668400000 },
    { fieldCode: 'WINDOW_FRONT_LEFT_POSITION', quality: 'UNKNOWN', value: '30', collectedAt: 1764668400000 }
  ])
  assert.deepEqual(built.errors, [])
  assert.equal(built.fields.length, 4)
  assert.strictEqual(built.fields[0].value, 88)
  assert.strictEqual(built.fields[1].value, 'D')
  assert.strictEqual(built.fields[2].value, 1234.5)
  assert.strictEqual(built.fields[3].value, null, '非 VALID 值必须为 null')
  assert.strictEqual(built.fields[3].collectedAt, null, '非 VALID 不带采集时刻')
  assert.match(built.fields[0].collectedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
})

test('测试覆盖校验：目录外/重复/质量非法/值缺失/未来无时区/精度超限整批拒绝', () => {
  const cases = [
    {
      rows: [{ fieldCode: 'CLIMATE_STATE', quality: 'VALID', value: 'ON', collectedAt: 1764668400000 }],
      keyword: 'P0 目录内'
    },
    {
      rows: [
        { fieldCode: 'BATTERY_SOC', quality: 'VALID', value: '88', collectedAt: 1764668400000 },
        { fieldCode: 'BATTERY_SOC', quality: 'UNKNOWN', value: '' }
      ],
      keyword: '字段重复'
    },
    { rows: [{ fieldCode: 'BATTERY_SOC', quality: 'STALE', value: '' }], keyword: '质量仅允许' },
    { rows: [{ fieldCode: 'BATTERY_SOC', quality: 'VALID', value: '' }], keyword: '必须填写值' },
    {
      rows: [{ fieldCode: 'BATTERY_SOC', quality: 'VALID', value: '88', collectedAt: '2026-12-02T09:00:00' }],
      keyword: '带时区的模拟采集时刻'
    },
    {
      rows: [{ fieldCode: 'TOTAL_RANGE', quality: 'VALID', value: '12.34', collectedAt: 1764668400000 }],
      keyword: '小数位不得超过'
    },
    {
      rows: [{ fieldCode: 'GEAR_STATE', quality: 'VALID', value: 'X', collectedAt: 1764668400000 }],
      keyword: '枚举值不在受控集合内'
    }
  ]
  cases.forEach(item => {
    const built = buildTestOverridePayload(item.rows)
    assert.equal(built.fields.length, 0, '整批拒绝时不得返回部分字段')
    assert.ok(built.errors.join('；').indexOf(item.keyword) >= 0,
      '期望错误包含「' + item.keyword + '」，实际：' + built.errors.join('；'))
  })

  assert.deepEqual(buildTestOverridePayload([]).errors, ['请至少添加一个测试覆盖字段'])
})

test('测试值解析与绝对时刻解析符合后端契约', () => {
  assert.strictEqual(parseOverrideValue('BATTERY_SOC', '88').value, 88)
  assert.ok(parseOverrideValue('BATTERY_SOC', '88.5').error, '整数字段不接受小数')
  assert.ok(parseOverrideValue('BATTERY_SOC', 'abc').error)
  assert.strictEqual(parseOverrideValue('LOCATION_LATITUDE', '31.230416').value, 31.230416)
  assert.ok(parseOverrideValue('LOCATION_LATITUDE', '31.1234567').error, '纬度最多六位小数')
  assert.strictEqual(parseOverrideValue('POWER_MODE', 'READY').value, 'READY')

  // CR-027 环境字段：温度一位小数 -40..85，AQI 整数 0..500（与后端同值域，非法整批拒绝）
  assert.strictEqual(parseOverrideValue('CLIMATE_CABIN_TEMP', '-40.0').value, -40)
  assert.strictEqual(parseOverrideValue('OUTSIDE_TEMP', '85').value, 85)
  assert.strictEqual(parseOverrideValue('OUTSIDE_TEMP', '-23.5').value, -23.5)
  assert.strictEqual(parseOverrideValue('CABIN_AIR_QUALITY', '0').value, 0)
  assert.strictEqual(parseOverrideValue('OUTSIDE_AIR_QUALITY', '500').value, 500)
  assert.ok(parseOverrideValue('CLIMATE_CABIN_TEMP', '-40.1').error, '温度下限 -40.0')
  assert.ok(parseOverrideValue('OUTSIDE_TEMP', '85.1').error, '温度上限 85.0')
  assert.ok(parseOverrideValue('CLIMATE_CABIN_TEMP', '23.45').error, '温度最多一位小数')
  assert.ok(parseOverrideValue('CABIN_AIR_QUALITY', '-1').error, 'AQI 不得为负')
  assert.ok(parseOverrideValue('OUTSIDE_AIR_QUALITY', '501').error, 'AQI 上限 500')
  assert.ok(parseOverrideValue('OUTSIDE_AIR_QUALITY', '12.5').error, 'AQI 必须为整数')

  assert.equal(toIsoInstant('2026-12-02T09:00:00Z'), '2026-12-02T09:00:00.000Z')
  assert.equal(toIsoInstant('2026-12-02T17:00:00+08:00'), '2026-12-02T09:00:00.000Z')
  assert.equal(toIsoInstant(1764668400000), new Date(1764668400000).toISOString())
  assert.equal(toIsoInstant('2026-12-02T09:00:00'), null, '不接受 MPT 无偏移展示墙钟')
  assert.equal(toIsoInstant(null), null)
})

test('快照摘要与编辑开关取自服务端元数据', () => {
  const summary = snapshotSummary({
    vin: 'LSGJA52U1NH000001',
    overallQuality: 'PARTIAL',
    snapshotAt: '2026-12-02T17:00:50.000Z',
    snapshotVersion: 'test-abcdef0123456789',
    linkStatus: 'LIKELY_OFFLINE',
    lastReportedAt: '2026-12-02T16:59:10.000Z',
    testOverrideActive: true,
    testOverrideEnabled: true,
    fields: [
      { fieldCode: 'LOCK_STATE', quality: 'VALID' },
      { fieldCode: 'BATTERY_SOC', quality: 'STALE' },
      { fieldCode: 'GEAR_STATE', quality: 'UNKNOWN' }
    ]
  })
  assert.equal(summary.vin, 'LSGJA52U1NH000001')
  assert.equal(summary.overallQuality, 'PARTIAL')
  assert.equal(summary.snapshotAt, '2026-12-02 17:00:50')
  assert.equal(summary.linkStatus, 'LIKELY_OFFLINE', '连接状态原样透传（不本地推导）')
  assert.equal(summary.lastReportedAt, '2026-12-02 16:59:10', '最近上报时刻按展示墙钟排版')
  assert.equal(summary.fieldCount, 3)
  assert.equal(summary.validCount, 2, 'STALE 仍属于有值字段，单独以质量标签区分')
  assert.equal(summary.testOverrideActive, true)

  assert.equal(canEditTestOverrides({ testOverrideEnabled: true }), true)
  assert.equal(canEditTestOverrides({ testOverrideEnabled: false }), false)
  assert.equal(canEditTestOverrides(null), false)
  assert.equal(snapshotSummary(null).overallQuality, 'UNKNOWN')
  assert.equal(snapshotSummary(null).linkStatus, 'UNKNOWN', '无快照时连接状态不得默认为在线')
})

test('连接状态文案与标签色（ONLINE 绿 / LIKELY_OFFLINE 黄 / UNKNOWN 灰）', () => {
  assert.equal(linkStatusLabel('ONLINE'), '在线')
  assert.equal(linkStatusTagType('ONLINE'), 'success')
  assert.equal(linkStatusLabel('LIKELY_OFFLINE'), '可能离线')
  assert.equal(linkStatusTagType('LIKELY_OFFLINE'), 'warning')
  assert.equal(linkStatusLabel('UNKNOWN'), '未知')
  assert.equal(linkStatusTagType('UNKNOWN'), 'info')
  assert.equal(linkStatusLabel(undefined), '未知')
  assert.equal(linkStatusTagType('FUTURE_STATUS'), 'info')
})

test('CR-027 环境字段整批校验：合法温度/AQI 通过，非法组合零写入', () => {
  const built = buildTestOverridePayload([
    { fieldCode: 'CLIMATE_CABIN_TEMP', quality: 'VALID', value: '-12.5', collectedAt: 1764668400000 },
    { fieldCode: 'OUTSIDE_TEMP', quality: 'VALID', value: '36.0', collectedAt: 1764668400000 },
    { fieldCode: 'CABIN_AIR_QUALITY', quality: 'VALID', value: '42', collectedAt: 1764668400000 },
    { fieldCode: 'OUTSIDE_AIR_QUALITY', quality: 'VALID', value: '500', collectedAt: 1764668400000 }
  ])
  assert.deepEqual(built.errors, [])
  assert.strictEqual(built.fields[0].value, -12.5)
  assert.strictEqual(built.fields[2].value, 42)

  const rejected = buildTestOverridePayload([
    { fieldCode: 'CABIN_AIR_QUALITY', quality: 'VALID', value: '42', collectedAt: 1764668400000 },
    { fieldCode: 'OUTSIDE_TEMP', quality: 'VALID', value: '90', collectedAt: 1764668400000 }
  ])
  assert.equal(rejected.fields.length, 0, '任一非法整批拒绝')
  assert.ok(rejected.errors.join('；').indexOf('值必须在 -40..85 之间') >= 0,
    '错误需指向值域，实际：' + rejected.errors.join('；'))
})

test('页面按 VIN 单值查询、分组展示、权限与开关双重门禁', () => {
  assert.ok(page.includes("v-hasPermi=\"['tsp:vehicle:status:query']\"") === false,
    '查询权限由菜单/路由控制，页面不重复声明只读权限')
  assert.ok(page.includes('tsp:vehicle:status:edit'), '测试编辑必须有独立 edit 权限点')
  assert.ok(page.includes(':disabled="!editable"'), '服务端开关关闭时必须禁用编辑入口')
  assert.ok(page.includes("snapshot.testOverrideActive"), '必须展示测试覆盖生效横幅')
  assert.ok(page.includes('test-override-enabled=false'), '关闭态必须给出明确提示')
  assert.ok(page.includes('快照非实时'), '页面不得暗示实时监控')
  assert.ok(page.includes('连接状态按最近上报新鲜度估算，非实时 MQTT 会话'),
    '连接状态必须标注非实时 MQTT 会话')
  assert.ok(page.includes('linkStatusText'), '概览区必须展示连接状态徽标')
  assert.ok(page.includes("formatVehicleStateWallClock(snapshot.lastReportedAt)"), '概览区必须展示最近上报时刻')
  assert.ok(page.includes('按 VIN 查询') || page.includes('请输入17位VIN'), '主页面为按 VIN 精确查询')
  assert.ok(page.includes('<el-drawer'), '测试覆盖使用右侧抽屉')
  assert.ok(page.includes('$confirm'), '清除测试覆盖必须二次确认')
  assert.ok(page.includes('groupFields'), '字段按分组展示')
  assert.ok(!page.includes('X-Timezone'), '展示时区由请求拦截器统一携带，页面不得自报')
})

test('接口契约与后端路径一致', () => {
  assert.ok(api.includes('/iov-tsp/api/mpt/vehicle-state/v1/vehicles/'), '接口前缀必须为 IOV-TSP MPT 路由')
  assert.ok(api.includes('/snapshot/test-overrides'), '测试覆盖端点路径')
  assert.match(api, /method: 'patch'/)
  assert.match(api, /method: 'delete'/)
  assert.match(api, /method: 'get'/)
})

test('车辆详情提供同源摘要与携带 VIN 的跳转，不建第二份快照视图', () => {
  assert.ok(vehicleInfo.includes('车联状态'), '车辆详情必须有车联状态摘要')
  assert.ok(vehicleInfo.includes('连接状态'), '车辆详情摘要必须含连接状态')
  assert.ok(vehicleInfo.includes('最近上报时刻'), '车辆详情摘要必须含最近上报时刻')
  assert.ok(vehicleInfo.includes('linkStatusTagType'), '连接状态标签色复用同一映射')
  assert.ok(vehicleInfo.includes('查看完整状态快照'), '必须提供完整快照入口')
  assert.ok(vehicleInfo.includes("v-hasPermi=\"['tsp:vehicle:status:query']\""), '摘要受查询权限约束')
  assert.ok(vehicleInfo.includes("path: '/iov/vehicle-state/snapshot'"), '跳转路径须与菜单层级一致')
  assert.ok(vehicleInfo.includes('query: { vin: this.currentUserVehicleVin }'), '跳转必须携带 VIN')
  assert.ok(vehicleInfo.includes('getVehicleStateSnapshot'), '必须复用同一快照接口')
  assert.ok(!vehicleInfo.includes('api/mpt/vehicle-state'), '不得在车辆详情重复拼接口地址')
})
