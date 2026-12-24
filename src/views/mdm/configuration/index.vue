<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch">
      <el-form-item label="版本" prop="variantCode">
        <el-select v-model="queryParams.variantCode" placeholder="请选择版本" clearable filterable style="width: 200px">
          <el-option
            v-for="item in variantOptions"
            :key="item.code"
            :label="item.nameLocal + '(' + item.name + ')'"
            :value="item.code"
          />
        </el-select>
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
          plain
          @click="handleAdd"
          v-hasPermi="['mdm:configuration:add']"
        >新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['mdm:configuration:edit']"
        >修改</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['mdm:configuration:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="configurationList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="配置代码" prop="code" width="190" fixed="left" v-if="columns[0].visible" />
      <el-table-column label="配置名称" prop="name" min-width="250" v-if="columns[1].visible" />
      <el-table-column label="本地化名称" prop="nameLocal" min-width="250" v-if="columns[2].visible" />
      <el-table-column label="版本代码" prop="variantCode" width="120" align="center" v-if="columns[3].visible" />
      <el-table-column label="状态" align="center" width="80" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <el-tag :type="scope.row.status === 'ACTIVE' ? 'success' : scope.row.status === 'INACTIVE' ? 'info' : scope.row.status === 'DEPRECATED' ? 'danger' : 'warning'">
            {{ scope.row.status === 'ACTIVE' ? '启用' : scope.row.status === 'INACTIVE' ? '停用' : scope.row.status === 'DEPRECATED' ? '废弃' : '草稿' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="版本号" prop="version" width="60" align="center" v-if="columns[5].visible" />
      <el-table-column label="创建时间" align="center" width="140" v-if="columns[6].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="260" class-name="small-padding fixed-width" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['mdm:configuration:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-link"
            @click="handleManageOptionCodes(scope.row)"
            v-hasPermi="['mdm:configuration:edit']"
          >选项码</el-button>
          <el-button
            v-if="scope.row.status === 'ACTIVE'"
            size="mini"
            type="text"
            icon="el-icon-close"
            @click="handleDeactivate(scope.row)"
            v-hasPermi="['mdm:configuration:remove']"
          >停用</el-button>
          <el-button
            v-if="scope.row.status === 'DRAFT'"
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mdm:configuration:remove']"
          >删除</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-time"
            @click="handleHistory(scope.row)"
            v-hasPermi="['mdm:configuration:query']"
          >查看历史</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="queryParams.page"
      :limit.sync="queryParams.size"
      @pagination="getList"
    />

    <!-- 添加或修改配置对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="800px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="120px">
        <el-form-item v-if="form.id !== undefined" label="配置代码">
          <el-input v-model="form.code" disabled/>
        </el-form-item>
        <el-form-item label="配置名称" prop="name">
          <el-input v-model="form.name" type="textarea" placeholder="请输入配置名称"/>
        </el-form-item>
        <el-form-item label="本地化名称">
          <el-input v-model="form.nameLocal" type="textarea" placeholder="请输入本地化名称"/>
        </el-form-item>
        <el-form-item label="版本" prop="variantCode">
          <el-select v-model="form.variantCode" placeholder="请选择版本" clearable filterable style="width: 100%" :disabled="form.id !== undefined">
            <el-option
              v-for="item in variantOptions"
              :key="item.code"
              :label="item.nameLocal + '(' + item.name + ')'"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" placeholder="请输入描述"/>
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

    <!-- 选项码绑定管理对话框 -->
    <el-dialog
      :title="'选项码绑定 - ' + currentConfigurationCode"
      :visible.sync="bindingOpen"
      width="800px"
      append-to-body
    >
      <el-form :inline="true" size="small">
        <el-form-item label="选项族">
          <el-select
            v-model="bindForm.optionFamilyCode"
            placeholder="请选择选项族"
            clearable
            filterable
            style="width: 220px"
            @change="handleBindFamilyChange"
          >
            <el-option
              v-for="item in optionFamilyOptions"
              :key="item.code"
              :label="item.nameLocal + '(' + item.name + ')'"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="选项码">
          <el-select
            v-model="bindForm.optionCodeCode"
            placeholder="请选择选项码"
            clearable
            filterable
            style="width: 220px"
          >
            <el-option
              v-for="item in optionCodeOptionsForBind"
              :key="item.code"
              :label="item.nameLocal + '(' + item.name + ')'"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-plus" @click="handleBind">绑定</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="bindingLoading" :data="bindingList">
        <el-table-column label="选项码" prop="optionCodeCode" width="220"/>
        <el-table-column label="选项族" prop="optionFamilyCode" min-width="200"/>
        <el-table-column label="创建人" prop="createBy" width="80" align="center"/>
        <el-table-column label="创建时间" align="center" width="120">
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="80" fixed="right" >
          <template slot-scope="scope">
            <el-button
              size="mini"
              type="text"
              icon="el-icon-delete"
              @click="handleUnbind(scope.row)"
            >解绑</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div slot="footer" class="dialog-footer">
        <el-button @click="bindingOpen = false">关 闭</el-button>
      </div>
    </el-dialog>

    <history-snapshot
      v-model="historyVisible"
      :loading="historyLoading"
      :history-list="historyList"
      :fields="historyFields"
    >
      <template #detail-fields="{ data }">
        <el-form-item label="配置代码">{{ data.code }}</el-form-item>
        <el-form-item label="配置名称">{{ data.name }}</el-form-item>
        <el-form-item label="本地化名称">{{ data.nameLocal }}</el-form-item>
        <el-form-item label="版本代码">{{ data.variantCode }}</el-form-item>
        <el-form-item label="描述">{{ data.description }}</el-form-item>
        <el-form-item label="版本">{{ data.version }}</el-form-item>
        <el-form-item label="状态">{{ data.status === 'ACTIVE' ? '启用' : data.status === 'INACTIVE' ? '停用' : data.status }}</el-form-item>
        <el-form-item label="生效开始时间">{{ parseTime(data.effectiveFrom) }}</el-form-item>
        <el-form-item label="生效结束时间">{{ parseTime(data.effectiveTo) }}</el-form-item>
      </template>
    </history-snapshot>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listConfiguration,
  getConfiguration,
  addConfiguration,
  updateConfiguration,
  delConfiguration,
  deactivateConfiguration,
  listConfigurationHistory,
  bindConfigurationOptionCode,
  unbindConfigurationOptionCode,
  listConfigurationOptionCodes
} from "@/api/mdm/configuration";
import { listVariant } from "@/api/mdm/variant";
import { listOptionFamily } from "@/api/mdm/optionFamily";
import { listOptionCode } from "@/api/mdm/optionCode";
import HistorySnapshot from "@/components/HistorySnapshot/index.vue";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "配置代码" },
  { key: 1, label: "配置名称" },
  { key: 2, label: "本地化名称" },
  { key: 3, label: "版本代码" },
  { key: 4, label: "状态" },
  { key: 5, label: "版本号" },
  { key: 6, label: "创建时间" }
];

