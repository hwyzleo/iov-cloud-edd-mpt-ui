<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch">
      <el-form-item label="行驶证号" prop="vehicleRegistrationVehicle">
        <el-input
          v-model="queryParams.vehicleRegistrationVehicle"
          placeholder="请输入行驶证号"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="车牌" prop="licensePlate">
        <el-input
          v-model="queryParams.licensePlate"
          placeholder="请输入车牌"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="创建时间">
        <el-date-picker
          v-model="dateRange"
          style="width: 240px"
          value-format="yyyy-MM-dd"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        ></el-date-picker>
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
          v-hasPermi="['completeVehicle:transport:loadingVehicle:add']"
        >新增
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['completeVehicle:transport:loadingVehicle:edit']"
        >修改
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['completeVehicle:transport:loadingVehicle:remove']"
        >删除
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
          v-hasPermi="['completeVehicle:transport:loadingVehicle:export']"
        >导出
        </el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="loadingVehicleList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="承运商代码" prop="carrierCode" width="150" v-if="columns[0].visible" />
      <el-table-column label="车牌" prop="licensePlate" width="170" :show-overflow-tooltip="true" v-if="columns[1].visible" />
      <el-table-column label="车型" prop="vehicleType" width="150" v-if="columns[2].visible" />
      <el-table-column label="最大装载数" prop="maxLoadingCapacity" width="150" v-if="columns[3].visible" />
      <el-table-column label="行驶证号" prop="vehicleRegistrationNumber" width="170" v-if="columns[4].visible" />
      <el-table-column label="是否启用" align="center" width="100" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <el-switch
            v-model="scope.row.enable"
            :active-value="true"
            :inactive-value="false"
          ></el-switch>
        </template>
      </el-table-column>
      <el-table-column label="排序" prop="sort" align="center" width="60" v-if="columns[6].visible" />
      <el-table-column label="创建时间" align="center" prop="createTime" width="180" v-if="columns[7].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="200" class-name="small-padding fixed-width" fixed="right" >
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['completeVehicle:transport:loadingVehicle:edit']"
          >修改
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['completeVehicle:transport:loadingVehicle:remove']"
          >删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 添加或修改装载车对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="780px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="承运商" prop="carrierCode">
              <el-select
                v-model="form.carrierCode"
                placeholder="请选择承运商"
                filterable
                :disabled="form.id !== undefined"
                style="width: 100%"
              >
                <el-option
                  v-for="carrier in carrierOptions"
                  :key="carrier.code"
                  :label="carrier.name + '（' + carrier.code + '）'"
                  :value="carrier.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="车牌" prop="licensePlate">
              <el-input v-model="form.licensePlate" placeholder="请输入车牌"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="车型" prop="vehicleType">
              <el-select v-model="form.vehicleType" placeholder="请选择车型" style="width: 100%">
                <el-option label="C6（6 位车）" value="C6"/>
                <el-option label="C7（7 位车）" value="C7"/>
                <el-option label="C8（8 位车）" value="C8"/>
                <el-option label="RV（救援车）" value="RV"/>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="最大装载数" prop="maxLoadingCapacity">
              <el-input-number v-model="form.maxLoadingCapacity" controls-position="right" :min="1" style="width: 100%"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="行驶证号" prop="vehicleRegistrationNumber">
              <el-input v-model="form.vehicleRegistrationNumber" placeholder="请输入行驶证号"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-radio-group v-model="form.enable">
                <el-radio :label="true">启用</el-radio>
                <el-radio :label="false">停用</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" controls-position="right" :min="0" style="width: 100%"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="请输入内容"></el-input>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {addLoadingVehicle, delLoadingVehicle, getLoadingVehicle, listLoadingVehicle, updateLoadingVehicle} from "@/api/completevehicle/transport/loadingVehicle";
import {listAllCarrier} from "@/api/completevehicle/transport/carrier";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "承运商代码" },
  { key: 1, label: "车牌" },
  { key: 2, label: "车型" },
  { key: 3, label: "最大装载数" },
  { key: 4, label: "行驶证号" },
  { key: 5, label: "是否启用" },
  { key: 6, label: "排序" },
  { key: 7, label: "创建时间" }
];

export default {
  name: "LoadingVehicle",
  dicts: [],
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("LoadingVehicle", COLUMN_DEFS),
      // 遮罩层
      loading: true,
      // 选中数组
      ids: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 装载车表格数据
      loadingVehicleList: [],
      // 承运商下拉选项
      carrierOptions: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 日期范围
      dateRange: [],
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        carrierCode: [
          {required: true, message: "承运商代码不能为空", trigger: "blur"}
        ],
        licensePlate: [
          {required: true, message: "车牌不能为空", trigger: "blur"}
        ],
        vehicleType: [
          {required: true, message: "车型不能为空", trigger: "blur"}
        ],
        vehicleRegistrationNumber: [
          {required: true, message: "行驶证号不能为空", trigger: "blur"}
        ]
      },
    };
  },
  created() {
    this.getCarrierOptions();
    this.getList();
  },
  methods: {
    /** 查询承运商下拉选项 */
    getCarrierOptions() {
      listAllCarrier().then(response => {
        this.carrierOptions = response || [];
      });
    },
    /** 查询装载车列表 */
    getList() {
      this.loading = true;
      listLoadingVehicle(this.addDateRange(this.queryParams, this.dateRange)).then(response => {
          this.loadingVehicleList = response.data.items || [];
          this.total = response.data.total;
          this.loading = false;
        }
      );
    },
    /** 取消按钮 */
    cancel() {
      this.open = false;
      this.reset();
    },
    /** 表单重置 */
    reset() {
      this.form = {
        code: undefined,
        name: undefined,
        enable: true,
        sort: 99
      };
      this.resetForm("form");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.dateRange = [];
      this.resetForm("queryForm");
      this.handleQuery();
    },
    /** 多选框选中数据 */
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length != 1
      this.multiple = !selection.length
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加装载车";
      this.form = {
        enable: true,
        sort: 99
      };
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const loadingVehicleId = row.id || this.ids
      getLoadingVehicle(loadingVehicleId).then(response => {
        this.form = response.data;
        this.open = true;
      });
      this.title = "修改装载车";
    },
    /** 提交按钮 */
    submitForm: function () {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.id !== undefined) {
            updateLoadingVehicle(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addLoadingVehicle(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
            });
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const loadingVehicleIds = row.id || this.ids;
      this.$modal.confirm('是否确认删除装载车ID为"' + loadingVehicleIds + '"的数据项？').then(function () {
        return delLoadingVehicle(loadingVehicleIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('otd-tms/mpt/loadingVehicle/export', {
        ...this.queryParams
      }, `loading_vehicle_${new Date().getTime()}.xlsx`)
    }
  }
};
</script>
