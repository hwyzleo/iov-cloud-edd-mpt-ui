<template>
  <div class="app-container rsms-page">
    <!-- 页面权限（菜单下发）：iov:rsms:alarm:list -->
    <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" v-show="showSearch">
      <el-form-item :label="$t('rsms.alarm.vin')" prop="vin">
        <el-input v-model="queryParams.vin" :placeholder="$t('rsms.vehicle.vinPlaceholder')" clearable style="width: 170px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item :label="$t('rsms.alarm.level')" prop="level">
        <el-select v-model="queryParams.level" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 130px">
          <el-option v-for="item in levelOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.alarm.alarmType')" prop="alarmType">
        <el-select v-model="queryParams.alarmType" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 170px">
          <el-option v-for="item in alarmTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.alarm.occurTime')">
        <el-date-picker
          v-model="occurRange"
          style="width: 340px"
          value-format="yyyy-MM-dd HH:mm:ss"
          :default-time="['00:00:00', '23:59:59']"
          type="datetimerange"
          range-separator="-"
          :start-placeholder="$t('rsms.common.startTime')"
          :end-placeholder="$t('rsms.common.endTime')"
        />
      </el-form-item>
      <el-form-item :label="$t('rsms.alarm.clearTime')">
        <el-date-picker
          v-model="clearRange"
          style="width: 340px"
          value-format="yyyy-MM-dd HH:mm:ss"
          :default-time="['00:00:00', '23:59:59']"
          type="datetimerange"
          range-separator="-"
          :start-placeholder="$t('rsms.common.startTime')"
          :end-placeholder="$t('rsms.common.endTime')"
        />
      </el-form-item>
      <el-form-item :label="$t('rsms.alarm.deliveryStatus')" prop="deliveryStatus">
        <el-select v-model="queryParams.deliveryStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 130px">
          <el-option v-for="item in deliveryStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.alarm.handled')" prop="handled">
        <el-select v-model="queryParams.handled" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 120px">
          <el-option v-for="item in handledOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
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
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['iov:rsms:alarm:export']"
        >{{ $t('rsms.common.export') }}</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
    </el-row>

    <el-alert v-if="loadError" :title="loadError" type="error" show-icon :closable="false" class="rsms-error">
      <el-button type="text" @click="getList">{{ $t('rsms.common.retry') }}</el-button>
    </el-alert>

    <el-table v-loading="loading" :data="list" :empty-text="$t('rsms.common.noData')" border>
      <el-table-column label="报警ID" width="160" show-overflow-tooltip>
        <template slot-scope="scope">{{ alarmRowId(scope.row) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.alarm.vin')" prop="vin" width="170" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.alarm.level')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="alarmLevelTagType(scope.row.level)" size="mini">{{ alarmLevelLabel(scope.row.level) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.alarm.alarmType')" min-width="150" show-overflow-tooltip>
        <template slot-scope="scope">
          <el-tag :type="alarmTypeTagType(scope.row.alarmType)" size="mini">{{ alarmTypeLabel(scope.row.alarmType) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.alarm.occurTime')" width="160" align="center">
        <template slot-scope="scope">{{ formatTime(alarmOccurredTime(scope.row)) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.alarm.clearTime')" width="160" align="center">
        <template slot-scope="scope">{{ formatTime(alarmClearedTime(scope.row)) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.alarm.target')" min-width="240">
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
          <span v-else>{{ $t('rsms.alarm.notForwarded') }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.alarm.deliveryStatus')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag
            v-if="messageDeliveryStatus(scope.row) || scope.row.deliveryStatus"
            :type="deliveryStatusTagType(messageDeliveryStatus(scope.row) || scope.row.deliveryStatus)"
            size="mini"
          >{{ deliveryStatusLabel(messageDeliveryStatus(scope.row) || scope.row.deliveryStatus) }}</el-tag>
          <span v-else>{{ $t('rsms.alarm.notForwarded') }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.alarm.handled')" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="isHandled(scope.row.handled) ? 'success' : 'warning'" size="mini">{{ handledLabel(scope.row.handled) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.actions')" width="180" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
            v-hasPermi="['iov:rsms:alarm:query']"
          >{{ $t('rsms.common.detail') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-circle-check"
            @click="handleOpenHandle(scope.row)"
            v-hasPermi="['iov:rsms:alarm:handle']"
          >{{ $t('rsms.alarm.handleTitle') }}</el-button>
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

    <!-- 报警详情 -->
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.alarm.detailTitle')" size="640px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false">
          <el-button type="text" @click="loadAlarmDetail(currentId)">{{ $t('rsms.common.retry') }}</el-button>
        </el-alert>
        <template v-else>
          <div class="section-title">{{ $t('rsms.alarm.triggerInfo') }}</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="报警ID">{{ safeText(detail.alarmId || detail.id || currentId) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.alarm.vin')">{{ safeText(detail.vin) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.alarm.level')">{{ alarmLevelLabel(detail.level) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.alarm.alarmType')">{{ alarmTypeLabel(detail.alarmType) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.alarm.occurTime')">{{ formatTime(alarmOccurredTime(detail)) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.alarm.clearTime')">{{ formatTime(alarmClearedTime(detail)) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.alarm.deliveryStatus')">{{ deliveryStatusLabel(messageDeliveryStatus(detail) || detail.deliveryStatus) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.alarm.handled')">{{ handledLabel(detail.handled) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.alarm.beforeData') }}</div>
          <pre class="json-block">{{ prettyJson(detail.beforeData || detail.preData) }}</pre>
          <div class="section-title">{{ $t('rsms.alarm.afterData') }}</div>
          <pre class="json-block">{{ prettyJson(detail.afterData || detail.postData) }}</pre>

          <div class="section-title">{{ $t('rsms.alarm.relatedMessages') }}</div>
          <el-table :data="relatedMessages" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column label="消息ID" prop="messageId" min-width="140" show-overflow-tooltip />
            <el-table-column label="消息类型" width="150" align="center">
              <template slot-scope="scope">{{ messageTypeLabel(scope.row.messageType) }}</template>
            </el-table-column>
            <el-table-column label="采样时间" width="150" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.samplingTime) }}</template>
            </el-table-column>
          </el-table>

          <div class="section-title">{{ $t('rsms.alarm.forwardAck') }}</div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item :label="$t('rsms.alarm.target')">
              <el-tooltip v-if="messageTargetList(detail).length" :content="messageTargetTooltip(detail)" placement="top">
                <div class="target-cell">
                  <span v-for="(target, index) in messageTargetList(detail)" :key="index" class="target-item">
                    <span>{{ messageTargetText(target) }}</span>
                    <el-tag
                      :type="deliveryStatusTagType(target.deliveryStatus || target.status)"
                      size="mini"
                      class="target-status-tag"
                    >{{ deliveryStatusLabel(target.deliveryStatus || target.status) }}</el-tag>
                    <span v-if="index < messageTargetList(detail).length - 1">；</span>
                  </span>
                </div>
              </el-tooltip>
              <span v-else>{{ $t('rsms.alarm.notForwarded') }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="转发状态">
              <el-tag
                v-if="messageDeliveryStatus(detail) || detail.deliveryStatus"
                :type="deliveryStatusTagType(messageDeliveryStatus(detail) || detail.deliveryStatus)"
                size="mini"
              >{{ deliveryStatusLabel(messageDeliveryStatus(detail) || detail.deliveryStatus) }}</el-tag>
              <span v-else>{{ $t('rsms.alarm.notForwarded') }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="确认状态">{{ deliveryStatusLabel(detail.ackStatus || detail.deliveryStatus) }}</el-descriptions-item>
            <el-descriptions-item label="确认时间">{{ formatTime(detail.ackTime) }}</el-descriptions-item>
            <el-descriptions-item label="应答信息">{{ ackInfoText(detail) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.alarm.handleRecords') }}</div>
          <el-table :data="handleRecords" size="mini" border :empty-text="$t('rsms.common.noData')">
            <el-table-column label="处理状态" width="100" align="center">
              <template slot-scope="scope">{{ handledLabel(scope.row.handled) }}</template>
            </el-table-column>
            <el-table-column label="处理说明" prop="note" min-width="160" show-overflow-tooltip />
            <el-table-column label="操作人" prop="operator" width="110" align="center" />
            <el-table-column label="处理时间" width="150" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.handleTime || scope.row.createTime) }}</template>
            </el-table-column>
          </el-table>
        </template>
      </div>
    </detail-drawer>

    <!-- 标记处理弹窗 -->
    <el-dialog :title="$t('rsms.alarm.handleTitle')" :visible.sync="handleOpen" width="520px" append-to-body :close-on-click-modal="false">
      <el-alert :title="$t('rsms.alarm.handled') + '：' + safeText(handleForm.vin)" type="info" :closable="false" show-icon class="rsms-error" />
      <el-form ref="handleForm" :model="handleForm" :rules="handleRules" label-width="100px" size="small">
        <el-form-item :label="$t('rsms.alarm.handled')" prop="handled">
          <el-radio-group v-model="handleForm.handled">
            <el-radio :label="true">{{ $t('rsms.alarm.handledYes') }}</el-radio>
            <el-radio :label="false">{{ $t('rsms.alarm.handledNo') }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="$t('rsms.alarm.handleNote')" prop="note">
          <el-input v-model="handleForm.note" type="textarea" :rows="3" :placeholder="$t('rsms.alarm.handleNotePlaceholder')" maxlength="500" />
        </el-form-item>
        <div class="form-tip">标记处理仅记录处理状态与说明，不改变原始报警事实及监管回执。</div>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="handleOpen = false">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button type="primary" size="small" :loading="handleSubmitLoading" @click="submitHandle">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// 页面权限（菜单下发）：iov:rsms:alarm:list
// 按钮权限：iov:rsms:alarm:query / handle / export
import { saveAs } from 'file-saver'
import {
  listAlarms,
  getAlarm,
  handleAlarm,
  exportAlarms
} from '@/api/iov/rsms'
import {
  ALARM_LEVEL_OPTIONS,
  ALARM_TYPE_OPTIONS,
  DELIVERY_STATUS_OPTIONS,
  HANDLED_OPTIONS,
  ALARM_EXPORT_COLUMNS,
  normalizePageResponse,
  normalizeListResponse,
  unwrapApiData,
  cleanQueryParams,
  applyTimeRange,
  buildAlarmHandlePayload,
  validateAlarmHandleForm,
  alarmLevelLabel,
  alarmLevelTagType,
  alarmTypeLabel,
  alarmTypeTagType,
  deliveryStatusLabel,
  deliveryStatusTagType,
  handledLabel,
  messageTypeLabel,
  alarmOccurredTime,
  alarmClearedTime,
  alarmRowId,
  messageTargetList,
  messageTargetText,
  messageTargetsText,
  messageTargetTooltip,
  messageDeliveryStatus,
  toCsv,
  csvFileName,
  normalizeBoolean,
  normalizeIdList,
  prettyJson,
  safeText
} from '@/utils/iov/rsms'

function parseAlarmTimeMs(value) {
  if (value === null || value === undefined || value === '') return NaN
  if (typeof value === 'number') return value
  const text = String(value).trim()
  if (!text) return NaN
  const ms = Date.parse(text.indexOf('T') >= 0 ? text : text.replace(' ', 'T'))
  return isNaN(ms) ? Date.parse(text) : ms
}

function formatAlarmAckCode(value) {
  if (value === null || value === undefined || value === '') return ''
  const text = String(value).trim()
  if (!text) return ''
  const num = Number(text)
  if (!isNaN(num)) {
    const code = Math.abs(Math.trunc(num))
    const hex = '0x' + code.toString(16).toUpperCase().padStart(2, '0')
    return code === 1 ? '成功 (' + hex + ')' : '应答码 ' + hex
  }
  return text
}

function defaultHandleForm() {
  return {
    id: undefined,
    vin: '',
    handled: true,
    note: ''
  }
}

export default {
  name: 'RsmsAlarm',
  data() {
    return {
      loading: false,
      detailLoading: false,
      exportLoading: false,
      handleSubmitLoading: false,
      showSearch: true,
      loadError: '',
      total: 0,
      list: [],
      occurRange: [],
      clearRange: [],
      levelOptions: ALARM_LEVEL_OPTIONS,
      alarmTypeOptions: ALARM_TYPE_OPTIONS,
      deliveryStatusOptions: DELIVERY_STATUS_OPTIONS,
      handledOptions: HANDLED_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        vin: undefined,
        level: undefined,
        alarmType: undefined,
        deliveryStatus: undefined,
        handled: undefined
      },
      detailOpen: false,
      detailError: '',
      detail: {},
      currentId: '',
      handleOpen: false,
      handleForm: defaultHandleForm(),
      handleRules: {
        handled: [{ required: true, message: '请选择处理状态', trigger: 'change' }],
        note: [{ required: true, message: '请输入处理说明', trigger: 'blur' }]
      }
    }
  },
  computed: {
    relatedMessages() {
      const detail = this.detail || {}
      const list = detail.relatedMessages || detail.messages || detail.messageLinks
      if (Array.isArray(list) && list.length > 0) return list
      const ids = detail.relatedMessageIds
      if (Array.isArray(ids) && ids.length > 0) {
        return ids.map(id => (id && typeof id === 'object' ? id : { messageId: String(id) }))
      }
      if (typeof ids === 'string' && ids.trim() !== '') {
        return normalizeIdList(ids).map(id => ({ messageId: id }))
      }
      return []
    },
    handleRecords() {
      const detail = this.detail || {}
      return detail.handleRecords || detail.handlingRecords || detail.handlings || []
    }
  },
  created() {
    this.getList()
  },
  methods: {
    alarmLevelLabel,
    alarmLevelTagType,
    alarmTypeLabel,
    alarmTypeTagType,
    deliveryStatusLabel,
    deliveryStatusTagType,
    handledLabel,
    messageTypeLabel,
    alarmOccurredTime,
    alarmClearedTime,
    alarmRowId,
    messageTargetList,
    messageTargetText,
    messageTargetTooltip,
    messageDeliveryStatus,
    prettyJson,
    safeText,
    ackInfoText(row) {
      const detail = row || {}
      const explicit = detail.ackMessage || detail.forwardAck
      if (explicit) return safeText(explicit)
      const deliveries = Array.isArray(detail.deliveries)
        ? detail.deliveries.filter(item => item && typeof item === 'object')
        : []
      if (!deliveries.length) return '--'
      let latest = null
      let latestTime = NaN
      deliveries.forEach(item => {
        const hasAckCode = item.ackCode !== null && item.ackCode !== undefined && item.ackCode !== ''
        const errorMessage = item.errorMessage !== null && item.errorMessage !== undefined && String(item.errorMessage).trim() !== ''
        if (!hasAckCode && !errorMessage) return
        const candidateTime = parseAlarmTimeMs(item.ackTime || item.sentTime)
        if (!latest || (!isNaN(candidateTime) && (isNaN(latestTime) || candidateTime >= latestTime))) {
          latest = item
          latestTime = candidateTime
        }
      })
      if (!latest) return '--'
      const parts = []
      const ackCode = formatAlarmAckCode(latest.ackCode)
      if (ackCode) parts.push(ackCode)
      const errorMessage = latest.errorMessage === null || latest.errorMessage === undefined
        ? ''
        : String(latest.errorMessage).trim()
      if (errorMessage) parts.push(errorMessage)
      return parts.length ? parts.join('；') : '--'
    },
    isHandled(value) {
      return normalizeBoolean(value, false)
    },
    formatTime(value) {
      if (!value) return '--'
      const formatted = this.parseTime(value, '{y}-{m}-{d} {h}:{i}:{s}')
      return formatted || String(value)
    },
    buildQuery() {
      const query = Object.assign({}, this.queryParams)
      applyTimeRange(query, this.occurRange, 'occurStart', 'occurEnd')
      applyTimeRange(query, this.clearRange, 'clearStart', 'clearEnd')
      return cleanQueryParams(query)
    },
    buildFilterQuery() {
      const query = Object.assign({}, this.queryParams)
      applyTimeRange(query, this.occurRange, 'occurStart', 'occurEnd')
      applyTimeRange(query, this.clearRange, 'clearStart', 'clearEnd')
      delete query.pageNum
      delete query.pageSize
      return cleanQueryParams(query)
    },
    getList() {
      this.loading = true
      this.loadError = ''
      listAlarms(this.buildQuery()).then(response => {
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
      this.occurRange = []
      this.clearRange = []
      this.queryParams.vin = undefined
      this.queryParams.level = undefined
      this.queryParams.alarmType = undefined
      this.queryParams.deliveryStatus = undefined
      this.queryParams.handled = undefined
      this.handleQuery()
    },
    loadAlarmDetail(id) {
      if (!id) return
      this.currentId = id
      this.detailLoading = true
      this.detailError = ''
      getAlarm(id).then(response => {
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
      this.loadAlarmDetail(alarmRowId(row))
    },
    handleOpenHandle(row) {
      this.handleForm = defaultHandleForm()
      this.handleForm.id = alarmRowId(row)
      this.handleForm.vin = row.vin || ''
      this.handleForm.handled = row.handled === undefined || row.handled === null ? true : normalizeBoolean(row.handled, true)
      this.handleForm.note = ''
      this.handleOpen = true
      this.$nextTick(() => {
        if (this.$refs.handleForm) this.$refs.handleForm.clearValidate()
      })
    },
    submitHandle() {
      if (!this.$refs.handleForm) return
      this.$refs.handleForm.validate(valid => {
        if (!valid) return
        const error = validateAlarmHandleForm(this.handleForm)
        if (error) {
          this.$modal.msgError(error)
          return
        }
        const payload = buildAlarmHandlePayload(this.handleForm)
        this.$modal.confirm(this.$t('rsms.alarm.handleTitle') + ' - ' + this.handleForm.vin).then(() => {
          this.handleSubmitLoading = true
          return handleAlarm(this.handleForm.id, payload)
        }).then(response => {
          const updated = unwrapApiData(response) || {}
          this.$modal.msgSuccess(this.$t('rsms.alarm.handleSuccess'))
          this.handleOpen = false
          if (this.detailOpen) {
            this.loadAlarmDetail(this.currentId)
          }
          const returnedId = updated.alarmId || updated.id || this.currentId || this.handleForm.id
          if (returnedId) this.currentId = returnedId
          this.getList()
        }).catch(() => {}).finally(() => {
          this.handleSubmitLoading = false
        })
      })
    },
    handleExport() {
      this.exportLoading = true
      exportAlarms(this.buildFilterQuery()).then(response => {
        const rows = normalizeListResponse(response)
        if (!rows.length) {
          this.$modal.msgWarning(this.$t('rsms.common.exportEmpty'))
          return
        }
        const columns = ALARM_EXPORT_COLUMNS.map(col => {
          if (col.key === 'alarmId') {
            return Object.assign({}, col, {
              formatter: (value, row) => alarmRowId(row || { alarmId: value })
            })
          }
          if (col.key === 'level') return Object.assign({}, col, { formatter: alarmLevelLabel })
          if (col.key === 'alarmType') return Object.assign({}, col, { formatter: alarmTypeLabel })
          if (col.key === 'occurredTime') {
            return Object.assign({}, col, {
              formatter: (value, row) => this.formatTime(alarmOccurredTime(row || { occurredTime: value }))
            })
          }
          if (col.key === 'clearedTime') {
            return Object.assign({}, col, {
              formatter: (value, row) => this.formatTime(alarmClearedTime(row || { clearedTime: value }))
            })
          }
          if (col.key === 'targets') {
            return Object.assign({}, col, {
              formatter: (value, row) => messageTargetsText(row || { targets: value })
            })
          }
          if (col.key === 'deliveryStatus') {
            return Object.assign({}, col, {
              formatter: (value, row) => {
                const status = messageDeliveryStatus(row || { deliveryStatus: value })
                return status ? deliveryStatusLabel(status) : '未转发'
              }
            })
          }
          if (col.key === 'ackStatus') return Object.assign({}, col, { formatter: deliveryStatusLabel })
          if (col.key === 'ackTime' || col.key === 'handledTime') {
            return Object.assign({}, col, { formatter: value => this.formatTime(value) })
          }
          if (col.key === 'handled') return Object.assign({}, col, { formatter: handledLabel })
          return col
        })
        const csv = toCsv(columns, rows)
        saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), csvFileName('rsms_alarms'))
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
.target-cell {
  line-height: 22px;
}
.target-status-tag {
  margin-left: 4px;
}
.json-block {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  padding: 8px;
  max-height: 180px;
  overflow: auto;
}
.form-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-left: 100px;
}
</style>
