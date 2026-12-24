<template>
  <div class="app-container">
    <!-- 查询条件 -->
    <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true">
      <el-form-item label="调用方服务" prop="callerService">
        <el-input
          v-model="queryParams.callerService"
          placeholder="精确匹配，如 edd-mdm"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="业务类型" prop="businessType">
        <el-select v-model="queryParams.businessType" placeholder="全部" clearable style="width: 200px">
          <el-option
            v-for="item in businessTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="默认排除已删除" clearable style="width: 160px">
          <el-option
            v-for="item in statusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="幂等键" prop="requestId">
        <el-input
          v-model="queryParams.requestId"
          placeholder="MDM packageId"
          clearable
          style="width: 200px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="对象键" prop="objectKey">
        <el-input
          v-model="queryParams.objectKey"
          placeholder="精确匹配"
          clearable
          style="width: 220px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="授权时间">
        <el-date-picker
          v-model="dateRange"
          style="width: 240px"
          value-format="timestamp"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-refresh"
          size="mini"
          :loading="loading"
          @click="getList"
        >刷新</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" :columns="columns" />
    </el-row>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
      title="私有资源包存放在独立私有 Bucket，不提供公有访问地址、预览或播放，仅对「已上传」记录签发短期下载地址。列表默认排除已删除记录，显式筛选「已删除」可查询历史。"
    />

    <el-table v-loading="loading" :data="packageList">
      <el-table-column label="调用方服务" prop="callerService" min-width="120" v-if="columns[0].visible" >
        <template slot-scope="scope">{{ scope.row.callerService || '-' }}</template>
      </el-table-column>
      <el-table-column label="业务类型" min-width="180" v-if="columns[1].visible" align="center" >
        <template slot-scope="scope">{{ privatePackageBusinessTypeLabel(scope.row.businessType) }}</template>
      </el-table-column>
      <el-table-column label="状态" width="130" v-if="columns[2].visible" align="center" >
        <template slot-scope="scope">
          <el-tag :type="privatePackageStatusTagType(scope.row.status)" size="mini">
            {{ privatePackageStatusLabel(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="声明大小 / 实际大小" width="190" v-if="columns[3].visible" >
        <template slot-scope="scope">
          {{ formatFileSize(scope.row.sizeBytes) }} / {{ formatFileSize(scope.row.actualSizeBytes) }}
        </template>
      </el-table-column>
      <el-table-column label="幂等键" min-width="160" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <div class="cell-with-copy">
            <span class="cell-ellipsis" :title="scope.row.requestId || '-'">{{ scope.row.requestId || '-' }}</span>
            <el-button
              v-if="scope.row.requestId"
              class="cell-copy"
              type="text"
              size="mini"
              icon="el-icon-document-copy"
              title="复制"
              @click.stop="copyText(scope.row.requestId)"
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="授权时间" width="160" v-if="columns[5].visible" align="center" >
        <template slot-scope="scope">{{ parseTime(scope.row.authorizedAt) || '-' }}</template>
      </el-table-column>
      <el-table-column label="核验完成时间" width="160" v-if="columns[6].visible" align="center" >
        <template slot-scope="scope">{{ parseTime(scope.row.uploadedAt) || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" class-name="small-padding fixed-width" fixed="right" align="center" >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['oss:private-package:query']"
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
          >详情</el-button>
          <el-button
            v-hasPermi="['oss:private-package:download']"
            size="mini"
            type="text"
            icon="el-icon-download"
            :disabled="scope.row.status !== 'UPLOADED'"
            @click="handleDownload(scope.row)"
          >下载</el-button>
          <el-button
            v-hasPermi="['oss:private-package:remove']"
            size="mini"
            type="text"
            icon="el-icon-delete"
            :disabled="scope.row.status === 'DELETED' || scope.row.status === 'FAILED' || scope.row.status === 'EXPIRED'"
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

    <!-- 私有资源包详情 -->
    <el-dialog title="私有资源包详情" :visible.sync="openDetail" width="900px" append-to-body>
      <div v-loading="loadingDetail" style="max-height: 62vh; overflow-y: auto;">
        <el-descriptions title="登记信息" :column="2" border size="small">
          <el-descriptions-item label="对象标识">{{ detail.objectId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="privatePackageStatusTagType(detail.status)" size="mini">
              {{ privatePackageStatusLabel(detail.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="调用方服务">{{ detail.callerService || '-' }}</el-descriptions-item>
          <el-descriptions-item label="业务类型">
            {{ privatePackageBusinessTypeLabel(detail.businessType) }}
          </el-descriptions-item>
          <el-descriptions-item label="幂等键">{{ detail.requestId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="对象键">{{ detail.objectKey || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div style="margin: 16px 0 8px; font-weight: bold;">声明与核验信息</div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="声明类型">{{ detail.contentType || '-' }}</el-descriptions-item>
          <el-descriptions-item label="声明大小">{{ formatFileSize(detail.sizeBytes) }}</el-descriptions-item>
          <el-descriptions-item label="实际大小">{{ formatFileSize(detail.actualSizeBytes) }}</el-descriptions-item>
          <el-descriptions-item label="ETag">{{ detail.etag || '-' }}</el-descriptions-item>
          <el-descriptions-item label="声明 SHA-256" :span="2">
            <span class="mono">{{ detail.sha256Hex || '-' }}</span>
            <el-button
              v-if="detail.sha256Hex"
              size="mini"
              type="text"
              icon="el-icon-document-copy"
              @click="copyText(detail.sha256Hex)"
            >复制</el-button>
          </el-descriptions-item>
          <el-descriptions-item label="核验 SHA-256" :span="2">
            <span class="mono">{{ detail.actualSha256Hex || '-' }}</span>
            <el-button
              v-if="detail.actualSha256Hex"
              size="mini"
              type="text"
              icon="el-icon-document-copy"
              @click="copyText(detail.actualSha256Hex)"
            >复制</el-button>
          </el-descriptions-item>
          <el-descriptions-item label="失败原因">
            {{ privatePackageFailureReasonLabel(detail.failureReason) }}
          </el-descriptions-item>
          <el-descriptions-item label="上传凭证过期时间">{{ parseTime(detail.expiresAt) || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div style="margin: 16px 0 8px; font-weight: bold;">时间与审计</div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="授权登记时间">{{ parseTime(detail.authorizedAt) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="首次受理时间">{{ parseTime(detail.receivedAt) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="核验完成时间">{{ parseTime(detail.uploadedAt) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="删除时间">{{ parseTime(detail.deleteTime) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="删除人">{{ detail.deleteBy || '-' }}</el-descriptions-item>
        </el-descriptions>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button
          v-if="detail.status === 'UPLOADED'"
          type="primary"
          size="small"
          icon="el-icon-download"
          @click="handleDownload(detail)"
        >获取短期下载地址</el-button>
        <el-button @click="openDetail = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 短期下载地址 -->
    <el-dialog title="短期下载地址" :visible.sync="openDownload" width="640px" append-to-body>
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        style="margin-bottom: 12px"
        title="下载地址为私有 Bucket 的短期预签名 GET，仅在有效期内可用；请勿转发或长期保存。"
      />
      <div v-loading="loadingDownload" style="min-height: 60px; word-break: break-all;">
        <template v-if="download.downloadUrl">
          <div style="margin-bottom: 8px;">
            <span class="upload-tip">过期时间：</span>{{ parseTime(download.expiresAt) || '-' }}
          </div>
          <el-input :value="download.downloadUrl" type="textarea" :rows="3" readonly />
        </template>
        <el-empty v-else description="未获取到下载地址（仅已上传对象可签发）" :image-size="80" />
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button
          v-if="download.downloadUrl"
          type="primary"
          size="small"
          icon="el-icon-download"
          @click="openDownloadUrl"
        >立即下载</el-button>
        <el-button
          v-if="download.downloadUrl"
          size="small"
          icon="el-icon-document-copy"
          @click="copyText(download.downloadUrl)"
        >复制地址</el-button>
        <el-button @click="openDownload = false">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listPrivatePackage,
  getPrivatePackage,
  generatePrivatePackageDownloadUrl,
  delPrivatePackage
} from '@/api/edd/oss/privatePackage'
import {
  PRIVATE_PACKAGE_STATUS_OPTIONS,
  PRIVATE_PACKAGE_BUSINESS_TYPE_OPTIONS,
  privatePackageStatusLabel,
  privatePackageStatusTagType,
  privatePackageBusinessTypeLabel,
  privatePackageFailureReasonLabel,
  formatFileSize
} from '@/views/edd/oss/oss-options'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "调用方服务" },
  { key: 1, label: "业务类型" },
  { key: 2, label: "状态" },
  { key: 3, label: "声明大小 / 实际大小" },
  { key: 4, label: "幂等键" },
  { key: 5, label: "授权时间" },
  { key: 6, label: "核验完成时间" }
];

export default {
  name: 'OssPrivatePackage',
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("OssPrivatePackage", COLUMN_DEFS),
      statusOptions: PRIVATE_PACKAGE_STATUS_OPTIONS,
      businessTypeOptions: PRIVATE_PACKAGE_BUSINESS_TYPE_OPTIONS,
      loading: false,
      loadingDetail: false,
      loadingDownload: false,
      showSearch: true,
      total: 0,
      packageList: [],
      detail: {},
      download: {},
      dateRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        callerService: undefined,
        businessType: undefined,
        status: undefined,
        requestId: undefined,
        objectKey: undefined
      },
      openDetail: false,
      openDownload: false
    }
  },
  created() {
    this.getList()
  },
  methods: {
    privatePackageStatusLabel,
    privatePackageStatusTagType,
    privatePackageBusinessTypeLabel,
    privatePackageFailureReasonLabel,
    formatFileSize,
    /** 查询私有资源包列表 */
    getList() {
      this.loading = true
      listPrivatePackage(this.buildQueryParams()).then(response => {
        const data = response.data || {}
        this.packageList = Array.isArray(data.items) ? data.items : []
        this.total = data.total || 0
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    /** 组装查询参数：日期范围转换为授权时间 epoch 毫秒上下界（结束日含当天） */
    buildQueryParams() {
      const params = Object.assign({}, this.queryParams)
      if (Array.isArray(this.dateRange) && this.dateRange.length === 2 && this.dateRange[0] && this.dateRange[1]) {
        params.authorizedBeginTime = Number(this.dateRange[0])
        params.authorizedEndTime = Number(this.dateRange[1]) + 24 * 60 * 60 * 1000 - 1
      }
      return params
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.dateRange = []
      this.resetForm('queryForm')
      this.handleQuery()
    },
    /** 详情 */
    handleDetail(row) {
      this.openDetail = true
      this.loadingDetail = true
      this.detail = {}
      getPrivatePackage(row.objectId).then(response => {
        this.detail = response.data || {}
        this.loadingDetail = false
      }).catch(() => {
        this.loadingDetail = false
        this.openDetail = false
      })
    },
    /** 获取短期下载地址：仅已上传对象可签发 */
    handleDownload(row) {
      this.openDownload = true
      this.loadingDownload = true
      this.download = {}
      generatePrivatePackageDownloadUrl(row.objectId).then(response => {
        this.download = response.data || {}
        this.loadingDownload = false
      }).catch(() => {
        this.loadingDownload = false
        this.openDownload = false
      })
    },
    openDownloadUrl() {
      if (!this.download.downloadUrl) return
      window.open(this.download.downloadUrl, '_blank', 'noopener,noreferrer')
    },
    /** 删除：先删 COS 对象，成功后记录置为已删除且不可恢复 */
    handleDelete(row) {
      const label = row.requestId || row.objectId
      const message = row.status === 'AUTHORIZED'
        ? '确认清理「' + label + '」？该记录尚未完成上传核验，将尝试删除 COS 对象并把记录置为已删除且不可恢复。'
        : '确认删除私有资源包「' + label + '」？该操作将先删除 COS 对象，再把记录置为已删除且不可恢复。'
      this.$modal.confirm(message)
        .then(() => delPrivatePackage(row.objectId))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    },
    /** 复制文本到剪贴板 */
    copyText(text) {
      if (!text) return
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          this.$modal.msgSuccess('复制成功')
        }).catch(() => {
          this.$modal.msgError('复制失败')
        })
      } else {
        const input = document.createElement('textarea')
        input.value = text
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        this.$modal.msgSuccess('复制成功')
      }
    }
  }
}
</script>

<style scoped>
.upload-tip {
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
}

.mono {
  font-family: Menlo, Consolas, monospace;
  word-break: break-all;
}

.cell-with-copy {
  display: flex;
  align-items: center;
  min-width: 0;
}

.cell-with-copy .cell-ellipsis {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.cell-with-copy .cell-copy {
  flex: none;
  margin-left: 2px;
  padding: 0;
  font-size: 14px;
}
</style>
