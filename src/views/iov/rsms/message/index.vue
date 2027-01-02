<template>
  <div class="app-container rsms-page">
    <!-- 页面权限（菜单下发）：iov:rsms:message:list -->
    <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" v-show="showSearch">
      <el-form-item :label="$t('rsms.message.vin')" prop="vin">
        <el-input v-model="queryParams.vin" :placeholder="$t('rsms.vehicle.vinPlaceholder')" clearable style="width: 170px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item :label="$t('rsms.message.messageType')" prop="messageType">
        <el-select v-model="queryParams.messageType" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 170px">
          <el-option v-for="item in messageTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.message.protocolVersion')" prop="protocolVersion">
        <el-select v-model="queryParams.protocolVersion" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 170px">
          <el-option v-for="item in protocolVersionOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.message.samplingTime')">
        <el-date-picker
          v-model="samplingRange"
          style="width: 340px"
          value-format="yyyy-MM-dd HH:mm:ss"
          :default-time="['00:00:00', '23:59:59']"
          type="datetimerange"
          range-separator="-"
          :start-placeholder="$t('rsms.common.startTime')"
          :end-placeholder="$t('rsms.common.endTime')"
        />
      </el-form-item>
      <el-form-item :label="$t('rsms.message.targetId')" prop="targetId">
        <el-input v-model="queryParams.targetId" placeholder="目标平台 ID" clearable style="width: 130px" />
      </el-form-item>
      <el-form-item :label="$t('rsms.message.deliveryStatus')" prop="deliveryStatus">
        <el-select v-model="queryParams.deliveryStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 130px">
          <el-option v-for="item in deliveryStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.message.errorCode')" prop="errorCode">
        <el-input v-model="queryParams.errorCode" placeholder="错误码" clearable style="width: 120px" />
      </el-form-item>
      <el-form-item :label="$t('rsms.message.keyword')" prop="keyword">
        <el-input v-model="queryParams.keyword" :placeholder="$t('rsms.common.keywordPlaceholder')" clearable style="width: 160px" />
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
          icon="el-icon-s-promotion"
          size="mini"
          @click="handleOpenResend()"
          v-hasPermi="['iov:rsms:message:resend']"
        >{{ $t('rsms.message.resendTitle') }}</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          plain
          icon="el-icon-list"
          size="mini"
          @click="handleOpenResendList"
          v-hasPermi="['iov:rsms:message:resend']"
        >{{ $t('rsms.message.resendListTitle') }}</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['iov:rsms:message:export']"
        >{{ $t('rsms.common.export') }}</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
    </el-row>

    <el-alert v-if="loadError" :title="loadError" type="error" show-icon :closable="false" class="rsms-error">
      <el-button type="text" @click="getList">{{ $t('rsms.common.retry') }}</el-button>
    </el-alert>

    <el-table v-loading="loading" :data="list" :empty-text="$t('rsms.common.noData')" border>
      <el-table-column label="消息ID" prop="id" width="150" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.message.vin')" prop="vin" width="170" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.message.messageType')" width="160" align="center">
        <template slot-scope="scope">{{ messageTypeLabel(scope.row.messageType) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.message.protocolVersion')" width="150" align="center">
        <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.message.samplingTime')" width="160" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.samplingTime) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.message.targetId')" min-width="240">
        <template slot-scope="scope">
          <el-tooltip v-if="messageTargetList(scope.row).length" :content="messageTargetTooltip(scope.row)" placement="top">
            <div class="target-cell">
              <span v-for="(target, index) in messageTargetList(scope.row)" :key="index" class="target-item">
                <span>{{ messageTargetText(target) }}</span>
                <el-tag
                  :type="deliveryStatusTagType(target.deliveryStatus || target.status)"
                  size="mini"
                  class="target-status-tag"
                >{{ deliveryStatusLabel(target.deliveryStatus || target.status) }}</el-tag>
                <span v-if="index < messageTargetList(scope.row).length - 1">；</span>
              </span>
            </div>
          </el-tooltip>
          <span v-else>{{ $t('rsms.message.notForwarded') }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.message.deliveryStatus')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag
            v-if="messageDeliveryStatus(scope.row)"
            :type="deliveryStatusTagType(messageDeliveryStatus(scope.row))"
            size="mini"
          >{{ deliveryStatusLabel(messageDeliveryStatus(scope.row)) }}</el-tag>
          <span v-else>{{ $t('rsms.message.notForwarded') }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.message.errorCode')" width="120" align="center">
        <template slot-scope="scope">{{ safeText(scope.row.errorCode) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.actions')" width="180" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
            v-hasPermi="['iov:rsms:message:query']"
          >{{ $t('rsms.common.detail') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-s-promotion"
            @click="handleOpenResend(scope.row)"
            v-hasPermi="['iov:rsms:message:resend']"
          >{{ $t('rsms.message.resendTitle') }}</el-button>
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

    <!-- 消息详情 -->
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.message.detailTitle')" size="700px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false">
          <el-button type="text" @click="loadMessageDetail(currentId)">{{ $t('rsms.common.retry') }}</el-button>
        </el-alert>
        <template v-else>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="消息ID">{{ safeText(detail.id || currentId) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.vin')">{{ safeText(detail.vin) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.messageType')">{{ messageTypeLabel(detail.messageType) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.protocolVersion')">{{ protocolVersionLabel(detail.protocolVersion) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.samplingTime')">{{ formatTime(detail.samplingTime) }}</el-descriptions-item>
            <el-descriptions-item label="接收时间">{{ formatTime(detail.receiveTime) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.deliveryStatus')">{{ deliveryStatusLabel(messageDeliveryStatus(detail)) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.errorCode')">{{ safeText(detail.errorCode) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.message.rawPayload') }}</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item :label="$t('rsms.message.hex')">
              <pre class="code-block">{{ rawHexDisplay }}</pre>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.base64')">
              <pre class="code-block">{{ rawBase64Display }}</pre>
            </el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.message.parsedFields') }}</div>
          <el-table :data="parsedFieldRows" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column :label="$t('rsms.message.fieldName')" prop="fieldName" min-width="160" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.message.fieldValue')" min-width="180" show-overflow-tooltip>
              <template slot-scope="scope">{{ displayValue(scope.row.value) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.message.fieldSource')" width="120" align="center">
              <template slot-scope="scope">
                <el-tag :type="fieldSourceTagType(scope.row.source)" size="mini">{{ fieldSourceLabel(scope.row.source) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>

          <div class="section-title">{{ $t('rsms.message.validationInfo') }}</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="校验状态">
              <el-tag :type="validationStatusTagType(detail.validationStatus)" size="mini">{{ validationStatusLabel(detail.validationStatus) }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="校验结果">{{ detail.checksumValid === undefined ? '--' : (detail.checksumValid ? '通过' : '失败') }}</el-descriptions-item>
            <el-descriptions-item label="异常信息">{{ safeText(detail.anomalyMessage || detail.anomaly || detail.errorMessage || detail.validationMessage) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.message.deliveryRecords') }}</div>
          <el-table :data="deliveryRecords" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column label="目标客户端平台" min-width="170" show-overflow-tooltip>
              <template slot-scope="scope">{{ targetLabel(scope.row) }}</template>
            </el-table-column>
            <el-table-column label="跳次" width="70" align="center">
              <template slot-scope="scope">{{ safeText(scope.row.hop || scope.row.attempt, '-') }}</template>
            </el-table-column>
            <el-table-column label="发送/应答状态" width="130" align="center">
              <template slot-scope="scope">
                <el-tag :type="deliveryStatusTagType(scope.row.deliveryStatus || scope.row.status)" size="mini">
                  {{ deliveryStatusLabel(scope.row.deliveryStatus || scope.row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="应答/结果" min-width="130" show-overflow-tooltip>
              <template slot-scope="scope">{{ safeText(scope.row.ackMessage || scope.row.ackCode || scope.row.result || scope.row.errorMessage) }}</template>
            </el-table-column>
            <el-table-column label="时间" width="150" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.ackTime || scope.row.confirmTime || scope.row.sendTime) }}</template>
            </el-table-column>
          </el-table>
        </template>
      </div>
    </detail-drawer>

    <!-- 新建补报任务 -->
    <el-dialog :title="$t('rsms.message.resendTitle')" :visible.sync="resendOpen" width="640px" append-to-body :close-on-click-modal="false">
      <el-form ref="resendForm" :model="resendForm" :rules="resendRules" label-width="130px" size="small">
        <el-form-item :label="$t('rsms.message.vin')" prop="vin">
          <el-input v-model="resendForm.vin" :placeholder="$t('rsms.vehicle.vinPlaceholder')" maxlength="17" />
        </el-form-item>
        <el-form-item :label="$t('rsms.message.resendRange')" prop="timeRange">
          <el-date-picker
            v-model="resendForm.timeRange"
            style="width: 100%"
            value-format="yyyy-MM-dd HH:mm:ss"
            :default-time="['00:00:00', '23:59:59']"
            type="datetimerange"
            range-separator="-"
            :start-placeholder="$t('rsms.common.startTime')"
            :end-placeholder="$t('rsms.common.endTime')"
          />
        </el-form-item>
        <el-form-item :label="$t('rsms.message.resendTargets')" prop="targetIds">
          <el-input v-model="resendForm.targetIds" :placeholder="$t('rsms.vehicle.targetPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.message.resendMessageIds')" prop="messageIds">
          <el-input v-model="resendForm.messageIds" placeholder="多个消息 ID 以逗号分隔" />
        </el-form-item>
        <el-form-item :label="$t('rsms.message.resendReason')" prop="reason">
          <el-input v-model="resendForm.reason" type="textarea" :rows="3" :placeholder="$t('rsms.message.resendReasonPlaceholder')" />
        </el-form-item>
      </el-form>
      <div v-if="resendResult" class="resend-result">
        <el-alert
          :title="$t('rsms.message.resendCreated')"
          :type="resendResultType"
          :description="resendResultSummary"
          show-icon
          :closable="false"
        />
        <el-table :data="resendResultItems" size="mini" border style="margin-top: 8px">
          <el-table-column label="消息ID" prop="messageId" min-width="140" show-overflow-tooltip />
          <el-table-column label="目标客户端平台" width="170" show-overflow-tooltip>
            <template slot-scope="scope">{{ targetLabel(scope.row) }}</template>
          </el-table-column>
          <el-table-column :label="$t('rsms.message.resendResult')" width="120" align="center">
            <template slot-scope="scope">
              <el-tag :type="resendItemResultTagType(scope.row.result || scope.row.status)" size="mini">
                {{ resendItemResultLabel(scope.row.result || scope.row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="$t('rsms.common.reason')" min-width="160" show-overflow-tooltip>
            <template slot-scope="scope">{{ safeText(scope.row.reason || scope.row.message) }}</template>
          </el-table-column>
        </el-table>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="resendOpen = false">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button type="primary" size="small" :loading="resendSubmitLoading" @click="submitResend">{{ $t('rsms.message.resendCreate') }}</el-button>
      </div>
    </el-dialog>

    <!-- 补报任务列表 -->
    <el-dialog :title="$t('rsms.message.resendListTitle')" :visible.sync="resendListOpen" width="860px" append-to-body>
      <el-form :model="resendQuery" size="small" :inline="true">
        <el-form-item :label="$t('rsms.message.vin')">
          <el-input v-model="resendQuery.vin" clearable style="width: 150px" />
        </el-form-item>
        <el-form-item :label="$t('rsms.message.resendStatus')">
          <el-select v-model="resendQuery.status" clearable style="width: 120px">
            <el-option v-for="item in resendStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.message.targetId')">
          <el-input v-model="resendQuery.targetId" clearable style="width: 120px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" size="mini" @click="handleResendQuery">{{ $t('rsms.common.search') }}</el-button>
        </el-form-item>
      </el-form>
      <el-alert v-if="resendListError" :title="resendListError" type="error" show-icon :closable="false" class="rsms-error" />
      <el-table v-loading="resendListLoading" :data="resendList" :empty-text="$t('rsms.common.noData')" border size="mini">
        <el-table-column label="任务ID" min-width="140" show-overflow-tooltip>
          <template slot-scope="scope">{{ safeText(scope.row.taskId || scope.row.id) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.message.vin')" prop="vin" width="160" show-overflow-tooltip />
        <el-table-column :label="$t('rsms.message.resendStatus')" width="110" align="center">
          <template slot-scope="scope">
            <el-tag :type="resendStatusTagType(scope.row.status)" size="mini">{{ resendStatusLabel(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="开始时间" width="150" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.startTime) }}</template>
        </el-table-column>
        <el-table-column label="结束时间" width="150" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.endTime) }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="150" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.common.actions')" width="90" align="center">
          <template slot-scope="scope">
            <el-button size="mini" type="text" @click="handleOpenResendDetail(scope.row)">{{ $t('rsms.common.detail') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="resendTotal > 0"
        :total="resendTotal"
        :page.sync="resendQuery.pageNum"
        :limit.sync="resendQuery.pageSize"
        @pagination="getResendList"
      />
    </el-dialog>

    <!-- 补报任务详情 -->
    <el-dialog :title="$t('rsms.message.resendDetailTitle')" :visible.sync="resendDetailOpen" width="760px" append-to-body>
      <div v-loading="resendDetailLoading">
        <el-alert v-if="resendDetailError" :title="resendDetailError" type="error" show-icon :closable="false" class="rsms-error" />
        <template v-else>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="任务ID">{{ safeText(resendDetail.taskId || resendDetail.id) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.vin')">{{ safeText(resendDetail.vin) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.message.resendStatus')">{{ resendStatusLabel(resendDetail.status) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.common.reason')">{{ safeText(resendDetail.reason) }}</el-descriptions-item>
            <el-descriptions-item label="开始时间">{{ formatTime(resendDetail.startTime) }}</el-descriptions-item>
            <el-descriptions-item label="结束时间">{{ formatTime(resendDetail.endTime) }}</el-descriptions-item>
          </el-descriptions>
          <div class="section-title">{{ $t('rsms.message.resendItems') }}</div>
          <el-table :data="resendDetailItems" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column label="消息ID" prop="messageId" min-width="140" show-overflow-tooltip />
            <el-table-column label="目标客户端平台" width="170" show-overflow-tooltip>
              <template slot-scope="scope">{{ targetLabel(scope.row) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.message.resendResult')" width="120" align="center">
              <template slot-scope="scope">
                <el-tag :type="resendItemResultTagType(scope.row.result || scope.row.status)" size="mini">
                  {{ resendItemResultLabel(scope.row.result || scope.row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.common.reason')" min-width="180" show-overflow-tooltip>
              <template slot-scope="scope">{{ safeText(scope.row.reason || scope.row.message) }}</template>
            </el-table-column>
          </el-table>
        </template>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// 页面权限（菜单下发）：iov:rsms:message:list
// 按钮权限：iov:rsms:message:query / resend / export
import { saveAs } from 'file-saver'
import {
  listMessages,
  getMessage,
  exportMessages,
  addResendTask,
  listResendTasks,
  getResendTask
} from '@/api/iov/rsms'
import {
  MESSAGE_TYPE_OPTIONS,
  PROTOCOL_VERSION_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  RESEND_STATUS_OPTIONS,
  MESSAGE_EXPORT_COLUMNS,
  normalizePageResponse,
  normalizeListResponse,
  unwrapApiData,
  cleanQueryParams,
  applyTimeRange,
  buildResendPayload,
  validateResendForm,
  messageTypeLabel,
  protocolVersionLabel,
  deliveryStatusLabel,
  deliveryStatusTagType,
  fieldSourceLabel,
  fieldSourceTagType,
  validationStatusLabel,
  validationStatusTagType,
  resendStatusLabel,
  resendStatusTagType,
  resendItemResultLabel,
  resendItemResultTagType,
  targetDisplay,
  messageTargetList,
  messageTargetText,
  messageTargetsText,
  messageTargetTooltip,
  messageDeliveryStatus,
  messageTargetsStatusText,
  toCsv,
  csvFileName,
  safeText
} from '@/utils/iov/rsms'

function defaultResendForm() {
  return {
    vin: '',
    timeRange: [],
    targetIds: '',
    messageIds: '',
    reason: ''
  }
}

export default {
  name: 'RsmsMessage',
  data() {
    return {
      loading: false,
      detailLoading: false,
      exportLoading: false,
      showSearch: true,
      loadError: '',
      total: 0,
      list: [],
      samplingRange: [],
      messageTypeOptions: MESSAGE_TYPE_OPTIONS,
      protocolVersionOptions: PROTOCOL_VERSION_OPTIONS,
      deliveryStatusOptions: DELIVERY_STATUS_OPTIONS,
      resendStatusOptions: RESEND_STATUS_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        vin: undefined,
        messageType: undefined,
        protocolVersion: undefined,
        targetId: undefined,
        deliveryStatus: undefined,
        errorCode: undefined,
        keyword: undefined
      },
      detailOpen: false,
      detailError: '',
      detail: {},
      currentId: '',
      resendOpen: false,
      resendSubmitLoading: false,
      resendForm: defaultResendForm(),
      resendResult: null,
      resendRules: {
        vin: [{ required: true, message: '请输入 VIN', trigger: 'blur' }],
        timeRange: [{ required: true, message: '请选择补报时间范围', trigger: 'change' }],
        reason: [{ required: true, message: '请输入补报原因', trigger: 'blur' }]
      },
      resendListOpen: false,
      resendListLoading: false,
      resendListError: '',
      resendList: [],
      resendTotal: 0,
      resendQuery: {
        pageNum: 1,
        pageSize: 10,
        vin: undefined,
        status: undefined,
        targetId: undefined
      },
      resendDetailOpen: false,
      resendDetailLoading: false,
      resendDetailError: '',
      resendDetail: {}
    }
  },
  computed: {
    rawHexDisplay() {
      const detail = this.detail || {}
      return detail.rawHex || detail.hex || detail.rawPayloadHex || '--'
    },
    rawBase64Display() {
      const detail = this.detail || {}
      return detail.rawBase64 || detail.base64 || detail.rawPayloadBase64 || '--'
    },
    parsedFieldRows() {
      const detail = this.detail || {}
      const source = detail.parsedFields || detail.fields || detail.parsedData || []
      if (Array.isArray(source)) {
        return source.map((item, index) => {
          if (item && typeof item === 'object') {
            return {
              fieldName: item.fieldName || item.name || item.key || item.field || ('field_' + index),
              value: item.value !== undefined ? item.value : item.fieldValue,
              source: item.source || item.valueSource || item.valueType || 'RAW'
            }
          }
          return { fieldName: 'field_' + index, value: item, source: 'RAW' }
        })
      }
      if (source && typeof source === 'object') {
        return Object.keys(source).map(key => ({ fieldName: key, value: source[key], source: 'RAW' }))
      }
      return []
    },
    deliveryRecords() {
      const detail = this.detail || {}
      return detail.deliveryRecords || detail.targetDeliveries || detail.hops || detail.forwardRecords || []
    },
    resendResultItems() {
      if (!this.resendResult) return []
      return this.resendResult.items || this.resendResult.resendItems || this.resendResult.results || []
    },
    resendResultSummary() {
      const result = this.resendResult || {}
      const items = this.resendResultItems
      const statusOf = item => item && (item.result || item.status)
      const success = result.successCount !== undefined ? result.successCount : items.filter(i => statusOf(i) === 'ACKED').length
      const failed = result.failedCount !== undefined ? result.failedCount : items.filter(i => ['ACKED', 'SENT', 'UNKNOWN', 'NOT_RESENDABLE'].indexOf(statusOf(i)) < 0).length
      const notResendable = result.notResendableCount !== undefined ? result.notResendableCount
        : (result.notAllowedCount !== undefined ? result.notAllowedCount : items.filter(i => statusOf(i) === 'NOT_RESENDABLE').length)
      const parts = ['成功 ' + success, '失败 ' + failed, '不可补范围 ' + notResendable]
      if (result.message) parts.unshift(result.message)
      return parts.join('；')
    },
    resendResultType() {
      const result = this.resendResult || {}
      const items = this.resendResultItems
      const statusOf = item => item && (item.result || item.status)
      const hasFailed = items.some(i => statusOf(i) !== 'ACKED') ||
        ['FAILED', 'PARTIAL_SUCCESS', 'NO_RESENDABLE', 'RUNNING', 'PENDING'].indexOf(result.status) >= 0
      return hasFailed ? 'warning' : 'success'
    },
    resendDetailItems() {
      const detail = this.resendDetail || {}
      return detail.items || detail.resendItems || detail.results || []
    }
  },
  created() {
    this.getList()
  },
  methods: {
    messageTypeLabel,
    protocolVersionLabel,
    deliveryStatusLabel,
    deliveryStatusTagType,
    fieldSourceLabel,
    fieldSourceTagType,
    resendStatusLabel,
    resendStatusTagType,
    resendItemResultLabel,
    resendItemResultTagType,
    validationStatusLabel,
    validationStatusTagType,
    messageTargetList,
    messageTargetText,
    messageTargetsText,
    messageTargetTooltip,
    messageDeliveryStatus,
    messageTargetsStatusText,
    safeText,
    targetLabel(row) {
      return targetDisplay(row)
    },
    formatTime(value) {
      if (!value) return '--'
      const formatted = this.parseTime(value, '{y}-{m}-{d} {h}:{i}:{s}')
      return formatted || String(value)
    },
    displayValue(value) {
      if (value === null || value === undefined || value === '') return '--'
      if (typeof value === 'object') {
        try {
          return JSON.stringify(value)
        } catch (e) {
          return String(value)
        }
      }
      return String(value)
    },
    buildQuery() {
      const query = Object.assign({}, this.queryParams)
      applyTimeRange(query, this.samplingRange, 'samplingTimeStart', 'samplingTimeEnd')
      return cleanQueryParams(query)
    },
    buildFilterQuery() {
      const query = Object.assign({}, this.queryParams)
      applyTimeRange(query, this.samplingRange, 'samplingTimeStart', 'samplingTimeEnd')
      delete query.pageNum
      delete query.pageSize
      return cleanQueryParams(query)
    },
    getList() {
      this.loading = true
      this.loadError = ''
      listMessages(this.buildQuery()).then(response => {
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
      this.samplingRange = []
      this.queryParams.vin = undefined
      this.queryParams.messageType = undefined
      this.queryParams.protocolVersion = undefined
      this.queryParams.targetId = undefined
      this.queryParams.deliveryStatus = undefined
      this.queryParams.errorCode = undefined
      this.queryParams.keyword = undefined
      this.handleQuery()
    },
    loadMessageDetail(id) {
      if (!id) return
      this.currentId = id
      this.detailLoading = true
      this.detailError = ''
      getMessage(id).then(response => {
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
      this.loadMessageDetail(row.id)
    },
    handleOpenResend(row) {
      this.resendResult = null
      this.resendForm = defaultResendForm()
      if (row) {
        this.resendForm.vin = row.vin || ''
        this.resendForm.messageIds = row.id !== undefined && row.id !== null ? String(row.id) : ''
        if (row.samplingTime) {
          const start = this.parseTime(row.samplingTime, '{y}-{m}-{d} {h}:{i}:{s}')
          this.resendForm.timeRange = start ? [start, start] : []
        }
      } else if (this.queryParams.vin) {
        this.resendForm.vin = this.queryParams.vin
      }
      this.resendOpen = true
      this.$nextTick(() => {
        if (this.$refs.resendForm) this.$refs.resendForm.clearValidate()
      })
    },
    submitResend() {
      if (!this.$refs.resendForm) return
      this.$refs.resendForm.validate(valid => {
        if (!valid) return
        const error = validateResendForm(this.resendForm)
        if (error) {
          this.$modal.msgError(error)
          return
        }
        let payload
        try {
          payload = buildResendPayload(this.resendForm)
        } catch (e) {
          this.$modal.msgError(e.message)
          return
        }
        this.resendSubmitLoading = true
        addResendTask(payload).then(response => {
          this.resendResult = unwrapApiData(response) || {}
          this.$modal.msgSuccess(this.$t('rsms.message.resendCreated'))
          if (this.resendListOpen) this.getResendList()
        }).catch(() => {}).finally(() => {
          this.resendSubmitLoading = false
        })
      })
    },
    handleOpenResendList() {
      this.resendListOpen = true
      this.resendQuery.pageNum = 1
      this.getResendList()
    },
    handleResendQuery() {
      this.resendQuery.pageNum = 1
      this.getResendList()
    },
    getResendList() {
      this.resendListLoading = true
      this.resendListError = ''
      listResendTasks(cleanQueryParams(this.resendQuery)).then(response => {
        const page = normalizePageResponse(response)
        this.resendList = page.records
        this.resendTotal = page.total
      }).catch(err => {
        this.resendList = []
        this.resendTotal = 0
        this.resendListError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.resendListLoading = false
      })
    },
    handleOpenResendDetail(row) {
      this.resendDetailOpen = true
      this.resendDetailLoading = true
      this.resendDetailError = ''
      this.resendDetail = {}
      getResendTask(row.id || row.taskId).then(response => {
        this.resendDetail = unwrapApiData(response) || {}
      }).catch(err => {
        this.resendDetailError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.resendDetailLoading = false
      })
    },
    handleExport() {
      this.exportLoading = true
      exportMessages(this.buildFilterQuery()).then(response => {
        const rows = normalizeListResponse(response)
        if (!rows.length) {
          this.$modal.msgWarning(this.$t('rsms.common.exportEmpty'))
          return
        }
        const columns = MESSAGE_EXPORT_COLUMNS.map(col => {
          if (col.key === 'messageType') {
            return Object.assign({}, col, { formatter: messageTypeLabel })
          }
          if (col.key === 'protocolVersion') {
            return Object.assign({}, col, { formatter: protocolVersionLabel })
          }
          if (col.key === 'targets') {
            return Object.assign({}, col, { formatter: (value, row) => messageTargetsText(row || {}) })
          }
          if (col.key === 'deliveryStatus') {
            return Object.assign({}, col, {
              formatter: (value, row) => {
                const status = messageDeliveryStatus(row || { deliveryStatus: value })
                return status ? deliveryStatusLabel(status) : '未转发'
              }
            })
          }
          return col
        })
        const csv = toCsv(columns, rows)
        saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), csvFileName('rsms_messages'))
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
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  margin: 16px 0 8px;
}
.code-block {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  max-height: 160px;
  overflow: auto;
}
.target-cell {
  line-height: 22px;
}
.target-status-tag {
  margin-left: 4px;
}
.resend-result {
  margin-top: 8px;
}
</style>
