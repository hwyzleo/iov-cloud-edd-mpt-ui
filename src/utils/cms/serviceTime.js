/**
 * 服务页时间与请求标识辅助函数
 */

/**
 * 将 Date/字符串/时间戳转为 ISO 字符串；非法值返回 null
 *
 * @param {*} value 时间值
 * @returns {string|null} ISO 时间
 */
export function toIsoMaybe(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const date = value instanceof Date ? value : new Date(value)
  if (isNaN(date.getTime())) {
    return null
  }
  return date.toISOString()
}

/**
 * 展示时间文本（无时区转换，保持后端返回文本；非法 Date 回退原文）
 */
export function formatDisplayTime(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}
