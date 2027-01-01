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
  REGION_SEARCH_LIMIT,
  normalizeRegionCodeValue,
  isRegionCodeSixDigits,
  normalizeRegionEmitCode,
  normalizeRegionOptionCode,
  inferRegionLevel,
  formatRegionCodeOptionLabel,
  formatRegionCodeFallbackLabel,
  formatRegionManualHint,
  buildRegionOptionItems,
  findRegionBackfillLevels,
  buildRegionParentCode,
  resolveRegionSelectionCode,
  matchRegionOptionByLevel,
  resolveRegionBackfill,
  buildRegionSelectFallbackOptions,
  buildRegionSearchQuery,
  buildRegionSelectionPayload
} = region

test('行政区划六位码：2/4/6 位 API 码规范为 6 位，父级参数与层级推断正确', () => {
  assert.equal(normalizeRegionCodeValue(' 110000 '), '110000')
  assert.equal(normalizeRegionCodeValue(null), '')
  assert.equal(normalizeRegionCodeValue(undefined), '')
  assert.equal(isRegionCodeSixDigits('440305'), true)
  assert.equal(isRegionCodeSixDigits('4403'), false)
  assert.equal(isRegionCodeSixDigits(null), false)

  assert.equal(normalizeRegionEmitCode('11', 'PROVINCE'), '110000')
  assert.equal(normalizeRegionEmitCode('4403', 'CITY'), '440300')
  assert.equal(normalizeRegionEmitCode('440305', 'COUNTY'), '440305')
  assert.equal(normalizeRegionEmitCode('legacy-value', 'COUNTY'), 'legacy-value')
  assert.equal(normalizeRegionEmitCode('', ''), '')
  assert.equal(normalizeRegionOptionCode('32', 'PROVINCE'), '320000')
  assert.equal(normalizeRegionOptionCode('3201', 'CITY'), '320100')

  assert.equal(inferRegionLevel('11', ''), 'PROVINCE')
  assert.equal(inferRegionLevel('4403', ''), 'CITY')
  assert.equal(inferRegionLevel('440305', ''), 'COUNTY')
  assert.equal(inferRegionLevel('110000', 'PROVINCE'), 'PROVINCE')
  assert.equal(inferRegionLevel('110100', ''), 'CITY')

  assert.equal(buildRegionParentCode('110000', 'CITY'), '11')
  assert.equal(buildRegionParentCode('440300', 'COUNTY'), '4403')
  assert.equal(buildRegionParentCode('110000', 'PROVINCE'), '')
  assert.equal(buildRegionParentCode('', 'CITY'), '')
})

test('行政区划选项归一化：兼容包装/别名、规范 6 位 code、保留 name/fullName、按 code 去重', () => {
  const options = buildRegionOptionItems({
    items: [
      { code: '11', name: '北京市', fullName: '北京市', level: 'PROVINCE' },
      { code: '4403', name: '深圳市', fullName: '广东省 深圳市', level: 'CITY' },
      { code: '440305', name: '南山区', fullName: '广东省 深圳市 南山区', level: 'COUNTY' },
      { code: '110000', name: '北京市(重复)', fullName: '北京市', level: 'PROVINCE' },
      { code: '', name: '空值' },
      null,
      undefined
    ]
  })
  assert.deepEqual(options.map(item => item.value), ['110000', '440300', '440305'])
  assert.deepEqual(options.map(item => item.rawCode), ['11', '4403', '440305'])
  assert.equal(options[0].label, '北京市（110000）')
  assert.equal(options[1].label, '广东省 深圳市（440300）')
  assert.equal(options[2].name, '南山区')
  assert.equal(options[2].fullName, '广东省 深圳市 南山区')
  assert.equal(options[2].label, '广东省 深圳市 南山区（440305）')
  assert.equal(options[0].provinceCode, '11')
  assert.equal(options[1].cityCode, '4403')
  assert.equal(options[1].level, 'CITY')
  assert.equal(options[2].level, 'COUNTY')

  const mixedTop = buildRegionOptionItems([
    { code: '11', name: '北京市' },
    { code: '4403', name: '深圳市' },
    { code: '440305', name: '南山区' }
  ])
  assert.deepEqual(mixedTop.map(item => item.value), ['110000', '440300', '440305'])
  assert.equal(formatRegionCodeOptionLabel({ code: '4403', name: '深圳市' }), '深圳市（440300）')
  assert.equal(formatRegionCodeOptionLabel({ value: '110000', fullName: '北京市' }), '北京市（110000）')
  assert.equal(formatRegionCodeOptionLabel(null), '')
})

