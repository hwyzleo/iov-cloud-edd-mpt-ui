<template>
  <el-select
    :value="currentValue"
    :disabled="disabled"
    :clearable="clearable"
    filterable
    :allow-create="allowCreate"
    :default-first-option="allowCreate"
    :loading="loading"
    :placeholder="placeholder"
    :style="{ width: width }"
    @input="handleInput"
    @change="handleChange"
  >
    <el-option
      v-for="item in options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    />
    <el-option
      v-if="loadFailed && allowCreate"
      disabled
      label="车系列表加载失败，可直接输入车系编码"
      value="__series_load_failed__"
    />
  </el-select>
</template>

<script>
import { listCrmMetaSeries } from '@/api/crm'
import { buildSeriesSelectOptions } from '@/utils/crm/testDrive'

export default {
  name: 'SeriesSelect',
  props: {
    value: {
      type: [String, Number],
      default: ''
    },
    disabled: {
      type: Boolean,
      default: false
    },
    clearable: {
      type: Boolean,
      default: true
    },
    allowCreate: {
      type: Boolean,
      default: false
    },
    width: {
      type: String,
      default: '100%'
    },
    placeholder: {
      type: String,
      default: '请选择车系'
    }
  },
  data() {
    return {
      seriesList: [],
      loading: false,
      loadFailed: false
    }
  },
  computed: {
    currentValue() {
      if (this.value === null || this.value === undefined) return ''
      return String(this.value)
    },
    options() {
      return buildSeriesSelectOptions(this.seriesList, this.currentValue)
    }
  },
  created() {
    this.loadSeries()
  },
  methods: {
    async loadSeries() {
      if (this.loading) return
      this.loading = true
      this.loadFailed = false
      try {
        const res = await listCrmMetaSeries()
        const data = res && res.data !== undefined ? res.data : res
        const list = Array.isArray(data) ? data : ((data && data.items) || [])
        this.seriesList = Array.isArray(list) ? list : []
      } catch (err) {
        // 加载失败静默降级：不阻塞表单，allow-create 仍可手工输入车系编码
        this.seriesList = []
        this.loadFailed = true
      } finally {
        this.loading = false
      }
    },
    handleInput(val) {
      this.$emit('input', val)
    },
    handleChange(val) {
      this.$emit('change', val)
    }
  }
}
</script>
