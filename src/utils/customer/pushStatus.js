/**
 * 设备推送状态展示工具（SEC-CIAM-DSN-CR-008 D008-09）。
 *
 * 约束：
 * - MPT 只做只读排查，不提供复制完整 token、编辑、清除或测试推送能力；
 * - 后端只返回脱敏后缀（后 4 位）或全掩码，这里不得拼装/推断完整 token；
 * - 空列表、接口失败与未配置状态需有明确文案，不能显示为“已配置”。
 */

export const PUSH_PERMISSION = 'user:account:device:push:view'

export const PUSH_CHANNELS = [
  'JPUSH',
  'APNS',
  'FCM',
  'HMS',
  'XIAOMI',
  'OPPO',
  'VIVO',
  'HONOR'
]

/** 全掩码常量（与后端 token 长度不足 4 位时的返回值一致） */
export const FULL_MASK = '****'

/**
 * 设备状态文案。
 * @param {number|string|null|undefined} status 1-正常，0-失效
 */
export function deviceStatusLabel(status) {
  if (status === 1 || status === '1') return '正常'
  if (status === 0 || status === '0') return '失效'
  return '未知'
}

/**
 * 推送配置状态文案。
 * @param {boolean} configured
 */
export function pushConfiguredLabel(configured) {
  return configured === true ? '已配置' : '未配置'
}

/**
 * 推送配置状态标签类型（el-tag）。
 * @param {boolean} configured
 */
export function pushConfiguredTagType(configured) {
  return configured === true ? 'success' : 'info'
}

/**
 * 推送 token 脱敏展示值。
 * 未配置返回占位符；后端返回全掩码时原样展示；否则以 **** 前缀 + 后 4 位展示。
 * 任何情况下都不会还原完整 token。
 *
 * @param {boolean} configured 是否已配置
 * @param {string|null|undefined} suffix 后端返回的脱敏后缀
 */
export function pushTokenSuffixText(configured, suffix) {
  if (configured !== true) return '-'
  if (!suffix) return FULL_MASK
  if (suffix === FULL_MASK) return FULL_MASK
  return `${FULL_MASK}${suffix}`
}

/**
 * 通道展示值：未配置为占位符；未知通道原样返回，避免隐藏异常数据。
 * @param {boolean} configured
 * @param {string|null|undefined} channel
 */
export function pushChannelText(configured, channel) {
  if (configured !== true) return '-'
  if (!channel) return '未知通道'
  return PUSH_CHANNELS.includes(channel) ? channel : `${channel}（未知）`
}

/**
 * 推送应用标识展示值。
 * @param {boolean} configured
 * @param {string|null|undefined} appId
 */
export function pushAppIdText(configured, appId) {
  if (configured !== true) return '-'
  return appId || '-'
}

/**
 * 归一化后端返回的推送状态列表，保证空值与异常结构不导致页面报错。
 *
 * @param {Array|object|null|undefined} data 后端 data 数组
 * @returns {Array<object>} 归一化后的行数据
 */
export function normalizePushStatusRows(data) {
  const list = Array.isArray(data)
    ? data
    : (data && Array.isArray(data.items) ? data.items : [])
  return list.map(row => {
    const configured = row.pushConfigured === true
    return {
      deviceId: row.deviceId || '-',
      userId: row.userId || '-',
      clientId: row.clientId || '-',
      clientType: row.clientType || '-',
      deviceOs: row.deviceOs || '-',
      deviceStatus: row.deviceStatus,
      deviceStatusText: deviceStatusLabel(row.deviceStatus),
      pushConfigured: configured,
      pushConfiguredText: pushConfiguredLabel(configured),
      pushTokenSuffixText: pushTokenSuffixText(configured, row.pushTokenSuffix),
      channelText: pushChannelText(configured, row.channel),
      appIdText: pushAppIdText(configured, row.appId),
      pushUpdatedTime: row.pushUpdatedTime || null,
      lastLoginTime: row.lastLoginTime || null
    }
  })
}

/** 账号维度的空态文案 */
export const EMPTY_TEXT_ACCOUNT = '该账号暂无设备推送记录'

/** 设备维度的空态文案 */
export const EMPTY_TEXT_DEVICE = '该设备暂无账号或推送记录'

/**
 * 列表状态文案：加载中 / 失败 / 空列表 / 正常（null 表示正常渲染列表）。
 *
 * @param {boolean} loading 是否加载中
 * @param {string|null} error 错误信息
 * @param {number} total 行数
 * @param {string} [emptyText] 空列表文案（账号/设备维度不同）
 * @returns {string|null}
 */
export function pushStatusPlaceholder(loading, error, total, emptyText = EMPTY_TEXT_ACCOUNT) {
  if (loading) return '加载中…'
  if (error) return `推送状态加载失败：${error}`
  if (!total) return emptyText
  return null
}

/**
 * 是否至少存在一台已配置推送的设备（用于抽屉顶部概要）。
 * @param {Array<object>} rows 归一化行
 */
export function configuredCount(rows) {
  if (!Array.isArray(rows)) return 0
  return rows.filter(row => row.pushConfigured === true).length
}
