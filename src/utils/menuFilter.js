/**
 * 菜单过滤：隐藏平台默认的「若依官网」外链菜单（后端 sys_menu 中仍保留该记录）
 */
const RUOYI_SITE_HOSTS = ['ruoyi.vip', 'www.ruoyi.vip']
const RUOYI_MENU_TITLES = ['若依官网', 'RuoYi Official Website']

export function isRuoYiOfficialSiteMenu(route) {
  if (!route || typeof route !== 'object') {
    return false
  }
  const title = route.meta && route.meta.title
  if (typeof title === 'string' && RUOYI_MENU_TITLES.indexOf(title.trim()) !== -1) {
    return true
  }
  const path = typeof route.path === 'string' ? route.path.trim() : ''
  const match = path.match(/^https?:\/\/([^/?#]+)/i)
  if (match) {
    const host = match[1].split(':')[0].toLowerCase()
    if (RUOYI_SITE_HOSTS.indexOf(host) !== -1) {
      return true
    }
  }
  return false
}

export default {
  isRuoYiOfficialSiteMenu
}
