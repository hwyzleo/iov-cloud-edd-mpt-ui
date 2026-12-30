/**
 * 门店信息管理页面契约与纯函数单元测试（EDD-MPT-DSN-CR-010）。
 * 覆盖 API 模块、纯函数工具与页面源码契约；执行：npm run test:unit
 */
const path = require('path')
const fs = require('fs')
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  SERVICE_TYPE_OPTIONS,
  SERVICE_TYPE_LABELS,
  SERVICE_TYPE_TAGS,
  STORE_FORMAT_LABELS,
  STORE_FORMAT_TAGS,
  DEALERSHIP_STATE_LABELS,
  DEALERSHIP_STATE_TAGS,
  serviceTypeLabel,
  serviceTypeTag,
  storeFormatLabel,
  storeFormatTag,
  dealershipStateLabel,
  dealershipStateTag,
  enableLabel,
  enableTag,
  normalizeServiceTypes,
  joinServiceTypes,
  formatServiceTypes,
  buildDealershipQuery,
  buildDealershipPayload,
  validateDealershipForm,
  validateBusinessHours,
  summarizeImportResult,
  formatDealershipTime
} = require('../../src/utils/org/dealership')

const ROOT = path.resolve(__dirname, '../..')
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8')
const repeat = (char, count) => new Array(count + 1).join(char)

function validForm(overrides) {
  return Object.assign({
    code: 'SH001',
    name: '上海体验中心',
    orgCode: 'ORG01',
    regionCode: 'R01',
    areaCode: 'A01',
    serviceType: ['S', 'A'],
    state: '1',
    enable: true,
    sort: 0
  }, overrides || {})
}

test('API 模块：BASE/路径/方法与契约一致，导出与导入修正', () => {
  const api = read('src/api/org/dealership/info.js')
  assert.match(api, /const BASE = '\/edd-org\/api\/mpt\/dealership\/v1'/)
  assert.match(api, /export function listDealership\(query\)[\s\S]*?url: BASE \+ '\/list',\s*method: 'get'/)
  assert.match(api, /export function getDealership\(dealershipId\)[\s\S]*?url: BASE \+ '\/' \+ dealershipId,\s*method: 'get'/)
  assert.match(api, /export function addDealership\(data\)[\s\S]*?url: BASE,\s*method: 'post'/)
  assert.match(api, /export function updateDealership\(data\)[\s\S]*?url: BASE,\s*method: 'put'/)
  assert.match(api, /export function delDealership\(dealershipIds\)[\s\S]*?url: BASE \+ '\/' \+ dealershipIds,\s*method: 'delete'/)
  assert.match(api, /export function orgTreeSelect\(query\)[\s\S]*?url: BASE \+ '\/orgTree',\s*method: 'get'/)
  assert.match(api, /export function listRegionOptions\(params\)[\s\S]*?url: BASE \+ '\/regionOptions',\s*method: 'get'/)
  assert.match(api, /export const EXPORT_URL = BASE \+ '\/export'/)
  assert.match(api, /export const IMPORT_TEMPLATE_URL = BASE \+ '\/importTemplate'/)
  assert.ok(!api.includes('edd-org/dealership/export'), '不得保留旧导出路径')
  assert.ok(!api.includes('/iov-es'), '不得依赖 IOV-ES 区划接口')
  assert.ok(!api.includes('updateSupport'), '导入不得传 updateSupport')

  assert.match(api, /export function importDealership\(file\)[\s\S]*?new FormData\(\)/)
  assert.match(api, /formData\.append\('file', file\)/)
  assert.match(api, /url: BASE \+ '\/import',\s*method: 'post',\s*data: formData,\s*headers: \{ 'Content-Type': 'multipart\/form-data' \}/)
  assert.ok(!api.includes('/system/user'), '不得保留 RuoYi 遗留端点')
})

