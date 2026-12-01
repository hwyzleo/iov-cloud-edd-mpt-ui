/**
 * 设备最近活跃展示工具（SEC-CIAM-DSN-CR-009 D009-04）。
 *
 * 约束：
 * - 最近活跃（lastSeenTime）与最后登录（lastLoginTime）是两个独立事实，必须同屏展示；
 * - 历史数据为 NULL 时如实显示占位符，不得用登录时间或当前时间伪造；
 * - 仅做展示，不改变 CIAM 的 JSON 写出口径（时间格式沿用页面既有 parseTime）。
 */

/** 空值占位符（与页面既有空值展示约定一致） */
export const EMPTY_PLACEHOLDER = '-'

/**
 * 最近活跃时间的展示文案。
 *
 * @param {string|number|Date|null|undefined} lastSeenTime 后端返回的 lastSeenTime
 * @param {(value: any) => string|null|undefined} [format] 既有时间格式化函数（页面传入 parseTime）
 * @returns {string} 无值时返回占位符；任何情况下都不回退为登录时间或当前时间
 */
export function lastSeenText(lastSeenTime, format) {
  if (lastSeenTime === null || lastSeenTime === undefined || lastSeenTime === '') {
    return EMPTY_PLACEHOLDER
  }
  if (typeof format !== 'function') {
    return String(lastSeenTime)
  }
  const formatted = format(lastSeenTime)
  if (formatted === null || formatted === undefined || formatted === '') {
    return EMPTY_PLACEHOLDER
  }
  return String(formatted)
}
