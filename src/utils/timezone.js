/**
 * 门户时区判定、持久化与时区化时间格式化工具（EDD-MPT-DSN-CR-004）
 *
 * 纯函数模块（CommonJS 导出），可被 node --test 直接 require 测试。
 * 判定顺序：账号偏好 -> 本地缓存 -> 浏览器时区 -> 默认 Asia/Shanghai。
 * 绝对时刻（epoch / Date / 带偏移字符串）按所选时区输出；
 * 无偏移展示墙钟字符串按所选时区解析并原样展示（不做二次换算）。
 */

const DEFAULT_TIMEZONE = 'Asia/Shanghai'
const STORAGE_KEY = 'mpt-timezone'

// 常用 IANA 时区精选列表（含 UTC），可后续扩展；不限制浏览器/账号使用其他合法 IANA 时区
const COMMON_TIMEZONES = [
  'UTC',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Singapore',
  'Asia/Bangkok',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Australia/Sydney'
]

const WEEKDAY_EN = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
const WEEKDAY_ZH = ['日', '一', '二', '三', '四', '五', '六']

const formatterCache = {}

function getFormatter(timezone) {
  if (!formatterCache[timezone]) {
    formatterCache[timezone] = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
      hourCycle: 'h23'
    })
  }
  return formatterCache[timezone]
}

/**
 * 是否为合法 IANA 时区标识（拒绝空白、超长、偏移量表达式与未知时区）。
 * @param {*} zone
 * @returns {boolean}
 */
function isValidTimezone(zone) {
  if (typeof zone !== 'string') return false
  if (!zone || zone !== zone.trim() || zone.length > 64) return false
  if (/^[+-]/.test(zone)) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch (e) {
    return false
  }
}

/**
 * 归一化时区标识；非法返回 null。
 * @param {*} raw
 * @returns {string|null}
 */
function normalizeTimezone(raw) {
  if (typeof raw !== 'string') return null
  const zone = raw.trim()
  return isValidTimezone(zone) ? zone : null
}

/**
 * 获取浏览器本地时区；识别不到或非法返回 null。
 * @returns {string|null}
 */
function getBrowserTimezone() {
  try {
    if (typeof Intl === 'undefined' || !Intl.DateTimeFormat) return null
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return normalizeTimezone(zone)
  } catch (e) {
    return null
  }
}

function getCachedTimezone() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return ''
    return window.localStorage.getItem(STORAGE_KEY) || ''
  } catch (e) {
    return ''
  }
}

function setCachedTimezone(timezone) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    const normalized = normalizeTimezone(timezone)
    if (normalized) window.localStorage.setItem(STORAGE_KEY, normalized)
  } catch (e) {
    // ignore storage errors (private mode/quota)
  }
}

/**
 * 按优先级解析时区：账号偏好 > 本地缓存 > 浏览器 > 默认 Asia/Shanghai。
 * @param {{accountTimezone?: string, cachedTimezone?: string, browserTimezone?: string}} input
 * @returns {{timezone: string, source: string}}
 */
function resolveTimezone(input) {
  const data = input || {}
  const account = normalizeTimezone(data.accountTimezone)
  if (account) return { timezone: account, source: 'account' }
  const cached = normalizeTimezone(data.cachedTimezone)
  if (cached) return { timezone: cached, source: 'cache' }
  const browser = normalizeTimezone(data.browserTimezone)
  if (browser) return { timezone: browser, source: 'browser' }
  return { timezone: DEFAULT_TIMEZONE, source: 'default' }
}

// 当前生效时区（前端全局格式化与 X-Timezone 注入共用）
let currentTimezone = DEFAULT_TIMEZONE

function setCurrentTimezone(timezone) {
  currentTimezone = normalizeTimezone(timezone) || DEFAULT_TIMEZONE
  return currentTimezone
}

function getCurrentTimezone() {
  return currentTimezone
}

function resetCurrentTimezone() {
  currentTimezone = DEFAULT_TIMEZONE
}

/**
 * 取某绝对时刻在指定时区的墙钟分量。
 * @param {number} ms epoch 毫秒
 * @param {string} timezone IANA 时区
 * @returns {{y:number,m:number,d:number,h:number,i:number,s:number,a:number}|null}
 */
function getZoneParts(ms, timezone) {
  if (ms === null || ms === undefined || !isFinite(ms)) return null
  const tz = normalizeTimezone(timezone) || DEFAULT_TIMEZONE
  let date
  try {
    const parts = {}
    getFormatter(tz).formatToParts(new Date(ms)).forEach((p) => {
      if (p.type !== 'literal') parts[p.type] = p.value
    })
    let hour = parseInt(parts.hour, 10)
    if (hour === 24) hour = 0
    date = {
      y: parseInt(parts.year, 10),
      m: parseInt(parts.month, 10),
      d: parseInt(parts.day, 10),
      h: hour,
      i: parseInt(parts.minute, 10),
      s: parseInt(parts.second, 10),
      a: WEEKDAY_EN[parts.weekday]
    }
  } catch (e) {
    return null
  }
  return date
}

function padToken(value) {
  return value < 10 ? '0' + value : value
}

