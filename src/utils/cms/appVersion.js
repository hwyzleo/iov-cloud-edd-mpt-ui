/**
 * App 版本管理纯函数（EDD-MPT-REQ/DSN-CR-013，折叠 MKT-CMS-DSN-CR-017 §4~§6）。
 *
 * 纯函数模块，不依赖 Vue/axios，供页面与 node:test 单测直接复用。
 * 约束：
 * - 校验规则与后端保持同口径，前端校验不替代服务端校验；
 * - 平台/渠道/更新类型/状态/版本号格式/商店域名白名单/限制来自 metadata；
 * - 错误码 105031~105035 映射为可读文案，不展示原始错误码、traceId 与堆栈；
 * - 时间展示按门户所选时区（src/utils/timezone.js），日志时间范围提交 ISO-8601。
 */

import {
  formatInstant,
  formatWallClock,
  parseWallClockString,
  parseZonedTimeString
} from '../timezone.js'

export const APP_VERSION_PERMISSIONS = {
  list: 'mkt:cms:appVersion:list',
  query: 'mkt:cms:appVersion:query',
  add: 'mkt:cms:appVersion:add',
  edit: 'mkt:cms:appVersion:edit',
  publish: 'mkt:cms:appVersion:publish',
  disable: 'mkt:cms:appVersion:disable',
  history: 'mkt:cms:appVersion:history'
}

export const DEFAULT_PLATFORMS = ['IOS']
export const DEFAULT_CHANNELS = [
  { platform: 'IOS', code: 'APP_STORE', label: 'App Store' }
]
export const DEFAULT_UPDATE_TYPES = ['OPTIONAL', 'FORCE']
export const DEFAULT_STATUSES = ['DRAFT', 'PUBLISHED', 'DISABLED']
export const DEFAULT_RELEASE_NOTE_LOCALES = ['zh-CN']
export const DEFAULT_VERSION_NAME_PATTERN = '^(0|[1-9][0-9]{0,5})\\.(0|[1-9][0-9]{0,5})\\.(0|[1-9][0-9]{0,5})$'
export const DEFAULT_STORE_URL_ALLOWED_HOSTS = ['apps.apple.com', 'itunes.apple.com']

export const VERSION_NAME_MAX_LENGTH = 32
export const BUILD_NUMBER_MAX_LENGTH = 64
export const BUILD_NUMBER_PATTERN = /^[0-9A-Za-z._-]+$/
export const RELEASE_NOTES_MAX_LENGTH = 2000
export const RELEASE_NOTES_MAX_LOCALES = 10
export const STORE_URL_MAX_LENGTH = 1024
export const EXT_MAX_BYTES = 4096
export const KEYWORD_MAX_LENGTH = 64

export const PLATFORM_LABELS = {
  IOS: 'iOS'
}

export const CHANNEL_LABELS = {
  APP_STORE: 'App Store'
}

export const UPDATE_TYPE_LABELS = {
  OPTIONAL: '可选更新',
  FORCE: '强制更新'
}

export const UPDATE_TYPE_TAGS = {
  OPTIONAL: 'info',
  FORCE: 'danger'
}

export const STATUS_LABELS = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
  DISABLED: '已停用'
}

export const STATUS_TAGS = {
  DRAFT: 'info',
  PUBLISHED: 'success',
  DISABLED: 'offline'
}

export const ACTION_LABELS = {
  CREATE: '创建',
  EDIT: '编辑',
  CONFIRM_CHANNEL: '确认渠道',
  PUBLISH: '发布',
  DISABLE: '停用',
  POLICY_UPDATE: '策略更新'
}

export const ACTION_TAGS = {
  CREATE: 'success',
  EDIT: 'info',
  CONFIRM_CHANNEL: 'warning',
  PUBLISH: 'success',
  DISABLE: 'danger',
  POLICY_UPDATE: 'warning'
}

export const OBJECT_TYPE_LABELS = {
  APP_VERSION: '版本',
  POLICY: '策略'
}

export const LOG_ACTION_OPTIONS = Object.keys(ACTION_LABELS).map(function(value) {
  return { value: value, label: ACTION_LABELS[value] }
})

export const LOG_OBJECT_TYPE_OPTIONS = Object.keys(OBJECT_TYPE_LABELS).map(function(value) {
  return { value: value, label: OBJECT_TYPE_LABELS[value] }
})

export const LOG_STATUS_LABELS = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
  DISABLED: '已停用',
  ENABLED: '已启用',
  ABSENT: '未配置'
}

