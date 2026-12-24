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
      <!-- 分配状态：未分配（默认）/ 已分配（CR-011 改派入口） -->
      <el-form-item label="分配状态" prop="hasDeliveryPerson">
        <el-select v-model="queryParams.hasDeliveryPerson" style="width: 120px">
          <el-option label="未分配" :value="false" />
          <el-option label="已分配" :value="true" />
        </el-select>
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

    <el-table v-loading="loading" :data="orderWithoutDeliveryPersonList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="订单号" prop="orderNo" fixed="left" width="180" v-if="columns[0].visible" />
      <el-table-column label="订单状态" align="center" width="180" v-if="columns[1].visible" >
        <template slot-scope="scope">
          <el-tooltip :content="parseTime(scope.row.orderStateTime)" placement="top">
            <span>{{ getVehicleSaleOrderStateLabel(scope.row.orderState) }}</span>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="车型配置代码" align="center" width="200" v-if="columns[2].visible" >
        <template slot-scope="scope">
          {{ scope.row.modelConfigCode || scope.row.configurationCode || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="上牌城市" prop="licenseCity" width="150" v-if="columns[3].visible" />
      <el-table-column label="交付门店" prop="deliveryStoreName" width="220" v-if="columns[4].visible" />
      <el-table-column label="交付人员" align="center" width="150" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <span>{{ scope.row.deliveryPersonName || scope.row.deliveryPersonId || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="预约时间" align="center" width="170" v-if="columns[6].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.appointmentTime) || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="预约状态" align="center" width="110" v-if="columns[7].visible" >
        <template slot-scope="scope">
          <el-tag v-if="scope.row.appointmentStatus" size="mini" type="success">
            {{ appointmentStatusLabel(scope.row.appointmentStatus) }}
          </el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="锁单时间" align="center" prop="lockTime" width="170" v-if="columns[8].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.lockTime) || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" align="center" fixed="right" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleAssign(scope.row)"
            v-hasPermi="['completeVehicle:order:assignDeliveryPerson:assign']"
          >{{ queryParams.hasDeliveryPerson ? '改派交付人员' : '分配交付人员' }}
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

    <!-- 交付中心员工列表对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="1000px" append-to-body>
      <div class="dialog-body" style="max-height: 50vh; overflow-y: auto;">
        <el-table v-loading="loadingDeliveryCenterStaff" :data="deliveryCenterStaffList">
          <el-table-column label="工号" prop="employeeCode" />
          <el-table-column label="员工姓名" prop="employeeName" />
          <el-table-column label="手机号码" prop="phone" />
          <el-table-column label="未交付订单数" align="center" prop="notDeliveryOrderCount" />
          <el-table-column label="操作" align="center" width="150" class-name="small-padding fixed-width" fixed="right" >
            <template slot-scope="scope">
              <el-button
                size="mini"
                type="text"
                icon="el-icon-edit"
                @click="handleBinding(scope.row)"
                v-hasPermi="['completeVehicle:order:assignDeliveryPerson:assign']"
              >绑定交付人员
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <pagination
        v-show="staffTotal>0"
        :total="staffTotal"
        :page.sync="queryDealershipStaffParams.pageNum"
        :limit.sync="queryDealershipStaffParams.pageSize"
        @pagination="getStaffList"
      />
      <div slot="footer" class="dialog-footer">
        <el-button @click="cancel">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  bindingDeliveryPerson,
  listOrderWithoutDeliveryPerson,
  listDeliveryCenterStaff
} from "@/api/otd/order/assigndeliveryperson";
import { orderStateLabel } from "@/utils/otd/orderState";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "订单号" },
  { key: 1, label: "订单状态" },
  { key: 2, label: "车型配置代码" },
  { key: 3, label: "上牌城市" },
  { key: 4, label: "交付门店" },
  { key: 5, label: "交付人员" },
  { key: 6, label: "预约时间" },
  { key: 7, label: "预约状态" },
  { key: 8, label: "锁单时间" }
];

export default {
  name: "AssignDeliveryPerson",
  dicts: ['iov_vehicle_sale_order_state'],
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("AssignDeliveryPerson", COLUMN_DEFS),
      // 遮罩层
      loading: true,
      // 遮罩层（交付中心员工）
      loadingDeliveryCenterStaff: true,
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
      // 没有交付人员车辆销售订单表格数据
      orderWithoutDeliveryPersonList: [],
      // 交付中心员工表格数据
      deliveryCenterStaffList: [],
      // 交付中心员工总条数（后端组织服务远程分页）
      staffTotal: 0,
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
        pageSize: 10,
        // false 未分配（默认，与后端缺省行为一致）/ true 已分配（改派）
        hasDeliveryPerson: false
      },
      // 查询参数（可分配交付人员）
      queryDealershipStaffParams: {
        pageNum: 1,
        pageSize: 10,
        dealershipCode: undefined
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
    /** 查询交付人员分配列表（未分配/已分配由 hasDeliveryPerson 控制） */
    getList() {
      this.loading = true;
      listOrderWithoutDeliveryPerson(this.addDateRange(this.queryParams, this.dateRange)).then(response => {
          this.orderWithoutDeliveryPersonList = response.data.items;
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
      // 重置回默认的未分配视图（保持后端缺省行为）
      this.queryParams.hasDeliveryPerson = false;
      this.handleQuery();
    },
    /** 多选框选中数据 */
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length != 1
      this.multiple = !selection.length
    },
    /** 分配交付人员操作 */
    handleAssign(row) {
      this.form.orderNo = row.orderNo;
      // 交付中心/门店编码：后端字段为 deliveryStoreCode
      this.queryDealershipStaffParams.dealershipCode = row.deliveryStoreCode;
      this.queryDealershipStaffParams.pageNum = 1;
      this.title = "交付门店-" + (row.deliveryStoreName || row.deliveryStoreCode || '') + " 员工";
      this.open = true;
      this.getStaffList();
    },
    /** 查询交付中心员工（后端远程分页，pageNum/pageSize 为独立 query 参数） */
    getStaffList() {
      this.loadingDeliveryCenterStaff = true;
      listDeliveryCenterStaff(this.queryDealershipStaffParams)
        .then(response => {
          this.deliveryCenterStaffList = response.data.items || [];
          this.staffTotal = response.data.total || 0;
        })
        .catch(() => {})
        .then(() => {
          this.loadingDeliveryCenterStaff = false;
        });
    },
    /** 交付预约状态标签（镜像后端 DeliveryAppointmentStatus） */
    appointmentStatusLabel(status) {
      const map = { booked: '已预约', completed: '已完成', cancelled: '已取消' };
      return map[status] || status;
    },
    /** 绑定交付人员操作 */
    handleBinding(row) {
      const orderNo = this.form.orderNo;
      this.$modal.confirm('是否确认绑定交付人员"' + row.employeeName + '"到订单"' + orderNo + '"？').then(function () {
        return bindingDeliveryPerson(row.employeeId, row.employeeName, orderNo);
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
