/**
 * 列表页列显隐持久化全局 mixin
 * - 页面只需在 data 中声明 columns（通过 loadListColumns 初始化）
 * - 列显隐变化（RightToolbar 直接修改 columns 项）后自动持久化
 * - 列显隐变化后补一次 el-table 布局重算，避免固定列错位
 */
import { saveListColumns } from '@/utils/listColumns'

// 需晚于 Element UI 表格内部的 debounced doLayout（50ms），等 DOM 与列宽稳定后再纠正
const RELAYOUT_DELAY = 120

const columnVisibilityMixin = {
  watch: {
    columns: {
      deep: true,
      handler(columns) {
        if (!Array.isArray(columns) || columns.length === 0) return
        if (!columns.every(item => item && typeof item === 'object' && 'key' in item && 'visible' in item)) return
        saveListColumns(columns.__cacheKey || this.$options.name, columns)
        this.scheduleColumnRelayout()
      }
    }
  },
  methods: {
    /**
     * 列显隐切换后重算当前页面所有 el-table 布局
     * 显隐列通过 v-if 增删列，Element UI 重新插入列时会立即触发 debounced doLayout，
     * 此刻新列宽度尚未计算，layout.headerHeight / 固定列位置可能记录到瞬时值，
     * 表现为固定列（如车架号）内容整体下移。DOM 稳定后补一次 doLayout 即可纠正。
     */
    scheduleColumnRelayout() {
      clearTimeout(this._columnRelayoutTimer)
      this._columnRelayoutTimer = setTimeout(() => {
        if (!this.$el || typeof this.$el.querySelectorAll !== 'function') return
        const tables = this.$el.querySelectorAll('.el-table')
        Array.prototype.forEach.call(tables, el => {
          const table = el.__vue__
          if (table && typeof table.doLayout === 'function') {
            table.doLayout()
          }
        })
      }, RELAYOUT_DELAY)
    }
  },
  beforeDestroy() {
    clearTimeout(this._columnRelayoutTimer)
  }
}

export default columnVisibilityMixin
