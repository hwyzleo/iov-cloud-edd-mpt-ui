<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch">
      <el-form-item label="订单号" prop="orderNo">
        <el-input
          v-model="queryParams.orderNo"
          placeholder="请输入订单号"
          clearable
          style="width: 150px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <!-- 后端按 created_at_business（下单时间）过滤 -->
      <el-form-item label="下单时间">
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
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="assignVehicleOrderList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="订单号" prop="orderNo" fixed="left" width="150" v-if="columns[0].visible" />
      <el-table-column label="订单状态" align="center" width="150" v-if="columns[1].visible" >
        <template slot-scope="scope">
          <el-tooltip :content="parseTime(scope.row.orderStateTime)" placement="top">
            <span>{{ getVehicleSaleOrderStateLabel(scope.row.orderState) }}</span>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="车型配置代码" align="center" v-if="columns[2].visible" >
        <template slot-scope="scope">
          {{ scope.row.modelConfigCode || scope.row.configurationCode || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="上牌城市" prop="licenseCity" width="150" v-if="columns[3].visible" />
      <el-table-column label="交付门店" prop="deliveryStoreName" width="180" v-if="columns[4].visible" />
      <el-table-column label="锁单时间" align="center" prop="lockTime" width="160" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.lockTime) || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="180" align="center" fixed="right" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleAssign(scope.row)"
            v-hasPermi="['completeVehicle:order:assignVehicle:assign']"
          >分配车辆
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

    <!-- 可分配车辆列表对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="1000px" append-to-body>
      <div class="dialog-body" style="max-height: 50vh; overflow-y: auto;">
        <el-table v-loading="loadingVehicle" :data="assignableVehicleList">
          <el-table-column label="车架号" prop="vin" />
          <el-table-column label="下线时间" align="center" prop="eolTime" width="160">
            <template slot-scope="scope">
              <span>{{ parseTime(scope.row.eolTime) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" align="center" width="150" class-name="small-padding fixed-width" fixed="right" >
            <template slot-scope="scope">
              <el-button
                size="mini"
                type="text"
                icon="el-icon-edit"
                @click="handleBinding(scope.row)"
                v-hasPermi="['completeVehicle:order:assignVehicle:assign']"
              >绑定车辆
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="cancel">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  bindingVehicle,
  listAssignableOrder
} from "@/api/otd/order/assignvehicle";
import {
  listAssignableVehicle
} from "@/api/vmd/vehicleInfo";
import { orderStateLabel } from "@/utils/otd/orderState";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "订单号" },
  { key: 1, label: "订单状态" },
  { key: 2, label: "车型配置代码" },
  { key: 3, label: "上牌城市" },
  { key: 4, label: "交付门店" },
  { key: 5, label: "锁单时间" }
];

export default {
  name: "AssignVehicle",
  dicts: ['iov_vehicle_sale_order_state'],
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("AssignVehicle", COLUMN_DEFS),
      // 遮罩层
      loading: true,
      // 遮罩层（可分配车辆）
      loadingVehicle: true,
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
      // 待分配车辆销售订单表格数据
      assignVehicleOrderList: [],
      // 可分配车辆表格数据
      assignableVehicleList: [],
      // 弹出层标题
      title: "",
      // 2级弹出层标题
      title2: "",
      // 是否显示弹出层
      open: false,
      // 日期范围
      dateRange: [],
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      // 查询参数（可分配车辆）
      queryVehicleParams: {
        pageNum: 1,
        pageSize: 10,
        modelConfigCode: undefined
      },
      // 表单参数
      form: {
        vin: undefined,
        orderNo: undefined
      },
      // 表单校验
      rules: {}
    };
  },
  created() {
    this.getList();
  },
  methods: {
    /** 查询可配车车辆销售订单列表 */
    getList() {
      this.loading = true;
      listAssignableOrder(this.addDateRange(this.queryParams, this.dateRange)).then(response => {
          this.assignVehicleOrderList = response.data.items;
          this.total = response.data.total;
          this.loading = false;
        }
      );
    },
    /** 获取车辆销售订单状态标签 */
    getVehicleSaleOrderStateLabel(vehicleSaleOrderState) {
      const dictList = (this.dict && this.dict.type && this.dict.type.iov_vehicle_sale_order_state) || [];
      return orderStateLabel(vehicleSaleOrderState, dictList);
    },
    /** 取消按钮 */
    cancel() {
      this.open = false;
      this.reset();
    },
    /** 表单重置 */
    reset() {
      this.form = {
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
    /** 分配车辆操作 */
    handleAssign(row) {
      this.form.orderNo = row.orderNo;
      // 按订单的车型配置筛选可分配车辆（VO 字段：modelConfigCode，回退 configurationCode）
      this.queryVehicleParams.modelConfigCode = row.modelConfigCode || row.configurationCode;
      this.loadingVehicle = true;
      listAssignableVehicle(this.queryVehicleParams).then(response => {
        this.assignableVehicleList = response.data.items;
        this.open = true;
        this.loadingVehicle = false;
      }).catch(() => {
        this.loadingVehicle = false;
      });
      this.title = "可分配车辆";
    },
    /** 绑定车辆操作 */
    handleBinding(row) {
      const orderNo = this.form.orderNo;
      this.$modal.confirm('是否确认绑定车辆"' + row.vin + '"到订单"' + orderNo + '"？').then(function () {
        return bindingVehicle(row.vin, orderNo);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("绑定成功");
        this.open = false;
      }).catch(() => {
      });
    }
  }
};
</script>