test('枚举标签与徽章映射：未知值安全回退', () => {
  assert.deepEqual(SERVICE_TYPE_OPTIONS, [
    { value: 'S', label: '销售' },
    { value: 'D', label: '交付' },
    { value: 'A', label: '售后' }
  ])
  assert.deepEqual(SERVICE_TYPE_LABELS, { S: '销售', D: '交付', A: '售后' })
  assert.deepEqual(SERVICE_TYPE_TAGS, { S: 'normal', D: 'transit', A: 'warning' })
  Object.keys(SERVICE_TYPE_TAGS).forEach(function(key) {
    assert.ok(['normal', 'transit', 'warning', 'danger', 'offline'].includes(SERVICE_TYPE_TAGS[key]),
      '服务类型徽章语义类型须为 StatusBadge 支持的合法值')
  })
  assert.deepEqual(STORE_FORMAT_LABELS, { 1: '直营', 2: '授权', 3: '经销' })
  assert.deepEqual(STORE_FORMAT_TAGS, { 1: 'normal', 2: 'transit', 3: 'offline' })
  assert.deepEqual(DEALERSHIP_STATE_LABELS, {
    '0': '停业', '1': '营业', '2': '在建', '3': '取消', '4': '整改', '5': '撤销'
  })
  assert.deepEqual(DEALERSHIP_STATE_TAGS, {
    '0': 'offline', '1': 'normal', '2': 'warning', '3': 'offline', '4': 'warning', '5': 'offline'
  })

  assert.equal(serviceTypeLabel('S'), '销售')
  assert.equal(serviceTypeLabel('X'), 'X')
  assert.equal(serviceTypeLabel(null), '—')
  assert.equal(serviceTypeTag('A'), 'warning')
  assert.equal(serviceTypeTag('X'), 'offline')

  assert.equal(storeFormatLabel(1), '直营')
  assert.equal(storeFormatLabel('2'), '授权')
  assert.equal(storeFormatLabel(9), '9')
  assert.equal(storeFormatLabel(null), '—')
  assert.equal(storeFormatTag(1), 'normal')
  assert.equal(storeFormatTag('3'), 'offline')
  assert.equal(storeFormatTag(9), 'offline')

  assert.equal(dealershipStateLabel('5'), '撤销')
  assert.equal(dealershipStateLabel('9'), '9')
  assert.equal(dealershipStateLabel(undefined), '—')
  assert.equal(dealershipStateTag('1'), 'normal')
  assert.equal(dealershipStateTag('4'), 'warning')
  assert.equal(dealershipStateTag('9'), 'offline')

  assert.equal(enableLabel(true), '启用')
  assert.equal(enableLabel(false), '停用')
  assert.equal(enableLabel(1), '启用')
  assert.equal(enableLabel('0'), '停用')
  assert.equal(enableLabel(null), '—')
  assert.equal(enableTag(true), 'normal')
  assert.equal(enableTag(false), 'offline')
  assert.equal(enableTag('1'), 'normal')
  assert.equal(enableTag(0), 'offline')
})

test('服务类型规范化：数组/逗号串/去重/固定顺序/过滤非法值', () => {
  assert.deepEqual(normalizeServiceTypes(['A', 'S', 'S']), ['S', 'A'])
  assert.deepEqual(normalizeServiceTypes('A,D,S,S'), ['S', 'D', 'A'])
  assert.deepEqual(normalizeServiceTypes(' A , X ,'), ['A'])
  assert.deepEqual(normalizeServiceTypes(''), [])
  assert.deepEqual(normalizeServiceTypes(null), [])
  assert.deepEqual(normalizeServiceTypes(123), [])
  assert.equal(joinServiceTypes(['A', 'D', 'D']), 'D,A')
  assert.equal(joinServiceTypes(''), '')
  assert.equal(formatServiceTypes('S,A'), '销售、售后')
  assert.equal(formatServiceTypes([]), '—')
  assert.equal(formatServiceTypes('X'), '—')
})

