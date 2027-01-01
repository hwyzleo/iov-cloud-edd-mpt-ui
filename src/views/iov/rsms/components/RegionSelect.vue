<template>
  <div class="rsms-region-select" :class="{ 'is-compact': compact }">
    <template v-if="!manualMode">
      <div class="rsms-region-cascade">
        <el-select
          :value="provinceSelectValue"
          :placeholder="provincePlaceholder"
          :loading="provinceLoading"
          :disabled="disabled"
          filterable
          clearable
          popper-class="rsms-region-select-popper"
          class="rsms-region-cascade-item"
          @change="handleProvinceChange"
        >
          <el-option v-for="item in provinceSelectOptions" :key="item.code" :label="item.label" :value="item.code" />
        </el-select>
        <el-select
          :value="citySelectValue"
          :placeholder="cityPlaceholder"
          :loading="cityLoading"
          :disabled="disabled || !provinceCode"
          filterable
          clearable
          popper-class="rsms-region-select-popper"
          class="rsms-region-cascade-item"
          @change="handleCityChange"
        >
          <el-option v-for="item in citySelectOptions" :key="item.code" :label="item.label" :value="item.code" />
        </el-select>
        <el-select
          :value="countySelectValue"
          :placeholder="countyPlaceholder"
          :loading="countyLoading"
          :disabled="disabled || !cityCode"
          filterable
          clearable
          popper-class="rsms-region-select-popper"
          class="rsms-region-cascade-item"
          @change="handleCountyChange"
        >
          <el-option v-for="item in countySelectOptions" :key="item.code" :label="item.label" :value="item.code" />
        </el-select>
      </div>
      <div v-if="cascadeUnavailable" class="rsms-region-alert">
        <i class="el-icon-warning-outline" />
        <span>
          {{ unavailableMessage }}
          <template v-if="selectedValue">；当前值：{{ fallbackLabel }}</template>
        </span>
        <el-button type="text" size="mini" :loading="retrying" @click="retryCascade">{{ $t('rsms.common.retry') }}</el-button>
      </div>
      <div v-else-if="backfillIncomplete && selectedValue" class="rsms-region-hint">
        {{ fallbackHintPrefix }}{{ fallbackLabel }}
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
      <el-button type="text" size="mini" :disabled="disabled" @click="toggleManualMode">
        {{ manualMode ? '返回区划选择' : '手动输入 6 位代码' }}
      </el-button>
    </div>
  </div>
</template>

<script>
import { listRegionOptions } from '@/api/iov/rsms/region'
import {
  REGION_UNAVAILABLE_MESSAGE,
  REGION_FALLBACK_HINT_PREFIX,
  normalizeRegionCodeValue,
  buildRegionOptionItems,
  buildRegionOptionsParams,
  findRegionBackfillLevels,
  resolveRegionSelectionCode,
  matchRegionOptionByLevel,
  formatRegionCodeFallbackLabel,
  formatRegionManualHint,
  buildRegionSelectFallbackOptions,
  buildRegionSelectionPayload,
  resolveRegionUnavailableMessage,
  isRegionCascadeUnavailable
} from '@/utils/iov/rsmsRegion'

