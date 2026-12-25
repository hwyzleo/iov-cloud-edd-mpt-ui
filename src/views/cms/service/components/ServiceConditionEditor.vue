<template>
  <div class="service-condition-editor">
    <div v-if="rules.length === 0" class="condition-empty">
      未配置条件：默认/兜底（无条件命中）。
    </div>
    <div v-for="(rule, index) in rules" :key="index" class="condition-rule">
      <div class="condition-row">
        <el-select
          :value="rule.dimension"
          :disabled="disabled"
          placeholder="条件维度"
          style="width: 200px"
          @change="changeDimension(index, $event)"
        >
          <el-option
            v-for="dim in dimensions"
            :key="dim.key"
            :label="dim.label"
            :value="dim.key"
          />
        </el-select>
        <el-select
          v-model="rule.operator"
          :disabled="disabled || !currentDimension(rule)"
          placeholder="运算符"
          style="width: 130px; margin-left: 6px"
          @change="emitChange"
        >
          <el-option
            v-for="operator in operatorsOf(rule)"
            :key="operator"
            :label="operatorLabel(operator)"
            :value="operator"
          />
        </el-select>
        <el-button
          v-if="!disabled"
          type="text"
          icon="el-icon-delete"
          style="margin-left: 6px; color: #f56c6c"
          @click="removeRule(index)"
        >移除</el-button>
      </div>
      <div class="condition-value-row">
        <template v-if="rule.operator === 'IN' || rule.operator === 'NOT_IN'">
          <el-select
            :value="rule.values"
            multiple
            filterable
            allow-create
            default-first-option
            :disabled="disabled"
            placeholder="请选择或输入取值"
            style="width: 100%"
            @change="changeMultiValue(index, $event)"
          >
            <el-option
              v-for="option in optionsOf(rule)"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </template>
        <template v-else>
          <el-select
            v-if="optionsOf(rule).length > 0"
            :value="rule.values[0] || ''"
            filterable
            :disabled="disabled"
            placeholder="请选择取值"
            style="width: 100%"
            @change="changeScalarValue(index, $event)"
          >
            <el-option
              v-for="option in optionsOf(rule)"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
          <el-input
            v-else
            :value="rule.values[0] || ''"
            :disabled="disabled"
            :placeholder="placeholderOf(rule)"
            style="width: 100%"
            @input="changeScalarValue(index, $event)"
          />
        </template>
      </div>
      <div v-if="dimensionHint(rule)" class="condition-hint">{{ dimensionHint(rule) }}</div>
    </div>
    <el-button
      v-if="!disabled"
      type="text"
      icon="el-icon-plus"
      @click="addRule"
    >添加条件</el-button>
    <div class="condition-meta">
      条件规则之间为 AND；维度为 canonical 枚举（APP_VERSION / CHANNEL / LOGIN / OWNER_BOUND /
      VEHICLE_MODEL / REGION_CODE / AB_BUCKET），运算符仅 EQ / NE / IN / NOT_IN（或 metadata.conditionOperators）。
      未配置条件即默认/兜底版本；服务端求值，手机响应只下发 visible，不下发 conditions。
    </div>
  </div>
</template>

<script>
import {
  CONDITION_OPERATOR_LABELS,
  allowedOperatorsForDimension,
  findDimension,
  canonicalDimensionKey,
  createEmptyConditionRule,
  normalizeConditions
} from '@/utils/cms/serviceConditions'

