<template>
  <div class="app-container">
    <el-form
      v-show="showSearch"
      ref="queryForm"
      :model="queryParams"
      size="small"
      :inline="true"
    >
      <el-form-item label="模板代码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入模板代码"
          clearable
          style="width: 170px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="模板名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入模板名称"
          clearable
          style="width: 170px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="模板类型" prop="type">
        <el-select v-model="queryParams.type" placeholder="全部" clearable style="width: 120px">
          <el-option
            v-for="item in typeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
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
          v-hasPermi="['umr:template:add']"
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
      title="消息模板用于统一触达的极光通道投递；默认仅展示有效模板。删除被投递记录引用的模板会被后端拒绝，请先确认引用关系。"
    />

    <el-table v-loading="loading" :data="list">
      <el-table-column label="模板代码" prop="code" min-width="160" show-overflow-tooltip v-if="columns[0].visible" />
      <el-table-column label="模板名称" prop="name" min-width="150" show-overflow-tooltip v-if="columns[1].visible" />
      <el-table-column label="类型" prop="type" width="80" align="center" v-if="columns[2].visible" />
      <el-table-column label="消息标题" prop="msgTitle" min-width="170" show-overflow-tooltip v-if="columns[3].visible" />
      <el-table-column label="状态" width="90" align="center" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <el-tag :type="scope.row.rowValid ? 'success' : 'info'" size="mini">
            {{ scope.row.rowValid ? '有效' : '无效' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="description" min-width="160" show-overflow-tooltip v-if="columns[5].visible" />
      <el-table-column label="操作" width="220" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['umr:template:edit']"
            type="text"
            size="mini"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
          >编辑</el-button>
          <el-button
            v-if="scope.row.type === 'MP'"
            v-hasPermi="['umr:template:test']"
            type="text"
            size="mini"
            icon="el-icon-s-promotion"
            @click="handleTest(scope.row)"
          >测试推送</el-button>
          <el-button
            v-hasPermi="['umr:template:remove']"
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

    <template-form-drawer
      :visible.sync="formVisible"
      :template-id="currentTemplateId"
      @saved="getList"
    />
    <test-push-dialog :visible.sync="testVisible" :template="currentRow" />
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
/**
 * 推送模板管理页（EDD-UMR-DSN-CR-003 §5.2）。
 *
 * 业务请求直连 EDD-UMR（/edd-umr/api/mpt/template/v1/**），不新增 MPT BFF。
 * 不提供启停、复制、发布或版本操作；按钮按 umr:template:* 权限控制。
 */
import { pageTemplate, delTemplate } from '@/api/edd/umr/template'
import { buildTemplateQuery } from '@/utils/edd/umr/pushRecord'
import TemplateFormDrawer from './components/TemplateFormDrawer'
import TestPushDialog from './components/TestPushDialog'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "模板代码" },
  { key: 1, label: "模板名称" },
  { key: 2, label: "类型" },
  { key: 3, label: "消息标题" },
  { key: 4, label: "状态" },
  { key: 5, label: "备注" }
];

export default {
  name: 'UmrTemplate',
  components: { TemplateFormDrawer, TestPushDialog },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("UmrTemplate", COLUMN_DEFS),
      loading: false,
      showSearch: true,
      total: 0,
      list: [],
      typeOptions: [{ value: 'MP', label: 'MP' }],
      rowValidOptions: [
        { value: 1, label: '有效' },
        { value: 0, label: '无效' }
      ],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        code: undefined,
        name: undefined,
        type: undefined,
        rowValid: 1
      },
      formVisible: false,
      currentTemplateId: null,
      testVisible: false,
      currentRow: {}
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      pageTemplate(buildTemplateQuery(this.queryParams))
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
      this.queryParams.type = undefined
      this.queryParams.rowValid = 1
      this.getList()
    },
    handleAdd() {
      this.currentTemplateId = null
      this.formVisible = true
    },
    handleEdit(row) {
      this.currentTemplateId = row.id
      this.formVisible = true
    },
    handleTest(row) {
      if (row.type !== 'MP') {
        this.$modal.msgWarning('测试推送仅支持 MP 模板')
        return
      }
      this.currentRow = row
      this.testVisible = true
    },
    handleDelete(row) {
      this.$modal
        .confirm('确认删除模板「' + (row.code || row.name || row.id) + '」？被投递记录引用的模板将被拒绝删除。')
        .then(() => delTemplate(row.id))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    }
  }
}
</script>