export const APP_VERSION_ERROR_CODES = {
  105031: {
    name: 'APP_VERSION_INVALID_ARGUMENT',
    httpStatus: 400,
    title: '参数校验失败',
    message: '参数校验失败',
    hint: '请检查平台/渠道、版本号、构建号、更新说明、商店地址或策略最低支持版本后重试。',
    action: 'edit'
  },
  105032: {
    name: 'APP_VERSION_NOT_FOUND',
    httpStatus: 404,
    title: '版本不存在',
    message: '版本不存在',
    hint: '该版本可能已被移除，请刷新列表后重试。',
    action: 'refresh'
  },
  105033: {
    name: 'APP_VERSION_CHANNEL_UNCONFIRMED',
    httpStatus: 409,
    title: '渠道未确认或强制策略前提不满足',
    message: '渠道未确认或强制策略前提不满足',
    hint: '请先确认该版本已在应用商店可下载；启用强制策略需存在已发布且已确认的最高版本，且版本号不低于最低支持版本。',
    action: 'confirm'
  },
  105034: {
    name: 'APP_VERSION_CONFLICT',
    httpStatus: 409,
    title: '数据已变更',
    message: '数据已变更，请刷新后重试',
    hint: '当前数据已被其他人修改，请刷新最新数据后重试，前端不会静默覆盖。',
    action: 'refresh'
  },
  105035: {
    name: 'APP_VERSION_STATE_CONFLICT',
    httpStatus: 409,
    title: '状态或版本号冲突',
    message: '状态或版本号冲突',
    hint: '当前状态不允许该操作或版本号重复，请刷新后重试。',
    action: 'refresh'
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function trimText(value) {
  if (value === null || value === undefined) {
    return ''
  }
  return String(value).trim()
}

function positiveInt(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback
}

function normalizeStringList(source, fallback) {
  if (!Array.isArray(source)) {
    return fallback.slice()
  }
  const result = []
  source.forEach(function(item) {
    let value = ''
    if (typeof item === 'string') {
      value = item.trim()
    } else if (isPlainObject(item)) {
      value = trimText(item.value !== undefined ? item.value : (item.code !== undefined ? item.code : item.key))
    }
    if (value && result.indexOf(value) === -1) {
      result.push(value)
    }
  })
  return result.length ? result : fallback.slice()
}

function normalizePlatformOptions(source) {
  const result = []
  const seen = {}
  source.forEach(function(item) {
    if (item === null || item === undefined) {
      return
    }
    let value = ''
    let label = ''
    if (typeof item === 'string') {
      value = item.trim()
      label = PLATFORM_LABELS[value] || value
    } else if (isPlainObject(item)) {
      value = trimText(item.value !== undefined ? item.value : (item.code !== undefined ? item.code : item.platform))
      label = trimText(item.label || item.name) || PLATFORM_LABELS[value] || value
    }
    if (!value || seen[value]) {
      return
    }
    seen[value] = true
    result.push({ value: value, label: label || value })
  })
  if (!result.length) {
    return DEFAULT_PLATFORMS.map(function(value) {
      return { value: value, label: PLATFORM_LABELS[value] || value }
    })
  }
  return result
}

function normalizeChannels(source, platforms) {
  const defaultPlatform = platforms[0] || DEFAULT_PLATFORMS[0]
  const result = []
  const seen = {}
  const pushChannel = function(platform, code, label) {
    const normalizedPlatform = trimText(platform) || defaultPlatform
    const normalizedCode = trimText(code)
    if (!normalizedCode) {
      return
    }
    const key = normalizedPlatform + ':' + normalizedCode
    if (seen[key]) {
      return
    }
    seen[key] = true
    result.push({
      platform: normalizedPlatform,
      code: normalizedCode,
      label: trimText(label) || CHANNEL_LABELS[normalizedCode] || normalizedCode
    })
  }
  if (Array.isArray(source)) {
    source.forEach(function(item) {
      if (typeof item === 'string') {
        pushChannel(defaultPlatform, item, CHANNEL_LABELS[item] || item)
      } else if (isPlainObject(item)) {
        pushChannel(
          item.platform || item.platformCode,
          item.code !== undefined ? item.code : (item.channel !== undefined ? item.channel : item.value),
          item.label || item.name
        )
      }
    })
  } else if (isPlainObject(source)) {
    Object.keys(source).forEach(function(key) {
      const value = source[key]
      if (Array.isArray(value)) {
        value.forEach(function(item) {
          if (isPlainObject(item)) {
            pushChannel(item.platform || key, item.code || item.channel || item.value, item.label || item.name)
          } else {
            pushChannel(key, item)
          }
        })
      } else if (isPlainObject(value)) {
        pushChannel(value.platform || key, value.code || value.channel || key, value.label || value.name)
      }
    })
  } else {
    DEFAULT_CHANNELS.forEach(function(item) {
      pushChannel(item.platform, item.code, item.label)
    })
  }
  return result
}

function normalizeHosts(source) {
  const list = Array.isArray(source) ? source : (typeof source === 'string' ? source.split(',') : [])
  const result = []
  list.forEach(function(item) {
    let host = ''
    if (typeof item === 'string') {
      host = item.trim().toLowerCase()
    } else if (isPlainObject(item)) {
      host = trimText(item.host || item.value || item.origin).toLowerCase()
    }
    if (host && result.indexOf(host) === -1) {
      result.push(host)
    }
  })
  return result.length ? result : DEFAULT_STORE_URL_ALLOWED_HOSTS.slice()
}

/**
 * metadata 归一（缺省/失败时按契约默认值安全回退，后端下发值优先）
 *
 * @param {object|null} raw 服务端下发的 metadata
 * @returns {object} 归一后的 metadata
 */
export function normalizeAppVersionMetadata(raw) {
  const source = isPlainObject(raw) ? raw : {}
  const platformsSource = Array.isArray(source.platforms) && source.platforms.length
    ? source.platforms
    : DEFAULT_PLATFORMS
  const platformOptions = normalizePlatformOptions(platformsSource)
  const platforms = platformOptions.map(function(item) { return item.value })
  const channels = normalizeChannels(source.channels, platforms)
  const channelsByPlatform = {}
  platforms.forEach(function(platform) {
    channelsByPlatform[platform] = channels.filter(function(item) { return item.platform === platform })
  })
  const limitsSource = isPlainObject(source.limits) ? source.limits : {}
  const updateTypes = normalizeStringList(source.updateTypes, DEFAULT_UPDATE_TYPES)
  const statuses = normalizeStringList(source.statuses, DEFAULT_STATUSES)
  const releaseNotesLocales = normalizeStringList(source.releaseNotesLocales, DEFAULT_RELEASE_NOTE_LOCALES)
  const patternText = typeof source.versionNamePattern === 'string' && source.versionNamePattern.trim()
    ? source.versionNamePattern.trim()
    : DEFAULT_VERSION_NAME_PATTERN
  return {
    raw: source,
    metadataLoaded: isPlainObject(raw) && Object.keys(source).length > 0,
    platforms: platforms,
    platformOptions: platformOptions,
    channels: channels,
    channelsByPlatform: channelsByPlatform,
    updateTypes: updateTypes,
    updateTypeOptions: updateTypes.map(function(value) {
      return { value: value, label: updateTypeLabel(value) }
    }),
    statuses: statuses,
    statusOptions: statuses.map(function(value) {
      return { value: value, label: statusLabel(value) }
    }),
    versionNamePattern: patternText,
    releaseNotesLocales: releaseNotesLocales,
    storeUrlAllowedHosts: normalizeHosts(source.storeUrlAllowedHosts),
    limits: {
      releaseNotesMaxLength: positiveInt(limitsSource.releaseNotesMaxLength, RELEASE_NOTES_MAX_LENGTH),
      buildNumberMaxLength: positiveInt(limitsSource.buildNumberMaxLength, BUILD_NUMBER_MAX_LENGTH),
      extMaxBytes: positiveInt(limitsSource.extMaxBytes, EXT_MAX_BYTES)
    }
  }
}

/**
 * 平台/渠道标签与选项
 */
export function platformLabel(platform, metadata) {
  if (!platform) {
    return '-'
  }
  const options = metadata && Array.isArray(metadata.platformOptions) ? metadata.platformOptions : []
  const hit = options.find(function(item) { return item.value === platform })
  return (hit && hit.label) || PLATFORM_LABELS[platform] || String(platform)
}

export function channelLabel(code, platform, metadata) {
  if (!code) {
    return '-'
  }
  const channels = metadata && Array.isArray(metadata.channels) ? metadata.channels : []
  const hit = channels.find(function(item) {
    return item.code === code && (!platform || item.platform === platform)
  })
  return (hit && hit.label) || CHANNEL_LABELS[code] || String(code)
}

export function channelsOfPlatform(metadata, platform) {
  if (!metadata) {
    return []
  }
  if (metadata.channelsByPlatform && Array.isArray(metadata.channelsByPlatform[platform])) {
    return metadata.channelsByPlatform[platform]
  }
  const channels = Array.isArray(metadata.channels) ? metadata.channels : []
  return channels.filter(function(item) { return item.platform === platform })
}

export function updateTypeLabel(type) {
  return UPDATE_TYPE_LABELS[type] || type || '-'
}

export function updateTypeTagType(type) {
  return UPDATE_TYPE_TAGS[type] || 'info'
}

export function statusLabel(status) {
  return STATUS_LABELS[status] || status || '-'
}

export function statusTagType(status) {
  return STATUS_TAGS[status] || 'info'
}

export function actionLabel(action) {
  return ACTION_LABELS[action] || action || '-'
}

export function actionTagType(action) {
  return ACTION_TAGS[action] || 'info'
}

export function objectTypeLabel(objectType) {
  return OBJECT_TYPE_LABELS[objectType] || objectType || '-'
}

export function logStatusLabel(status) {
  if (status === null || status === undefined || status === '') {
    return '—'
  }
  return LOG_STATUS_LABELS[status] || String(status)
}

export function formatLogStatusTransition(beforeStatus, afterStatus) {
  return logStatusLabel(beforeStatus) + ' → ' + logStatusLabel(afterStatus)
}

/**
 * Unicode 码点长度（与后端 trim 后字符数校验口径保持一致）
 */
export function codePointLength(value) {
  if (value === null || value === undefined) {
    return 0
  }
  return Array.from(String(value)).length
}

/**
 * UTF-8 字节长度（ext 序列化大小校验，不依赖浏览器/Node 全局对象）
 */
export function utf8ByteLength(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  if (typeof text !== 'string') {
    return 0
  }
  let bytes = 0
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    if (code < 0x80) {
      bytes += 1
    } else if (code < 0x800) {
      bytes += 2
    } else if (code >= 0xD800 && code <= 0xDBFF && index + 1 < text.length) {
      bytes += 4
      index += 1
    } else {
      bytes += 3
    }
  }
  return bytes
}

function resolveLimits(metadata) {
  const limits = metadata && isPlainObject(metadata.limits) ? metadata.limits : {}
  return {
    releaseNotesMaxLength: positiveInt(limits.releaseNotesMaxLength, RELEASE_NOTES_MAX_LENGTH),
    buildNumberMaxLength: positiveInt(limits.buildNumberMaxLength, BUILD_NUMBER_MAX_LENGTH),
    extMaxBytes: positiveInt(limits.extMaxBytes, EXT_MAX_BYTES)
  }
}

function resolveAllowedHosts(metadata) {
  const hosts = metadata && Array.isArray(metadata.storeUrlAllowedHosts)
    ? metadata.storeUrlAllowedHosts
    : null
  if (hosts && hosts.length) {
    return hosts.map(function(host) { return String(host).toLowerCase() })
  }
  return DEFAULT_STORE_URL_ALLOWED_HOSTS.slice()
}

function compileVersionPattern(metadata) {
  const text = metadata && typeof metadata.versionNamePattern === 'string' && metadata.versionNamePattern.trim()
    ? metadata.versionNamePattern.trim()
    : DEFAULT_VERSION_NAME_PATTERN
  try {
    return new RegExp(text)
  } catch (error) {
    return new RegExp(DEFAULT_VERSION_NAME_PATTERN)
  }
}

/**
 * 版本号校验（严格三段数字、无前导零、每段 0~999999、长度 ≤32；不静默纠正）
 *
 * @param {*} value 输入值
 * @param {object} [metadata] metadata
 * @returns {{valid: boolean, value: string, message: string}}
 */
export function validateVersionName(value, metadata) {
  const text = trimText(value)
  if (!text) {
    return { valid: false, value: text, message: '请输入版本号' }
  }
  if (text.length > VERSION_NAME_MAX_LENGTH) {
    return { valid: false, value: text, message: '版本号长度不能超过 ' + VERSION_NAME_MAX_LENGTH + ' 个字符' }
  }
  const pattern = compileVersionPattern(metadata)
  if (!pattern.test(text)) {
    return {
      valid: false,
      value: text,
      message: '版本号格式不正确，应为三段数字（如 1.2.3），每段 0～999999 且不能有前导零'
    }
  }
  const parts = text.split('.')
  const validParts = parts.length === 3 && parts.every(function(part) {
    const number = Number(part)
    return Number.isInteger(number) && number >= 0 && number <= 999999
  })
  if (!validParts) {
    return {
      valid: false,
      value: text,
      message: '版本号格式不正确，每段必须为 0～999999 的数字'
    }
  }
  return { valid: true, value: text, message: '' }
}

/**
 * 解析三段版本号为数值数组；非法返回 null
 */
export function parseVersionName(value, metadata) {
  const check = validateVersionName(value, metadata)
  if (!check.valid) {
    return null
  }
  return check.value.split('.').map(function(part) { return Number(part) })
}

/**
 * 三段版本号数值比较（1.10.0 > 1.9.0）；非法输入返回 null
 *
 * @returns {number|null} -1/0/1
 */
export function compareVersionNames(left, right, metadata) {
  const leftParts = parseVersionName(left, metadata)
  const rightParts = parseVersionName(right, metadata)
  if (!leftParts || !rightParts) {
    return null
  }
  for (let index = 0; index < 3; index += 1) {
    if (leftParts[index] > rightParts[index]) {
      return 1
    }
    if (leftParts[index] < rightParts[index]) {
      return -1
    }
  }
  return 0
}

/**
 * 构建号校验（trim 后 1~64，允许 [0-9A-Za-z._-]+；仅展示/记录，不参与版本比较）
 */
export function validateBuildNumber(value, metadata) {
  const text = trimText(value)
  const maxLength = resolveLimits(metadata).buildNumberMaxLength
  if (!text) {
    return { valid: false, value: text, message: '请输入构建号' }
  }
  if (text.length > maxLength) {
    return { valid: false, value: text, message: '构建号长度不能超过 ' + maxLength + ' 个字符' }
  }
  if (!BUILD_NUMBER_PATTERN.test(text)) {
    return { valid: false, value: text, message: '构建号仅允许字母、数字、点、下划线与中划线' }
  }
  return { valid: true, value: text, message: '' }
}

/**
 * 中文更新说明校验（trim 后 1~releaseNotesMaxLength 字符）
 */
export function validateReleaseNotesText(value, metadata) {
  const text = trimText(value)
  const maxLength = resolveLimits(metadata).releaseNotesMaxLength
  const length = codePointLength(text)
  if (!text) {
    return { valid: false, value: text, length: length, message: '请输入中文更新说明（zh-CN）' }
  }
  if (length > maxLength) {
    return {
      valid: false,
      value: text,
      length: length,
      message: '更新说明长度不能超过 ' + maxLength + ' 个字符'
    }
  }
  return { valid: true, value: text, length: length, message: '' }
}

/**
 * 更新说明 map 校验（对象、至少 zh-CN、每个值 1~2000、最多 10 个语言键）
 */
export function validateReleaseNotesMap(notes, metadata) {
  const maxLength = resolveLimits(metadata).releaseNotesMaxLength
  if (!isPlainObject(notes)) {
    return { valid: false, message: '更新说明必须为多语言 JSON 对象' }
  }
  const keys = Object.keys(notes)
  if (!keys.length) {
    return { valid: false, message: '更新说明至少包含 zh-CN' }
  }
  if (keys.length > RELEASE_NOTES_MAX_LOCALES) {
    return { valid: false, message: '更新说明最多包含 ' + RELEASE_NOTES_MAX_LOCALES + ' 个语言键' }
  }
  for (let index = 0; index < keys.length; index += 1) {
    const key = keys[index]
    const value = notes[key]
    if (typeof value !== 'string') {
      return { valid: false, message: '更新说明语言 ' + key + ' 的值必须为文本' }
    }
    const text = value.trim()
    if (!text) {
      return { valid: false, message: '更新说明语言 ' + key + ' 不能为空' }
    }
    if (codePointLength(text) > maxLength) {
      return { valid: false, message: '更新说明语言 ' + key + ' 超过 ' + maxLength + ' 个字符' }
    }
  }
  if (!notes['zh-CN'] || !String(notes['zh-CN']).trim()) {
    return { valid: false, message: '更新说明必须包含中文（zh-CN）' }
  }
  return { valid: true, message: '' }
}

/**
 * 合并更新说明 payload：仅覆盖 zh-CN，保留详情中其他语言键（避免丢失预留多语言数据）
 */
export function mergeReleaseNotes(existingNotes, zhText) {
  const merged = {}
  if (isPlainObject(existingNotes)) {
    Object.keys(existingNotes).forEach(function(key) {
      if (key !== 'zh-CN') {
        merged[key] = existingNotes[key]
      }
    })
  }
  merged['zh-CN'] = trimText(zhText)
  return merged
}

/**
 * 商店地址校验（HTTPS 绝对 URL、长度 ≤1024、不含用户名/密码、host 命中白名单）
 */
export function validateStoreUrl(value, metadata) {
  const text = trimText(value)
  if (!text) {
    return { valid: false, value: text, host: '', message: '请输入商店地址' }
  }
  if (text.length > STORE_URL_MAX_LENGTH) {
    return { valid: false, value: text, host: '', message: '商店地址长度不能超过 ' + STORE_URL_MAX_LENGTH + ' 个字符' }
  }
  if (/\s/.test(text)) {
    return { valid: false, value: text, host: '', message: '商店地址不能包含空白字符' }
  }
  let parsed
  try {
    parsed = new URL(text)
  } catch (error) {
    return { valid: false, value: text, host: '', message: '商店地址必须为完整 URL（如 https://apps.apple.com/app/id123）' }
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, value: text, host: '', message: '商店地址必须为 HTTPS 绝对 URL（以 https:// 开头）' }
  }
  if (parsed.username || parsed.password) {
    return { valid: false, value: text, host: '', message: '商店地址不能包含用户名或密码' }
  }
  const host = String(parsed.hostname || '').toLowerCase()
  if (!host) {
    return { valid: false, value: text, host: '', message: '商店地址缺少主机名' }
  }
  const allowedHosts = resolveAllowedHosts(metadata)
  if (allowedHosts.indexOf(host) === -1) {
    return {
      valid: false,
      value: text,
      host: host,
      message: '商店地址域名不在白名单内，允许的域名：' + allowedHosts.join('、')
    }
  }
  return { valid: true, value: text, host: host, message: '' }
}

