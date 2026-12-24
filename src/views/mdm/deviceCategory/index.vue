<template>
  <div class="app-container">
    <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true">
      <el-form-item label="类别编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入类别编码"
          clearable
          style="width: 160px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="类别名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入类别名称"
          clearable
          style="width: 160px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="包含停用">
        <el-checkbox v-model="queryParams.includeInactive">包含停用数据</el-checkbox>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" size="mini" icon="el-icon-plus"
          v-hasPermi="['mdm:deviceCategory:add']"
          plain
          @click="handleAdd"
        >新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['mdm:deviceCategory:edit']"
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
        >修改</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['mdm:deviceCategory:remove']"
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
        >删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['mdm:deviceCategory:export']"
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
        >导出</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['mdm:deviceCategory:query']"
          type="info"
          plain
          icon="el-icon-view"
          size="mini"
          @click="handleCatalogPreview"
        >目录预检</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['mdm:eead:deviceCategory:catalog:bootstrap']"
          type="warning"
          plain
          icon="el-icon-refresh"
          size="mini"
          @click="handleCatalogBootstrap"
        >标准目录初始化</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" :columns="columns" />
    </el-row>

    <el-table v-loading="loading" :data="categoryList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="类别编码" prop="code" width="150" v-if="columns[0].visible" />
      <el-table-column label="类别名称" prop="name" v-if="columns[1].visible" />
      <el-table-column label="本地化名称" prop="nameLocal" v-if="columns[2].visible" />
      <el-table-column label="排序" prop="sortOrder" width="80" align="center" v-if="columns[3].visible" />
      <el-table-column label="数据来源" prop="source" width="100" align="center" v-if="columns[4].visible" />
      <el-table-column label="状态" align="center" width="80" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === 'ACTIVE' ? 'success' : scope.row.status === 'INACTIVE' ? 'info' : scope.row.status === 'DEPRECATED' ? 'danger' : 'warning'">
            {{ scope.row.status === 'ACTIVE' ? '启用' : scope.row.status === 'INACTIVE' ? '停用' : scope.row.status === 'DEPRECATED' ? '废弃' : scope.row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="版本" prop="version" width="60" align="center" v-if="columns[6].visible" />
      <el-table-column label="创建时间" align="center" width="140" v-if="columns[7].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" fixed="right" width="200" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['mdm:deviceCategory:edit']"
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
          >修改</el-button>
          <el-button
            v-if="scope.row.status === 'ACTIVE'"
            v-hasPermi="['mdm:deviceCategory:remove']"
            size="mini"
            type="text"
            icon="el-icon-close"
            @click="handleDeactivate(scope.row)"
          >停用</el-button>
          <el-button
            v-if="scope.row.status !== 'ACTIVE'"
            v-hasPermi="['mdm:deviceCategory:remove']"
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
          >删除</el-button>
          <el-button
            v-hasPermi="['mdm:deviceCategory:query']"
            size="mini"
            type="text"
            icon="el-icon-time"
            @click="handleHistory(scope.row)"
          >历史</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.page"
      :limit.sync="queryParams.size"
      @pagination="getList"
    />

    <el-dialog :title="title" :visible.sync="open" width="600px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="类别编码" prop="code">
          <el-input v-model="form.code" :readonly="isEdit" placeholder="请输入类别编码" />
        </el-form-item>
        <el-form-item label="类别名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入类别名称" />
        </el-form-item>
        <el-form-item label="本地化名称" prop="nameLocal">
          <el-input v-model="form.nameLocal" placeholder="请输入本地化名称" />
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="form.sortOrder" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" placeholder="请输入描述" />
        </el-form-item>
        <el-form-item label="生效时间">
          <el-date-picker
            v-model="effectiveDateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="yyyy-MM-dd"
            @change="handleEffectiveDateChange"
          />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>

    <history-snapshot
      v-model="historyVisible"
      :loading="historyLoading"
      :history-list="historyList"
      :fields="historyFields"
    >
      <template #detail-fields="{ data }">
        <el-form-item label="类别编码">{{ data.code }}</el-form-item>
        <el-form-item label="类别名称">{{ data.name }}</el-form-item>
        <el-form-item label="本地化名称">{{ data.nameLocal }}</el-form-item>
        <el-form-item label="描述">{{ data.description }}</el-form-item>
        <el-form-item label="排序">{{ data.sortOrder }}</el-form-item>
        <el-form-item label="版本">{{ data.version }}</el-form-item>
        <el-form-item label="状态">{{ data.status === 'ACTIVE' ? '启用' : data.status === 'INACTIVE' ? '停用' : data.status }}</el-form-item>
        <el-form-item label="生效开始时间">{{ parseTime(data.effectiveFrom) }}</el-form-item>
        <el-form-item label="生效结束时间">{{ parseTime(data.effectiveTo) }}</el-form-item>
        <el-form-item label="操作人">{{ data.modifyBy || data.createBy }}</el-form-item>
      </template>
    </history-snapshot>

    <el-dialog title="设备类别标准目录预检" :visible.sync="previewVisible" width="560px" append-to-body>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="目录版本">{{ previewData.catalogVersion }}</el-descriptions-item>
        <el-descriptions-item label="标准设备族数量">{{ previewData.standardFamilyCount }}</el-descriptions-item>
        <el-descriptions-item label="已初始化">{{ previewData.initialized }}</el-descriptions-item>
        <el-descriptions-item label="待创建">{{ previewData.missing }}</el-descriptions-item>
        <el-descriptions-item label="冲突">{{ previewData.conflicted }}</el-descriptions-item>
        <el-descriptions-item v-if="previewData.conflicts && previewData.conflicts.length" label="冲突明细">
          <div v-for="(item, idx) in previewData.conflicts" :key="idx" class="catalog-conflict-item">{{ item }}</div>
        </el-descriptions-item>
        <el-descriptions-item v-else label="冲突明细">无</el-descriptions-item>
      </el-descriptions>
      <div slot="footer" class="dialog-footer">
        <el-button @click="previewVisible = false">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listDeviceCategory,
  getDeviceCategory,
  addDeviceCategory,
  updateDeviceCategory,
  delDeviceCategory,
  deactivateDeviceCategory,
  listDeviceCategoryHistory,
  previewDeviceCategoryCatalog,
  bootstrapDeviceCategory
} from '@/api/mdm/deviceCategory'
import HistorySnapshot from '@/components/HistorySnapshot/index.vue'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "类别编码" },
  { key: 1, label: "类别名称" },
  { key: 2, label: "本地化名称" },
  { key: 3, label: "排序" },
  { key: 4, label: "数据来源" },
  { key: 5, label: "状态" },
  { key: 6, label: "版本" },
  { key: 7, label: "创建时间" }
];

