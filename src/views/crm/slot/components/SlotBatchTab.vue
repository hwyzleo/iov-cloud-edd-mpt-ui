<template>
  <div class="slot-batch-tab">
    <el-form :inline="true" size="small" class="filter-bar">
      <el-form-item label="门店范围">
        <el-checkbox v-model="form.allDealerships" @change="handleAllDealershipsChange">全部门店</el-checkbox>
      </el-form-item>
      <el-form-item label="门店">
        <el-select
          v-model="form.dealershipCodes"
          multiple
          filterable
          collapse-tags
          clearable
          :disabled="form.allDealerships"
          :loading="dealershipLoading"
          placeholder="请选择门店（可搜索）"
        >
          <el-option
            v-for="item in dealershipOptions"
            :key="dealershipOptionValue(item)"
            :label="dealershipOptionLabel(item)"
            :value="dealershipOptionValue(item)"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="试驾日期">
        <el-date-picker
          v-model="form.dateRange"
          type="daterange"
          value-format="yyyy-MM-dd"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          unlink-panels
        />
      </el-form-item>
      <el-form-item>
        <el-button v-hasPermi="['mkt:crm:manage']" type="primary" size="mini" plain icon="el-icon-search" :loading="previewLoading" @click="handlePreview">预览</el-button>
        <el-button v-hasPermi="['mkt:crm:manage']" type="success" size="mini" plain icon="el-icon-check" :loading="generateLoading" @click="handleGenerate">批量生成</el-button>
      </el-form-item>
      <el-form-item>
        <el-tag type="info">全部门店将展开为显式门店编码并按显式门店生成；生成幂等，不覆盖手工时段</el-tag>
      </el-form-item>
    </el-form>

    <div class="roll-bar mb8">
      <span class="roll-title">滚动生成</span>
      <span class="form-tip">窗口 [today+1, today+N]（不含今日），days 留空使用后端默认滚动天数</span>
      <el-input-number v-model="rollDays" size="mini" :min="1" :step="1" controls-position="right" placeholder="滚动天数" />
      <el-button v-hasPermi="['mkt:crm:manage']" type="warning" size="mini" plain icon="el-icon-refresh" :loading="rollLoading" @click="handleRoll">触发滚动生成</el-button>
    </div>

    <div v-if="result" class="batch-result">
      <div class="result-summary">
        <span class="result-title">{{ resultTitle }}</span>
        <el-tag v-for="item in resultSummary" :key="item.label" size="mini" type="info">{{ item.label }}：{{ item.value }}</el-tag>
      </div>
      <el-alert
        v-if="result.truncated"
        class="truncated-alert"
        title="明细已截断，仅展示部分数据；统计数字为实际结果"
        type="warning"
        :closable="false"
        show-icon
      />

      <el-row :gutter="10" class="mb8 list-toolbar">
        <right-toolbar :columns="columns3" :search="false" @queryTable="refreshResult" />
      </el-row>

      <el-table v-loading="previewLoading || generateLoading || rollLoading" :data="result.items || []">
        <el-table-column v-if="columns3[0].visible" prop="dealershipCode" label="门店" width="140" show-overflow-tooltip />
        <el-table-column v-if="columns3[1].visible" prop="testDriveDate" label="试驾日期" width="120" align="center" />
        <el-table-column v-if="columns3[2].visible" prop="slotCode" label="时段编码" width="110" align="center" />
        <el-table-column v-if="columns3[3].visible" prop="startTime" label="开始时间" width="100" align="center" />
        <el-table-column v-if="columns3[4].visible" prop="endTime" label="结束时间" width="100" align="center" />
        <el-table-column v-if="columns3[5].visible" label="动作" width="120" align="center">
          <template slot-scope="scope">
            <el-tag size="mini" :type="batchActionTag(scope.row.action)">{{ batchActionLabel(scope.row.action) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns3[6].visible" prop="currentQuota" label="当前配额" width="90" align="right" />
        <el-table-column v-if="columns3[7].visible" prop="targetQuota" label="目标配额" width="90" align="right" />
        <el-table-column v-if="columns3[8].visible" prop="bookedCount" label="已预约" width="90" align="right" />
        <el-table-column v-if="columns3[9].visible" label="模板ID" width="90" align="center">
          <template slot-scope="scope">{{ scope.row.templateId || '-' }}</template>
        </el-table-column>
        <el-table-column v-if="columns3[10].visible" label="规则ID" width="90" align="center">
          <template slot-scope="scope">{{ scope.row.ruleId || '-' }}</template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  listCrmMetaDealerships,
  previewCrmSlotBatch,
  generateCrmSlotBatch,
  rollCrmSlotGeneration
} from '@/api/crm'
import {
  normalizeBatchPayload,
  validateBatchForm,
  resolveDealershipCodes,
  dealershipOptionValue,
  dealershipOptionLabel,
  batchActionLabel,
  batchActionTag
} from '@/utils/crm/testDrive'

const COLUMN_DEFS_3 = [
  { key: 0, label: '门店' },
  { key: 1, label: '试驾日期' },
  { key: 2, label: '时段编码' },
  { key: 3, label: '开始时间' },
  { key: 4, label: '结束时间' },
  { key: 5, label: '动作' },
  { key: 6, label: '当前配额' },
  { key: 7, label: '目标配额' },
  { key: 8, label: '已预约' },
  { key: 9, label: '模板ID' },
  { key: 10, label: '规则ID' }
]

export default {
  name: 'SlotBatchTab',
  data() {
    return {
      columns3: loadListColumns('CrmTestDriveSlot#columns3', COLUMN_DEFS_3),
      form: {
        allDealerships: false,
        dealershipCodes: [],
        dateRange: []
      },
      dealerships: [],
      dealershipLoading: false,
      rollDays: null,
      previewLoading: false,
      generateLoading: false,
      rollLoading: false,
      result: null,
      resultMode: 'preview'
    }
  },
  computed: {
    dealershipOptions() {
      return this.dealerships
    },
    resultTitle() {
      if (this.resultMode === 'preview') return '预览结果'
      if (this.resultMode === 'roll') return '滚动生成结果'
      return '批量生成结果'
    },
    resultSummary() {
      const result = this.result || {}
      if (this.resultMode === 'preview') {
        const summary = result.summary || {}
        return [
          { label: '门店数', value: summary.dealershipCount || 0 },
          { label: '日期数', value: summary.dateCount || 0 },
          { label: '新增', value: summary.createCount || 0 },
          { label: '调高配额', value: summary.raiseQuotaCount || 0 },
          { label: '保持不变', value: summary.keepCount || 0 },
          { label: '跳动手工', value: summary.skipManualCount || 0 },
          { label: '无模板', value: summary.noTemplateCount || 0 }
        ]
      }
      return [
        { label: '新增', value: result.createdCount || 0 },
        { label: '调高配额', value: result.raisedQuotaCount || 0 },
        { label: '保持不变', value: result.keepCount || 0 },
        { label: '跳动手工', value: result.skipManualCount || 0 },
        { label: '无模板', value: result.noTemplateCount || 0 },
        { label: '失败', value: result.failedCount || 0 }
      ]
    }
  },
  created() {
    this.loadDealerships()
  },
  methods: {
    dealershipOptionValue,
    dealershipOptionLabel,
    batchActionLabel,
    batchActionTag,
    async loadDealerships() {
      if (this.dealershipLoading) return
      this.dealershipLoading = true
      try {
        const res = await listCrmMetaDealerships()
        const data = res.data || res || []
        this.dealerships = Array.isArray(data) ? data : (data.items || [])
      } finally {
        this.dealershipLoading = false
      }
    },
    async handleAllDealershipsChange(val) {
      if (val) {
        if (!this.dealerships.length) {
          await this.loadDealerships()
        }
        if (!resolveDealershipCodes(this.dealerships).length) {
          this.$modal.msgWarning('未获取到门店列表，无法展开全部门店')
        }
      }
    },
    rawForm() {
      const range = this.form.dateRange || []
      return {
        allDealerships: this.form.allDealerships,
        dealershipCodes: this.form.dealershipCodes,
        startDate: range[0] || '',
        endDate: range[1] || ''
      }
    },
    async buildBatchPayload() {
      const raw = this.rawForm()
      const error = validateBatchForm(raw)
      if (error) {
        this.$modal.msgWarning(error)
        return null
      }
      if (this.form.allDealerships) {
        if (!this.dealerships.length) {
          await this.loadDealerships()
        }
        const allCodes = resolveDealershipCodes(this.dealerships)
        if (!allCodes.length) {
          this.$modal.msgWarning('未获取到门店列表，无法展开全部门店')
          return null
        }
        raw.dealershipCodes = allCodes
        // 后端 allDealerships=true 时忽略 dealershipCodes；前端展开后以显式门店编码为准
        raw.allDealerships = false
      }
      return normalizeBatchPayload(raw)
    },
    async handlePreview() {
      const payload = await this.buildBatchPayload()
      if (!payload) return
      this.previewLoading = true
      try {
        const res = await previewCrmSlotBatch(payload)
        this.result = res.data || res || {}
        this.resultMode = 'preview'
      } finally {
        this.previewLoading = false
      }
    },
    async handleGenerate() {
      const payload = await this.buildBatchPayload()
      if (!payload) return
      let previewHint = ''
      if (this.result && this.resultMode === 'preview' && this.result.summary) {
        const summary = this.result.summary
        previewHint = '（预览：新增 ' + (summary.createCount || 0) +
          '，调高配额 ' + (summary.raiseQuotaCount || 0) +
          '，跳动手工 ' + (summary.skipManualCount || 0) +
          '，无模板 ' + (summary.noTemplateCount || 0) + '）'
      }
      this.$modal.confirm('确认按当前门店与日期范围批量生成时段配额？' + previewHint + '生成幂等，不覆盖手工时段。').then(async() => {
        this.generateLoading = true
        try {
          const res = await generateCrmSlotBatch(payload)
          this.result = res.data || res || {}
          this.resultMode = 'generate'
          this.$modal.msgSuccess('批量生成完成')
        } finally {
          this.generateLoading = false
        }
      }).catch(() => {})
    },
    handleRoll() {
      let days = null
      if (this.rollDays !== null && this.rollDays !== '' && this.rollDays !== undefined) {
        days = Number(this.rollDays)
        if (!Number.isFinite(days) || days <= 0) {
          this.$modal.msgWarning('滚动天数必须大于 0')
          return
        }
      }
      this.$modal.confirm('确认触发滚动生成？窗口为 [today+1, today+N]（不含今日），按启用模板生成并幂等处理。').then(async() => {
        this.rollLoading = true
        try {
          const payload = days === null ? {} : { days: days }
          const res = await rollCrmSlotGeneration(payload)
          this.result = res.data || res || {}
          this.resultMode = 'roll'
          this.$modal.msgSuccess('滚动生成完成')
        } finally {
          this.rollLoading = false
        }
      }).catch(() => {})
    },
    refreshResult() {
      if (this.resultMode === 'preview') {
        this.handlePreview()
      }
    }
  }
}
</script>

<style scoped lang="scss">
.slot-batch-tab {
  .roll-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 12px;
    margin-bottom: 12px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
  }
  .roll-title {
    font-size: 13px;
    font-weight: 600;
    color: #1e293b;
  }
  .form-tip {
    color: #909399;
    font-size: 12px;
    line-height: 18px;
  }
  .batch-result {
    margin-top: 4px;
  }
  .result-summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 10px;
  }
  .result-title {
    font-size: 13px;
    font-weight: 600;
    color: #1e293b;
  }
  .truncated-alert {
    margin-bottom: 10px;
  }
}
</style>
