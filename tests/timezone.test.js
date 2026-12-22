const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  DEFAULT_TIMEZONE,
  COMMON_TIMEZONES,
  STORAGE_KEY,
  isValidTimezone,
  normalizeTimezone,
  resolveTimezone,
  setCurrentTimezone,
  getCurrentTimezone,
  resetCurrentTimezone,
  formatInstant,
  formatWallClock,
  parseWallClockString,
  isZonedTimeString,
  parseZonedTimeString,
  getTimezoneOffsetMinutes,
  formatTimezoneOffset
} = require('../src/utils/timezone')

const zhModule = require('../src/lang/zh.js')
const enModule = require('../src/lang/en.js')
const zh = zhModule.default || zhModule
const en = enModule.default || enModule

test('默认时区 Asia/Shanghai，常用列表包含设计列出的 IANA 时区与 UTC', () => {
  assert.equal(DEFAULT_TIMEZONE, 'Asia/Shanghai')
  assert.equal(STORAGE_KEY, 'mpt-timezone')
  const expected = [
    'UTC', 'Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Tokyo', 'Asia/Seoul',
    'Asia/Singapore', 'Asia/Bangkok', 'Asia/Dubai', 'Europe/London',
    'Europe/Paris', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles',
    'America/Sao_Paulo', 'Australia/Sydney'
  ]
  expected.forEach((zone) => {
    assert.ok(COMMON_TIMEZONES.includes(zone), 'missing timezone: ' + zone)
  })
})

test('IANA 时区校验与归一：合法时区通过，空白/偏移量/未知时区拒绝', () => {
  assert.equal(isValidTimezone('Asia/Shanghai'), true)
  assert.equal(isValidTimezone('UTC'), true)
  assert.equal(isValidTimezone('America/New_York'), true)
  assert.equal(isValidTimezone(''), false)
  assert.equal(isValidTimezone(null), false)
  assert.equal(isValidTimezone('Mars/Phobos'), false)
  assert.equal(isValidTimezone('+08:00'), false)
  assert.equal(isValidTimezone(' Asia/Shanghai '), false)
  assert.equal(isValidTimezone('A'.repeat(65)), false)
  assert.equal(normalizeTimezone('  Asia/Tokyo  '), 'Asia/Tokyo')
  assert.equal(normalizeTimezone('Not/AZone'), null)
})

test('时区判定优先级：账号偏好 > 本地缓存 > 浏览器时区 > 默认 Asia/Shanghai', () => {
  assert.deepEqual(resolveTimezone({
    accountTimezone: 'America/New_York',
    cachedTimezone: 'Asia/Tokyo',
    browserTimezone: 'Europe/London'
  }), { timezone: 'America/New_York', source: 'account' })

  assert.deepEqual(resolveTimezone({
    accountTimezone: null,
    cachedTimezone: 'Asia/Tokyo',
    browserTimezone: 'Europe/London'
  }), { timezone: 'Asia/Tokyo', source: 'cache' })

  assert.deepEqual(resolveTimezone({
    accountTimezone: '',
    cachedTimezone: null,
    browserTimezone: 'Europe/London'
  }), { timezone: 'Europe/London', source: 'browser' })

  assert.deepEqual(resolveTimezone({
    cachedTimezone: '',
    browserTimezone: null
  }), { timezone: 'Asia/Shanghai', source: 'default' })

  // 非法账号偏好忽略，继续按缓存/浏览器判定
  assert.deepEqual(resolveTimezone({
    accountTimezone: 'Not/AZone',
    cachedTimezone: 'UTC',
    browserTimezone: 'Europe/London'
  }), { timezone: 'UTC', source: 'cache' })
})

test('绝对时刻按所选时区输出（epoch / 带偏移字符串）', () => {
  const ms = Date.UTC(2026, 0, 15, 0, 0, 0) // 2026-01-15 00:00:00 UTC
  assert.equal(formatInstant(ms, '{y}-{m}-{d} {h}:{i}:{s}', 'Asia/Shanghai'), '2026-01-15 08:00:00')
  assert.equal(formatInstant(ms, '{y}-{m}-{d} {h}:{i}:{s}', 'UTC'), '2026-01-15 00:00:00')
  assert.equal(formatInstant(ms, '{y}-{m}-{d} {h}:{i}:{s}', 'America/New_York'), '2026-01-14 19:00:00')

  // 带偏移字符串为绝对时刻
  const zonedMs = parseZonedTimeString('2026-01-15T08:00:00+08:00')
  assert.equal(zonedMs, ms)
  assert.equal(formatInstant(zonedMs, '{y}-{m}-{d} {h}:{i}:{s}', 'Europe/London'), '2026-01-15 00:00:00')
})

test('DST 换算正确：纽约冬令时 UTC-5、夏令时 UTC-4', () => {
  const winter = Date.UTC(2026, 0, 15, 12, 0, 0)
  const summer = Date.UTC(2026, 6, 1, 12, 0, 0)
  assert.equal(formatInstant(winter, '{h}:{i}', 'America/New_York'), '07:00')
  assert.equal(formatInstant(summer, '{h}:{i}', 'America/New_York'), '08:00')
  assert.equal(getTimezoneOffsetMinutes('America/New_York', winter), -300)
  assert.equal(getTimezoneOffsetMinutes('America/New_York', summer), -240)
})