/**
 * 按 parseTime 兼容 pattern（{y}{m}{d}{h}{i}{s}{a}）格式化墙钟分量。
 * @param {{y:number,m:number,d:number,h:number,i:number,s:number,a:number}} parts
 * @param {string} [pattern]
 * @returns {string}
 */
function formatWallClock(parts, pattern) {
  const format = pattern || '{y}-{m}-{d} {h}:{i}:{s}'
  if (!parts) return ''
  const formatObj = {
    y: parts.y,
    m: parts.m,
    d: parts.d,
    h: parts.h,
    i: parts.i,
    s: parts.s,
    a: parts.a
  }
  return format.replace(/{(y|m|d|h|i|s|a)+}/g, (result, key) => {
    let value = formatObj[key]
    if (key === 'a') {
      return WEEKDAY_ZH[value]
    }
    if (result.length > 0 && value < 10) {
      value = '0' + value
    }
    return value || 0
  })
}

/**
 * 将绝对时刻（epoch 毫秒）按所选时区格式化。
 * @param {number} ms
 * @param {string} [pattern]
 * @param {string} [timezone]
 * @returns {string|null}
 */
function formatInstant(ms, pattern, timezone) {
  const tz = normalizeTimezone(timezone) || currentTimezone
  const parts = getZoneParts(ms, tz)
  if (!parts) return null
  return formatWallClock(parts, pattern)
}

/**
 * 解析无偏移展示墙钟字符串（按所选时区语义，仅取分量不再换算）。
 * 支持 yyyy-MM-dd[ HH:mm[:ss]][.SSS] 与 yyyy/MM/dd 变体。
 * @param {*} raw
 * @returns {{y:number,m:number,d:number,h:number,i:number,s:number,a:number}|null}
 */
function parseWallClockString(raw) {
  if (typeof raw !== 'string') return null
  const s = raw.trim()
  const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?$/.exec(s)
  if (!m) return null
  const y = parseInt(m[1], 10)
  const month = parseInt(m[2], 10)
  const day = parseInt(m[3], 10)
  const hour = parseInt(m[4] || '0', 10)
  const minute = parseInt(m[5] || '0', 10)
  const second = parseInt(m[6] || '0', 10)
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  if (hour > 23 || minute > 59 || second > 59) return null
  const a = new Date(Date.UTC(y, month - 1, day)).getUTCDay()
  return { y, m: month, d: day, h: hour, i: minute, s: second, a }
}

/**
 * 是否为带时区标记的绝对时刻字符串（Z 或 ±HH:mm / ±HHmm）。
 * @param {*} raw
 * @returns {boolean}
 */
function isZonedTimeString(raw) {
  return typeof raw === 'string' && /(Z|[+-]\d{2}:?\d{2})$/i.test(raw.trim())
}

/**
 * 解析带时区标记的绝对时刻字符串为 epoch 毫秒；非法返回 null。
 * @param {*} raw
 * @returns {number|null}
 */
function parseZonedTimeString(raw) {
  if (!isZonedTimeString(raw)) return null
  const ms = new Date(raw.trim()).getTime()
  return isNaN(ms) ? null : ms
}

/**
 * 取某绝对时刻（缺省当前）在指定时区相对 UTC 的偏移分钟数（东区为正）。
 * @param {string} timezone
 * @param {number|Date} [at]
 * @returns {number}
 */
function getTimezoneOffsetMinutes(timezone, at) {
  const tz = normalizeTimezone(timezone)
  if (!tz) return 0
  let ms
  if (at === undefined || at === null) {
    ms = Date.now()
  } else if (at instanceof Date) {
    ms = at.getTime()
  } else {
    ms = Number(at)
  }
  if (!isFinite(ms)) return 0
  const parts = getZoneParts(ms, tz)
  if (!parts) return 0
  const asUtc = Date.UTC(parts.y, parts.m - 1, parts.d, parts.h, parts.i, parts.s)
  const truncated = Math.floor(ms / 1000) * 1000
  return Math.round((asUtc - truncated) / 60000)
}

/**
 * 格式化时区偏移标签，如 UTC+08:00 / UTC-05:00 / UTC+00:00。
 * @param {string} timezone
 * @param {number|Date} [at]
 * @returns {string}
 */
function formatTimezoneOffset(timezone, at) {
  const offset = getTimezoneOffsetMinutes(timezone, at)
  const sign = offset >= 0 ? '+' : '-'
  const abs = Math.abs(offset)
  const hh = padToken(Math.floor(abs / 60)).toString()
  const mm = padToken(abs % 60).toString()
  return 'UTC' + sign + (hh.length < 2 ? '0' + hh : hh) + ':' + (mm.length < 2 ? '0' + mm : mm)
}

module.exports = {
  DEFAULT_TIMEZONE,
  COMMON_TIMEZONES,
  STORAGE_KEY,
  isValidTimezone,
  normalizeTimezone,
  getBrowserTimezone,
  getCachedTimezone,
  setCachedTimezone,
  resolveTimezone,
  setCurrentTimezone,
  getCurrentTimezone,
  resetCurrentTimezone,
  getZoneParts,
  formatWallClock,
  formatInstant,
  parseWallClockString,
  isZonedTimeString,
  parseZonedTimeString,
  getTimezoneOffsetMinutes,
  formatTimezoneOffset
}
