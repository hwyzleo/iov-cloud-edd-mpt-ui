<template>
  <div class="app-container crm-appointment-page">
    <el-form v-show="showSearch" :inline="true" size="small" class="filter-bar">
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable placeholder="全部" style="width: 130px" @change="handleSearch">
          <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="门店编码">
        <el-input v-model="query.dealershipCode" placeholder="门店 code" clearable style="width: 160px" @keyup.enter.native="handleSearch" />
      </el-form-item>
      <el-form-item label="试驾日期">
        <el-date-picker
          v-model="query.testDriveDate"
          type="date"
          value-format="yyyy-MM-dd"
          placeholder="选择日期"
          clearable
          style="width: 160px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleSearch">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
      <el-form-item>
        <el-tag type="info">预约终态不可取消；试驾开始前 ≥2 小时用户可自助取消/改期</el-tag>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column v-if="columns[0].visible" prop="appointmentNo" label="预约单号" width="190" show-overflow-tooltip />
      <el-table-column v-if="columns[1].visible" label="用户" width="160" show-overflow-tooltip>
        <template slot-scope="scope">
          <span>{{ scope.row.userName || '-' }}</span>
          <span class="sub-text">（{{ scope.row.userId }}）</span>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[2].visible" prop="phone" label="手机号" width="130" />
      <el-table-column v-if="columns[3].visible" prop="seriesCode" label="意向车系" width="120" show-overflow-tooltip align="center" />
      <el-table-column v-if="columns[4].visible" prop="dealershipCode" label="门店" width="120" show-overflow-tooltip align="center" />
      <el-table-column v-if="columns[5].visible" prop="testDriveDate" label="试驾日期" width="110" align="center" />
      <el-table-column v-if="columns[6].visible" prop="slotCode" label="时段" width="90" align="center" />
      <el-table-column v-if="columns[7].visible" label="状态" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="appointmentStatusTag(scope.row.status)" size="mini">
            {{ appointmentStatusLabel(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[8].visible" label="销售顾问" width="120" show-overflow-tooltip align="center">
        <template slot-scope="scope">{{ scope.row.salesStaffId || '-' }}</template>
      </el-table-column>
      <el-table-column v-if="columns[9].visible" label="驾照" width="80" align="center">
        <template slot-scope="scope">
          <el-tag :type="scope.row.hasLicense ? 'success' : 'info'" size="mini">
            {{ scope.row.hasLicense ? '有' : '无' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[10].visible" label="提醒" width="80" align="center">
        <template slot-scope="scope">
          <el-tag :type="scope.row.reminderSent ? 'success' : 'info'" size="mini">
            {{ scope.row.reminderSent ? '已发' : '未发' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[11].visible" prop="remark" label="备注" min-width="150" show-overflow-tooltip />
      <el-table-column v-if="columns[12].visible" label="原预约单号" width="180" show-overflow-tooltip>
        <template slot-scope="scope">{{ scope.row.originAppointmentNo || '-' }}</template>
      </el-table-column>
      <el-table-column v-if="columns[13].visible" label="取消原因" min-width="140" show-overflow-tooltip>
        <template slot-scope="scope">{{ scope.row.cancelReason || '-' }}</template>
      </el-table-column>
      <el-table-column v-if="columns[14].visible" label="创建时间" width="170" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="260" fixed="right" align="center">
        <template slot-scope="scope">
          <template v-if="rowActions(scope.row).confirm">
            <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" @click="openConfirm(scope.row)">确认</el-button>
          </template>
          <template v-if="rowActions(scope.row).complete">
            <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" @click="handleComplete(scope.row)">完成</el-button>
          </template>
          <template v-if="rowActions(scope.row).noShow">
            <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" class="warning-text" @click="handleNoShow(scope.row)">爽约</el-button>
          </template>
          <template v-if="rowActions(scope.row).cancel">
            <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" class="danger-text" @click="openCancel(scope.row)">取消</el-button>
          </template>
          <span v-if="!hasAnyAction(scope.row)" class="sub-text">-</span>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      class="pager"
      background
      layout="total, sizes, prev, pager, next, jumper"
      :total="total"
      :page-size="query.pageSize"
      :current-page="query.pageNum"
      :page-sizes="[10, 20, 50]"
      @current-change="handlePageChange"
      @size-change="handleSizeChange"
    />

    <!-- 确认预约并分配销售顾问 -->
    <el-dialog title="确认预约" :visible.sync="confirmDialog.visible" width="480px" :close-on-click-modal="false">
      <el-form :model="confirmDialog" label-width="100px" size="small">
        <el-form-item label="预约单号">
          <span>{{ confirmDialog.appointmentNo }}</span>
        </el-form-item>
        <el-form-item label="销售顾问">
          <staff-select v-model="confirmDialog.salesStaffId" :dealership-code="confirmDialog.dealershipCode" :allow-create="true" width="100%" placeholder="请选择销售顾问（可搜索姓名/工号）" />
        </el-form-item>
        <div class="form-tip">确认后状态置为「已确认」，并发送已确认通知。</div>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="confirmDialog.visible = false">取 消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitConfirm">确 认</el-button>
      </span>
    </el-dialog>

    <!-- 后台取消预约 -->
    <el-dialog title="取消预约" :visible.sync="cancelDialog.visible" width="480px" :close-on-click-modal="false">
      <el-form :model="cancelDialog" label-width="100px" size="small">
        <el-form-item label="预约单号">
          <span>{{ cancelDialog.appointmentNo }}</span>
        </el-form-item>
        <el-form-item label="取消原因">
          <el-input v-model="cancelDialog.cancelReason" type="textarea" :rows="3" maxlength="255" placeholder="可选，默认「后台取消」" />
        </el-form-item>
        <div class="form-tip">取消后释放该时段配额，操作不可恢复。</div>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="cancelDialog.visible = false">取 消</el-button>
        <el-button type="danger" size="small" :loading="submitting" @click="submitCancel">确认取消</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import StaffSelect from '@/views/crm/slot/components/StaffSelect.vue'
import {
  listCrmAppointments,
  confirmCrmAppointment,
  completeCrmAppointment,
  noShowCrmAppointment,
  cancelCrmAppointment
} from '@/api/crm'
import {
  appointmentStatusLabel,
  appointmentStatusTag,
  appointmentActions,
  buildPageParams
} from '@/utils/crm/testDrive'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: '预约单号' },
  { key: 1, label: '用户' },
  { key: 2, label: '手机号' },
  { key: 3, label: '意向车系' },
  { key: 4, label: '门店' },
  { key: 5, label: '试驾日期' },
  { key: 6, label: '时段' },
  { key: 7, label: '状态' },
  { key: 8, label: '销售顾问' },
  { key: 9, label: '驾照' },
  { key: 10, label: '提醒' },
  { key: 11, label: '备注' },
  { key: 12, label: '原预约单号' },
  { key: 13, label: '取消原因' },
  { key: 14, label: '创建时间' }
]

export default {
  name: 'CrmTestDriveAppointment',
  components: { StaffSelect },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns('CrmTestDriveAppointment', COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      loading: false,
      submitting: false,
      statusOptions: [
        { value: 'PENDING_CONFIRM', label: '待确认' },
        { value: 'CONFIRMED', label: '已确认' },
        { value: 'COMPLETED', label: '已完成' },
        { value: 'NO_SHOW', label: '爽约' },
        { value: 'CANCELLED', label: '已取消' }
      ],
      query: { status: '', dealershipCode: '', testDriveDate: '', pageNum: 1, pageSize: 10 },
      list: [],
      total: 0,
      confirmDialog: { visible: false, appointmentNo: '', dealershipCode: '', salesStaffId: '' },
      cancelDialog: { visible: false, appointmentNo: '', cancelReason: '' }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    async getList() {
      this.loading = true
      try {
        const res = await listCrmAppointments(buildPageParams(this.query))
        const data = res.data || {}
        this.list = data.items || []
        this.total = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleSearch() {
      this.query.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.query = { status: '', dealershipCode: '', testDriveDate: '', pageNum: 1, pageSize: this.query.pageSize }
      this.getList()
    },
    handlePageChange(page) {
      this.query.pageNum = page
      this.getList()
    },
    handleSizeChange(size) {
      this.query.pageSize = size
      this.query.pageNum = 1
      this.getList()
    },
    appointmentStatusLabel,
    appointmentStatusTag,
    rowActions(row) {
      return appointmentActions(row)
    },
    hasAnyAction(row) {
      const actions = appointmentActions(row)
      return actions.confirm || actions.complete || actions.noShow || actions.cancel
    },
    openConfirm(row) {
      this.confirmDialog = {
        visible: true,
        appointmentNo: row.appointmentNo,
        dealershipCode: row.dealershipCode || '',
        salesStaffId: row.salesStaffId || ''
      }
    },
    async submitConfirm() {
      this.submitting = true
      try {
        await confirmCrmAppointment(this.confirmDialog.appointmentNo, {
          salesStaffId: this.confirmDialog.salesStaffId
        })
        this.confirmDialog.visible = false
        this.$modal.msgSuccess('确认成功')
        this.getList()
      } finally {
        this.submitting = false
      }
    },
    handleComplete(row) {
      this.$modal.confirm('确认将预约单「' + row.appointmentNo + '」标记为已完成？').then(async() => {
        await completeCrmAppointment(row.appointmentNo)
        this.$modal.msgSuccess('操作成功')
        this.getList()
      })
    },
    handleNoShow(row) {
      this.$modal.confirm('确认将预约单「' + row.appointmentNo + '」标记为爽约？').then(async() => {
        await noShowCrmAppointment(row.appointmentNo)
        this.$modal.msgSuccess('操作成功')
        this.getList()
      })
    },
    openCancel(row) {
      this.cancelDialog = {
        visible: true,
        appointmentNo: row.appointmentNo,
        cancelReason: ''
      }
    },
    async submitCancel() {
      this.submitting = true
      try {
        await cancelCrmAppointment(this.cancelDialog.appointmentNo, {
          cancelReason: this.cancelDialog.cancelReason
        })
        this.cancelDialog.visible = false
        this.$modal.msgSuccess('取消成功')
        this.getList()
      } finally {
        this.submitting = false
      }
    },
    formatTime(value) {
      if (!value) return '-'
      const date = new Date(value)
      if (isNaN(date.getTime())) return value
      const pad = n => (n < 10 ? '0' + n : '' + n)
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
        ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
    }
  }
}
</script>

<style scoped lang="scss">
.crm-appointment-page {
  .pager {
    margin-top: 12px;
    text-align: right;
  }
  .sub-text {
    color: #909399;
    font-size: 12px;
  }
  .danger-text {
    color: #f56c6c;
  }
  .warning-text {
    color: #e6a23c;
  }
  .form-tip {
    color: #909399;
    font-size: 12px;
    line-height: 18px;
  }
}
</style>