test('查询构造：trim、空值省略、透传、分页可选、日期范围参数', () => {
  const query = buildDealershipQuery({
    code: '  SH001 ',
    name: ' 上海 ',
    regionCode: 'R1',
    areaCode: 'A1',
    provinceCode: '31',
    cityCode: '3101',
    countyCode: '310101',
    orgCode: 'ORG',
    serviceType: 'A',
    state: '1',
    enable: 'false',
    pageNum: 2,
    pageSize: 20,
    emptyField: 'x'
  }, ['2026-12-01', '2026-12-29'])

  assert.deepEqual(query, {
    code: 'SH001',
    name: '上海',
    regionCode: 'R1',
    areaCode: 'A1',
    provinceCode: '31',
    cityCode: '3101',
    countyCode: '310101',
    orgCode: 'ORG',
    serviceType: 'A',
    state: '1',
    enable: false,
    pageNum: 2,
    pageSize: 20,
    params: { beginTime: '2026-12-01', endTime: '2026-12-29' }
  })

  const noPaging = buildDealershipQuery({ code: ' ', name: '' }, [], { paging: false })
  assert.deepEqual(noPaging, {})
  assert.ok(!Object.prototype.hasOwnProperty.call(noPaging, 'params'))

  const enableTrue = buildDealershipQuery({ enable: true, pageNum: 0, pageSize: 0 }, null)
  assert.equal(enableTrue.enable, true)
  assert.equal(enableTrue.pageNum, 1)
  assert.equal(enableTrue.pageSize, 10)

  const defaults = buildDealershipQuery(undefined, [null, ''])
  assert.deepEqual(defaults, { pageNum: 1, pageSize: 10 })
})

test('表单载荷：trim/规范化/默认值/白名单/编辑模式提交只读 code', () => {
  const form = {
    id: 12,
    code: ' SH001 ',
    name: ' 体验中心 ',
    shortName: '',
    serviceType: ['A', 'S', 'S'],
    storeFormat: '2',
    registeredCapital: '100.50',
    enable: undefined,
    sort: '',
    state: 1,
    orgCode: 'ORG',
    regionCode: 'R1',
    areaCode: 'A1',
    orgName: '组织展示名',
    regionName: '大区展示名',
    provinceName: '上海',
    createTime: '2026-12-29 10:00:00'
  }
  const payload = buildDealershipPayload(form)
  assert.equal(payload.id, 12)
  assert.equal(payload.code, 'SH001')
  assert.equal(payload.name, '体验中心')
  assert.equal(payload.shortName, null)
  assert.equal(payload.serviceType, 'S,A')
  assert.equal(payload.storeFormat, 2)
  assert.equal(payload.registeredCapital, 100.5)
  assert.equal(payload.enable, true)
  assert.equal(payload.sort, null)
  assert.equal(payload.state, '1')
  assert.equal(payload.orgName, undefined)
  assert.equal(payload.regionName, undefined)
  assert.equal(payload.provinceName, undefined)
  assert.equal(payload.createTime, undefined)

  const editPayload = buildDealershipPayload(form, 'edit')
  assert.equal(editPayload.code, 'SH001', '编辑模式必须提交易被后端校验的只读 code')
  assert.equal(editPayload.id, 12)
  assert.equal(editPayload.name, '体验中心')
  assert.equal(editPayload.shortName, null)
  assert.equal(editPayload.serviceType, 'S,A')
  assert.equal(editPayload.storeFormat, 2)
  assert.equal(editPayload.orgName, undefined)

  const editWithIdOnly = buildDealershipPayload({ id: 9, code: ' D009 ', name: '门店' }, 'edit')
  assert.equal(editWithIdOnly.id, 9)
  assert.equal(editWithIdOnly.code, 'D009', '编辑模式 code 应 trim 后提交')
  assert.equal(editWithIdOnly.name, '门店')

  const disabled = buildDealershipPayload({ enable: 'false', sort: '15', storeFormat: '' })
  assert.equal(disabled.enable, false)
  assert.equal(disabled.sort, 15)
  assert.equal(disabled.storeFormat, null)
})

