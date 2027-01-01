<template>
  <div class="app-container rsms-page">
    <!-- 页面权限（菜单下发）：iov:rsms:vehicle:list -->
    <div class="overview-section">
      <div class="overview-header">
        <span class="overview-title">{{ $t('rsms.vehicle.overviewTitle') }}</span>
        <el-button type="text" icon="el-icon-refresh" size="mini" @click="getOverview">{{ $t('rsms.common.retry') }}</el-button>
      </div>
      <el-alert v-if="overviewError" :title="overviewError" type="warning" show-icon :closable="false" class="rsms-error" />
      <el-row :gutter="12" v-loading="overviewLoading" class="overview-cards">
        <el-col :xs="12" :sm="8" :md="4" v-for="card in overviewCards" :key="card.key">
          <el-card shadow="hover" class="overview-card">
            <div class="overview-label">{{ card.label }}</div>
            <div class="overview-value" :class="card.className">{{ card.value }}</div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <el-alert v-if="modelOptionsError" :title="modelOptionsError" type="warning" show-icon :closable="false" class="rsms-error">
      <el-button type="text" :loading="modelOptionsLoading" @click="loadModelOptions">{{ $t('rsms.common.retry') }}</el-button>
    </el-alert>

    <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" v-show="showSearch">
      <el-form-item :label="$t('rsms.vehicle.vin')" prop="vin">
        <el-input v-model="queryParams.vin" :placeholder="$t('rsms.vehicle.vinPlaceholder')" clearable style="width: 180px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item :label="$t('rsms.vehicle.modelCode')" prop="modelCode">
        <el-select
          v-model="queryParams.modelCode"
          clearable
          filterable
          :loading="modelOptionsLoading"
          :placeholder="$t('rsms.vehicle.modelSelectPlaceholder')"
          style="width: 200px"
        >
          <el-option v-for="item in modelOptions" :key="item.code" :label="item.label" :value="item.code" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.vehicle.terminalId')" prop="terminalId">
        <el-input v-model="queryParams.terminalId" :placeholder="$t('rsms.vehicle.terminalPlaceholder')" clearable style="width: 150px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item :label="$t('rsms.vehicle.regionCode')" prop="regionCode">
        <region-select v-model="queryParams.regionCode" compact placeholder="地区" style="width: 220px" />
      </el-form-item>
      <el-form-item :label="$t('rsms.vehicle.accessStatus')" prop="accessStatus">
        <el-select v-model="queryParams.accessStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 130px">
          <el-option v-for="item in accessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.vehicle.reportStatus')" prop="reportStatus">
        <el-select v-model="queryParams.reportStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 130px">
          <el-option v-for="item in reportStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">{{ $t('rsms.common.search') }}</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">{{ $t('rsms.common.reset') }}</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          v-hasPermi="['iov:rsms:vehicle:add']"
        >{{ $t('rsms.common.add') }}</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['iov:rsms:vehicle:export']"
        >{{ $t('rsms.common.export') }}</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
    </el-row>

    <el-alert v-if="loadError" :title="loadError" type="error" show-icon :closable="false" class="rsms-error">
      <el-button type="text" @click="getList">{{ $t('rsms.common.retry') }}</el-button>
    </el-alert>

    <el-table v-loading="loading" :data="list" :empty-text="$t('rsms.common.noData')" border>
      <el-table-column :label="$t('rsms.vehicle.vin')" prop="vin" min-width="170" fixed="left" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.vehicle.modelCode')" prop="modelCode" width="110" align="center" />
      <el-table-column :label="$t('rsms.vehicle.terminalId')" prop="terminalId" width="140" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.vehicle.regionCode')" prop="regionCode" width="100" align="center" />
      <el-table-column :label="$t('rsms.vehicle.protocolVersion')" prop="protocolVersion" width="150" align="center">
        <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.vehicle.accessStatus')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="accessStatusTagType(scope.row.accessStatus)" size="mini">{{ accessStatusLabel(scope.row.accessStatus) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.vehicle.reportStatus')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="reportStatusTagType(scope.row.reportStatus)" size="mini">{{ reportStatusLabel(scope.row.reportStatus) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.vehicle.clientPlatformIds')" min-width="190" show-overflow-tooltip>
        <template slot-scope="scope">{{ clientPlatformsText(scope.row) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.vehicle.lastReceiveTime')" width="160" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.lastReceiveTime) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.vehicle.anomalyReason')" prop="abnormalReason" min-width="160" show-overflow-tooltip>
        <template slot-scope="scope">{{ vehicleAbnormalReason(scope.row) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.actions')" width="180" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
            v-hasPermi="['iov:rsms:vehicle:query']"
          >{{ $t('rsms.common.detail') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
            v-hasPermi="['iov:rsms:vehicle:edit']"
          >{{ $t('rsms.common.edit') }}</el-button>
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

    <!-- 车辆详情抽屉 -->
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.vehicle.detailTitle')" size="640px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false">
          <el-button type="text" @click="loadVehicleDetail(currentVin)">{{ $t('rsms.common.retry') }}</el-button>
        </el-alert>
        <template v-else>
          <div class="section-title">{{ $t('rsms.vehicle.basicInfo') }}</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item :label="$t('rsms.vehicle.vin')">{{ safeText(detail.vin || currentVin) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.modelCode')">{{ safeText(detail.modelCode) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.powerType')">{{ powerTypeLabel(detail.powerType) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.terminalId')">{{ safeText(detail.terminalId) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.enterpriseCode')">{{ safeText(detail.enterpriseCode) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.regionCode')">{{ safeText(detail.regionCode) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.vehicle.accessInfo') }}</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item :label="$t('rsms.vehicle.protocolVersion')">{{ protocolVersionLabel(detail.protocolVersion) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.accessStatus')">{{ accessStatusLabel(detail.accessStatus) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.effectiveFrom')">{{ formatTime(detail.effectiveFrom) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.anomalyReason')">{{ vehicleAbnormalReason(detail) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.vehicle.targetInfo') }}</div>
          <el-table :data="targetAssociations" size="mini" border :empty-text="$t('rsms.vehicle.noTarget')">
            <el-table-column :label="$t('rsms.vehicle.clientPlatformId')" width="110" align="center">
              <template slot-scope="scope">{{ safeText(scope.row.clientPlatformId || scope.row.targetId || scope.row.id) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.vehicle.clientPlatformCode')" min-width="130" show-overflow-tooltip>
              <template slot-scope="scope">{{ safeText(scope.row.clientPlatformCode || scope.row.code) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.vehicle.uniqueCode')" min-width="140" show-overflow-tooltip>
              <template slot-scope="scope">{{ safeText(scope.row.uniqueCode) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.vehicle.serverPlatformCode')" min-width="140" show-overflow-tooltip>
              <template slot-scope="scope">{{ safeText(scope.row.serverPlatformCode) }} / {{ safeText(scope.row.serverPlatformName) }}</template>
            </el-table-column>
            <el-table-column label="协议版本" width="140" align="center">
              <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="100" align="center">
              <template slot-scope="scope">{{ accessStatusLabel(scope.row.accessStatus || scope.row.status) }}</template>
            </el-table-column>
            <el-table-column label="生效时间" width="150" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.effectiveFrom) }}</template>
            </el-table-column>
          </el-table>

          <div class="section-title">{{ $t('rsms.vehicle.regulatoryData') }}</div>
          <div class="query-actions">
            <el-button size="mini" :loading="dataQueryLoading" @click="handleLatestState">{{ $t('rsms.vehicle.latestState') }}</el-button>
            <el-date-picker
              v-model="dataTimeRange"
              size="mini"
              style="width: 330px"
              value-format="yyyy-MM-dd HH:mm:ss"
              :default-time="['00:00:00', '23:59:59']"
              type="datetimerange"
              range-separator="-"
              :start-placeholder="$t('rsms.common.startTime')"
              :end-placeholder="$t('rsms.common.endTime')"
            />
            <el-button size="mini" :loading="dataQueryLoading" @click="handleTrajectory">{{ $t('rsms.vehicle.trajectory') }}</el-button>
            <el-button size="mini" :loading="dataQueryLoading" @click="handleEnergy">{{ $t('rsms.vehicle.energy') }}</el-button>
          </div>
          <el-alert v-if="dataQueryError" :title="dataQueryError" type="warning" show-icon :closable="false" class="rsms-error" />
          <el-descriptions :column="1" border size="small" class="data-block">
            <el-descriptions-item :label="$t('rsms.vehicle.latestState')">
              <pre class="json-block">{{ prettyJson(latestState) }}</pre>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.trajectory')">
              <pre class="json-block">{{ prettyJson(trajectoryData) }}</pre>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.energy')">
              <pre class="json-block">{{ prettyJson(energyData) }}</pre>
            </el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.vehicle.recentInfo') }}</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item :label="$t('rsms.vehicle.lastSamplingTime')">{{ formatTime(detail.lastSamplingTime) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.lastReceiveTime')">{{ formatTime(detail.lastReceiveTime) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.lastForwardTime')">{{ formatTime(detail.lastForwardTime) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.vehicle.lastAckTime')">{{ formatTime(detail.lastAckTime) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.vehicle.historyTitle') }}</div>
          <el-table :data="accessHistory" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column label="协议版本" width="140" align="center">
              <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
            </el-table-column>
            <el-table-column label="准入状态" width="100" align="center">
              <template slot-scope="scope">{{ accessStatusLabel(scope.row.accessStatus || scope.row.status) }}</template>
            </el-table-column>
            <el-table-column label="生效时间" width="150" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.effectiveFrom) }}</template>
            </el-table-column>
            <el-table-column label="创建时间" min-width="150" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.createTime) }}</template>
            </el-table-column>
          </el-table>
          <el-table :data="targetHistory" size="mini" border :empty-text="$t('rsms.common.noData')" style="margin-top: 8px">
            <el-table-column label="目标平台" min-width="140">
              <template slot-scope="scope">{{ targetLabel(scope.row) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="100" align="center">
              <template slot-scope="scope">{{ safeText(scope.row.action || scope.row.operation) }}</template>
            </el-table-column>
            <el-table-column label="生效时间" min-width="150" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.effectiveFrom || scope.row.createTime) }}</template>
            </el-table-column>
          </el-table>
        </template>
      </div>
    </detail-drawer>

    <!-- 新增/编辑准入弹窗 -->
    <el-dialog :title="formTitle" :visible.sync="open" width="680px" append-to-body :close-on-click-modal="false" @close="cancel">
      <el-form ref="form" :model="form" :rules="rules" label-width="120px" size="small">
        <el-form-item :label="$t('rsms.vehicle.vin')" prop="vin">
          <el-input v-model="form.vin" :disabled="Boolean(form.id)" :placeholder="$t('rsms.vehicle.vinPlaceholder')" maxlength="17" />
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.modelCode')" prop="modelCode">
          <el-select
            v-model="form.modelCode"
            filterable
            clearable
            :loading="modelOptionsLoading"
            :placeholder="$t('rsms.vehicle.modelSelectPlaceholder')"
            style="width: 100%"
          >
            <el-option
              v-for="item in formModelOptions"
              :key="item.code"
              :label="item.label"
              :value="item.code"
            />
          </el-select>
          <div v-if="modelOptionsError" class="form-tip form-tip-error">
            {{ modelOptionsError }}
            <el-button type="text" size="mini" :loading="modelOptionsLoading" @click="loadModelOptions">{{ $t('rsms.common.retry') }}</el-button>
          </div>
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.powerType')" prop="powerType">
          <el-select v-model="form.powerType" clearable :placeholder="$t('rsms.vehicle.powerTypePlaceholder')" style="width: 100%">
            <el-option v-for="item in powerTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.terminalId')" prop="terminalId">
          <el-input v-model="form.terminalId" :placeholder="$t('rsms.vehicle.terminalPlaceholder')" maxlength="64" />
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.enterpriseCode')" prop="enterpriseCode">
          <el-input v-model="form.enterpriseCode" maxlength="64" />
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.regionCode')" prop="regionCode">
          <region-select v-model="form.regionCode" placeholder="请选择省/市/区县" />
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.protocolVersion')" prop="protocolVersion">
          <el-select v-model="form.protocolVersion" style="width: 100%">
            <el-option v-for="item in protocolVersionOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.accessStatus')" prop="accessStatus">
          <el-select v-model="form.accessStatus" style="width: 100%">
            <el-option v-for="item in accessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.effectiveFrom')" prop="effectiveFrom">
          <el-date-picker
            v-model="form.effectiveFrom"
            type="datetime"
            value-format="yyyy-MM-dd HH:mm:ss"
            style="width: 100%"
            placeholder="请选择生效时间"
          />
        </el-form-item>
        <el-form-item :label="$t('rsms.vehicle.clientPlatformIds')" prop="clientPlatformIds">
          <el-select
            v-model="form.clientPlatformIds"
            multiple
            filterable
            style="width: 100%"
            :placeholder="$t('rsms.vehicle.targetPlaceholder')"
          >
            <el-option
              v-for="item in clientPlatformOptions"
              :key="String(item.id)"
              :label="clientPlatformOptionLabel(item)"
              :value="clientPlatformOptionValue(item)"
            />
          </el-select>
          <div class="form-tip">{{ $t('rsms.vehicle.targetTip') }}</div>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="cancel">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button type="primary" size="small" :loading="submitLoading" @click="submitForm">{{ $t('rsms.common.save') }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// 页面权限（菜单下发）：iov:rsms:vehicle:list
// 按钮权限：iov:rsms:vehicle:query / add / edit / export
import { saveAs } from 'file-saver'
import {
  listVehicles,
  getVehicle,
  addVehicle,
  updateVehicle,
  getVehicleHistory,
  getVehicleLatestState,
  getVehicleTrajectory,
  getVehicleEnergy,
  exportVehicles,
  listClientPlatforms,
  getOpsOverview
} from '@/api/iov/rsms'
import { listModel } from '@/api/mdm/model'
import {
  VEHICLE_ACCESS_STATUS_OPTIONS,
  REPORT_STATUS_OPTIONS,
  PROTOCOL_VERSION_OPTIONS,
  POWER_TYPE_OPTIONS,
  normalizePowerTypeValue,
  powerTypeLabel as formatPowerTypeLabel,
  normalizeModelOptions,
  ensureModelOption,
  VEHICLE_EXPORT_COLUMNS,
  normalizePageResponse,
  normalizeListResponse,
  unwrapApiData,
  cleanQueryParams,
  buildVehiclePayload,
  validateVehicleForm,
  isVersionConflictError,
  applyLatestRowVersion,
  normalizeOpsOverview,
  normalizeIdList,
  applyTimeRange,
  targetDisplay,
  vehicleRowNeedsTargetDetail,
  mergeVehicleTargetSummary,
  vehicleClientPlatformsText,
  vehicleAbnormalReason,
  accessStatusLabel,
  accessStatusTagType,
  reportStatusLabel,
  reportStatusTagType,
  protocolVersionLabel,
  toCsv,
  csvFileName,
  prettyJson,
  safeText
} from '@/utils/iov/rsms'
import RegionSelect from '../components/RegionSelect.vue'

function toTargetIdList(value) {
  return normalizeIdList(value)
}

function defaultForm() {
  return {
    id: undefined,
    vin: '',
    modelCode: '',
    powerType: '',
    terminalId: '',
    enterpriseCode: '',
    regionCode: '',
    protocolVersion: '2025',
    accessStatus: 'PENDING',
    effectiveFrom: '',
    clientPlatformIds: [],
    targetIds: '',
    rowVersion: undefined
  }
}

export default {
  name: 'RsmsVehicle',
  components: { RegionSelect },
  data() {
    return {
      loading: false,
      detailLoading: false,
      submitLoading: false,
      exportLoading: false,
      overviewLoading: false,
      overviewError: '',
      overview: {},
      showSearch: true,
      loadError: '',
      total: 0,
      list: [],
      listRequestSeq: 0,
      targetDetailRequested: {},
      accessStatusOptions: VEHICLE_ACCESS_STATUS_OPTIONS,
      reportStatusOptions: REPORT_STATUS_OPTIONS,
      protocolVersionOptions: PROTOCOL_VERSION_OPTIONS,
      clientPlatformOptions: [],
      modelOptions: [],
      modelOptionsLoading: false,
      modelOptionsError: '',
      latestState: null,
      trajectoryData: null,
      energyData: null,
      dataTimeRange: [],
      dataQueryLoading: false,
      dataQueryError: '',
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        vin: undefined,
        modelCode: undefined,
        terminalId: undefined,
        regionCode: undefined,
        accessStatus: undefined,
        reportStatus: undefined
      },
      detailOpen: false,
      detailError: '',
      detail: {},
      history: {},
      currentVin: '',
      open: false,
      formTitle: '',
      form: defaultForm(),
      rules: {
        vin: [{ required: true, message: '请输入 VIN', trigger: 'blur' }],
        modelCode: [{ required: true, message: '请选择车型编码', trigger: 'change' }],
        protocolVersion: [{ required: true, message: '请选择协议版本', trigger: 'change' }],
        accessStatus: [{ required: true, message: '请选择准入状态', trigger: 'change' }],
        effectiveFrom: [{ required: true, message: '请选择生效时间', trigger: 'change' }]
      }
    }
  },
  computed: {
    powerTypeOptions() {
      return POWER_TYPE_OPTIONS.map(item => ({
        value: item.value,
        label: this.$t(item.labelKey)
      }))
    },
    formModelOptions() {
      return ensureModelOption(this.modelOptions, this.form.modelCode)
    },
    overviewCards() {
      const data = normalizeOpsOverview(this.overview)
      return [
        { key: 'platformConnection', label: this.$t('rsms.vehicle.platformConnection'), value: data.platformConnection },
        { key: 'backlog', label: this.$t('rsms.vehicle.backlog'), value: data.backlog, className: Number(data.backlog) > 0 ? 'warn' : '' },
        { key: 'failureRate', label: this.$t('rsms.vehicle.failureRate'), value: data.failureRate },
        { key: 'offlineVehicles', label: this.$t('rsms.vehicle.offlineVehicles'), value: data.offlineVehicles, className: Number(data.offlineVehicles) > 0 ? 'danger' : '' },
        { key: 'certExpiring', label: this.$t('rsms.vehicle.certExpiring'), value: data.certExpiring, className: Number(data.certExpiring) > 0 ? 'warn' : '' },
        { key: 'resendTasks', label: this.$t('rsms.vehicle.resendTasks'), value: data.resendTasks }
      ]
    },
    targetAssociations() {
      const detail = this.detail || {}
      return detail.targets || detail.targetAssociations || detail.vehicleTargets || []
    },
    accessHistory() {
      const history = this.history || {}
      const detail = this.detail || {}
      return history.accessHistory || history.accesses || detail.accessHistory || []
    },
    targetHistory() {
      const history = this.history || {}
      const detail = this.detail || {}
      return history.targetHistory || history.targets || detail.targetHistory || []
    }
  },
  created() {
    this.getOverview()
    this.loadModelOptions()
    this.loadClientPlatformOptions()
    this.getList()
  },
  methods: {
    accessStatusLabel,
    accessStatusTagType,
    reportStatusLabel,
    reportStatusTagType,
    protocolVersionLabel,
    powerTypeLabel(value) {
      return formatPowerTypeLabel(value, key => this.$t(key))
    },
    prettyJson,
    safeText,
    vehicleAbnormalReason,
    formatTime(value) {
      if (!value) return '--'
      const formatted = this.parseTime(value, '{y}-{m}-{d} {h}:{i}:{s}')
      return formatted || String(value)
    },
    targetLabel(row) {
      if (!row) return '--'
      if (typeof row === 'string' || typeof row === 'number') {
        const matched = this.clientPlatformOptions.find(item => String(item.id) === String(row))
        return matched ? targetDisplay(matched) : String(row)
      }
      return targetDisplay(row)
    },
    clientPlatformOptionLabel(item) {
      if (!item) return ''
      const unique = item.uniqueCode || item.clientPlatformCode || item.code || item.id
      const platform = item.serverPlatformCode || item.serverPlatformName || ''
      return platform ? unique + ' / ' + platform : String(unique)
    },
    clientPlatformOptionValue(item) {
      if (!item || item.id === undefined || item.id === null) return ''
      return String(item.id)
    },
    clientPlatformsText(row) {
      return vehicleClientPlatformsText(row, item => this.targetLabel(item))
    },
    loadMissingVehicleTargets(rows, requestSeq) {
      const list = Array.isArray(rows) ? rows : []
      const pending = list.filter(row => row && row.vin && vehicleRowNeedsTargetDetail(row))
      if (pending.length === 0) return
      const activeSeq = requestSeq === undefined ? this.listRequestSeq : requestSeq
      const concurrency = 4
      let cursor = 0
      const applyMerged = (row, detail) => {
        if (activeSeq !== this.listRequestSeq) return
        if (!vehicleRowNeedsTargetDetail(row)) return
        const merged = mergeVehicleTargetSummary(row, detail)
        const reactiveKeys = ['targets', 'clientPlatformIds', 'targetIds', 'uniqueCode', 'clientPlatformCode', 'clientPlatformCodes']
        reactiveKeys.forEach(key => {
          if (merged[key] !== undefined && row[key] !== merged[key]) {
            this.$set(row, key, merged[key])
          }
        })
      }
      const runNext = () => {
        if (activeSeq !== this.listRequestSeq) return
        if (cursor >= pending.length) return
        const row = pending[cursor]
        cursor += 1
        const vin = row.vin
        if (this.targetDetailRequested[vin]) {
          runNext()
          return
        }
        this.targetDetailRequested[vin] = true
        getVehicle(vin).then(response => {
          const detail = unwrapApiData(response) || {}
          applyMerged(row, detail)
        }).catch(err => {
          // 单行补充失败不影响其他行与列表，保持原行展示（如 '--'）
          // eslint-disable-next-line no-console
          console.warn('[RsmsVehicle] 补充车辆目标平台信息失败', vin, err)
        }).finally(runNext)
      }
      const initial = Math.min(concurrency, pending.length)
      for (let i = 0; i < initial; i += 1) runNext()
    },
    loadModelOptions() {
      this.modelOptionsLoading = true
      this.modelOptionsError = ''
      listModel({ page: 1, size: 1000, includeInactive: false }).then(response => {
        this.modelOptions = normalizeModelOptions(response)
      }).catch(err => {
        this.modelOptions = []
        this.modelOptionsError = (err && err.message) || this.$t('rsms.vehicle.modelOptionsLoadFailed')
      }).finally(() => {
        this.modelOptionsLoading = false
      })
    },
    loadClientPlatformOptions() {
      listClientPlatforms({ pageNum: 1, pageSize: 200 }).then(response => {
        this.clientPlatformOptions = normalizePageResponse(response).records
      }).catch(() => {
        this.clientPlatformOptions = []
      })
    },
    buildDataRangeQuery() {
      const query = {}
      applyTimeRange(query, this.dataTimeRange, 'startTime', 'endTime')
      return cleanQueryParams(query)
    },
    handleLatestState() {
      const vin = this.currentVin || this.detail.vin
      if (!vin) return
      this.dataQueryLoading = true
      this.dataQueryError = ''
      getVehicleLatestState(vin).then(response => {
        this.latestState = unwrapApiData(response) || null
      }).catch(err => {
        this.latestState = null
        this.dataQueryError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.dataQueryLoading = false
      })
    },
    handleTrajectory() {
      const vin = this.currentVin || this.detail.vin
      if (!vin) return
      this.dataQueryLoading = true
      this.dataQueryError = ''
      getVehicleTrajectory(vin, this.buildDataRangeQuery()).then(response => {
        this.trajectoryData = unwrapApiData(response) || []
      }).catch(err => {
        this.trajectoryData = null
        this.dataQueryError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.dataQueryLoading = false
      })
    },
    handleEnergy() {
      const vin = this.currentVin || this.detail.vin
      if (!vin) return
      this.dataQueryLoading = true
      this.dataQueryError = ''
      getVehicleEnergy(vin, this.buildDataRangeQuery()).then(response => {
        this.energyData = unwrapApiData(response) || []
      }).catch(err => {
        this.energyData = null
        this.dataQueryError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.dataQueryLoading = false
      })
    },
    buildQuery() {
      return cleanQueryParams(this.queryParams)
    },
    buildFilterQuery() {
      const query = Object.assign({}, this.queryParams)
      delete query.pageNum
      delete query.pageSize
      return cleanQueryParams(query)
    },
    getOverview() {
      this.overviewLoading = true
      this.overviewError = ''
      getOpsOverview().then(response => {
        this.overview = unwrapApiData(response) || {}
      }).catch(err => {
        this.overview = {}
        this.overviewError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.overviewLoading = false
      })
    },
    getList() {
      this.loading = true
      this.loadError = ''
      this.listRequestSeq += 1
      const requestSeq = this.listRequestSeq
      this.targetDetailRequested = {}
      listVehicles(this.buildQuery()).then(response => {
        if (requestSeq !== this.listRequestSeq) return
        const page = normalizePageResponse(response)
        this.list = page.records
        this.total = page.total
        this.loadMissingVehicleTargets(this.list, requestSeq)
      }).catch(err => {
        if (requestSeq !== this.listRequestSeq) return
        this.list = []
        this.total = 0
        this.loadError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        if (requestSeq === this.listRequestSeq) this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams.vin = undefined
      this.queryParams.modelCode = undefined
      this.queryParams.terminalId = undefined
      this.queryParams.regionCode = undefined
      this.queryParams.accessStatus = undefined
      this.queryParams.reportStatus = undefined
      this.handleQuery()
    },
    loadVehicleDetail(vin) {
      if (!vin) return
      this.currentVin = vin
      this.detailLoading = true
      this.detailError = ''
      Promise.all([
        getVehicle(vin),
        getVehicleHistory(vin).catch(() => null)
      ]).then(([detailRes, historyRes]) => {
        this.detail = unwrapApiData(detailRes) || {}
        this.history = unwrapApiData(historyRes) || {}
      }).catch(err => {
        this.detail = {}
        this.history = {}
        this.detailError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.detailLoading = false
      })
    },
    handleDetail(row) {
      this.detailOpen = true
      this.detail = {}
      this.history = {}
      this.latestState = null
      this.trajectoryData = null
      this.energyData = null
      this.dataTimeRange = []
      this.dataQueryError = ''
      this.loadVehicleDetail(row.vin)
    },
    handleAdd() {
      this.form = defaultForm()
      this.formTitle = this.$t('rsms.vehicle.addTitle')
      this.open = true
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    handleEdit(row) {
      this.form = defaultForm()
      this.form.id = row.vin
      this.form.vin = row.vin
      this.form.modelCode = row.modelCode || ''
      this.form.powerType = normalizePowerTypeValue(row.powerType || '')
      this.form.terminalId = row.terminalId || ''
      this.form.enterpriseCode = row.enterpriseCode || ''
      this.form.regionCode = row.regionCode || ''
      this.form.protocolVersion = row.protocolVersion || '2025'
      this.form.accessStatus = row.accessStatus || 'PENDING'
      this.form.effectiveFrom = row.effectiveFrom ? (this.parseTime(row.effectiveFrom, '{y}-{m}-{d} {h}:{i}:{s}') || '') : ''
      this.form.clientPlatformIds = toTargetIdList(row.clientPlatformIds || row.targetIds)
      this.formTitle = this.$t('rsms.vehicle.editTitle')
      this.open = true
      if (this.clientPlatformOptions.length === 0) this.loadClientPlatformOptions()
      this.submitLoading = true
      getVehicle(row.vin).then(response => {
        const data = unwrapApiData(response) || {}
        this.form.modelCode = data.modelCode || this.form.modelCode
        this.form.powerType = normalizePowerTypeValue(data.powerType || this.form.powerType)
        this.form.terminalId = data.terminalId || this.form.terminalId
        this.form.enterpriseCode = data.enterpriseCode || this.form.enterpriseCode
        this.form.regionCode = data.regionCode || this.form.regionCode
        this.form.protocolVersion = data.protocolVersion || this.form.protocolVersion
        this.form.accessStatus = data.accessStatus || this.form.accessStatus
        this.form.effectiveFrom = data.effectiveFrom ? (this.parseTime(data.effectiveFrom, '{y}-{m}-{d} {h}:{i}:{s}') || this.form.effectiveFrom) : this.form.effectiveFrom
        const targets = data.clientPlatformIds || data.targetIds || (data.targets || []).map(item => {
          if (item && typeof item === 'object') {
            return item.clientPlatformId !== undefined ? item.clientPlatformId : (item.targetId !== undefined ? item.targetId : item.id)
          }
          return item
        })
        this.form.clientPlatformIds = toTargetIdList(targets)
        if (data.rowVersion !== undefined && data.rowVersion !== null) this.form.rowVersion = data.rowVersion
      }).catch(() => {}).finally(() => {
        this.submitLoading = false
      })
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    cancel() {
      this.open = false
      this.form = defaultForm()
    },
    submitForm() {
      if (!this.$refs.form) return
      this.$refs.form.validate(valid => {
        if (!valid) return
        const error = validateVehicleForm(this.form)
        if (error) {
          this.$modal.msgError(error)
          return
        }
        const isEdit = Boolean(this.form.id)
        this.submitLoading = true
        // 编辑保存遇到 610003 版本冲突：拉取最新 rowVersion，仅更新版本号并重试一次
        const submitOnce = allowRetry => {
          const payload = buildVehiclePayload(this.form)
          const request = isEdit
            ? updateVehicle(this.form.vin, payload)
            : addVehicle(payload)
          return request.catch(err => {
            if (!allowRetry || !isEdit || !isVersionConflictError(err)) return Promise.reject(err)
            return getVehicle(this.form.vin).then(response => {
              if (!applyLatestRowVersion(this.form, response)) return Promise.reject(err)
              return submitOnce(false)
            })
          })
        }
        submitOnce(isEdit).then(() => {
          this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
          this.open = false
          this.getList()
          this.getOverview()
        }).catch(() => {}).finally(() => {
          this.submitLoading = false
        })
      })
    },
    handleExport() {
      this.exportLoading = true
      exportVehicles(this.buildFilterQuery()).then(response => {
        const rows = normalizeListResponse(response)
        if (!rows.length) {
          this.$modal.msgWarning(this.$t('rsms.common.exportEmpty'))
          return
        }
        const columns = VEHICLE_EXPORT_COLUMNS.map(col => {
          if (col.key === 'powerType') return Object.assign({}, col, { formatter: value => formatPowerTypeLabel(value) })
          if (col.key === 'protocolVersion') return Object.assign({}, col, { formatter: protocolVersionLabel })
          if (col.key === 'accessStatus') return Object.assign({}, col, { formatter: accessStatusLabel })
          if (col.key === 'reportStatus') return Object.assign({}, col, { formatter: reportStatusLabel })
          if (col.key === 'abnormalReason') {
            return Object.assign({}, col, {
              formatter: (value, row) => vehicleAbnormalReason(row || { abnormalReason: value })
            })
          }
          return col
        })
        const csv = toCsv(columns, rows)
        saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), csvFileName('rsms_vehicles'))
        this.$modal.msgSuccess(this.$t('rsms.common.exportSuccess'))
      }).catch(() => {}).finally(() => {
        this.exportLoading = false
      })
    }
  }
}
</script>

<style scoped>
.overview-section {
  margin-bottom: 16px;
}
.overview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.overview-title {
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
}
.overview-cards {
  min-height: 40px;
}
.overview-card {
  margin-bottom: 8px;
}
.overview-label {
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}
.overview-value {
  font-size: 20px;
  font-weight: 600;
  color: #0f172a;
  margin-top: 6px;
  word-break: break-all;
}
.overview-value.warn {
  color: #d97706;
}
.overview-value.danger {
  color: #dc2626;
}
.rsms-error {
  margin-bottom: 12px;
}
.drawer-body {
  padding: 8px 0 24px;
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  margin: 16px 0 8px;
}
.section-title:first-child {
  margin-top: 0;
}
.query-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.data-block {
  margin-top: 8px;
}
.json-block {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  max-height: 160px;
  overflow: auto;
}
.form-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-top: 4px;
}
.form-tip-error {
  color: #e6a23c;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}
</style>
