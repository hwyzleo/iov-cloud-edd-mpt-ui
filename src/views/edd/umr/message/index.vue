<template>
  <div class="app-container">
    <el-form
      v-show="showSearch"
      ref="queryForm"
      :model="queryParams"
      size="small"
      :inline="true"
    >
      <el-form-item label="分类" prop="categoryCode">
        <el-select v-model="queryParams.categoryCode" placeholder="全部" clearable style="width: 150px">
          <el-option
            v-for="item in categoryOptions"
            :key="item.code"
            :label="item.name"
            :value="item.code"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="state">
        <el-select v-model="queryParams.state" placeholder="全部" clearable style="width: 130px">
          <el-option
            v-for="item in stateOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="来源" prop="source">
        <el-select v-model="queryParams.source" placeholder="全部" clearable style="width: 130px">
          <el-option
            v-for="item in sourceOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="模板代码" prop="templateCode">
        <el-input
          v-model="queryParams.templateCode"
          placeholder="请输入模板代码"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="标题" prop="title">
        <el-input
          v-model="queryParams.title"
          placeholder="请输入标题关键字"
          clearable
          style="width: 170px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="目标类型" prop="targetType">
        <el-select v-model="queryParams.targetType" placeholder="全部" clearable style="width: 130px">
          <el-option
            v-for="item in targetOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="bizKey" prop="bizKey">
        <el-input
          v-model="queryParams.bizKey"
          placeholder="请输入 bizKey"
          clearable
          style="width: 160px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="发布时间">
        <el-date-picker
          v-model="dateRange"
          style="width: 340px"
          value-format="yyyy-MM-dd HH:mm:ss"
          type="datetimerange"
          range-separator="-"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" size="mini" icon="el-icon-plus"
          v-hasPermi="['umr:message:add']"
          plain
          @click="handleAdd"
        >新增</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" :columns="columns" />
    </el-row>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
      title="消息正文由 MC 模板 + 白名单变量渲染，后台不直接编辑正文；仅草稿可编辑/删除，发布后只能撤回。全员公告在 APP 首次拉取时按账号物化。"
    />

    <el-table v-loading="loading" :data="list">
      <el-table-column label="ID" prop="id" width="80" align="center" v-if="columns[0].visible" />
      <el-table-column label="分类" prop="categoryCode" width="130" show-overflow-tooltip v-if="columns[1].visible" align="center" />
      <el-table-column label="标题" prop="title" min-width="200" show-overflow-tooltip v-if="columns[2].visible" />
      <el-table-column label="模板代码" prop="templateCode" min-width="190" show-overflow-tooltip v-if="columns[3].visible" />
      <el-table-column label="目标类型" width="100" align="center" v-if="columns[4].visible" >
        <template slot-scope="scope">{{ targetLabel(scope.row.targetType) }}</template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <el-tag :type="stateTagType(scope.row.state)" size="mini">
            {{ stateLabel(scope.row.state) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="推送" width="80" align="center" v-if="columns[6].visible" >
        <template slot-scope="scope">
          <el-tag :type="scope.row.pushEnabled ? 'success' : 'info'" size="mini">
            {{ scope.row.pushEnabled ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="来源" width="100" align="center" v-if="columns[7].visible" >
        <template slot-scope="scope">{{ sourceLabel(scope.row.source) }}</template>
      </el-table-column>
      <el-table-column label="发布时间" width="170" align="center" v-if="columns[8].visible" >
        <template slot-scope="scope">{{ time(scope.row.publishTime) }}</template>
      </el-table-column>
      <el-table-column label="过期时间" width="170" align="center" v-if="columns[9].visible" >
        <template slot-scope="scope">{{ time(scope.row.expireTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="260" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button type="text" size="mini" icon="el-icon-view" @click="handleDetail(scope.row)">详情</el-button>
          <el-button
            v-if="canEdit(scope.row.state)"
            v-hasPermi="['umr:message:edit']"
            type="text"
            size="mini"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
          >编辑</el-button>
          <el-button
            v-if="canPublish(scope.row.state)"
            v-hasPermi="['umr:message:publish']"
            type="text"
            size="mini"
            icon="el-icon-s-promotion"
            @click="handlePublish(scope.row)"
          >发布</el-button>
          <el-button
            v-if="canRevoke(scope.row.state)"
            v-hasPermi="['umr:message:publish']"
            type="text"
            size="mini"
            icon="el-icon-refresh-left"
            @click="handleRevoke(scope.row)"
          >撤回</el-button>
          <el-button
            v-if="canRemove(scope.row.state)"
            v-hasPermi="['umr:message:remove']"
            type="text"
            size="mini"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <message-form-drawer
      :visible.sync="formVisible"
      :message-id="currentMessageId"
      @saved="getList"
    />
    <message-detail-drawer
      :visible.sync="detailVisible"
      :message-id="currentMessageId"
    />
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
/**
 * 消息中心消息管理页（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 业务请求直连 EDD-UMR（/edd-umr/api/mpt/message/v1/**），不新增 MPT BFF。
 * 状态机 DRAFT → PUBLISHED → REVOKED；仅草稿可编辑/删除，发布/撤回使用
 * umr:message:publish，删除使用 umr:message:remove。
 */
import { parseTime } from '@/utils/ruoyi'
import {
  pageMessage,
  delMessage,
  publishMessage,
  revokeMessage
} from '@/api/edd/umr/message'
import { pageMessageCategory } from '@/api/edd/umr/messageCategory'
import {
  MESSAGE_STATE_OPTIONS,
  MESSAGE_SOURCE_OPTIONS,
  MESSAGE_TARGET_OPTIONS,
  buildMessageQuery,
  canEditMessage,
  canPublishMessage,
  canRemoveMessage,
  canRevokeMessage,
  messageSourceLabel,
  messageStateLabel,
  messageStateTagType,
  messageTargetLabel
} from '@/utils/edd/umr/message'
import MessageFormDrawer from './components/MessageFormDrawer'
import MessageDetailDrawer from './components/MessageDetailDrawer'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "ID" },
  { key: 1, label: "分类" },
  { key: 2, label: "标题" },
  { key: 3, label: "模板代码" },
  { key: 4, label: "目标类型" },
  { key: 5, label: "状态" },
  { key: 6, label: "推送" },
  { key: 7, label: "来源" },
  { key: 8, label: "发布时间" },
  { key: 9, label: "过期时间" }
];

export default {
  name: 'UmrMessage',
  components: { MessageFormDrawer, MessageDetailDrawer },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("UmrMessage", COLUMN_DEFS),
      loading: false,
      showSearch: true,
      total: 0,
      list: [],
      categoryOptions: [],
      stateOptions: MESSAGE_STATE_OPTIONS,
      sourceOptions: MESSAGE_SOURCE_OPTIONS,
      targetOptions: MESSAGE_TARGET_OPTIONS,
      dateRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        categoryCode: undefined,
        templateCode: undefined,
        state: undefined,
        source: undefined,
        targetType: undefined,
        title: undefined,
        bizKey: undefined
      },
      formVisible: false,
      detailVisible: false,
      currentMessageId: null
    }
  },
  created() {
    this.loadCategories()
    this.getList()
  },
  methods: {
    loadCategories() {
      pageMessageCategory({ pageNum: 1, pageSize: 100, rowValid: 1 })
        .then(response => {
          const data = (response && response.data) || {}
          this.categoryOptions = data.items || []
        })
        .catch(() => {
          this.categoryOptions = []
        })
    },
    getList() {
      this.loading = true
      const query = buildMessageQuery({
        pageNum: this.queryParams.pageNum,
        pageSize: this.queryParams.pageSize,
        categoryCode: this.queryParams.categoryCode,
        templateCode: this.queryParams.templateCode,
        state: this.queryParams.state,
        source: this.queryParams.source,
        targetType: this.queryParams.targetType,
        title: this.queryParams.title,
        bizKey: this.queryParams.bizKey,
        dateRange: this.dateRange
      })
      pageMessage(query)
        .then(response => {
          const data = (response && response.data) || {}
          this.list = data.items || []
          this.total = data.total || 0
        })
        .catch(() => {
          this.list = []
          this.total = 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams.pageNum = 1
      this.queryParams.categoryCode = undefined
      this.queryParams.templateCode = undefined
      this.queryParams.state = undefined
      this.queryParams.source = undefined
      this.queryParams.targetType = undefined
      this.queryParams.title = undefined
      this.queryParams.bizKey = undefined
      this.dateRange = []
      this.getList()
    },
    handleAdd() {
      this.currentMessageId = null
      this.formVisible = true
    },
    handleEdit(row) {
      this.currentMessageId = row.id
      this.formVisible = true
    },
    handleDetail(row) {
      this.currentMessageId = row.id
      this.detailVisible = true
    },
    handlePublish(row) {
      this.$modal
        .confirm('确认发布消息「' + (row.title || row.id) + '」？发布后 APP 立即可见，且不可再编辑。')
        .then(() => publishMessage(row.id, row.rowVersion))
        .then(() => {
          this.$modal.msgSuccess('发布成功')
          this.getList()
        })
        .catch(() => {})
    },
    handleRevoke(row) {
      this.$modal
        .confirm('确认撤回消息「' + (row.title || row.id) + '」？撤回后 APP 立即不可见，已物化收件箱保留。')
        .then(() => revokeMessage(row.id, row.rowVersion))
        .then(() => {
          this.$modal.msgSuccess('撤回成功')
          this.getList()
        })
        .catch(() => {})
    },
    handleDelete(row) {
      this.$modal
        .confirm('确认删除草稿消息「' + (row.title || row.id) + '」？仅草稿可删除。')
        .then(() => delMessage(row.id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    },
    stateLabel(state) {
      return messageStateLabel(state)
    },
    stateTagType(state) {
      return messageStateTagType(state)
    },
    sourceLabel(source) {
      return messageSourceLabel(source)
    },
    targetLabel(targetType) {
      return messageTargetLabel(targetType)
    },
    canEdit(state) {
      return canEditMessage(state)
    },
    canPublish(state) {
      return canPublishMessage(state)
    },
    canRevoke(state) {
      return canRevokeMessage(state)
    },
    canRemove(state) {
      return canRemoveMessage(state)
    },
    time(value) {
      return value ? parseTime(value) : '-'
    }
  }
}
</script>