/**
 * ext 扩展对象校验（可选 JSON 对象，序列化大小 ≤4096 字节）
 */
export function validateExt(ext, metadata) {
  if (ext === undefined || ext === null) {
    return { valid: true, bytes: 0, message: '' }
  }
  if (!isPlainObject(ext)) {
    return { valid: false, bytes: 0, message: '扩展字段 ext 必须为 JSON 对象' }
  }
  let serialized
  try {
    serialized = JSON.stringify(ext)
  } catch (error) {
    return { valid: false, bytes: 0, message: '扩展字段 ext 无法序列化为 JSON' }
  }
  const bytes = utf8ByteLength(serialized)
  const maxBytes = resolveLimits(metadata).extMaxBytes
  if (bytes > maxBytes) {
    return { valid: false, bytes: bytes, message: '扩展字段 ext 序列化大小不能超过 ' + maxBytes + ' 字节' }
  }
  return { valid: true, bytes: bytes, message: '' }
}

function validatePlatformChannel(platform, channel, metadata) {
  const errors = {}
  const platformValue = trimText(platform)
  const channelValue = trimText(channel)
  const normalized = normalizeAppVersionMetadata(metadata ? metadata.raw || metadata : null)
  if (!platformValue) {
    errors.platform = '请选择平台'
  } else if (metadata && Array.isArray(metadata.platforms) && metadata.platforms.length && metadata.platforms.indexOf(platformValue) === -1) {
    errors.platform = '平台不在允许范围内'
  } else if (normalized.platforms.indexOf(platformValue) === -1 && !(metadata && Array.isArray(metadata.platforms))) {
    errors.platform = '平台不在允许范围内'
  }
  if (!channelValue) {
    errors.channel = '请选择渠道'
  } else {
    const channels = channelsOfPlatform(metadata || normalized, platformValue)
    const allowed = channels.length ? channels : normalized.channels.filter(function(item) {
      return item.platform === platformValue
    })
    if (allowed.length && !allowed.some(function(item) { return item.code === channelValue })) {
      errors.channel = '渠道不在当前平台允许范围内'
    }
  }
  return errors
}

