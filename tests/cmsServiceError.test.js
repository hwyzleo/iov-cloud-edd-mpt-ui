const test = require('node:test')
const assert = require('node:assert/strict')

const {
  SERVICE_ERROR_CODES,
  extractServiceErrorCode,
  extractErrorDetails,
  resolveServiceError,
  resolveServiceErrorPlan,
  isDraftLockConflict,
  sanitizeErrorText
} = require('../src/utils/cms/serviceError')

function axiosError(status, data) {
  const error = new Error('Request failed with status code ' + status)
  error.response = { status: status, data: data }
  return error
}

test('服务域错误码 105024~105030 映射齐全', () => {
  assert.deepEqual(Object.keys(SERVICE_ERROR_CODES).map(Number).sort((a, b) => a - b),
    [105024, 105025, 105026, 105027, 105028, 105029, 105030])
  assert.equal(SERVICE_ERROR_CODES[105024].name, 'SERVICE_INVALID_ARGUMENT')
  assert.equal(SERVICE_ERROR_CODES[105024].httpStatus, 400)
  assert.equal(SERVICE_ERROR_CODES[105025].name, 'SERVICE_PAGE_NOT_FOUND')
  assert.equal(SERVICE_ERROR_CODES[105026].name, 'SERVICE_VERSION_CONFLICT')
  assert.equal(SERVICE_ERROR_CODES[105027].name, 'SERVICE_PUBLISH_CONFLICT')
  assert.equal(SERVICE_ERROR_CODES[105028].name, 'SERVICE_IDEMPOTENCY_CONFLICT')
  assert.equal(SERVICE_ERROR_CODES[105029].name, 'SERVICE_SCHEDULE_CONFLICT')
  assert.equal(SERVICE_ERROR_CODES[105030].name, 'SERVICE_TEMPORARILY_UNAVAILABLE')
})

test('105024 展示具体 message 与 data 明细，不展示原始堆栈', () => {
  const error = axiosError(400, {
    code: 105024,
    message: '服务页配置校验失败',
    data: {
      errors: [
        { entryKey: 'roadside_assistance', field: 'conditions', message: '强兜底入口不能配置条件' },
        { path: 'components[0].columns', field: 'columns', reason: '宫格列数仅支持 2/3/4' }
      ]
    },
    traceId: 'trace-1'
  })
  const resolved = resolveServiceError(error)
  assert.equal(resolved.code, 105024)
  assert.equal(resolved.name, 'SERVICE_INVALID_ARGUMENT')
  assert.equal(resolved.message, '服务页配置校验失败')
  assert.equal(resolved.details.length, 2)
  assert.match(resolved.details[0], /条目 roadside_assistance/)
  assert.match(resolved.details[1], /components\[0\]\.columns/)
  assert.match(resolved.displayText, /105024/)
  assert.match(resolved.displayText, /服务页配置校验失败/)
  assert.match(resolved.displayText, /处理建议/)
  assert.equal(resolved.displayText.includes('at com.'), false)
})

test('错误明细清理堆栈与敏感字段', () => {
  assert.equal(sanitizeErrorText('第一行\n    at Foo.bar(Foo.java:10)'), '第一行')
  const details = extractErrorDetails({
    detail: '条目缺失',
    errors: [{ msg: 'bad', stack: 'java.lang.RuntimeException\n at x.y(Z.java:1)' }],
    traceId: 'secret'
  })
  assert.deepEqual(details, ['条目缺失', 'bad'])
  const resolved = resolveServiceError(axiosError(400, {
    code: 105024,
    message: '参数错误',
    data: { detail: '缺少字段', stack: 'java.lang.IllegalStateException\n at Foo.bar(Foo.java:12)' }
  }))
  assert.equal(resolved.displayText.includes('IllegalStateException'), false)
  assert.equal(resolved.displayText.includes('at Foo.bar'), false)
})

test('105025~105030 错误提示与可操作建议', () => {
  const cases = [
    [105025, 404, /尚无当前发布版本/, /发布/],
    [105026, 409, /草稿版本冲突/, /重新加载/],
    [105027, 409, /发布前提冲突/, /重新发布/],
    [105028, 409, /幂等命令冲突/, /requestId/],
    [105029, 409, /调度冲突/, /取消定时/],
    [105030, 503, /服务暂不可用/, /回退默认版本/]
  ]
  cases.forEach(([code, status, titlePattern, hintPattern]) => {
    const resolved = resolveServiceError(axiosError(status, {
      code: String(code),
      message: '后端消息 ' + code
    }))
    assert.equal(resolved.code, code)
    assert.match(resolved.title, titlePattern)
    assert.match(resolved.message, new RegExp(String(code)))
    assert.match(resolved.hint, hintPattern)
    assert.match(resolved.displayText, new RegExp(String(code)))
  })
})

test('错误码提取兼容字符串/数字/未知错误与兜底文案', () => {
  assert.equal(extractServiceErrorCode(axiosError(409, { code: '105026' })), 105026)
  assert.equal(extractServiceErrorCode(axiosError(400, { code: 105001 })), null)
  assert.equal(extractServiceErrorCode('error'), null)
  const fallback = resolveServiceError(new Error('unknown failure'), '操作失败，请稍后重试')
  assert.equal(fallback.code, null)
  assert.equal(fallback.message, '操作失败，请稍后重试')
  assert.equal(fallback.displayText.includes('处理建议'), false)
})

test('105026 锁冲突计划：提示并重新加载最新草稿', () => {
  const error = axiosError(409, { code: 105026, message: '草稿版本已变化' })
  assert.equal(isDraftLockConflict(error), true)
  const plan = resolveServiceErrorPlan(error)
  assert.equal(plan.shouldReloadDraft, true)
  assert.equal(plan.shouldReloadPage, true)
  assert.equal(plan.shouldRegenerateRequestId, false)
  assert.equal(plan.action, 'reloadDraft')
  assert.equal(isDraftLockConflict(axiosError(409, { code: 105027 })), false)
})

test('其他错误处理计划：刷新版本/重生成 requestId/取消定时/稍后重试', () => {
  const plan027 = resolveServiceErrorPlan(axiosError(409, { code: 105027 }))
  assert.equal(plan027.shouldRefreshBeforePublish, true)
  assert.equal(plan027.shouldReloadDraft, false)
  const plan028 = resolveServiceErrorPlan(axiosError(409, { code: 105028 }))
  assert.equal(plan028.shouldRegenerateRequestId, true)
  const plan029 = resolveServiceErrorPlan(axiosError(409, { code: 105029 }))
  assert.equal(plan029.shouldCancelSchedule, true)
  assert.equal(plan029.shouldKeepPublishDialog, true)
  const plan030 = resolveServiceErrorPlan(axiosError(503, { code: 105030 }))
  assert.equal(plan030.shouldRetryLater, true)
  assert.equal(plan030.shouldReloadDraft, false)
  const plan025 = resolveServiceErrorPlan(axiosError(404, { code: 105025 }))
  assert.equal(plan025.shouldReloadPage, true)
})
