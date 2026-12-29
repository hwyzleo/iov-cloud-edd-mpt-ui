<template>
  <div class="app-container crm-feedback-page">
    <el-form :inline="true" size="small" class="filter-bar">
      <el-form-item label="反馈编号">
        <el-input
          v-model="query.feedbackNo"
          placeholder="请输入反馈编号"
          clearable
          @keyup.enter.native="handleSearch"
        />
      </el-form-item>
      <el-form-item label="类型">
        <el-select v-model="query.type" placeholder="全部" clearable>
          <el-option v-for="item in typeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" placeholder="全部" clearable>
          <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="来源">
        <el-select v-model="query.source" placeholder="全部" clearable>
          <el-option v-for="item in sourceOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="提交时间">
        <el-date-picker
          v-model="dateRange"
          type="datetimerange"
          value-format="yyyy-MM-dd HH:mm:ss"
          range-separator="至"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          style="width: 380px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleSearch">搜索</el-button>
        <el-button size="mini" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list" empty-text="暂无意见反馈">
      <el-table-column v-if="columns[0].visible" prop="feedbackNo" label="反馈编号" width="190" show-overflow-tooltip />
      <el-table-column v-if="columns[1].visible" label="类型" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="feedbackTypeTag(scope.row.type)" size="mini">{{ feedbackTypeLabel(scope.row.type) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[2].visible" prop="contentSummary" label="内容摘要" min-width="240" show-overflow-tooltip />
      <el-table-column v-if="columns[3].visible" prop="userId" label="用户标识" width="170" show-overflow-tooltip />
      <el-table-column v-if="columns[4].visible" label="来源" width="90" align="center">
        <template slot-scope="scope">{{ feedbackSourceLabel(scope.row.source) }}</template>
      </el-table-column>
      <el-table-column v-if="columns[5].visible" label="提交时间" width="170" align="center">
        <template slot-scope="scope">{{ formatFeedbackTime(scope.row.createdAt) }}</template>
      </el-table-column>
      <el-table-column v-if="columns[6].visible" label="状态" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="feedbackStatusTag(scope.row.status)" size="mini">{{ feedbackStatusLabel(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column
        v-if="columns[7].visible"
        label="操作"
        width="240"
        fixed="right"
        align="center"
        class-name="small-padding fixed-width"
      >
        <template slot-scope="scope">
          <el-button type="text" size="mini" @click="openDetail(scope.row)">详情</el-button>
          <el-button
            v-if="canOrganize(scope.row.status)"
            v-hasPermi="['mkt:crm:feedback:handle']"
            type="text"
            size="mini"
            @click="openOrganizeFromRow(scope.row)"
          >整理</el-button>
          <el-button
            v-if="canStart(scope.row.status)"
            v-hasPermi="['mkt:crm:feedback:handle']"
            type="text"
            size="mini"
            @click="handleStartFromRow(scope.row)"
          >开始处理</el-button>
          <el-button
            v-if="canComplete(scope.row.status)"
            v-hasPermi="['mkt:crm:feedback:handle']"
            type="text"
            size="mini"
            @click="openCompleteFromRow(scope.row)"
          >完成处理</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      class="pager"
      background
      layout="total, sizes, prev, pager, next, jumper"
      :total="total"
      :page-size="query.pageSize"
      :current-page="query.pageNum"
      :page-sizes="[10, 20, 30, 50]"
      @current-change="handlePageChange"
      @size-change="handleSizeChange"
    />

    <feedback-detail-drawer
      ref="detailDrawer"
      :visible.sync="detailVisible"
      :feedback-no="detailFeedbackNo"
      @organize="handleDetailOrganize"
      @start="handleDetailStart"
      @complete="handleDetailComplete"
    />

    <feedback-organize-dialog
      :visible.sync="organizeVisible"
      :feedback-no="organizeTarget.feedbackNo"
      :detail="organizeTarget.detail"
      @saved="handleActionSaved"
      @conflict="handleConflict"
    />

    <feedback-complete-dialog
      :visible.sync="completeVisible"
      :feedback-no="completeTarget.feedbackNo"
      :version="completeTarget.version"
      @saved="handleActionSaved"
      @conflict="handleConflict"
    />
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  listFeedback,
  getFeedbackDetail,
  startFeedback
} from '@/api/crm/feedback'
import {
  FEEDBACK_TYPES,
  FEEDBACK_STATUSES,
  FEEDBACK_SOURCES,
  CONFLICT_MESSAGE,
  feedbackTypeLabel,
  feedbackTypeTag,
  feedbackStatusLabel,
  feedbackStatusTag,
  feedbackSourceLabel,
  formatFeedbackTime,
  buildFeedbackQuery,
  buildStartPayload,
  canStart,
  canComplete,
  canOrganize,
  isConflictError
} from '@/utils/crm/feedback'
import FeedbackDetailDrawer from './components/FeedbackDetailDrawer.vue'
import FeedbackOrganizeDialog from './components/FeedbackOrganizeDialog.vue'
import FeedbackCompleteDialog from './components/FeedbackCompleteDialog.vue'

const COLUMN_DEFS = [
  { key: 0, label: '反馈编号' },
  { key: 1, label: '类型' },
  { key: 2, label: '内容摘要' },
  { key: 3, label: '用户标识' },
  { key: 4, label: '来源' },
  { key: 5, label: '提交时间' },
  { key: 6, label: '状态' },
  { key: 7, label: '操作' }
]

function emptyQuery(pageSize) {
  return {
    feedbackNo: '',
    type: '',
    status: '',
    source: '',
    pageNum: 1,
    pageSize: pageSize || 10
  }
}

export default {
  name: 'CrmFeedback',
  components: {
    FeedbackDetailDrawer,
    FeedbackOrganizeDialog,
    FeedbackCompleteDialog
  },
  data() {
    return {
      columns: loadListColumns('CrmFeedback', COLUMN_DEFS),
      typeOptions: FEEDBACK_TYPES,
      statusOptions: FEEDBACK_STATUSES,
      sourceOptions: FEEDBACK_SOURCES,
      loading: false,
      query: emptyQuery(10),
      dateRange: [],
      list: [],
      total: 0,
      detailVisible: false,
      detailFeedbackNo: '',
      organizeVisible: false,
      organizeTarget: {
        feedbackNo: '',
        detail: null
      },
      completeVisible: false,
      completeTarget: {
        feedbackNo: '',
        version: null
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    feedbackTypeLabel,
    feedbackTypeTag,
    feedbackStatusLabel,
    feedbackStatusTag,
    feedbackSourceLabel,
    formatFeedbackTime,
    canStart,
    canComplete,
    canOrganize,
    async getList() {
      const params = buildFeedbackQuery(this.query, this.dateRange)
      if (!params) {
        this.$modal.msgWarning('提交时间范围不合法，请重新选择')
        return
      }
      this.loading = true
      try {
        const res = await listFeedback(params)
        const data = (res && res.data) || {}
        this.list = data.items || []
        this.total = data.total || 0
      } catch (err) {
        // 请求失败由 request.js 拦截器统一提示；保留当前列表，避免把错误伪装为空结果
      } finally {
        this.loading = false
      }
    },
    handleSearch() {
      this.query.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.query = emptyQuery(this.query.pageSize)
      this.dateRange = []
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
    openDetail(row) {
      this.detailFeedbackNo = row.feedbackNo
      this.detailVisible = true
    },
    reloadDetail() {
      if (this.detailVisible && this.$refs.detailDrawer) {
        this.$refs.detailDrawer.reload()
      }
    },
    async fetchDetail(feedbackNo) {
      try {
        const res = await getFeedbackDetail(feedbackNo)
        return (res && res.data) || null
      } catch (err) {
        return null
      }
    },
    async openOrganizeFromRow(row) {
      const detail = await this.fetchDetail(row.feedbackNo)
      if (!detail) {
        return
      }
      this.organizeTarget = {
        feedbackNo: detail.feedbackNo || row.feedbackNo,
        detail: detail
      }
      this.organizeVisible = true
    },
    handleDetailOrganize(detail) {
      this.organizeTarget = {
        feedbackNo: detail.feedbackNo,
        detail: detail
      }
      this.organizeVisible = true
    },
    async handleStartFromRow(row) {
      const detail = await this.fetchDetail(row.feedbackNo)
      if (!detail) {
        return
      }
      this.executeStart(detail.feedbackNo || row.feedbackNo, detail.version)
    },
    handleDetailStart(detail) {
      this.executeStart(detail.feedbackNo, detail.version)
    },
    executeStart(feedbackNo, version) {
      this.$modal.confirm('确认开始处理该反馈？').then(async() => {
        try {
          await startFeedback(feedbackNo, buildStartPayload(version))
          this.$modal.msgSuccess('已开始处理')
          this.getList()
          this.reloadDetail()
        } catch (err) {
          if (isConflictError(err)) {
            this.handleConflict()
          }
        }
      }).catch(() => {})
    },
    async openCompleteFromRow(row) {
      const detail = await this.fetchDetail(row.feedbackNo)
      if (!detail) {
        return
      }
      this.completeTarget = {
        feedbackNo: detail.feedbackNo || row.feedbackNo,
        version: detail.version
      }
      this.completeVisible = true
    },
    handleDetailComplete(detail) {
      this.completeTarget = {
        feedbackNo: detail.feedbackNo,
        version: detail.version
      }
      this.completeVisible = true
    },
    handleActionSaved() {
      this.getList()
      this.reloadDetail()
    },
    handleConflict() {
      this.$modal.msgWarning(CONFLICT_MESSAGE)
      this.organizeVisible = false
      this.completeVisible = false
      this.getList()
      this.reloadDetail()
    }
  }
}
</script>

<style scoped lang="scss">
.crm-feedback-page {
  .pager {
    margin-top: 12px;
    text-align: right;
  }
}
</style>
