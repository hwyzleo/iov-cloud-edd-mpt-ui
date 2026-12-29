<template>
  <div class="app-container afs-service-network-page">
    <el-form
      v-show="showSearch"
      ref="queryForm"
      :model="queryParams"
      size="small"
      :inline="true"
    >
      <el-form-item label="门店代码" prop="dealershipCode">
        <el-input
          v-model="queryParams.dealershipCode"
          placeholder="请输入门店代码"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="授权状态" prop="authorizationStatus">
        <el-select v-model="queryParams.authorizationStatus" placeholder="请选择授权状态" clearable>
          <el-option
            v-for="item in authorizationStatusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="展示状态" prop="displayStatus">
        <el-select v-model="queryParams.displayStatus" placeholder="请选择展示状态" clearable>
          <el-option
            v-for="item in displayStatusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="接单状态" prop="acceptStatus">
        <el-select v-model="queryParams.acceptStatus" placeholder="请选择接单状态" clearable>
          <el-option
            v-for="item in acceptStatusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8 list-toolbar">
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['afs:serviceNetwork:info:add']"
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="openAdd"
        >新增</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list" empty-text="暂无服务网络数据">
      <el-table-column v-if="columns[0].visible" label="门店代码" width="160" align="center">
        <template slot-scope="scope">{{ scope.row.dealershipCode || '未知' }}</template>
      </el-table-column>
      <el-table-column v-if="columns[1].visible" label="门店名称" width="200" show-overflow-tooltip>
        <template slot-scope="scope">{{ resolveBaseSummary(scope.row).nameText }}</template>
      </el-table-column>
      <el-table-column v-if="columns[2].visible" label="服务类型" width="140" align="center">
        <template slot-scope="scope">{{ resolveBaseSummary(scope.row).serviceTypeText }}</template>
      </el-table-column>
      <el-table-column v-if="columns[3].visible" label="经营类型" width="100" align="center">
        <template slot-scope="scope">{{ resolveBaseSummary(scope.row).storeFormatText }}</template>
      </el-table-column>
      <el-table-column v-if="columns[4].visible" label="授权状态" width="180" align="center">
        <template slot-scope="scope">
          <status-badge
            :type="authorizationStatusTag(scope.row.authorizationStatus)"
            :text="authorizationStatusLabel(scope.row.authorizationStatus)"
            :dot="false"
            :pulse="false"
            style="margin-right: 4px"
          />
          <status-badge
            :type="effectiveAuthStatusTag(scope.row.authorizationEffectiveStatus)"
            :text="effectiveAuthStatusLabel(scope.row.authorizationEffectiveStatus)"
            :dot="false"
            :pulse="false"
          />
        </template>
      </el-table-column>
      <el-table-column v-if="columns[5].visible" label="授权有效期" width="200" align="center">
        <template slot-scope="scope">
          {{ formatDateRange(scope.row.authorizationStartDate, scope.row.authorizationEndDate) }}
        </template>
      </el-table-column>
      <el-table-column v-if="columns[6].visible" label="展示状态" width="100" align="center">
        <template slot-scope="scope">
          <status-badge
            :type="displayStatusTag(scope.row.displayStatus)"
            :text="displayStatusLabel(scope.row.displayStatus)"
            :dot="false"
            :pulse="false"
          />
        </template>
      </el-table-column>
      <el-table-column v-if="columns[7].visible" label="服务能力" width="200" show-overflow-tooltip>
        <template slot-scope="scope">
          {{ formatCapabilityCodes(scope.row.capabilityCodes, capabilityOptions) }}
        </template>
      </el-table-column>
      <el-table-column v-if="columns[8].visible" label="接单状态" width="160" align="center">
        <template slot-scope="scope">
          <el-tooltip
            :content="displayPauseInfo(scope.row).text"
            placement="top"
            :disabled="displayPauseInfo(scope.row).text === '—'"
          >
            <status-badge
              :type="acceptStatusTag(scope.row.acceptStatus)"
              :text="acceptStatusLabel(scope.row.acceptStatus)"
              :dot="false"
              :pulse="false"
            />
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[9].visible" label="对外可见" width="100" align="center">
        <template slot-scope="scope">
          <status-badge
            :type="resolveDerived(scope.row).effectiveVisible ? 'normal' : 'offline'"
            :text="resolveDerived(scope.row).effectiveVisibleText"
            :dot="false"
            :pulse="false"
          />
        </template>
      </el-table-column>
      <el-table-column v-if="columns[10].visible" label="可接单" width="100" align="center">
        <template slot-scope="scope">
          <status-badge
            :type="resolveDerived(scope.row).canAcceptOrder ? 'normal' : 'offline'"
            :text="resolveDerived(scope.row).canAcceptOrderText"
            :dot="false"
            :pulse="false"
          />
        </template>
      </el-table-column>
      <el-table-column v-if="columns[11].visible" label="可发起预约" width="110" align="center">
        <template slot-scope="scope">
          <status-badge
            :type="resolveDerived(scope.row).canInitiateBooking ? 'normal' : 'offline'"
            :text="resolveDerived(scope.row).canInitiateBookingText"
            :dot="false"
            :pulse="false"
          />
        </template>
      </el-table-column>
      <el-table-column v-if="columns[12].visible" label="展示标签" width="130" align="center">
        <template slot-scope="scope">
          <status-badge
            :type="resolveDerived(scope.row).displayLabelTag"
            :text="resolveDerived(scope.row).displayLabelText"
            :dot="false"
            :pulse="false"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        align="center"
        width="240"
        fixed="right"
        class-name="small-padding fixed-width"
      >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['afs:serviceNetwork:info:query']"
            type="text"
            size="mini"
            @click="openDetail(scope.row)"
          >详情</el-button>
          <el-button
            v-hasPermi="['afs:serviceNetwork:info:edit']"
            type="text"
            size="mini"
            @click="openEdit(scope.row)"
          >修改</el-button>
          <el-button
            v-if="canPause(scope.row.acceptStatus)"
            v-hasPermi="['afs:serviceNetwork:accept:pause']"
            type="text"
            size="mini"
            @click="openPause(scope.row)"
          >暂停接单</el-button>
          <el-button
            v-if="canResume(scope.row.acceptStatus)"
            v-hasPermi="['afs:serviceNetwork:accept:resume']"
            type="text"
            size="mini"
            @click="handleResume(scope.row)"
          >恢复接单</el-button>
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
    <el-drawer
      title="服务网络详情"
      :visible.sync="detailVisible"
      direction="rtl"
      size="760px"
      append-to-body
    >
      <div v-loading="detailLoading" class="detail-body">
        <el-alert
          v-if="detailError"
          type="error"
          :closable="false"
          title="详情加载失败，请重试"
          show-icon
        >
          <el-button type="text" size="mini" @click="retryDetail">重试</el-button>
        </el-alert>
        <template v-else-if="detail">
          <el-alert
            v-if="detailBaseSummary.available === false"
            type="warning"
            :closable="false"
            title="基础资料暂不可用（未知）"
            show-icon
            style="margin-bottom: 12px"
          />
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="门店代码">{{ detail.dealershipCode || '未知' }}</el-descriptions-item>
            <el-descriptions-item label="门店名称">{{ detailBaseSummary.nameText }}</el-descriptions-item>
            <el-descriptions-item label="服务类型">{{ detailBaseSummary.serviceTypeText }}</el-descriptions-item>
            <el-descriptions-item label="经营类型">{{ detailBaseSummary.storeFormatText }}</el-descriptions-item>
            <el-descriptions-item label="营业状态">{{ detailBaseSummary.stateText }}</el-descriptions-item>
            <el-descriptions-item label="启用状态">{{ detailBaseSummary.enableText }}</el-descriptions-item>
            <el-descriptions-item label="营业时间">{{ detailBaseSummary.businessHoursText }}</el-descriptions-item>
            <el-descriptions-item label="门店地址" :span="2">{{ detailBaseSummary.addressText }}</el-descriptions-item>
            <el-descriptions-item label="授权状态">
              {{ authorizationStatusLabel(detail.authorizationStatus) }}
            </el-descriptions-item>
            <el-descriptions-item label="授权有效状态">
              {{ effectiveAuthStatusLabel(detail.authorizationEffectiveStatus) }}
            </el-descriptions-item>
            <el-descriptions-item label="授权有效期" :span="2">
              {{ formatDateRange(detail.authorizationStartDate, detail.authorizationEndDate) }}
            </el-descriptions-item>
            <el-descriptions-item label="展示状态">{{ displayStatusLabel(detail.displayStatus) }}</el-descriptions-item>
            <el-descriptions-item label="服务能力">
              {{ formatCapabilityCodes(detail.capabilityCodes, capabilityOptions) }}
            </el-descriptions-item>
            <el-descriptions-item label="接单状态">{{ acceptStatusLabel(detail.acceptStatus) }}</el-descriptions-item>
            <el-descriptions-item label="暂停原因">{{ detailPauseInfo.reasonText }}</el-descriptions-item>
            <el-descriptions-item label="暂停开始时间">{{ detailPauseInfo.startTimeText }}</el-descriptions-item>
            <el-descriptions-item label="版本号">{{ detail.rowVersion }}</el-descriptions-item>
            <el-descriptions-item label="对外可见">
              {{ resolveDerived(detail).effectiveVisibleText }}
            </el-descriptions-item>
            <el-descriptions-item label="可接单">
              {{ resolveDerived(detail).canAcceptOrderText }}
            </el-descriptions-item>
            <el-descriptions-item label="可发起预约">
              {{ resolveDerived(detail).canInitiateBookingText }}
            </el-descriptions-item>
            <el-descriptions-item label="展示标签">
              {{ resolveDerived(detail).displayLabelText }}
            </el-descriptions-item>
            <el-descriptions-item v-if="detail.unknownReason" label="未知原因" :span="2">
              {{ detail.unknownReason }}
            </el-descriptions-item>
          </el-descriptions>
        </template>
      </div>
    </el-drawer>

    <!-- 新增/修改弹窗 -->
    <el-dialog :title="dialogTitle" :visible.sync="open" width="720px" append-to-body>
      <el-form ref="form" :model="form" :rules="formRules" label-width="130px">
        <el-form-item label="门店代码" prop="dealershipCode">
          <el-select
            v-if="!isEdit"
            v-model="form.dealershipCode"
            filterable
            remote
            reserve-keyword
            default-first-option
            :remote-method="searchDealerships"
            :loading="dealershipLoading"
            placeholder="输入门店代码或名称搜索并从候选中选择"
            style="width: 100%"
            @focus="handleDealershipFocus"
            @change="handleDealershipChange"
          >
            <el-option
              v-for="item in dealershipOptions"
              :key="item.code"
              :label="item.label"
              :value="item.code"
            />
          </el-select>
          <el-input v-else v-model="form.dealershipCode" disabled />
          <div v-if="!isEdit && selectedDealershipSummary" class="field-tip">
            已选门店：{{ selectedDealershipSummary }}
          </div>
          <div v-if="isEdit" class="field-tip">
            门店名称：{{ editBaseSummary.nameText }}；经营类型：{{ editBaseSummary.storeFormatText }}
          </div>
          <div class="field-tip">
            门店基础资料（名称/经营类型/服务类型等）来自 EDD-ORG，仅只读展示，不可在 AFS 页面编辑
          </div>
          <div v-if="!isEdit && dealershipSearchError" class="field-tip field-tip--error">
            {{ dealershipSearchError }}
          </div>
        </el-form-item>
        <el-form-item label="授权状态" prop="authorizationStatus">
          <el-select v-model="form.authorizationStatus" placeholder="请选择授权状态" style="width: 100%">
            <el-option
              v-for="item in authorizationStatusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="授权开始日期" prop="authorizationStartDate">
          <el-date-picker
            v-model="form.authorizationStartDate"
            type="date"
            value-format="yyyy-MM-dd"
            placeholder="请选择授权开始日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="授权结束日期" prop="authorizationEndDate">
          <el-date-picker
            v-model="form.authorizationEndDate"
            type="date"
            value-format="yyyy-MM-dd"
            placeholder="请选择授权结束日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="展示状态" prop="displayStatus">
          <el-select v-model="form.displayStatus" placeholder="请选择展示状态" style="width: 100%">
            <el-option
              v-for="item in displayStatusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="服务能力" prop="capabilityCodes">
          <el-select
            v-model="form.capabilityCodes"
            multiple
            filterable
            default-first-option
            :allow-create="capabilityAllowCreate"
            placeholder="请选择或录入服务能力编码"
            style="width: 100%"
          >
            <el-option
              v-for="item in capabilitySelectOptions"
              :key="item.code"
              :label="item.label"
              :value="item.code"
            />
          </el-select>
          <div v-if="capabilityAllowCreate" class="field-tip">{{ capabilityFallbackHint }}</div>
        </el-form-item>
        <el-form-item label="接单状态说明">
          <div class="readonly-box">
            <template v-if="isEdit">
              <div>当前接单状态：{{ acceptStatusLabel(form.acceptStatus) }}</div>
              <div>暂停原因：{{ editPauseInfo.reasonText }}</div>
              <div>暂停开始时间：{{ editPauseInfo.startTimeText }}</div>
            </template>
            <template v-else>
              <div>新建默认不可接单（UNAVAILABLE），由「恢复接单」启用、「暂停接单」暂停并填写原因。</div>
            </template>
            <div class="field-tip">暂停接单不改变对外展示状态；接单状态不随本表单提交修改。</div>
          </div>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="submitting" @click="submitForm">确 定</el-button>
        <el-button @click="open = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 暂停接单弹窗 -->
    <el-dialog title="暂停接单" :visible.sync="pauseOpen" width="480px" append-to-body>
      <el-form ref="pauseForm" :model="pauseForm" label-width="90px">
        <el-form-item label="门店代码">
          <span>{{ pauseTarget.dealershipCode }}</span>
        </el-form-item>
        <el-form-item label="暂停原因" prop="pauseReason">
          <el-input
            v-model="pauseForm.pauseReason"
            type="textarea"
            maxlength="255"
            show-word-limit
            placeholder="请填写暂停原因（必填，1-255 字符）"
          />
        </el-form-item>
        <el-alert
          type="info"
          :closable="false"
          title="暂停开始时间由服务端取当前时间；暂停接单不改变对外展示状态，对外标注暂不接单并禁止发起预约"
          show-icon
        />
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="pauseSubmitting" @click="submitPause">确 定</el-button>
        <el-button @click="pauseOpen = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import StatusBadge from '@/components/StatusBadge'