test('表单校验：必填/格式/枚举/长度/经纬度/营业时间/邮编/邮箱/注册资本', () => {
  assert.deepEqual(validateDealershipForm(validForm()), {})

  const requiredFields = ['code', 'name', 'orgCode', 'regionCode', 'areaCode', 'serviceType', 'state']
  requiredFields.forEach(function(field) {
    const form = validForm()
    if (field === 'serviceType') {
      form[field] = []
    } else {
      form[field] = ''
    }
    const errors = validateDealershipForm(form)
    assert.ok(errors[field], field + ' 应为必填项')
  })

  assert.ok(validateDealershipForm(validForm({ code: 'bad code!' })).code)
  assert.ok(validateDealershipForm(validForm({ code: repeat('A', 51) })).code)
  assert.equal(validateDealershipForm(validForm({ code: repeat('A', 50) })).code, undefined)
  assert.ok(validateDealershipForm(validForm({ serviceType: ['X'] })).serviceType)
  assert.ok(validateDealershipForm(validForm({ state: '9' })).state)
  assert.ok(validateDealershipForm(validForm({ storeFormat: 4 })).storeFormat)
  assert.equal(validateDealershipForm(validForm({ storeFormat: '' })).storeFormat, undefined)
  assert.equal(validateDealershipForm(validForm({ sort: '' })).sort, undefined)
  assert.equal(validateDealershipForm(validForm({ sort: null })).sort, undefined)
  assert.ok(validateDealershipForm(validForm({ sort: -1 })).sort)
  assert.ok(validateDealershipForm(validForm({ sort: 1.5 })).sort)
  assert.equal(validateDealershipForm(validForm({ storeFormat: 1, sort: 99 })).sort, undefined)

  assert.ok(validateDealershipForm(validForm({ lon: '120.1' })).lat)
  assert.ok(validateDealershipForm(validForm({ lat: '30.2' })).lon)
  assert.deepEqual(validateDealershipForm(validForm({ lon: '120.1', lat: '30.2' })), {})
  assert.ok(validateDealershipForm(validForm({ lon: '181', lat: '30' })).lon)
  assert.ok(validateDealershipForm(validForm({ lon: '-181', lat: '30' })).lon)
  assert.ok(validateDealershipForm(validForm({ lon: '120', lat: '91' })).lat)
  assert.ok(validateDealershipForm(validForm({ lon: '120', lat: '-91' })).lat)
  assert.ok(validateDealershipForm(validForm({ lon: 'abc', lat: '30' })).lon)
  assert.deepEqual(validateDealershipForm(validForm({ lon: '-180', lat: '-90' })), {})
  assert.deepEqual(validateDealershipForm(validForm({ lon: '180', lat: '90' })), {})

  assert.equal(validateBusinessHours('09:00-18:00'), null)
  assert.equal(validateBusinessHours('09:00-12:00,13:30-18:00'), null)
  assert.equal(validateBusinessHours('22:00-02:00'), null)
  assert.equal(validateBusinessHours(''), null)
  assert.ok(validateBusinessHours('9:00-18:00'))
  assert.ok(validateBusinessHours('09:60-18:00'))
  assert.ok(validateBusinessHours('09:00-24:00'))
  assert.ok(validateBusinessHours('09:00-18:00,'))
  assert.ok(validateBusinessHours('09:00~18:00'))
  assert.ok(validateBusinessHours('09:00'))
  assert.ok(validateDealershipForm(validForm({ businessHours: 'bad' })).businessHours)

  assert.equal(validateDealershipForm(validForm({ zipcode: '200000' })).zipcode, undefined)
  assert.ok(validateDealershipForm(validForm({ zipcode: '20000' })).zipcode)
  assert.ok(validateDealershipForm(validForm({ zipcode: '20000a' })).zipcode)
  assert.equal(validateDealershipForm(validForm({ email: 'a@b.com' })).email, undefined)
  assert.ok(validateDealershipForm(validForm({ email: 'bad-email' })).email)
  assert.equal(validateDealershipForm(validForm({ registeredCapital: '0' })).registeredCapital, undefined)
  assert.equal(validateDealershipForm(validForm({ registeredCapital: '1234567890.12' })).registeredCapital, undefined)
  assert.ok(validateDealershipForm(validForm({ registeredCapital: '-1' })).registeredCapital)
  assert.ok(validateDealershipForm(validForm({ registeredCapital: '1.234' })).registeredCapital)
  assert.ok(validateDealershipForm(validForm({ registeredCapital: '12345678901' })).registeredCapital)
  assert.ok(validateDealershipForm(validForm({ name: repeat('N', 256) })).name)
  assert.ok(validateDealershipForm(validForm({ manager: repeat('M', 256) })).manager)
  assert.ok(validateDealershipForm(validForm({ provinceCode: repeat('1', 21) })).provinceCode)
})

