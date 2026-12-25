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
          style="width: 170px"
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
        <template v-if="rule.operator === 'BETWEEN'">
          <el-input
            :value="rule.values[0] || ''"
            :disabled="disabled"
            placeholder="下限"
            style="width: 130px"
            @input="changeBetween(index, 0, $event)"
          />
          <span class="value-sep">~</span>
          <el-input
            :value="rule.values[1] || ''"
            :disabled="disabled"
            placeholder="上限"
            style="width: 130px"
            @input="changeBetween(index, 1, $event)"
          />
        </template>
        <template v-else-if="rule.operator === 'IN' || rule.operator === 'NOT_IN'">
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
      条件规则之间为 AND；未配置条件即默认/兜底版本。服务端求值，手机响应只下发 visible，不下发 conditions。
    </div>
  </div>
</template>

<script>
import {
  CONDITION_OPERATOR_LABELS,
  defaultOperatorsForType,
  findDimension,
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
      if (dim && Array.isArray(dim.operators) && dim.operators.length) {
        return dim.operators
      }
      return defaultOperatorsForType(dim && dim.type)
    },
    optionsOf(rule) {
      const dim = this.currentDimension(rule)
      return (dim && dim.options) || []
    },
    placeholderOf(rule) {
      const dim = this.currentDimension(rule)
      if (dim && dim.placeholder) return dim.placeholder
      if (dim && dim.type === 'version') return '如 5.2.0'
      if (dim && dim.type === 'percent') return '0~100'
      return '请输入取值'
    },
    dimensionHint(rule) {
      const dim = this.currentDimension(rule)
      if (!dim) return ''
      const parts = []
      if (dim.description) parts.push(dim.description)
      if (dim.type === 'region' && rule.dimension === 'regionCode') {
        parts.push('需客户端显式授权上报受控省级行政区划码，未授权不上报；非法值丢弃')
      }
      if (dim.type === 'percent') {
        parts.push('按账号/设备稳定哈希分桶，示例：分桶小于 20 即 20% 灰度')
      }
      if (dim.type === 'version') {
        parts.push('版本比较按数字段逐段比较，如 5.2.0')
      }
      return parts.join(' · ')
    },
    changeDimension(index, value) {
      const dim = findDimension(this.metadata, value)
      const operators = dim && dim.operators && dim.operators.length
        ? dim.operators
        : defaultOperatorsForType(dim && dim.type)
      const next = this.rules.slice()
      next[index] = {
        dimension: value,
        operator: operators[0] || 'IN',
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
    changeBetween(index, position, value) {
      const next = this.rules.slice()
      const rule = { ...next[index] }
      const values = Array.isArray(rule.values) ? rule.values.slice() : []
      values[position] = value === null || value === undefined ? '' : String(value)
      rule.values = values
      next[index] = rule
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
        dimension: rule.dimension,
        operator: rule.operator,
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
.value-sep {
  margin: 0 6px;
  color: #909399;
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
