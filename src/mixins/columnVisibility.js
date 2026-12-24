/**
 * 列表页列显隐持久化全局 mixin
 * - 页面只需在 data 中声明 columns（通过 loadListColumns 初始化）
 * - 列显隐变化（RightToolbar 直接修改 columns 项）后自动持久化
 */
import { saveListColumns } from '@/utils/listColumns'

const columnVisibilityMixin = {
  watch: {
    columns: {
      deep: true,
      handler(columns) {
        if (!Array.isArray(columns) || columns.length === 0) return
        if (!columns.every(item => item && typeof item === 'object' && 'key' in item && 'visible' in item)) return
        saveListColumns(columns.__cacheKey || this.$options.name, columns)
      }
    }
  }
}

export default columnVisibilityMixin