test('导入结果摘要：新契约字段归一化与包装兼容', () => {
  const wrapped = {
    code: 200,
    data: {
      total: 5,
      successCount: 3,
      failedCount: 2,
      errors: [
        { row: 2, code: 'D1', message: '门店代码已存在' },
        { row: null, code: '', message: '' }
      ]
    }
  }
  const summary = summarizeImportResult(wrapped)
  assert.equal(summary.total, 5)
  assert.equal(summary.successCount, 3)
  assert.equal(summary.failedCount, 2)
  assert.equal(summary.success, false)
  assert.equal(summary.errors.length, 2)
  assert.deepEqual(summary.errors[0], { row: 2, code: 'D1', message: '门店代码已存在' })
  assert.deepEqual(summary.errors[1], { row: '-', code: '-', message: '未知错误' })
  assert.match(summary.text, /5/)
  assert.ok(!Object.prototype.hasOwnProperty.call(summary, 'created'))
  assert.ok(!Object.prototype.hasOwnProperty.call(summary, 'updated'))
  assert.ok(!Object.prototype.hasOwnProperty.call(summary, 'skipped'))

  const ok = summarizeImportResult({ total: 2, successCount: 2, failedCount: 0, errors: [] })
  assert.equal(ok.success, true)
  assert.equal(ok.errors.length, 0)

  const empty = summarizeImportResult(undefined)
  assert.equal(empty.total, 0)
  assert.equal(empty.successCount, 0)
  assert.equal(empty.failedCount, 0)
  assert.deepEqual(empty.errors, [])
  assert.equal(summarizeImportResult(null).total, 0)
})

test('时间格式化：空值 --，墙钟保留，带时区按门户时区', () => {
  assert.equal(formatDealershipTime(''), '--')
  assert.equal(formatDealershipTime(null), '--')
  assert.equal(formatDealershipTime(undefined), '--')
  assert.equal(formatDealershipTime('2026-12-29 10:00:00'), '2026-12-29 10:00:00')
  assert.equal(formatDealershipTime('2026-12-29T00:00:00Z'), '2026-12-29 08:00:00')
})

