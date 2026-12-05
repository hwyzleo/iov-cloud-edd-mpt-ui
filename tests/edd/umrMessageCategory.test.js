/**
 * 消息分类管理表单工具单元测试（EDD-UMR-DSN-CR-004）。
 * 执行：npm run test:unit
 */
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  CATEGORY_CODE_PATTERN,
  buildCategoryPayload,
  buildCategoryQuery,
  emptyCategoryForm,
  toCategoryForm,
  validateCategoryForm
} = require('../../src/utils/edd/umr/messageCategory.js')

test('分类代码规则：字母开头，仅字母/数字/下划线，最长 32', () => {
  assert.equal(CATEGORY_CODE_PATTERN.test('VEHICLE'), true)
  assert.equal(CATEGORY_CODE_PATTERN.test('SYS_001'), true)
  assert.equal(CATEGORY_CODE_PATTERN.test('1VEHICLE'), false)
  assert.equal(CATEGORY_CODE_PATTERN.test('VEH-ICLE'), false)
  assert.equal(CATEGORY_CODE_PATTERN.test('V'.repeat(33)), false)
})

test('分页参数：默认仅查询有效分类，空白条件不传', () => {
  const query = buildCategoryQuery({ code: '  ', name: '', rowValid: 0 })
  assert.deepEqual(query, { pageNum: 1, pageSize: 10, rowValid: 0 })
  const withCode = buildCategoryQuery({ pageNum: 2, pageSize: 20, code: ' VEHICLE ' })
  assert.equal(withCode.code, 'VEHICLE')
  assert.equal(withCode.pageNum, 2)
  assert.equal(withCode.pageSize, 20)
  assert.equal(withCode.rowValid, 1)
})

test('表单校验：代码/名称/排序/备注与编辑态乐观锁', () => {
  const form = emptyCategoryForm()
  form.code = 'VEHICLE'
  form.name = '车辆通知'
  assert.equal(validateCategoryForm(form, false), '')

  assert.equal(validateCategoryForm({ ...form, code: '' }, false), '分类代码不能为空')
  assert.equal(validateCategoryForm({ ...form, code: '1BAD' }, false), '分类代码仅允许字母开头的字母/数字/下划线，长度不超过 32')
  assert.equal(validateCategoryForm({ ...form, name: '  ' }, false), '分类名称不能为空')
  assert.equal(validateCategoryForm({ ...form, name: 'N'.repeat(65) }, false), '分类名称长度不能超过 64')
  assert.equal(validateCategoryForm({ ...form, sort: 1.5 }, false), '排序必须为整数')
  assert.equal(validateCategoryForm({ ...form, description: 'D'.repeat(256) }, false), '备注长度不能超过 255')
  assert.equal(validateCategoryForm({ ...form, id: 1 }, true), '修改分类必须携带 id 与 rowVersion')
  assert.equal(validateCategoryForm({ ...form, id: 1, rowVersion: 1 }, true), '')
})

test('载荷：新增不带乐观锁，修改携带 id/rowVersion，sort 字符串转数字', () => {
  const createPayload = buildCategoryPayload({
    code: ' SYSTEM ',
    name: ' 系统通知 ',
    sort: '20',
    description: '  '
  })
  assert.deepEqual(createPayload, { code: 'SYSTEM', name: '系统通知', sort: 20, description: undefined })
  assert.equal(Object.prototype.hasOwnProperty.call(createPayload, 'id'), false)

  const updatePayload = buildCategoryPayload({
    id: 9,
    rowVersion: 3,
    code: 'SYSTEM',
    name: '系统通知',
    sort: 0
  })
  assert.equal(updatePayload.id, 9)
  assert.equal(updatePayload.rowVersion, 3)
})

test('编辑回填保留代码、名称、排序与备注', () => {
  assert.deepEqual(toCategoryForm({ id: 1, rowVersion: 2, code: 'A', name: 'B', sort: 5, description: 'C' }), {
    id: 1,
    rowVersion: 2,
    code: 'A',
    name: 'B',
    sort: 5,
    description: 'C'
  })
  assert.equal(toCategoryForm(null).sort, 0)
})