import { listDealership } from '@/api/org/dealership/info'
import {
  listServiceNetworks,
  getServiceNetwork,
  addServiceNetwork,
  updateServiceNetwork,
  pauseAccept,
  resumeAccept,
  listCapabilities
} from '@/api/afs/serviceNetwork'
import {
  AUTHORIZATION_STATUS_OPTIONS,
  DISPLAY_STATUS_OPTIONS,
  ACCEPT_STATUS_OPTIONS,
  ROW_VERSION_CONFLICT_MESSAGE,
  CAPABILITY_FALLBACK_HINT,
  authorizationStatusLabel,
  authorizationStatusTag,
  effectiveAuthStatusLabel,
  effectiveAuthStatusTag,
  displayStatusLabel,
  displayStatusTag,
  acceptStatusLabel,
  acceptStatusTag,
  normalizeCapabilityCodes,
  normalizeCapabilityOptions,
  formatCapabilityCodes,
  validateAuthorizationPeriod,
  validateServiceNetworkForm,
  buildServiceNetworkQuery,
  buildServiceNetworkPayload,
  buildPausePayload,
  buildResumePayload,
  isRowVersionConflict,
  canPause,
  canResume,
  resolveBaseSummary,
  resolveDerived,
  displayPauseInfo,
  formatDateRange,
  formatServiceTypes,
  storeFormatLabel,
  dealershipStateLabel,
  enableLabel,
  buildDealershipSearchParams,
  mergeDealershipCandidates,
  isValidDealershipSelection
} from '@/utils/afs/serviceNetwork'

