<template>
  <div class="slot-template-tab">
    <el-form v-show="showSearch" :inline="true" size="small" class="filter-bar">
      <el-form-item label="门店编码">
        <dealership-select v-model="query.dealershipCode" width="200px" placeholder="全部门店" @change="handleSearch" />
      </el-form-item>
      <el-form-item label="星期">
        <el-select v-model="query.weekday" placeholder="全部" clearable @change="handleSearch">
          <el-option v-for="item in weekdayOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" placeholder="全部" clearable @change="handleSearch">
          <el-option label="启用" value="ENABLED" />
          <el-option label="停用" value="DISABLED" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleSearch">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
        <el-button v-hasPermi="['mkt:crm:manage']" type="primary" size="mini" icon="el-icon-plus" plain @click="openCreate">新增模板</el-button>
      </el-form-item>
      <el-form-item>
        <el-tag type="info">模板按门店 + 星期配置规则；停用/删除模板不影响已生成时段</el-tag>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns2" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column v-if="columns2[0].visible" prop="id" label="ID" width="80" align="center" />
      <el-table-column v-if="columns2[1].visible" prop="dealershipCode" label="门店" width="150" show-overflow-tooltip />
      <el-table-column v-if="columns2[2].visible" label="星期" width="90" align="center">
        <template slot-scope="scope">{{ weekdayLabel(scope.row.weekday) }}</template>
      </el-table-column>
      <el-table-column v-if="columns2[3].visible" prop="templateName" label="模板名称" min-width="160" show-overflow-tooltip />
      <el-table-column v-if="columns2[4].visible" label="状态" width="90" align="center">
        <template slot-scope="scope">
          <el-tag size="mini" :type="templateStatusTag(scope.row.status)">{{ templateStatusLabel(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns2[5].visible" label="规则数" width="90" align="center">
        <template slot-scope="scope">{{ scope.row.ruleCount || 0 }}</template>
      </el-table-column>
      <el-table-column v-if="columns2[6].visible" prop="remark" label="备注" min-width="160" show-overflow-tooltip />
      <el-table-column v-if="columns2[7].visible" label="创建时间" width="170" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
      </el-table-column>
      <el-table-column v-if="columns2[8].visible" label="更新时间" width="170" align="center">
        <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column v-if="columns2[9].visible" label="操作" width="150" fixed="right" align="center" class-name="small-padding fixed-width">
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
      :page-sizes="[10, 20, 30, 50]"
      @current-change="handlePageChange"
      @size-change="handleSizeChange"
    />

    <slot-template-form-drawer :visible.sync="drawerVisible" :template-id="editingId" @saved="getList" />
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  listCrmSlotTemplates,
  deleteCrmSlotTemplate
} from '@/api/crm'
import {
  WEEKDAY_OPTIONS,
  weekdayLabel,
  templateStatusLabel,
  templateStatusTag,
  buildPageParams
} from '@/utils/crm/testDrive'
import SlotTemplateFormDrawer from './SlotTemplateFormDrawer.vue'
import DealershipSelect from './DealershipSelect.vue'

const COLUMN_DEFS_2 = [
  { key: 0, label: 'ID' },
  { key: 1, label: '门店' },
  { key: 2, label: '星期' },
  { key: 3, label: '模板名称' },
  { key: 4, label: '状态' },
  { key: 5, label: '规则数' },
  { key: 6, label: '备注' },
  { key: 7, label: '创建时间' },
  { key: 8, label: '更新时间' },
  { key: 9, label: '操作' }
]

export default {
  name: 'SlotTemplateTab',
  components: { SlotTemplateFormDrawer, DealershipSelect },
  data() {
    return {
      columns2: loadListColumns('CrmTestDriveSlot#columns2', COLUMN_DEFS_2),
      weekdayOptions: WEEKDAY_OPTIONS,
      showSearch: true,
      loading: false,
      query: { dealershipCode: '', weekday: '', status: '', pageNum: 1, pageSize: 10 },
      list: [],
      total: 0,
      drawerVisible: false,
      editingId: null
    }
  },
  created() {
    this.getList()
  },
  methods: {
    weekdayLabel,
    templateStatusLabel,
    templateStatusTag,
    async getList() {
      this.loading = true
      try {
        const res = await listCrmSlotTemplates(buildPageParams(this.query))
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
      this.query = { dealershipCode: '', weekday: '', status: '', pageNum: 1, pageSize: this.query.pageSize }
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
      this.editingId = null
      this.drawerVisible = true
    },
    openEdit(row) {
      this.editingId = row.id
      this.drawerVisible = true
    },
    handleDelete(row) {
      this.$modal.confirm('确认删除时段模板「' + row.dealershipCode + ' / ' + weekdayLabel(row.weekday) + ' / ' + row.templateName + '」？删除模板不影响已生成时段，仅影响后续生成。').then(async() => {
        await deleteCrmSlotTemplate(row.id)
        this.$modal.msgSuccess('删除成功')
        this.getList()
      }).catch(() => {})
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
.slot-template-tab {
  .pager {
    margin-top: 12px;
    text-align: right;
  }
  .danger-text {
    color: #f56c6c;
  }
}
</style>
