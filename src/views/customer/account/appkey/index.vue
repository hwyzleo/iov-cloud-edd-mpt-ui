<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch">
      <el-form-item label="账号 ID" prop="userId">
        <el-input
          v-model="queryParams.userId"
          placeholder="请输入账号 ID"
          clearable
          style="width: 220px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="AppId" prop="appId">
        <el-input
          v-model="queryParams.appId"
          placeholder="请输入 AppId"
          clearable
          style="width: 320px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>

    <el-alert
      v-if="loadError"
      title="AppKey 加载失败，请稍后重试或检查权限"
      type="error"
      :closable="false"
      show-icon
      class="mb8"
    />

    <el-table v-loading="loading" :data="appKeyList">
      <el-table-column label="AppId" prop="appId" min-width="320" show-overflow-tooltip v-if="columns[0].visible" />
      <el-table-column label="账号 ID" prop="userId" width="160" show-overflow-tooltip v-if="columns[1].visible" />
      <el-table-column label="客户端 ID" prop="clientId" width="140" show-overflow-tooltip v-if="columns[2].visible" />
      <el-table-column label="设备 ID" prop="deviceId" width="160" show-overflow-tooltip v-if="columns[3].visible" />
      <el-table-column label="设备指纹摘要" prop="deviceFingerprintDigest" width="180" show-overflow-tooltip v-if="columns[4].visible" />
      <el-table-column label="Secret 版本" prop="secretVersion" width="100" align="center" v-if="columns[5].visible" />
      <el-table-column label="状态" prop="status" width="100" align="center" v-if="columns[6].visible" >
        <template slot-scope="scope">
          <el-tag :type="statusTagType(scope.row.status)">{{ statusLabel(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="签发时间" align="center" prop="issuedAt" width="160" v-if="columns[7].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.issuedAt) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="过期时间" align="center" prop="expiresAt" width="160" v-if="columns[8].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.expiresAt) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="吊销时间" align="center" prop="revokedAt" width="160" v-if="columns[9].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.revokedAt) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="吊销原因" prop="revokeReason" width="160" show-overflow-tooltip v-if="columns[10].visible" />
      <el-table-column label="操作" align="center" width="100" class-name="small-padding fixed-width" fixed="right" >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['user:account:app-key:revoke']"
            size="mini"
            type="text"
            icon="el-icon-circle-close"
            :disabled="scope.row.status === 'REVOKED'"
            @click="handleRevoke(scope.row)"
          >吊销</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import { listAppKeys, revokeAppKey } from '@/api/customer/account/appkey'

const STATUS_LABELS = {
  ACTIVE: '活跃',
  ROTATED: '已轮换',
  REVOKED: '已吊销',
  EXPIRED: '已过期'
}

const STATUS_TAGS = {
  ACTIVE: 'success',
  ROTATED: 'info',
  REVOKED: 'danger',
  EXPIRED: 'warning'
}

const DEFAULT_REVOKE_REASON = 'OPERATION_REVOKE'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "应用ID" },
  { key: 1, label: "账号 ID" },
  { key: 2, label: "客户端 ID" },
  { key: 3, label: "设备 ID" },
  { key: 4, label: "设备指纹摘要" },
  { key: 5, label: "Secret 版本" },
  { key: 6, label: "状态" },
  { key: 7, label: "签发时间" },
  { key: 8, label: "过期时间" },
  { key: 9, label: "吊销时间" },
  { key: 10, label: "吊销原因" }
];

export default {
  name: 'AppKey',
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("AppKey", COLUMN_DEFS),
      loading: false,
      loadError: false,
      showSearch: true,
      total: 0,
      appKeyList: [],
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        userId: undefined,
        appId: undefined
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      this.loadError = false
      listAppKeys(this.queryParams).then(response => {
        const data = response.data || {}
        this.appKeyList = data.items || []
        this.total = data.total || 0
      }).catch(() => {
        // 加载失败必须显式提示，不得静默表现为“无数据”
        this.appKeyList = []
        this.total = 0
        this.loadError = true
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams.pageNum = 1
      this.queryParams.userId = undefined
      this.queryParams.appId = undefined
      this.getList()
    },
    handleRevoke(row) {
      this.$modal.confirm('确认吊销 AppId「' + row.appId + '」？吊销后该密钥立即不可用于验签查询且不可恢复。')
        .then(() => revokeAppKey(row.appId, DEFAULT_REVOKE_REASON))
        .then(() => {
          this.$modal.msgSuccess('吊销成功')
          this.getList()
        })
        .catch(() => {})
    },
    statusLabel(status) {
      return STATUS_LABELS[status] || status || '-'
    },
    statusTagType(status) {
      return STATUS_TAGS[status] || 'info'
    }
  }
}
</script>
