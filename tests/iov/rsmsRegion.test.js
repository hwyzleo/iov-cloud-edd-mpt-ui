const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const babel = require('@babel/core')

const ROOT = path.resolve(__dirname, '../..')
const read = (...segments) => fs.readFileSync(path.resolve(ROOT, ...segments), 'utf8')

function loadEsModule(filePath) {
  const transpiled = babel.transformFileSync(filePath, {
    babelrc: false,
    configFile: false,
    plugins: ['@babel/plugin-transform-modules-commonjs']
  })
  const module = { exports: {} }
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transpiled.code)(module, module.exports, require)
  return module.exports
}

const region = loadEsModule(path.resolve(ROOT, 'src/utils/iov/rsmsRegion.js'))
const rsms = loadEsModule(path.resolve(ROOT, 'src/utils/iov/rsms.js'))

const {
  REGION_OPTION_LIMIT,
  REGION_LEVELS,
  REGION_UNAVAILABLE_MESSAGE,
  REGION_FALLBACK_HINT_PREFIX,
  normalizeRegionCodeValue,
  isRegionCodeSixDigits,
  formatRegionOptionLabel,
  formatRegionCodeFallbackLabel,
  formatRegionManualHint,
  buildRegionOptionItems,
  buildRegionOptionsParams,
  findRegionBackfillLevels,
  resolveRegionSelectionCode,
  matchRegionOptionByLevel,
  resolveRegionBackfill,
  buildRegionSelectFallbackOptions,
  resolveRegionUnavailableMessage,
  isRegionCascadeUnavailable,
  buildRegionSelectionPayload
} = region

function walkFiles(dir, result) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  entries.forEach(entry => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkFiles(full, result)
    else result.push(full)
  })
  return result
}

test('RSMS 行政区划 API 封装：路径/方法/params 契约，且不引用 ES 行政区划接口', () => {
  const source = read('src/api/iov/rsms/region.js')
  assert.ok(source.includes("import request from '@/utils/request'"))
  assert.ok(source.includes("export const RSMS_REGION_BASE_URL = '/iov-rsms/api/mpt/rsms/v1'"))
  assert.ok(source.includes("url: '/iov-rsms/api/mpt/rsms/v1/regions/options'"))
  assert.ok(/method:\s*'get'/.test(source))
  assert.ok(/params:\s*query/.test(source))
  assert.ok(source.includes('export function listRegionOptions(query)'))
  assert.equal(source.includes('@/api/iov/es/region'), false)
})

test('行政区划选项归一化：6 位 code 直接使用、去重、label 为 fullName/name（code）', () => {
  assert.equal(normalizeRegionCodeValue(' 440305 '), '440305')
  assert.equal(normalizeRegionCodeValue(null), '')
  assert.equal(normalizeRegionCodeValue(undefined), '')
  assert.equal(normalizeRegionCodeValue({ code: ' 440000 ' }), '440000')
  assert.equal(isRegionCodeSixDigits('440305'), true)
  assert.equal(isRegionCodeSixDigits('4403'), false)

  const options = buildRegionOptionItems({
    code: '200',
    message: 'ok',
    data: [
      {
        code: '440000',
        name: '广东省',
        fullName: '广东省',
        level: 'PROVINCE',
        parentCode: null,
        provinceCode: '440000',
        cityCode: null,
        provinceName: '广东省',
        cityName: null
      },
      {
        code: '440300',
        name: '深圳市',
        fullName: '广东省 深圳市',
        level: 'CITY',
        parentCode: '440000',
        provinceCode: '440000',
        cityCode: '440300'
      },
      {
        code: '440305',
        name: '南山区',
        fullName: '广东省 深圳市 南山区',
        level: 'COUNTY',
        parentCode: '440300',
        provinceCode: '440000',
        cityCode: '440300'
      },
      { code: '440000', name: '广东省(重复)', fullName: '广东省', level: 'PROVINCE' },
      { code: '', name: '空值' },
      null,
      undefined
    ]
  })
  assert.deepEqual(options.map(item => item.code), ['440000', '440300', '440305'])
  assert.deepEqual(options.map(item => item.value), ['440000', '440300', '440305'])
  assert.equal(options[0].label, '广东省（440000）')
  assert.equal(options[0].parentCode, '')
  assert.equal(options[1].label, '广东省 深圳市（440300）')
  assert.equal(options[1].parentCode, '440000')
  assert.equal(options[1].provinceCode, '440000')
  assert.equal(options[1].cityCode, '440300')
  assert.equal(options[2].label, '广东省 深圳市 南山区（440305）')
  assert.equal(options[2].level, 'COUNTY')

  // 不再对后端 code 做 2/4 位补齐
  const rawShort = buildRegionOptionItems([{ code: '11', name: '北京市', level: 'PROVINCE' }])
  assert.equal(rawShort[0].code, '11')
  assert.equal(rawShort[0].label, '北京市（11）')
  assert.equal(formatRegionOptionLabel({ code: '440300', name: '深圳市' }), '深圳市（440300）')
  assert.equal(formatRegionOptionLabel({ code: '440300', fullName: '广东省 深圳市', name: '深圳市' }), '广东省 深圳市（440300）')
  assert.equal(formatRegionOptionLabel(null), '')
})