test('页面源码：权限/筛选/列/分页/错误态/导出导入/表单字段/校验/删除文案', () => {
  const page = read('src/views/org/dealership/info/index.vue')

  ;['add', 'edit', 'remove', 'import', 'export'].forEach(function(action) {
    assert.ok(page.includes("v-hasPermi=\"['org:dealership:info:" + action + "']\""), '缺少权限 ' + action)
  })

  ;['code', 'name', 'regionCode', 'areaCode', 'provinceCode', 'cityCode', 'countyCode', 'serviceType', 'state', 'enable'].forEach(function(field) {
    assert.ok(page.includes('queryParams.' + field), '缺少筛选绑定 queryParams.' + field)
  })
  assert.match(page, /v-model="dateRange"/)
  assert.match(page, /loadListColumns\('Dealership', COLUMN_DEFS\)/)
  assert.match(page, /v-if="columns\[4\]\.visible" label="服务类型" width="190"/)
  assert.match(page, /class="service-type-badges"/)
  assert.match(page, /class="service-type-badge"/)
  assert.match(page, /flex-wrap: nowrap/)
  assert.match(page, /white-space: nowrap/)
  assert.match(page, /gap: 4px/)
  assert.match(page, /flex-shrink: 0/)
  assert.ok(!page.includes('style="margin-right: 4px"'), '服务类型徽章不应使用 margin-right 累积间距')
  assert.match(page, /key: 9, label: '创建时间'/)
  ;['门店代码', '门店全称', '门店简称', '门店地址', '服务类型', '经营类型', '营业状态', '启用状态'].forEach(function(label) {
    assert.ok(page.includes("label: '" + label + "'"), 'COLUMN_DEFS 缺少 ' + label)
  })
  assert.match(page, /v-if="columns\[9\]\.visible"/)
  assert.match(page, /fixed="right"/)
  assert.match(page, /<pagination/)
  assert.match(page, /response\.data\.items/)
  assert.match(page, /response\.data\.total/)
  assert.match(page, /this\.dealershipList = \[\]/)
  assert.match(page, /this\.total = 0/)
  assert.match(page, /this\.loading = false/)
  assert.ok(!page.includes('v-html'), '页面不得使用 v-html')

  assert.ok(page.includes("'/edd-org/api/mpt/dealership/v1/export'"))
  assert.ok(page.includes("'/edd-org/api/mpt/dealership/v1/importTemplate'"))
  assert.ok(page.includes('listRegionOptions('))
  assert.ok(!page.includes('edd-org/dealership/export'))
  assert.ok(!page.includes('/iov-es'))
  assert.ok(!page.includes('importUpdateSupport'))
  assert.ok(!page.includes('是否更新已存在门店数据'))
  assert.match(page, /accept="\.xlsx"/)
  assert.match(page, /importDealership\(this\.importFile\)/)
  assert.match(page, /summarizeImportResult/)
  assert.match(page, /importResult\.total/)
  assert.match(page, /importResult\.successCount/)
  assert.match(page, /importResult\.failedCount/)
  assert.match(page, /importResult\.errors/)
  assert.match(page, /importResult\.errors\.length/)

  assert.match(page, /v-model="form\.code"[\s\S]{0,120}:disabled="isEdit"/)
  assert.match(page, /v-model="form\.sort"[^>]*:min="0"/)
  ;[
    'code', 'name', 'shortName', 'engName', 'formerName', 'storeFormat', 'serviceType',
    'businessHours', 'tel', 'serviceTel', 'mobile', 'fax', 'zipcode', 'email',
    'registeredCapital', 'showroomArea', 'groundArea', 'businessScope', 'legalPerson',
    'manager', 'state', 'enable', 'lon', 'lat', 'description', 'address', 'provinceCode',
    'cityCode', 'countyCode', 'orgCode', 'regionCode', 'areaCode'
  ].forEach(function(field) {
    assert.ok(page.includes('v-model="form.' + field + '"'), '表单缺少字段绑定 form.' + field)
  })
  assert.ok(page.includes('validateDealershipForm('))
  assert.ok(page.includes('validateBusinessHours'))
  assert.ok(page.includes('buildDealershipPayload('))
  assert.ok(page.includes('buildDealershipQuery('))
  assert.match(page, /逻辑删除/)
  assert.match(page, /确认删除门店/)
  assert.ok(page.includes('StatusBadge'))
})
