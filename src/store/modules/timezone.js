import {
  setCurrentTimezone,
  getCachedTimezone,
  setCachedTimezone,
  resolveTimezone,
  getBrowserTimezone,
  normalizeTimezone
} from '@/utils/timezone'
import { updateUserTimezone } from '@/api/system/user'
import { getToken } from '@/utils/auth'

function initTimezone() {
  const { timezone } = resolveTimezone({
    cachedTimezone: getCachedTimezone(),
    browserTimezone: getBrowserTimezone()
  })
  return setCurrentTimezone(timezone)
}

const timezone = {
  namespaced: true,
  state: {
    timezone: initTimezone()
  },
  mutations: {
    SET_TIMEZONE: (state, tz) => {
      const applied = setCurrentTimezone(tz)
      state.timezone = applied
      setCachedTimezone(applied)
    }
  },
  actions: {
    // 登录后应用账号时区偏好：账号偏好 > 本地缓存 > 浏览器时区 > 默认 Asia/Shanghai；
    // 账号未设置偏好时按缓存/浏览器判定并回写账号偏好（EDD-MPT-DSN-CR-004）
    applyAccountTimezone({ commit }, accountTimezone) {
      const { timezone: resolved, source } = resolveTimezone({
        accountTimezone,
        cachedTimezone: getCachedTimezone(),
        browserTimezone: getBrowserTimezone()
      })
      commit('SET_TIMEZONE', resolved)
      if (getToken() && !normalizeTimezone(accountTimezone) && (source === 'browser' || source === 'cache')) {
        updateUserTimezone(resolved).catch(() => {})
      }
      return resolved
    },
    // 用户主动切换时区：更新界面 + 本地缓存 + 后端偏好（页面通过 AppMain key 重挂载重新格式化时间）
    changeTimezone({ commit }, newTimezone) {
      const applied = normalizeTimezone(newTimezone)
      if (!applied) return
      commit('SET_TIMEZONE', applied)
      if (getToken()) {
        updateUserTimezone(applied).catch(() => {})
      }
    }
  }
}

export default timezone
