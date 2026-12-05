<template>
  <div class="app-container">
    <el-form
      v-show="showSearch"
      ref="queryForm"
      :model="queryParams"
      size="small"
      :inline="true"
    >
      <el-form-item label="消息ID" prop="messageId">
        <el-input
          v-model="queryParams.messageId"
          placeholder="请输入消息ID"
          clearable
          style="width: 150px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="账号ID" prop="accountId">
        <el-input
          v-model="queryParams.accountId"
          placeholder="请输入账号ID"
          clearable
          style="width: 170px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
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
      <el-form-item label="已读状态" prop="readState">
        <el-select v-model="queryParams.readState" placeholder="全部" clearable style="width: 120px">
          <el-option
            v-for="item in readStateOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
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
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" />
    </el-row>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
      title="发送记录按收件箱维度展示账号是否已读与关联投递记录；仅返回白名单字段，不展示 pushToken、VIN 明文或模板变量原文。"
    />

    <el-table v-loading="loading" :data="list">
      <el-table-column label="ID" prop="id" width="80" align="center" />
      <el-table-column label="消息ID" prop="messageId" width="100" align="center" />
      <el-table-column label="账号ID" prop="accountId" min-width="150" show-overflow-tooltip />
      <el-table-column label="分类" min-width="140" show-overflow-tooltip>
        <template slot-scope="scope">
          {{ scope.row.categoryName || scope.row.categoryCode || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="标题" prop="title" min-width="220" show-overflow-tooltip />
      <el-table-column label="消息状态" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="stateTagType(scope.row.messageState)" size="mini">
            {{ stateLabel(scope.row.messageState) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="已读状态" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="readTagType(scope.row.readTime)" size="mini">
            {{ readLabel(scope.row.readTime) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="已读时间" width="170" align="center">
        <template slot-scope="scope">{{ time(scope.row.readTime) }}</template>
      </el-table-column>
      <el-table-column label="发布时间" width="170" align="center">
        <template slot-scope="scope">{{ time(scope.row.publishTime) }}</template>
      </el-table-column>
      <el-table-column label="投递记录ID" prop="pushRecordId" width="120" align="center">
        <template slot-scope="scope">{{ scope.row.pushRecordId || '-' }}</template>
      </el-table-column>
      <el-table-column label="入箱时间" width="170" align="center">
        <template slot-scope="scope">{{ time(scope.row.createTime) }}</template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </div>
</template>

<script>
/**
 * 消息发送记录查询页（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 条件分页复用 umr:message-record:list 权限；按消息 id/账号/分类/已读状态/发布时间
 * 过滤，条件全部下沉后端 SQL，页面只做白名单展示。
 */
import { parseTime } from '@/utils/ruoyi'
import { pageMessageRecord } from '@/api/edd/umr/messageRecord'
import { pageMessageCategory } from '@/api/edd/umr/messageCategory'
import { messageStateLabel, messageStateTagType } from '@/utils/edd/umr/message'
import {
  READ_STATE_OPTIONS,
  buildMessageRecordQuery,
  readStateLabel,
  readStateTagType,
  toMessageRecordRow
} from '@/utils/edd/umr/messageRecord'

export default {
  name: 'UmrMessageRecord',
  data() {
    return {
      loading: false,
      showSearch: true,
      total: 0,
      list: [],
      categoryOptions: [],
      readStateOptions: READ_STATE_OPTIONS,
      dateRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        messageId: undefined,
        accountId: undefined,
        categoryCode: undefined,
        readState: undefined
      }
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
      const query = buildMessageRecordQuery({
        pageNum: this.queryParams.pageNum,
        pageSize: this.queryParams.pageSize,
        messageId: this.queryParams.messageId,
        accountId: this.queryParams.accountId,
        categoryCode: this.queryParams.categoryCode,
        readState: this.queryParams.readState,
        dateRange: this.dateRange
      })
      pageMessageRecord(query)
        .then(response => {
          const data = (response && response.data) || {}
          const items = data.items || []
          this.list = items.map(item => toMessageRecordRow(item))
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
      this.queryParams.messageId = undefined
      this.queryParams.accountId = undefined
      this.queryParams.categoryCode = undefined
      this.queryParams.readState = undefined
      this.dateRange = []
      this.getList()
    },
    stateLabel(state) {
      return messageStateLabel(state)
    },
    stateTagType(state) {
      return messageStateTagType(state)
    },
    readLabel(readTime) {
      return readStateLabel(readTime)
    },
    readTagType(readTime) {
      return readStateTagType(readTime)
    },
    time(value) {
      return value ? parseTime(value) : '-'
    }
  }
}
</script>
