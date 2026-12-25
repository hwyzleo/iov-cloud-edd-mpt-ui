<template>
  <el-drawer
    :title="drawerTitle"
    :visible.sync="drawerVisible"
    direction="rtl"
    size="70%"
    append-to-body
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <div class="slot-template-drawer">
      <el-form ref="templateForm" :model="form" :rules="templateRules" label-width="100px" size="small">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="门店编码" prop="dealershipCode">
              <dealership-select
                v-model="form.dealershipCode"
                allow-create
                placeholder="请选择或输入门店编码"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="星期" prop="weekday">
              <el-select v-model="form.weekday" placeholder="请选择星期" style="width: 100%">
                <el-option v-for="item in weekdayOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="模板名称" prop="templateName">
              <el-input v-model="form.templateName" maxlength="128" show-word-limit placeholder="请输入模板名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-radio-group v-model="form.status">
                <el-radio label="ENABLED">启用</el-radio>
                <el-radio label="DISABLED">停用</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="500" show-word-limit placeholder="可选，禁止填写客户信息" />
          <div class="form-tip">备注禁止填写客户信息，最多 500 字。</div>
        </el-form-item>
        <el-form-item>
          <el-button v-hasPermi="['mkt:crm:manage']" type="primary" size="mini" plain :loading="submitting" @click="submitTemplate">保存模板</el-button>
          <span class="form-tip">同一门店同一星期仅允许一个启用模板；停用/删除模板不影响已生成时段。</span>
        </el-form-item>
      </el-form>

      <div class="rule-section">
        <div class="rule-header">
          <span class="rule-title">时段规则</span>
          <el-button
            v-hasPermi="['mkt:crm:manage']"
            type="primary"
            size="mini"
            plain
            icon="el-icon-plus"
            :disabled="!currentTemplateId"
            @click="handleAddRule"
          >新增规则</el-button>
          <span v-if="!currentTemplateId" class="form-tip">请先保存模板，再维护时段规则</span>
          <span v-else class="form-tip">同模板内时段编码不可重复；生效起止日期可选；禁止填写客户信息</span>
        </div>

        <el-row :gutter="10" class="mb8 list-toolbar">
          <right-toolbar :columns="columns4" :search="false" @queryTable="loadDetail" />
        </el-row>

        <el-table v-loading="ruleLoading" :data="rules" row-key="_key">
          <el-table-column v-if="columns4[0].visible" label="时段编码" width="140">
            <template slot-scope="scope">
              <el-input v-if="scope.row._editing" v-model="scope.row.slotCode" size="mini" maxlength="32" placeholder="如 AM" />
              <span v-else>{{ scope.row.slotCode }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="columns4[1].visible" label="开始时间" width="130" align="center">
            <template slot-scope="scope">
              <el-time-picker
                v-if="scope.row._editing"
                v-model="scope.row.startTime"
                value-format="HH:mm"
                format="HH:mm"
                size="mini"
                placeholder="开始时间"
                style="width: 100%"
              />
              <span v-else>{{ scope.row.startTime }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="columns4[2].visible" label="结束时间" width="130" align="center">
            <template slot-scope="scope">
              <el-time-picker
                v-if="scope.row._editing"
                v-model="scope.row.endTime"
                value-format="HH:mm"
                format="HH:mm"
                size="mini"
                placeholder="结束时间"
                style="width: 100%"
              />
              <span v-else>{{ scope.row.endTime }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="columns4[3].visible" label="配额" width="120" align="right">
            <template slot-scope="scope">
              <el-input-number v-if="scope.row._editing" v-model="scope.row.quota" size="mini" :min="1" :step="1" style="width: 100%" />
              <span v-else>{{ scope.row.quota }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="columns4[4].visible" label="生效开始日期" width="150" align="center">
            <template slot-scope="scope">
              <el-date-picker
                v-if="scope.row._editing"
                v-model="scope.row.effectiveStartDate"
                type="date"
                value-format="yyyy-MM-dd"
                size="mini"
                placeholder="可选"
                clearable
                style="width: 100%"
              />
              <span v-else>{{ scope.row.effectiveStartDate || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="columns4[5].visible" label="生效结束日期" width="150" align="center">
            <template slot-scope="scope">
              <el-date-picker
                v-if="scope.row._editing"
                v-model="scope.row.effectiveEndDate"
                type="date"
                value-format="yyyy-MM-dd"
                size="mini"
                placeholder="可选"
                clearable
                style="width: 100%"
              />
              <span v-else>{{ scope.row.effectiveEndDate || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="columns4[6].visible" label="状态" width="110" align="center">
            <template slot-scope="scope">
              <el-select v-if="scope.row._editing" v-model="scope.row.status" size="mini" style="width: 100%">
                <el-option label="启用" value="ENABLED" />
                <el-option label="停用" value="DISABLED" />
              </el-select>
              <el-tag v-else size="mini" :type="templateStatusTag(scope.row.status)">{{ templateStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column v-if="columns4[7].visible" label="操作" width="150" fixed="right" align="center" class-name="small-padding fixed-width">
            <template slot-scope="scope">
              <template v-if="scope.row._editing">
                <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" @click="handleSaveRule(scope.row)">保存</el-button>
                <el-button type="text" size="mini" @click="handleCancelRule(scope.row)">取消</el-button>
              </template>
              <template v-else>
                <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" @click="handleEditRule(scope.row)">编辑</el-button>
                <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" class="danger-text" @click="handleDeleteRule(scope.row)">删除</el-button>
              </template>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  getCrmSlotTemplate,
  createCrmSlotTemplate,
  updateCrmSlotTemplate,
  createCrmSlotRule,
  updateCrmSlotRule,
  deleteCrmSlotRule,
  listCrmSlotTemplates
} from '@/api/crm'
import {
  WEEKDAY_OPTIONS,
  templateStatusLabel,
  templateStatusTag,
  normalizeTemplatePayload,
  validateTemplateForm,
  normalizeSlotRulePayload,
  validateSlotRuleForm
} from '@/utils/crm/testDrive'
import DealershipSelect from './DealershipSelect.vue'

const COLUMN_DEFS_4 = [
  { key: 0, label: '时段编码' },
  { key: 1, label: '开始时间' },
  { key: 2, label: '结束时间' },
  { key: 3, label: '配额' },
  { key: 4, label: '生效开始日期' },
  { key: 5, label: '生效结束日期' },
  { key: 6, label: '状态' },
  { key: 7, label: '操作' }
]

let ruleRowSeed = 0

function emptyTemplateForm() {
  return {
    dealershipCode: '',
    weekday: '',
    templateName: '',
    status: 'ENABLED',
    remark: ''
  }
}

function normalizeRuleRow(rule) {
  const source = rule || {}
  return {
    _key: source.id ? 'rule-' + source.id : 'rule-new-' + (++ruleRowSeed),
    _editing: false,
    _isNew: false,
    _snapshot: null,
    id: source.id || null,
    templateId: source.templateId || null,
    slotCode: source.slotCode || '',
    startTime: source.startTime ? String(source.startTime).slice(0, 5) : '',
    endTime: source.endTime ? String(source.endTime).slice(0, 5) : '',
    quota: source.quota,
    effectiveStartDate: source.effectiveStartDate || '',
    effectiveEndDate: source.effectiveEndDate || '',
    status: source.status || 'ENABLED'
  }
}

export default {
  name: 'SlotTemplateFormDrawer',
  components: { DealershipSelect },
  model: {
    prop: 'visible',
    event: 'update:visible'
  },
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    templateId: {
      type: [Number, String],
      default: null
    }
  },
  data() {
    return {
      columns4: loadListColumns('CrmTestDriveSlot#columns4', COLUMN_DEFS_4),
      weekdayOptions: WEEKDAY_OPTIONS,
      currentTemplateId: null,
      form: emptyTemplateForm(),
      templateRules: {
        dealershipCode: [{ required: true, message: '请选择门店', trigger: 'change' }],
        weekday: [{ required: true, message: '请选择星期', trigger: 'change' }],
        templateName: [{ required: true, message: '请填写模板名称', trigger: 'blur' }]
      },
      rules: [],
      submitting: false,
      ruleLoading: false
    }
  },
  computed: {
    drawerVisible: {
      get() {
        return this.visible
      },
      set(val) {
        this.$emit('update:visible', val)
      }
    },
    drawerTitle() {
      return this.currentTemplateId ? '编辑时段模板' : '新增时段模板'
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.initDrawer()
      }
    }
  },
  methods: {
    templateStatusLabel,
    templateStatusTag,
    initDrawer() {
      this.currentTemplateId = this.templateId || null
      this.form = emptyTemplateForm()
      this.rules = []
      this.$nextTick(() => {
        if (this.$refs.templateForm) {
          this.$refs.templateForm.clearValidate()
        }
      })
      if (this.currentTemplateId) {
        this.loadDetail()
      }
    },
    async loadDetail() {
      if (!this.currentTemplateId) {
        this.rules = []
        return
      }
      this.ruleLoading = true
      try {
        const res = await getCrmSlotTemplate(this.currentTemplateId)
        const data = res.data || res || {}
        this.form = {
          dealershipCode: data.dealershipCode || '',
          weekday: data.weekday === null || data.weekday === undefined ? '' : Number(data.weekday),
          templateName: data.templateName || '',
          status: data.status || 'ENABLED',
          remark: data.remark || ''
        }
        this.rules = (data.rules || []).map(normalizeRuleRow)
      } finally {
        this.ruleLoading = false
      }
    },
    resolveCreatedTemplateId(res, payload) {
      const data = res && (res.data || res)
      if (data && (data.id || data.templateId)) {
        return data.id || data.templateId
      }
      return listCrmSlotTemplates({
        dealershipCode: payload.dealershipCode,
        weekday: payload.weekday,
        page: 0,
        size: 20
      }).then(listRes => {
        const listData = (listRes && (listRes.data || listRes)) || {}
        const items = listData.items || []
        const hit = items.find(item => item.dealershipCode === payload.dealershipCode &&
          Number(item.weekday) === Number(payload.weekday) &&
          item.templateName === payload.templateName)
        return hit ? hit.id : null
      })
    },
    async submitTemplate() {
      const error = validateTemplateForm(this.form)
      if (error) {
        this.$modal.msgWarning(error === '请填写门店编码' ? '请选择门店' : error)
        return
      }
      const payload = normalizeTemplatePayload(this.form)
      this.submitting = true
      try {
        if (this.currentTemplateId) {
          await updateCrmSlotTemplate(this.currentTemplateId, payload)
          this.$modal.msgSuccess('保存成功')
          this.$emit('saved')
          this.loadDetail()
        } else {
          const res = await createCrmSlotTemplate(payload)
          const newId = await this.resolveCreatedTemplateId(res, payload)
          if (newId) {
            this.currentTemplateId = newId
            this.$modal.msgSuccess('模板已创建，可继续新增时段规则')
            this.$emit('saved')
            await this.loadDetail()
          } else {
            this.$modal.msgSuccess('保存成功')
            this.$emit('saved')
            this.drawerVisible = false
          }
        }
      } finally {
        this.submitting = false
      }
    },
    handleAddRule() {
      if (!this.currentTemplateId) {
        this.$modal.msgWarning('请先保存模板，再新增时段规则')
        return
      }
      const existingDraft = this.rules.find(item => item._editing && item._isNew)
      if (existingDraft) {
        this.$modal.msgWarning('请先保存或取消正在编辑的新增规则')
        return
      }
      this.rules.unshift({
        _key: 'rule-new-' + (++ruleRowSeed),
        _editing: true,
        _isNew: true,
        _snapshot: null,
        id: null,
        templateId: this.currentTemplateId,
        slotCode: '',
        startTime: '09:00',
        endTime: '10:00',
        quota: 1,
        effectiveStartDate: '',
        effectiveEndDate: '',
        status: 'ENABLED'
      })
    },
    handleEditRule(row) {
      row._snapshot = JSON.stringify({
        slotCode: row.slotCode,
        startTime: row.startTime,
        endTime: row.endTime,
        quota: row.quota,
        effectiveStartDate: row.effectiveStartDate,
        effectiveEndDate: row.effectiveEndDate,
        status: row.status
      })
      row._editing = true
    },
    handleCancelRule(row) {
      if (row._isNew) {
        this.rules = this.rules.filter(item => item._key !== row._key)
        return
      }
      if (row._snapshot) {
        const snapshot = JSON.parse(row._snapshot)
        Object.keys(snapshot).forEach(key => {
          row[key] = snapshot[key]
        })
      }
      row._snapshot = null
      row._editing = false
    },
    async handleSaveRule(row) {
      const error = validateSlotRuleForm(row)
      if (error) {
        this.$modal.msgWarning(error)
        return
      }
      const payload = normalizeSlotRulePayload(row)
      this.ruleLoading = true
      try {
        if (row._isNew) {
          await createCrmSlotRule(this.currentTemplateId, payload)
        } else {
          await updateCrmSlotRule(row.id, payload)
        }
        this.$modal.msgSuccess('规则保存成功')
        this.$emit('saved')
        await this.loadDetail()
      } finally {
        this.ruleLoading = false
      }
    },
    handleDeleteRule(row) {
      if (row._isNew) {
        this.handleCancelRule(row)
        return
      }
      this.$modal.confirm('确认删除时段规则「' + row.slotCode + '」？删除后已生成时段保留且仍可预约，仅影响后续生成。').then(async() => {
        await deleteCrmSlotRule(row.id)
        this.$modal.msgSuccess('删除成功')
        this.$emit('saved')
        this.loadDetail()
      }).catch(() => {})
    },
    handleClosed() {
      this.rules = []
      this.form = emptyTemplateForm()
      this.currentTemplateId = null
      this.$emit('saved')
    }
  }
}
</script>

<style scoped lang="scss">
.slot-template-drawer {
  padding: 16px 20px 24px;
  .rule-section {
    margin-top: 8px;
    padding-top: 12px;
    border-top: 1px solid #e2e8f0;
  }
  .rule-header {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    gap: 8px;
    flex-wrap: wrap;
  }
  .rule-title {
    font-size: 14px;
    font-weight: 600;
    color: #1e293b;
  }
  .form-tip {
    color: #909399;
    font-size: 12px;
    line-height: 18px;
  }
  .danger-text {
    color: #f56c6c;
  }
}
</style>
