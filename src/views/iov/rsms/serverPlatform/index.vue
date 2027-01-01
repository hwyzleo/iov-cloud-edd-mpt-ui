<template>
  <div class="app-container rsms-page">
    <!-- 页面权限（菜单下发）：iov:rsms:serverPlatform:list -->
    <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" v-show="showSearch">
      <el-form-item :label="$t('rsms.common.keyword')" prop="keyword">
        <el-input
          v-model="queryParams.keyword"
          :placeholder="$t('rsms.common.keywordPlaceholder')"
          clearable
          style="width: 200px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item :label="$t('rsms.serverPlatform.type')" prop="type">
        <el-select v-model="queryParams.type" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 140px">
          <el-option v-for="item in typeOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.serverPlatform.enabled')" prop="enabled">
        <el-select v-model="queryParams.enabled" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 130px">
          <el-option v-for="item in enabledOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.platform.accessStatus')" prop="accessStatus">
        <el-select v-model="queryParams.accessStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 150px">
          <el-option v-for="item in accessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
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
          v-hasPermi="['iov:rsms:serverPlatform:add']"
        >{{ $t('rsms.common.add') }}</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
    </el-row>

    <el-alert
      v-if="loadError"
      :title="loadError"
      type="error"
      show-icon
      :closable="false"
      class="rsms-error"
    >
      <el-button type="text" @click="getList">{{ $t('rsms.common.retry') }}</el-button>
    </el-alert>

    <el-table v-loading="loading" :data="list" :empty-text="$t('rsms.common.noData')" border>
      <el-table-column :label="$t('rsms.platform.code')" prop="code" min-width="130" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.platform.name')" prop="name" min-width="150" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.serverPlatform.type')" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="serverPlatformTypeTagType(scope.row.type)" size="mini">
            {{ serverPlatformTypeLabel(scope.row.type) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.serverPlatform.url')" prop="url" min-width="190" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.serverPlatform.port')" prop="port" width="80" align="center" />
      <el-table-column :label="$t('rsms.serverPlatform.protocol')" width="150" align="center">
        <template slot-scope="scope">{{ protocolLabel(scope.row.protocol) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.serverPlatform.readWriteSync')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="isEnabled(scope.row.readWriteSync) ? 'success' : 'info'" size="mini">
            {{ yesNoLabel(scope.row.readWriteSync) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.serverPlatform.heartbeat')" width="90" align="center">
        <template slot-scope="scope">
          <el-tag :type="isEnabled(scope.row.heartbeat) ? 'success' : 'info'" size="mini">
            {{ yesNoLabel(scope.row.heartbeat) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.serverPlatform.runState')" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="runStateTagType(scope.row.runState)" size="mini">
            {{ runStateLabel(scope.row.runState) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.serverPlatform.connectionCount')" prop="connectionCount" width="100" align="center" />
      <el-table-column :label="$t('rsms.serverPlatform.enabled')" width="90" align="center">
        <template slot-scope="scope">
          <el-tag :type="isEnabled(scope.row.enabled) ? 'success' : 'info'" size="mini">{{ enabledLabel(scope.row.enabled) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.platform.accessStatus')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="accessStatusTagType(scope.row.accessStatus)" size="mini">{{ accessStatusLabel(scope.row.accessStatus) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.serverPlatform.lastTest')" min-width="190" show-overflow-tooltip>
        <template slot-scope="scope">
          <div>{{ formatTime(scope.row.lastTestTime) }}</div>
          <el-tag :type="scope.row.lastTestSuccess ? 'success' : 'danger'" size="mini">
            {{ scope.row.lastTestSuccess ? $t('rsms.platform.testSuccess') : $t('rsms.platform.testFailed') }}
          </el-tag>
          <span class="test-message">{{ safeText(scope.row.lastTestMessage) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.actions')" width="360" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
            v-hasPermi="['iov:rsms:serverPlatform:query']"
          >{{ $t('rsms.common.detail') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-monitor"
            @click="handleStatus(scope.row)"
            v-hasPermi="['iov:rsms:serverPlatform:query']"
          >{{ $t('rsms.serverPlatform.statusTitle') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
            v-hasPermi="['iov:rsms:serverPlatform:edit']"
          >{{ $t('rsms.common.edit') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-connection"
            :loading="isTesting(scope.row)"
            @click="handleTest(scope.row)"
            v-hasPermi="['iov:rsms:serverPlatform:test']"
          >{{ $t('rsms.common.test') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['iov:rsms:serverPlatform:delete']"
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

    <!-- 详情抽屉 -->
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.common.detail')" size="680px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false" />
        <el-descriptions v-else :column="1" border size="small">
          <el-descriptions-item :label="$t('rsms.platform.code')">{{ safeText(detail.code) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.name')">{{ safeText(detail.name) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.type')">
            <el-tag :type="serverPlatformTypeTagType(detail.type)" size="mini">{{ serverPlatformTypeLabel(detail.type) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.url')">{{ safeText(detail.url) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.port')">{{ safeText(detail.port) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.protocol')">{{ protocolLabel(detail.protocol) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.readWriteSync')">{{ yesNoLabel(detail.readWriteSync) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.heartbeat')">{{ yesNoLabel(detail.heartbeat) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.description')">{{ safeText(detail.description) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.credentialConfigured')">{{ credentialDisplay(detail) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.connectionParams')"><pre class="json-block">{{ prettyJson(detail.connectionParams) }}</pre></el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.networkParams')"><pre class="json-block">{{ prettyJson(detail.networkParams) }}</pre></el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.securityParams')"><pre class="json-block">{{ prettyJson(detail.securityParams) }}</pre></el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.certExpireTime')">{{ formatTime(detail.certExpireTime) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.runState')">{{ runStateLabel(detail.runState) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.connectionCount')">{{ safeText(detail.connectionCount, '0') }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.lastTest')">
            {{ formatTime(detail.lastTestTime) }} / {{ detail.lastTestSuccess ? $t('rsms.platform.testSuccess') : $t('rsms.platform.testFailed') }} / {{ safeText(detail.lastTestMessage) }}
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.enabled')">{{ enabledLabel(detail.enabled) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.accessStatus')">{{ accessStatusLabel(detail.accessStatus) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.rowVersion')">{{ safeText(detail.rowVersion) }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </detail-drawer>

    <!-- 运行状态弹窗 -->
    <el-dialog :title="$t('rsms.serverPlatform.statusTitle')" :visible.sync="statusOpen" width="600px" append-to-body>
      <div v-loading="statusLoading">
        <el-alert v-if="statusError" :title="statusError" type="error" show-icon :closable="false" />
        <el-descriptions v-else :column="1" border size="small">
          <el-descriptions-item :label="$t('rsms.platform.code')">{{ safeText(statusData.code || statusRow.code) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.name')">{{ safeText(statusData.name || statusRow.name) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.runState')">
            <el-tag :type="runStateTagType(statusData.runState)" size="mini">{{ runStateLabel(statusData.runState) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.connectionCount')">{{ safeText(statusData.connectionCount, '0') }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.lastConnectedTime')">{{ formatTime(statusData.lastConnectedTime) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.lastTestTime')">{{ formatTime(statusData.lastTestTime) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.lastTestSuccess')">
            {{ statusData.lastTestSuccess ? $t('rsms.platform.testSuccess') : $t('rsms.platform.testFailed') }}
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.testMessage')">{{ safeText(statusData.lastTestMessage) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.serverPlatform.diagnostics')">
            <pre class="json-block">{{ prettyJson(statusData.diagnostics) }}</pre>
          </el-descriptions-item>
        </el-descriptions>
      </div>
      <div slot="footer">
        <el-button size="small" :loading="statusLoading" @click="refreshStatus">{{ $t('rsms.common.retry') }}</el-button>
        <el-button type="primary" size="small" @click="statusOpen = false">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>

    <!-- 新增/编辑弹窗 -->
    <el-dialog :title="formTitle" :visible.sync="open" width="720px" append-to-body :close-on-click-modal="false" @close="cancel">
      <el-form ref="form" :model="form" :rules="rules" label-width="130px" size="small">
        <el-form-item :label="$t('rsms.platform.code')" prop="code">
          <el-input v-model="form.code" :placeholder="$t('rsms.platform.codePlaceholder')" maxlength="64" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.name')" prop="name">
          <el-input v-model="form.name" :placeholder="$t('rsms.platform.namePlaceholder')" maxlength="128" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.type')" prop="type">
          <el-select v-model="form.type" style="width: 100%">
            <el-option v-for="item in typeOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.url')" prop="url">
          <el-input v-model="form.url" :placeholder="$t('rsms.serverPlatform.urlPlaceholder')" maxlength="512" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.port')" prop="port">
          <el-input-number v-model="form.port" :min="1" :max="65535" controls-position="right" style="width: 200px" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.protocol')" prop="protocol">
          <el-select v-model="form.protocol" style="width: 100%">
            <el-option v-for="item in protocolOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.readWriteSync')" prop="readWriteSync">
          <el-switch v-model="form.readWriteSync" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.heartbeat')" prop="heartbeat">
          <el-switch v-model="form.heartbeat" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.description')" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.credentialRef')" prop="credentialRef">
          <el-input v-model="form.credentialRef" :placeholder="$t('rsms.platform.credentialPlaceholder')" autocomplete="off" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.credentialValue')" prop="credentialValue">
          <el-input
            v-model="form.credentialValue"
            type="password"
            :placeholder="$t('rsms.serverPlatform.credentialValuePlaceholder')"
            autocomplete="new-password"
          />
          <div class="form-tip">{{ $t('rsms.platform.credentialConfigured') }}: {{ currentCredential }}</div>
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.connectionParams')" prop="connectionParams">
          <el-input v-model="form.connectionParams" type="textarea" :rows="2" :placeholder="$t('rsms.platform.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.networkParams')" prop="networkParams">
          <el-input v-model="form.networkParams" type="textarea" :rows="2" :placeholder="$t('rsms.platform.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.securityParams')" prop="securityParams">
          <el-input v-model="form.securityParams" type="textarea" :rows="2" :placeholder="$t('rsms.platform.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.certExpireTime')" prop="certExpireTime">
          <el-date-picker
            v-model="form.certExpireTime"
            type="datetime"
            value-format="yyyy-MM-dd HH:mm:ss"
            style="width: 100%"
            :placeholder="$t('rsms.serverPlatform.certExpirePlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="$t('rsms.serverPlatform.enabled')" prop="enabled">
          <el-switch v-model="form.enabled" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.accessStatus')" prop="accessStatus">
          <el-select v-model="form.accessStatus" style="width: 100%">
            <el-option v-for="item in accessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="cancel">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button type="primary" size="small" :loading="submitLoading" @click="submitForm">{{ $t('rsms.common.save') }}</el-button>
      </div>
    </el-dialog>

    <!-- 连通性测试结果 -->
    <el-dialog :title="$t('rsms.platform.testTitle')" :visible.sync="testDialog.visible" width="520px" append-to-body>
      <el-alert
        :type="testDialog.success ? 'success' : 'error'"
        :title="testDialog.success ? $t('rsms.platform.testSuccess') : $t('rsms.platform.testFailed')"
        :description="testDialog.message"
        show-icon
        :closable="false"
      />
      <div class="test-meta">
        <div>{{ $t('rsms.platform.testMessage') }}: {{ safeText(testDialog.diagnostic || testDialog.message) }}</div>
        <div>{{ $t('rsms.platform.testedAt') }}: {{ formatTime(testDialog.testedAt) }}</div>
      </div>
      <div slot="footer">
        <el-button type="primary" size="small" @click="testDialog.visible = false">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// 页面权限（菜单下发）：iov:rsms:serverPlatform:list
// 按钮权限：iov:rsms:serverPlatform:query / add / edit / delete / test
// 语义：服务端平台 = 国标/地标/企标监管平台配置（数据接收方）。
import {
  listServerPlatforms,
  getServerPlatform,
  addServerPlatform,
  updateServerPlatform,
  deleteServerPlatform,
  testServerPlatform,
  getServerPlatformStatus
} from '@/api/iov/rsms'
import {
  ENABLED_OPTIONS,
  ACCESS_STATUS_OPTIONS,
  SERVER_PLATFORM_TYPE_OPTIONS,
  PROTOCOL_VERSION_OPTIONS,
  normalizeProtocolVersion,
  normalizePageResponse,
  unwrapApiData,
  cleanQueryParams,
  buildServerPlatformPayload,
  validateServerPlatformForm,
  isVersionConflictError,
  applyLatestRowVersion,
  credentialDisplay,
  enabledLabel,
  accessStatusLabel,
  accessStatusTagType,
  serverPlatformTypeLabel,
  serverPlatformTypeTagType,
  protocolLabel,
  runStateLabel,
  runStateTagType,
  connectivityResult,
  normalizeBoolean,
  prettyJson,
  safeText
} from '@/utils/iov/rsms'

function defaultForm() {
  return {
    id: undefined,
    code: '',
    name: '',
    type: 1,
    url: '',
    port: 8080,
    protocol: '2025',
    readWriteSync: false,
    heartbeat: true,
    description: '',
    credentialRef: '',
    credentialValue: '',
    connectionParams: '',
    networkParams: '',
    securityParams: '',
    certExpireTime: '',
    enabled: true,
    accessStatus: 'PENDING',
    rowVersion: undefined
  }
}

function toJsonText(value) {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch (e) {
    return String(value)
  }
}

export default {
  name: 'RsmsServerPlatform',
  data() {
    return {
      loading: false,
      detailLoading: false,
      submitLoading: false,
      testLoadingId: null,
      showSearch: true,
      loadError: '',
      total: 0,
      list: [],
      enabledOptions: ENABLED_OPTIONS,
      accessStatusOptions: ACCESS_STATUS_OPTIONS,
      typeOptions: SERVER_PLATFORM_TYPE_OPTIONS,
      protocolOptions: PROTOCOL_VERSION_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        keyword: undefined,
        type: undefined,
        enabled: undefined,
        accessStatus: undefined
      },
      detailOpen: false,
      detailError: '',
      detail: {},
      statusOpen: false,
      statusLoading: false,
      statusError: '',
      statusRow: {},
      statusData: {},
      open: false,
      formTitle: '',
      form: defaultForm(),
      currentCredential: '未配置',
      rules: {
        code: [{ required: true, message: '请输入平台编码', trigger: 'blur' }],
        name: [{ required: true, message: '请输入平台名称', trigger: 'blur' }],
        type: [{ required: true, message: '请选择平台类型', trigger: 'change' }],
        url: [{ required: true, message: '请输入平台地址', trigger: 'blur' }],
        port: [{ required: true, message: '请输入端口', trigger: 'blur' }],
        protocol: [{ required: true, message: '请输入协议', trigger: 'blur' }]
      },
      testDialog: {
        visible: false,
        success: false,
        message: '',
        diagnostic: '',
        testedAt: ''
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    isEnabled: normalizeBoolean,
    enabledLabel,
    accessStatusLabel,
    accessStatusTagType,
    protocolLabel,
    serverPlatformTypeLabel,
    serverPlatformTypeTagType,
    runStateLabel,
    runStateTagType,
    credentialDisplay,
    prettyJson,
    safeText,
    yesNoLabel(value) {
      return normalizeBoolean(value, false) ? '是' : '否'
    },
    isTesting(row) {
      if (this.testLoadingId === null || this.testLoadingId === undefined) return false
      if (!row || row.id === undefined || row.id === null) return false
      return String(this.testLoadingId) === String(row.id)
    },
    formatTime(value) {
      if (!value) return '--'
      const formatted = this.parseTime(value, '{y}-{m}-{d} {h}:{i}:{s}')
      return formatted || String(value)
    },
    buildQuery() {
      return cleanQueryParams(this.queryParams)
    },
    getList() {
      this.loading = true
      this.loadError = ''
      listServerPlatforms(this.buildQuery()).then(response => {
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
      this.queryParams.keyword = undefined
      this.queryParams.type = undefined
      this.queryParams.enabled = undefined
      this.queryParams.accessStatus = undefined
      this.handleQuery()
    },
    loadDetail(id) {
      return getServerPlatform(id).then(response => unwrapApiData(response) || {})
    },
    handleDetail(row) {
      this.detailOpen = true
      this.detailError = ''
      this.detail = {}
      this.detailLoading = true
      this.loadDetail(row.id).then(data => {
        this.detail = data
      }).catch(err => {
        this.detailError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.detailLoading = false
      })
    },
    handleStatus(row) {
      this.statusRow = row || {}
      this.statusData = {}
      this.statusError = ''
      this.statusOpen = true
      this.loadStatus(row.id)
    },
    refreshStatus() {
      if (!this.statusRow || !this.statusRow.id) return
      this.loadStatus(this.statusRow.id)
    },
    loadStatus(id) {
      this.statusLoading = true
      this.statusError = ''
      getServerPlatformStatus(id).then(response => {
        this.statusData = unwrapApiData(response) || {}
      }).catch(err => {
        this.statusError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.statusLoading = false
      })
    },
    handleAdd() {
      this.form = defaultForm()
      this.currentCredential = credentialDisplay(null)
      this.formTitle = this.$t('rsms.common.add') + ' - ' + this.$t('rsms.serverPlatform.title')
      this.open = true
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    handleEdit(row) {
      this.form = defaultForm()
      this.form.id = row.id
      this.formTitle = this.$t('rsms.common.edit') + ' - ' + this.$t('rsms.serverPlatform.title')
      this.open = true
      this.currentCredential = credentialDisplay(row)
      this.submitLoading = true
      this.loadDetail(row.id).then(data => {
        this.form.code = data.code || ''
        this.form.name = data.name || ''
        this.form.type = data.type !== undefined && data.type !== null ? Number(data.type) : 1
        this.form.url = data.url || ''
        this.form.port = data.port !== undefined && data.port !== null ? Number(data.port) : 8080
        this.form.protocol = normalizeProtocolVersion(data.protocol || '2025')
        this.form.readWriteSync = normalizeBoolean(data.readWriteSync, false)
        this.form.heartbeat = normalizeBoolean(data.heartbeat, true)
        this.form.description = data.description || ''
        this.form.connectionParams = toJsonText(data.connectionParams)
        this.form.networkParams = toJsonText(data.networkParams)
        this.form.securityParams = toJsonText(data.securityParams)
        this.form.certExpireTime = data.certExpireTime ? (this.parseTime(data.certExpireTime, '{y}-{m}-{d} {h}:{i}:{s}') || data.certExpireTime) : ''
        this.form.enabled = normalizeBoolean(data.enabled, true)
        this.form.accessStatus = data.accessStatus || 'PENDING'
        this.form.rowVersion = data.rowVersion
        // 凭据只写：编辑时清空 credentialValue/credentialRef，不回显明文
        this.form.credentialValue = ''
        this.form.credentialRef = ''
        this.currentCredential = credentialDisplay(data)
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
    validateJsonField(value, label) {
      if (value === null || value === undefined || String(value).trim() === '') return ''
      try {
        JSON.parse(String(value))
        return ''
      } catch (e) {
        return label + ' ' + this.$t('rsms.platform.jsonInvalid')
      }
    },
    submitForm() {
      if (!this.$refs.form) return
      this.$refs.form.validate(valid => {
        if (!valid) return
        const isEdit = Boolean(this.form.id)
        const error = validateServerPlatformForm(this.form)
        if (error) {
          this.$modal.msgError(error)
          return
        }
        const jsonError = this.validateJsonField(this.form.connectionParams, this.$t('rsms.serverPlatform.connectionParams')) ||
          this.validateJsonField(this.form.networkParams, this.$t('rsms.serverPlatform.networkParams')) ||
          this.validateJsonField(this.form.securityParams, this.$t('rsms.serverPlatform.securityParams'))
        if (jsonError) {
          this.$modal.msgError(jsonError)
          return
        }
        this.submitLoading = true
        // 编辑保存遇到 610003 版本冲突：拉取最新 rowVersion，仅更新版本号并重试一次
        const submitOnce = allowRetry => {
          const payload = buildServerPlatformPayload(this.form, isEdit)
          const request = isEdit
            ? updateServerPlatform(this.form.id, payload)
            : addServerPlatform(payload)
          return request.catch(err => {
            if (!allowRetry || !isEdit || !isVersionConflictError(err)) return Promise.reject(err)
            return getServerPlatform(this.form.id).then(response => {
              if (!applyLatestRowVersion(this.form, response)) return Promise.reject(err)
              return submitOnce(false)
            })
          })
        }
        submitOnce(isEdit).then(() => {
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
        return deleteServerPlatform(row.id)
      }).then(() => {
        this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
        this.getList()
      }).catch(() => {})
    },
    handleTest(row) {
      this.testLoadingId = row.id
      testServerPlatform(row.id).then(response => {
        const result = connectivityResult(unwrapApiData(response))
        this.testDialog = {
          visible: true,
          success: result.success,
          message: result.message,
          diagnostic: result.diagnostic,
          testedAt: result.testedAt
        }
        if (result.success) {
          this.$modal.msgSuccess(this.$t('rsms.platform.testSuccess'))
        } else {
          this.$modal.msgError(result.message || this.$t('rsms.platform.testFailed'))
        }
        this.getList()
      }).catch(err => {
        const message = (err && (err.message || (err.response && err.response.data && (err.response.data.message || err.response.data.msg)))) || this.$t('rsms.platform.testFailed')
        this.testDialog = {
          visible: true,
          success: false,
          message: message,
          diagnostic: message,
          testedAt: ''
        }
      }).finally(() => {
        this.testLoadingId = null
      })
    }
  }
}
</script>

<style scoped>
.rsms-page .rsms-error {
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
}
.form-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-top: 4px;
}
.test-meta {
  margin-top: 12px;
  color: #606266;
  font-size: 13px;
}
.test-message {
  margin-left: 6px;
  color: #909399;
  font-size: 12px;
}
</style>