/**
 * 新增/编辑版本表单校验（与后端同口径；不静默纠正非法值）
 *
 * @param {object} form 表单值
 * @param {{mode?: string, metadata?: object, original?: object}} options 选项
 * @returns {{valid: boolean, errors: object, messages: Array<string>}}
 */
export function validateVersionForm(form, options) {
  const source = isPlainObject(form) ? form : {}
  const opts = isPlainObject(options) ? options : {}
  const metadata = opts.metadata || normalizeAppVersionMetadata(null)
  const mode = opts.mode === 'edit' ? 'edit' : 'create'
  const original = isPlainObject(opts.original) ? opts.original : null
  const errors = {}
  if (mode === 'create') {
    const platformErrors = validatePlatformChannel(source.platform, source.channel, metadata)
    if (platformErrors.platform) errors.platform = platformErrors.platform
    if (platformErrors.channel) errors.channel = platformErrors.channel
    const versionCheck = validateVersionName(source.versionName, metadata)
    if (!versionCheck.valid) errors.versionName = versionCheck.message
  } else {
    const lockSource = original && original.lockVersion !== undefined ? original.lockVersion : source.lockVersion
    const lockNumber = Number(lockSource)
    if (lockSource === undefined || lockSource === null || lockSource === '' || !Number.isInteger(lockNumber) || lockNumber < 0) {
      errors.lockVersion = '缺少乐观锁版本，请刷新后重试'
    }
  }
  const buildCheck = validateBuildNumber(source.buildNumber, metadata)
  if (!buildCheck.valid) errors.buildNumber = buildCheck.message
  const allowedUpdateTypes = Array.isArray(metadata.updateTypes) && metadata.updateTypes.length
    ? metadata.updateTypes
    : DEFAULT_UPDATE_TYPES
  const updateType = trimText(source.updateType)
  if (!updateType) {
    errors.updateType = '请选择更新类型'
  } else if (allowedUpdateTypes.indexOf(updateType) === -1) {
    errors.updateType = '更新类型不合法'
  }
  const releaseCheck = validateReleaseNotesText(source.releaseNotesText, metadata)
  if (!releaseCheck.valid) errors.releaseNotesText = releaseCheck.message
  const urlCheck = validateStoreUrl(source.storeUrl, metadata)
  if (!urlCheck.valid) errors.storeUrl = urlCheck.message
  if (mode === 'edit' && original && Object.prototype.hasOwnProperty.call(original, 'ext')) {
    const extCheck = validateExt(original.ext, metadata)
    if (!extCheck.valid) errors.ext = extCheck.message
  } else if (Object.prototype.hasOwnProperty.call(source, 'ext') && source.ext !== undefined) {
    const extCheck = validateExt(source.ext, metadata)
    if (!extCheck.valid) errors.ext = extCheck.message
  }
  const messages = Object.keys(errors).map(function(key) { return errors[key] })
  return { valid: messages.length === 0, errors: errors, messages: messages }
}

