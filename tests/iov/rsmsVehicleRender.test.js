const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const babel = require('@babel/core')
const compiler = require('vue-template-compiler')

const ROOT = path.resolve(__dirname, '../..')
const read = (...segments) => fs.readFileSync(path.resolve(ROOT, ...segments), 'utf8')

const RSMS_HELPER_SOURCES = ['@/utils/iov/rsms', '@/utils/iov/rsmsSimulator']

// Vue 模板编译/运行时内置调用及 JS 全局函数，不属于页面实例方法
const TEMPLATE_CALL_WHITELIST = new Set([
  'with', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case',
  'catch', 'try', 'typeof', 'new', 'delete', 'void', 'in', 'of', 'instanceof',
  'Boolean', 'Number', 'String', 'Array', 'Object', 'Date', 'Math', 'JSON', 'RegExp',
  'parseInt', 'parseFloat', 'isNaN', 'isFinite',
  'encodeURI', 'encodeURIComponent', 'decodeURI', 'decodeURIComponent'
])

const PROPERTY_NAMES = node => {
  if (!node.key) return []
  if (node.key.type === 'Identifier') return [node.key.name]
  if (node.key.type === 'StringLiteral') return [node.key.value]
  if (node.key.type === 'NumericLiteral') return [String(node.key.value)]
  return []
}

function collectObjectKeys(node) {
  const keys = new Set()
  if (!node || node.type !== 'ObjectExpression') return keys
  node.properties.forEach(prop => {
    PROPERTY_NAMES(prop).forEach(name => keys.add(name))
  })
  return keys
}

function collectDataKeys(node) {
  const keys = new Set()
  const value = node && node.type === 'ObjectMethod' ? node : node && node.value
  if (!value) return keys
  if (value.type !== 'ObjectMethod' && value.type !== 'FunctionExpression' && value.type !== 'ArrowFunctionExpression') {
    if (value.type === 'ObjectExpression') {
      value.properties.forEach(prop => PROPERTY_NAMES(prop).forEach(name => keys.add(name)))
    }
    return keys
  }
  const body = value.body
  const statements = body && body.type === 'BlockStatement' ? body.body : []
  for (const statement of statements) {
    if (statement.type === 'ReturnStatement' && statement.argument) {
      if (statement.argument.type === 'ObjectExpression') {
        statement.argument.properties.forEach(prop => PROPERTY_NAMES(prop).forEach(name => keys.add(name)))
      }
    }
  }
  return keys
}

function parsePage(file) {
  const source = read(file)
  const sfc = compiler.parseComponent(source)
  assert.ok(sfc.template && sfc.script, file + ' 必须包含 template 与 script')

  const ast = babel.parseSync(sfc.script.content, {
    babelrc: false,
    configFile: false,
    sourceType: 'module'
  })

  const importedHelpers = new Set()
  ast.program.body.forEach(node => {
    if (node.type !== 'ImportDeclaration') return
    if (!RSMS_HELPER_SOURCES.includes(node.source.value)) return
    node.specifiers.forEach(spec => importedHelpers.add(spec.local.name))
  })

  let componentObject = null
  ast.program.body.forEach(node => {
    if (node.type === 'ExportDefaultDeclaration' && node.declaration.type === 'ObjectExpression') {
      componentObject = node.declaration
    }
  })
  assert.ok(componentObject, file + ' 必须导出组件对象')

  const methods = new Set()
  const computed = new Set()
  const data = new Set()
  const props = new Set()

  componentObject.properties.forEach(prop => {
    const names = PROPERTY_NAMES(prop)
    const name = names[0]
    if (!name) return
    if (name === 'methods' || name === 'computed') {
      const value = prop.type === 'ObjectMethod' ? prop : prop.value
      const target = name === 'methods' ? methods : computed
      collectObjectKeys(value).forEach(key => target.add(key))
    } else if (name === 'data') {
      collectDataKeys(prop).forEach(key => data.add(key))
    } else if (name === 'props') {
      const value = prop.type === 'ObjectMethod' ? prop : prop.value
      if (value && value.type === 'ArrayExpression') {
        value.elements.forEach(element => {
          if (element && element.type === 'StringLiteral') props.add(element.value)
        })
      } else {
        collectObjectKeys(value).forEach(key => props.add(key))
      }
    }
  })

  const compiled = compiler.compile(sfc.template.content, { whitespace: 'condense' })
  assert.deepEqual(compiled.errors || [], [], file + ' 模板应可正常编译')

  const calls = new Set()
  const callPattern = /(^|[^\w$.])([A-Za-z_$][\w$]*)\s*\(/g
  let match
  while ((match = callPattern.exec(compiled.render))) {
    const name = match[2]
    if (name.startsWith('_')) continue
    if (name.startsWith('$')) continue
    if (TEMPLATE_CALL_WHITELIST.has(name)) continue
    calls.add(name)
  }

  return { file, source, importedHelpers, methods, computed, data, props, calls }
}

function rsmsPageFiles() {
  const base = path.resolve(ROOT, 'src/views/iov/rsms')
  return fs.readdirSync(base)
    .map(name => 'src/views/iov/rsms/' + name + '/index.vue')
    .filter(file => fs.existsSync(path.resolve(ROOT, file)))
    .sort()
}

test('上报车辆页面：模板 prettyJson 调用已在 methods 中暴露', () => {
  const page = parsePage('src/views/iov/rsms/vehicle/index.vue')
  assert.ok(page.importedHelpers.has('prettyJson'), '上报车辆页面应导入 prettyJson helper')
  assert.ok(page.methods.has('prettyJson'), '上报车辆页面 methods 必须暴露 prettyJson，避免渲染白屏')
  assert.ok(page.calls.has('prettyJson'), '上报车辆页面模板应使用 prettyJson 渲染详情数据')
  assert.ok(page.calls.has('safeText'), '上报车辆页面模板应使用 safeText')
  assert.ok(page.source.includes('prettyJson(latestState)'), '详情最新状态应使用 prettyJson 渲染')
  assert.ok(page.source.includes('prettyJson(trajectoryData)'), '详情轨迹应使用 prettyJson 渲染')
  assert.ok(page.source.includes('prettyJson(energyData)'), '详情能耗应使用 prettyJson 渲染')
})

test('RSMS 页面模板函数调用：不得遗漏 methods/computed 暴露（防止再次白屏）', () => {
  const pages = rsmsPageFiles()
  assert.ok(pages.length >= 7, '应覆盖全部 rsms 页面')
  pages.forEach(file => {
    const page = parsePage(file)
    const exposed = new Set([...page.methods, ...page.computed, ...page.data, ...page.props])

    Array.from(page.calls).forEach(name => {
      assert.ok(exposed.has(name), file + ' 模板调用了未在 methods/computed 暴露的 ' + name)
    })

    Array.from(page.importedHelpers).forEach(name => {
      if (!page.calls.has(name)) return
      assert.ok(
        page.methods.has(name) || page.computed.has(name),
        file + ' 模板调用的 RSMS helper ' + name + ' 必须暴露在 methods 或 computed'
      )
    })
  })
})
