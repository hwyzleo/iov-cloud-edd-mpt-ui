const test = require('node:test')
const assert = require('node:assert/strict')

const {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  normalizeLocale,
  pickBrowserLocale,
  resolveLocale,
  isSupportedLocale
} = require('../src/utils/i18nLocale')

test('语言包按 locale 组织：首期支持 zh-CN / en-US', () => {
  assert.equal(DEFAULT_LOCALE, 'zh-CN')
  assert.deepEqual(SUPPORTED_LOCALES, ['zh-CN', 'en-US'])
  assert.equal(isSupportedLocale('zh-CN'), true)
  assert.equal(isSupportedLocale('en-US'), true)
  assert.equal(isSupportedLocale('fr-FR'), false)
})

test('语言标签归一：zh/en 变体映射到支持语言，其余返回 null', () => {
  assert.equal(normalizeLocale('zh'), 'zh-CN')
  assert.equal(normalizeLocale('zh-TW'), 'zh-CN')
  assert.equal(normalizeLocale('zh_CN'), 'zh-CN')
  assert.equal(normalizeLocale('en'), 'en-US')
  assert.equal(normalizeLocale('en_GB'), 'en-US')
  assert.equal(normalizeLocale('fr-FR'), null)
  assert.equal(normalizeLocale(''), null)
  assert.equal(normalizeLocale(null), null)
})

test('浏览器语言按 q 权重取首个支持语言，不支持返回 null', () => {
  assert.equal(pickBrowserLocale(['fr-FR', 'en-US', 'zh-CN']), 'en-US')
  assert.equal(pickBrowserLocale('fr-FR,fr;q=0.9,en;q=0.8,zh-CN;q=0.7'), 'en-US')
  assert.equal(pickBrowserLocale('en-US;q=0.5,zh-CN;q=0.9'), 'zh-CN')
  assert.equal(pickBrowserLocale('de-DE,fr;q=0.8'), null)
  assert.equal(pickBrowserLocale([]), null)
})

test('判定优先级：账号偏好 > 本地缓存 > 浏览器 > 默认 zh-CN', () => {
  assert.deepEqual(resolveLocale({
    accountLang: 'en-US',
    cachedLang: 'zh-CN',
    browserLang: ['zh-CN']
  }), { locale: 'en-US', source: 'account' })

  assert.deepEqual(resolveLocale({
    accountLang: '',
    cachedLang: 'en-US',
    browserLang: ['zh-CN']
  }), { locale: 'en-US', source: 'cache' })

  assert.deepEqual(resolveLocale({
    cachedLang: null,
    browserLang: ['en-GB', 'zh-CN']
  }), { locale: 'en-US', source: 'browser' })

  assert.deepEqual(resolveLocale({
    cachedLang: '',
    browserLang: ['fr-FR']
  }), { locale: 'zh-CN', source: 'default' })

  assert.deepEqual(resolveLocale({}), { locale: 'zh-CN', source: 'default' })
})

test('账号偏好非法值忽略并继续按缓存/浏览器判定', () => {
  assert.deepEqual(resolveLocale({
    accountLang: 'fr-FR',
    cachedLang: 'en-US',
    browserLang: ['zh-CN']
  }), { locale: 'en-US', source: 'cache' })
})
