<template>
  <div class="app-container activity-page">
    <el-form :inline="true" size="mini" class="filter-bar" v-show="showSearch" >
      <el-form-item label="关键词">
        <el-input
          v-model="query.keyword"
          placeholder="标题/摘要/地区"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleSearch"
        />
      </el-form-item>
      <el-form-item label="地区">
        <el-input
          v-model="query.region"
          placeholder="地区模糊"
          clearable
          style="width: 140px"
          @keyup.enter.native="handleSearch"
        />
      </el-form-item>
      <el-form-item label="发布状态">
        <el-select v-model="query.status" clearable placeholder="全部" style="width: 120px">
          <el-option label="已发布" value="PUBLISHED" />
          <el-option label="已下线" value="OFFLINE" />
        </el-select>
      </el-form-item>
      <el-form-item label="展示状态">
        <el-select v-model="query.phase" clearable placeholder="全部" style="width: 120px">
          <el-option label="未开始" value="UPCOMING" />
          <el-option label="进行中" value="ONGOING" />
          <el-option label="已结束" value="ENDED" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleSearch">搜索</el-button>
        <el-button type="primary" size="mini" icon="el-icon-plus" plain
          v-hasPermi="['mkt:cms:activity:add']"
          @click="handleAdd"
        >新建活动</el-button>
      </el-form-item>
    </el-form>

    
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column prop="title" label="活动标题" min-width="180" show-overflow-tooltip v-if="columns[0].visible" />
      <el-table-column prop="summary" label="摘要" min-width="160" show-overflow-tooltip v-if="columns[1].visible" />
      <el-table-column prop="regionText" label="地区" width="110" show-overflow-tooltip v-if="columns[2].visible" align="center" />
      <el-table-column label="活动时间" width="300" v-if="columns[3].visible" align="center" >
        <template slot-scope="scope">
          <span>{{ formatTime(scope.row.startAt) }} ~ {{ formatTime(scope.row.endAt) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="展示状态" width="100" v-if="columns[4].visible" align="center" >
        <template slot-scope="scope">
          <el-tag :type="phaseTag(scope.row.phase)" size="mini">{{ phaseLabel(scope.row.phase) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布状态" width="140" v-if="columns[5].visible" align="center" >
        <template slot-scope="scope">
          <el-tag :type="publishStateTag(scope.row)" size="mini">{{ publishStateLabel(scope.row) }}</el-tag>
          <el-tag v-if="hasPendingChanges(scope.row)" type="warning" size="mini">未发布变更</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="互动" width="120" v-if="columns[6].visible" align="center" >
        <template slot-scope="scope">
          <span v-if="scope.row.interactionsUnavailable" title="社区服务暂不可用">赞 - / 评 -</span>
          <span v-else>赞 {{ scope.row.likeCount == null ? 0 : scope.row.likeCount }} /
            评 {{ scope.row.commentCount == null ? 0 : scope.row.commentCount }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right" align="center" >
        <template slot-scope="scope">
          <el-button type="text" size="mini" @click="openPreview(scope.row)">预览</el-button>
          <el-button
            v-hasPermi="['mkt:cms:activity:edit']"
            type="text"
            size="mini"
            @click="handleEdit(scope.row)"
          >编辑</el-button>
          <el-button
            v-hasPermi="['mkt:cms:activity:publish']"
            type="text"
            size="mini"
            :disabled="!scope.row.hasUnpublishedChanges"
            @click="handlePublish(scope.row)"
          >发布</el-button>
          <el-button
            v-hasPermi="['mkt:cms:activity:offline']"
            type="text"
            size="mini"
            :disabled="scope.row.status !== 'PUBLISHED'"
            @click="handleOffline(scope.row)"
          >下线</el-button>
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

    <el-dialog :title="formTitle" :visible.sync="dialogs.form" width="820px" :close-on-click-modal="false">
      <el-form :model="form" label-width="110px" size="small">
        <el-form-item label="活动标题" required>
          <el-input v-model="form.title" :maxlength="metadata.titleMaxLength || 64" show-word-limit />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input
            v-model="form.summary"
            type="textarea"
            :rows="2"
            :maxlength="metadata.summaryMaxLength || 200"
            show-word-limit
            placeholder="可选，用于列表副标题"
          />
        </el-form-item>
        <el-form-item label="活动地区" required>
          <el-input
            v-model="form.regionText"
            :maxlength="metadata.regionMaxLength || 64"
            show-word-limit
            placeholder="自由文本，例如：上海 / 上海·浦东"
          />
        </el-form-item>
        <el-form-item label="活动时间" required>
          <el-date-picker v-model="form.startAt" type="datetime" placeholder="开始时间" style="width: 45%" />
          <span style="margin: 0 6px">~</span>
          <el-date-picker v-model="form.endAt" type="datetime" placeholder="结束时间" style="width: 45%" />
        </el-form-item>
        <el-form-item label="互动开关">
          <el-switch v-model="form.commentable" active-text="允许评论" />
          <el-switch v-model="form.likeable" active-text="允许点赞" style="margin-left: 16px" />
          <div class="hint">评论与点赞由社区服务承载；活动评论先审后发，下线后历史评论仍可读。</div>
        </el-form-item>
        <el-form-item label="封面图集">
          <image-list-field
            v-model="form.images"
            :max="metadata.maxImages || 9"
            :allowed-hosts="assetHosts"
          />
          <div class="hint">第 1 张为封面；最多 {{ metadata.maxImages || 9 }} 张，仅支持 JPEG/PNG/WebP。</div>
        </el-form-item>
        <el-form-item label="活动内容" required>
          <div class="body-image-tool">
            <image-field :value="null" :allowed-hosts="assetHosts" @input="insertBodyImage" />
            <span class="hint">上传成功后自动插入正文光标处；也可直接编辑 HTML。</span>
          </div>
          <el-input
            ref="bodyInput"
            v-model="form.body"
            type="textarea"
            :rows="10"
            placeholder="安全 HTML，可插入受控 <img>；保存后服务端会清洗并回显实际正文"
            @click.native="rememberCursor"
            @keyup.native="rememberCursor"
            @blur="rememberCursor"
          />
          <div class="hint">
            支持段落、标题、加粗/斜体/下划线、列表、安全链接与受控图片；保存后以服务端清洗结果为准。
          </div>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialogs.form = false">取 消</el-button>
        <el-button
          v-hasPermi="['mkt:cms:activity:add', 'mkt:cms:activity:edit']"
          type="primary"
          size="small"
          :loading="saving"
          @click="handleSave"
        >保 存</el-button>
      </span>
    </el-dialog>

    <el-dialog title="活动预览（未发布不影响线上）" :visible.sync="dialogs.preview" width="420px">
      <div v-if="preview" class="preview">
        <img v-if="preview.cover && preview.cover.url" :src="preview.cover.url" class="preview-cover" alt="cover">
        <h3 class="preview-title">{{ preview.title }}</h3>
        <p v-if="preview.summary" class="preview-summary">{{ preview.summary }}</p>
        <p class="preview-meta">{{ preview.regionText }} · {{ formatTime(preview.startAt) }} ~ {{ formatTime(preview.endAt) }}</p>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="preview-body" v-html="preview.body" />
        <p class="preview-meta">赞 {{ preview.likeCount == null ? '-' : preview.likeCount }} /
          评 {{ preview.commentCount == null ? '-' : preview.commentCount }}</p>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import ImageListField from '../explore/components/ImageListField'
import ImageField from '../explore/components/ImageField'
import {
  listActivities,
  getActivity,
  createActivity,
  updateActivity,
  publishActivity,
  offlineActivity,
  getActivityMetadata
} from '@/api/cms/activity'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "活动标题" },
  { key: 1, label: "摘要" },
  { key: 2, label: "地区" },
  { key: 3, label: "活动时间" },
  { key: 4, label: "展示状态" },
  { key: 5, label: "发布状态" },
  { key: 6, label: "互动" }
];

export default {
  name: 'CmsActivity',
  components: { ImageListField, ImageField },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("CmsActivity", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      loading: false,
      saving: false,
      list: [],
      total: 0,
      metadata: {},
      assetHosts: [],
      query: { keyword: '', region: '', status: '', phase: '', pageNum: 1, pageSize: 10 },
      dialogs: { form: false, preview: false },
      form: this.emptyForm(),
      editing: null,
      preview: null,
      bodyCursor: 0
    }
  },
  computed: {
    formTitle() {
      return this.editing ? '编辑活动（保存为草稿）' : '新建活动'
    }
  },
  created() {
    this.loadMetadata()
    this.getList()
  },
  methods: {
    emptyForm() {
      return {
        title: '',
        summary: '',
        regionText: '',
        startAt: null,
        endAt: null,
        commentable: true,
        likeable: true,
        images: [],
        body: '',
        lockVersion: null
      }
    },
    async loadMetadata() {
      try {
        const res = await getActivityMetadata()
        this.metadata = res.data || {}
        this.assetHosts = this.metadata.allowedAssetHosts || []
      } catch (e) {
        this.metadata = {}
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
        const res = await listActivities(params)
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
      this.editing = null
      this.form = this.emptyForm()
      this.dialogs.form = true
    },
    async handleEdit(row) {
      const res = await getActivity(row.activityId)
      const data = res.data || {}
      const display = data.draft || data.published || {}
      this.editing = data
      this.form = {
        title: display.title || '',
        summary: display.summary || '',
        regionText: display.regionText || '',
        startAt: display.startAt ? new Date(display.startAt) : null,
        endAt: display.endAt ? new Date(display.endAt) : null,
        commentable: display.commentable !== false,
        likeable: display.likeable !== false,
        images: display.images || [],
        body: display.body || '',
        lockVersion: data.lockVersion
      }
      this.dialogs.form = true
    },
    async handleSave() {
      if (!this.form.title) {
        this.$modal.msgWarning('请填写活动标题')
        return
      }
      if (!this.form.regionText) {
        this.$modal.msgWarning('请填写活动所在地区')
        return
      }
      if (!this.form.startAt || !this.form.endAt) {
        this.$modal.msgWarning('请选择活动开始与结束时间')
        return
      }
      if (!this.form.images || this.form.images.length === 0) {
        this.$modal.msgWarning('请至少上传 1 张封面图')
        return
      }
      if (!this.form.body) {
        this.$modal.msgWarning('请填写活动内容')
        return
      }
      this.saving = true
      try {
        const payload = {
          title: this.form.title,
          summary: this.form.summary || null,
          regionText: this.form.regionText,
          startAt: this.form.startAt,
          endAt: this.form.endAt,
          commentable: this.form.commentable,
          likeable: this.form.likeable,
          images: this.form.images,
          body: this.form.body,
          lockVersion: this.form.lockVersion
        }
        if (this.editing) {
          await updateActivity(this.editing.activityId, payload)
        } else {
          await createActivity(payload)
        }
        this.$modal.msgSuccess('已保存草稿')
        this.dialogs.form = false
        this.getList()
      } finally {
        this.saving = false
      }
    },
    handlePublish(row) {
      this.$modal.confirm('确认发布该活动的当前草稿？发布后手机端立即按新版本生效。').then(async() => {
        await publishActivity(row.activityId, {
          requestId: this.newRequestId(),
          expectedCurrentRevisionId: row.published ? row.published.revisionId : null,
          lockVersion: row.lockVersion
        })
        this.$modal.msgSuccess('发布成功')
        this.getList()
      }).catch(() => {})
    },
    handleOffline(row) {
      this.$modal.confirm('确认立即下线该活动？下线后手机端不可见，历史修订与评论保留。').then(async() => {
        await offlineActivity(row.activityId, row.lockVersion)
        this.$modal.msgSuccess('已下线')
        this.getList()
      }).catch(() => {})
    },
    async openPreview(row) {
      const res = await getActivity(row.activityId)
      const data = res.data || {}
      const display = data.draft || data.published || {}
      this.preview = Object.assign({}, display, {
        likeCount: data.likeCount,
        commentCount: data.commentCount,
        cover: display.cover || (display.images && display.images[0]) || null
      })
      this.dialogs.preview = true
    },
    newRequestId() {
      return 'act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10)
    },
    publishStateOf(row) {
      if (row.publishState) {
        return row.publishState
      }
      // 兼容旧数据（无 publishState）：以是否存在当前发布修订为准
      if (!row.published) {
        return 'UNPUBLISHED'
      }
      return row.status === 'OFFLINE' ? 'OFFLINE' : 'PUBLISHED'
    },
    publishStateLabel(row) {
      return { UNPUBLISHED: '未发布', PUBLISHED: '已发布', OFFLINE: '已下线' }[this.publishStateOf(row)]
    },
    publishStateTag(row) {
      return { UNPUBLISHED: 'info', PUBLISHED: 'success', OFFLINE: 'danger' }[this.publishStateOf(row)]
    },
    isPublished(row) {
      return this.publishStateOf(row) === 'PUBLISHED'
    },
    hasPendingChanges(row) {
      return !!row.published && !!row.hasUnpublishedChanges
    },
    rememberCursor(event) {
      this.bodyCursor = (event && event.target && event.target.selectionStart) || 0
    },
    insertBodyImage(image) {
      if (!image || !image.url) {
        return
      }
      const snippet = '<p><img src="' + image.url + '" alt="活动图片"></p>'
      const body = this.form.body || ''
      const position = Math.min(this.bodyCursor || body.length, body.length)
      this.form.body = body.slice(0, position) + snippet + body.slice(position)
      this.$nextTick(() => {
        const textarea = this.$refs.bodyInput && this.$refs.bodyInput.$refs
          ? this.$refs.bodyInput.$refs.textarea
          : null
        if (textarea) {
          const cursor = position + snippet.length
          textarea.focus()
          textarea.setSelectionRange(cursor, cursor)
          this.bodyCursor = cursor
        }
      })
    },
    phaseLabel(phase) {
      return { UPCOMING: '未开始', ONGOING: '进行中', ENDED: '已结束' }[phase] || '-'
    },
    phaseTag(phase) {
      return { UPCOMING: 'warning', ONGOING: 'success', ENDED: 'info' }[phase] || 'info'
    },
    formatTime(value) {
      if (!value) {
        return '-'
      }
      const date = new Date(value)
      const pad = num => String(num).padStart(2, '0')
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
        ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
    }
  }
}
</script>

<style scoped>
.activity-page .filter-bar {
  margin-bottom: 8px;
}

.activity-page .pager {
  margin-top: 12px;
  text-align: right;
}

.hint {
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
}

.body-image-tool {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.preview-cover {
  width: 100%;
  border-radius: 6px;
  object-fit: cover;
}

.preview-title {
  margin: 12px 0 6px;
  font-size: 18px;
}

.preview-summary {
  color: #606266;
  margin: 0 0 8px;
}

.preview-meta {
  color: #909399;
  font-size: 12px;
  margin: 4px 0;
}

.preview-body {
  margin-top: 10px;
  line-height: 1.7;
  word-break: break-word;
}

.preview-body >>> img {
  max-width: 100%;
}
</style>