/**
 * 新增版本请求体（releaseNotes 为 {"zh-CN": text} 对象）
 */
export function buildVersionCreatePayload(form) {
  const source = isPlainObject(form) ? form : {}
  const payload = {
    platform: trimText(source.platform),
    channel: trimText(source.channel),
    versionName: trimText(source.versionName),
    buildNumber: trimText(source.buildNumber),
    updateType: trimText(source.updateType),
    releaseNotes: mergeReleaseNotes(null, source.releaseNotesText),
    storeUrl: trimText(source.storeUrl)
  }
  if (Object.prototype.hasOwnProperty.call(source, 'ext') && source.ext !== undefined) {
    payload.ext = source.ext
  }
  return payload
}

/**
 * 编辑版本请求体（携带 lockVersion；不带不可变字段；releaseNotes 合并保留其他语言；ext 原样透传）
 */
export function buildVersionEditPayload(form, original) {
  const source = isPlainObject(form) ? form : {}
  const base = isPlainObject(original) ? original : {}
  const payload = {
    lockVersion: base.lockVersion !== undefined ? base.lockVersion : source.lockVersion,
    buildNumber: trimText(source.buildNumber),
    updateType: trimText(source.updateType),
    releaseNotes: mergeReleaseNotes(base.releaseNotes, source.releaseNotesText),
    storeUrl: trimText(source.storeUrl)
  }
  if (Object.prototype.hasOwnProperty.call(base, 'ext') && base.ext !== undefined) {
    payload.ext = base.ext
  }
  return payload
}

