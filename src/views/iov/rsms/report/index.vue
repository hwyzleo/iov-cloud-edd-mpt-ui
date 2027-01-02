<template>
  <div class="app-container rsms-page">
    <!-- 页面权限（菜单下发）：iov:rsms:report:list -->
    <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" v-show="showSearch">
      <el-form-item :label="$t('rsms.report.standardVersion')" prop="standardVersion">
        <el-select v-model="queryParams.standardVersion" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 170px">
          <el-option v-for="item in standardVersionOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.report.testObject')" prop="testObject">
        <el-input v-model="queryParams.testObject" :placeholder="$t('rsms.report.testObjectPlaceholder')" clearable style="width: 150px" />
      </el-form-item>
      <el-form-item :label="$t('rsms.report.modelCode')" prop="modelCode">
        <el-input v-model="queryParams.modelCode" :placeholder="$t('rsms.report.modelPlaceholder')" clearable style="width: 140px" />
      </el-form-item>
      <el-form-item :label="$t('rsms.report.reportType')" prop="reportType">
        <el-select v-model="queryParams.reportType" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 150px">
          <el-option v-for="item in reportTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.report.result')" prop="result">
        <el-select v-model="queryParams.result" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 130px">
          <el-option v-for="item in resultOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.common.keyword')" prop="keyword">
        <el-input v-model="queryParams.keyword" :placeholder="$t('rsms.report.keywordPlaceholder')" clearable style="width: 160px" @keyup.enter.native="handleQuery" />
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
          v-hasPermi="['iov:rsms:report:add']"
        >{{ $t('rsms.common.add') }}</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-magic-stick"
          size="mini"
          @click="handleOpenGenerate"
          v-hasPermi="['iov:rsms:report:add']"
        >{{ $t('rsms.report.generateReport') }}</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['iov:rsms:report:export']"
        >{{ $t('rsms.common.export') }}</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
    </el-row>

    <el-alert v-if="loadError" :title="loadError" type="error" show-icon :closable="false" class="rsms-error">
      <el-button type="text" @click="getList">{{ $t('rsms.common.retry') }}</el-button>
    </el-alert>

    <el-table v-loading="loading" :data="list" :empty-text="$t('rsms.common.noData')" border>
      <el-table-column label="报告ID" prop="id" width="130" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.report.standardVersion')" prop="standardVersion" width="150" align="center">
        <template slot-scope="scope">{{ protocolVersionLabel(scope.row.standardVersion) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.report.testObject')" prop="testObject" min-width="150" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.report.modelCode')" prop="modelCode" width="120" align="center" />
      <el-table-column :label="$t('rsms.report.reportType')" width="150" align="center">
        <template slot-scope="scope">
          <el-tag :type="reportTypeTagType(scope.row.reportType)" size="mini">{{ reportTypeLabel(scope.row.reportType) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.report.result')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="reportResultTagType(scope.row.result)" size="mini">{{ reportResultLabel(scope.row.result) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="认证口径" width="130" align="center">
        <template slot-scope="scope">
          <el-tag v-if="isAuthorityCertifiedPass(scope.row)" type="success" size="mini">外部认证通过</el-tag>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.report.itemCount')" width="100" align="center">
        <template slot-scope="scope">{{ safeText(scope.row.itemCount, '0') }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.createTime')" width="160" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.createTime) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.actions')" width="220" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
            v-hasPermi="['iov:rsms:report:query']"
          >{{ $t('rsms.common.detail') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
            v-hasPermi="['iov:rsms:report:edit']"
          >{{ $t('rsms.common.edit') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['iov:rsms:report:delete']"
          >{{ $t('rsms.common.delete') }}</el-button>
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

    <!-- 报告详情 -->
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.report.detailTitle')" size="640px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false">
          <el-button type="text" @click="loadReportDetail(currentId)">{{ $t('rsms.common.retry') }}</el-button>
        </el-alert>
        <template v-else>
          <el-alert
            v-if="detail.reportType === 'INTERNAL'"
            :title="$t('rsms.report.internalNotice')"
            type="warning"
            show-icon
            :closable="false"
            class="rsms-error"
          />
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="报告ID">{{ safeText(detail.id || currentId) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.standardVersion')">{{ protocolVersionLabel(detail.standardVersion) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.testObject')">{{ safeText(detail.testObject) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.modelCode')">{{ safeText(detail.modelCode) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.reportType')">
              <el-tag :type="reportTypeTagType(detail.reportType)" size="mini">{{ reportTypeLabel(detail.reportType) }}</el-tag>
              <span class="type-desc">{{ reportTypeDescription(detail.reportType) }}</span>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.result')">
              <el-tag :type="reportResultTagType(detail.result)" size="mini">{{ reportResultLabel(detail.result) }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.environment')">
              <pre class="json-block">{{ prettyJson(detail.environment) }}</pre>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.cases')">
              <pre class="json-block">{{ prettyJson(detail.cases) }}</pre>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.evidence')">
              <pre class="json-block">{{ prettyJson(detail.evidence) }}</pre>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.defects')">
              <pre class="json-block">{{ prettyJson(detail.defects) }}</pre>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.report.reportFile')">{{ safeText(detail.reportFile) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.common.createTime')">{{ formatTime(detail.createTime) }}</el-descriptions-item>
          </el-descriptions>
          <div class="section-title">{{ $t('rsms.report.items') }}</div>
          <el-table :data="detailItems" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column :label="$t('rsms.report.itemCategory')" prop="itemCategory" min-width="110" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.report.itemType')" prop="itemType" min-width="110" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.report.itemCode')" prop="itemCode" min-width="120" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.report.totalDataCount')" prop="totalDataCount" width="100" align="center" />
            <el-table-column :label="$t('rsms.report.errorDataCount')" prop="errorDataCount" width="100" align="center" />
            <el-table-column :label="$t('rsms.report.totalVehicleCount')" prop="totalVehicleCount" width="100" align="center" />
            <el-table-column :label="$t('rsms.report.errorVehicleCount')" prop="errorVehicleCount" width="100" align="center" />
            <el-table-column :label="$t('rsms.report.description')" prop="description" min-width="150" show-overflow-tooltip />
          </el-table>
        </template>
      </div>
    </detail-drawer>

    <!-- 从已有数据生成检测报告弹窗 -->
    <el-dialog
      :title="$t('rsms.report.generateTitle')"
      :visible.sync="generateOpen"
      width="640px"
      append-to-body
      :close-on-click-modal="false"
      @close="cancelGenerate"
    >
      <el-alert
        :title="$t('rsms.report.generateTip')"
        type="info"
        show-icon
        :closable="false"
        class="rsms-error"
      />
      <el-form ref="generateForm" :model="generateForm" label-width="160px" size="small">
        <el-form-item :label="$t('rsms.vehicle.vin')" prop="vin">
          <el-input
            v-model="generateForm.vin"
            :placeholder="$t('rsms.report.generateVinPlaceholder')"
            maxlength="17"
            clearable
          />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.modelCode')" prop="modelCode">
          <el-select
            v-model="generateForm.modelCode"
            clearable
            filterable
            :loading="modelOptionsLoading"
            :placeholder="$t('rsms.report.generateModelPlaceholder')"
            style="width: 100%"
          >
            <el-option
              v-for="item in generateModelOptions"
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
        <el-form-item :label="$t('rsms.report.generateTimeRange')" prop="timeRange">
          <el-date-picker
            v-model="generateForm.timeRange"
            type="datetimerange"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            :start-placeholder="$t('rsms.common.startTime')"
            :end-placeholder="$t('rsms.common.endTime')"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.generateIncludeSimulator')" prop="includeSimulator">
          <el-switch v-model="generateForm.includeSimulator" />
          <div class="form-tip">{{ $t('rsms.report.generateSimulatorTip') }}</div>
        </el-form-item>
        <el-form-item :label="$t('rsms.report.generateProtocolVersion')" prop="protocolVersion">
          <el-select
            v-model="generateForm.protocolVersion"
            clearable
            :placeholder="$t('rsms.common.selectPlaceholder')"
            style="width: 100%"
          >
            <el-option v-for="item in protocolVersionOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="cancelGenerate">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button type="primary" size="small" :loading="generateLoading" @click="submitGenerate">{{ $t('rsms.report.generateReport') }}</el-button>
      </div>
    </el-dialog>

    <!-- 新增/编辑弹窗 -->
    <el-dialog :title="formTitle" :visible.sync="open" width="720px" append-to-body :close-on-click-modal="false" @close="cancel">
      <el-form ref="form" :model="form" :rules="rules" label-width="120px" size="small">
        <el-form-item :label="$t('rsms.report.standardVersion')" prop="standardVersion">
          <el-select v-model="form.standardVersion" style="width: 100%">
            <el-option v-for="item in standardVersionOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.report.testObject')" prop="testObject">
          <el-input v-model="form.testObject" :placeholder="$t('rsms.report.testObjectPlaceholder')" maxlength="128" />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.modelCode')" prop="modelCode">
          <el-input v-model="form.modelCode" :placeholder="$t('rsms.report.modelPlaceholder')" maxlength="64" />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.reportType')" prop="reportType">
          <el-radio-group v-model="form.reportType">
            <el-radio v-for="item in reportTypeOptions" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
          </el-radio-group>
          <div class="form-tip">{{ reportTypeDescription(form.reportType) }}</div>
          <el-alert
            v-if="form.reportType === 'INTERNAL'"
            :title="$t('rsms.report.internalNotice')"
            type="warning"
            show-icon
            :closable="false"
            class="internal-alert"
          />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.result')" prop="result">
          <el-select v-model="form.result" style="width: 100%">
            <el-option v-for="item in resultOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.report.environment')" prop="environment">
          <el-input v-model="form.environment" type="textarea" :rows="2" :placeholder="$t('rsms.report.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.cases')" prop="cases">
          <el-input v-model="form.cases" type="textarea" :rows="3" :placeholder="$t('rsms.report.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.evidence')" prop="evidence">
          <el-input v-model="form.evidence" type="textarea" :rows="2" :placeholder="$t('rsms.report.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.defects')" prop="defects">
          <el-input v-model="form.defects" type="textarea" :rows="2" :placeholder="$t('rsms.report.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.reportFile')" prop="reportFile">
          <el-input v-model="form.reportFile" :placeholder="$t('rsms.report.reportFilePlaceholder')" maxlength="512" />
        </el-form-item>
        <el-form-item :label="$t('rsms.report.items')">
          <el-table :data="form.items" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column :label="$t('rsms.report.itemCategory')" min-width="100">
              <template slot-scope="scope">
                <el-input v-model="scope.row.itemCategory" size="mini" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.report.itemType')" min-width="100">
              <template slot-scope="scope">
                <el-input v-model="scope.row.itemType" size="mini" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.report.itemCode')" min-width="110">
              <template slot-scope="scope">
                <el-input v-model="scope.row.itemCode" size="mini" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.report.totalDataCount')" width="100">
              <template slot-scope="scope">
                <el-input v-model="scope.row.totalDataCount" size="mini" type="number" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.report.errorDataCount')" width="100">
              <template slot-scope="scope">
                <el-input v-model="scope.row.errorDataCount" size="mini" type="number" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.report.totalVehicleCount')" width="100">
              <template slot-scope="scope">
                <el-input v-model="scope.row.totalVehicleCount" size="mini" type="number" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.report.errorVehicleCount')" width="100">
              <template slot-scope="scope">
                <el-input v-model="scope.row.errorVehicleCount" size="mini" type="number" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.report.description')" min-width="120">
              <template slot-scope="scope">
                <el-input v-model="scope.row.description" size="mini" />
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.common.actions')" width="70" align="center">
              <template slot-scope="scope">
                <el-button size="mini" type="text" @click="removeReportItem(scope.$index)">{{ $t('rsms.common.delete') }}</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-button type="primary" plain size="mini" icon="el-icon-plus" class="add-item-btn" @click="addReportItem">{{ $t('rsms.report.addItem') }}</el-button>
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
// 页面权限（菜单下发）：iov:rsms:report:list
// 按钮权限：iov:rsms:report:query / add / edit / delete / export
// reportType 取值明确区分：INTERNAL（内部测试）/ PLATFORM_JOINT（平台联合测试）/ THIRD_PARTY（第三方检测）
// INTERNAL 不得展示为主管方认证通过。
import { saveAs } from 'file-saver'
import {
  listReports,
  getReport,
  addReport,
  updateReport,
  deleteReport,
  exportReports,
  generateReport
} from '@/api/iov/rsms'
import { listModel } from '@/api/mdm/model'
import {
  PROTOCOL_VERSION_OPTIONS,
  REPORT_TYPE_OPTIONS,
  REPORT_RESULT_OPTIONS,
  REPORT_EXPORT_COLUMNS,
  normalizePageResponse,
  normalizeListResponse,
  normalizeModelOptions,
  ensureModelOption,
  formatModelOptionLabel,
  unwrapApiData,
  cleanQueryParams,
  defaultGenerateReportForm,
  defaultGenerateReportTimeRange,
  buildGenerateReportPayload,
  validateGenerateReportForm,
  buildReportPayload,
  validateReportForm,
  protocolVersionLabel,
  reportTypeLabel,
  reportTypeTagType,
  reportTypeDescription,
  reportResultLabel,
  reportResultTagType,
  isAuthorityCertifiedPass,
  toCsv,
  csvFileName,
  prettyJson,
  safeText
} from '@/utils/iov/rsms'

function defaultForm() {
  return {
    id: undefined,
    standardVersion: '2025',
    testObject: '',
    modelCode: '',
    reportType: 'INTERNAL',
    result: 'PENDING',
    environment: '',
    cases: '',
    evidence: '',
    defects: '',
    reportFile: '',
    items: []
  }
}

function isJsonObjectOrArray(value) {
  return value && typeof value === 'object'
}

export default {
  name: 'RsmsReport',
  data() {
    return {
      loading: false,
      detailLoading: false,
      submitLoading: false,
      exportLoading: false,
      showSearch: true,
      loadError: '',
      total: 0,
      list: [],
      standardVersionOptions: PROTOCOL_VERSION_OPTIONS,
      reportTypeOptions: REPORT_TYPE_OPTIONS,
      resultOptions: REPORT_RESULT_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        standardVersion: undefined,
        testObject: undefined,
        modelCode: undefined,
        reportType: undefined,
        result: undefined,
        keyword: undefined
      },
      detailOpen: false,
      detailError: '',
      detail: {},
      currentId: '',
      generateOpen: false,
      generateLoading: false,
      generateForm: defaultGenerateReportForm(),
      modelOptions: [],
      modelOptionsLoading: false,
      modelOptionsError: '',
      protocolVersionOptions: PROTOCOL_VERSION_OPTIONS,
      open: false,
      formTitle: '',
      form: defaultForm(),
      rules: {
        standardVersion: [{ required: true, message: '请选择标准版本', trigger: 'change' }],
        testObject: [{ required: true, message: '请输入测试对象', trigger: 'blur' }],
        modelCode: [{ required: true, message: '请输入车型编码', trigger: 'blur' }],
        reportType: [{ required: true, message: '请选择报告类型', trigger: 'change' }],
        result: [{ required: true, message: '请选择检测结果', trigger: 'change' }]
      }
    }
  },
  computed: {
    detailItems() {
      const detail = this.detail || {}
      return detail.items || detail.reportItems || []
    },
    generateModelOptions() {
      return ensureModelOption(this.modelOptions, this.generateForm.modelCode).map(item => Object.assign({}, item, {
        label: item.label || formatModelOptionLabel(item)
      }))
    }
  },
  created() {
    this.getList()
  },
  methods: {
    protocolVersionLabel,
    reportTypeLabel,
    reportTypeTagType,
    reportTypeDescription,
    reportResultLabel,
    reportResultTagType,
    isAuthorityCertifiedPass,
    prettyJson,
    safeText,
    formatTime(value) {
      if (!value) return '--'
      const formatted = this.parseTime(value, '{y}-{m}-{d} {h}:{i}:{s}')
      return formatted || String(value)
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
    getList() {
      this.loading = true
      this.loadError = ''
      listReports(this.buildQuery()).then(response => {
        const page = normalizePageResponse(response)
        this.list = page.records
        this.total = page.total
      }).catch(err => {
        this.list = []
        this.total = 0
        this.loadError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams.standardVersion = undefined
      this.queryParams.testObject = undefined
      this.queryParams.modelCode = undefined
      this.queryParams.reportType = undefined
      this.queryParams.result = undefined
      this.queryParams.keyword = undefined
      this.handleQuery()
    },
    loadReportDetail(id) {
      if (!id) return
      this.currentId = id
      this.detailLoading = true
      this.detailError = ''
      getReport(id).then(response => {
        this.detail = unwrapApiData(response) || {}
      }).catch(err => {
        this.detail = {}
        this.detailError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.detailLoading = false
      })
    },
    handleDetail(row) {
      this.detailOpen = true
      this.detail = {}
      this.loadReportDetail(row.id)
    },
    loadModelOptions() {
      this.modelOptionsLoading = true
      this.modelOptionsError = ''
      listModel({ page: 1, size: 1000, includeInactive: false }).then(response => {
        this.modelOptions = normalizeModelOptions(response)
      }).catch(err => {
        this.modelOptions = []
        this.modelOptionsError = (err && err.message) || this.$t('rsms.report.modelOptionsLoadFailed')
      }).finally(() => {
        this.modelOptionsLoading = false
      })
    },
    handleOpenGenerate() {
      this.generateForm = defaultGenerateReportForm()
      this.generateForm.timeRange = defaultGenerateReportTimeRange()
      this.generateOpen = true
      this.loadModelOptions()
      this.$nextTick(() => {
        if (this.$refs.generateForm) this.$refs.generateForm.clearValidate()
      })
    },
    cancelGenerate() {
      this.generateOpen = false
      this.generateForm = defaultGenerateReportForm()
    },
    submitGenerate() {
      const error = validateGenerateReportForm(this.generateForm)
      if (error) {
        this.$modal.msgError(error)
        return
      }
      let payload
      try {
        payload = buildGenerateReportPayload(this.generateForm)
      } catch (e) {
        this.$modal.msgError(e.message)
        return
      }
      this.generateLoading = true
      generateReport(payload).then(response => {
        const data = unwrapApiData(response) || {}
        const reportId = data.reportId
        const result = data.result
        const summary = data.summary || {}
        this.generateOpen = false
        this.$modal.msgSuccess(this.$t('rsms.report.generateSuccess') + (result ? '（' + reportResultLabel(result) + '）' : ''))
        if (summary.simulatorAvailable === false && summary.simulatorMessage) {
          this.$modal.msgWarning(summary.simulatorMessage)
        }
        this.getList()
        if (reportId) {
          this.detailOpen = true
          this.detail = {}
          this.loadReportDetail(reportId)
        }
      }).catch(err => {
        this.$modal.msgError((err && err.message) || this.$t('rsms.report.generateFailed'))
      }).finally(() => {
        this.generateLoading = false
      })
    },
    fillForm(data) {
      this.form.standardVersion = data.standardVersion || '2025'
      this.form.testObject = data.testObject || ''
      this.form.modelCode = data.modelCode || ''
      this.form.reportType = data.reportType || 'INTERNAL'
      this.form.result = data.result || 'PENDING'
      this.form.environment = isJsonObjectOrArray(data.environment) ? JSON.stringify(data.environment, null, 2) : (data.environment || '')
      this.form.cases = isJsonObjectOrArray(data.cases) ? JSON.stringify(data.cases, null, 2) : (data.cases || '')
      this.form.evidence = isJsonObjectOrArray(data.evidence) ? JSON.stringify(data.evidence, null, 2) : (data.evidence || '')
      this.form.defects = isJsonObjectOrArray(data.defects) ? JSON.stringify(data.defects, null, 2) : (data.defects || '')
      this.form.reportFile = data.reportFile || ''
      const items = data.items || data.reportItems || []
      this.form.items = Array.isArray(items) ? items.map(item => Object.assign({}, item)) : []
    },
    addReportItem() {
      this.form.items.push({
        itemCategory: '',
        itemType: '',
        itemCode: '',
        totalDataCount: 0,
        errorDataCount: 0,
        totalVehicleCount: 0,
        errorVehicleCount: 0,
        description: ''
      })
    },
    removeReportItem(index) {
      this.form.items.splice(index, 1)
    },
    handleAdd() {
      this.form = defaultForm()
      this.formTitle = this.$t('rsms.report.addTitle')
      this.open = true
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    handleEdit(row) {
      this.form = defaultForm()
      this.form.id = row.id
      this.formTitle = this.$t('rsms.report.editTitle')
      this.open = true
      this.submitLoading = true
      getReport(row.id).then(response => {
        const data = unwrapApiData(response) || {}
        this.fillForm(data)
      }).catch(err => {
        this.$modal.msgError((err && err.message) || this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.submitLoading = false
      })
    },
    cancel() {
      this.open = false
      this.form = defaultForm()
    },
    checkJsonField(value, label) {
      if (value === null || value === undefined || String(value).trim() === '') return ''
      try {
        JSON.parse(String(value))
        return ''
      } catch (e) {
        return label + ' ' + this.$t('rsms.report.invalidJson')
      }
    },
    submitForm() {
      if (!this.$refs.form) return
      this.$refs.form.validate(valid => {
        if (!valid) return
        const error = validateReportForm(this.form)
        if (error) {
          this.$modal.msgError(error)
          return
        }
        const jsonError = this.checkJsonField(this.form.environment, this.$t('rsms.report.environment')) ||
          this.checkJsonField(this.form.cases, this.$t('rsms.report.cases')) ||
          this.checkJsonField(this.form.evidence, this.$t('rsms.report.evidence')) ||
          this.checkJsonField(this.form.defects, this.$t('rsms.report.defects'))
        if (jsonError) {
          this.$modal.msgError(jsonError)
          return
        }
        let payload
        try {
          payload = buildReportPayload(this.form)
        } catch (e) {
          this.$modal.msgError(e.message)
          return
        }
        const isEdit = Boolean(this.form.id)
        this.submitLoading = true
        const request = isEdit ? updateReport(this.form.id, payload) : addReport(payload)
        request.then(() => {
          this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
          this.open = false
          this.getList()
        }).catch(() => {}).finally(() => {
          this.submitLoading = false
        })
      })
    },
    handleDelete(row) {
      this.$modal.confirm(this.$t('rsms.common.deleteConfirm')).then(() => {
        return deleteReport(row.id)
      }).then(() => {
        this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
        this.getList()
      }).catch(() => {})
    },
    handleExport() {
      this.exportLoading = true
      exportReports(this.buildFilterQuery()).then(response => {
        const rows = normalizeListResponse(response)
        if (!rows.length) {
          this.$modal.msgWarning(this.$t('rsms.common.exportEmpty'))
          return
        }
        const columns = REPORT_EXPORT_COLUMNS.map(col => {
          if (col.key === 'standardVersion') return Object.assign({}, col, { formatter: protocolVersionLabel })
          if (col.key === 'reportType') return Object.assign({}, col, { formatter: reportTypeLabel })
          if (col.key === 'result') return Object.assign({}, col, { formatter: reportResultLabel })
          return col
        })
        const csv = toCsv(columns, rows)
        saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), csvFileName('rsms_reports'))
        this.$modal.msgSuccess(this.$t('rsms.common.exportSuccess'))
      }).catch(() => {}).finally(() => {
        this.exportLoading = false
      })
    }
  }
}
</script>

<style scoped>
.rsms-error {
  margin-bottom: 12px;
}
.drawer-body {
  padding: 8px 0 24px;
}
.json-block {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  max-height: 180px;
  overflow: auto;
}
.type-desc {
  margin-left: 8px;
  color: #606266;
  font-size: 12px;
}
.form-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-top: 4px;
}
.internal-alert {
  margin-top: 6px;
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  margin: 16px 0 8px;
}
.add-item-btn {
  margin-top: 8px;
}
</style>
