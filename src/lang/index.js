import Vue from 'vue'
import VueI18n from 'vue-i18n'
import elementLocale from 'element-ui/lib/locale'
import elementZhCN from 'element-ui/lib/locale/lang/zh-CN'
import elementEnUS from 'element-ui/lib/locale/lang/en'
import zh from './zh'
import en from './en'
import { resolveLocale, getCachedLocale, getBrowserLocale, DEFAULT_LOCALE, normalizeLocale } from '@/utils/i18nLocale'

Vue.use(VueI18n)

/**
 * Element UI locale 通过 Vue.observable 保持响应式：
 * 切换语言时改写同一对象的键，依赖 element.t() 的组件自动重渲染（EDD-MPT-DSN-CR-003）。
 */
const reactiveElementLang = Vue.observable({})

function applyElementLocale(locale) {
  const source = locale === 'en-US' ? elementEnUS.el : elementZhCN.el
  Object.keys(reactiveElementLang).forEach((key) => {
    Vue.delete(reactiveElementLang, key)
  })
  Object.keys(source).forEach((key) => {
    Vue.set(reactiveElementLang, key, source[key])
  })
}

applyElementLocale(DEFAULT_LOCALE)
elementLocale.use(reactiveElementLang)

// Element UI 组件内置文案（el.pagination.* 等）需合并进 vue-i18n 语言包：
// Vue.use(Element, { i18n }) 会把 Element 文案统一委托给 vue-i18n 解析
const zhMessages = Object.assign({}, zh, elementZhCN)
const enMessages = Object.assign({}, en, elementEnUS)

export const i18n = new VueI18n({
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  silentTranslationWarn: true,
  messages: {
    'zh-CN': zhMessages,
    'en-US': enMessages
  }
})

/**
 * 应用界面语言（vue-i18n + Element UI locale + html lang）。
 * @param {string} lang zh-CN / en-US
 * @returns {string} 实际生效语言
 */
export function applyI18nLocale(lang) {
  const locale = normalizeLocale(lang) || DEFAULT_LOCALE
  i18n.locale = locale
  applyElementLocale(locale)
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('lang', locale)
  }
  return locale
}

/**
 * 应用启动时的初始语言：缓存 > 浏览器 > 默认（此时尚无账号偏好）。
 */
export function initI18nLocale() {
  const { locale } = resolveLocale({
    cachedLang: getCachedLocale(),
    browserLang: getBrowserLocale()
  })
  return applyI18nLocale(locale)
}

export default i18n
