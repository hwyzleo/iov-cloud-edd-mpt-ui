<template>
  <div class="service-target-editor">
    <el-form-item :label="label">
      <el-select
        v-model="target.type"
        style="width: 100%"
        :disabled="disabled"
        @change="handleTypeChange"
      >
        <el-option
          v-for="type in resolvedTargetTypes"
          :key="type"
          :label="targetTypeLabel(type)"
          :value="type"
        />
      </el-select>
    </el-form-item>

    <template v-if="target.type === 'H5'">
      <el-form-item label="H5 地址">
        <el-input
          v-model="target.url"
          :disabled="disabled"
          placeholder="必须为 HTTPS 白名单 origin 的绝对地址"
          @input="emit"
        />
      </el-form-item>
    </template>

    <template v-if="target.type === 'NATIVE'">
      <el-form-item label="原生路由">
        <el-select
          v-model="target.routeCode"
          filterable
          :disabled="disabled"
          placeholder="metadata 下发的 routeCode"
          style="width: 100%"
          @change="handleRouteChange"
        >
          <el-option
            v-for="code in routeCodes"
            :key="code"
            :label="code"
            :value="code"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="受控参数">
        <div v-for="(row, index) in paramRows" :key="index" class="param-row">
          <el-select
            v-if="paramOptions.length > 0"
            v-model="row.key"
            filterable
            :disabled="disabled"
            placeholder="参数键"
            style="width: 45%"
            @change="emit"
          >
            <el-option v-for="key in paramOptions" :key="key" :label="key" :value="key" />
          </el-select>
          <el-input
            v-else
            v-model="row.key"
            :disabled="disabled"
            placeholder="参数键"
            style="width: 45%"
            @input="emit"
          />
          <el-input
            v-model="row.value"
            :disabled="disabled"
            placeholder="参数值"
            style="width: 45%; margin-left: 6px"
            @input="emit"
          />
          <el-button
            type="text"
            icon="el-icon-delete"
            :disabled="disabled"
            @click="removeParam(index)"
          />
        </div>
        <el-button
          v-if="!disabled"
          type="text"
          icon="el-icon-plus"
          @click="addParam"
        >添加参数</el-button>
        <span v-if="paramOptions.length > 0" class="param-hint">
          可选参数键：{{ paramOptions.join(' / ') }}
        </span>
      </el-form-item>
    </template>

    <el-form-item v-if="target.type === 'NONE'" :label="label">
      <span class="target-tip">{{ noneHint }}</span>
    </el-form-item>
  </div>
</template>

<script>
import {
  normalizeTarget,
  targetTypeLabel
} from '@/utils/cms/servicePage'
import { targetTypeLabel as resolveTargetTypeLabel } from '@/utils/cms/serviceMetadata'

export default {
  name: 'ServiceTargetEditor',
  props: {
    value: {
      type: Object,
      default: null
    },
    metadata: {
      type: Object,
      default: () => ({})
    },
    disabled: {
      type: Boolean,
      default: false
    },
    label: {
      type: String,
      default: '跳转目标'
    },
    noneHint: {
      type: String,
      default: '无跳转（仅展示入口项，不触发页面跳转）。'
    },
    targetTypes: {
      type: Array,
      default: null
    }
  },
  data() {
    return {
      target: normalizeTarget(this.value),
      paramRows: []
    }
  },
  computed: {
    resolvedTargetTypes() {
      if (Array.isArray(this.targetTypes) && this.targetTypes.length > 0) {
        return this.targetTypes
      }
      const types = this.metadata.targetTypes
      return Array.isArray(types) && types.length ? types : ['NATIVE', 'H5', 'NONE']
    },
    routeCodes() {
      const codes = this.metadata.nativeRouteCodes || []
      if (codes.length) return codes
      return this.target.routeCode ? [this.target.routeCode] : []
    },
    paramOptions() {
      if (this.target.type !== 'NATIVE') return []
      const routes = this.metadata.nativeRoutes || []
      const route = routes.find(item => item.code === this.target.routeCode)
      if (route && Array.isArray(route.paramKeys)) {
        return route.paramKeys.slice()
      }
      return (this.metadata.nativeParamKeys || []).slice()
    }
  },
  watch: {
    value: {
      handler(value) {
        this.syncFromValue(value)
      },
      deep: true,
      immediate: true
    }
  },
  methods: {
    targetTypeLabel(type) {
      return resolveTargetTypeLabel(type) || targetTypeLabel(type)
    },
    syncFromValue(value) {
      // 不在控件层静默纠正非法类型/字段，保留原值供即时校验提示
      const normalized = normalizeTarget(value)
      this.target = normalized
      const params = this.target.type === 'NATIVE' ? (this.target.params || {}) : {}
      this.paramRows = Object.keys(params).map(key => ({ key: key, value: params[key] }))
    },
    handleTypeChange() {
      if (this.target.type === 'H5') {
        this.target = { type: 'H5', url: '' }
      } else if (this.target.type === 'NATIVE') {
        this.target = { type: 'NATIVE', routeCode: '', params: {}}
      } else {
        this.target = { type: 'NONE' }
      }
      this.paramRows = []
      this.emit()
    },
    handleRouteChange() {
      const allowed = this.paramOptions
      if (allowed.length > 0) {
        this.paramRows = this.paramRows.filter(row => !row.key || allowed.includes(row.key))
      }
      this.emit()
    },
    addParam() {
      this.paramRows.push({ key: this.paramOptions[0] || '', value: '' })
      this.emit()
    },
    removeParam(index) {
      this.paramRows.splice(index, 1)
      this.emit()
    },
    collectParams() {
      const params = {}
      this.paramRows.forEach(row => {
        const key = (row.key || '').trim()
        if (key) {
          params[key] = row.value === null || row.value === undefined ? '' : String(row.value)
        }
      })
      return params
    },
    emit() {
      if (!this.target || !this.target.type || this.target.type === 'NONE') {
        this.$emit('input', { type: 'NONE' })
        return
      }
      if (this.target.type === 'H5') {
        this.$emit('input', { type: 'H5', url: this.target.url || '' })
        return
      }
      if (this.target.type === 'NATIVE') {
        this.$emit('input', {
          type: 'NATIVE',
          routeCode: this.target.routeCode || '',
          params: this.collectParams()
        })
        return
      }
      this.$emit('input', { type: this.target.type })
    }
  }
}
</script>

<style scoped>
.target-tip,
.param-hint {
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}
.param-row {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}
</style>
