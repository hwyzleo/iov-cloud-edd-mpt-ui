/**
 * EDD-UMR 消息分类管理表单工具（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 与 EDD-UMR MessageCategoryAppService 校验同构，但浏览器校验不替代后端最终校验。
 */

export const CATEGORY_CODE_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,31}$/
export const CATEGORY_MAX_NAME_LENGTH = 64
export const CATEGORY_MAX_DESCRIPTION_LENGTH = 255
export const CATEGORY_MAX_SORT = 9999

export function emptyCategoryForm() {
  return {
    id: undefined,
    rowVersion: undefined,
    code: '',
    name: '',
    sort: 0,
    description: ''
  }
}

function trimToUndefined(value) {
  if (value === undefined || value === null) {
    return undefined
  }
  const text = String(value).trim()
  return text === '' ? undefined : text
}

/**
 * 分类分页参数：默认仅查询有效分类（与后端 effectiveRowValid 一致）。
 */
export function buildCategoryQuery(params) {
  const source = params || {}
  const query = {
    pageNum: source.pageNum || 1,
    pageSize: source.pageSize || 10,
    rowValid: source.rowValid === undefined || source.rowValid === null || source.rowValid === ''
      ? 1
      : source.rowValid
  }
  const code = trimToUndefined(source.code)
  if (code !== undefined) {
    query.code = code
  }
  const name = trimToUndefined(source.name)
  if (name !== undefined) {
    query.name = name
  }
  return query
}

/**
 * 表单校验：返回错误文案，空串表示通过。
 */
export function validateCategoryForm(form, isEdit) {
  const source = form || {}
  if (!trimToUndefined(source.code)) {
    return '分类代码不能为空'
  }
  if (!CATEGORY_CODE_PATTERN.test(String(source.code).trim())) {
    return '分类代码仅允许字母开头的字母/数字/下划线，长度不超过 32'
  }
  if (!trimToUndefined(source.name)) {
    return '分类名称不能为空'
  }
  if (String(source.name).trim().length > CATEGORY_MAX_NAME_LENGTH) {
    return '分类名称长度不能超过 ' + CATEGORY_MAX_NAME_LENGTH
  }
  if (source.sort !== undefined && source.sort !== null && source.sort !== '') {
    const sort = Number(source.sort)
    if (!Number.isInteger(sort)) {
      return '排序必须为整数'
    }
    if (Math.abs(sort) > CATEGORY_MAX_SORT) {
      return '排序绝对值不能超过 ' + CATEGORY_MAX_SORT
    }
  }
  if (source.description && String(source.description).length > CATEGORY_MAX_DESCRIPTION_LENGTH) {
    return '备注长度不能超过 ' + CATEGORY_MAX_DESCRIPTION_LENGTH
  }
  if (isEdit && (source.id === undefined || source.id === null || source.rowVersion === undefined)) {
    return '修改分类必须携带 id 与 rowVersion'
  }
  return ''
}

/**
 * 新增/修改载荷：新增不带 id/rowVersion；修改携带乐观锁字段。
 */
export function buildCategoryPayload(form) {
  const source = form || {}
  const payload = {
    code: String(source.code || '').trim(),
    name: String(source.name || '').trim(),
    sort: source.sort === undefined || source.sort === null || source.sort === ''
      ? 0
      : Number(source.sort),
    description: trimToUndefined(source.description)
  }
  if (source.id !== undefined && source.id !== null) {
    payload.id = source.id
    payload.rowVersion = source.rowVersion
  }
  return payload
}

/**
 * 回填编辑表单（code 由后端保证不可改，前端置为只读）。
 */
export function toCategoryForm(detail) {
  const source = detail || {}
  return {
    id: source.id,
    rowVersion: source.rowVersion,
    code: source.code || '',
    name: source.name || '',
    sort: source.sort === undefined || source.sort === null ? 0 : source.sort,
    description: source.description || ''
  }
}