export default {
  name: "MdmConfiguration",
  components: {
    HistorySnapshot
  },
  dicts: [],
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("MdmConfiguration", COLUMN_DEFS),
      loading: true,
      ids: [],
      codes: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      configurationList: [],
      variantOptions: [],
      optionFamilyOptions: [],
      optionCodeOptionsForBind: [],
      title: "",
      open: false,
      effectiveDateRange: [],
      queryParams: {
        page: 1,
        size: 10,
        variantCode: undefined,
        includeInactive: false
      },
      form: {},
      historyVisible: false,
      historyLoading: false,
      historyList: [],
      historyFields: [
        { prop: 'code', label: '配置代码' },
        { prop: 'name', label: '配置名称' },
        { prop: 'nameLocal', label: '本地化名称' },
        { prop: 'variantCode', label: '版本代码' },
        { prop: 'description', label: '描述' },
        { prop: 'version', label: '版本' },
        { prop: 'status', label: '状态', type: 'status' },
        { prop: 'effectiveFrom', label: '生效开始时间', type: 'date' },
        { prop: 'effectiveTo', label: '生效结束时间', type: 'date' }
      ],
      historyCode: '',
      // 选项码绑定
      bindingOpen: false,
      bindingLoading: false,
      bindingList: [],
      currentConfigurationCode: '',
      bindForm: {
        optionFamilyCode: undefined,
        optionCodeCode: undefined
      },
      rules: {
        name: [
          { required: true, message: "配置名称不能为空", trigger: "blur" }
        ],
        variantCode: [
          { required: true, message: "版本不能为空", trigger: "change" }
        ]
      }
    };
  },
  created() {
    this.getList();
    this.getVariantOptions();
    this.getOptionFamilyOptions();
  },
  methods: {
    getList() {
      this.loading = true;
      listConfiguration(this.queryParams).then(response => {
        this.configurationList = response.data.rows;
        this.total = response.data.total;
        this.loading = false;
      });
    },
    getVariantOptions() {
      listVariant({ page: 1, size: 1000 }).then(response => {
        this.variantOptions = response.data.rows;
      });
    },
    getOptionFamilyOptions() {
      listOptionFamily({ page: 1, size: 1000 }).then(response => {
        this.optionFamilyOptions = response.data.rows;
      });
    },
    cancel() {
      this.open = false;
      this.reset();
    },
    reset() {
      this.form = {
        code: undefined,
        name: undefined,
        nameLocal: undefined,
        variantCode: undefined,
        description: undefined,
        effectiveFrom: undefined,
        effectiveTo: undefined
      };
      this.effectiveDateRange = [];
      this.resetForm("form");
    },
    handleQuery() {
      this.queryParams.page = 1;
      this.getList();
    },
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.includeInactive = false;
      this.handleQuery();
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id);
      this.codes = selection.map(item => item.code);
      this.single = selection.length !== 1;
      this.multiple = !selection.length;
    },
    handleEffectiveDateChange(val) {
      if (val) {
        this.form.effectiveFrom = val[0];
        this.form.effectiveTo = val[1];
      } else {
        this.form.effectiveFrom = undefined;
        this.form.effectiveTo = undefined;
      }
    },
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加配置";
    },
    handleUpdate(row) {
      this.reset();
      const code = row.code || this.codes[0];
      getConfiguration(code).then(response => {
        this.form = response.data;
        if (this.form.effectiveFrom && this.form.effectiveTo) {
          this.effectiveDateRange = [this.form.effectiveFrom, this.form.effectiveTo];
        }
        this.open = true;
        this.title = "修改配置";
      });
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.id !== undefined) {
            updateConfiguration(this.form.code, this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addConfiguration(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
            });
          }
        }
      });
    },
    handleDeactivate(row) {
      const code = row.code;
      this.$modal.confirm('是否确认停用配置"' + code + '"？').then(function() {
        return deactivateConfiguration(code, '');
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("停用成功");
      }).catch(() => {});
    },
    handleDelete(row) {
      // 行内删除：单条；工具栏批量删除：遍历所有勾选项
      const codes = (row && row.code) ? [row.code] : (this.codes || []);
      if (!codes.length) return;
      this.$modal.confirm('是否确认删除配置"' + codes.join('、') + '"？').then(() => {
        return Promise.all(codes.map(code => delConfiguration(code, '')));
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    handleHistory(row) {
      this.historyCode = row.code;
      this.historyVisible = true;
      this.loadHistory();
    },
    loadHistory() {
      this.historyLoading = true;
      listConfigurationHistory(this.historyCode).then(response => {
        this.historyList = response.data.rows;
        this.historyLoading = false;
      });
    },
    // 选项码绑定方法
    handleManageOptionCodes(row) {
      this.currentConfigurationCode = row.code;
      this.bindForm = { optionFamilyCode: undefined, optionCodeCode: undefined };
      this.optionCodeOptionsForBind = [];
      this.bindingOpen = true;
      this.loadBindings();
    },
    loadBindings() {
      this.bindingLoading = true;
      listConfigurationOptionCodes(this.currentConfigurationCode).then(response => {
        this.bindingList = response.data || [];
        this.bindingLoading = false;
      }).catch(() => {
        this.bindingLoading = false;
      });
    },
    handleBindFamilyChange(val) {
      this.bindForm.optionCodeCode = undefined;
      if (val) {
        listOptionCode({ page: 1, size: 1000, optionFamilyCode: val }).then(response => {
          this.optionCodeOptionsForBind = response.data.rows;
        });
      } else {
        this.optionCodeOptionsForBind = [];
      }
    },
    handleBind() {
      if (!this.bindForm.optionFamilyCode || !this.bindForm.optionCodeCode) {
        this.$modal.msgWarning("请同时选择选项族和选项码");
        return;
      }
      const data = {
        configurationCode: this.currentConfigurationCode,
        optionFamilyCode: this.bindForm.optionFamilyCode,
        optionCodeCode: this.bindForm.optionCodeCode,
        operator: ''
      };
      bindConfigurationOptionCode(this.currentConfigurationCode, data).then(() => {
        this.$modal.msgSuccess("绑定成功");
        this.bindForm.optionCodeCode = undefined;
        this.loadBindings();
      });
    },
    handleUnbind(row) {
      this.$modal.confirm('是否确认解绑选项码"' + row.optionCodeCode + '"？').then(() => {
        return unbindConfigurationOptionCode(this.currentConfigurationCode, row.optionCodeCode, '');
      }).then(() => {
        this.$modal.msgSuccess("解绑成功");
        this.loadBindings();
      }).catch(() => {});
    }
  }
};
</script>
