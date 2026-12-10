const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

/**
 * 探索页跳转目标编辑器（ExploreTargetEditor）事件回传回归。
 * <p>
 * 组件内部 target 是私有 data，父级只有收到 input 事件才会更新表单；
 * 任何「只改 v-model、不触发 emit」的控件都会导致保存时字段为空
 * （典型现场：NATIVE 选了 routeCode，PUT 请求体里 routeCode 却是 ""）。
 */
const SFC = path.join(__dirname, '../src/views/cms/explore/components/TargetEditor.vue')
const source = fs.readFileSync(SFC, 'utf8')

function bindingLine(model) {
  const line = source.split('\n').find(item => item.includes('v-model="' + model + '"'))
  assert.ok(line, '找不到 v-model="' + model + '" 的控件')
  return line
}

test('H5 地址：输入即回传父级', () => {
  assert.match(bindingLine('target.url'), /@input="emit"/)
})

test('原生路由：选择 routeCode 即回传父级', () => {
  assert.match(bindingLine('target.routeCode'), /@change="emit"/)
})

test('受控参数：参数键与参数值变更即回传父级', () => {
  assert.match(bindingLine('row.key'), /@change="emit"/)
  assert.match(bindingLine('row.value'), /@input="emit"/)
})

test('删除参数行：删除后回传父级', () => {
  assert.match(source, /removeParam\(index\) \{\s*this\.paramRows\.splice\(index, 1\)\s*this\.emit\(\)/)
})

test('emit 组装 NATIVE 目标时携带 routeCode 与 params', () => {
  assert.match(source, /payload\.routeCode = this\.target\.routeCode/)
  assert.match(source, /payload\.params = this\.target\.params/)
})
