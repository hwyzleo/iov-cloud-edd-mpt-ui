<template>
  <div class="app-container crm-vehicle-page">
    <el-form v-show="showSearch" :inline="true" size="small" class="filter-bar">
      <el-form-item label="门店编码">
        <dealership-select v-model="query.dealershipCode" :allow-create="true" width="180px" placeholder="请选择门店" @change="handleSearch" />
      </el-form-item>
      <el-form-item label="车系编码">
        <series-select v-model="query.seriesCode" :allow-create="true" width="180px" placeholder="请选择车系" @change="handleSearch" />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable placeholder="全部" style="width: 120px" @change="handleSearch">
          <el-option label="启用" value="ENABLED" />
          <el-option label="下线" value="OFFLINE" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleSearch">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
        <el-button v-hasPermi="['mkt:crm:manage']" type="primary" size="mini" icon="el-icon-plus" plain @click="openCreate">新增试驾车资源</el-button>
      </el-form-item>
      <el-form-item>
        <el-tag type="info">绑定 VIN 时经 EDD-VMD 校验；下线后拒绝该门店车型新增预约，存量预约不受影响</el-tag>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column v-if="columns[0].visible" prop="id" label="ID" width="80" align="center" />
      <el-table-column v-if="columns[1].visible" prop="dealershipCode" label="门店" width="150" show-overflow-tooltip />
      <el-table-column v-if="columns[2].visible" prop="seriesCode" label="车系" width="150" show-overflow-tooltip />
      <el-table-column v-if="columns[3].visible" label="VIN" min-width="190" show-overflow-tooltip>
        <template slot-scope="scope">{{ scope.row.vin || '-' }}</template>
      </el-table-column>
      <el-table-column v-if="columns[4].visible" label="状态" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="vehicleStatusTag(scope.row.status)" size="mini">
            {{ vehicleStatusLabel(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[5].visible" label="创建时间" width="170" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
      </el-table-column>
      <el-table-column v-if="columns[6].visible" label="更新时间" width="170" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right" align="center">
        <template slot-scope="scope">
          <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" @click="openEdit(scope.row)">编辑</el-button>
          <el-button v-hasPermi="['mkt:crm:manage']" type="text" size="mini" class="danger-text" @click="handleDelete(scope.row)">删除</el-button>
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

    <el-dialog :title="dialog.editing ? '编辑试驾车资源' : '新增试驾车资源'" :visible.sync="dialog.visible" width="520px" :close-on-click-modal="false">
      <el-form :model="dialog.form" label-width="100px" size="small">
        <el-form-item label="门店编码" required>
          <dealership-select v-model="dialog.form.dealershipCode" :allow-create="true" width="100%" placeholder="请选择门店" />
        </el-form-item>
        <el-form-item label="车系编码" required>
          <series-select v-model="dialog.form.seriesCode" :allow-create="true" width="100%" placeholder="请选择车系" />
        </el-form-item>
        <el-form-item label="VIN">
          <el-input v-model="dialog.form.vin" maxlength="32" placeholder="可选；填写时校验 VIN 主数据" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="dialog.form.status">
            <el-radio label="ENABLED">启用</el-radio>
            <el-radio label="OFFLINE">下线</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialog.visible = false">取 消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitForm">保 存</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import DealershipSelect from '@/views/crm/slot/components/DealershipSelect.vue'
import SeriesSelect from '@/views/crm/slot/components/SeriesSelect.vue'
import {
  listCrmVehicles,
  createCrmVehicle,
  updateCrmVehicle,
  deleteCrmVehicle
} from '@/api/crm'
import {
  vehicleStatusLabel,
  vehicleStatusTag,
  buildPageParams,
  normalizeVehiclePayload
} from '@/utils/crm/testDrive'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: 'ID' },
  { key: 1, label: '门店' },
  { key: 2, label: '车系' },
  { key: 3, label: 'VIN' },
  { key: 4, label: '状态' },
  { key: 5, label: '创建时间' },
  { key: 6, label: '更新时间' }
]

export default {
  name: 'CrmTestDriveVehicle',
  components: { DealershipSelect, SeriesSelect },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns('CrmTestDriveVehicle', COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      loading: false,
      submitting: false,
      query: { dealershipCode: '', seriesCode: '', status: '', pageNum: 1, pageSize: 10 },
      list: [],
      total: 0,
      dialog: { visible: false, editing: false, id: null, form: this.emptyForm() }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    emptyForm() {
      return { dealershipCode: '', seriesCode: '', vin: '', status: 'ENABLED' }
    },
    async getList() {
      this.loading = true
      try {
        const res = await listCrmVehicles(buildPageParams(this.query))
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
      this.query = { dealershipCode: '', seriesCode: '', status: '', pageNum: 1, pageSize: this.query.pageSize }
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
    vehicleStatusLabel,
    vehicleStatusTag,
    openCreate() {
      this.dialog = { visible: true, editing: false, id: null, form: this.emptyForm() }
    },
    openEdit(row) {
      this.dialog = {
        visible: true,
        editing: true,
        id: row.id,
        form: {
          dealershipCode: row.dealershipCode || '',
          seriesCode: row.seriesCode || '',
          vin: row.vin || '',
          status: row.status || 'ENABLED'
        }
      }
    },
    async submitForm() {
      const payload = normalizeVehiclePayload(this.dialog.form)
      if (!payload.dealershipCode) {
        this.$modal.msgWarning('请选择门店')
        return
      }
      if (!payload.seriesCode) {
        this.$modal.msgWarning('请选择车系')
        return
      }
      this.submitting = true
      try {
        if (this.dialog.editing) {
          await updateCrmVehicle(this.dialog.id, payload)
        } else {
          await createCrmVehicle(payload)
        }
        this.dialog.visible = false
        this.$modal.msgSuccess('保存成功')
        this.getList()
      } finally {
        this.submitting = false
      }
    },
    handleDelete(row) {
      this.$modal.confirm('确认删除试驾车资源「' + row.dealershipCode + ' / ' + row.seriesCode + '」？').then(async() => {
        await deleteCrmVehicle(row.id)
        this.$modal.msgSuccess('删除成功')
        this.getList()
      })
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
.crm-vehicle-page {
  .pager {
    margin-top: 12px;
    text-align: right;
  }
  .danger-text {
    color: #f56c6c;
  }
}
</style>
