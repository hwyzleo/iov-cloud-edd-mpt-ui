<template>
  <div class="app-container article-page">
    <el-form :inline="true" size="mini" class="filter-bar" v-show="showSearch" >
      <el-form-item label="来源">
        <el-select
          v-model="query.sourceType"
          clearable
          placeholder="全部"
          style="width: 150px"
          @change="handleSearch"
        >
          <el-option label="官方文章" value="OFFICIAL" />
          <el-option label="用户内容引用" value="UGC_REFERENCE" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable placeholder="全部" style="width: 120px" @change="handleSearch">
          <el-option label="已发布" value="PUBLISHED" />
          <el-option label="已下线" value="OFFLINE" />
        </el-select>
      </el-form-item>
      <el-form-item label="标题">
        <el-input
          v-model="query.title"
          clearable
          placeholder="模糊匹配"
          style="width: 180px"
          @keyup.enter.native="handleSearch"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleSearch">搜索</el-button>
        <el-button type="primary" size="mini" icon="el-icon-plus" plain
          v-hasPermi="['mkt:cms:explore:add']"
          @click="handleAdd"
        >新增文章</el-button>
      </el-form-item>
    </el-form>

    
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column label="封面" width="100" v-if="columns[0].visible" align="center" >
        <template slot-scope="scope">
          <img v-if="scope.row.cover" :src="scope.row.cover.url" class="thumb" alt="cover">
        </template>
      </el-table-column>
      <el-table-column prop="title" label="标题" min-width="180" show-overflow-tooltip v-if="columns[1].visible" />
      <el-table-column label="来源" width="130" v-if="columns[2].visible" align="center" >
        <template slot-scope="scope">{{ sourceTypeLabel(scope.row.sourceType) }}</template>
      </el-table-column>
      <el-table-column prop="summary" label="摘要" min-width="160" show-overflow-tooltip v-if="columns[3].visible" />
      <el-table-column prop="revisionNo" label="修订号" width="80" v-if="columns[4].visible" align="center" />
      <el-table-column label="修订状态" width="100" v-if="columns[5].visible" align="center" >
        <template slot-scope="scope">{{ revisionStatusLabel(scope.row.revisionStatus) }}</template>
      </el-table-column>
      <el-table-column label="发布状态" width="110" v-if="columns[6].visible" align="center" >
        <template slot-scope="scope">
          <el-tag :type="publishStateTag(scope.row)" size="mini">{{ publishStateLabel(scope.row) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="300" fixed="right" align="center" >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['mkt:cms:explore:edit']"
            type="text"
            size="mini"
            @click="handleEdit(scope.row)"
          >修改</el-button>
          <el-button
            v-if="rowActions(scope.row).publish"
            v-hasPermi="['mkt:cms:explore:publish']"
            type="text"
            size="mini"
            @click="handlePublish(scope.row)"
          >发布</el-button>
          <el-button
            v-if="rowActions(scope.row).online"
            v-hasPermi="['mkt:cms:explore:publish']"
            type="text"
            size="mini"
            @click="handleOnline(scope.row)"
          >上线</el-button>
          <el-button
            v-if="rowActions(scope.row).offline"
            v-hasPermi="['mkt:cms:explore:offline']"
            type="text"
            size="mini"
            style="color: #f56c6c"
            @click="handleOffline(scope.row)"
          >下线</el-button>
          <el-button
            v-if="rowActions(scope.row).remove"
            v-hasPermi="['mkt:cms:explore:edit']"
            type="text"
            size="mini"
            style="color: #f56c6c"
            @click="handleDelete(scope.row)"
          >删除</el-button>
          <el-button
            v-if="rowActions(scope.row).references"
            v-hasPermi="['mkt:cms:explore:query']"
            type="text"
            size="mini"
            style="color: #e6a23c"
            @click="openReferences(scope.row)"
          >查看引用</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      class="pager"
      background
      :current-page="query.pageNum"
      :page-size="query.pageSize"
      :total="total"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="handlePageChange"
      @size-change="handleSizeChange"
    />

    <el-dialog :title="formTitle" :visible.sync="dialogs.form" width="760px" :close-on-click-modal="false">
      <el-form :model="form" label-width="110px" size="small">
        <el-form-item label="来源类型">
          <el-radio-group v-model="form.sourceType" :disabled="!!form.articleId">
            <el-radio label="OFFICIAL">官方文章</el-radio>
            <el-radio label="UGC_REFERENCE">用户内容引用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="标题" required>
          <el-input v-model="form.title" maxlength="255" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="form.summary" type="textarea" :rows="2" maxlength="1024" />
        </el-form-item>
        <el-form-item label="文章图片">
          <image-list-field v-model="form.images" :max="9" :allowed-hosts="assetHosts" />
          <div class="hint">第 1 张为封面；最多 9 张，仅支持 JPEG/PNG/WebP。</div>
        </el-form-item>
        <el-form-item label="作者显示名">
          <el-input v-model="form.authorName" maxlength="128" />
        </el-form-item>
        <el-form-item label="作者头像 URL">
          <el-input v-model="form.authorAvatarUrl" />
        </el-form-item>
        <el-form-item label="展示时间">
          <el-date-picker v-model="form.displayAt" type="datetime" placeholder="默认当前时间" style="width: 100%" />
        </el-form-item>
        <template v-if="form.sourceType === 'OFFICIAL'">
          <el-form-item label="安全 HTML 正文" required>
            <el-input
              v-model="form.body"
              type="textarea"
              :rows="10"
              placeholder="允许段落、标题、强调、列表、安全链接与受控图片；脚本/iframe/SVG 等会被清洗"
            />
            <div class="hint">保存后以服务端清洗结果为准；已发布修订不可原地修改。</div>
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="来源内容标识" required>
            <el-input v-model="form.sourceContentId" maxlength="128" />
          </el-form-item>
          <el-form-item label="原生路由" required>
            <el-select v-model="form.nativeRouteCode" filterable style="width: 100%">
              <el-option v-for="code in nativeRouteCodes" :key="code" :label="code" :value="code" />
            </el-select>
          </el-form-item>
        </template>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialogs.form = false">取 消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="handleSave">保存草稿</el-button>
      </span>
    </el-dialog>

    <el-dialog
      :title="referenceTitle"
      :visible.sync="dialogs.references"
      width="900px"
      append-to-body
    >
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        title="文章已被页面或卡片引用，不能删除；清理引用后需重新发布页面才生效。"
      />
      <el-table v-loading="referenceLoading" :data="referenceRows" class="reference-table">
        <el-table-column label="来源类型" width="120" align="center" >
          <template slot-scope="scope">{{ referenceSourceTypeLabel(scope.row.sourceType) }}</template>
        </el-table-column>
        <el-table-column label="页面（频道 · 版本）" min-width="180">
          <template slot-scope="scope">{{ referencePageLocation(scope.row) }}</template>
        </el-table-column>
        <el-table-column label="组件 / 排序" min-width="150" align="center" >
          <template slot-scope="scope">{{ referenceComponentText(scope.row) }}</template>
        </el-table-column>
        <el-table-column label="卡片 / 修订" min-width="170">
          <template slot-scope="scope">{{ referenceCardText(scope.row) }}</template>
        </el-table-column>
        <el-table-column label="跳转目标" width="110" align="center" >
          <template slot-scope="scope">{{ referenceTargetText(scope.row) }}</template>
        </el-table-column>
      </el-table>
      <div class="hint">前往「探索页管理 → 页面编排」清理页面引用，或前往「探索页管理 → 卡片」清理卡片引用。</div>
      <span slot="footer">
        <el-button size="small" type="primary" @click="dialogs.references = false">关 闭</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import ImageListField from '../explore/components/ImageListField'
import { getExploreMetadata } from '@/api/cms/explore'
import {
  listArticles,
  getArticle,
  createArticle,
  updateArticle,
  publishArticle,
  offlineArticle,
  deleteArticle,
  getArticleReferences
} from '@/api/cms/article'
import {
  revisionStatusLabel as resolveRevisionStatusLabel,
  publishStateLabel as resolvePublishStateLabel,
  sourceTypeLabel as resolveSourceTypeLabel
} from '@/utils/cms/exploreContent'
import {
  articleRowActions,
  referenceSourceTypeLabel,
  referencePageLocation,
  referenceComponentText,
  referenceCardText,
  referenceTargetText
} from '@/utils/cms/articleReference'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "封面" },
  { key: 1, label: "标题" },
  { key: 2, label: "来源" },
  { key: 3, label: "摘要" },
  { key: 4, label: "修订号" },
  { key: 5, label: "修订状态" },
  { key: 6, label: "发布状态" }
];