/**
 * 版本列表查询参数（pageNum/pageSize 归一；空筛选省略）
 */
export function normalizePageParams(query) {
  const source = isPlainObject(query) ? query : {}
  const rawPage = Number(source.pageNum)
  const rawSize = Number(source.pageSize)
  let pageNum = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
  let pageSize = Number.isFinite(rawSize) && rawSize >= 1 ? Math.floor(rawSize) : 10
  if (pageSize > 100) {
    pageSize = 100
  }
  if (pageNum < 1) {
    pageNum = 1
  }
  return { pageNum: pageNum, pageSize: pageSize }
}

export function buildVersionListParams(query) {
  const source = isPlainObject(query) ? query : {}
  const page = normalizePageParams(source)
  const params = { pageNum: page.pageNum, pageSize: page.pageSize }
  const fields = ['platform', 'channel', 'status', 'keyword']
  fields.forEach(function(field) {
    const value = trimText(source[field])
    if (value) {
      params[field] = value
    }
  })
  return params
}

export function validateVersionListQuery(query) {
  const source = isPlainObject(query) ? query : {}
  const keyword = trimText(source.keyword)
  if (codePointLength(keyword) > KEYWORD_MAX_LENGTH) {
    return { valid: false, message: '关键字长度不能超过 ' + KEYWORD_MAX_LENGTH + ' 个字符' }
  }
  return { valid: true, message: '' }
}

function normalizeDateTimeToIso(value) {
  if (value === null || value === undefined) {
    return null
  }
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (typeof value === 'number') {
    return isFinite(value) ? new Date(value).toISOString() : null
  }
  const text = trimText(value)
  if (!text) {
    return null
  }
  if (/^[0-9]+$/.test(text)) {
    const number = parseInt(text, 10)
    const ms = text.length === 10 ? number * 1000 : number
    return isFinite(ms) ? new Date(ms).toISOString() : null
  }
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
    const parsed = new Date(text)
    return isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }
  const matched = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(text)
  if (!matched) {
    return null
  }
  const year = Number(matched[1])
  const month = Number(matched[2])
  const day = Number(matched[3])
  const hour = Number(matched[4] || '0')
  const minute = Number(matched[5] || '0')
  const second = Number(matched[6] || '0')
  const milli = matched[7] ? Number((matched[7] + '00').slice(0, 3)) : 0
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null
  }
  const local = new Date(year, month - 1, day, hour, minute, second, milli)
  if (local.getFullYear() !== year || local.getMonth() !== month - 1 || local.getDate() !== day ||
    local.getHours() !== hour || local.getMinutes() !== minute || local.getSeconds() !== second) {
    return null
  }
  return local.toISOString()
}

/**
 * 操作记录查询参数（分页归一；空筛选省略；时间范围转 ISO-8601；非法时间范围返回 null）
 */
export function buildOperationLogParams(query, dateRange) {
  const source = isPlainObject(query) ? query : {}
  const page = normalizePageParams(source)
  const params = { pageNum: page.pageNum, pageSize: page.pageSize }
  const fields = ['objectType', 'objectId', 'action', 'operator']
  fields.forEach(function(field) {
    const value = trimText(source[field])
    if (value) {
      params[field] = value
    }
  })
  let rawStart = source.startTime
  let rawEnd = source.endTime
  if (dateRange !== undefined && dateRange !== null) {
    if (!Array.isArray(dateRange)) {
      return null
    }
    if (dateRange.length === 0) {
      rawStart = null
      rawEnd = null
    } else if (dateRange.length !== 2) {
      return null
    } else {
      rawStart = dateRange[0]
      rawEnd = dateRange[1]
    }
  }
  const hasStart = trimText(rawStart) !== ''
  const hasEnd = trimText(rawEnd) !== ''
  const startIso = hasStart ? normalizeDateTimeToIso(rawStart) : null
  const endIso = hasEnd ? normalizeDateTimeToIso(rawEnd) : null
  if (hasStart && !startIso) {
    return null
  }
  if (hasEnd && !endIso) {
    return null
  }
  if (startIso && endIso && new Date(startIso).getTime() > new Date(endIso).getTime()) {
    return null
  }
  if (startIso) {
    params.startTime = startIso
  }
  if (endIso) {
    params.endTime = endIso
  }
  return params
}

/**
 * 空心策略归一（无记录 equals=false, lockVersion=0, enabled=false, minSupportedVersion=null）
 */
