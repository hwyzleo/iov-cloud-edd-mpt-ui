const test = require('node:test')
const assert = require('node:assert/strict')

const {
  defaultTemplateForm,
  parseMsgConfig,
  extraValueToText,
  normalizeExtraValue,
  buildMsgConfig,
  validateExtras,
  validateTemplateForm,
  buildTemplatePayload,
  MAX_EXTRAS_KEYS
} = require('../../../src/utils/edd/umr/msgConfig')

test('默认表单：类型固定 MP，通知/消息默认关闭', () => {
  const form = defaultTemplateForm()
  assert.equal(form.type, 'MP')
  assert.equal(form.isNotification, false)
  assert.equal(form.isMessage, false)
  assert.deepEqual(form.extras, [])
  assert.equal(form.id, undefined)
  assert.equal(form.rowVersion, undefined)
})

test('parseMsgConfig：兼容对象与 JSON 字符串，非法输入返回空配置', () => {
  const fromObject = parseMsgConfig({
    isNotification: true,
    isMessage: false,
    extras: { operationId: 'OP-1', retry: 3, silent: true, cleared: null }
  })
  assert.equal(fromObject.isNotification, true)
  assert.equal(fromObject.isMessage, false)
  assert.deepEqual(fromObject.extras, [
    { key: 'operationId', value: 'OP-1' },
    { key: 'retry', value: '3' },
    { key: 'silent', value: 'true' },
    { key: 'cleared', value: 'null' }
  ])

  const fromText = parseMsgConfig('{"isNotification":false,"isMessage":true,"extras":{"state":"SUCCEEDED"}}')
  assert.equal(fromText.isMessage, true)
  assert.deepEqual(fromText.extras, [{ key: 'state', value: 'SUCCEEDED' }])

  assert.deepEqual(parseMsgConfig(''), { isNotification: false, isMessage: false, extras: [] })
  assert.deepEqual(parseMsgConfig('{oops'), { isNotification: false, isMessage: false, extras: [] })
  assert.deepEqual(parseMsgConfig(null), { isNotification: false, isMessage: false, extras: [] })
})

test('extraValueToText / normalizeExtraValue：标量往返不丢类型', () => {
  assert.equal(extraValueToText(true), 'true')
  assert.equal(extraValueToText(false), 'false')
  assert.equal(extraValueToText(null), 'null')
  assert.equal(extraValueToText(12), '12')

  assert.equal(normalizeExtraValue('true'), true)
  assert.equal(normalizeExtraValue('false'), false)
  assert.equal(normalizeExtraValue('null'), null)
  assert.equal(normalizeExtraValue('12'), 12)
  assert.equal(normalizeExtraValue('-1.5'), -1.5)
  assert.equal(normalizeExtraValue(' SUCCEEDED '), 'SUCCEEDED')
})

test('buildMsgConfig：忽略空白键名，保留标量类型，无 extras 时省略', () => {
  const config = JSON.parse(buildMsgConfig({
    isNotification: true,
    isMessage: true,
    extras: [
      { key: ' operationId ', value: ' OP-1 ' },
      { key: 'count', value: '3' },
      { key: 'enabled', value: 'false' },
      { key: '', value: 'ignored' },
      { key: '   ', value: '' }
    ]
  }))
  assert.deepEqual(config, {
    isNotification: true,
    isMessage: true,
    extras: { operationId: 'OP-1', count: 3, enabled: false }
  })

  const withoutExtras = JSON.parse(buildMsgConfig({ isNotification: true, isMessage: false, extras: [] }))
  assert.deepEqual(withoutExtras, { isNotification: true, isMessage: false })
})

test('validateExtras：键名格式、重复键、缺少键名与数量上限', () => {
  assert.deepEqual(validateExtras([{ key: 'operationId', value: 'OP-1' }]), [])

  const invalidKey = validateExtras([{ key: '1bad', value: 'x' }])
  assert.equal(invalidKey.length, 1)
  assert.match(invalidKey[0], /键名非法/)

  const duplicate = validateExtras([
    { key: 'same', value: 'a' },
    { key: 'same', value: 'b' }
  ])
  assert.equal(duplicate.length, 1)
  assert.match(duplicate[0], /键名重复/)

  const missingKey = validateExtras([{ key: '  ', value: 'value' }])
  assert.equal(missingKey.length, 1)
  assert.match(missingKey[0], /缺少键名/)

  const rows = []
  for (let i = 0; i <= MAX_EXTRAS_KEYS; i += 1) {
    rows.push({ key: 'key' + i, value: i })
  }
  const tooMany = validateExtras(rows)
  assert.equal(tooMany.length, 1)
  assert.match(tooMany[0], /不能超过/)
})

test('validateTemplateForm：基础字段与开关必填规则', () => {
  const base = {
    name: '远程操作成功通知',
    code: 'REMOTE_OPERATION_SUCCEEDED',
    type: 'MP',
    msgTitle: '远程操作成功',
    msgContent: '您的车辆远程操作已成功',
    description: '',
    isNotification: true,
    isMessage: false,
    extras: []
  }
  assert.deepEqual(validateTemplateForm(base), [])

  assert.match(validateTemplateForm({ ...base, name: ' ' })[0], /模板名称不能为空/)
  assert.match(validateTemplateForm({ ...base, code: '' })[0], /模板代码不能为空/)
  assert.match(validateTemplateForm({ ...base, type: 'SMS' })[0], /仅接受 MP/)

  const neither = validateTemplateForm({ ...base, isNotification: false, isMessage: false })
  assert.match(neither[0], /至少开启一个/)

  const notificationWithoutTitle = validateTemplateForm({
    ...base,
    msgTitle: '',
    isNotification: true,
    isMessage: false
  })
  assert.match(notificationWithoutTitle[0], /开启通知时消息标题必填/)

  const messageWithoutContent = validateTemplateForm({
    ...base,
    msgContent: '',
    isNotification: false,
    isMessage: true
  })
  assert.match(messageWithoutContent[0], /开启消息时消息标题、消息内容必填/)

  const invalidExtras = validateTemplateForm({
    ...base,
    extras: [{ key: 'bad key', value: 'x' }]
  })
  assert.match(invalidExtras[0], /键名非法/)
})

test('buildTemplatePayload：新增不带 id，编辑携带 id/rowVersion', () => {
  const form = {
    ...defaultTemplateForm(),
    name: ' 模板A ',
    code: ' TPL_A ',
    msgTitle: ' 标题 ',
    msgContent: ' 内容 ',
    description: ' 备注 ',
    isNotification: true,
    extras: [{ key: 'operationId', value: 'OP-1' }]
  }

  const created = buildTemplatePayload(form)
  assert.equal(created.name, '模板A')
  assert.equal(created.code, 'TPL_A')
  assert.equal(created.type, 'MP')
  assert.equal(created.msgTitle, '标题')
  assert.equal(created.msgContent, '内容')
  assert.equal(created.description, '备注')
  assert.deepEqual(created.msgConfig, {
    isNotification: true,
    isMessage: false,
    extras: { operationId: 'OP-1' }
  })
  assert.equal(Object.prototype.hasOwnProperty.call(created, 'id'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(created, 'rowVersion'), false)

  const updated = buildTemplatePayload({ ...form, id: 9, rowVersion: 3 })
  assert.equal(updated.id, 9)
  assert.equal(updated.rowVersion, 3)
})
