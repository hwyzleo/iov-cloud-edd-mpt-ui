const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  FEEDBACK_TYPES,
  FEEDBACK_STATUSES,
  FEEDBACK_SOURCES,
  FEEDBACK_OPERATION_ACTIONS,
  FEEDBACK_TYPE_LABELS,
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_STATUS_TAGS,
  CONFLICT_MESSAGE,
  COMPLETE_RESULT_HINT,
  IMAGE_URL_EXPIRE_NOTE,
  NO_IMAGE_NOTE,
  feedbackTypeLabel,
  feedbackTypeTag,
  feedbackStatusLabel,
  feedbackStatusTag,
  feedbackSourceLabel,
  feedbackOperationActionLabel,
  buildFeedbackQuery,
  validateOrganizeForm,
  buildOrganizePayload,
  buildStartPayload,
  validateCompleteResult,
  buildCompletePayload,
  canStart,
  canComplete,
  canOrganize,
  isConflictError,
  formatFeedbackTime,
  displayText,
  displayContact,
  displayCategory,
  displayInternalRemark,
  displayHandleResult,
  displayRelation,
  displayImageNote,
  codePointLength
} = require('../../src/utils/crm/feedback')

const ROOT = path.resolve(__dirname, '../..')
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8')
const repeat = (char, count) => new Array(count + 1).join(char)

test('API 模块：网关前缀与 5 个端点路径严格按契约拼接', () => {
  const api = read('src/api/crm/feedback.js')
  assert.match(api, /const BASE = '\/mkt-crm\/api\/mpt\/crm\/v1\/feedback'/)
  assert.match(api, /export function listFeedback\(params\)/)
  assert.match(api, /url: BASE,\s*method: 'get',\s*params: params/)
  assert.doesNotMatch(api, /\/feedback\/feedback/)
  assert.match(api, /export function getFeedbackDetail\(feedbackNo\)/)
  assert.match(api, /url: BASE \+ '\/' \+ encodeURIComponent\(feedbackNo\),\s*method: 'get'/)
  assert.match(api, /export function organizeFeedback\(feedbackNo, data\)/)
  assert.match(api, /url: BASE \+ '\/' \+ encodeURIComponent\(feedbackNo\) \+ '\/organize',\s*method: 'put',\s*data: data/)
  assert.match(api, /export function startFeedback\(feedbackNo, data\)/)
  assert.match(api, /url: BASE \+ '\/' \+ encodeURIComponent\(feedbackNo\) \+ '\/action\/start',\s*method: 'post',\s*data: data/)
  assert.match(api, /export function completeFeedback\(feedbackNo, data\)/)
  assert.match(api, /url: BASE \+ '\/' \+ encodeURIComponent\(feedbackNo\) \+ '\/action\/complete',\s*method: 'post',\s*data: data/)
  // 无导出/新增/删除/重开端点（export function 为模块导出语法，检查端点/函数名）
  assert.doesNotMatch(api, /deleteFeedback|createFeedback|exportFeedback|reopenFeedback/i)
  assert.doesNotMatch(api, /\/delete|\/export|\/create|\/reopen/i)
})

