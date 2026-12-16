const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const zhModule = require('../src/lang/zh.js')
const enModule = require('../src/lang/en.js')
const zh = zhModule.default || zhModule
const en = enModule.default || enModule

function flatten(obj, prefix = '') {
  const out = {}
  Object.keys(obj || {}).forEach((key) => {
    const value = obj[key]
    const flatKey = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(out, flatten(value, flatKey))
    } else {
      out[flatKey] = value
    }
  })
  return out
}

test('中英文语言包 key 完全对齐（无缺失、无多余）', () => {
  const zhKeys = Object.keys(flatten(zh)).sort()
  const enKeys = Object.keys(flatten(en)).sort()
  assert.ok(zhKeys.length > 0)
  const missingInEn = zhKeys.filter((k) => !enKeys.includes(k))
  const missingInZh = enKeys.filter((k) => !zhKeys.includes(k))
  assert.deepEqual(missingInEn, [], 'en.js missing keys: ' + missingInEn.join(','))
  assert.deepEqual(missingInZh, [], 'zh.js missing keys: ' + missingInZh.join(','))
})

test('语言包无空值，且英文包不含中文文案（除语言自名外）', () => {
  const flatZh = flatten(zh)
  const flatEn = flatten(en)
  Object.keys(flatZh).forEach((key) => {
    assert.ok(String(flatZh[key]).trim().length > 0, `empty zh value: ${key}`)
    assert.ok(String(flatEn[key]).trim().length > 0, `empty en value: ${key}`)
  })
  const allowedChinese = new Set(['navbar.zhCN', 'navbar.enUS'])
  Object.keys(flatEn).forEach((key) => {
    if (allowedChinese.has(key)) return
    assert.equal(/[\u4e00-\u9fa5]/.test(String(flatEn[key])), false, `en value contains Chinese: ${key}`)
  })
})

test('axios 请求拦截器统一注入 Accept-Language，业务直连能力遵循统一头', () => {
  const requestSource = fs.readFileSync(path.join(__dirname, '../src/utils/request.js'), 'utf8')
  assert.ok(requestSource.includes("config.headers['Accept-Language'] = currentLang"))
  assert.ok(requestSource.includes("const currentLang = store.getters.lang || 'zh-CN'"))
})

test('导航栏提供语言切换入口并调用 store 语言切换动作', () => {
  const navbar = fs.readFileSync(path.join(__dirname, '../src/layout/components/Navbar.vue'), 'utf8')
  assert.ok(navbar.includes("dispatch('lang/changeLang', lang)"))
  assert.ok(navbar.includes('zh-CN'))
  assert.ok(navbar.includes('en-US'))
  assert.ok(navbar.includes('language-dropdown'))
})

test('账号信息下发语言偏好并在 getInfo 后应用', () => {
  const userStore = fs.readFileSync(path.join(__dirname, '../src/store/modules/user.js'), 'utf8')
  assert.ok(userStore.includes("dispatch('lang/applyAccountLang', user.lang, { root: true })"))
  const api = fs.readFileSync(path.join(__dirname, '../src/api/system/user.js'), 'utf8')
  assert.ok(api.includes("url: '/system/user/profile/lang'"))
})

test('平台页面已接入 i18n（$t 调用）且登录页提供语言切换', () => {
  const login = fs.readFileSync(path.join(__dirname, '../src/views/login.vue'), 'utf8')
  assert.ok(login.includes('$t(\'login.submit\')'))
  assert.ok(login.includes("switchLang('en-US')"))
  const navbar = fs.readFileSync(path.join(__dirname, '../src/layout/components/Navbar.vue'), 'utf8')
  assert.ok(navbar.includes('$t(\'navbar.profile\')'))
  const settings = fs.readFileSync(path.join(__dirname, '../src/layout/components/Settings/index.vue'), 'utf8')
  assert.ok(settings.includes('$t(\'settings.title\')'))
})

test('菜单/字典管理表单承载英文翻译列', () => {
  const menu = fs.readFileSync(path.join(__dirname, '../src/views/system/menu/index.vue'), 'utf8')
  assert.ok(menu.includes('form.menuNameEn'))
  assert.ok(menu.includes("$t(") && menu.includes('form.menuNameEn'))
  const dictData = fs.readFileSync(path.join(__dirname, '../src/views/system/dict/data.vue'), 'utf8')
  assert.ok(dictData.includes('form.dictLabelEn'))
  assert.ok(dictData.includes('form.dictLabelEn'))
})


test('lang store 模块声明 namespaced 并正确清空 dict 缓存（防止 dispatch 静默失效）', () => {
  const langStore = fs.readFileSync(path.join(__dirname, '../src/store/modules/lang.js'), 'utf8')
  assert.ok(langStore.includes('namespaced: true'))
  assert.ok(langStore.includes("commit('dict/CLEAN_DICT', null, { root: true })"))
  assert.equal(langStore.includes("commit('CLEAN_DICT', null, { root: true })"), false)
})


test('vue-i18n 合并 Element UI 语言包（el.pagination 等通用字段可翻译）', () => {
  const index = fs.readFileSync(path.join(__dirname, '../src/lang/index.js'), 'utf8')
  assert.ok(index.includes('elementZhCN'))
  assert.ok(index.includes('elementEnUS'))
  assert.ok(index.includes('Object.assign({}, zh, elementZhCN)'))
  assert.ok(index.includes('Object.assign({}, en, elementEnUS)'))
})
