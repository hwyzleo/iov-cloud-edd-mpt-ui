<template>
  <div class="app-container">
    <div v-hasPermi="['iov:es:source:list']">
      <el-alert title="来源登记用于站点/桩/枪的『来源标识』下拉选择，请先在此维护来源" type="info" :closable="false" show-icon style="margin-bottom: 12px" />
      <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true" label-width="76px">
        <el-form-item label="来源类型" prop="sourceType">
          <el-select v-model="queryParams.sourceType" placeholder="全部" clearable style="width: 160px">
            <el-option v-for="item in sourceTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源标识" prop="sourceId">
          <el-input v-model="queryParams.sourceId" placeholder="请输入来源标识" clearable style="width: 190px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="来源名称" prop="keyword">
          <el-input v-model="queryParams.keyword" placeholder="请输入来源名称/标识/说明" clearable style="width: 210px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
          <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5">
          <el-button v-hasPermi="['iov:es:source:add']" type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd">新增来源</el-button>
        </el-col>
        <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="sourceList">
        <el-table-column v-if="columns[0].visible" label="来源标识" prop="sourceId" min-width="140" show-overflow-tooltip />
        <el-table-column v-if="columns[1].visible" label="来源名称" prop="sourceName" min-width="150" show-overflow-tooltip />
        <el-table-column v-if="columns[2].visible" label="来源类型" width="110" align="center">
          <template slot-scope="scope">
            <el-tag :type="tagOf(sourceTypeOptions, scope.row.sourceType)" size="mini">{{ labelOf(sourceTypeOptions, scope.row.sourceType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[3].visible" label="外部运营商标识" prop="externalOperatorId" min-width="140" show-overflow-tooltip />
        <el-table-column v-if="columns[4].visible" label="联系方式" prop="contact" width="140" />
        <el-table-column v-if="columns[5].visible" label="来源说明" prop="sourceDesc" min-width="180" show-overflow-tooltip />
        <el-table-column v-if="columns[6].visible" label="来源更新时间" width="160" align="center">
          <template slot-scope="scope">
            <span>{{ timeText(scope.row.lastSyncTime || scope.row.sourceUpdateTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" fixed="right" class-name="small-padding fixed-width">
          <template slot-scope="scope">
            <el-button v-hasPermi="['iov:es:source:edit']" type="text" size="mini" icon="el-icon-edit" @click="handleEdit(scope.row)">编辑</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />
    </div>

    <el-dialog :title="formTitle" :visible.sync="formOpen" width="640px" append-to-body :close-on-click-modal="false">
      <el-form ref="sourceForm" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="来源类型" prop="sourceType">
          <el-select v-model="form.sourceType" placeholder="请选择来源类型" style="width: 100%">
            <el-option v-for="item in sourceTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源标识" prop="sourceId">
          <el-input v-model="form.sourceId" placeholder="请输入来源业务标识（唯一）" maxlength="64" :disabled="!!form.id" />
        </el-form-item>
        <el-form-item label="来源名称" prop="sourceName">
          <el-input v-model="form.sourceName" placeholder="请输入来源/运营商名称" maxlength="128" />
        </el-form-item>
        <el-form-item label="外部运营商标识" prop="externalOperatorId">
          <el-input v-model="form.externalOperatorId" placeholder="第三方来源可填外部运营商标识" maxlength="64" />
        </el-form-item>
        <el-form-item label="联系方式" prop="contact">
          <el-input v-model="form.contact" placeholder="请输入联系方式" maxlength="64" />
        </el-form-item>
        <el-form-item label="来源说明" prop="sourceDesc">
          <el-input v-model="form.sourceDesc" type="textarea" :rows="3" placeholder="请输入来源说明（可选）" maxlength="255" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="submitting" @click="submitForm">确 定</el-button>
        <el-button @click="formOpen = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  SOURCE_TYPE_OPTIONS,
  optionLabel,
  optionTag,
  normalizeQuery,
  buildSourcePayload
} from '../esMeta'
import { listSource, addSource, updateSource } from '@/api/iov/es/source'

const COLUMN_DEFS = [
  { key: 0, label: '来源标识' },
  { key: 1, label: '来源名称' },
  { key: 2, label: '来源类型' },
  { key: 3, label: '外部运营商标识' },
  { key: 4, label: '联系方式' },
  { key: 5, label: '来源说明' },
  { key: 6, label: '来源更新时间' }
]

const emptyForm = () => ({
  id: undefined,
  sourceType: 'SELF_SIMULATED',
  sourceId: '',
  sourceName: '',
  sourceDesc: '',
  externalOperatorId: '',
  contact: ''
})

export default {
  name: 'IovEsSource',
  data() {
    return {
      columns: loadListColumns('IovEsSource', COLUMN_DEFS),
      showSearch: true,
      loading: false,
      total: 0,
      sourceList: [],
      sourceTypeOptions: SOURCE_TYPE_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        sourceType: undefined,
        sourceId: undefined,
        keyword: undefined
      },
      formOpen: false,
      formTitle: '',
      submitting: false,
      form: emptyForm(),
      rules: {
        sourceType: [{ required: true, message: '请选择来源类型', trigger: 'change' }],
        sourceId: [
          { required: true, message: '来源标识不能为空', trigger: 'blur' },
          { max: 64, message: '来源标识长度不能超过64', trigger: 'blur' }
        ],
        sourceName: [
          { required: true, message: '来源名称不能为空', trigger: 'blur' },
          { max: 128, message: '来源名称长度不能超过128', trigger: 'blur' }
        ]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    labelOf(options, value) {
      return optionLabel(options, value)
    },
    tagOf(options, value) {
      return optionTag(options, value)
    },
    timeText(value) {
      return this.parseTime(value) || '--'
    },
    getList() {
      this.loading = true
      listSource(normalizeQuery(this.queryParams)).then(response => {
        const data = (response && response.data) || {}
        this.sourceList = data.items || data.list || data.rows || []
        this.total = data.total || 0
      }).catch(() => {
        this.sourceList = []
        this.total = 0
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 20,
        sourceType: undefined,
        sourceId: undefined,
        keyword: undefined
      }
      this.handleQuery()
    },
    handleAdd() {
      this.form = emptyForm()
      this.formTitle = '新增来源'
      this.formOpen = true
      this.$nextTick(() => {
        if (this.$refs.sourceForm) {
          this.$refs.sourceForm.clearValidate()
        }
      })
    },
    handleEdit(row) {
      this.form = {
        id: row.id,
        sourceType: row.sourceType || '',
        sourceId: row.sourceId || '',
        sourceName: row.sourceName || '',
        sourceDesc: row.sourceDesc || '',
        externalOperatorId: row.externalOperatorId || '',
        contact: row.contact || ''
      }
      this.formTitle = '编辑来源'
      this.formOpen = true
      this.$nextTick(() => {
        if (this.$refs.sourceForm) {
          this.$refs.sourceForm.clearValidate()
        }
      })
    },
    submitForm() {
      this.$refs.sourceForm.validate(valid => {
        if (!valid) {
          return
        }
        const payload = buildSourcePayload(this.form)
        const request = this.form.id ? updateSource(payload) : addSource(payload)
        this.submitting = true
        request.then(() => {
          this.$modal.msgSuccess(this.form.id ? '来源修改成功' : '来源新增成功')
          this.formOpen = false
          this.getList()
        }).catch(() => {
          // 错误提示由 request 拦截器统一展示
        }).finally(() => {
          this.submitting = false
        })
      })
    }
  }
}
</script>
