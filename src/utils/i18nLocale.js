/**
 * 门户多语言语言判定与持久化工具（EDD-MPT-DSN-CR-003）
 *
 * 纯函数模块，可被 node --test 直接 require 测试。
 * 判定顺序：账号偏好 -> 本地缓存 -> 浏览器语言 -> 默认 zh-CN。
 */

const DEFAULT_LOCALE = 'zh-CN'
const SUPPORTED_LOCALES = ['zh-CN', 'en-US']
const STORAGE_KEY = 'mpt-locale'

/**
 * 归一化任意语言标签到支持的语言；不支持返回 null。
 * @param {string} raw
 * @returns {string|null}
 */
function normalizeLocale(raw) {
  if (!raw || typeof raw !== 'string') return null
  const tag = raw.trim().replace(/_/g, '-').toLowerCase()
  if (!tag) return null
  if (tag === 'zh' || tag.startsWith('zh-')) return 'zh-CN'
  if (tag === 'en' || tag.startsWith('en-')) return 'en-US'
  return null
}

/**
 * 取浏览器首选支持语言（Accept-Language/navigator.languages 数组），不支持返回 null。
 * @param {string[]|string} candidates
 * @returns {string|null}
 */
function pickBrowserLocale(candidates) {
  let list = []
  if (Array.isArray(candidates)) {
    list = candidates
  } else if (typeof candidates === 'string') {
    list = candidates.split(',')
      .map((part) => {
        const [tag, ...params] = part.trim().split(';')
        let q = 1
        for (const p of params) {
          const m = /^\s*q=([0-9.]+)\s*$/.exec(p)
          if (m) q = Number(m[1])
        }
        return { tag, q: Number.isNaN(q) ? 0 : q }
      })
      .filter((item) => item.q > 0)
      .sort((a, b) => b.q - a.q)
      .map((item) => item.tag)
  }
  for (const item of list) {
    const normalized = normalizeLocale(item)
    if (normalized) return normalized
  }
  return null
}

/**
 * 按优先级解析初始语言：账号偏好 > 本地缓存 > 浏览器 > 默认 zh-CN。
 * @param {{accountLang?: string, cachedLang?: string, browserLang?: string[]|string}} input
 * @returns {{locale: string, source: string}}
 */
function resolveLocale(input) {
  const data = input || {}
  const account = normalizeLocale(data.accountLang)
  if (account) return { locale: account, source: 'account' }
  const cached = normalizeLocale(data.cachedLang)
  if (cached) return { locale: cached, source: 'cache' }
  const browser = pickBrowserLocale(data.browserLang)
  if (browser) return { locale: browser, source: 'browser' }
  return { locale: DEFAULT_LOCALE, source: 'default' }
}

function getCachedLocale() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return ''
    return window.localStorage.getItem(STORAGE_KEY) || ''
  } catch (e) {
    return ''
  }
}

function setCachedLocale(locale) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    const normalized = normalizeLocale(locale)
    if (normalized) window.localStorage.setItem(STORAGE_KEY, normalized)
  } catch (e) {
    // ignore storage errors (private mode/quota)
  }
}

function getBrowserLocale() {
  if (typeof navigator === 'undefined') return ''
  if (navigator.languages && navigator.languages.length) return navigator.languages
  return navigator.language ? [navigator.language] : []
}

function isSupportedLocale(locale) {
  return SUPPORTED_LOCALES.indexOf(locale) !== -1
}

module.exports = {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  STORAGE_KEY,
  normalizeLocale,
  pickBrowserLocale,
  resolveLocale,
  getCachedLocale,
  setCachedLocale,
  getBrowserLocale,
  isSupportedLocale
}