test('枚举常量与标签映射：覆盖设计枚举，未知值安全回退', () => {
  assert.deepEqual(FEEDBACK_TYPE_LABELS, {
    FUNCTION_ISSUE: '功能问题',
    USAGE_SUGGESTION: '使用建议',
    SERVICE_ISSUE: '服务问题',
    OTHER: '其他'
  })
  assert.deepEqual(FEEDBACK_STATUS_LABELS, {
    SUBMITTED: '已提交',
    PROCESSING: '处理中',
    COMPLETED: '已完成'
  })
  assert.deepEqual(FEEDBACK_STATUS_TAGS, {
    SUBMITTED: 'info',
    PROCESSING: 'warning',
    COMPLETED: 'success'
  })
  assert.deepEqual(FEEDBACK_TYPES.map(item => item.value), ['FUNCTION_ISSUE', 'USAGE_SUGGESTION', 'SERVICE_ISSUE', 'OTHER'])
  assert.deepEqual(FEEDBACK_TYPES.map(item => item.label), ['功能问题', '使用建议', '服务问题', '其他'])
  assert.deepEqual(FEEDBACK_STATUSES.map(item => item.value), ['SUBMITTED', 'PROCESSING', 'COMPLETED'])
  assert.equal(FEEDBACK_STATUSES[1].tagType, 'warning')
  assert.deepEqual(FEEDBACK_SOURCES, [{ value: 'APP', label: 'APP' }])
  assert.deepEqual(FEEDBACK_OPERATION_ACTIONS, [
    { value: 'ORGANIZE', label: '整理' },
    { value: 'START', label: '开始处理' },
    { value: 'COMPLETE', label: '完成处理' }
  ])

  assert.equal(feedbackTypeLabel('FUNCTION_ISSUE'), '功能问题')
  assert.equal(feedbackTypeLabel('USAGE_SUGGESTION'), '使用建议')
  assert.equal(feedbackTypeLabel('SERVICE_ISSUE'), '服务问题')
  assert.equal(feedbackTypeLabel('OTHER'), '其他')
  assert.equal(feedbackTypeLabel('UNKNOWN_TYPE'), 'UNKNOWN_TYPE')
  assert.equal(feedbackTypeLabel(null), '-')
  assert.equal(feedbackTypeTag('FUNCTION_ISSUE'), 'warning')
  assert.equal(feedbackTypeTag('OTHER'), 'info')
  assert.equal(feedbackTypeTag('UNKNOWN_TYPE'), 'info')
  assert.equal(feedbackTypeTag(undefined), 'info')

  assert.equal(feedbackStatusLabel('SUBMITTED'), '已提交')
  assert.equal(feedbackStatusLabel('PROCESSING'), '处理中')
  assert.equal(feedbackStatusLabel('COMPLETED'), '已完成')
  assert.equal(feedbackStatusLabel('UNKNOWN_STATUS'), 'UNKNOWN_STATUS')
  assert.equal(feedbackStatusLabel(''), '-')
  assert.equal(feedbackStatusTag('SUBMITTED'), 'info')
  assert.equal(feedbackStatusTag('PROCESSING'), 'warning')
  assert.equal(feedbackStatusTag('COMPLETED'), 'success')
  assert.equal(feedbackStatusTag('UNKNOWN_STATUS'), 'info')
  assert.equal(feedbackStatusTag(null), 'info')

  assert.equal(feedbackSourceLabel('APP'), 'APP')
  assert.equal(feedbackSourceLabel('OTHER_SOURCE'), 'OTHER_SOURCE')
  assert.equal(feedbackSourceLabel(null), '-')
  assert.equal(feedbackOperationActionLabel('ORGANIZE'), '整理')
  assert.equal(feedbackOperationActionLabel('START'), '开始处理')
  assert.equal(feedbackOperationActionLabel('COMPLETE'), '完成处理')
  assert.equal(feedbackOperationActionLabel('UNKNOWN_ACTION'), 'UNKNOWN_ACTION')
  assert.equal(feedbackOperationActionLabel(undefined), '-')
})

