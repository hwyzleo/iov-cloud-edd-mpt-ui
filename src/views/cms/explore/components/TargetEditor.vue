<template>
  <div class="explore-target-editor">
    <el-form-item label="跳转类型">
      <el-select
        v-model="target.type"
        :clearable="optional && !selfDetail"
        placeholder="请选择跳转类型"
        style="width: 100%"
        @change="handleTypeChange"
      >
        <el-option
          v-for="type in targetTypes"
          :key="type"
          :label="targetTypeLabel(type)"
          :value="type"
        />
      </el-select>
    </el-form-item>

    <template v-if="target.type === 'ARTICLE'">
      <el-form-item label="目标文章修订">
        <el-select v-model="articleKey" filterable placeholder="仅已发布文章" style="width: 100%" @change="handleArticleChange">
          <el-option
            v-for="article in articles"
            :key="article.articleId + '::' + article.revisionId"
            :label="(article.title || article.articleId) + ' · 修订#' + (article.revisionNo || '-')"
            :value="article.articleId + '::' + article.revisionId"
          />
        </el-select>
      </el-form-item>
    </template>

    <template v-if="target.type === 'CARD'">
      <el-form-item label="目标卡片修订">
        <el-select v-model="cardKey" filterable placeholder="仅已发布卡片" style="width: 100%" @change="handleCardChange">
          <el-option
            v-for="card in cards"
            :key="card.cardId + '::' + card.revisionId"
            :label="(card.name || card.cardId) + ' · 修订#' + (card.revisionNo || '-')"
            :value="card.cardId + '::' + card.revisionId"
          />
        </el-select>
      </el-form-item>
    </template>

    <template v-if="target.type === 'ACTIVITY'">
      <el-form-item label="目标活动">
        <el-select
          v-model="activityKey"
          filterable
          placeholder="仅已发布且未下线的活动"
          style="width: 100%"
          @change="handleActivityChange"
        >
          <el-option
            v-for="activity in activities"
            :key="activity.activityId"
            :label="(activity.title || activity.activityId) + ' · ' + (activity.regionText || '-')"
            :value="activity.activityId"
          />
        </el-select>
      </el-form-item>
    </template>

    <el-form-item v-if="target.type === 'SELF' || target.type === 'CARD_DETAIL'" label="卡片详情">
      <span class="card-detail-tip">
        卡片点击后打开本卡片详情页（封面/图集 + 名称 + 摘要 + 文章列表），无需选择目标卡片。
      </span>
    </el-form-item>

    <template v-if="target.type === 'H5'">
      <el-form-item label="H5 地址">
        <el-input v-model="target.url" placeholder="必须为白名单 origin 的绝对 HTTPS 地址" />
      </el-form-item>
    </template>

    <template v-if="target.type === 'NATIVE'">
      <el-form-item label="原生路由">
        <el-select v-model="target.routeCode" filterable placeholder="元数据下发的 routeCode" style="width: 100%">
          <el-option v-for="code in metadata.nativeRouteCodes || []" :key="code" :label="code" :value="code" />
        </el-select>
      </el-form-item>
      <el-form-item label="受控参数">
        <div v-for="(row, index) in paramRows" :key="index" class="param-row">
          <el-select v-model="row.key" filterable placeholder="参数键" style="width: 45%">
            <el-option v-for="key in metadata.nativeParamKeys || []" :key="key" :label="key" :value="key" />
          </el-select>
          <el-input v-model="row.value" placeholder="参数值" style="width: 45%; margin-left: 6px" />
          <el-button type="text" icon="el-icon-delete" @click="removeParam(index)" />
        </div>
        <el-button type="text" icon="el-icon-plus" @click="addParam">添加参数</el-button>
      </el-form-item>
    </template>
  </div>
</template>

