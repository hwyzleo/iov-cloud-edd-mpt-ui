<template>
  <div class="app-container crm-slot-page">
    <el-form :inline="true" size="small" class="filter-bar" v-show="showSearch" >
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
        <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:crm:manage']" @click="openCreate">新增时段配额</el-button>
      </el-form-item>
      <el-form-item>
        <el-tag type="info">已有预约的时段不可修改门店/日期/编码或删除；配额不得低于已预约数量</el-tag>
      </el-form-item>
    </el-form>

    
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column prop="id" label="ID" width="80" align="center" v-if="columns[0].visible" />
      <el-table-column prop="dealershipCode" label="门店" width="150" show-overflow-tooltip v-if="columns[1].visible" />
      <el-table-column prop="testDriveDate" label="试驾日期" width="120" align="center" v-if="columns[2].visible" />
      <el-table-column prop="slotCode" label="时段编码" width="120" align="center" v-if="columns[3].visible" />
      <el-table-column prop="startTime" label="开始时间" width="110" align="center" v-if="columns[4].visible" />
      <el-table-column prop="endTime" label="结束时间" width="110" align="center" v-if="columns[5].visible" />
      <el-table-column prop="quota" label="配额" width="90" align="right" v-if="columns[6].visible" />
      <el-table-column prop="bookedCount" label="已预约" width="90" align="right" v-if="columns[7].visible" />
      <el-table-column label="剩余" width="90" align="right" v-if="columns[8].visible" >
        <template slot-scope="scope">{{ scope.row.remainingCount }}</template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right" align="center" >
        <template slot-scope="scope">
          <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" @click="openEdit(scope.row)">编辑</el-button>
          <el-button
            v-hasPermi="['mkt:crm:manage']"
            type="text"
            size="mini"
            :disabled="scope.row.bookedCount > 0"
            :class="{ 'danger-text': !(scope.row.bookedCount > 0) }"
            @click="handleDelete(scope.row)"
          >删除</el-button>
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

    <el-dialog :title="dialog.editing ? '编辑时段配额' : '新增时段配额'" :visible.sync="dialog.visible" width="560px" :close-on-click-modal="false">
      <el-form :model="dialog.form" label-width="100px" size="small">
        <el-form-item label="门店编码" required>
          <el-input v-model="dialog.form.dealershipCode" maxlength="64" :disabled="keyLocked" placeholder="EDD-ORG 门店 code" />
        </el-form-item>
        <el-form-item label="试驾日期" required>
          <el-date-picker
            v-model="dialog.form.testDriveDate"
            type="date"
            value-format="yyyy-MM-dd"
            placeholder="选择日期"
            :disabled="keyLocked"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="时段编码" required>
          <el-input v-model="dialog.form.slotCode" maxlength="32" :disabled="keyLocked" placeholder="如 AM / PM / S1" />
        </el-form-item>
        <el-form-item label="开始时间" required>
          <el-time-picker v-model="dialog.form.startTime" value-format="HH:mm" format="HH:mm" placeholder="开始时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="结束时间" required>
          <el-time-picker v-model="dialog.form.endTime" value-format="HH:mm" format="HH:mm" placeholder="结束时间" style="width: 100%" />
        </el-form-item>
        <el-form-item label="配额" required>
          <el-input-number v-model="dialog.form.quota" :min="1" :step="1" style="width: 100%" />
        </el-form-item>
        <div v-if="keyLocked" class="form-tip">该时段已有预约，门店/日期/时段编码不可修改。</div>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialog.visible = false">取 消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitForm">保 存</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listCrmSlots,
  createCrmSlot,
  updateCrmSlot,
  deleteCrmSlot
} from '@/api/crm'
import {
  buildPageParams,
  normalizeSlotPayload,
  validateSlotForm
} from '@/utils/crm/testDrive'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "ID" },
  { key: 1, label: "门店" },
  { key: 2, label: "试驾日期" },
  { key: 3, label: "时段编码" },
  { key: 4, label: "开始时间" },
  { key: 5, label: "结束时间" },
  { key: 6, label: "配额" },
  { key: 7, label: "已预约" },
  { key: 8, label: "剩余" }
];

export default {
  name: 'CrmTestDriveSlot',
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("CrmTestDriveSlot", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      loading: false,
      submitting: false,
      query: { dealershipCode: '', testDriveDate: '', pageNum: 1, pageSize: 10 },
      list: [],
      total: 0,
      dialog: { visible: false, editing: false, id: null, bookedCount: 0, form: this.emptyForm() }
    }
  },
  computed: {
    keyLocked() {
      return this.dialog.editing && this.dialog.bookedCount > 0
    }
  },
  created() {
    this.getList()
  },
  methods: {
    emptyForm() {
      return {
        dealershipCode: '',
        testDriveDate: '',
        slotCode: '',
        startTime: '09:00',
        endTime: '10:00',
        quota: 1
      }
    },
    async getList() {
      this.loading = true
      try {
        const res = await listCrmSlots(buildPageParams(this.query))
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
      this.query = { dealershipCode: '', testDriveDate: '', pageNum: 1, pageSize: this.query.pageSize }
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
    openCreate() {
      this.dialog = { visible: true, editing: false, id: null, bookedCount: 0, form: this.emptyForm() }
    },
    openEdit(row) {
      this.dialog = {
        visible: true,
        editing: true,
        id: row.id,
        bookedCount: row.bookedCount || 0,
        form: {
          dealershipCode: row.dealershipCode || '',
          testDriveDate: row.testDriveDate || '',
          slotCode: row.slotCode || '',
          startTime: row.startTime ? String(row.startTime).slice(0, 5) : '',
          endTime: row.endTime ? String(row.endTime).slice(0, 5) : '',
          quota: row.quota
        }
      }
    },
    async submitForm() {
      const payload = normalizeSlotPayload(this.dialog.form)
      const error = validateSlotForm({
        dealershipCode: payload.dealershipCode,
        testDriveDate: payload.testDriveDate,
        slotCode: payload.slotCode,
        startTime: payload.startTime,
        endTime: payload.endTime,
        quota: payload.quota
      })
      if (error) {
        this.$modal.msgWarning(error)
        return
      }
      this.submitting = true
      try {
        if (this.dialog.editing) {
          await updateCrmSlot(this.dialog.id, payload)
        } else {
          await createCrmSlot(payload)
        }
        this.dialog.visible = false
        this.$modal.msgSuccess('保存成功')
        this.getList()
      } finally {
        this.submitting = false
      }
    },
    handleDelete(row) {
      if (row.bookedCount > 0) {
        this.$modal.msgWarning('该时段已有预约，无法删除')
        return
      }
      this.$modal.confirm('确认删除时段配额「' + row.dealershipCode + ' / ' + row.testDriveDate + ' / ' + row.slotCode + '」？').then(async() => {
        await deleteCrmSlot(row.id)
        this.$modal.msgSuccess('删除成功')
        this.getList()
      })
    }
  }
}
</script>

<style scoped lang="scss">
.crm-slot-page {
  .pager {
    margin-top: 12px;
    text-align: right;
  }
  .danger-text {
    color: #f56c6c;
  }
  .form-tip {
    color: #909399;
    font-size: 12px;
    line-height: 18px;
  }
}
</style>
