<template>
  <div class="es-region-select">
    <div v-if="useCascade" class="es-region-cascade">
      <el-select
        :value="provinceSelectValue"
        :placeholder="provincePlaceholder"
        :loading="provinceLoading"
        :disabled="disabled"
        filterable
        clearable
        class="es-region-cascade-item"
        @change="handleProvinceChange"
      >
        <el-option v-for="item in provinceSelectOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-select
        :value="citySelectValue"
        :placeholder="cityPlaceholder"
        :loading="cityLoading"
        :disabled="disabled || !provinceCode"
        filterable
        clearable
        class="es-region-cascade-item"
        @change="handleCityChange"
      >
        <el-option v-for="item in citySelectOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
      <el-select
        :value="countySelectValue"
        :placeholder="countyPlaceholder"
        :loading="countyLoading"
        :disabled="disabled || !cityCode"
        filterable
        clearable
        class="es-region-cascade-item"
        @change="handleCountyChange"
      >
        <el-option v-for="item in countySelectOptions" :key="item.value" :label="item.label" :value="item.value" />
      </el-select>
    </div>
    <el-input
      v-else
      :value="selectedValue"
      :placeholder="manualPlaceholder"
      :disabled="disabled"
      clearable
      maxlength="6"
      @input="handleManualInput"
    />
    <div v-if="showHint" class="es-region-hint">
      <i class="el-icon-warning-outline" />
      <span>{{ hintText }}</span>
    </div>
    <div class="es-region-manual-toggle">
      <el-button type="text" size="mini" @click="toggleManualMode">{{ manualActive ? '返回区划搜索' : '手动输入行政区划代码' }}</el-button>
    </div>
  </div>
</template>

<script>
import {
  REGION_UNAVAILABLE_MESSAGE,
  REGION_FALLBACK_HINT_PREFIX,
  normalizeRegionCode,
  normalizeRegionOptions,
  normalizeQuery,
  buildRegionOptionsParams,
  parseRegionAdcode,
  matchRegionOption,
  buildRegionSelectionPayload,
  buildRegionCascadeSelectOptions,
  formatRegionFallbackLabel,
  isRegionCascadeUnavailable,
  resolveRegionUnavailableMessage
} from '../esMeta'
import { listRegionOptions } from '@/api/iov/es/region'

