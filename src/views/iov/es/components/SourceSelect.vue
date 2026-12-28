<template>
  <div class="es-source-select">
    <el-select
      v-if="useSelect"
      :value="selectedValue"
      :placeholder="effectivePlaceholder"
      :loading="loading"
      filterable
      remote
      clearable
      :remote-method="remoteSearch"
      :disabled="disabled"
      style="width: 100%"
      @input="handleInput"
      @clear="handleClear"
    >
      <el-option v-for="item in selectOptions" :key="item.value" :label="item.label" :value="item.value">
        <span class="es-source-option">
          <el-tag v-if="item.sourceType" :type="sourceTagType(item.sourceType)" size="mini" style="margin-right: 6px">{{ sourceTypeLabel(item.sourceType) }}</el-tag>
          <span>{{ item.displayText || item.label }}</span>
        </span>
      </el-option>
    </el-select>
    <el-input
      v-else
      :value="selectedValue"
      :placeholder="effectivePlaceholder"
      :disabled="disabled"
      clearable
      @input="handleInput"
    />
  </div>
</template>

<script>
import {
  SOURCE_TYPE_OPTIONS,
  optionLabel,
  optionTag,
  normalizeQuery,
  normalizeSourceOptions,
  buildSourceSearchParams,
  hasPermission
} from '../esMeta'
import { listSource } from '@/api/iov/es/source'

/**
 * 来源下拉选择（站点搜索/站点表单/桩表单/枪表单复用）。
 * 权限 iov:es:source:list：无权限或加载失败时降级为可输入文本框并提示，不让页面报错卡死。
 * 远程搜索调用 GET /source/v1/list?keyword=&pageNum=1&pageSize=50。
 */
export default {
  name: 'SourceSelect',
  props: {
    value: {
      type: [String, Number],
      default: ''
    },
    placeholder: {
      type: String,
      default: '请选择来源'
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      options: [],
      loading: false,
      noPermission: false,
      loadFailed: false,
      requestSeq: 0,
      remoteTimer: null
    }
  },
  computed: {
    permissions() {
      return (this.$store && this.$store.getters && this.$store.getters.permissions) || []
    },
    canQuery() {
      return hasPermission(this.permissions, 'iov:es:source:list')
    },
    effectivePlaceholder() {
      if (this.noPermission) {
        return '无可选来源（无来源查看权限）'
      }
      if (this.loadFailed) {
        return '来源加载失败，可手动输入来源标识'
      }
      if (this.loading && this.options.length === 0) {
        return '加载来源中...'
      }
      return this.placeholder
    },
    useSelect() {
      return !this.noPermission && !this.loadFailed
    },
    selectedValue() {
      if (this.value === null || this.value === undefined) {
        return ''
      }
      return String(this.value)
    },
    selectOptions() {
      const options = this.options.slice()
      const current = this.selectedValue
      if (current && !options.some(item => item.value === current)) {
        options.unshift({
          value: current,
          label: current,
          displayText: current,
          sourceId: current,
          sourceName: '',
          sourceType: ''
        })
      }
      return options
    }
  },
  created() {
    if (!this.canQuery) {
      this.noPermission = true
      return
    }
    this.loadSources('')
  },
  beforeDestroy() {
    if (this.remoteTimer) {
      clearTimeout(this.remoteTimer)
      this.remoteTimer = null
    }
  },
  methods: {
    sourceTypeLabel(type) {
      return optionLabel(SOURCE_TYPE_OPTIONS, type)
    },
    sourceTagType(type) {
      return optionTag(SOURCE_TYPE_OPTIONS, type)
    },
    handleInput(value) {
      this.$emit('input', value === null || value === undefined ? '' : String(value))
    },
    handleClear() {
      this.$emit('input', '')
    },
    remoteSearch(keyword) {
      if (this.remoteTimer) {
        clearTimeout(this.remoteTimer)
      }
      this.remoteTimer = setTimeout(() => {
        this.remoteTimer = null
        this.loadSources(keyword)
      }, 250)
    },
    loadSources(keyword) {
      if (!this.canQuery) {
        this.noPermission = true
        return
      }
      const seq = ++this.requestSeq
      this.loading = true
      listSource(normalizeQuery(buildSourceSearchParams(keyword))).then(response => {
        if (seq !== this.requestSeq) {
          return
        }
        const data = (response && response.data) || {}
        const items = data.items || data.list || data.rows || []
        this.options = normalizeSourceOptions(items)
        this.loadFailed = false
      }).catch(() => {
        if (seq !== this.requestSeq) {
          return
        }
        if (this.options.length === 0) {
          this.loadFailed = true
        }
      }).finally(() => {
        if (seq === this.requestSeq) {
          this.loading = false
        }
      })
    }
  }
}
</script>

<style scoped>
.es-source-select {
  width: 100%;
}

.es-source-option {
  display: inline-flex;
  align-items: center;
}
</style>
