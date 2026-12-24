/**
 * 列表页列显隐统一工具
 *
 * 规范：
 * 1. 所有列表页通过 RightToolbar :columns="columns" 提供显隐列功能
 * 2. 列显隐状态按页面（及表格）持久化到 localStorage（仅存 key + visible）
 * 3. 表格列按 columns[i].visible 控制显隐（索引从 0 连续递增）
 *
 * 多表格页面可使用不同缓存键，例如 `PageName#columns2`。
 */
import cache from '@/plugins/cache'

const CACHE_PREFIX = 'mpt:list-columns:'

export function columnCacheKey(name) {
  return `${CACHE_PREFIX}${name}`
}

export function loadListColumns(name, defs) {
  const key = columnCacheKey(name)
  let saved = null
  try {
    saved = cache.local.getJSON(key)
  } catch (e) {
    saved = null
  }
  const columns = defs.map(def => {
    const hit = Array.isArray(saved) ? saved.find(item => item && item.key === def.key) : null
    return {
      ...def,
      visible: hit && typeof hit.visible === 'boolean' ? hit.visible : def.visible !== false
    }
  })
  // 附带缓存键（不可枚举，避免被响应式/序列化影响），供全局 mixin 持久化
  Object.defineProperty(columns, '__cacheKey', { value: name, enumerable: false })
  return columns
}

export function saveListColumns(name, columns) {
  if (!name || !Array.isArray(columns)) return
  try {
    cache.local.setJSON(
      columnCacheKey(name),
      columns.map(({ key, visible }) => ({ key, visible: !!visible }))
    )
  } catch (e) {
    // 忽略本地存储异常（隐私模式 / 配额不足）
  }
}

/** 将列定义数组转换为 RightToolbar 需要的 { key, label, visible } 结构 */
export function buildColumnDefs(labels) {
  return labels.map((label, index) => ({ key: index, label, visible: true }))
}