export function normalizePolicy(raw, platform, channel) {
  const source = isPlainObject(raw) ? raw : {}
  const lockNumber = Number(source.lockVersion)
  const minVersion = source.minSupportedVersion === null || source.minSupportedVersion === undefined || source.minSupportedVersion === ''
    ? null
    : String(source.minSupportedVersion).trim()
  return {
    platform: source.platform || platform || '',
    channel: source.channel || channel || '',
    policyId: source.policyId || null,
    minSupportedVersion: minVersion || null,
    enabled: source.enabled === true,
    lockVersion: Number.isFinite(lockNumber) && lockNumber >= 0 ? Math.floor(lockNumber) : 0,
    exists: source.exists === true || !!source.policyId
  }
}

/**
 * 策略表单校验（minSupportedVersion 可空；启用时必须非空且为合法三段版本）
 */
export function validatePolicyForm(form, metadata) {
  const source = isPlainObject(form) ? form : {}
  const errors = {}
  const minVersion = trimText(source.minSupportedVersion)
  if (minVersion) {
    const check = validateVersionName(minVersion, metadata)
    if (!check.valid) {
      errors.minSupportedVersion = '最低支持版本格式不正确，应为三段数字（如 1.2.3），每段 0～999999 且不能有前导零'
    }
  }
  if (source.enabled === true && !minVersion) {
    errors.minSupportedVersion = '启用强制策略时必须填写最低支持版本'
  }
  const messages = Object.keys(errors).map(function(key) { return errors[key] })
  return {
    valid: messages.length === 0,
    errors: errors,
    messages: messages,
    value: { minSupportedVersion: minVersion || null, enabled: source.enabled === true }
  }
}

/**
 * 策略保存 payload（minSupportedVersion 空值提交 null；携带 lockVersion）
 */
export function buildPolicyPayload(form) {
  const source = isPlainObject(form) ? form : {}
  const minVersion = trimText(source.minSupportedVersion)
  const rawLock = source.lockVersion
  const lockNumber = Number(rawLock)
  const lockVersion = rawLock === undefined || rawLock === null || rawLock === ''
    ? 0
    : (Number.isFinite(lockNumber) ? lockNumber : rawLock)
  return {
    minSupportedVersion: minVersion || null,
    enabled: source.enabled === true,
    lockVersion: lockVersion
  }
}

/**
 * 行操作可用性（权限之外的状态规则）
 *
 * - 发布：仅 DRAFT/DISABLED，且非「FORCE 且未确认渠道」；
 * - 停用：仅 PUBLISHED；
 * - 确认渠道：仅未确认时可用（已确认只读/禁用）；
 * - 编辑：始终可按权限编辑（平台/渠道/版本号只读）；
 * - 详情/历史：按权限可查看。
 */
export function resolveRowActions(row, options) {
  const source = isPlainObject(row) ? row : {}
  const opts = isPlainObject(options) ? options : {}
  const status = source.status
  const confirmed = source.channelConfirmed === true
  const force = source.updateType === 'FORCE'
  const policyActive = opts.policyActive === true
  const canPublish = (status === 'DRAFT' || status === 'DISABLED') && !(force && !confirmed) && !(policyActive && !confirmed && force)
  return {
    view: true,
    edit: true,
    confirmChannel: !confirmed,
    publish: canPublish,
    disable: status === 'PUBLISHED',
    history: true,
    publishPolicyWarning: policyActive && !confirmed && (status === 'DRAFT' || status === 'DISABLED')
      ? '当前平台+渠道已启用强制策略，发布前需先确认渠道可下载'
      : ''
  }
}

export function confirmChannelDisabledReason(row) {
  const source = isPlainObject(row) ? row : {}
  if (source.channelConfirmed === true) {
    const by = source.channelConfirmedBy ? '，确认人：' + source.channelConfirmedBy : ''
    const at = source.channelConfirmedAt ? '，确认时间：' + formatAppVersionTime(source.channelConfirmedAt) : ''
    return '渠道已确认，无需重复确认' + by + at
  }
  return ''
}

export function publishDisabledReason(row) {
  const source = isPlainObject(row) ? row : {}
  if (source.status === 'PUBLISHED') {
    return '已发布版本无需重复发布'
  }
  if (source.status !== 'DRAFT' && source.status !== 'DISABLED') {
    return '仅草稿或已停用版本可发布'
  }
  if (source.updateType === 'FORCE' && source.channelConfirmed !== true) {
    return '强制更新版本发布前需先确认渠道可下载'
  }
  return ''
}

export function disableDisabledReason(row) {
  const source = isPlainObject(row) ? row : {}
  if (source.status !== 'PUBLISHED') {
    return '仅已发布版本可停用'
  }
  return ''
}

function parseErrorPayload(error) {
  const result = {}
  if (!error) {
    return result
  }
  if (typeof error === 'string') {
    result.message = error
    return result
  }
  const candidates = []
  if (error.response && error.response.data !== undefined) {
    candidates.push(error.response.data)
  }
  if (error.data !== undefined) {
    candidates.push(error.data)
  }
  if (isPlainObject(error)) {
    candidates.push(error)
  }
  const merged = {}
  candidates.forEach(function(candidate) {
    let data = candidate
    if (typeof data === 'string') {
      const text = data.trim()
      if (text && (text.charAt(0) === '{' || text.charAt(0) === '[')) {
        try {
          data = JSON.parse(text)
        } catch (parseError) {
          data = { message: text }
        }
      } else if (text) {
        data = { message: text }
      }
    }
    if (isPlainObject(data)) {
      Object.keys(data).forEach(function(key) {
        if (merged[key] === undefined && data[key] !== undefined) {
          merged[key] = data[key]
        }
      })
    }
  })
  if (error.response && error.response.status !== undefined) {
    merged.httpStatus = error.response.status
  }
  return merged
}

/**
 * 清理错误文本：禁止堆栈、traceId、原始错误码 105031~105035 与超长内容
 */
