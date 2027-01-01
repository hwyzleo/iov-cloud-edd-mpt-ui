<template>
  <div class="rsms-region-search-select">
    <template v-if="!manualMode">
      <el-select
        :value="selectedValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :loading="loading"
        filterable
        remote
        clearable
        :remote-method="handleSearch"
        style="width: 100%"
        @change="handleChange"
      >
        <el-option v-for="item in selectOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <div v-if="failed" class="rsms-region-alert">
        <i class="el-icon-warning-outline" />
        <span>{{ unavailableMessage }}</span>
        <el-button type="text" size="mini" :loading="loading" @click="retry">{{ $t('rsms.common.retry') }}</el-button>
      </div>
      <div v-else-if="fallbackActive" class="rsms-region-hint">
        当前值不在候选中，已保留：{{ selectedValue }}
      </div>
    </template>
    <template v-else>
      <el-input
        :value="selectedValue"
        placeholder="请输入 6 位行政区划代码"
        :disabled="disabled"
        maxlength="6"
        clearable
        @input="handleManualInput"
      />
      <div v-if="manualHint" class="rsms-region-hint">
        {{ manualHint }}
      </div>
    </template>
    <div class="rsms-region-mode">
      <el-button type="text" size="mini" @click="toggleManualMode">
        {{ manualMode ? '返回区划搜索' : '手动输入 6 位代码' }}
      </el-button>
    </div>
  </div>
</template>

<script>
import { listRegionOptions } from '@/api/iov/es/region'
import { normalizeQuery } from '@/views/iov/es/esMeta'
import {
  REGION_UNAVAILABLE_MESSAGE,
  normalizeRegionCodeValue,
  normalizeRegionEmitCode,
  buildRegionOptionItems,
  buildRegionSearchQuery,
  buildRegionSelectFallbackOptions,
  buildRegionSelectionPayload,
  formatRegionManualHint
} from '@/utils/iov/rsmsRegion'

/**
 * 上报车辆查询行政区划选择（单下拉远程搜索，任意层级 6 位码）。
 * - listRegionOptions({ keyword, limit: 50 }) 不传 level：空关键字按 code 升序返回全层级前 50 条；
 * - API 2/4/6 位 code 统一规范为 6 位选项值/展示（保留 name/fullName）；
 * - 选择后 emit 6 位 code，清空 emit ''；当前值不在候选中时兜底显示 code 不丢值；
 * - 加载失败提示并可重试，同时可切换手工输入 6 位代码（不阻塞查询/重置）。
 */
export default {
  name: 'RegionCodeSearchSelect',
  props: {
    value: {
      type: [String, Number],
      default: ''
    },
    placeholder: {
      type: String,
      default: '搜索省/市/区县名称或代码'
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
      failed: false,
      manualMode: false,
      keyword: '',
      requestSeq: 0,
      lastEmittedCode: ''
    }
  },
  computed: {
    selectedValue() {
      return normalizeRegionCodeValue(this.value)
    },
    unavailableMessage() {
      return REGION_UNAVAILABLE_MESSAGE
    },
    manualHint() {
      return formatRegionManualHint(this.selectedValue)
    },
    selectOptions() {
      return buildRegionSelectFallbackOptions(this.options, this.selectedValue, '')
    },
    fallbackActive() {
      const current = this.selectedValue
      if (!current || this.loading || this.failed) {
        return false
      }
      return !this.options.some(item => {
        return item && normalizeRegionCodeValue(item.value || item.code) === current
      })
    }
  },
  watch: {
    value(newVal) {
      const next = normalizeRegionCodeValue(newVal)
      if (next === normalizeRegionCodeValue(this.lastEmittedCode)) {
        return
      }
      if (next === '') {
        this.lastEmittedCode = ''
        this.manualMode = false
        return
      }
      if (this.options.length === 0 && !this.loading && !this.failed) {
        this.loadOptions(this.keyword)
      }
    }
  },
  created() {
    this.loadOptions('')
  },
  methods: {
    loadOptions(keyword) {
      const seq = ++this.requestSeq
      const text = keyword === null || keyword === undefined ? '' : String(keyword)
      this.keyword = text
      this.loading = true
      this.failed = false
      return listRegionOptions(normalizeQuery(buildRegionSearchQuery(text, 50))).then(response => {
        if (seq !== this.requestSeq) {
          return
        }
        const payload = response && response.data !== undefined ? response.data : response
        this.options = buildRegionOptionItems(payload)
        this.loading = false
      }).catch(() => {
        if (seq !== this.requestSeq) {
          return
        }
        this.options = []
        this.failed = true
        this.loading = false
      })
    },
    handleSearch(query) {
      this.loadOptions(query)
    },
    retry() {
      this.loadOptions(this.keyword)
    },
    handleChange(value) {
      const raw = normalizeRegionCodeValue(value)
      if (!raw) {
        this.lastEmittedCode = ''
        this.$emit('input', '')
        this.$emit('region-change', null)
        return
      }
      const hit = this.options.find(item => item && normalizeRegionCodeValue(item.value || item.code) === raw) || null
      const payload = buildRegionSelectionPayload(hit, hit ? hit.level : '', raw)
      const emitted = payload ? payload.code : normalizeRegionEmitCode(raw)
      this.lastEmittedCode = emitted
      this.$emit('input', emitted)
      this.$emit('region-change', payload)
    },
    handleManualInput(value) {
      const raw = value === null || value === undefined ? '' : String(value)
      const normalized = normalizeRegionCodeValue(raw)
      this.lastEmittedCode = normalized
      this.$emit('input', raw)
      if (!normalized) {
        this.$emit('region-change', null)
        return
      }
      const payload = buildRegionSelectionPayload(null, '', normalized)
      this.$emit('region-change', payload)
    },
    toggleManualMode() {
      if (this.manualMode) {
        this.manualMode = false
        if (this.failed || this.options.length === 0) {
          this.loadOptions(this.keyword)
        }
        return
      }
      this.manualMode = true
    }
  }
}
</script>

<style scoped>
.rsms-region-search-select {
  width: 100%;
}

.rsms-region-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #b88230;
}

.rsms-region-alert {
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #b88230;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.rsms-region-mode {
  line-height: 18px;
  text-align: right;
}
</style>
