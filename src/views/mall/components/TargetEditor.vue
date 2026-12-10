<template>
  <div class="mall-target-editor">
    <el-form-item label="跳转类型">
      <el-select v-model="target.type" placeholder="请选择跳转类型" style="width: 100%" @change="handleTypeChange">
        <el-option
          v-for="type in targetTypes"
          :key="type"
          :label="targetTypeLabel(type)"
          :value="type"
        />
      </el-select>
    </el-form-item>

    <el-form-item v-if="target.type === 'PRODUCT'" label="目标商品">
      <el-select v-model="target.refId" filterable placeholder="请选择商品" style="width: 100%" @change="emit">
        <el-option
          v-for="product in products"
          :key="product.productId"
          :label="(product.title || product.productId) + ' · ' + (product.status || '')"
          :value="product.productId"
        />
      </el-select>
    </el-form-item>

    <el-form-item v-if="target.type === 'TOPIC'" label="目标专题">
      <el-select v-model="target.refId" filterable placeholder="请选择专题" style="width: 100%" @change="emit">
        <el-option
          v-for="topic in topics"
          :key="topic.topicId"
          :label="(topic.name || topic.topicId) + ' · ' + (topic.status || '')"
          :value="topic.topicId"
        />
      </el-select>
    </el-form-item>

    <el-form-item v-if="target.type === 'H5'" label="H5 地址">
      <el-input v-model="target.url" placeholder="必须为白名单 origin 的绝对 HTTPS 地址" @input="emit" />
    </el-form-item>

    <template v-if="target.type === 'NATIVE'">
      <el-form-item label="原生路由">
        <el-select v-model="target.routeCode" filterable placeholder="元数据下发的 routeCode" style="width: 100%" @change="emit">
          <el-option v-for="code in metadata.nativeRouteCodes || []" :key="code" :label="code" :value="code" />
        </el-select>
      </el-form-item>
      <el-form-item label="受控参数">
        <div v-for="(row, index) in paramRows" :key="index" class="param-row">
          <el-select v-model="row.key" filterable placeholder="参数键" style="width: 45%" @change="collectParams">
            <el-option v-for="key in metadata.nativeParamKeys || []" :key="key" :label="key" :value="key" />
          </el-select>
          <el-input v-model="row.value" placeholder="参数值" style="width: 45%; margin-left: 6px" @input="collectParams" />
          <el-button type="text" icon="el-icon-delete" @click="removeParam(index)" />
        </div>
        <el-button type="text" icon="el-icon-plus" @click="addParam">添加参数</el-button>
      </el-form-item>
    </template>
  </div>
</template>

<script>
export default {
  name: 'MallTargetEditor',
  props: {
    value: {
      type: Object,
      default: null
    },
    products: {
      type: Array,
      default: () => []
    },
    topics: {
      type: Array,
      default: () => []
    },
    metadata: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      target: this.emptyTarget(),
      paramRows: []
    }
  },
  computed: {
    targetTypes() {
      return this.metadata.targetTypes || ['PRODUCT', 'TOPIC', 'H5', 'NATIVE']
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
    emptyTarget() {
      return { type: '', refId: '', url: '', routeCode: '', params: '' }
    },
    syncFromValue(value) {
      if (!value || !value.type) {
        this.target = this.emptyTarget()
        this.paramRows = []
        return
      }
      const params = value.params || ''
      this.paramRows = []
      if (params && typeof params === 'string') {
        try {
          const parsed = JSON.parse(params)
          this.paramRows = Object.keys(parsed || {}).map(key => ({ key: key, value: parsed[key] }))
        } catch (error) {
          this.paramRows = []
        }
      }
      this.target = {
        type: value.type,
        refId: value.refId || '',
        url: value.url || '',
        routeCode: value.routeCode || '',
        params: params
      }
    },
    handleTypeChange() {
      this.target.refId = ''
      this.target.url = ''
      this.target.routeCode = ''
      this.target.params = ''
      this.paramRows = []
      this.emit()
    },
    addParam() {
      this.paramRows.push({ key: '', value: '' })
    },
    removeParam(index) {
      this.paramRows.splice(index, 1)
      this.collectParams()
    },
    collectParams() {
      const params = {}
      this.paramRows.forEach(row => {
        if (row.key) {
          params[row.key] = row.value
        }
      })
      this.target.params = Object.keys(params).length > 0 ? JSON.stringify(params) : ''
      this.emit()
    },
    emit() {
      this.$emit('input', {
        type: this.target.type,
        refId: this.target.refId,
        url: this.target.url,
        routeCode: this.target.routeCode,
        params: this.target.params
      })
    },
    targetTypeLabel(type) {
      const labels = { PRODUCT: '商品', TOPIC: '商品专题', H5: 'H5 页面', NATIVE: '原生路由' }
      return labels[type] || type
    }
  }
}
</script>

<style scoped>
.param-row {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}
</style>
