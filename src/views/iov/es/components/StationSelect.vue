<template>
  <div class="es-station-select">
    <el-select
      :value="selectedValue"
      :placeholder="effectivePlaceholder"
      :loading="loading"
      :disabled="disabled || !canQuery || loadFailed"
      filterable
      remote
      clearable
      :remote-method="remoteSearch"
      style="width: 100%"
      @input="handleInput"
    >
      <el-option v-for="item in selectOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
    </el-select>
  </div>
</template>

<script>
import {
  normalizeQuery,
  normalizeStationOptions,
  buildStationSearchParams,
  hasPermission
} from '../esMeta'
import { listStation } from '@/api/iov/es/station'

/**
 * 站点下拉选择（枪状态筛选/新增枪所属站点复用）。
 * 权限 iov:es:station:list：无权限或加载失败时下拉为空并给出提示，不发起请求、不报错。
 * 远程搜索调用 GET /station/v1/list?nameKeyword=&pageNum=1&pageSize=50。
 */
export default {
  name: 'StationSelect',
  props: {
    value: {
      type: [String, Number],
      default: ''
    },
    placeholder: {
      type: String,
      default: '请选择所属站点'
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
      return hasPermission(this.permissions, 'iov:es:station:list')
    },
    effectivePlaceholder() {
      if (this.noPermission) {
        return '无可选站点（无站点查看权限）'
      }
      if (this.loadFailed) {
        return '站点加载失败'
      }
      if (this.loading && this.options.length === 0) {
        return '加载站点中...'
      }
      return this.placeholder
    },
    selectedValue() {
      if (this.value === null || this.value === undefined) {
        return ''
      }
      return this.value
    },
    selectOptions() {
      const options = this.options.slice()
      const current = this.selectedValue
      if (current !== '' && !options.some(item => String(item.value) === String(current))) {
        options.unshift({
          value: current,
          label: String(current),
          stationId: current,
          stationName: '',
          stationCode: ''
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
    this.loadStations('')
  },
  beforeDestroy() {
    if (this.remoteTimer) {
      clearTimeout(this.remoteTimer)
      this.remoteTimer = null
    }
  },
  methods: {
    handleInput(value) {
      this.$emit('input', value === null || value === undefined ? '' : value)
    },
    remoteSearch(keyword) {
      if (this.remoteTimer) {
        clearTimeout(this.remoteTimer)
      }
      this.remoteTimer = setTimeout(() => {
        this.remoteTimer = null
        this.loadStations(keyword)
      }, 250)
    },
    loadStations(keyword) {
      if (!this.canQuery) {
        this.noPermission = true
        return
      }
      const seq = ++this.requestSeq
      this.loading = true
      listStation(normalizeQuery(buildStationSearchParams(keyword))).then(response => {
        if (seq !== this.requestSeq) {
          return
        }
        const data = (response && response.data) || {}
        const items = data.items || data.list || data.rows || []
        this.options = normalizeStationOptions(items)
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
.es-station-select {
  width: 100%;
}
</style>