test('列表查询参数：pageNum 转 0 基、size 1..50、空筛选省略、enum 原样', () => {
  assert.deepEqual(buildFeedbackQuery({
    pageNum: 1,
    pageSize: 20,
    feedbackNo: '  cfb_abc  ',
    type: 'FUNCTION_ISSUE',
    status: '',
    source: 'APP'
  }), {
    feedbackNo: 'cfb_abc',
    type: 'FUNCTION_ISSUE',
    source: 'APP',
    page: 0,
    size: 20
  })
  assert.deepEqual(buildFeedbackQuery({ pageNum: 3, pageSize: 10 }), { page: 2, size: 10 })
  assert.deepEqual(buildFeedbackQuery({ pageNum: 0, pageSize: 0 }), { page: 0, size: 1 })
  assert.deepEqual(buildFeedbackQuery({ pageNum: 2, pageSize: 100 }), { page: 1, size: 50 })
  assert.deepEqual(buildFeedbackQuery({ pageNum: -3, pageSize: -5 }), { page: 0, size: 1 })
  assert.deepEqual(buildFeedbackQuery({ pageNum: 'bad', pageSize: 'bad' }), { page: 0, size: 10 })
  assert.deepEqual(buildFeedbackQuery({ pageNum: 2, pageSize: '' }), { page: 1, size: 10 })
  assert.deepEqual(buildFeedbackQuery(null), { page: 0, size: 10 })
  assert.deepEqual(buildFeedbackQuery({
    pageNum: 1,
    pageSize: 10,
    feedbackNo: '   ',
    type: ' ',
    status: null,
    source: undefined
  }), { page: 0, size: 10 })
})