test('编辑回填层级判定：省 XX0000 / 市 XXXX00 / 区县 XXXXXX，非 6 位历史值标记非法', () => {
  assert.deepEqual(findRegionBackfillLevels('320000'), {
    valid: true,
    level: 'PROVINCE',
    code: '320000',
    provinceCode: '32',
    cityCode: '',
    countyCode: ''
  })
  assert.deepEqual(findRegionBackfillLevels('320100'), {
    valid: true,
    level: 'CITY',
    code: '320100',
    provinceCode: '32',
    cityCode: '3201',
    countyCode: ''
  })
  assert.deepEqual(findRegionBackfillLevels('320102'), {
    valid: true,
    level: 'COUNTY',
    code: '320102',
    provinceCode: '32',
    cityCode: '3201',
    countyCode: '320102'
  })
  assert.equal(findRegionBackfillLevels('3201').valid, false)
  assert.equal(findRegionBackfillLevels('legacy').level, '')
  assert.equal(findRegionBackfillLevels('').valid, false)
})

test('任意级别选择与清空回退：县 > 市 > 省 > 空，支持字符串或选项对象', () => {
  assert.equal(resolveRegionSelectionCode({ province: '110000', city: '110100', county: '110101' }), '110101')
  assert.equal(resolveRegionSelectionCode({ province: '110000', city: '110100', county: '' }), '110100')
  assert.equal(resolveRegionSelectionCode({ province: '110000', city: '', county: '' }), '110000')
  assert.equal(resolveRegionSelectionCode({ province: '', city: '', county: '' }), '')
  assert.equal(resolveRegionSelectionCode({}), '')
  assert.equal(resolveRegionSelectionCode(null), '')
  // API 原始短码也规范为 6 位
  assert.equal(resolveRegionSelectionCode({ province: '32' }), '320000')
  assert.equal(resolveRegionSelectionCode({ city: '3201' }), '320100')
  // 选项对象入参
  assert.equal(resolveRegionSelectionCode({
    province: { code: '110000' },
    city: { value: '110100' },
    county: { adcode: '110101' }
  }), '110101')
  assert.equal(resolveRegionSelectionCode({
    province: { code: '110000' },
    city: { value: '' },
    county: { adcode: '' }
  }), '110000')
})

test('回填路径解析：省/市/区县任意级别命中判定与未命中保留原值', () => {
  const provinces = buildRegionOptionItems([{ code: '11', name: '北京市', level: 'PROVINCE' }])
  const cities = buildRegionOptionItems([{ code: '1101', name: '市辖区', level: 'CITY' }])
  const counties = buildRegionOptionItems([{ code: '110101', name: '东城区', level: 'COUNTY' }])

  const provinceOnly = resolveRegionBackfill('110000', provinces, [], [])
  assert.equal(provinceOnly.valid, true)
  assert.equal(provinceOnly.level, 'PROVINCE')
  assert.equal(provinceOnly.complete, true)
  assert.equal(provinceOnly.missingLevel, '')
  assert.equal(provinceOnly.province.value, '110000')
  assert.equal(provinceOnly.city, null)
  assert.equal(provinceOnly.county, null)

  const cityOnly = resolveRegionBackfill('110100', provinces, cities, [])
  assert.equal(cityOnly.level, 'CITY')
  assert.equal(cityOnly.complete, true)
  assert.equal(cityOnly.missingLevel, '')
  assert.equal(cityOnly.city.value, '110100')
  assert.equal(cityOnly.county, null)

  const countyOnly = resolveRegionBackfill('110101', provinces, cities, counties)
  assert.equal(countyOnly.level, 'COUNTY')
  assert.equal(countyOnly.complete, true)
  assert.equal(countyOnly.county.value, '110101')

  const missingCounty = resolveRegionBackfill('110102', provinces, cities, counties)
  assert.equal(missingCounty.complete, false)
  assert.equal(missingCounty.missingLevel, 'COUNTY')
  assert.equal(missingCounty.code, '110102')
  assert.equal(missingCounty.fallbackLabel, '110102')

  const missingCity = resolveRegionBackfill('320100', provinces, cities, counties)
  assert.equal(missingCity.complete, false)
  assert.equal(missingCity.missingLevel, 'PROVINCE')
  assert.equal(missingCity.code, '320100')
  assert.equal(missingCity.fallbackLabel, '320100')

  const legacy = resolveRegionBackfill('legacy-code', provinces, cities, counties)
  assert.equal(legacy.valid, false)
  assert.equal(legacy.complete, false)
  assert.equal(legacy.code, 'legacy-code')
  assert.equal(legacy.fallbackLabel, 'legacy-code')

  const named = resolveRegionBackfill('110102', provinces, cities, counties, '西城区')
  assert.equal(named.fallbackLabel, '西城区（110102）')
  assert.equal(matchRegionOptionByLevel(provinces, '11', 'PROVINCE').value, '110000')
  assert.equal(matchRegionOptionByLevel(cities, '1101', 'CITY').value, '110100')
  assert.equal(matchRegionOptionByLevel(counties, '110101', 'COUNTY').value, '110101')
  assert.equal(matchRegionOptionByLevel(counties, '110102', 'COUNTY'), null)
})