<script>
export default {
  name: 'ExploreTargetEditor',
  props: {
    value: {
      type: Object,
      default: null
    },
    articles: {
      type: Array,
      default: () => []
    },
    cards: {
      type: Array,
      default: () => []
    },
    activities: {
      type: Array,
      default: () => []
    },
    metadata: {
      type: Object,
      default: () => ({})
    },
    optional: {
      type: Boolean,
      default: false
    },
    /**
     * 卡片编辑模式：提供「本卡片详情」选项，提交时 target 为空
     */
    selfDetail: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      target: this.emptyTarget(),
      articleKey: '',
      cardKey: '',
      activityKey: '',
      paramRows: []
    }
  },
  computed: {
    targetTypes() {
      // 仅可配置目标：排除服务端只读生成的 POST / GROUP（MKT-CMS-DSN-CR-007 §20.2）
      const types = this.metadata.configurableTargetTypes ||
        this.metadata.targetTypes ||
        ['ARTICLE', 'CARD', 'ACTIVITY', 'H5', 'NATIVE']
      return this.selfDetail ? ['SELF'].concat(types) : types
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
      return { type: this.selfDetail ? 'SELF' : '', articleId: '', cardId: '', activityId: '', revisionId: '', url: '', routeCode: '', params: {}}
    },
    syncFromValue(value) {
      if (!value || !value.type) {
        this.target = this.emptyTarget()
        this.articleKey = ''
        this.cardKey = ''
        this.activityKey = ''
        this.paramRows = []
        return
      }
      this.target = {
        type: value.type,
        articleId: value.articleId || (value.type === 'ARTICLE' ? value.refId : '') || '',
        cardId: value.cardId || (value.type === 'CARD' ? value.refId : '') || '',
        activityId: value.activityId || (value.type === 'ACTIVITY' ? value.refId : '') || '',
        revisionId: value.revisionId || '',
        url: value.url || '',
        routeCode: value.routeCode || '',
        params: value.params || {}
      }
      this.articleKey = this.target.articleId && this.target.revisionId
        ? this.target.articleId + '::' + this.target.revisionId : ''
      this.cardKey = this.target.cardId && this.target.revisionId
        ? this.target.cardId + '::' + this.target.revisionId : ''
      this.activityKey = this.target.activityId || ''
      this.paramRows = Object.keys(this.target.params || {}).map(key => ({
        key: key,
        value: this.target.params[key]
      }))
    },
    handleTypeChange() {
      this.articleKey = ''
      this.cardKey = ''
      this.activityKey = ''
      this.paramRows = []
      this.target.articleId = ''
      this.target.cardId = ''
      this.target.activityId = ''
      this.target.revisionId = ''
      this.target.url = ''
      this.target.routeCode = ''
      this.target.params = {}
      this.emit()
    },
    handleArticleChange(value) {
      const parts = (value || '').split('::')
      this.target.articleId = parts[0] || ''
      this.target.revisionId = parts[1] || ''
      this.emit()
    },
    handleCardChange(value) {
      const parts = (value || '').split('::')
      this.target.cardId = parts[0] || ''
      this.target.revisionId = parts[1] || ''
      this.emit()
    },
    handleActivityChange(value) {
      this.target.activityId = value || ''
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
      this.target.params = params
    },
    emit() {
      this.collectParams()
      if (!this.target.type || this.target.type === 'SELF' || this.target.type === 'CARD_DETAIL') {
        this.$emit('input', null)
        return
      }
      const payload = { type: this.target.type }
      if (this.target.type === 'ARTICLE') {
        payload.articleId = this.target.articleId
        payload.revisionId = this.target.revisionId
      } else if (this.target.type === 'CARD') {
        payload.cardId = this.target.cardId
        payload.revisionId = this.target.revisionId
      } else if (this.target.type === 'ACTIVITY') {
        payload.activityId = this.target.activityId
      } else if (this.target.type === 'H5') {
        payload.url = this.target.url
      } else if (this.target.type === 'NATIVE') {
        payload.routeCode = this.target.routeCode
        payload.params = this.target.params
      }
      this.$emit('input', payload)
    },
    targetTypeLabel(type) {
      const labels = {
        SELF: '卡片详情（本卡片）',
        ARTICLE: '文章详情',
        CARD: '卡片详情（其他卡片）',
        ACTIVITY: '活动详情',
        H5: 'H5 页面',
        NATIVE: '原生页面'
      }
      return labels[type] || type
    }
  }
}
</script>

<style scoped>
.card-detail-tip {
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
}

.param-row {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}
</style>