test('行政区划请求参数：level 必填、CITY/COUNTY 传 6 位 parentCode、limit 上限 50', () => {
  assert.deepEqual(REGION_LEVELS, ['PROVINCE', 'CITY', 'COUNTY'])
  assert.equal(REGION_OPTION_LIMIT, 50)
  assert.deepEqual(buildRegionOptionsParams('PROVINCE'), { level: 'PROVINCE', limit: 50 })
  assert.deepEqual(buildRegionOptionsParams('PROVINCE', '', '', 50), { level: 'PROVINCE', limit: 50 })
  assert.deepEqual(buildRegionOptionsParams('CITY', '440000', '', 50), {
    level: 'CITY', parentCode: '440000', limit: 50
  })
  assert.deepEqual(buildRegionOptionsParams('COUNTY', '440300', ' 南山 ', 200), {
    level: 'COUNTY', parentCode: '440300', keyword: '南山', limit: 50
  })
  assert.equal(buildRegionOptionsParams('CITY', '', '', 50), null)
  assert.equal(buildRegionOptionsParams('COUNTY', null), null)
  assert.equal(buildRegionOptionsParams('TOWN', '440300'), null)
  assert.equal(buildRegionOptionsParams('', '440300'), null)
  assert.equal(buildRegionOptionsParams('CITY', '440000', '', 0).limit, 50)
})

test('编辑回填层级判定：XX0000 省 / XXXX00 市 / 其他 6 位县，非 6 位标记 invalid', () => {
  assert.deepEqual(findRegionBackfillLevels('440000'), {
    valid: true,
    level: 'PROVINCE',
    code: '440000',
    provinceCode: '440000',
    cityCode: '',
    countyCode: ''
  })
  assert.deepEqual(findRegionBackfillLevels('440300'), {
    valid: true,
    level: 'CITY',
    code: '440300',
    provinceCode: '440000',
    cityCode: '440300',
    countyCode: ''
  })
  assert.deepEqual(findRegionBackfillLevels('440305'), {
    valid: true,
    level: 'COUNTY',
    code: '440305',
    provinceCode: '440000',
    cityCode: '440300',
    countyCode: '440305'
  })
  assert.equal(findRegionBackfillLevels('4403').valid, false)
  assert.equal(findRegionBackfillLevels('legacy').valid, false)
  assert.equal(findRegionBackfillLevels('').valid, false)
})

