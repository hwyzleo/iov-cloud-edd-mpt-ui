/**
 * 服务页跳转目标 ServiceTarget 纯逻辑（MKT-CMS-DSN-CR-013 / CR-014 v0.3）。
 *
 * 责任：
 * - NATIVE / H5 / NONE 目标回显归一与提交载荷序列化；
 * - H5 绝对 HTTPS + origin 白名单校验；
 * - NATIVE routeCode + 受控参数（白名单、无敏感身份参数、值长度）校验；
 * 服务页条目目标与 SERVICE_ENERGY 三处跳转位共享同一套规则，不各自维护口径。
 */

export const SUPPORTED_TARGET_TYPES = ['NATIVE', 'H5', 'NONE']

export const TARGET_H5_URL_MAX_LENGTH = 1024

export const TARGET_PARAM_VALUE_MAX_LENGTH = 256

// 与后端 ServiceMediaValidator 保持同源
export const SENSITIVE_TARGET_PARAM_KEYS = Object.freeze([
  'token',
  'access_token',
  'authorization',
  'cookie',
  'session',
  'phone',
  'mobile',
  'vin',
  'account',
  'accountid',
  'userid',
  'idcard',
  'passport'
])

const PARAM_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_.-]*$/

function toPlainObject(value) {
  if (value === null || value === undefined) {
    return {}
  }
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return {}
    try {
      const parsed = JSON.parse(text)
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    } catch (error) {
      return {}
    }
  }
  if (typeof value === 'object' && !Array.isArray(value)) {
    return { ...value }
  }
  return {}
}

/**
 * 归一 NATIVE 参数对象（字符串化值；null 保留给校验提示，不静默丢弃）
 *
 * @param {object|string} params 原始参数
 * @returns {object} 归一参数
 */
export function normalizeTargetParams(params) {
  const source = toPlainObject(params)
  const result = {}
  Object.keys(source).forEach(key => {
    const value = source[key]
    if (value === undefined) return
    if (value === null) {
      result[key] = null
      return
    }
    result[key] = typeof value === 'string' ? value : String(value)
  })
  return result
}

/**
 * 目标回显归一：NATIVE / H5 / NONE，非法类型保留原值供校验提示
 *
 * @param {object|null} target 原始目标
 * @returns {object} 表单目标
 */
export function normalizeTarget(target) {
  if (!target || typeof target !== 'object' || !target.type) {
    return { type: 'NONE' }
  }
  const type = String(target.type)
  if (type === 'NONE') {
    return { type: 'NONE' }
  }
  if (type === 'H5') {
    return { type: 'H5', url: target.url || '' }
  }
  if (type === 'NATIVE') {
    return {
      type: 'NATIVE',
      routeCode: target.routeCode || target.refId || '',
      params: normalizeTargetParams(target.params || target.paramsJson || {})
    }
  }
  return {
    type: type,
    ...(target.url !== undefined ? { url: target.url || '' } : {}),
    ...(target.routeCode !== undefined ? { routeCode: target.routeCode || '' } : {}),
    ...(target.params !== undefined ? { params: normalizeTargetParams(target.params) } : {})
  }
}

/**
 * 目标提交载荷：NONE 仅保留 type；未知/非法类型按归一结构透传以触发后端 105024
 *
 * @param {object} target 表单目标
 * @returns {object} 载荷目标
 */
export function targetToPayload(target) {
  const normalized = normalizeTarget(target)
  if (normalized.type === 'NATIVE') {
    return {
      type: 'NATIVE',
      routeCode: typeof normalized.routeCode === 'string'
        ? normalized.routeCode.trim()
        : (normalized.routeCode === undefined || normalized.routeCode === null ? '' : normalized.routeCode),
      params: normalizeTargetParams(normalized.params)
    }
  }
  if (normalized.type === 'H5') {
    return {
      type: 'H5',
      url: typeof normalized.url === 'string'
        ? normalized.url.trim()
        : (normalized.url === undefined || normalized.url === null ? '' : normalized.url)
    }
  }
  if (normalized.type === 'NONE') {
    return { type: 'NONE' }
  }
  return normalized
}

/**
 * HTTPS URL 解析与校验
 *
 * @param {string} url 地址
 * @returns {object} { valid, message, url, hostname, host, origin }
 */
export function parseHttpsUrl(url) {
  const text = typeof url === 'string' ? url.trim() : ''
  if (!text) {
    return { valid: false, message: 'URL 不能为空' }
  }
  if (text.length > TARGET_H5_URL_MAX_LENGTH) {
    return { valid: false, message: 'URL 长度不能超过 ' + TARGET_H5_URL_MAX_LENGTH }
  }
  if (/\s/.test(text)) {
    return { valid: false, message: 'URL 不能包含空白字符' }
  }
  try {
    const parsed = new URL(text)
    if (parsed.protocol !== 'https:') {
      return { valid: false, message: '必须为 HTTPS 地址' }
    }
    if (!parsed.hostname) {
      return { valid: false, message: 'URL 缺少域名' }
    }
    if (parsed.username || parsed.password) {
      return { valid: false, message: 'URL 不允许携带账号密码' }
    }
    return {
      valid: true,
      url: text,
      hostname: parsed.hostname.toLowerCase(),
      host: parsed.host.toLowerCase(),
      origin: parsed.origin.toLowerCase()
    }
  } catch (error) {
    return { valid: false, message: 'URL 格式非法' }
  }
}

/**
 * 域名白名单匹配：支持完整 origin、host、hostname 与 *.domain
 */