test('无偏移展示墙钟按所选时区解析并原样展示，不做二次换算', () => {
  const wall = parseWallClockString('2026-10-31 16:00:00')
  assert.ok(wall)
  assert.equal(wall.y, 2026)
  assert.equal(wall.m, 10)
  assert.equal(wall.d, 31)
  assert.equal(wall.h, 16)
  // 不因所选时区改变而加减小时
  assert.equal(formatWallClock(wall, '{y}-{m}-{d} {h}:{i}:{s}'), '2026-10-31 16:00:00')
  assert.equal(formatWallClock(parseWallClockString('2026/1/5 9:05'), '{y}-{m}-{d} {h}:{i}:{s}'), '2026-01-05 09:05:00')
  assert.equal(parseWallClockString('2026-10-31 16:00:00').a, 6) // 周六
  assert.equal(formatWallClock(parseWallClockString('2026-01-15'), '{y}-{m}-{d} {a}'), '2026-01-15 四')
})

test('带时区标记识别：Z / ±HH:mm / ±HHmm 为绝对时刻，无偏移墙钟不误判', () => {
  assert.equal(isZonedTimeString('2026-01-15T00:00:00Z'), true)
  assert.equal(isZonedTimeString('2026-01-15T08:00:00+08:00'), true)
  assert.equal(isZonedTimeString('2026-01-15T08:00:00+0800'), true)
  assert.equal(isZonedTimeString('2026-01-15 08:00:00'), false)
  assert.equal(isZonedTimeString('2026-01-15'), false)
  assert.equal(parseZonedTimeString('not-a-time'), null)
})

test('当前时区全局读写与偏移标签格式化', () => {
  resetCurrentTimezone()
  assert.equal(getCurrentTimezone(), 'Asia/Shanghai')
  setCurrentTimezone('America/Los_Angeles')
  assert.equal(getCurrentTimezone(), 'America/Los_Angeles')
  // 缺省时区使用当前时区
  const ms = Date.UTC(2026, 0, 15, 0, 0, 0)
  assert.equal(formatInstant(ms, '{y}-{m}-{d} {h}:{i}'), '2026-01-14 16:00')
  setCurrentTimezone('Invalid/Zone')
  assert.equal(getCurrentTimezone(), 'Asia/Shanghai')
  resetCurrentTimezone()

  assert.equal(formatTimezoneOffset('Asia/Shanghai', ms), 'UTC+08:00')
  assert.equal(formatTimezoneOffset('UTC', ms), 'UTC+00:00')
  assert.equal(formatTimezoneOffset('America/New_York', ms), 'UTC-05:00')
  assert.equal(formatTimezoneOffset('Asia/Kolkata', ms), 'UTC+05:30')
})

test('时间格式化工具接入所选时区：parseTime/parseTspTime/formatDate', () => {
  const ruoyi = fs.readFileSync(path.join(__dirname, '../src/utils/ruoyi.js'), 'utf8')
  assert.ok(ruoyi.includes('formatInstant'))
  assert.ok(ruoyi.includes('formatWallClock'))
  assert.ok(ruoyi.includes('parseWallClockString'))
  assert.ok(ruoyi.includes('parseZonedTimeString'))
  assert.ok(ruoyi.indexOf('parseWallClockString(trimmed)') >= 0)
  assert.ok(ruoyi.indexOf('parseZonedTimeString(trimmed)') >= 0)
  const utilsIndex = fs.readFileSync(path.join(__dirname, '../src/utils/index.js'), 'utf8')
  assert.ok(utilsIndex.includes('return parseTime(cellValue'))
})

test('axios 统一注入所选时区 X-Timezone，而非浏览器时区', () => {
  const requestSource = fs.readFileSync(path.join(__dirname, '../src/utils/request.js'), 'utf8')
  assert.ok(requestSource.includes("config.headers['X-Timezone'] = currentTimezone"))
  assert.ok(requestSource.includes('const currentTimezone = store.getters.timezone || DEFAULT_TIMEZONE'))
  assert.ok(!requestSource.includes("config.headers['X-Timezone'] = browserZone"))
})

test('导航栏提供时区切换入口并调用 store 切换动作', () => {
  const navbar = fs.readFileSync(path.join(__dirname, '../src/layout/components/Navbar.vue'), 'utf8')
  assert.ok(navbar.includes('timezone-dropdown'))
  assert.ok(navbar.includes("dispatch('timezone/changeTimezone', tz)"))
  assert.ok(navbar.includes('COMMON_TIMEZONES'))
  assert.ok(navbar.includes('formatTimezoneOffset'))
})

test('账号信息下发时区偏好并在 getInfo 后应用；时区 store 保存账号偏好并写缓存', () => {
  const userStore = fs.readFileSync(path.join(__dirname, '../src/store/modules/user.js'), 'utf8')
  assert.ok(userStore.includes("dispatch('timezone/applyAccountTimezone', user.timezone || null, { root: true })"))
  const api = fs.readFileSync(path.join(__dirname, '../src/api/system/user.js'), 'utf8')
  assert.ok(api.includes("url: '/system/user/profile/timezone'"))
  const tzStore = fs.readFileSync(path.join(__dirname, '../src/store/modules/timezone.js'), 'utf8')
  assert.ok(tzStore.includes('resolveTimezone'))
  assert.ok(tzStore.includes('updateUserTimezone'))
  assert.ok(tzStore.includes('setCachedTimezone'))
  assert.ok(tzStore.includes("source === 'browser' || source === 'cache'"))
})

test('切换时区后 AppMain 重挂载页面以重新格式化全局时间（不整页 reload）', () => {
  const appMain = fs.readFileSync(path.join(__dirname, '../src/layout/components/AppMain.vue'), 'utf8')
  assert.ok(appMain.includes("this.$store.state.timezone.timezone"))
})

test('语言包包含导航栏时区文案', () => {
  assert.equal(zh.navbar.timezone, '时区')
  assert.equal(en.navbar.timezone, 'Timezone')
})