test('任意级别选择与清空回退：县 > 市 > 省 > 空，直接返回 6 位 code', () => {
  assert.equal(resolveRegionSelectionCode({ province: '440000', city: '440300', county: '440305' }), '440305')
  assert.equal(resolveRegionSelectionCode({ province: '440000', city: '440300', county: '' }), '440300')
  assert.equal(resolveRegionSelectionCode({ province: '440000', city: '', county: '' }), '440000')
  assert.equal(resolveRegionSelectionCode({ province: '', city: '', county: '' }), '')
  assert.equal(resolveRegionSelectionCode({}), '')
  assert.equal(resolveRegionSelectionCode(null), '')
  // 非 6 位值不补齐
  assert.equal(resolveRegionSelectionCode({ province: '44' }), '44')
  // 支持选项对象入参
  assert.equal(resolveRegionSelectionCode({
    province: { code: '440000' },
    city: { value: '440300' },
    county: { code: '440305' }
  }), '440305')
  assert.equal(resolveRegionSelectionCode({
    province: { code: '440000' },
    city: { value: '' },
    county: { code: '' }
  }), '440000')
})

test('回填路径解析：省/市/区县命中、未命中保留原值、父级不匹配判定', () => {
  const provinces = buildRegionOptionItems([{ code: '440000', name: '广东省', fullName: '广东省', level: 'PROVINCE' }])
  const cities = buildRegionOptionItems([{ code: '440300', name: '深圳市', fullName: '广东省 深圳市', level: 'CITY' }])
  const counties = buildRegionOptionItems([{ code: '440305', name: '南山区', fullName: '广东省 深圳市 南山区', level: 'COUNTY' }])

  const provinceOnly = resolveRegionBackfill('440000', provinces, [], [])
  assert.equal(provinceOnly.valid, true)
  assert.equal(provinceOnly.level, 'PROVINCE')
  assert.equal(provinceOnly.complete, true)
  assert.equal(provinceOnly.missingLevel, '')
  assert.equal(provinceOnly.province.code, '440000')
  assert.equal(provinceOnly.city, null)
  assert.equal(provinceOnly.county, null)

  const cityOnly = resolveRegionBackfill('440300', provinces, cities, [])
  assert.equal(cityOnly.level, 'CITY')
  assert.equal(cityOnly.complete, true)
  assert.equal(cityOnly.missingLevel, '')
  assert.equal(cityOnly.city.code, '440300')
  assert.equal(cityOnly.county, null)

  const county = resolveRegionBackfill('440305', provinces, cities, counties)
  assert.equal(county.level, 'COUNTY')
  assert.equal(county.complete, true)
  assert.equal(county.missingLevel, '')
  assert.equal(county.county.code, '440305')

  // 字典无该区县码：保留原值，标记缺失区县
  const missingCounty = resolveRegionBackfill('440306', provinces, cities, counties)
  assert.equal(missingCounty.valid, true)
  assert.equal(missingCounty.complete, false)
  assert.equal(missingCounty.missingLevel, 'COUNTY')
  assert.equal(missingCounty.code, '440306')
  assert.equal(missingCounty.fallbackLabel, '440306')

  // 上级不匹配（省不存在）：保留原值
  const missingProvince = resolveRegionBackfill('320100', provinces, cities, counties)
  assert.equal(missingProvince.complete, false)
  assert.equal(missingProvince.missingLevel, 'PROVINCE')
  assert.equal(missingProvince.code, '320100')

  // 条件名称兜底 label
  const named = resolveRegionBackfill('440306', provinces, cities, counties, '宝安区')
  assert.equal(named.fallbackLabel, '宝安区（440306）')

  // 历史非 6 位值：保留原值并标记 invalid
  const legacy = resolveRegionBackfill('legacy-code', provinces, cities, counties)
  assert.equal(legacy.valid, false)
  assert.equal(legacy.complete, false)
  assert.equal(legacy.code, 'legacy-code')
  assert.equal(legacy.fallbackLabel, 'legacy-code')

  assert.equal(matchRegionOptionByLevel(provinces, '440000', 'PROVINCE').code, '440000')
  assert.equal(matchRegionOptionByLevel(cities, '440300', 'CITY').code, '440300')
  assert.equal(matchRegionOptionByLevel(counties, '440305', 'COUNTY').code, '440305')
  assert.equal(matchRegionOptionByLevel(counties, '440306', 'COUNTY'), null)
})

