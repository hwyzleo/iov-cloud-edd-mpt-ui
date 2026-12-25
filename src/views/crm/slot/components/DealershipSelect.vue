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
      label="门店列表加载失败，可直接输入门店编码"
      value="__dealership_load_failed__"
    />
  </el-select>
</template>

<script>
import { listCrmMetaDealerships } from '@/api/crm'
import { buildDealershipSelectOptions } from '@/utils/crm/testDrive'

export default {
  name: 'DealershipSelect',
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
      default: '请选择门店'
    }
  },
  data() {
    return {
      dealerships: [],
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
      return buildDealershipSelectOptions(this.dealerships, this.currentValue)
    }
  },
  created() {
    this.loadDealerships()
  },
  methods: {
    async loadDealerships() {
      if (this.loading) return
      this.loading = true
      this.loadFailed = false
      try {
        const res = await listCrmMetaDealerships()
        const data = res && res.data !== undefined ? res.data : res
        const list = Array.isArray(data) ? data : ((data && data.items) || [])
        this.dealerships = Array.isArray(list) ? list : []
      } catch (err) {
        // 加载失败静默降级：不阻塞表单，allow-create 仍可手工输入门店编码
        this.dealerships = []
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