/**
 * 行政区划省→市→区三级联动选择（站点新增/编辑复用，IOV-ES-DSN-CR-002 v0.3）。
 * - 省：level=PROVINCE&limit=50；市：level=CITY&parentCode=<2位省码>&limit=50；
 *   区县：level=COUNTY&parentCode=<4位市码>&limit=50；三个下拉均支持本地过滤；
 * - 仅选中区县（含无区县地市合成虚拟县节点）才 emit 6 位 adcode 与 regionName(fullName)；
 * - 切换上级清空下级并 emit 清空回填；编辑已有 adcode 时按前 2/4/6 位回填，未命中保留兜底不误清空；
 * - 任一层失败/为空提示并可切换手工输入 6 位 adcode（不阻断输入），清空同步清空 adcode+regionName。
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
      requestSeq: { PROVINCE: 0, CITY: 0, COUNTY: 0 },
      backfillSeq: 0
    }
  },
  computed: {
    selectedValue() {
      return normalizeRegionCode(this.value)
    },
    fallbackLabel() {
      return formatRegionFallbackLabel(this.selectedValue, this.regionName)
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
    manualActive() {
      return this.manualMode || this.cascadeUnavailable
    },
    useCascade() {
      return !this.manualActive
    },
    provincePlaceholder() {
      if (this.provinceLoading && this.provinceOptions.length === 0) {
        return '加载省份中...'
      }
      return this.placeholder || '请选择省'
    },
    cityPlaceholder() {
      if (!this.provinceCode) {
        return '请先选择省'
      }
      return this.cityLoading ? '加载城市中...' : '请选择市'
    },
    countyPlaceholder() {
      if (!this.cityCode) {
        return '请先选择市'
      }
      return this.countyLoading ? '加载区县中...' : '请选择区县'
    },
    manualPlaceholder() {
      return '请输入6位行政区划代码'
    },
    provinceSelectValue() {
      if (this.provinceCode) {
        return this.provinceCode
      }
      if (this.backfillIncomplete && this.selectedValue) {
        return this.selectedValue
      }
      return ''
    },
    provinceSelectOptions() {
      return buildRegionCascadeSelectOptions(this.provinceOptions, this.provinceSelectValue, this.fallbackLabel)
    },
    citySelectValue() {
      if (this.cityCode) {
        return this.cityCode
      }
      if (this.provinceCode && this.backfillIncomplete && this.selectedValue) {
        return this.selectedValue
      }
      return ''
    },
    citySelectOptions() {
      return buildRegionCascadeSelectOptions(this.cityOptions, this.citySelectValue, this.fallbackLabel)
    },
    countySelectValue() {
      if (this.countyCode) {
        return this.countyCode
      }
      if (this.cityCode && this.backfillIncomplete && this.selectedValue) {
        return this.selectedValue
      }
      return ''
    },
    countySelectOptions() {
      return buildRegionCascadeSelectOptions(this.countyOptions, this.countySelectValue, this.fallbackLabel)
    },
    hintText() {
      if (this.cascadeUnavailable) {
        if (this.selectedValue) {
          return this.unavailableMessage + '；当前：' + this.fallbackLabel
        }
        return this.unavailableMessage
      }
      if (this.backfillIncomplete && this.selectedValue) {
        return REGION_FALLBACK_HINT_PREFIX + this.fallbackLabel
      }
      return ''
    },
    showHint() {
      return this.hintText !== ''
    }
  },
  watch: {
    value(newVal) {
      const next = normalizeRegionCode(newVal)
      if (next === normalizeRegionCode(this.countyCode)) {
        return
      }
      if (next === '') {
        this.resetCascadeState()
        this.manualMode = false
        if (this.provinceOptions.length === 0 && !this.provinceLoading) {
          this.loadProvinces()
        }
        return
      }
      this.resetCascadeState()
      this.backfillFromAdcode(next)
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
          this.backfillFromAdcode(this.selectedValue)
        }
      })
    },
    fetchRegionOptions(level, parentCode) {
      const params = buildRegionOptionsParams(level, parentCode)
      if (!params) {
        return Promise.resolve({ ok: false, skipped: true, stale: false, list: [] })
      }
      const seq = ++this.requestSeq[level]
      return listRegionOptions(normalizeQuery(params)).then(response => {
        if (seq !== this.requestSeq[level]) {
          return { ok: false, stale: true, list: [] }
        }
        return { ok: true, stale: false, list: normalizeRegionOptions(response && response.data) }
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
      return this.fetchRegionOptions('PROVINCE').then(res => {
        if (res.stale) {
          return res
        }
        this.provinceLoading = false
        this.provinceOptions = res.list || []
        this.provinceFailed = !res.ok
        this.provinceEmpty = res.ok && this.provinceOptions.length === 0
        return res
      })
    },
    loadCities(provinceCode) {
      const params = buildRegionOptionsParams('CITY', provinceCode)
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
        if (res.stale) {
          return res
        }
        this.cityLoading = false
        this.cityOptions = res.list || []
        this.cityFailed = !res.ok
        this.cityEmpty = res.ok && this.cityOptions.length === 0
        return res
      })
    },
    loadCounties(cityCode) {
      const params = buildRegionOptionsParams('COUNTY', cityCode)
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
        if (res.stale) {
          return res
        }
        this.countyLoading = false
        this.countyOptions = res.list || []
        this.countyFailed = !res.ok
        this.countyEmpty = res.ok && this.countyOptions.length === 0
        return res
      })
    },
    resetCascadeState() {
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
    backfillFromAdcode(adcode) {
      const token = ++this.backfillSeq
      const raw = normalizeRegionCode(adcode)
      const parsed = parseRegionAdcode(raw)
      if (!parsed) {
        this.provinceCode = ''
        this.cityCode = ''
        this.countyCode = ''
        this.cityOptions = []
        this.countyOptions = []
        this.backfillIncomplete = Boolean(raw)
        return
      }
      this.backfillIncomplete = false
      const hasProvince = this.provinceOptions.length > 0 && !this.provinceFailed && !this.provinceEmpty
      const provincePromise = hasProvince ? Promise.resolve({ ok: true, list: this.provinceOptions }) : this.loadProvinces()
      provincePromise.then(provinceRes => {
        if (token !== this.backfillSeq) {
          return null
        }
        const province = provinceRes && provinceRes.ok
          ? matchRegionOption(this.provinceOptions, parsed.provinceCode, 'PROVINCE')
          : null
        if (!province) {
          this.provinceCode = ''
          this.cityCode = ''
          this.countyCode = ''
          this.cityOptions = []
          this.countyOptions = []
          this.backfillIncomplete = true
          return null
        }
        this.provinceCode = String(province.value)
        return this.loadCities(this.provinceCode).then(cityRes => {
          if (token !== this.backfillSeq) {
            return null
          }
          const city = cityRes && cityRes.ok
            ? matchRegionOption(this.cityOptions, parsed.cityCode, 'CITY')
            : null
          if (!city) {
            this.cityCode = ''
            this.countyCode = ''
            this.countyOptions = []
            this.backfillIncomplete = true
            return null
          }
          this.cityCode = String(city.value)
          return this.loadCounties(this.cityCode).then(countyRes => {
            if (token !== this.backfillSeq) {
              return null
            }
            const county = countyRes && countyRes.ok
              ? matchRegionOption(this.countyOptions, parsed.adcode, 'COUNTY')
              : null
            if (!county) {
              this.countyCode = ''
              this.backfillIncomplete = true
              return null
            }
            this.countyCode = String(county.value)
            this.backfillIncomplete = false
            return null
          })
        })
      })
    },
    emitRegionClear() {
      this.$emit('input', '')
      this.$emit('region-change', null)
    },
    handleProvinceChange(value) {
      const code = normalizeRegionCode(value)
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
      this.emitRegionClear()
      if (!code) {
        return
      }
      this.loadCities(code)
    },
    handleCityChange(value) {
      const code = normalizeRegionCode(value)
      this.backfillSeq++
      this.requestSeq.COUNTY++
      this.backfillIncomplete = false
      this.cityCode = code
      this.countyCode = ''
      this.countyOptions = []
      this.countyFailed = false
      this.countyEmpty = false
      this.countyLoading = false
      this.emitRegionClear()
      if (!code) {
        return
      }
      this.loadCounties(code)
    },
    handleCountyChange(value) {
      const code = normalizeRegionCode(value)
      this.backfillSeq++
      this.countyCode = code
      if (!code) {
        this.backfillIncomplete = false
        this.emitRegionClear()
        return
      }
      this.backfillIncomplete = false
      const hit = this.countyOptions.find(item => String(item.value) === code)
      const selection = hit
        ? buildRegionSelectionPayload(hit)
        : buildRegionSelectionPayload({
          code: code,
          name: this.regionName,
          fullName: this.regionName,
          level: 'COUNTY'
        })
      if (!selection) {
        this.emitRegionClear()
        return
      }
      this.$emit('input', selection.adcode)
      this.$emit('region-change', selection)
    },
    handleManualInput(value) {
      const raw = value === null || value === undefined ? '' : String(value)
      this.$emit('input', raw)
      if (raw.trim() === '') {
        this.countyCode = ''
        this.backfillIncomplete = false
        this.$emit('region-change', null)
        return
      }
      this.backfillIncomplete = false
    },
    toggleManualMode() {
      if (this.manualActive) {
        this.manualMode = false
        this.retryCascade()
        return
      }
      this.manualMode = true
    },
    retryCascade() {
      if (this.provinceOptions.length === 0 || this.provinceFailed || this.provinceEmpty) {
        this.loadProvinces().then(() => {
          if (this.selectedValue) {
            this.backfillFromAdcode(this.selectedValue)
          }
        })
        return
      }
      if (this.selectedValue) {
        this.backfillFromAdcode(this.selectedValue)
        return
      }
      if (this.provinceCode && (this.cityFailed || this.cityEmpty || this.cityOptions.length === 0)) {
        this.loadCities(this.provinceCode)
        return
      }
      if (this.cityCode && (this.countyFailed || this.countyEmpty || this.countyOptions.length === 0)) {
        this.loadCounties(this.cityCode)
      }
    }
  }
}
</script>

<style scoped>
.es-region-select {
  width: 100%;
}

.es-region-cascade {
  display: flex;
  align-items: center;
}

.es-region-cascade-item {
  flex: 1;
  min-width: 0;
}

.es-region-cascade-item + .es-region-cascade-item {
  margin-left: 8px;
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