export default {
  name: 'ServiceConditionEditor',
  props: {
    value: {
      type: Array,
      default: () => []
    },
    metadata: {
      type: Object,
      default: () => ({})
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      rules: []
    }
  },
  computed: {
    dimensions() {
      return (this.metadata && this.metadata.conditionDimensions) || []
    }
  },
  watch: {
    value: {
      handler(value) {
        this.rules = normalizeConditions(value, this.metadata)
      },
      deep: true,
      immediate: true
    }
  },
  methods: {
    operatorLabel(operator) {
      return CONDITION_OPERATOR_LABELS[operator] || operator
    },
    currentDimension(rule) {
      return findDimension(this.metadata, rule && rule.dimension)
    },
    operatorsOf(rule) {
      const dim = this.currentDimension(rule)
      return allowedOperatorsForDimension(dim, this.metadata)
    },
    optionsOf(rule) {
      const dim = this.currentDimension(rule)
      return (dim && dim.options) || []
    },
    placeholderOf(rule) {
      const dim = this.currentDimension(rule)
      if (dim && dim.placeholder) return dim.placeholder
      const key = dim && dim.key
      if (key === 'APP_VERSION') return '字符串值，如 5.2.0'
      if (key === 'LOGIN' || key === 'OWNER_BOUND') return 'true / false'
      if (key === 'AB_BUCKET') return '0~' + (this.bucketUpperBound())
      if (key === 'REGION_CODE') return '省级行政区划码，如 310000'
      return '请输入字符串取值'
    },
    bucketUpperBound() {
      const count = Number(this.metadata && this.metadata.targetingBucketCount) || 100
      return count - 1
    },
    dimensionHint(rule) {
      const dim = this.currentDimension(rule)
      if (!dim) return ''
      const parts = []
      if (dim.description) parts.push(dim.description)
      const key = canonicalDimensionKey(rule && rule.dimension)
      if (key === 'REGION_CODE') {
        parts.push('需客户端显式授权上报受控 regionCode，取值必须在 metadata.regionCodes 白名单内')
      }
      if (key === 'AB_BUCKET') {
        parts.push('分桶值为 0~' + this.bucketUpperBound() + ' 的整数字符串，按账号/设备稳定哈希分桶')
      }
      if (key === 'LOGIN' || key === 'OWNER_BOUND') {
        parts.push('取值仅 true / false（字符串）')
      }
      if (key === 'APP_VERSION') {
        parts.push('APP_VERSION / CHANNEL / VEHICLE_MODEL 均为字符串取值')
      }
      if (key === 'VEHICLE_MODEL') {
        parts.push('字符串取值（可由 metadata options 提供候选）')
      }
      return parts.join(' · ')
    },
    changeDimension(index, value) {
      const dim = findDimension(this.metadata, value)
      const operators = allowedOperatorsForDimension(dim, this.metadata)
      const next = this.rules.slice()
      next[index] = {
        dimension: canonicalDimensionKey(value),
        operator: operators[0] || 'EQ',
        values: []
      }
      this.rules = next
      this.emitChange()
    },
    changeScalarValue(index, value) {
      const next = this.rules.slice()
      const rule = { ...next[index] }
      rule.values = [value === null || value === undefined ? '' : String(value)]
      next[index] = rule
      this.rules = next
      this.emitChange()
    },
    changeMultiValue(index, values) {
      const next = this.rules.slice()
      next[index] = { ...next[index], values: (values || []).map(item => String(item)) }
      this.rules = next
      this.emitChange()
    },
    addRule() {
      const next = this.rules.concat([createEmptyConditionRule(this.metadata)])
      this.rules = next
      this.emitChange()
    },
    removeRule(index) {
      const next = this.rules.slice()
      next.splice(index, 1)
      this.rules = next
      this.emitChange()
    },
    emitChange() {
      this.$emit('input', this.rules.map(rule => ({
        dimension: canonicalDimensionKey(rule.dimension),
        operator: String(rule.operator || '').trim().toUpperCase(),
        values: (rule.values || []).slice()
      })))
    }
  }
}
</script>

<style scoped>
.condition-empty {
  color: #909399;
  font-size: 12px;
  margin-bottom: 6px;
}
.condition-rule {
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  padding: 8px;
  margin-bottom: 8px;
  background: #fafafa;
}
.condition-row,
.condition-value-row {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}
.condition-hint,
.condition-meta {
  font-size: 11px;
  color: #909399;
  line-height: 1.6;
}
.condition-meta {
  margin-top: 6px;
}
</style>