/**
 * IOV-RSMS 行政区划选择（省→市→区县三级联动，任意级别 emit 6 位 code）。
 * - 省 { level:'PROVINCE', limit:50 }；
 *   市 { level:'CITY', parentCode:<省 6 位码>, limit:50 }；
 *   县 { level:'COUNTY', parentCode:<市 6 位码>, limit:50 }；
 * - 三个 el-select 均可 filterable/clearable，直接使用后端 6 位 code，不再补齐；
 * - 选择任意级别分别 emit 该级 6 位码；清空市/区县回退到已选上级 6 位码或空；
 * - 编辑回填按 XX0000 省 / XXXX00 市 / 其他 6 位区县逐级匹配，未命中保留当前值并提示；
 * - 任一层失败/返回空展示友好提示 + 重试，并始终可切换手动输入 6 位代码（不阻塞表单）。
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
      default: '请选择省/市/区县'
    },
    disabled: {
      type: Boolean,
      default: false
    },
    compact: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      provinceOptions: [],
      cityOptions: [],
      countyOptions: [],
      provinceCode: '',
      cityCode: '',
      countyCode: '',
      provinceLoading: false,
      cityLoading: false,
      countyLoading: false,
      provinceFailed: false,
      provinceEmpty: false,
      cityFailed: false,
      cityEmpty: false,
      countyFailed: false,
      countyEmpty: false,
      manualMode: false,
      backfillIncomplete: false,
      lastEmittedCode: '',
      requestSeq: { PROVINCE: 0, CITY: 0, COUNTY: 0 },
      backfillSeq: 0
    }
  },
  computed: {
    selectedValue() {
      return normalizeRegionCodeValue(this.value)
    },
    fallbackLabel() {
      return formatRegionCodeFallbackLabel(this.selectedValue, this.regionName)
    },
    fallbackOptionLabel() {
      if (!this.selectedValue) return ''
      return '当前值：' + (this.fallbackLabel || this.selectedValue)
    },
    fallbackHintPrefix() {
      return REGION_FALLBACK_HINT_PREFIX
    },
    manualHint() {
      return formatRegionManualHint(this.selectedValue)
    },
    cascadeStates() {
      return {
        province: { loading: this.provinceLoading, failed: this.provinceFailed, empty: this.provinceEmpty },
        city: { loading: this.cityLoading, failed: this.cityFailed, empty: this.cityEmpty },
        county: { loading: this.countyLoading, failed: this.countyFailed, empty: this.countyEmpty },
        provinceCode: this.provinceCode,
        cityCode: this.cityCode
      }
    },
    cascadeUnavailable() {
      return isRegionCascadeUnavailable(this.cascadeStates)
    },
    unavailableMessage() {
      return resolveRegionUnavailableMessage(this.cascadeStates) || REGION_UNAVAILABLE_MESSAGE
    },
    retrying() {
      return this.provinceLoading || this.cityLoading || this.countyLoading
    },
    selectedEmittedCode() {
      return resolveRegionSelectionCode({
        province: this.provinceCode,
        city: this.cityCode,
        county: this.countyCode
      })
    },
    provincePlaceholder() {
      if (this.provinceLoading && this.provinceOptions.length === 0) {
        return this.compact ? '省' : '加载省份中...'
      }
      if (this.compact) {
        return this.placeholder && this.placeholder !== '请选择省/市/区县' ? this.placeholder : '省'
      }
      return this.placeholder || '请选择省'
    },
    cityPlaceholder() {
      if (!this.provinceCode) return this.compact ? '市' : '请先选择省'
      if (this.cityLoading && this.cityOptions.length === 0) return this.compact ? '市' : '加载城市中...'
      return this.compact ? '市' : '请选择市（可只选到市）'
    },
    countyPlaceholder() {
      if (!this.cityCode) return this.compact ? '区' : '请先选择市'
      if (this.countyLoading && this.countyOptions.length === 0) return this.compact ? '区' : '加载区县中...'
      return this.compact ? '区' : '请选择区县（可只选到市）'
    },
    provinceSelectValue() {
      if (this.provinceCode) return this.provinceCode
      if (this.backfillIncomplete && this.selectedValue) return this.selectedValue
      return ''
    },
    citySelectValue() {
      if (this.cityCode) return this.cityCode
      if (this.provinceCode && this.backfillIncomplete && this.selectedValue) return this.selectedValue
      return ''
    },
    countySelectValue() {
      if (this.countyCode) return this.countyCode
      if (this.cityCode && this.backfillIncomplete && this.selectedValue) return this.selectedValue
      return ''
    },
    provinceSelectOptions() {
      return buildRegionSelectFallbackOptions(this.provinceOptions, this.provinceSelectValue, this.fallbackOptionLabel)
    },
    citySelectOptions() {
      return buildRegionSelectFallbackOptions(this.cityOptions, this.citySelectValue, this.fallbackOptionLabel)
    },
    countySelectOptions() {
      return buildRegionSelectFallbackOptions(this.countyOptions, this.countySelectValue, this.fallbackOptionLabel)
    }
  },
  watch: {
    value(newVal) {
      const next = normalizeRegionCodeValue(newVal)
      if (this.manualMode && next === normalizeRegionCodeValue(this.lastEmittedCode)) return
      if (next === '') {
        this.manualMode = false
        this.resetChildState()
        if (this.provinceOptions.length === 0 && !this.provinceLoading && !this.provinceFailed) {
          this.loadProvinces()
        }
        return
      }
      if (next === this.selectedEmittedCode) return
      this.manualMode = false
      this.resetChildState()
      this.backfillFromCode(next)
    }
  },
  created() {
    this.initialize()
  },
  methods: {
    initialize() {
      this.manualMode = false
      this.loadProvinces().then(() => {
        if (this.selectedValue) {
          this.backfillFromCode(this.selectedValue)
        }
      })
    },
    fetchRegionOptions(level, parentCode) {
      const params = buildRegionOptionsParams(level, parentCode, '', 50)
      if (!params) {
        return Promise.resolve({ ok: false, skipped: true, stale: false, list: [] })
      }
      const seq = ++this.requestSeq[level]
      return listRegionOptions(params).then(response => {
        if (seq !== this.requestSeq[level]) {
          return { ok: false, stale: true, list: [] }
        }
        const payload = response && response.data !== undefined ? response.data : response
        return { ok: true, stale: false, list: buildRegionOptionItems(payload) }
      }).catch(() => {
        if (seq !== this.requestSeq[level]) {
          return { ok: false, stale: true, list: [] }
        }
        return { ok: false, stale: false, list: [] }
      })
    },
    loadProvinces() {
      this.provinceLoading = true
      this.provinceFailed = false
      this.provinceEmpty = false
      return this.fetchRegionOptions('PROVINCE', '').then(res => {
        if (res.stale) return res
        this.provinceLoading = false
        this.provinceOptions = res.ok ? (res.list || []) : []
        this.provinceFailed = !res.ok && !res.skipped
        this.provinceEmpty = res.ok && this.provinceOptions.length === 0
        return res
      })
    },
    loadCities(provinceCode) {
      const params = buildRegionOptionsParams('CITY', provinceCode, '', 50)
      this.cityFailed = false
      this.cityEmpty = false
      if (!params) {
        this.cityLoading = false
        this.cityOptions = []
        this.cityEmpty = true
        return Promise.resolve({ ok: true, skipped: true, stale: false, list: [] })
      }
      this.cityLoading = true
      return this.fetchRegionOptions('CITY', provinceCode).then(res => {
        if (res.stale) return res
        this.cityLoading = false
        this.cityOptions = res.ok ? (res.list || []) : []
        this.cityFailed = !res.ok && !res.skipped
        this.cityEmpty = res.ok && this.cityOptions.length === 0
        return res
      })
    },
    loadCounties(cityCode) {
      const params = buildRegionOptionsParams('COUNTY', cityCode, '', 50)
      this.countyFailed = false
      this.countyEmpty = false
      if (!params) {
        this.countyLoading = false
        this.countyOptions = []
        this.countyEmpty = true
        return Promise.resolve({ ok: true, skipped: true, stale: false, list: [] })
      }
      this.countyLoading = true
      return this.fetchRegionOptions('COUNTY', cityCode).then(res => {
        if (res.stale) return res
        this.countyLoading = false
        this.countyOptions = res.ok ? (res.list || []) : []
        this.countyFailed = !res.ok && !res.skipped
        this.countyEmpty = res.ok && this.countyOptions.length === 0
        return res
      })
    },
    resetChildState() {
      this.backfillSeq++
      this.requestSeq.CITY++
      this.requestSeq.COUNTY++
      this.provinceCode = ''
      this.cityCode = ''
      this.countyCode = ''
      this.cityOptions = []
      this.countyOptions = []
      this.cityFailed = false
      this.cityEmpty = false
      this.countyFailed = false
      this.countyEmpty = false
      this.cityLoading = false
      this.countyLoading = false
      this.backfillIncomplete = false
    },
    findOptionByCode(options, code) {
      const target = normalizeRegionCodeValue(code)
      if (!target) return null
      const list = Array.isArray(options) ? options : []
      return list.find(item => item && normalizeRegionCodeValue(item.code || item.value) === target) || null
    },
    replyEmittedCode(code, payload) {
      this.lastEmittedCode = code
      this.$emit('input', code)
      this.$emit('region-change', payload || null)
    },
    emitCurrentSelection() {
      const code = resolveRegionSelectionCode({
        province: this.provinceCode,
        city: this.cityCode,
        county: this.countyCode
      })
      if (!code) {
        this.replyEmittedCode('', null)
        return
      }
      let level = 'PROVINCE'
      let option = null
      if (this.countyCode) {
        level = 'COUNTY'
        option = this.findOptionByCode(this.countyOptions, this.countyCode)
      } else if (this.cityCode) {
        level = 'CITY'
        option = this.findOptionByCode(this.cityOptions, this.cityCode)
      } else {
        level = 'PROVINCE'
        option = this.findOptionByCode(this.provinceOptions, this.provinceCode)
      }
      const payload = buildRegionSelectionPayload(option, level, code)
      const emitted = payload ? payload.code : code
      this.replyEmittedCode(emitted, payload)
    },
    backfillFromCode(code) {
      const token = ++this.backfillSeq
      this.requestSeq.CITY++
      this.requestSeq.COUNTY++
      this.provinceCode = ''
      this.cityCode = ''
      this.countyCode = ''
      this.cityOptions = []
      this.countyOptions = []
      this.cityFailed = false
      this.cityEmpty = false
      this.countyFailed = false
      this.countyEmpty = false
      this.cityLoading = false
      this.countyLoading = false
      const raw = normalizeRegionCodeValue(code)
      if (!raw) {
        this.backfillIncomplete = false
        return Promise.resolve(null)
      }
      const levels = findRegionBackfillLevels(raw)
      if (!levels.valid) {
        this.backfillIncomplete = true
        return Promise.resolve(null)
      }
      this.backfillIncomplete = false
      const hasProvince = this.provinceOptions.length > 0 && !this.provinceFailed && !this.provinceEmpty
      const provincePromise = hasProvince ? Promise.resolve({ ok: true, list: this.provinceOptions }) : this.loadProvinces()
      return provincePromise.then(provinceRes => {
        if (token !== this.backfillSeq) return null
        const province = provinceRes && provinceRes.ok
          ? matchRegionOptionByLevel(this.provinceOptions, levels.provinceCode, 'PROVINCE')
          : null
        if (!province) {
          this.backfillIncomplete = true
          return null
        }
        this.provinceCode = normalizeRegionCodeValue(province.code || province.value)
        if (levels.level === 'PROVINCE') {
          this.backfillIncomplete = false
          this.loadCities(this.provinceCode)
          return null
        }
        return this.loadCities(this.provinceCode).then(cityRes => {
          if (token !== this.backfillSeq) return null
          const city = cityRes && cityRes.ok
            ? matchRegionOptionByLevel(this.cityOptions, levels.cityCode, 'CITY')
            : null
          if (!city) {
            this.backfillIncomplete = true
            return null
          }
          this.cityCode = normalizeRegionCodeValue(city.code || city.value)
          if (levels.level === 'CITY') {
            this.backfillIncomplete = false
            this.loadCounties(this.cityCode)
            return null
          }
          return this.loadCounties(this.cityCode).then(countyRes => {
            if (token !== this.backfillSeq) return null
            const county = countyRes && countyRes.ok
              ? matchRegionOptionByLevel(this.countyOptions, raw, 'COUNTY')
              : null
            if (!county) {
              this.backfillIncomplete = true
              return null
            }
            this.countyCode = normalizeRegionCodeValue(county.code || county.value)
            this.backfillIncomplete = false
            return null
          })
        })
      })
    },
    syncFromCurrentValue() {
      this.resetChildState()
      const current = this.selectedValue
      if (!current) {
        if (this.provinceOptions.length === 0 && !this.provinceLoading && !this.provinceFailed) {
          this.loadProvinces()
        }
        return
      }
      this.backfillFromCode(current)
    },
    handleProvinceChange(value) {
      const code = normalizeRegionCodeValue(value)
      this.backfillSeq++
      this.requestSeq.CITY++
      this.requestSeq.COUNTY++
      this.backfillIncomplete = false
      this.provinceCode = code
      this.cityCode = ''
      this.countyCode = ''
      this.cityOptions = []
      this.countyOptions = []
      this.cityFailed = false
      this.cityEmpty = false
      this.countyFailed = false
      this.countyEmpty = false
      this.cityLoading = false
      this.countyLoading = false
      if (!code) {
        this.replyEmittedCode('', null)
        return
      }
      this.emitCurrentSelection()
      this.loadCities(code)
    },
    handleCityChange(value) {
      const code = normalizeRegionCodeValue(value)
      this.backfillSeq++
      this.requestSeq.COUNTY++
      this.backfillIncomplete = false
      this.cityCode = code
      this.countyCode = ''
      this.countyOptions = []
      this.countyFailed = false
      this.countyEmpty = false
      this.countyLoading = false
      this.emitCurrentSelection()
      if (!code) return
      this.loadCounties(code)
    },
    handleCountyChange(value) {
      const code = normalizeRegionCodeValue(value)
      this.backfillSeq++
      this.backfillIncomplete = false
      this.countyCode = code
      this.emitCurrentSelection()
    },
    handleManualInput(value) {
      const raw = value === null || value === undefined ? '' : String(value)
      const normalized = normalizeRegionCodeValue(raw)
      this.lastEmittedCode = normalized
      this.backfillIncomplete = false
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
        this.syncFromCurrentValue()
        return
      }
      this.manualMode = true
    },
    retryCascade() {
      if (this.provinceFailed || this.provinceEmpty || this.provinceOptions.length === 0) {
        this.loadProvinces().then(() => {
          if (this.selectedValue) this.backfillFromCode(this.selectedValue)
        })
        return
      }
      if (this.selectedValue && this.backfillIncomplete && !this.provinceCode) {
        this.backfillFromCode(this.selectedValue)
        return
      }
      if (this.provinceCode && (this.cityFailed || this.cityEmpty || (this.cityOptions.length === 0 && !this.cityLoading))) {
        this.loadCities(this.provinceCode)
        return
      }
      if (this.cityCode && (this.countyFailed || this.countyEmpty || (this.countyOptions.length === 0 && !this.countyLoading))) {
        this.loadCounties(this.cityCode)
        return
      }
      if (this.selectedValue && this.backfillIncomplete) {
        this.backfillFromCode(this.selectedValue)
        return
      }
      this.loadProvinces()
    }
  }
}
</script>

<style scoped>
.rsms-region-select {
  width: 100%;
}

.rsms-region-cascade {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.rsms-region-cascade-item {
  flex: 1;
  min-width: 0;
}

.rsms-region-cascade-item + .rsms-region-cascade-item {
  margin-left: 8px;
}

.rsms-region-select.is-compact .rsms-region-cascade-item + .rsms-region-cascade-item {
  margin-left: 4px;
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

.rsms-region-select.is-compact .rsms-region-mode {
  line-height: 14px;
}
</style>

<style>
.rsms-region-select-popper {
  min-width: 260px !important;
}
</style>
