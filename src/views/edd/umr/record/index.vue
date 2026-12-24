<template>
  <div class="app-container">
    <el-form
      v-show="showSearch"
      ref="queryForm"
      :model="queryParams"
      size="small"
      :inline="true"
    >
      <el-form-item label="operationId" prop="operationId">
        <el-input
          v-model="queryParams.operationId"
          placeholder="请输入 operationId"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="账号ID" prop="accountId">
        <el-input
          v-model="queryParams.accountId"
          placeholder="请输入账号ID"
          clearable
          style="width: 150px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="state">
        <el-select v-model="queryParams.state" placeholder="全部" clearable style="width: 170px">
          <el-option
            v-for="item in stateOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="eventType" prop="eventType">
        <el-input
          v-model="queryParams.eventType"
          placeholder="请输入 eventType"
          clearable
          style="width: 190px"
          @keyup.enter.native="handleQuery"
        />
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
      <el-form-item label="业务发生时间">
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
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" :columns="columns" />
    </el-row>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
      title="SENT 表示至少一台设备已被通道受理，不代表全部设备已送达。列表与详情均为只读，不提供重发、编辑、删除、导出与统计能力。"
    />

    <el-table v-loading="loading" :data="list">
      <el-table-column label="ID" prop="id" width="80" align="center" v-if="columns[0].visible" />
      <el-table-column label="operationId" prop="operationId" min-width="180" show-overflow-tooltip v-if="columns[1].visible" />
      <el-table-column label="eventType" prop="eventType" min-width="190" show-overflow-tooltip v-if="columns[2].visible" align="center" />
      <el-table-column label="账号ID" prop="accountId" width="130" show-overflow-tooltip v-if="columns[3].visible" />
      <el-table-column label="模板代码" prop="templateCode" min-width="170" show-overflow-tooltip v-if="columns[4].visible" />
      <el-table-column label="状态" width="150" align="center" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <el-tag :type="stateTagType(scope.row.state)" size="mini">
            {{ stateLabel(scope.row.state) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="重试次数" prop="retryCount" width="90" align="center" v-if="columns[6].visible" />
      <el-table-column label="外部结果码" prop="externalCode" width="110" align="center" v-if="columns[7].visible" />
      <el-table-column label="失败原因" prop="failReason" min-width="150" show-overflow-tooltip v-if="columns[8].visible" />
      <el-table-column label="业务发生时间" width="170" align="center" v-if="columns[9].visible" >
        <template slot-scope="scope">{{ time(scope.row.occurredAt) }}</template>
      </el-table-column>
      <el-table-column label="受理时间" width="170" align="center" v-if="columns[10].visible" >
        <template slot-scope="scope">{{ time(scope.row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="90" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button type="text" size="mini" icon="el-icon-view" @click="handleDetail(scope.row)">详情</el-button>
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

    <push-record-detail-drawer
      :visible.sync="detailVisible"
      :record-id="currentRecordId"
    />
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
/**
 * 推送记录查询页（EDD-UMR-DSN-CR-003 §5.3）。
 *
 * 条件分页复用 umr:push-record:list 权限；详情通过行 id 调用
 * GET /edd-umr/api/mpt/push-record/v1/{id}，仅展示白名单字段。
 */
import { parseTime } from '@/utils/ruoyi'
import { pagePushRecord } from '@/api/edd/umr/pushRecord'
import {
  PUSH_RECORD_STATE_OPTIONS,
  buildPushRecordQuery,
  pushRecordStateLabel,
  pushRecordStateTagType
} from '@/utils/edd/umr/pushRecord'
import PushRecordDetailDrawer from './components/PushRecordDetailDrawer'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "ID" },
  { key: 1, label: "操作标识" },
  { key: 2, label: "事件类型" },
  { key: 3, label: "账号ID" },
  { key: 4, label: "模板代码" },
  { key: 5, label: "状态" },
  { key: 6, label: "重试次数" },
  { key: 7, label: "外部结果码" },
  { key: 8, label: "失败原因" },
  { key: 9, label: "业务发生时间" },
  { key: 10, label: "受理时间" }
];

export default {
  name: 'UmrPushRecord',
  components: { PushRecordDetailDrawer },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("UmrPushRecord", COLUMN_DEFS),
      loading: false,
      showSearch: true,
      total: 0,
      list: [],
      stateOptions: PUSH_RECORD_STATE_OPTIONS,
      dateRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        operationId: undefined,
        accountId: undefined,
        state: undefined,
        eventType: undefined,
        bizKey: undefined
      },
      detailVisible: false,
      currentRecordId: null
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      const query = buildPushRecordQuery({
        pageNum: this.queryParams.pageNum,
        pageSize: this.queryParams.pageSize,
        operationId: this.queryParams.operationId,
        accountId: this.queryParams.accountId,
        state: this.queryParams.state,
        eventType: this.queryParams.eventType,
        bizKey: this.queryParams.bizKey,
        dateRange: this.dateRange
      })
      pagePushRecord(query)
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
      this.queryParams.operationId = undefined
      this.queryParams.accountId = undefined
      this.queryParams.state = undefined
      this.queryParams.eventType = undefined
      this.queryParams.bizKey = undefined
      this.dateRange = []
      this.getList()
    },
    handleDetail(row) {
      this.currentRecordId = row.id
      this.detailVisible = true
    },
    stateLabel(state) {
      return pushRecordStateLabel(state)
    },
    stateTagType(state) {
      return pushRecordStateTagType(state)
    },
    time(value) {
      return value ? parseTime(value) : '-'
    }
  }
}
</script>
