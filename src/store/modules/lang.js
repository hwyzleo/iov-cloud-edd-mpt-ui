import { applyI18nLocale, initI18nLocale } from '@/lang'
import { getCachedLocale, setCachedLocale, resolveLocale, getBrowserLocale } from '@/utils/i18nLocale'
import { updateUserLang } from '@/api/system/user'
import { getToken } from '@/utils/auth'
import router from '@/router'
import { getRouters } from '@/api/menu'

/**
 * 同步动态路由标题（语言切换后无需整页 reload）：
 * 按 path/name 将服务端新语言的菜单名回写到现有路由 meta.title。
 */
function syncRouteTitles(routes, serverRoutes) {
  if (!Array.isArray(routes) || !Array.isArray(serverRoutes)) return
  const index = {}
  const walkServer = (list) => {
    (list || []).forEach((item) => {
      const title = item.meta && item.meta.title
      if (title) {
        if (item.name) index['name:' + item.name] = title
        index['path:' + item.path] = title
      }
      if (item.children && item.children.length) walkServer(item.children)
    })
  }
  walkServer(serverRoutes)
  const walkRoute = (list) => {
    (list || []).forEach((route) => {
      const key = route.name ? 'name:' + route.name : null
      const title = (key && index[key]) || index['path:' + route.path]
      if (title && route.meta) {
        route.meta.title = title
      }
      if (route.children && route.children.length) walkRoute(route.children)
    })
  }
  walkLocal(routes, walkRoute)
}

function walkLocal(routes, fn) {
  if (!Array.isArray(routes)) return
  fn(routes)
}

const lang = {
  namespaced: true,
  state: {
    lang: initI18nLocale()
  },
  mutations: {
    SET_LANG: (state, lang) => {
      const applied = applyI18nLocale(lang)
      state.lang = applied
      setCachedLocale(applied)
    }
  },
  actions: {
    // 登录后应用账号语言偏好（不重复保存后端）
    applyAccountLang({ commit }, accountLang) {
      if (!accountLang) return
      const current = resolveLocale({
        cachedLang: getCachedLocale(),
        browserLang: getBrowserLocale()
      }).locale
      if (accountLang && accountLang !== current) {
        commit('SET_LANG', accountLang)
      } else {
        commit('SET_LANG', accountLang)
      }
    },
    // 用户主动切换语言：更新界面 + 本地缓存 + 后端偏好 + 动态菜单/字典即时刷新
    changeLang({ commit, rootState }, newLang) {
      commit('SET_LANG', newLang)
      const afterSwitch = () => {
        if (getToken()) {
          updateUserLang(newLang).catch(() => {})
        }
        // 清空字典缓存，当前页面通过 AppMain router-view key 重挂载后重新拉取字典
        commit('dict/CLEAN_DICT', null, { root: true })
        // 重新拉取路由并回写标题（不重复 addRoutes，避免路由重复注册）
        getRouters().then((res) => {
          const serverRoutes = (res && res.data) || []
          syncRouteTitles(router.options.routes, serverRoutes)
          syncRouteTitles(rootState.permission.sidebarRouters, serverRoutes)
          syncRouteTitles(rootState.permission.defaultRoutes, serverRoutes)
          syncRouteTitles(rootState.permission.topbarRouters, serverRoutes)
        }).catch(() => {})
      }
      return afterSwitch()
    }
  }
}

export default lang
