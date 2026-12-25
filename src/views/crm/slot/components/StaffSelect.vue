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
      label="门店员工加载失败，可直接输入销售顾问标识"
      value="__staff_load_failed__"
    />
  </el-select>
</template>

<script>
import { listDealershipStaff } from '@/api/org/dealership/staff'
import { buildStaffSelectOptions } from '@/utils/crm/testDrive'

export default {
  name: 'StaffSelect',
  props: {
    value: {
      type: [String, Number],
      default: ''
    },
    dealershipCode: {
      type: String,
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
      default: '请选择销售顾问'
    }
  },
  data() {
    return {
      staffList: [],
      loading: false,
      loadFailed: false,
      loadSeq: 0
    }
  },
  computed: {
    currentValue() {
      if (this.value === null || this.value === undefined) return ''
      return String(this.value)
    },
    options() {
      return buildStaffSelectOptions(this.staffList, this.currentValue)
    }
  },
  watch: {
    dealershipCode() {
      this.loadStaff()
    }
  },
  created() {
    this.loadStaff()
  },
  methods: {
    async loadStaff() {
      const seq = ++this.loadSeq
      const code = (this.dealershipCode || '').trim()
      this.loadFailed = false
      if (!code) {
        this.staffList = []
        this.loading = false
        return
      }
      this.loading = true
      try {
        const res = await listDealershipStaff({
          dealershipCode: code,
          pageNum: 1,
          pageSize: 500
        })
        if (seq !== this.loadSeq) return
        const data = res && res.data !== undefined ? res.data : res
        const list = Array.isArray(data) ? data : ((data && data.items) || [])
        this.staffList = Array.isArray(list) ? list : []
      } catch (err) {
        if (seq !== this.loadSeq) return
        // 加载失败静默降级：不阻塞表单，allow-create 仍可手工输入销售顾问标识
        this.staffList = []
        this.loadFailed = true
      } finally {
        if (seq === this.loadSeq) this.loading = false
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