test('兜底 label 与兜底选项：未命中保留当前值不丢、不重复置顶', () => {
  assert.equal(formatRegionCodeFallbackLabel('440305', '南山区'), '南山区（440305）')
  assert.equal(formatRegionCodeFallbackLabel('440305', ''), '440305')
  assert.equal(formatRegionCodeFallbackLabel('', '南山区'), '南山区')
  assert.equal(formatRegionCodeFallbackLabel(null, null), '')

  const base = [{ code: '440000', value: '440000', label: '广东省（440000）' }]
  const hit = buildRegionSelectFallbackOptions(base, '440000', '当前值：440000')
  assert.equal(hit.length, 1)
  assert.equal(hit[0].isFallback, undefined)

  const miss = buildRegionSelectFallbackOptions(base, '440306', '当前值：440306')
  assert.equal(miss.length, 2)
  assert.equal(miss[0].value, '440306')
  assert.equal(miss[0].code, '440306')
  assert.equal(miss[0].label, '当前值：440306')
  assert.equal(miss[0].isFallback, true)
  assert.equal(miss[1].value, '440000')

  const noSelected = buildRegionSelectFallbackOptions(base, '', 'current')
  assert.equal(noSelected.length, 1)
  const codeOnly = buildRegionSelectFallbackOptions([], '440305', '')
  assert.equal(codeOnly[0].label, '440305')
})

test('手动 6 位提示与 region-change payload：6 位合法、非 6 位保留提示、payload 为 6 位 code', () => {
  assert.equal(formatRegionManualHint('440305'), '')
  assert.equal(formatRegionManualHint(''), '')
  const partial = formatRegionManualHint('4403')
  assert.ok(partial.includes('6 位'))
  assert.ok(partial.includes('4403'))
  const legacy = formatRegionManualHint('legacy')
  assert.ok(legacy.includes('legacy'))

  const provincePayload = buildRegionSelectionPayload(
    { code: '440000', name: '广东省', fullName: '广东省', level: 'PROVINCE' },
    'PROVINCE'
  )
  assert.equal(provincePayload.code, '440000')
  assert.equal(provincePayload.name, '广东省')
  assert.equal(provincePayload.fullName, '广东省')
  assert.equal(provincePayload.level, 'PROVINCE')
  assert.equal(provincePayload.provinceCode, '440000')

  const cityPayload = buildRegionSelectionPayload(
    { code: '440300', name: '深圳市', fullName: '广东省 深圳市', level: 'CITY', parentCode: '440000' },
    'CITY'
  )
  assert.equal(cityPayload.code, '440300')
  assert.equal(cityPayload.level, 'CITY')
  assert.equal(cityPayload.parentCode, '440000')
  assert.equal(cityPayload.cityCode, '440300')

  const countyPayload = buildRegionSelectionPayload(
    { code: '440305', name: '南山区', fullName: '广东省 深圳市 南山区', level: 'COUNTY', parentCode: '440300' },
    'COUNTY'
  )
  assert.equal(countyPayload.code, '440305')
  assert.equal(countyPayload.level, 'COUNTY')
  assert.equal(countyPayload.provinceCode, '440000')
  assert.equal(countyPayload.cityCode, '440300')
  assert.equal(countyPayload.parentCode, '440300')

  const manualPayload = buildRegionSelectionPayload(null, '', '440305')
  assert.equal(manualPayload.code, '440305')
  assert.equal(manualPayload.fullName, '440305')
  assert.equal(buildRegionSelectionPayload(null, '', ''), null)
})