export default {
  name: 'MdmDeviceCategory',
  components: {
    HistorySnapshot
  },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("MdmDeviceCategory", COLUMN_DEFS),
      loading: true,
      ids: [],
      codes: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      categoryList: [],
      title: '',
      open: false,
      isEdit: false,
      effectiveDateRange: [],
      queryParams: {
        page: 1,
        size: 10,
        code: undefined,
        name: undefined,
        includeInactive: false
      },
      form: {},
      historyVisible: false,
      historyLoading: false,
      historyList: [],
      previewVisible: false,
      previewData: {},
      historyFields: [
        { prop: 'code', label: '类别编码' },
        { prop: 'name', label: '类别名称' },
        { prop: 'nameLocal', label: '本地化名称' },
        { prop: 'description', label: '描述' },
        { prop: 'sortOrder', label: '排序' },
        { prop: 'version', label: '版本' },
        { prop: 'status', label: '状态', type: 'status' },
        { prop: 'effectiveFrom', label: '生效开始时间', type: 'date' },
        { prop: 'effectiveTo', label: '生效结束时间', type: 'date' },
        { prop: 'modifyBy', label: '操作人' }
      ],
      historyCode: '',
      rules: {
        code: [
          { required: true, message: '类别编码不能为空', trigger: 'blur' }
        ],
        name: [
          { required: true, message: '类别名称不能为空', trigger: 'blur' }
        ]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listDeviceCategory(this.queryParams).then(response => {
        this.categoryList = response.data.rows
        this.total = response.data.total
        this.loading = false
      })
    },
    cancel() {
      this.open = false
      this.reset()
    },
    reset() {
      this.form = {
        code: undefined,
        name: undefined,
        nameLocal: undefined,
        description: undefined,
        sortOrder: 0,
        effectiveFrom: undefined,
        effectiveTo: undefined
      }
      this.isEdit = false
      this.effectiveDateRange = []
      this.resetForm('form')
    },
    handleQuery() {
      this.queryParams.page = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams.includeInactive = false
      this.queryParams.code = undefined
      this.queryParams.name = undefined
      this.handleQuery()
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.codes = selection.map(item => item.code)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    handleEffectiveDateChange(val) {
      if (val) {
        this.form.effectiveFrom = val[0]
        this.form.effectiveTo = val[1]
      } else {
        this.form.effectiveFrom = undefined
        this.form.effectiveTo = undefined
      }
    },
    handleAdd() {
      this.reset()
      this.open = true
      this.title = '添加设备类别'
    },
    handleUpdate(row) {
      this.reset()
      const code = row.code || this.codes[0]
      getDeviceCategory(code).then(response => {
        this.form = response.data
        this.isEdit = true
        if (this.form.effectiveFrom && this.form.effectiveTo) {
          this.effectiveDateRange = [this.form.effectiveFrom, this.form.effectiveTo]
        }
        this.open = true
        this.title = '修改设备类别'
      })
    },
    submitForm() {
      this.$refs['form'].validate(valid => {
        if (valid) {
          if (this.isEdit) {
            updateDeviceCategory(this.form.code, this.form).then(response => {
              this.$modal.msgSuccess('修改成功')
              this.open = false
              this.getList()
            })
          } else {
            addDeviceCategory(this.form).then(response => {
              this.$modal.msgSuccess('新增成功')
              this.open = false
              this.getList()
            })
          }
        }
      })
    },
    handleDeactivate(row) {
      const code = row.code
      this.$modal.confirm('是否确认停用设备类别"' + code + '"？').then(function() {
        return deactivateDeviceCategory(code, '')
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess('停用成功')
      }).catch(() => {})
    },
    handleDelete(row) {
      // 行内删除：单条；工具栏批量删除：遍历所有勾选项
      const codes = (row && row.code) ? [row.code] : (this.codes || [])
      if (!codes.length) return
      this.$modal.confirm('是否确认删除设备类别"' + codes.join('、') + '"？').then(() => {
        return Promise.all(codes.map(code => delDeviceCategory(code, '')))
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess('删除成功')
      }).catch(() => {})
    },
    handleExport() {
      this.download('edd-mdm/api/mpt/deviceCategory/v1/export', {
        ...this.queryParams
      }, `deviceCategory_${new Date().getTime()}.xlsx`)
    },
    handleHistory(row) {
      this.historyCode = row.code
      this.historyVisible = true
      this.loadHistory()
    },
    loadHistory() {
      this.historyLoading = true
      listDeviceCategoryHistory(this.historyCode).then(response => {
        this.historyList = response.data.rows
        this.historyLoading = false
      })
    },
    handleCatalogPreview() {
      previewDeviceCategoryCatalog().then(response => {
        this.previewData = response.data
        this.previewVisible = true
      })
    },
    handleCatalogBootstrap() {
      this.$modal.confirm('是否执行设备类别标准目录初始化？将受控幂等导入 24 个标准设备族为 ACTIVE（已存在且一致则跳过，冲突仅报告，不覆盖已有业务数据）。').then(() => {
        return bootstrapDeviceCategory()
      }).then((response) => {
        const r = response.data
        this.$modal.msgSuccess('标准目录初始化完成：新建 ' + r.created + '，跳过 ' + r.skipped + '，冲突 ' + r.conflicted + '，失败 ' + r.failed)
        this.getList()
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.catalog-conflict-item {
  color: #e6a23c;
  line-height: 1.6;
}
</style>