export function isHostAllowed(parsedUrl, allowedHosts) {
  const allowed = (allowedHosts || []).map(item => String(item || '').trim().toLowerCase()).filter(Boolean)
  if (!allowed.length) {
    return true
  }
  const hostname = parsedUrl.hostname
  const host = parsedUrl.host
  const origin = parsedUrl.origin
  return allowed.some(pattern => {
    if (pattern.indexOf('://') >= 0) {
      try {
        const allowedUrl = new URL(pattern)
        return allowedUrl.origin.toLowerCase() === origin
      } catch (error) {
        return false
      }
    }
    if (pattern.indexOf('*.') === 0) {
      const suffix = pattern.slice(1)
      return hostname.endsWith(suffix) || hostname === pattern.slice(2)
    }
    if (pattern.indexOf('*') >= 0) {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
      return new RegExp('^' + escaped + '$').test(hostname)
    }
    return hostname === pattern || host === pattern || hostname.endsWith('.' + pattern)
  })
}

function resolveH5Hosts(metadata, options) {
  if (options && Array.isArray(options.h5AllowedHosts)) {
    return options.h5AllowedHosts
  }
  const meta = metadata || {}
  if (Array.isArray(meta.h5AllowedHosts)) return meta.h5AllowedHosts
  if (Array.isArray(meta.allowedH5Origins)) return meta.allowedH5Origins
  return []
}

function resolveNativeRoutes(metadata, options) {
  if (options && Array.isArray(options.nativeRouteCodes)) {
    return {
      configured: options.nativeRoutesConfigured !== undefined
        ? options.nativeRoutesConfigured
        : options.nativeRouteCodes.length > 0,
      codes: options.nativeRouteCodes
    }
  }
  const meta = metadata || {}
  const codes = Array.isArray(meta.nativeRouteCodes) ? meta.nativeRouteCodes : []
  return {
    configured: meta.nativeRoutesConfigured !== undefined
      ? meta.nativeRoutesConfigured
      : codes.length > 0,
    codes: codes
  }
}

function resolveAllowedParamKeys(routeCode, metadata) {
  const meta = metadata || {}
  const route = (meta.nativeRoutes || []).find(item => item && item.code === routeCode)
  if (route && Array.isArray(route.paramKeys)) {
    return route.paramKeys
  }
  if (meta.nativeParamKeysConfigured) {
    return meta.nativeParamKeys || []
  }
  if (Array.isArray(meta.nativeParamKeys) && meta.nativeParamKeys.length > 0) {
    return meta.nativeParamKeys
  }
  return null
}

/**
 * 校验跳转目标（条目目标与能源组件跳转位同源）
 *
 * @param {object} target 目标
 * @param {object} metadata 归一后的 metadata
 * @param {object} options 可选覆盖（targetTypes 等）
 * @returns {Array<string>} 错误信息列表
 */
export function validateTarget(target, metadata, options) {
  const meta = metadata || {}
  const opts = options || {}
  const errors = []
  const normalized = normalizeTarget(target)
  const allowedTypes = Array.isArray(opts.targetTypes) && opts.targetTypes.length
    ? opts.targetTypes
    : (Array.isArray(meta.targetTypes) && meta.targetTypes.length
      ? meta.targetTypes
      : SUPPORTED_TARGET_TYPES)
  if (!allowedTypes.includes(normalized.type)) {
    errors.push('跳转目标类型必须为 ' + allowedTypes.join('/'))
    return errors
  }
  if (normalized.type === 'NONE') {
    return errors
  }
  if (normalized.type === 'H5') {
    const rawUrl = normalized.url
    const url = typeof rawUrl === 'string' ? rawUrl.trim() : ''
    if (!url) {
      errors.push('H5 地址不能为空')
      return errors
    }
    const parsed = parseHttpsUrl(url)
    if (!parsed.valid) {
      errors.push('H5 地址' + parsed.message)
    } else {
      const allowedHosts = resolveH5Hosts(meta, opts)
      if (allowedHosts.length > 0 && !isHostAllowed(parsed, allowedHosts)) {
        errors.push('H5 域名 ' + parsed.host + ' 不在白名单中')
      }
    }
    return errors
  }
  if (normalized.type === 'NATIVE') {
    const rawRouteCode = normalized.routeCode
    const routeCode = typeof rawRouteCode === 'string' ? rawRouteCode.trim() : ''
    if (!routeCode) {
      errors.push('原生路由 routeCode 不能为空')
    } else {
      const routes = resolveNativeRoutes(meta, opts)
      if (routes.configured && routes.codes.length > 0 && !routes.codes.includes(routeCode)) {
        errors.push('原生路由 ' + routeCode + ' 不在 metadata 路由白名单中')
      }
    }
    const allowedParamKeys = resolveAllowedParamKeys(routeCode, meta)
    const params = normalizeTargetParams(normalized.params)
    Object.keys(params).forEach(key => {
      const lower = key.toLowerCase()
      if (!PARAM_KEY_PATTERN.test(key)) {
        errors.push('原生参数键 ' + key + ' 格式非法')
      } else if (SENSITIVE_TARGET_PARAM_KEYS.includes(lower)) {
        errors.push('原生参数键 ' + key + ' 不得包含敏感身份参数')
      } else if (allowedParamKeys && !allowedParamKeys.includes(key)) {
        errors.push('原生参数键 ' + key + ' 不在白名单中')
      }
      const value = params[key]
      if (value === null || value === undefined ||
        String(value).length > TARGET_PARAM_VALUE_MAX_LENGTH) {
        errors.push('原生参数 ' + key + ' 值非法（不能为空且长度不能超过 ' + TARGET_PARAM_VALUE_MAX_LENGTH + '）')
      }
    })
  }
  return errors
}
