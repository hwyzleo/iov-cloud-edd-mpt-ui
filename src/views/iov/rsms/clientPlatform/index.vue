<template>
  <div class="app-container rsms-page">
    <!-- 页面权限（菜单下发）：iov:rsms:clientPlatform:list -->
    <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" v-show="showSearch">
      <el-form-item :label="$t('rsms.common.keyword')" prop="keyword">
        <el-input
          v-model="queryParams.keyword"
          :placeholder="$t('rsms.common.keywordPlaceholder')"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item :label="$t('rsms.platform.platformType')" prop="platformType">
        <el-select v-model="queryParams.platformType" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 140px">
          <el-option v-for="item in platformTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.platform.regionCode')" prop="regionCode">
        <el-input v-model="queryParams.regionCode" placeholder="如 310000" clearable style="width: 140px" />
      </el-form-item>
      <el-form-item :label="$t('rsms.platform.enabled')" prop="enabled">
        <el-select v-model="queryParams.enabled" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 120px">
          <el-option v-for="item in enabledOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.platform.accessStatus')" prop="accessStatus">
        <el-select v-model="queryParams.accessStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 140px">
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
          v-hasPermi="['iov:rsms:clientPlatform:add']"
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
      <el-table-column :label="$t('rsms.platform.name')" prop="name" min-width="150" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.platform.code')" prop="code" min-width="130" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.platform.platformType')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="platformTypeTagType(scope.row.platformType)" size="mini">{{ platformTypeLabel(scope.row.platformType) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.platform.regionCode')" prop="regionCode" width="100" align="center" />
      <el-table-column :label="$t('rsms.platform.protocolVersion')" prop="protocolVersion" width="150" align="center">
        <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.platform.endpointUrl')" prop="endpointUrl" min-width="180" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.platform.username')" width="130" align="center">
        <template slot-scope="scope">{{ usernameDisplay(scope.row) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.platform.credentialConfigured')" width="150" align="center">
        <template slot-scope="scope">{{ credentialDisplay(scope.row) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.platform.enabled')" width="90" align="center">
        <template slot-scope="scope">
          <el-tag :type="isEnabled(scope.row.enabled) ? 'success' : 'info'" size="mini">{{ enabledLabel(scope.row.enabled) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.platform.accessStatus')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="accessStatusTagType(scope.row.accessStatus)" size="mini">{{ accessStatusLabel(scope.row.accessStatus) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.actions')" width="300" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:query']"
          >{{ $t('rsms.common.detail') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:edit']"
          >{{ $t('rsms.common.edit') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-connection"
            :loading="Boolean(testLoadingId === scope.row.id)"
            @click="handleTest(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:test']"
          >{{ $t('rsms.common.test') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:delete']"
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
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.common.detail')" size="640px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false" />
        <el-descriptions v-else :column="1" border size="small">
          <el-descriptions-item :label="$t('rsms.platform.name')">{{ safeText(detail.name) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.code')">{{ safeText(detail.code) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.platformType')">{{ platformTypeLabel(detail.platformType) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.regionCode')">{{ safeText(detail.regionCode) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.protocolVersion')">{{ protocolVersionLabel(detail.protocolVersion) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.endpointUrl')">{{ safeText(detail.endpointUrl) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.username')">{{ usernameDisplay(detail) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.credentialConfigured')">{{ credentialDisplay(detail) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.vehicleScope')"><pre class="json-block">{{ prettyJson(detail.vehicleScope) }}</pre></el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.messageMapping')"><pre class="json-block">{{ prettyJson(detail.messageMapping) }}</pre></el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.enabled')">{{ enabledLabel(detail.enabled) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.accessStatus')">{{ accessStatusLabel(detail.accessStatus) }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </detail-drawer>

    <!-- 新增/编辑弹窗 -->
    <el-dialog :title="formTitle" :visible.sync="open" width="680px" append-to-body :close-on-click-modal="false" @close="cancel">
      <el-form ref="form" :model="form" :rules="rules" label-width="120px" size="small">
        <el-form-item :label="$t('rsms.platform.name')" prop="name">
          <el-input v-model="form.name" :placeholder="$t('rsms.platform.namePlaceholder')" maxlength="128" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.code')" prop="code">
          <el-input v-model="form.code" :placeholder="$t('rsms.platform.codePlaceholder')" maxlength="64" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.platformType')" prop="platformType">
          <el-select v-model="form.platformType" style="width: 100%">
            <el-option v-for="item in platformTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.regionCode')" prop="regionCode">
          <el-input v-model="form.regionCode" placeholder="如 310000" maxlength="32" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.protocolVersion')" prop="protocolVersion">
          <el-select v-model="form.protocolVersion" style="width: 100%">
            <el-option v-for="item in protocolVersionOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.endpointUrl')" prop="endpointUrl">
          <el-input v-model="form.endpointUrl" :placeholder="$t('rsms.platform.endpointPlaceholder')" maxlength="512" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.username')" prop="username">
          <el-input v-model="form.username" :placeholder="$t('rsms.platform.usernamePlaceholder')" autocomplete="off" />
          <div class="form-tip">{{ $t('rsms.platform.username') }}: {{ currentUsername }}</div>
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.credentialRef')" prop="credentialRef">
          <el-input v-model="form.credentialRef" :placeholder="$t('rsms.platform.credentialPlaceholder')" autocomplete="off" />
          <div class="form-tip">{{ $t('rsms.platform.credentialConfigured') }}: {{ currentCredential }}</div>
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.vehicleScope')" prop="vehicleScope">
          <el-input v-model="form.vehicleScope" type="textarea" :rows="2" :placeholder="$t('rsms.platform.scopePlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.messageMapping')" prop="messageMapping">
          <el-input v-model="form.messageMapping" type="textarea" :rows="3" :placeholder="$t('rsms.platform.mappingPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.enabled')" prop="enabled">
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
        <span>{{ $t('rsms.platform.testedAt') }}: {{ testDialog.testedAt || '--' }}</span>
      </div>
      <div slot="footer">
        <el-button type="primary" size="small" @click="testDialog.visible = false">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// 页面权限（菜单下发）：iov:rsms:clientPlatform:list
// 按钮权限：iov:rsms:clientPlatform:query / add / edit / delete / test
import {
  listClientPlatforms,
  getClientPlatform,
  addClientPlatform,
  updateClientPlatform,
  deleteClientPlatform,
  testClientPlatform
} from '@/api/iov/rsms'
import {
  ENABLED_OPTIONS,
  ACCESS_STATUS_OPTIONS,
  PLATFORM_TYPE_OPTIONS,
  PROTOCOL_VERSION_OPTIONS,
  PLATFORM_TYPE_MAP,
  normalizePageResponse,
  unwrapApiData,
  cleanQueryParams,
  buildClientPlatformPayload,
  validatePlatformForm,
  credentialDisplay,
  usernameDisplay,
  enabledLabel,
  accessStatusLabel,
  accessStatusTagType,
  platformTypeLabel,
  protocolVersionLabel,
  connectivityResult,
  normalizeBoolean,
  prettyJson,
  safeText
} from '@/utils/iov/rsms'

function defaultForm() {
  return {
    id: undefined,
    name: '',
    code: '',
    platformType: 'NATIONAL',
    regionCode: '',
    protocolVersion: '2025',
    endpointUrl: '',
    username: '',
    credentialRef: '',
    vehicleScope: '',
    messageMapping: '',
    enabled: true,
    accessStatus: 'PENDING'
  }
}

export default {
  name: 'RsmsClientPlatform',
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
      platformTypeOptions: PLATFORM_TYPE_OPTIONS,
      protocolVersionOptions: PROTOCOL_VERSION_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        keyword: undefined,
        platformType: undefined,
        regionCode: undefined,
        enabled: undefined,
        accessStatus: undefined
      },
      detailOpen: false,
      detailError: '',
      detail: {},
      open: false,
      formTitle: '',
      form: defaultForm(),
      currentCredential: '未配置',
      currentUsername: '--',
      rules: {
        name: [{ required: true, message: '请输入平台名称', trigger: 'blur' }],
        code: [{ required: true, message: '请输入平台编码', trigger: 'blur' }],
        platformType: [{ required: true, message: '请选择平台类型', trigger: 'change' }],
        protocolVersion: [{ required: true, message: '请选择协议版本', trigger: 'change' }],
        endpointUrl: [{ required: true, message: '请输入接入地址', trigger: 'blur' }]
      },
      testDialog: {
        visible: false,
        success: false,
        message: '',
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
    protocolVersionLabel,
    credentialDisplay,
    usernameDisplay,
    prettyJson,
    safeText,
    platformTypeLabel,
    platformTypeTagType(value) {
      return (PLATFORM_TYPE_MAP[String(value)] || {}).tagType || 'info'
    },
    buildQuery() {
      return cleanQueryParams(this.queryParams)
    },
    getList() {
      this.loading = true
      this.loadError = ''
      listClientPlatforms(this.buildQuery()).then(response => {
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
      this.queryParams.platformType = undefined
      this.queryParams.regionCode = undefined
      this.queryParams.enabled = undefined
      this.queryParams.accessStatus = undefined
      this.handleQuery()
    },
    loadDetail(id) {
      return getClientPlatform(id).then(response => unwrapApiData(response) || {})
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
    handleAdd() {
      this.form = defaultForm()
      this.currentCredential = credentialDisplay(null)
      this.currentUsername = '--'
      this.formTitle = this.$t('rsms.common.add') + ' - ' + this.$t('rsms.clientPlatform.title')
      this.open = true
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    handleEdit(row) {
      this.form = defaultForm()
      this.form.id = row.id
      this.formTitle = this.$t('rsms.common.edit') + ' - ' + this.$t('rsms.clientPlatform.title')
      this.open = true
      this.currentCredential = credentialDisplay(row)
      this.currentUsername = usernameDisplay(row)
      this.submitLoading = true
      this.loadDetail(row.id).then(data => {
        this.form.name = data.name || ''
        this.form.code = data.code || ''
        this.form.platformType = data.platformType || 'NATIONAL'
        this.form.regionCode = data.regionCode || ''
        this.form.protocolVersion = data.protocolVersion || '2025'
        this.form.endpointUrl = data.endpointUrl || ''
        this.form.vehicleScope = data.vehicleScope
          ? (typeof data.vehicleScope === 'string' ? data.vehicleScope : JSON.stringify(data.vehicleScope, null, 2))
          : ''
        this.form.messageMapping = data.messageMapping
          ? (typeof data.messageMapping === 'string' ? data.messageMapping : JSON.stringify(data.messageMapping, null, 2))
          : ''
        this.form.enabled = normalizeBoolean(data.enabled, true)
        this.form.accessStatus = data.accessStatus || 'PENDING'
        // 用户名与凭据不回显明文：编辑时留空保持原值
        this.form.username = ''
        this.form.credentialRef = ''
        this.currentUsername = usernameDisplay(data)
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
    submitForm() {
      if (!this.$refs.form) return
      this.$refs.form.validate(valid => {
        if (!valid) return
        const isEdit = Boolean(this.form.id)
        const error = validatePlatformForm(this.form, { client: true, isEdit: isEdit })
        if (error) {
          this.$modal.msgError(error)
          return
        }
        const payload = buildClientPlatformPayload(this.form, isEdit)
        this.submitLoading = true
        const request = isEdit
          ? updateClientPlatform(this.form.id, payload)
          : addClientPlatform(payload)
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
        return deleteClientPlatform(row.id)
      }).then(() => {
        this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
        this.getList()
      }).catch(() => {})
    },
    handleTest(row) {
      this.testLoadingId = row.id
      testClientPlatform(row.id).then(response => {
        const result = connectivityResult(unwrapApiData(response))
        this.testDialog = {
          visible: true,
          success: result.success,
          message: result.message,
          testedAt: result.testedAt
        }
        if (result.success) {
          this.$modal.msgSuccess(this.$t('rsms.platform.testSuccess'))
        } else {
          this.$modal.msgError(result.message || this.$t('rsms.platform.testFailed'))
        }
      }).catch(err => {
        const message = (err && (err.message || (err.response && err.response.data && (err.response.data.message || err.response.data.msg)))) || this.$t('rsms.platform.testFailed')
        this.testDialog = {
          visible: true,
          success: false,
          message: message,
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
</style>