test('兜底 label 与兜底选项：未命中保留当前 6 位值不丢、不重复置顶', () => {
  assert.equal(formatRegionCodeFallbackLabel('440305', '南山区'), '南山区（440305）')
  assert.equal(formatRegionCodeFallbackLabel('440305', ''), '440305')
  assert.equal(formatRegionCodeFallbackLabel('', '南山区'), '南山区')
  assert.equal(formatRegionCodeFallbackLabel(null, null), '')

  const base = [{ value: '110000', code: '110000', label: '北京市（110000）' }]
  const hit = buildRegionSelectFallbackOptions(base, '110000', '当前值：110000')
  assert.equal(hit.length, 1)
  assert.equal(hit[0].isFallback, undefined)

  const miss = buildRegionSelectFallbackOptions(base, '440305', '当前值：440305')
  assert.equal(miss.length, 2)
  assert.equal(miss[0].value, '440305')
  assert.equal(miss[0].code, '440305')
  assert.equal(miss[0].label, '当前值：440305')
  assert.equal(miss[0].isFallback, true)
  assert.equal(miss[1].value, '110000')

  const noSelected = buildRegionSelectFallbackOptions(base, '', 'current')
  assert.equal(noSelected.length, 1)
  const codeOnly = buildRegionSelectFallbackOptions([], '320102', '')
  assert.equal(codeOnly[0].label, '320102')
})

test('手工输入提示与选择 payload：6 位码合法、非 6 位保留不阻塞、payload 6 位 code', () => {
  assert.equal(formatRegionManualHint('440305'), '')
  assert.equal(formatRegionManualHint(''), '')
  const partial = formatRegionManualHint('4403')
  assert.ok(partial.includes('6 位'))
  assert.ok(partial.includes('4403'))
  const legacy = formatRegionManualHint('legacy')
  assert.ok(legacy.includes('legacy'))

  const provincePayload = buildRegionSelectionPayload(
    { code: '11', name: '北京市', fullName: '北京市', level: 'PROVINCE' },
    'PROVINCE'
  )
  assert.equal(provincePayload.code, '110000')
  assert.equal(provincePayload.name, '北京市')
  assert.equal(provincePayload.fullName, '北京市')
  assert.equal(provincePayload.level, 'PROVINCE')
  assert.equal(provincePayload.provinceCode, '11')

  const cityPayload = buildRegionSelectionPayload(
    { code: '4403', name: '深圳市', fullName: '广东省 深圳市', level: 'CITY' },
    'CITY'
  )
  assert.equal(cityPayload.code, '440300')
  assert.equal(cityPayload.cityCode, '4403')

  const countyPayload = buildRegionSelectionPayload(
    { code: '440305', name: '南山区', fullName: '广东省 深圳市 南山区', level: 'COUNTY' },
    'COUNTY'
  )
  assert.equal(countyPayload.code, '440305')
  assert.equal(countyPayload.provinceCode, '44')
  assert.equal(countyPayload.cityCode, '4403')

  const manualPayload = buildRegionSelectionPayload(null, '', '320102')
  assert.equal(manualPayload.code, '320102')
  assert.equal(manualPayload.fullName, '320102')
  assert.equal(buildRegionSelectionPayload(null, '', ''), null)
})

test('查询搜索参数：空关键字保留并默认全层级前 50 条，limit 上限 50', () => {
  assert.equal(REGION_SEARCH_LIMIT, 50)
  assert.deepEqual(buildRegionSearchQuery(' 南山 ', 50), { keyword: '南山', limit: 50 })
  assert.deepEqual(buildRegionSearchQuery('', 50), { keyword: '', limit: 50 })
  assert.deepEqual(buildRegionSearchQuery(null, 0), { keyword: '', limit: 50 })
  assert.deepEqual(buildRegionSearchQuery('深圳', 200), { keyword: '深圳', limit: 50 })
  assert.deepEqual(buildRegionSearchQuery('深圳', -1), { keyword: '深圳', limit: 50 })
})

