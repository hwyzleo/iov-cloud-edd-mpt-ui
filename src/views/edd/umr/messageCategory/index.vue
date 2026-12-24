<template>
  <div class="app-container">
    <el-form
      v-show="showSearch"
      ref="queryForm"
      :model="queryParams"
      size="small"
      :inline="true"
    >
      <el-form-item label="分类代码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入分类代码"
          clearable
          style="width: 170px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="分类名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入分类名称"
          clearable
          style="width: 170px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="rowValid">
        <el-select v-model="queryParams.rowValid" placeholder="全部" clearable style="width: 120px">
          <el-option
            v-for="item in rowValidOptions"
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

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" size="mini" icon="el-icon-plus"
          v-hasPermi="['umr:message-category:add']"
          plain
          @click="handleAdd"
        >新增</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" :columns="columns" />
    </el-row>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
      title="消息分类用于 APP 消息中心筛选；分类代码创建后不可修改，仍被消息引用的分类会被后端拒绝删除。"
    />

    <el-table v-loading="loading" :data="list">
      <el-table-column label="分类代码" prop="code" min-width="160" show-overflow-tooltip v-if="columns[0].visible" align="center" />
      <el-table-column label="分类名称" prop="name" min-width="150" show-overflow-tooltip v-if="columns[1].visible" align="center" />
      <el-table-column label="排序" prop="sort" width="90" align="center" v-if="columns[2].visible" />
      <el-table-column label="备注" prop="description" min-width="200" show-overflow-tooltip v-if="columns[3].visible" />
      <el-table-column label="状态" width="90" align="center" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <el-tag :type="scope.row.rowValid ? 'success' : 'info'" size="mini">
            {{ scope.row.rowValid ? '有效' : '无效' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="记录版本" prop="rowVersion" width="90" align="center" v-if="columns[5].visible" />
      <el-table-column label="创建时间" width="170" align="center" v-if="columns[6].visible" >
        <template slot-scope="scope">{{ time(scope.row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="150" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['umr:message-category:edit']"
            type="text"
            size="mini"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
          >编辑</el-button>
          <el-button
            v-hasPermi="['umr:message-category:remove']"
            type="text"
            size="mini"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
          >删除</el-button>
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

    <category-form-dialog
      :visible.sync="formVisible"
      :category-id="currentCategoryId"
      @saved="getList"
    />
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
/**
 * 消息分类管理页（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 业务请求直连 EDD-UMR（/edd-umr/api/mpt/message-category/v1/**），不新增 MPT BFF。
 * 按钮按 umr:message-category:* 权限控制；code 由后端保证不可修改。
 */
import { parseTime } from '@/utils/ruoyi'
import { pageMessageCategory, delMessageCategory } from '@/api/edd/umr/messageCategory'
import { buildCategoryQuery } from '@/utils/edd/umr/messageCategory'
import CategoryFormDialog from './components/CategoryFormDialog'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "分类代码" },
  { key: 1, label: "分类名称" },
  { key: 2, label: "排序" },
  { key: 3, label: "备注" },
  { key: 4, label: "状态" },
  { key: 5, label: "记录版本" },
  { key: 6, label: "创建时间" }
];

export default {
  name: 'UmrMessageCategory',
  components: { CategoryFormDialog },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("UmrMessageCategory", COLUMN_DEFS),
      loading: false,
      showSearch: true,
      total: 0,
      list: [],
      rowValidOptions: [
        { value: 1, label: '有效' },
        { value: 0, label: '无效' }
      ],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        code: undefined,
        name: undefined,
        rowValid: 1
      },
      formVisible: false,
      currentCategoryId: null
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      pageMessageCategory(buildCategoryQuery(this.queryParams))
        .then(response => {
          const data = (response && response.data) || {}
          this.list = data.items || []
          this.total = data.total || 0
        })
        .catch(() => {
          this.list = []
          this.total = 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams.pageNum = 1
      this.queryParams.code = undefined
      this.queryParams.name = undefined
      this.queryParams.rowValid = 1
      this.getList()
    },
    handleAdd() {
      this.currentCategoryId = null
      this.formVisible = true
    },
    handleEdit(row) {
      this.currentCategoryId = row.id
      this.formVisible = true
    },
    handleDelete(row) {
      this.$modal
        .confirm('确认删除分类「' + (row.code || row.name || row.id) + '」？仍被消息引用的分类将被拒绝删除。')
        .then(() => delMessageCategory(row.id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    },
    time(value) {
      return value ? parseTime(value) : '-'
    }
  }
}
</script>