// 权限码（6 个，三端一致）：afs:serviceNetwork:info:list（菜单/列表）、
// afs:serviceNetwork:info:query、afs:serviceNetwork:info:add、afs:serviceNetwork:info:edit、
// afs:serviceNetwork:accept:pause、afs:serviceNetwork:accept:resume
// 列显隐定义（与表格列顺序一致，索引连续 0..12）
// 新增「经营类型」列插在索引 3，导致后续 key 整体后移；缓存键升级为 AfsServiceNetwork#columns2，
// 避免旧缓存按 key 误匹配到错位列（旧用户取新默认列配置，新列默认可见）
const COLUMN_DEFS = [
  { key: 0, label: '门店代码' },
  { key: 1, label: '门店名称' },
  { key: 2, label: '服务类型' },
  { key: 3, label: '经营类型' },
  { key: 4, label: '授权状态' },
  { key: 5, label: '授权有效期' },
  { key: 6, label: '展示状态' },
  { key: 7, label: '服务能力' },
  { key: 8, label: '接单状态' },
  { key: 9, label: '对外可见' },
  { key: 10, label: '可接单' },
  { key: 11, label: '可发起预约' },
  { key: 12, label: '展示标签' }
]

function emptyQuery(pageSize) {
  return {
    dealershipCode: '',
    authorizationStatus: '',
    displayStatus: '',
    acceptStatus: '',
    pageNum: 1,
    pageSize: pageSize || 10
  }
}

