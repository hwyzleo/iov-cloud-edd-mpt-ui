<template>
  <div class="es-region-select">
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
      @input="handleSelectInput"
      @focus="handleFocus"
      @visible-change="handleVisibleChange"
    >
      <el-option v-for="item in selectOptions" :key="item.value" :label="item.label" :value="item.value">
        <span class="es-region-option">
          <el-tag v-if="item.level" :type="levelTagType(item.level)" size="mini" style="margin-right: 6px">{{ levelLabel(item.level) }}</el-tag>
          <span>{{ item.label }}</span>
        </span>
      </el-option>
    </el-select>
    <el-input
      v-else
      :value="selectedValue"
      :placeholder="effectivePlaceholder"
      :disabled="disabled"
      clearable
      maxlength="6"
      @input="handleManualInput"
    />
    <div v-if="showHint" class="es-region-hint">
      <i class="el-icon-warning-outline" />
      <span>{{ hintText }}</span>
    </div>
    <div v-if="!catalogUnavailable" class="es-region-manual-toggle">
      <el-button type="text" size="mini" @click="manualMode = !manualMode">{{ manualMode ? '返回区划搜索' : '手动输入行政区划代码' }}</el-button>
    </div>
  </div>
</template>

<script>
import {
  REGION_LEVEL_OPTIONS,
  REGION_SEARCH_DEBOUNCE,
  optionLabel,
  optionTag,
  normalizeQuery,
  normalizeRegionOptions,
  buildRegionSearchParams,
  buildRegionSelectOptions,
  applyRegionSelection
} from '../esMeta'
import { listRegionOptions } from '@/api/iov/es/region'

/**
 * 行政区划远程搜索下拉（站点新增/编辑复用，IOV-ES-DSN-CR-002 §2）。
 * - 远程搜索 GET /region/v1/options?keyword=&limit=，防抖 250ms，聚焦/打开加载默认首屏目录；
 * - 选中回填 adcode(=code) 与 regionName(=fullName)，清空同步清空二者（通过 input + region-change 事件）；
 * - 接口失败/目录为空时降级为手工输入 adcode 并提示，不阻断输入；
 * - 编辑回填：已有 adcode/regionName 不在选项列表时兜底显示 regionName（adcode）/adcode。
 */
export default {
  name: 'RegionSelect',
  props: {
    value: {
      type: [String, Number],
      default: ''
    },
    regionName: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: '请输入行政区划代码或名称搜索'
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
      loadFailed: false,
      catalogEmpty: false,
      noMatch: false,
      manualMode: false,
      requestSeq: 0,
      remoteTimer: null
    }
  },
  computed: {
    selectedValue() {
      if (this.value === null || this.value === undefined) {
        return ''
      }
      return String(this.value)
    },
    catalogUnavailable() {
      return this.loadFailed || this.catalogEmpty
    },
    useSelect() {
      return !this.catalogUnavailable && !this.manualMode
    },
    effectivePlaceholder() {
      if (this.catalogUnavailable) {
        return '请输入6位行政区划代码'
      }
      if (this.loading && this.options.length === 0) {
        return '加载行政区划中...'
      }
      return this.placeholder
    },
    selectOptions() {
      return buildRegionSelectOptions(this.options, this.selectedValue, this.regionName)
    },
    showHint() {
      return this.catalogUnavailable || this.noMatch
    },
    hintText() {
      if (this.catalogUnavailable) {
        return '行政区划数据暂不可用，可手动输入 6 位行政区划代码'
      }
      return '未找到匹配的行政区划，可更换关键词或清空后重试'
    }
  },
  created() {
    this.loadRegions('')
  },
  beforeDestroy() {
    if (this.remoteTimer) {
      clearTimeout(this.remoteTimer)
      this.remoteTimer = null
    }
  },
  methods: {
    levelLabel(level) {
      return optionLabel(REGION_LEVEL_OPTIONS, level)
    },
    levelTagType(level) {
      return optionTag(REGION_LEVEL_OPTIONS, level)
    },
    handleSelectInput(value) {
      const code = value === null || value === undefined ? '' : String(value).trim()
      this.$emit('input', code)
      if (!code) {
        this.$emit('region-change', null)
        return
      }
      const hit = this.options.find(item => String(item.value) === code)
      if (hit) {
        this.$emit('region-change', applyRegionSelection(hit))
      }
    },
    handleManualInput(value) {
      const code = value === null || value === undefined ? '' : String(value)
      this.$emit('input', code)
      if (code.trim() === '') {
        this.$emit('region-change', null)
      }
    },
    handleFocus() {
      if (this.options.length === 0 && !this.loading) {
        this.loadRegions('')
      }
    },
    handleVisibleChange(visible) {
      if (visible && this.options.length === 0 && !this.loading) {
        this.loadRegions('')
      }
    },
    remoteSearch(keyword) {
      if (this.remoteTimer) {
        clearTimeout(this.remoteTimer)
      }
      this.remoteTimer = setTimeout(() => {
        this.remoteTimer = null
        this.loadRegions(keyword)
      }, REGION_SEARCH_DEBOUNCE)
    },
    loadRegions(keyword) {
      const params = buildRegionSearchParams(keyword)
      const text = params.keyword
      const seq = ++this.requestSeq
      this.loading = true
      listRegionOptions(normalizeQuery(params)).then(response => {
        if (seq !== this.requestSeq) {
          return
        }
        const data = response && response.data
        this.options = normalizeRegionOptions(data)
        this.loadFailed = false
        if (text === '') {
          this.catalogEmpty = this.options.length === 0
          this.noMatch = false
        } else {
          this.noMatch = this.options.length === 0
          if (this.options.length > 0) {
            this.catalogEmpty = false
          }
        }
      }).catch(() => {
        if (seq !== this.requestSeq) {
          return
        }
        if (this.options.length === 0) {
          this.loadFailed = true
          this.catalogEmpty = true
        }
        this.noMatch = false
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
.es-region-select {
  width: 100%;
}

.es-region-option {
  display: inline-flex;
  align-items: center;
}

.es-region-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #b88230;
}

.es-region-manual-toggle {
  line-height: 18px;
}
</style>
