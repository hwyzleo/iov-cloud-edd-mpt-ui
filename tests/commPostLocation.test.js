const test = require('node:test')
const assert = require('node:assert/strict')

const {
  COORD_TYPE_OPTIONS,
  COORD_TYPE_VALUES,
  emptyLocationForm,
  isLocationEmpty,
  normalizeLocationForm,
  postLocationLabel,
  postLocationDetailText,
  buildLocationPayload
} = require('../src/utils/comm/postLocation')

test('地点表单默认值与边界：全空判定、0 坐标视为有效值', () => {
  assert.deepEqual(emptyLocationForm(), {
    poiId: '', name: '', address: '', longitude: '', latitude: '', coordType: ''
  })
  assert.equal(isLocationEmpty(null), true)
  assert.equal(isLocationEmpty(emptyLocationForm()), true)
  assert.equal(isLocationEmpty({ poiId: '', name: '  ', address: '', longitude: null, latitude: undefined }), true)
  assert.equal(isLocationEmpty({ longitude: 0, latitude: 0 }), false)
  assert.equal(isLocationEmpty({ coordType: 'GCJ-02' }), false)
  assert.deepEqual(COORD_TYPE_VALUES, ['GCJ-02', 'BD-09', 'WGS-84'])
  assert.equal(COORD_TYPE_OPTIONS.length, 3)
})

test('编辑回填：地点字段统一归一化为表单字符串', () => {
  const form = normalizeLocationForm({
    poiId: ' poi_1 ',
    name: '西湖',
    address: '杭州市西湖区',
    longitude: 120.1234567,
    latitude: 0,
    coordType: 'GCJ-02'
  })
  assert.deepEqual(form, {
    poiId: 'poi_1',
    name: '西湖',
    address: '杭州市西湖区',
    longitude: '120.1234567',
    latitude: '0',
    coordType: 'GCJ-02'
  })
  assert.deepEqual(normalizeLocationForm(null), emptyLocationForm())
})

test('列表地点文案：名称优先，其次地址/POI/坐标；未定位为 -', () => {
  assert.equal(postLocationLabel(null), '-')
  assert.equal(postLocationLabel(emptyLocationForm()), '-')
  assert.equal(postLocationLabel({ name: '西湖', address: '杭州市西湖区' }), '西湖')
  assert.equal(postLocationLabel({ address: '杭州市西湖区' }), '杭州市西湖区')
  assert.equal(postLocationLabel({ poiId: 'poi_1' }), 'poi_1')
  assert.equal(postLocationLabel({ longitude: 120.1, latitude: 30.1 }), '120.1, 30.1')
  assert.equal(postLocationLabel({ coordType: 'GCJ-02' }), 'GCJ-02')
})

test('地点详情文案：拼接名称、地址、POI、坐标与坐标系', () => {
  assert.equal(postLocationDetailText(null), '-')
  assert.equal(
    postLocationDetailText({
      poiId: 'poi_1', name: '西湖', address: '杭州市西湖区',
      longitude: 120.1234567, latitude: 30.1234567, coordType: 'GCJ-02'
    }),
    '西湖 · 杭州市西湖区 · POI poi_1 · 120.1234567, 30.1234567（GCJ-02）'
  )
  assert.equal(postLocationDetailText({ name: '西湖', coordType: 'BD-09' }), '西湖 · BD-09')
  assert.equal(postLocationDetailText({ coordType: 'WGS-84' }), 'WGS-84')
})

test('提交 payload：空地点返回 null（新增未定位 / 编辑清空）', () => {
  assert.equal(buildLocationPayload(null), null)
  assert.equal(buildLocationPayload(emptyLocationForm()), null)
  assert.equal(buildLocationPayload({ name: '   ', longitude: '', latitude: '' }), null)
})

test('提交 payload：文本去空白、经纬度转数字', () => {
  assert.deepEqual(
    buildLocationPayload({
      poiId: ' poi_1 ', name: ' 西湖 ', address: ' 杭州市西湖区 ',
      longitude: ' 120.1234567 ', latitude: '0', coordType: 'GCJ-02'
    }),
    {
      poiId: 'poi_1',
      name: '西湖',
      address: '杭州市西湖区',
      longitude: 120.1234567,
      latitude: 0,
      coordType: 'GCJ-02'
    }
  )
  assert.deepEqual(
    buildLocationPayload({ poiId: '', name: '仅名称', address: '', longitude: '', latitude: '', coordType: '' }),
    { poiId: '', name: '仅名称', address: '', longitude: null, latitude: null, coordType: '' }
  )
})

test('提交校验：经纬度成对、数字与范围、坐标系必填/合法', () => {
  assert.throws(() => buildLocationPayload({ longitude: '120.1', coordType: 'GCJ-02' }),
    /经纬度必须同时填写/)
  assert.throws(() => buildLocationPayload({ latitude: '30.1', coordType: 'GCJ-02' }),
    /经纬度必须同时填写/)
  assert.throws(() => buildLocationPayload({ longitude: 'abc', latitude: '30.1', coordType: 'GCJ-02' }),
    /经度必须是数字/)
  assert.throws(() => buildLocationPayload({ longitude: '120.1', latitude: 'abc', coordType: 'GCJ-02' }),
    /纬度必须是数字/)
  assert.throws(() => buildLocationPayload({ longitude: '180.1', latitude: '30.1', coordType: 'GCJ-02' }),
    /经度必须在 -180 到 180 之间/)
  assert.throws(() => buildLocationPayload({ longitude: '-180.1', latitude: '30.1', coordType: 'GCJ-02' }),
    /经度必须在 -180 到 180 之间/)
  assert.throws(() => buildLocationPayload({ longitude: '120.1', latitude: '90.1', coordType: 'GCJ-02' }),
    /纬度必须在 -90 到 90 之间/)
  assert.throws(() => buildLocationPayload({ longitude: '120.1', latitude: '-90.1', coordType: 'GCJ-02' }),
    /纬度必须在 -90 到 90 之间/)
  assert.throws(() => buildLocationPayload({ longitude: '120.1', latitude: '30.1' }),
    /填写经纬度时必须选择坐标系/)
  assert.throws(() => buildLocationPayload({ longitude: '120.1', latitude: '30.1', coordType: 'XYZ' }),
    /坐标系不支持/)
  assert.throws(() => buildLocationPayload({ coordType: 'XYZ' }),
    /坐标系不支持/)
})

test('提交校验：字段超长提示', () => {
  assert.throws(() => buildLocationPayload({ poiId: 'p'.repeat(65) }),
    /POI 标识长度不得超过 64/)
  assert.throws(() => buildLocationPayload({ name: '名'.repeat(129) }),
    /地点名称长度不得超过 128/)
  assert.throws(() => buildLocationPayload({ address: '址'.repeat(256) }),
    /地点地址长度不得超过 255/)
  assert.equal(buildLocationPayload({ poiId: 'p'.repeat(64) }).poiId.length, 64)
  assert.equal(buildLocationPayload({ name: '名'.repeat(128) }).name.length, 128)
  assert.equal(buildLocationPayload({ address: '址'.repeat(255) }).address.length, 255)
})