test('查询参数清空与车辆 payload：空 regionCode 不传参、6 位码仍为字符串、表单不强制 regionCode', () => {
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

test('上报车辆页面：查询/表单改用行政区划组件，不再手填 regionCode，提交/查询仍为 6 位 code', () => {
  const source = read('src/views/iov/rsms/vehicle/index.vue')
  assert.ok(source.includes("import RegionCodeSelect from '../components/RegionCodeSelect.vue'"))
  assert.ok(source.includes("import RegionCodeSearchSelect from '../components/RegionCodeSearchSelect.vue'"))
  assert.ok(source.includes('components: { RegionCodeSelect, RegionCodeSearchSelect }'))
  assert.ok(source.includes('<region-code-select v-model="form.regionCode"'), '表单 regionCode 应使用三级联动组件')
  assert.ok(source.includes('<region-code-search-select v-model="queryParams.regionCode"'), '查询 regionCode 应使用行政区划搜索组件')
  assert.equal(/<el-input[^>]*v-model="form\.regionCode"/.test(source), false, '表单不再手填 regionCode')
  assert.equal(/<el-input[^>]*v-model="queryParams\.regionCode"/.test(source), false, '查询不再手填 regionCode')
  assert.equal(/regionCode:\s*\[\{\s*required:\s*true/.test(source), false, 'validateVehicleForm/rules 不要求 regionCode')
  assert.ok(source.includes("regionCode: ''"), 'defaultForm regionCode 仍为空字符串')
  assert.ok(source.includes('regionCode: undefined'), 'queryParams 仍保留 regionCode 查询参数')
  assert.ok(source.includes('this.queryParams.regionCode = undefined'), 'resetQuery 应清空 regionCode')
  assert.ok(source.includes('this.form.regionCode = row.regionCode || \'\''), '编辑回显原样传入 row.regionCode')
  assert.ok(source.includes('this.form.regionCode = data.regionCode || this.form.regionCode'), '详情回显原样传入 data.regionCode')
  assert.ok(source.includes('buildVehiclePayload(this.form)'), '提交仍走 buildVehiclePayload')
  assert.ok(source.includes('cleanQueryParams(this.queryParams)'), '查询参数清空空值')
})

test('行政区划选择组件：三级联动任意级别、兜底/重试/手工输入、查询远程搜索', () => {
  const select = read('src/views/iov/rsms/components/RegionCodeSelect.vue')
  assert.ok(select.includes("import { listRegionOptions } from '@/api/iov/es/region'"))
  assert.ok(select.includes('buildRegionOptionsParams'))
  assert.ok(select.includes('buildRegionOptionItems'))
  assert.ok(select.includes('findRegionBackfillLevels'))
  assert.ok(select.includes('resolveRegionSelectionCode'))
  assert.ok(select.includes('matchRegionOptionByLevel'))
  assert.ok(select.includes('buildRegionSelectFallbackOptions'))
  assert.ok(select.includes('buildRegionSelectionPayload'))
  assert.ok(select.includes('formatRegionManualHint'))
  assert.ok(select.includes('retryCascade'))
  assert.ok(select.includes('@change="handleProvinceChange"'))
  assert.ok(select.includes('@change="handleCityChange"'))
  assert.ok(select.includes('@change="handleCountyChange"'))
  assert.ok(select.includes('emitCurrentSelection'))
  assert.ok(select.includes('this.replyEmittedCode(\'\', null)'), '清空省应 emit 空值')
  assert.ok((select.match(/filterable/g) || []).length >= 3, '三级下拉均可搜索')
  assert.ok((select.match(/clearable/g) || []).length >= 4, '三级下拉与手工输入均可清空')
  assert.ok(select.includes('maxlength="6"'), '手工输入 6 位代码')
  assert.ok(select.includes('手动输入 6 位代码') && select.includes('返回区划选择'))
  assert.ok(select.includes('handleManualInput'))
  assert.ok(select.includes("$t('rsms.common.retry')"), '失败/空提供重试按钮')

  const search = read('src/views/iov/rsms/components/RegionCodeSearchSelect.vue')
  assert.ok(search.includes("import { listRegionOptions } from '@/api/iov/es/region'"))
  assert.ok(search.includes('buildRegionSearchQuery(text, 50)'), '查询不传 level、limit 50')
  assert.ok(search.includes('buildRegionOptionItems'))
  assert.ok(search.includes('buildRegionSelectFallbackOptions'), '当前值不在候选中兜底显示')
  assert.ok(search.includes('filterable') && search.includes('remote') && search.includes('clearable'))
  assert.ok(search.includes(':remote-method="handleSearch"'))
  assert.ok(search.includes('maxlength="6"'))
  assert.ok(search.includes('手动输入 6 位代码') && search.includes('返回区划搜索'))
  assert.ok(search.includes('handleManualInput'))
  assert.ok(search.includes('retry'))
  assert.ok(search.includes("this.$emit('input', '')"), '清空 emit 空值')
})

test('平台页核对：serverPlatform/clientPlatform 当前无 regionCode 字段，不新增后端不支持字段', () => {
  const server = read('src/views/iov/rsms/serverPlatform/index.vue')
  const client = read('src/views/iov/rsms/clientPlatform/index.vue')
  assert.equal(server.includes('regionCode'), false)
  assert.equal(client.includes('regionCode'), false)
})