test('失败/为空兜底状态：任一层失败或空数组均友好提示，当前值不丢', () => {
  assert.equal(
    resolveRegionUnavailableMessage({
      province: { failed: true, empty: false },
      city: { failed: false, empty: false },
      county: { failed: false, empty: false }
    }).includes('加载失败'),
    true
  )
  assert.equal(
    resolveRegionUnavailableMessage({
      province: { failed: false, empty: true },
      city: { failed: false, empty: false },
      county: { failed: false, empty: false }
    }).includes('未获取到省份'),
    true
  )
  assert.equal(
    resolveRegionUnavailableMessage({
      province: { failed: false, empty: false },
      city: { failed: false, empty: true },
      county: { failed: false, empty: false },
      provinceCode: '440000'
    }).includes('未获取到城市'),
    true
  )
  assert.equal(
    resolveRegionUnavailableMessage({
      province: { failed: false, empty: false },
      city: { failed: false, empty: false },
      county: { failed: true, empty: false },
      provinceCode: '440000',
      cityCode: '440300'
    }).includes('区县行政区划数据加载失败'),
    true
  )
  assert.equal(isRegionCascadeUnavailable({
    province: { failed: false, empty: false },
    city: { failed: false, empty: false },
    county: { failed: false, empty: false }
  }), false)
  assert.equal(isRegionCascadeUnavailable({
    province: { failed: false, empty: false },
    city: { failed: false, empty: false },
    county: { failed: false, empty: false },
    provinceCode: '440000',
    cityCode: '440300'
  }), false)
  assert.ok(REGION_UNAVAILABLE_MESSAGE.includes('6 位'))
  assert.ok(REGION_FALLBACK_HINT_PREFIX.includes('保留当前值'))
})

test('查询清空与车辆 payload：regionCode 仍为字段，空值不传，非必填', () => {
  assert.deepEqual(rsms.cleanQueryParams({ regionCode: '', vin: 'V1', pageNum: 1 }), { vin: 'V1', pageNum: 1 })
  assert.deepEqual(rsms.cleanQueryParams({ regionCode: '   ' }), {})
  assert.deepEqual(rsms.cleanQueryParams({ regionCode: undefined }), {})
  assert.deepEqual(rsms.cleanQueryParams({ regionCode: '440305' }), { regionCode: '440305' })

  const baseForm = {
    vin: 'LFVW1234567890123',
    modelCode: 'M1',
    protocolVersion: '2025',
    accessStatus: 'APPROVED',
    effectiveFrom: '2026-12-31 00:00:00',
    clientPlatformIds: ['1']
  }
  assert.equal(rsms.validateVehicleForm(baseForm), '')
  assert.equal(rsms.buildVehiclePayload({ ...baseForm, regionCode: ' 440305 ' }).regionCode, '440305')
  assert.equal(rsms.buildVehiclePayload({ ...baseForm, regionCode: '' }).regionCode, '')
  assert.equal(rsms.buildVehiclePayload({ ...baseForm, regionCode: undefined }).regionCode, '')
  assert.equal(rsms.buildVehiclePayload(baseForm).regionCode, '')
})