test('列表查询时间范围：本地墙钟转 UTC ISO、闭区间字段、空省略与非法返回 null', () => {
  const localFrom = new Date(2026, 11, 28, 10, 0, 0, 0).toISOString()
  const localTo = new Date(2026, 11, 28, 11, 30, 0, 0).toISOString()
  const rangeQuery = buildFeedbackQuery({ pageNum: 1, pageSize: 10 }, ['2026-12-28 10:00:00', '2026-12-28 11:30:00'])
  assert.equal(rangeQuery.createdFrom, localFrom)
  assert.equal(rangeQuery.createdTo, localTo)
  assert.equal(rangeQuery.page, 0)
  assert.equal(rangeQuery.size, 10)

  const zonedQuery = buildFeedbackQuery({}, ['2026-12-28T00:00:00Z', '2026-12-28T09:00:00+08:00'])
  assert.equal(zonedQuery.createdFrom, '2026-12-28T00:00:00.000Z')
  assert.equal(zonedQuery.createdTo, '2026-12-28T01:00:00.000Z')
  // 开始晚于结束按非法处理
  assert.equal(buildFeedbackQuery({}, ['2026-12-28T08:00:00Z', '2026-12-28T09:00:00+08:00']), null)
  assert.equal(buildFeedbackQuery({}, ['2026-12-28 10:00:00', '2026-12-28 09:00:00']), null)

  const emptyRange = buildFeedbackQuery({}, [])
  assert.equal(Object.prototype.hasOwnProperty.call(emptyRange, 'createdFrom'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(emptyRange, 'createdTo'), false)
  assert.equal(Object.keys(buildFeedbackQuery({}, null)).includes('createdFrom'), false)

  const startOnly = buildFeedbackQuery({}, ['2026-12-28 10:00:00', ''])
  assert.equal(startOnly.createdFrom, localFrom)
  assert.equal(Object.prototype.hasOwnProperty.call(startOnly, 'createdTo'), false)
  const endOnly = buildFeedbackQuery({}, ['', '2026-12-28 11:30:00'])
  assert.equal(endOnly.createdTo, localTo)
  assert.equal(Object.prototype.hasOwnProperty.call(endOnly, 'createdFrom'), false)

  assert.equal(buildFeedbackQuery({}, ['not-a-time', '']), null)
  assert.equal(buildFeedbackQuery({}, ['2026-12-28 10:00:00', 'not-a-time']), null)
  assert.equal(buildFeedbackQuery({}, ['2026-02-30 10:00:00', '']), null)
  assert.equal(buildFeedbackQuery({}, ['2026-12-28 10:00:00']), null)
  assert.equal(buildFeedbackQuery({}, '2026-12-28 10:00:00'), null)
})

test('整理载荷与校验：trim、空值清空为 null、64/1000 码点长度限制', () => {
  assert.equal(validateOrganizeForm({ category: ' 配置问题 ', internalRemark: ' 备注 ' }), '')
  assert.deepEqual(buildOrganizePayload({
    category: '  分类A  ',
    internalRemark: '  内部备注  ',
    version: 3
  }), {
    category: '分类A',
    internalRemark: '内部备注',
    version: 3
  })
  assert.deepEqual(buildOrganizePayload({
    category: '   ',
    internalRemark: '',
    version: '5'
  }), {
    category: null,
    internalRemark: null,
    version: 5
  })
  assert.deepEqual(buildOrganizePayload({}), {
    category: null,
    internalRemark: null,
    version: null
  })
  const maxCategory = repeat('类', 64)
  const maxRemark = repeat('备', 1000)
  assert.equal(validateOrganizeForm({ category: maxCategory, internalRemark: maxRemark }), '')
  assert.equal(buildOrganizePayload({ category: maxCategory, internalRemark: maxRemark, version: 1 }).error, undefined)
  // Unicode 码点计数（emoji 为单码点）
  assert.equal(codePointLength('😀'), 1)
  assert.equal(validateOrganizeForm({ category: repeat('😀', 64) }), '')
  assert.equal(validateOrganizeForm({ category: repeat('😀', 65) }), '分类不能超过 64 个字符')
  assert.equal(validateOrganizeForm({ internalRemark: repeat('😀', 1001) }), '内部备注不能超过 1000 个字符')
  const overCategory = buildOrganizePayload({ category: repeat('A', 65), version: 1 })
  assert.deepEqual(overCategory, { error: '分类不能超过 64 个字符' })
  const overRemark = buildOrganizePayload({ internalRemark: repeat('B', 1001), version: 1 })
  assert.deepEqual(overRemark, { error: '内部备注不能超过 1000 个字符' })
})

test('开始处理载荷：version 归一为数字', () => {
  assert.deepEqual(buildStartPayload(2), { version: 2 })
  assert.deepEqual(buildStartPayload('7'), { version: 7 })
  assert.deepEqual(buildStartPayload(null), { version: null })
})

test('完成处理结果校验与载荷：空/纯空白拒绝、1–1000 码点、trim 保留内部换行', () => {
  assert.equal(validateCompleteResult(''), '请填写对外处理结果')
  assert.equal(validateCompleteResult('   '), '请填写对外处理结果')
  assert.equal(validateCompleteResult(null), '请填写对外处理结果')
  assert.equal(validateCompleteResult(undefined), '请填写对外处理结果')
  assert.equal(validateCompleteResult('已记录'), '')
  assert.equal(validateCompleteResult(repeat('A', 1000)), '')
  assert.equal(validateCompleteResult(repeat('A', 1001)), '对外处理结果不能超过 1000 个字符')
  assert.equal(validateCompleteResult(repeat('😀', 1000)), '')
  assert.equal(validateCompleteResult(repeat('😀', 1001)), '对外处理结果不能超过 1000 个字符')
  assert.equal(validateCompleteResult(' 第一行\n第二行 '), '')

  assert.deepEqual(buildCompletePayload({
    handleResult: '  建议已记录\n暂未纳入开发计划  ',
    version: 4
  }), {
    handleResult: '建议已记录\n暂未纳入开发计划',
    version: 4
  })
  assert.deepEqual(buildCompletePayload({ handleResult: ' ok ', version: '9' }), {
    handleResult: 'ok',
    version: 9
  })
  assert.deepEqual(buildCompletePayload({ handleResult: '  ', version: 1 }), { error: '请填写对外处理结果' })
  assert.deepEqual(buildCompletePayload({ handleResult: repeat('B', 1001), version: 1 }), {
    error: '对外处理结果不能超过 1000 个字符'
  })
})

test('状态机动作条件：整理任意状态，开始仅 SUBMITTED，完成仅 PROCESSING', () => {
  assert.equal(canStart('SUBMITTED'), true)
  assert.equal(canStart('PROCESSING'), false)
  assert.equal(canStart('COMPLETED'), false)
  assert.equal(canStart(null), false)
  assert.equal(canComplete('PROCESSING'), true)
  assert.equal(canComplete('SUBMITTED'), false)
  assert.equal(canComplete('COMPLETED'), false)
  assert.equal(canComplete(undefined), false)
  assert.equal(canOrganize('SUBMITTED'), true)
  assert.equal(canOrganize('PROCESSING'), true)
  assert.equal(canOrganize('COMPLETED'), true)
  assert.equal(canOrganize(''), false)
  assert.equal(canOrganize(null), false)
})

test('冲突识别：HTTP 409 与业务码 103009/103029（数字或字符串）', () => {
  assert.equal(isConflictError(null), false)
  assert.equal(isConflictError(undefined), false)
  assert.equal(isConflictError('error'), false)
  assert.equal(isConflictError({ response: { status: 409 }}), true)
  assert.equal(isConflictError({ response: { status: 409, data: { code: '103009' }}}), true)
  assert.equal(isConflictError({ response: { status: 400, data: { code: '103029' }}}), true)
  assert.equal(isConflictError({ response: { status: 400, data: { code: 103009 }}}), true)
  assert.equal(isConflictError({ status: 409 }), true)
  assert.equal(isConflictError({ code: 103009 }), true)
  assert.equal(isConflictError({ code: '103029' }), true)
  assert.equal(isConflictError({ data: { code: 103009 }}), true)
  assert.equal(isConflictError({ response: { status: 404, data: { code: '103023' }}}), false)
  assert.equal(isConflictError({ code: 103023 }), false)
  assert.equal(CONFLICT_MESSAGE, '数据已被他人更新，请刷新后重试')
})

test('时间与空值展示辅助：按门户时区格式化、空值占位与提示文案', () => {
  assert.equal(formatFeedbackTime('2026-12-29T03:00:00Z'), '2026-12-29 11:00:00')
  assert.equal(formatFeedbackTime('2026-12-29T03:00:00Z', '{y}-{m}-{d} {h}:{i}'), '2026-12-29 11:00')
  assert.equal(formatFeedbackTime('2026-12-29 10:00:00'), '2026-12-29 10:00:00')
  assert.equal(formatFeedbackTime(null), '--')
  assert.equal(formatFeedbackTime(''), '--')
  assert.equal(formatFeedbackTime('not-a-time'), '--')

  assert.equal(displayText('abc'), 'abc')
  assert.equal(displayText(0), '0')
  assert.equal(displayText(''), '--')
  assert.equal(displayText('   '), '--')
  assert.equal(displayText(null), '--')
  assert.equal(displayText(undefined), '--')

  assert.equal(displayContact('13800000000'), '13800000000')
  assert.equal(displayContact(''), '未填写')
  assert.equal(displayContact(null), '未填写')
  assert.equal(displayCategory(''), '未填写')
  assert.equal(displayCategory(' 配置 '), '配置')
  assert.equal(displayInternalRemark(''), '未填写')
  assert.equal(displayInternalRemark(' 内部 '), '内部')
  assert.equal(displayHandleResult(''), '暂无处理结果')
  assert.equal(displayHandleResult('已记录'), '已记录')
  assert.equal(displayRelation(null), '未填写')
  assert.equal(displayRelation('V1'), 'V1')

  assert.equal(displayImageNote([]), NO_IMAGE_NOTE)
  assert.equal(displayImageNote(0), NO_IMAGE_NOTE)
  assert.equal(displayImageNote([{ url: 'https://example.com/1' }]), IMAGE_URL_EXPIRE_NOTE)
  assert.equal(IMAGE_URL_EXPIRE_NOTE, '截图地址 5 分钟内有效，过期请刷新详情')
  assert.match(COMPLETE_RESULT_HINT, /该内容将展示给用户/)
  assert.match(COMPLETE_RESULT_HINT, /不代表问题已解决或建议已采纳/)
})

test('页面源码契约：列表页列显隐/分页/权限/筛选/纯文本详情/截图刷新', () => {
  const index = read('src/views/crm/feedback/index.vue')
  assert.match(index, /listFeedback/)
  assert.match(index, /getFeedbackDetail/)
  assert.match(index, /startFeedback/)
  assert.match(index, /buildFeedbackQuery\(this\.query, this\.dateRange\)/)
  assert.match(index, /loadListColumns\('CrmFeedback', COLUMN_DEFS\)/)
  assert.match(index, /<right-toolbar :columns="columns" @queryTable="getList" \/>/)
  assert.match(index, /class="pager"/)
  assert.match(index, /:page-sizes="\[10, 20, 30, 50\]"/)
  assert.match(index, /layout="total, sizes, prev, pager, next, jumper"/)
  assert.match(index, /fixed="right"/)
  assert.match(index, /empty-text="暂无意见反馈"/)
  assert.match(index, /type="datetimerange"/)
  assert.match(index, /value-format="yyyy-MM-dd HH:mm:ss"/)
  assert.match(index, /placeholder="请输入反馈编号"/)
  assert.match(index, /clearable/)
  assert.match(index, /@keyup\.enter\.native="handleSearch"/)
  assert.match(index, /v-hasPermi="\['mkt:crm:feedback:handle'\]"/)
  assert.match(index, /v-if="canOrganize\(scope\.row\.status\)"/)
  assert.match(index, /v-if="canStart\(scope\.row\.status\)"/)
  assert.match(index, /v-if="canComplete\(scope\.row\.status\)"/)
  assert.match(index, /feedbackTypeLabel/)
  assert.match(index, /feedbackStatusLabel/)
  assert.match(index, /feedbackSourceLabel/)
  assert.match(index, /formatFeedbackTime/)
  assert.match(index, /isConflictError/)
  assert.match(index, /CONFLICT_MESSAGE/)
  assert.match(index, /\$modal\.msgWarning\(CONFLICT_MESSAGE\)/)
  assert.match(index, /buildStartPayload/)
  assert.match(index, /确认开始处理该反馈？/)
  // 列表页无新增/删除/导出按钮
  assert.doesNotMatch(index, />\s*新增\s*</)
  assert.doesNotMatch(index, />\s*删除\s*</)
  assert.doesNotMatch(index, />\s*导出\s*</)
  assert.doesNotMatch(index, /v-html/)
  assert.doesNotMatch(index, /localStorage/)
  assert.doesNotMatch(index, /console\./)

  const detailPath = 'src/views/crm/feedback/components/FeedbackDetailDrawer.vue'
  const detail = read(detailPath)
  assert.match(detail, /size="760px"/)
  assert.match(detail, /title="意见反馈详情"/)
  assert.match(detail, /v-loading="loading"/)
  assert.match(detail, /v-if="error"/)
  assert.match(detail, /@click="reload"/)
  assert.match(detail, /刷新详情/)
  assert.match(detail, /{{ detail\.content }}/)
  assert.match(detail, /white-space: pre-wrap/)
  assert.match(detail, /<el-image/)
  assert.match(detail, /:preview-src-list="previewUrls"/)
  assert.match(detail, /slot="error"/)
  assert.match(detail, /displayImageNote/)
  assert.match(detail, /<el-timeline/)
  assert.match(detail, /feedbackOperationActionLabel/)
  assert.match(detail, /v-hasPermi="\['mkt:crm:feedback:handle'\]"/)
  assert.match(detail, /canOrganize\(detail\.status\)/)
  assert.match(detail, /canStart\(detail\.status\)/)
  assert.match(detail, /canComplete\(detail\.status\)/)
  assert.doesNotMatch(detail, /v-html/)
  assert.doesNotMatch(detail, /localStorage/)
  assert.doesNotMatch(detail, /console\./)
})

test('弹窗与组件源码契约：整理/完成弹窗校验、版本号传参与冲突刷新', () => {
  const organizePath = 'src/views/crm/feedback/components/FeedbackOrganizeDialog.vue'
  const organize = read(organizePath)
  assert.match(organize, /organizeFeedback/)
  assert.match(organize, /buildOrganizePayload/)
  assert.match(organize, /currentVersion = source\.version/)
  assert.match(organize, /version: this\.currentVersion/)
  assert.match(organize, /maxlength="64"/)
  assert.match(organize, /maxlength="1000"/)
  assert.match(organize, /show-word-limit/)
  assert.match(organize, /仅内部可见，不会展示给用户/)
  assert.match(organize, /isConflictError/)
  assert.match(organize, /\$emit\('conflict'/)
  assert.match(organize, /\$emit\('saved'/)
  assert.doesNotMatch(organize, /v-html/)
  assert.doesNotMatch(organize, /console\./)

  const completePath = 'src/views/crm/feedback/components/FeedbackCompleteDialog.vue'
  const complete = read(completePath)
  assert.match(complete, /completeFeedback/)
  assert.match(complete, /validateCompleteResult/)
  assert.match(complete, /buildCompletePayload/)
  assert.match(complete, /version: this\.version/)
  assert.match(complete, /placeholder="建议已记录，暂未纳入开发计划"/)
  assert.match(complete, /COMPLETE_RESULT_HINT/)
  assert.match(complete, /maxlength="1000"/)
  assert.match(complete, /show-word-limit/)
  assert.match(complete, /isConflictError/)
  assert.match(complete, /\$emit\('conflict'/)
  assert.match(complete, /\$emit\('saved'/)
  assert.doesNotMatch(complete, /v-html/)
  assert.doesNotMatch(complete, /console\./)

  for (const page of [
    'src/views/crm/feedback/index.vue',
    'src/views/crm/feedback/components/FeedbackDetailDrawer.vue',
    'src/views/crm/feedback/components/FeedbackOrganizeDialog.vue',
    'src/views/crm/feedback/components/FeedbackCompleteDialog.vue'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, page)), true)
  }
  const index = read('src/views/crm/feedback/index.vue')
  assert.match(index, /FeedbackDetailDrawer/)
  assert.match(index, /FeedbackOrganizeDialog/)
  assert.match(index, /FeedbackCompleteDialog/)
  assert.match(index, /:version="completeTarget\.version"/)
  assert.match(index, /@conflict="handleConflict"/)
  assert.match(index, /@saved="handleActionSaved"/)
  assert.match(index, /handleConflict\(\)[\s\S]*\$modal\.msgWarning\(CONFLICT_MESSAGE\)/)
  assert.match(index, /handleConflict\(\)[\s\S]*this\.getList\(\)/)
  assert.match(index, /handleConflict\(\)[\s\S]*this\.reloadDetail\(\)/)
})

test('安全与错误码：不缓存签名 URL / 不输出正文日志，错误码补齐纯中文文案', () => {
  const files = [
    'src/views/crm/feedback/index.vue',
    'src/views/crm/feedback/components/FeedbackDetailDrawer.vue',
    'src/views/crm/feedback/components/FeedbackOrganizeDialog.vue',
    'src/views/crm/feedback/components/FeedbackCompleteDialog.vue'
  ]
  for (const file of files) {
    const content = read(file)
    assert.doesNotMatch(content, /v-html/)
    assert.doesNotMatch(content, /localStorage|sessionStorage/)
    assert.doesNotMatch(content, /console\.(log|info|warn|error)/)
  }
  const errorCode = read('src/utils/errorCode.js')
  for (const code of ['103023', '103024', '103025', '103026', '103027', '103028', '103029', '103030']) {
    assert.match(errorCode, new RegExp("'" + code + "':"))
  }
  // 既有试驾 API 不受影响
  const legacyApi = read('src/api/crm/index.js')
  assert.match(legacyApi, /const BASE = '\/mkt-crm\/api\/mpt\/crm\/v1\/test-drive'/)
})