export function sanitizeAppVersionErrorText(value, maxLength) {
  if (value === null || value === undefined) {
    return ''
  }
  let text = String(value)
  text = text
    .split(/\r?\n/)
    .filter(function(line) {
      const trimmed = line.trim()
      return !/^at\s/.test(trimmed) && !/^Caused by:/.test(trimmed) && !/^Suppressed:/.test(trimmed)
    })
    .join(' ')
    .replace(/\btraceId\s*[:=]\s*\S+/gi, '')
    .replace(/\b10503[1-5]\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  const limit = positiveInt(maxLength, 300)
  if (text.length > limit) {
    text = text.slice(0, limit) + '…'
  }
  return text
}

export function extractAppVersionErrorCode(error) {
  const payload = parseErrorPayload(error)
  const candidates = [payload.code, payload.errorCode, error && error.code]
  for (let index = 0; index < candidates.length; index += 1) {
    const value = candidates[index]
    if (value === null || value === undefined || value === '') {
      continue
    }
    const code = Number(value)
    if (!isNaN(code) && APP_VERSION_ERROR_CODES[code]) {
      return code
    }
  }
  return null
}

/**
 * 归一错误为可展示结构与页面动作提示（不显示原始错误码/traceId/堆栈）
 */
export function resolveAppVersionError(error, fallbackMessage) {
  const payload = parseErrorPayload(error)
  const code = extractAppVersionErrorCode(error)
  const definition = code ? APP_VERSION_ERROR_CODES[code] : null
  const fallback = trimText(fallbackMessage) || '操作失败，请稍后重试'
  const backendMessage = sanitizeAppVersionErrorText(payload.message || payload.msg || '')
  const message = definition ? definition.message : fallback
  const detail = definition && backendMessage && backendMessage !== message ? backendMessage : ''
  const hint = definition ? definition.hint : ''
  const lines = [message]
  if (detail) {
    lines.push(detail)
  }
  if (hint) {
    lines.push(hint)
  }
  const displayText = lines.join('；')
  return {
    code: code,
    name: definition ? definition.name : null,
    httpStatus: definition ? definition.httpStatus : (payload.httpStatus || null),
    title: definition ? definition.title : '操作失败',
    message: message,
    detail: detail,
    hint: hint,
    action: definition ? definition.action : 'retry',
    displayText: displayText,
    shouldRefreshList: code === 105032 || code === 105034 || code === 105035,
    shouldCloseDialog: code === 105032,
    shouldKeepForm: code !== 105032,
    shouldReloadDetail: code === 105032 || code === 105034
  }
}

export function isAppVersionErrorCode(error, code) {
  return extractAppVersionErrorCode(error) === code
}

function parseSnapshotValue(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) {
      return null
    }
    if (text.charAt(0) === '{' || text.charAt(0) === '[') {
      try {
        return JSON.parse(text)
      } catch (error) {
        return text
      }
    }
    return text
  }
  return value
}

/**
 * 快照 JSON 只读格式化（不执行代码，不修改原对象）
 */
export function formatSnapshotJson(value) {
  const parsed = parseSnapshotValue(value)
  if (parsed === null || parsed === undefined) {
    return '无快照'
  }
  if (typeof parsed === 'string') {
    return parsed
  }
  try {
    return JSON.stringify(parsed, null, 2)
  } catch (error) {
    return String(parsed)
  }
}

/**
 * 快照摘要（用于列表/提示；完整内容在快照弹窗只读展示）
 */
export function snapshotSummary(value, maxLength) {
  const parsed = parseSnapshotValue(value)
  const limit = positiveInt(maxLength, 120)
  if (parsed === null || parsed === undefined) {
    return '无快照'
  }
  if (isPlainObject(parsed)) {
    const keys = ['versionName', 'buildNumber', 'updateType', 'channelConfirmed', 'status', 'minSupportedVersion', 'enabled', 'lockVersion']
    const parts = []
    keys.forEach(function(key) {
      if (parsed[key] !== undefined) {
        parts.push(key + '=' + String(parsed[key]))
      }
    })
    if (parts.length) {
      const text = parts.join(', ')
      return text.length > limit ? text.slice(0, limit) + '…' : text
    }
    try {
      const text = JSON.stringify(parsed)
      return text.length > limit ? text.slice(0, limit) + '…' : text
    } catch (error) {
      return String(parsed)
    }
  }
  const text = String(parsed)
  return text.length > limit ? text.slice(0, limit) + '…' : text
}

/**
 * 展示时间格式化为门户所选时区（不修改原始值）
 */
export function formatAppVersionTime(value, pattern) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  const format = pattern || '{y}-{m}-{d} {h}:{i}:{s}'
  try {
    if (value instanceof Date) {
      const ms = value.getTime()
      return isNaN(ms) ? '-' : (formatInstant(ms, format) || '-')
    }
    if (typeof value === 'number') {
      if (!isFinite(value)) {
        return '-'
      }
      const ms = value.toString().length === 10 ? value * 1000 : value
      return formatInstant(ms, format) || '-'
    }
    if (typeof value === 'string') {
      const text = value.trim()
      if (!text) {
        return '-'
      }
      if (/^[0-9]+$/.test(text)) {
        const number = parseInt(text, 10)
        const ms = text.length === 10 ? number * 1000 : number
        return formatInstant(ms, format) || '-'
      }
      const zonedMs = parseZonedTimeString(text)
      if (zonedMs !== null) {
        return formatInstant(zonedMs, format) || '-'
      }
      const wall = parseWallClockString(text)
      if (wall) {
        return formatWallClock(wall, format) || '-'
      }
      const ms = new Date(text).getTime()
      return isNaN(ms) ? '-' : (formatInstant(ms, format) || '-')
    }
  } catch (error) {
    return '-'
  }
  return '-'
}