export default {
  name: 'CmsArticle',
  components: { ImageListField },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("CmsArticle", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      loading: false,
      saving: false,
      list: [],
      total: 0,
      assetHosts: [],
      nativeRouteCodes: [],
      query: { sourceType: '', status: '', title: '', pageNum: 1, pageSize: 10 },
      dialogs: { form: false, references: false },
      form: this.emptyForm(),
      referenceLoading: false,
      referenceRows: [],
      referenceArticleId: null,
      referenceCount: 0
    }
  },
  computed: {
    formTitle() {
      return this.form.articleId ? '修改文章' : '新增文章'
    },
    referenceTitle() {
      const count = this.referenceCount || this.referenceRows.length
      return '文章引用明细（共 ' + count + ' 处引用）'
    }
  },
  created() {
    this.loadMetadata()
    this.getList()
  },
  methods: {
    emptyForm() {
      return {
        articleId: null,
        sourceType: 'OFFICIAL',
        title: '',
        summary: '',
        images: [],
        authorName: '',
        authorAvatarUrl: '',
        displayAt: null,
        body: '',
        sourceContentId: '',
        nativeRouteCode: '',
        lockVersion: null
      }
    },
    async loadMetadata() {
      try {
        const res = await getExploreMetadata()
        const metadata = res.data || {}
        this.assetHosts = metadata.assetHosts || []
        this.nativeRouteCodes = metadata.nativeRouteCodes || []
      } catch (e) {
        this.assetHosts = []
        this.nativeRouteCodes = []
      }
    },
    async getList() {
      this.loading = true
      try {
        const params = Object.assign({}, this.query)
        Object.keys(params).forEach(key => {
          if (params[key] === '' || params[key] == null) {
            delete params[key]
          }
        })
        const res = await listArticles(params)
        const data = res.data || {}
        this.list = data.items || []
        this.total = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleSearch() {
      this.query.pageNum = 1
      this.getList()
    },
    handlePageChange(page) {
      this.query.pageNum = page
      this.getList()
    },
    handleSizeChange(size) {
      this.query.pageSize = size
      this.query.pageNum = 1
      this.getList()
    },
    handleAdd() {
      this.form = this.emptyForm()
      this.dialogs.form = true
    },
    async handleEdit(row) {
      const res = await getArticle(row.articleId)
      const detail = res.data || {}
      this.form = {
        articleId: detail.articleId,
        sourceType: detail.sourceType,
        title: detail.title,
        summary: detail.summary,
        images: detail.images && detail.images.length ? detail.images : (detail.cover ? [detail.cover] : []),
        authorName: detail.authorName,
        authorAvatarUrl: detail.authorAvatarUrl,
        displayAt: detail.displayAt ? new Date(detail.displayAt) : null,
        body: detail.body || '',
        sourceContentId: detail.sourceContentId || '',
        nativeRouteCode: detail.nativeRouteCode || '',
        lockVersion: detail.lockVersion
      }
      this.dialogs.form = true
    },
    async handleSave() {
      if (!this.form.title) {
        this.$modal.msgWarning('请填写文章标题')
        return
      }
      if (this.form.sourceType === 'OFFICIAL' && !this.form.body) {
        this.$modal.msgWarning('请填写官方文章正文')
        return
      }
      this.saving = true
      try {
        const payload = {
          sourceType: this.form.sourceType,
          title: this.form.title,
          summary: this.form.summary || null,
          images: this.form.images,
          authorName: this.form.authorName || null,
          authorAvatarUrl: this.form.authorAvatarUrl || null,
          displayAt: this.toIso(this.form.displayAt),
          body: this.form.sourceType === 'OFFICIAL' ? this.form.body : null,
          sourceContentId: this.form.sourceType === 'UGC_REFERENCE' ? this.form.sourceContentId : null,
          nativeRouteCode: this.form.sourceType === 'UGC_REFERENCE' ? this.form.nativeRouteCode : null,
          lockVersion: this.form.lockVersion
        }
        if (this.form.articleId) {
          await updateArticle(this.form.articleId, payload)
        } else {
          await createArticle(payload)
        }
        this.$modal.msgSuccess('文章草稿已保存')
        this.dialogs.form = false
        this.getList()
      } finally {
        this.saving = false
      }
    },
    handlePublish(row) {
      this.$modal.confirm('确认发布该文章修订？发布会固定当前草稿为不可变版本。').then(async() => {
        await publishArticle(row.articleId, row.revisionId)
        this.$modal.msgSuccess('文章已发布')
        this.getList()
      }).catch(() => {})
    },
    handleOnline(row) {
      this.$modal.confirm('确认将该文章恢复上线？将直接上线当前发布修订，不新建修订。').then(async() => {
        await publishArticle(row.articleId, row.currentRevisionId)
        this.$modal.msgSuccess('文章已上线')
        this.getList()
      }).catch(() => {})
    },
    handleOffline(row) {
      this.$modal.confirm('确认立即下线该文章？手机端将实时不再展示，历史修订保留。').then(async() => {
        await offlineArticle(row.articleId)
        this.$modal.msgSuccess('文章已下线')
        this.getList()
      }).catch(() => {})
    },
    async handleDelete(row) {
      // 删除前预检引用：存在引用时只展示明细，不提供强制删除（D-029）
      const prechecked = await this.loadReferences(row.articleId)
      if (prechecked > 0) {
        this.dialogs.references = true
        this.$modal.msgWarning('文章存在 ' + prechecked + ' 处引用，需先清理引用后才能删除')
        return
      }
      this.$modal.confirm('确认删除该文章？删除后修订与图片一并清理且不可恢复。').then(async() => {
        await deleteArticle(row.articleId, row.lockVersion)
        this.$modal.msgSuccess('文章已删除')
        this.getList()
      }).catch(() => {})
    },
    async openReferences(row) {
      await this.loadReferences(row.articleId)
      this.dialogs.references = true
    },
    async loadReferences(articleId) {
      this.referenceLoading = true
      try {
        const res = await getArticleReferences(articleId)
        const data = res.data || {}
        this.referenceRows = data.references || []
        this.referenceCount = data.referenceCount || this.referenceRows.length
        this.referenceArticleId = articleId
        return this.referenceCount
      } finally {
        this.referenceLoading = false
      }
    },
    revisionStatusLabel(status) {
      return resolveRevisionStatusLabel(status)
    },
    publishStateLabel(row) {
      return resolvePublishStateLabel(row)
    },
    publishStateTag(row) {
      const state = row.publishState || (row.currentRevisionId ? (row.status === 'OFFLINE' ? 'OFFLINE' : 'PUBLISHED') : 'UNPUBLISHED')
      return { UNPUBLISHED: 'info', PUBLISHED: 'success', OFFLINE: 'danger' }[state] || 'info'
    },
    sourceTypeLabel(sourceType) {
      return resolveSourceTypeLabel(sourceType)
    },
    rowActions(row) {
      return articleRowActions(row)
    },
    referenceSourceTypeLabel(sourceType) {
      return referenceSourceTypeLabel(sourceType)
    },
    referencePageLocation(reference) {
      return referencePageLocation(reference)
    },
    referenceComponentText(reference) {
      return referenceComponentText(reference)
    },
    referenceCardText(reference) {
      return referenceCardText(reference)
    },
    referenceTargetText(reference) {
      return referenceTargetText(reference)
    },
    toIso(value) {
      if (!value) return null
      const date = new Date(value)
      return isNaN(date.getTime()) ? null : date.toISOString()
    }
  }
}
</script>

<style scoped>
.article-page .filter-bar {
  margin-bottom: 8px;
}

.article-page .pager {
  margin-top: 12px;
  text-align: right;
}

.thumb {
  width: 72px;
  height: 48px;
  object-fit: cover;
  border-radius: 4px;
}

.hint {
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
  margin-top: 4px;
}

.reference-table {
  margin-top: 10px;
}
</style>