function emptyForm() {
  return {
    dealershipCode: '',
    authorizationStatus: 'UNAUTHORIZED',
    authorizationStartDate: '',
    authorizationEndDate: '',
    displayStatus: 'HIDDEN',
    capabilityCodes: [],
    rowVersion: null,
    acceptStatus: '',
    pauseReason: '',
    pauseStartTime: ''
  }
}

export default {
  name: 'AfsServiceNetwork',
  components: { StatusBadge },
  data() {
    return {
      columns: loadListColumns('AfsServiceNetwork#columns2', COLUMN_DEFS),
      authorizationStatusOptions: AUTHORIZATION_STATUS_OPTIONS,
      displayStatusOptions: DISPLAY_STATUS_OPTIONS,
      acceptStatusOptions: ACCEPT_STATUS_OPTIONS,
      capabilityFallbackHint: CAPABILITY_FALLBACK_HINT,
      loading: false,
      showSearch: true,
      list: [],
      total: 0,
      queryParams: emptyQuery(10),
      capabilityOptions: [],
      capabilityLoadFailed: false,
      dealershipCandidates: [],
      selectedDealership: null,
      dealershipLoading: false,
      dealershipSearchError: '',
      dealershipCandidatesLoaded: false,
      dealershipSearchSeq: 0,
      editBaseInfo: null,
      detailVisible: false,
      detailLoading: false,
      detailError: false,
      detail: null,
      detailCode: '',
      open: false,
      dialogTitle: '',
      isEdit: false,
      submitting: false,
      form: emptyForm(),
      pauseOpen: false,
      pauseSubmitting: false,
      pauseTarget: {
        dealershipCode: '',
        rowVersion: null
      },
      pauseForm: {
        pauseReason: '',
        rowVersion: null
      }
    }
  },
  computed: {
    capabilityAllowCreate() {
      return this.capabilityOptions.length === 0 || this.capabilityLoadFailed
    },
    capabilitySelectOptions() {
      const list = this.capabilityOptions.map(function(item) {
        return { code: item.code, label: item.label }
      })
      const known = {}
      list.forEach(function(item) {
        known[item.code] = true
      })
      const extra = normalizeCapabilityCodes(this.form.capabilityCodes)
      extra.forEach(function(code) {
        if (!known[code]) {
          known[code] = true
          list.push({ code: code, label: code + '（未在字典）' })
        }
      })
      return list
    },
    dealershipOptions() {
      return mergeDealershipCandidates([this.dealershipCandidates], this.selectedDealership)
    },
    selectedDealershipSummary() {
      const item = this.selectedDealership
      if (!item) return ''
      const parts = []
      if (item.name) parts.push('名称：' + item.name)
      parts.push('经营类型：' + storeFormatLabel(item.storeFormat))
      if (item.serviceType !== null && item.serviceType !== undefined && item.serviceType !== '') {
        parts.push('服务类型：' + formatServiceTypes(item.serviceType))
      }
      if (item.state !== null && item.state !== undefined && item.state !== '') {
        parts.push('营业状态：' + dealershipStateLabel(item.state))
      }
      if (item.enable !== null && item.enable !== undefined) {
        parts.push('启用状态：' + enableLabel(item.enable))
      }
      return parts.join('；')
    },
    editBaseSummary() {
      return resolveBaseSummary({
        dealershipCode: this.form.dealershipCode,
        baseInfo: this.editBaseInfo,
        baseUnavailable: !this.editBaseInfo
      })
    },
    detailBaseSummary() {
      return resolveBaseSummary(this.detail)
    },
    detailPauseInfo() {
      return displayPauseInfo(this.detail)
    },
    editPauseInfo() {
      return displayPauseInfo(this.form)
    },
    formRules() {
      return {
        dealershipCode: [{ validator: this.validateDealershipCodeRule, trigger: 'change' }],
        authorizationStatus: [{ required: true, message: '授权状态不能为空', trigger: 'change' }],
        displayStatus: [{ required: true, message: '展示状态不能为空', trigger: 'change' }],
        authorizationStartDate: [{ validator: this.validatePeriodRule, trigger: 'change' }],
        authorizationEndDate: [{ validator: this.validatePeriodRule, trigger: 'change' }]
      }
    }
  },
  created() {
    this.getList()
    this.loadCapabilities()
  },
  methods: {
    authorizationStatusLabel,
    authorizationStatusTag,
    effectiveAuthStatusLabel,
    effectiveAuthStatusTag,
    displayStatusLabel,
    displayStatusTag,
    acceptStatusLabel,
    acceptStatusTag,
    formatCapabilityCodes,
    formatDateRange,
    resolveBaseSummary,
    resolveDerived,
    displayPauseInfo,
    canPause,
    canResume,
    validateDealershipCodeRule(rule, value, callback) {
      if (this.isEdit) {
        callback()
        return
      }
      const code = value === null || value === undefined ? '' : String(value).trim()
      if (code === '') {
        callback(new Error('门店代码不能为空'))
      } else if (code.length > 64) {
        callback(new Error('门店代码长度不能超过64个字符'))
      } else if (!isValidDealershipSelection(code, this.selectedDealership)) {
        callback(new Error('请从门店候选列表中选择门店代码'))
      } else {
        callback()
      }
    },
    handleDealershipFocus() {
      if (!this.dealershipCandidatesLoaded && !this.dealershipLoading) {
        this.searchDealerships('')
      }
    },
    handleDealershipChange(code) {
      if (!code) {
        this.selectedDealership = null
        return
      }
      const found = this.dealershipOptions.find(function(item) {
        return item.code === code
      })
      this.selectedDealership = found ? Object.assign({}, found) : null
    },
    async searchDealerships(keyword) {
      const seq = this.dealershipSearchSeq + 1
      this.dealershipSearchSeq = seq
      this.dealershipLoading = true
      this.dealershipSearchError = ''
      const paramsList = buildDealershipSearchParams(keyword)
      try {
        const responses = await Promise.all(paramsList.map(function(params) {
          return listDealership(params)
        }))
        if (seq !== this.dealershipSearchSeq) return
        const lists = responses.map(function(res) {
          return (res && res.data && res.data.items) || []
        })
        this.dealershipCandidates = mergeDealershipCandidates(lists)
        this.dealershipCandidatesLoaded = true
      } catch (err) {
        if (seq !== this.dealershipSearchSeq) return
        this.dealershipSearchError = '门店候选查询失败，请确认具有门店查询权限或稍后重试'
      } finally {
        if (seq === this.dealershipSearchSeq) this.dealershipLoading = false
      }
    },
    validatePeriodRule(rule, value, callback) {
      const message = validateAuthorizationPeriod(
        this.form.authorizationStatus,
        this.form.authorizationStartDate,
        this.form.authorizationEndDate
      )
      if (message) {
        callback(new Error(message))
      } else {
        callback()
      }
    },
    async getList() {
      this.loading = true
      const params = buildServiceNetworkQuery(this.queryParams)
      try {
        const response = await listServiceNetworks(params)
        this.list = (response.data && response.data.items) || []
        this.total = (response.data && response.data.total) || 0
      } catch (err) {
        this.list = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      const pageSize = this.queryParams.pageSize
      this.queryParams = emptyQuery(pageSize)
      if (this.$refs.queryForm) this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    async loadCapabilities() {
      try {
        const res = await listCapabilities()
        this.capabilityOptions = normalizeCapabilityOptions((res && res.data) || [])
        this.capabilityLoadFailed = false
      } catch (err) {
        this.capabilityOptions = []
        this.capabilityLoadFailed = true
      }
    },
    openDetail(row) {
      this.detailCode = row.dealershipCode
      this.detailVisible = true
      this.fetchDetail(row.dealershipCode)
    },
    async fetchDetail(dealershipCode) {
      this.detailCode = dealershipCode
      this.detailLoading = true
      this.detailError = false
      try {
        const res = await getServiceNetwork(dealershipCode)
        this.detail = (res && res.data) || null
        if (!this.detail) this.detailError = true
      } catch (err) {
        this.detail = null
        this.detailError = true
      } finally {
        this.detailLoading = false
      }
    },
    retryDetail() {
      if (this.detail && this.detail.dealershipCode) {
        this.fetchDetail(this.detail.dealershipCode)
      } else if (this.detailCode) {
        this.fetchDetail(this.detailCode)
      }
    },
    openAdd() {
      this.form = emptyForm()
      this.isEdit = false
      this.dialogTitle = '新增服务网络'
      this.selectedDealership = null
      this.editBaseInfo = null
      this.dealershipCandidates = []
      this.dealershipSearchError = ''
      this.dealershipCandidatesLoaded = false
      this.dealershipSearchSeq += 1
      this.dealershipLoading = false
      this.open = true
      this.loadCapabilities()
      this.searchDealerships('')
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    async openEdit(row) {
      this.loadCapabilities()
      try {
        const res = await getServiceNetwork(row.dealershipCode)
        const data = (res && res.data) || row
        this.form = {
          dealershipCode: data.dealershipCode || row.dealershipCode,
          authorizationStatus: data.authorizationStatus || 'UNAUTHORIZED',
          authorizationStartDate: data.authorizationStartDate || '',
          authorizationEndDate: data.authorizationEndDate || '',
          displayStatus: data.displayStatus || 'HIDDEN',
          capabilityCodes: normalizeCapabilityCodes(data.capabilityCodes),
          rowVersion: data.rowVersion,
          acceptStatus: data.acceptStatus || '',
          pauseReason: data.pauseReason || '',
          pauseStartTime: data.pauseStartTime || ''
        }
        this.selectedDealership = null
        this.dealershipCandidates = []
        this.dealershipSearchError = ''
        this.dealershipCandidatesLoaded = false
        this.dealershipSearchSeq += 1
        this.dealershipLoading = false
        this.editBaseInfo = (data.baseInfo && typeof data.baseInfo === 'object')
          ? data.baseInfo
          : ((row.baseInfo && typeof row.baseInfo === 'object') ? row.baseInfo : null)
        this.isEdit = true
        this.dialogTitle = '修改服务网络'
        this.open = true
        this.$nextTick(() => {
          if (this.$refs.form) this.$refs.form.clearValidate()
        })
      } catch (err) {
        // 错误由响应拦截器统一提示
      }
    },
    submitForm() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        if (!this.isEdit && !isValidDealershipSelection(this.form.dealershipCode, this.selectedDealership)) {
          this.$modal.msgWarning('请从门店候选列表中选择门店代码')
          return
        }
        const mode = this.isEdit ? 'edit' : 'add'
        const errors = validateServiceNetworkForm(this.form, mode, this.capabilityOptions)
        const errorKeys = Object.keys(errors)
        if (errorKeys.length > 0) {
          this.$modal.msgWarning(errors[errorKeys[0]])
          return
        }
        const payload = buildServiceNetworkPayload(this.form, mode)
        const code = this.form.dealershipCode
        this.submitting = true
        const request = this.isEdit
          ? updateServiceNetwork(code, payload)
          : addServiceNetwork(payload)
        request.then(res => {
          this.$modal.msgSuccess(this.isEdit ? '修改成功' : '新增成功')
          this.open = false
          this.handleMutationSuccess(res, code)
        }).catch(err => {
          if (isRowVersionConflict(err)) this.handleConflict()
        }).finally(() => {
          this.submitting = false
        })
      })
    },
    openPause(row) {
      if (row.rowVersion === null || row.rowVersion === undefined || row.rowVersion === '') {
        this.$modal.msgWarning('当前行缺少版本号，请刷新列表后重试')
        this.getList()
        return
      }
      this.pauseTarget = {
        dealershipCode: row.dealershipCode,
        rowVersion: row.rowVersion
      }
      this.pauseForm = {
        pauseReason: '',
        rowVersion: row.rowVersion
      }
      this.pauseOpen = true
    },
    submitPause() {
      const payload = buildPausePayload(this.pauseForm)
      if (payload.error) {
        this.$modal.msgWarning(payload.error)
        return
      }
      const code = this.pauseTarget.dealershipCode
      this.pauseSubmitting = true
      pauseAccept(code, payload).then(res => {
        this.$modal.msgSuccess('已暂停接单')
        this.pauseOpen = false
        this.handleMutationSuccess(res, code)
      }).catch(err => {
        if (isRowVersionConflict(err)) this.handleConflict()
      }).finally(() => {
        this.pauseSubmitting = false
      })
    },
    handleResume(row) {
      if (row.rowVersion === null || row.rowVersion === undefined || row.rowVersion === '') {
        this.$modal.msgWarning('当前行缺少版本号，请刷新列表后重试')
        this.getList()
        return
      }
      const payload = buildResumePayload(row.rowVersion)
      if (payload.error) {
        this.$modal.msgWarning(payload.error)
        return
      }
      const code = row.dealershipCode
      this.$modal.confirm('确认恢复接单？恢复后该网点在满足门店基础与授权条件时可接单。').then(() => {
        return resumeAccept(code, payload)
      }).then(res => {
        this.$modal.msgSuccess('已恢复接单')
        this.handleMutationSuccess(res, code)
      }).catch(err => {
        if (isRowVersionConflict(err)) this.handleConflict()
      })
    },
    handleMutationSuccess(res, dealershipCode) {
      const latest = res && res.data && typeof res.data === 'object' &&
        (res.data.dealershipCode || res.data.rowVersion !== undefined) ? res.data : null
      if (latest) {
        const targetCode = latest.dealershipCode || dealershipCode
        this.list = this.list.map(function(item) {
          if (item.dealershipCode === targetCode) {
            return Object.assign({}, item, latest)
          }
          return item
        })
        if (this.detail && this.detail.dealershipCode === targetCode) {
          this.detail = Object.assign({}, this.detail, latest)
        }
      }
      this.getList()
      if (this.detailVisible && this.detail && this.detail.dealershipCode) {
        this.fetchDetail(this.detail.dealershipCode)
      }
    },
    handleConflict() {
      this.$modal.msgWarning(ROW_VERSION_CONFLICT_MESSAGE)
      this.open = false
      this.pauseOpen = false
      this.getList()
      if (this.detailVisible && (this.detailCode || (this.detail && this.detail.dealershipCode))) {
        this.fetchDetail(this.detailCode || this.detail.dealershipCode)
      }
    }
  }
}
</script>

<style scoped lang="scss">
.afs-service-network-page {
  .detail-body {
    padding: 0 20px 20px;
  }

  .field-tip {
    color: #64748B;
    font-size: 12px;
    line-height: 18px;
    margin-top: 4px;

    &--error {
      color: #DC2626;
    }
  }

  .readonly-box {
    background: #F1F5F9;
    border: 1px solid #E2E8F0;
    border-radius: 4px;
    padding: 8px 12px;
    color: #475569;
    font-size: 13px;
    line-height: 20px;
  }
}
</style>
