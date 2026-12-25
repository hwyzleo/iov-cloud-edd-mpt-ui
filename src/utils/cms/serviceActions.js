/**
 * 服务页发布/下线/回滚/定时发布动作纯逻辑（MKT-CMS-DSN-CR-013 §4、§6）。
 * 所有时间/幂等键/载荷构造可单测，不依赖 Vue 实例。
 */

import { toIsoMaybe } from './serviceTime.js'

export const PUBLISH_TYPES = ['IMMEDIATE', 'SCHEDULED']

export const PUBLISH_TYPE_LABELS = {
  IMMEDIATE: '立即发布',
  SCHEDULED: '定时发布'
}

export const RELEASE_STATUS_LABELS = {
  DRAFT: '草稿',
  PUBLISHED: '已生效',
  SCHEDULED: '待生效',
  EXPIRED: '已到期',
  OFFLINE: '已下线',
  CANCELED: '已取消'
}

/**
 * 发布版本状态标签
 */
export function releaseStatusLabel(status) {
  return RELEASE_STATUS_LABELS[status] || status || '-'
}

/**
 * 生成发布幂等 requestId（长度 ≤64）
 *
 * @param {string} prefix 前缀
 * @param {Function} now 当前时间函数（便于测试注入）
 * @param {Function} random 随机函数（便于测试注入）
 * @returns {string} requestId
 */
export function generateRequestId(prefix, now, random) {
  const nowFn = now || (() => Date.now())
  const randomFn = random || (() => Math.random())
  const timePart = Number(nowFn()).toString(36)
  const randomPart = String(randomFn()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || '0'
  const raw = (prefix || 'svc_pub') + '_' + timePart + '_' + randomPart
  return raw.slice(0, 64)
}

/**
 * 新建发布弹窗表单：expectedReleaseId 字段始终存在（无当前版本为 null）
 */
export function createPublishForm(currentReleaseId, lockVersion, options) {
  const opts = options || {}
  return {
    requestId: generateRequestId('svc_pub', opts.now, opts.random),
    expectedReleaseId: currentReleaseId || null,
    lockVersion: lockVersion !== undefined && lockVersion !== null ? Number(lockVersion) : 0,
    publishType: 'IMMEDIATE',
    effectiveAt: null,
    expireAt: null
  }
}

/**
 * 校验发布弹窗表单
 *
 * @param {object} form 表单
 * @param {Date|number} now 当前时间（可注入）
 * @returns {Array<string>} 错误提示
 */
export function validatePublishForm(form, now) {
  const source = form || {}
  const nowDate = now instanceof Date ? now : (now !== undefined ? new Date(now) : new Date())
  const errors = []
  if (!source.requestId || !String(source.requestId).trim()) {
    errors.push('requestId 不能为空')
  } else if (String(source.requestId).trim().length > 64) {
    errors.push('requestId 长度不能超过 64')
  }
  if (!PUBLISH_TYPES.includes(source.publishType)) {
    errors.push('发布类型仅支持 IMMEDIATE / SCHEDULED')
    return errors
  }
  const effectiveAt = source.effectiveAt ? toIsoMaybe(source.effectiveAt) : null
  const expireAt = source.expireAt ? toIsoMaybe(source.expireAt) : null
  if (source.effectiveAt && !effectiveAt) {
    errors.push('生效时间格式非法')
  }
  if (source.expireAt && !expireAt) {
    errors.push('到期时间格式非法')
  }
  if (source.publishType === 'SCHEDULED') {
    if (!source.effectiveAt) {
      errors.push('定时发布必须选择生效时间')
    } else if (effectiveAt && new Date(effectiveAt).getTime() <= nowDate.getTime()) {
      errors.push('定时发布的生效时间必须晚于当前时间')
    }
  }
  if (expireAt) {
    const expireTime = new Date(expireAt).getTime()
    if (effectiveAt) {
      if (expireTime <= new Date(effectiveAt).getTime()) {
        errors.push('到期时间必须晚于生效时间')
      }
    } else if (expireTime <= nowDate.getTime()) {
      errors.push('到期时间必须晚于当前时间')
    }
  }
  return errors
}

/**
 * 构造发布载荷：requestId / expectedReleaseId / lockVersion / publishType / effectiveAt / expireAt
 * 字段必须全部出现（expectedReleaseId 无当前版本时为 null）。
 *
 * @param {object} form 发布表单
 * @returns {object} POST /pages/SERVICE/action/publish 请求体
 */
export function buildPublishPayload(form) {
  const source = form || {}
  return {
    requestId: String(source.requestId || '').trim(),
    expectedReleaseId: source.expectedReleaseId || null,
    lockVersion: source.lockVersion !== undefined && source.lockVersion !== null ? Number(source.lockVersion) : 0,
    publishType: source.publishType || 'IMMEDIATE',
    effectiveAt: source.publishType === 'SCHEDULED' ? toIsoMaybe(source.effectiveAt) : null,
    expireAt: toIsoMaybe(source.expireAt)
  }
}

/**
 * 发布成功后刷新发布表单的状态（例如取消定时后）
 */
export function buildCopyToDraftPayload() {
  return {}
}

/**
 * 发布版本行是否当前生效版本（兼容后端 current 标记与状态）
 */
export function isCurrentReleaseRow(row) {
  if (!row) return false
  if (row.current === true || row.isCurrent === true || row.currentRelease === true) {
    return true
  }
  return false
}

/**
 * 从发布历史列表中推断当前版本 ID（仅在页面草稿响应未提供时兜底）
 */
export function inferCurrentReleaseId(rows) {
  if (!Array.isArray(rows)) return null
  const currentRow = rows.find(row => isCurrentReleaseRow(row))
  if (currentRow) {
    return currentRow.releaseId || null
  }
  const published = rows.find(row => row && row.status === 'PUBLISHED')
  return published ? (published.releaseId || null) : null
}