test('上报车辆页面：查询与表单改用 RSMS RegionSelect，不再手填 regionCode，提交/查询仍为 6 位 code', () => {
  const source = read('src/views/iov/rsms/vehicle/index.vue')
  assert.ok(source.includes("import RegionSelect from '../components/RegionSelect.vue'"))
  assert.ok(source.includes('components: { RegionSelect }'))
  assert.ok(source.includes('<region-select v-model="queryParams.regionCode"'), '查询 regionCode 应使用 RegionSelect')
  assert.ok(source.includes('<region-select v-model="form.regionCode"'), '表单 regionCode 应使用 RegionSelect')
  assert.equal(/<el-input[^>]*v-model="queryParams\.regionCode"/.test(source), false, '查询不再手填 regionCode')
  assert.equal(/<el-input[^>]*v-model="form\.regionCode"/.test(source), false, '表单不再手填 regionCode')
  assert.equal(/regionCode:\s*\[\{\s*required:\s*true/.test(source), false, '不要求 regionCode 必填')
  assert.ok(source.includes("regionCode: ''"), 'defaultForm regionCode 仍为空字符串')
  assert.ok(source.includes('regionCode: undefined'), 'queryParams 仍保留 regionCode 查询参数')
  assert.ok(source.includes('this.queryParams.regionCode = undefined'), 'resetQuery 应清空 regionCode')
  assert.ok(source.includes("this.form.regionCode = row.regionCode || ''"), '编辑回显原样传入 row.regionCode')
  assert.ok(source.includes('this.form.regionCode = data.regionCode || this.form.regionCode'), '详情回显原样传入 data.regionCode')
  assert.ok(source.includes('buildVehiclePayload(this.form)'), '提交仍走 buildVehiclePayload')
  assert.ok(source.includes('cleanQueryParams(this.queryParams)'), '查询参数清空空值')
})

test('RegionSelect 组件：RSMS API、三级级联、任意级别/清空/回填/兜底重试/手动输入', () => {
  const source = read('src/views/iov/rsms/components/RegionSelect.vue')
  assert.ok(source.includes("import { listRegionOptions } from '@/api/iov/rsms/region'"))
  assert.ok(source.includes('buildRegionOptionsParams'))
  assert.ok(source.includes('buildRegionOptionItems'))
  assert.ok(source.includes('findRegionBackfillLevels'))
  assert.ok(source.includes('resolveRegionSelectionCode'))
  assert.ok(source.includes('matchRegionOptionByLevel'))
  assert.ok(source.includes('buildRegionSelectFallbackOptions'))
  assert.ok(source.includes('buildRegionSelectionPayload'))
  assert.ok(source.includes('formatRegionManualHint'))
  assert.ok(source.includes('resolveRegionUnavailableMessage'))
  assert.ok(source.includes('isRegionCascadeUnavailable'))
  assert.ok(source.includes('retryCascade'))
  assert.ok(source.includes('handleProvinceChange'))
  assert.ok(source.includes('handleCityChange'))
  assert.ok(source.includes('handleCountyChange'))
  assert.ok(source.includes('emitCurrentSelection'))
  assert.ok(source.includes("this.replyEmittedCode('', null)"), '清空省应 emit 空值')
  assert.ok((source.match(/filterable/g) || []).length >= 3, '三级下拉均可搜索')
  assert.ok((source.match(/clearable/g) || []).length >= 4, '三级下拉与手动输入均可清空')
  assert.ok((source.match(/<el-select/g) || []).length === 3, '使用三个 el-select 三级联动')
  assert.ok(source.includes('maxlength="6"'), '手动输入 6 位代码')
  assert.ok(source.includes('手动输入 6 位代码') && source.includes('返回区划选择'))
  assert.ok(source.includes('handleManualInput'))
  assert.ok(source.includes("$emit('region-change'"))
  assert.ok(source.includes("$emit('input'"))
  assert.ok(source.includes("$t('rsms.common.retry')"), '失败/为空提供重试按钮')
  assert.ok(source.includes('backfillIncomplete'), '未命中保留当前值并提示')
  assert.ok(source.includes('compact'), '查询紧凑样式')
  assert.equal(source.includes('@/api/iov/es/region'), false)
  assert.equal(source.includes('views/iov/es'), false)
})

test('RSMS 代码范围不引用 ES 行政区划接口/组件，平台页核对无 regionCode 字段', () => {
  const forbidden = ['@/api/iov/es/region', 'views/iov/es/components/RegionSelect', 'views/iov/es/']
  const files = []
  const rsmsViews = path.resolve(ROOT, 'src/views/iov/rsms')
  walkFiles(rsmsViews, files)
  walkFiles(path.resolve(ROOT, 'src/utils/iov'), files)
  walkFiles(path.resolve(ROOT, 'src/api/iov/rsms'), files)
  files.push(path.resolve(ROOT, 'src/api/iov/rsms.js'))
  files.push(path.resolve(ROOT, 'src/utils/iov/rsms.js'))
  files.push(path.resolve(ROOT, 'src/utils/iov/rsmsRegion.js'))
  files.forEach(file => {
    const source = fs.readFileSync(file, 'utf8')
    forbidden.forEach(token => {
      assert.equal(source.includes(token), false, path.relative(ROOT, file) + ' 不得引用 ' + token)
    })
  })

  const server = read('src/views/iov/rsms/serverPlatform/index.vue')
  const client = read('src/views/iov/rsms/clientPlatform/index.vue')
  assert.equal(server.includes('regionCode'), false, 'serverPlatform 当前无 regionCode 字段，不新增')
  assert.equal(client.includes('regionCode'), false, 'clientPlatform 当前无 regionCode 字段，不新增')
})
