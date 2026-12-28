<template>
  <div class="app-container">
    <div v-hasPermi="['iov:es:log:query']">
      <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true" label-width="76px">
        <el-form-item label="对象类型" prop="objectType">
          <el-select v-model="queryParams.objectType" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="item in objectTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="对象ID" prop="objectId">
          <el-input v-model="queryParams.objectId" placeholder="请输入对象内部ID" clearable style="width: 180px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="操作人ID" prop="operatorId">
          <el-input v-model="queryParams.operatorId" placeholder="请输入操作人ID" clearable style="width: 180px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="操作时间">
          <el-date-picker
            v-model="timeRange"
            type="datetimerange"
            value-format="yyyy-MM-dd HH:mm:ss"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 340px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
          <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5">
          <span class="es-hint">操作记录来自 IOV-ES 业务操作日志，可按对象类型、对象ID、操作人与时间范围检索。</span>
        </el-col>
        <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="logList">
        <el-table-column v-if="columns[0].visible" label="操作时间" width="160" align="center">
          <template slot-scope="scope">
            <span>{{ timeText(scope.row.operateTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[1].visible" label="操作人" min-width="130" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ scope.row.operatorName || scope.row.operatorId || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[2].visible" label="对象类型" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="tagOf(objectTypeOptions, scope.row.objectType)" size="mini">{{ labelOf(objectTypeOptions, scope.row.objectType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[3].visible" label="对象" min-width="170" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ scope.row.objectCode || scope.row.objectId || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[4].visible" label="动作" width="120" align="center">
          <template slot-scope="scope">
            <span>{{ actionText(scope.row.action) }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[5].visible" label="摘要" prop="detail" min-width="220" show-overflow-tooltip />
        <el-table-column v-if="columns[6].visible" label="请求追踪号" prop="requestId" width="180" show-overflow-tooltip />
      </el-table>

      <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />
    </div>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  OBJECT_TYPE_OPTIONS,
  optionLabel,
  optionTag,
  actionLabel,
  normalizeQuery,
  normalizeDateTime
} from '../esMeta'
import { listLog } from '@/api/iov/es/log'

const COLUMN_DEFS = [
  { key: 0, label: '操作时间' },
  { key: 1, label: '操作人' },
  { key: 2, label: '对象类型' },
  { key: 3, label: '对象' },
  { key: 4, label: '动作' },
  { key: 5, label: '摘要' },
  { key: 6, label: '请求追踪号' }
]

export default {
  name: 'IovEsLog',
  data() {
    return {
      columns: loadListColumns('IovEsLog', COLUMN_DEFS),
      showSearch: true,
      loading: false,
      total: 0,
      logList: [],
      objectTypeOptions: OBJECT_TYPE_OPTIONS,
      timeRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        objectType: undefined,
        objectId: undefined,
        operatorId: undefined
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    labelOf(options, value) {
      return optionLabel(options, value)
    },
    tagOf(options, value) {
      return optionTag(options, value)
    },
    actionText(action) {
      return actionLabel(action)
    },
    timeText(value) {
      return this.parseTime(value) || '--'
    },
    buildQuery() {
      const query = normalizeQuery(this.queryParams)
      if (this.timeRange && this.timeRange.length === 2) {
        const startTime = normalizeDateTime(this.timeRange[0])
        const endTime = normalizeDateTime(this.timeRange[1])
        if (startTime) {
          query.startTime = startTime
        }
        if (endTime) {
          query.endTime = endTime
        }
      }
      return query
    },
    getList() {
      this.loading = true
      listLog(this.buildQuery()).then(response => {
        const data = (response && response.data) || {}
        this.logList = data.items || data.list || data.rows || []
        this.total = data.total || 0
      }).catch(() => {
        this.logList = []
        this.total = 0
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.timeRange = []
      this.queryParams = {
        pageNum: 1,
        pageSize: 20,
        objectType: undefined,
        objectId: undefined,
        operatorId: undefined
      }
      this.handleQuery()
    }
  }
}
</script>

<style scoped>
.es-hint {
  font-size: 12px;
  color: #64748b;
  line-height: 28px;
}
</style>
