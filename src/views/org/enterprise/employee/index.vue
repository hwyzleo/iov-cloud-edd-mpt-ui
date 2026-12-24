<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="工号" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入工号"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="姓名" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入姓名"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input
          v-model="queryParams.phone"
          placeholder="请输入手机号"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="EIAM账号" prop="eiamAccount" label-width="120">
        <el-input
          v-model="queryParams.eiamAccount"
          placeholder="请输入EIAM账号"
          clearable
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="性别" prop="gender">
        <el-select v-model="queryParams.gender" placeholder="性别" clearable>
          <el-option label="未知" :value="0" />
          <el-option label="男" :value="1" />
          <el-option label="女" :value="2" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="enable">
        <el-select v-model="queryParams.enable" placeholder="状态" clearable>
          <el-option label="正常" :value="true" />
          <el-option label="停用" :value="false" />
        </el-select>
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
          v-hasPermi="['org:employee:add']"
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
          v-hasPermi="['org:employee:edit']"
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
          v-hasPermi="['org:employee:remove']"
        >删除</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="employeeList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="员工编号" align="center" prop="id" v-if="columns[0].visible" />
      <el-table-column label="工号" align="center" prop="code" v-if="columns[1].visible" />
      <el-table-column label="姓名" align="center" prop="name" v-if="columns[2].visible" />
      <el-table-column label="性别" align="center" prop="gender" v-if="columns[3].visible" >
        <template slot-scope="scope">
          <span v-if="scope.row.gender === 1">男</span>
          <span v-else-if="scope.row.gender === 2">女</span>
          <span v-else>未知</span>
        </template>
      </el-table-column>
      <el-table-column label="手机号" align="center" prop="phone" width="120" v-if="columns[4].visible" />
      <el-table-column label="邮箱" align="center" prop="email" :show-overflow-tooltip="true" v-if="columns[5].visible" />
      <el-table-column label="EIAM账号" align="center" prop="eiamAccount" :show-overflow-tooltip="true" v-if="columns[6].visible" />
      <el-table-column label="所属部门" align="center" prop="departmentNames" :show-overflow-tooltip="true" v-if="columns[7].visible" />
      <el-table-column label="岗位" align="center" prop="positionNames" :show-overflow-tooltip="true" v-if="columns[8].visible" />
      <el-table-column label="状态" align="center" prop="enable" v-if="columns[9].visible" >
        <template slot-scope="scope">
          <status-badge v-if="scope.row.enable" type="normal" text="正常" />
          <status-badge v-else type="offline" text="停用" :pulse="false" />
        </template>
      </el-table-column>
      <el-table-column label="创建时间" align="center" prop="createTime" width="180" v-if="columns[10].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" fixed="right" >
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['org:employee:edit']"
          >修改</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['org:employee:remove']"
          >删除</el-button>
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

    <el-dialog :title="title" :visible.sync="open" width="500px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="工号" prop="code">
          <el-input v-model="form.code" placeholder="请输入工号" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="性别">
          <el-select v-model="form.gender" placeholder="请选择性别">
            <el-option label="未知" :value="0" />
            <el-option label="男" :value="1" />
            <el-option label="女" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱" maxlength="50" />
        </el-form-item>
        <el-form-item label="EIAM账号" prop="eiamAccount">
          <el-input v-model="form.eiamAccount" placeholder="请输入EIAM账号" />
        </el-form-item>
        <el-form-item label="所属部门" prop="departmentIds">
          <el-select
            v-model="form.departmentIds"
            multiple
            collapse-tags
            placeholder="请选择所属部门"
            style="width: 100%"
          >
            <el-option
              v-for="item in deptOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位" prop="positionIds">
          <el-select
            v-model="form.positionIds"
            multiple
            collapse-tags
            placeholder="请选择岗位"
            style="width: 100%"
          >
            <el-option
              v-for="item in positionOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="状态" prop="enable">
          <el-switch v-model="form.enable"></el-switch>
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
import { listEmployee, getEmployee, delEmployee, addEmployee, updateEmployee } from "@/api/org/enterprise/employee";
import { getDeptTree } from "@/api/org/enterprise/department";
import { listPosition } from "@/api/org/enterprise/position";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "员工编号" },
  { key: 1, label: "工号" },
  { key: 2, label: "姓名" },
  { key: 3, label: "性别" },
  { key: 4, label: "手机号" },
  { key: 5, label: "邮箱" },
  { key: 6, label: "EIAM账号" },
  { key: 7, label: "所属部门" },
  { key: 8, label: "岗位" },
  { key: 9, label: "状态" },
  { key: 10, label: "创建时间" }
];

export default {
  name: "OrgEmployee",
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("OrgEmployee", COLUMN_DEFS),
      loading: true,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      employeeList: [],
      title: "",
      open: false,
      dateRange: [],
      deptOptions: [],
      positionOptions: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        code: undefined,
        name: undefined,
        phone: undefined,
        eiamAccount: undefined,
        gender: undefined,
        enable: undefined
      },
      form: {},
      rules: {
        code: [
          { required: true, message: "工号不能为空", trigger: "blur" }
        ],
        name: [
          { required: true, message: "姓名不能为空", trigger: "blur" }
        ],
        email: [
          {
            type: "email",
            message: "请输入正确的邮箱地址",
            trigger: ["blur", "change"]
          }
        ],
        phone: [
          {
            pattern: /^1[3|4|5|6|7|8|9][0-9]\d{8}$/,
            message: "请输入正确的手机号码",
            trigger: "blur"
          }
        ]
      }
    };
  },
  created() {
    this.getList();
    this.getDeptOptions();
    this.getPositionOptions();
  },
  methods: {
    getList() {
      this.loading = true;
      listEmployee(this.addDateRange(this.queryParams, this.dateRange)).then(response => {
        this.employeeList = response.data.items || [];
        this.total = response.data.total || 0;
        this.loading = false;
      }).catch(() => {
        this.loading = false;
      });
    },
    cancel() {
      this.open = false;
      this.reset();
    },
    reset() {
      this.form = {
        id: undefined,
        code: undefined,
        name: undefined,
        gender: 0,
        phone: undefined,
        email: undefined,
        eiamAccount: undefined,
        sort: 0,
        enable: true,
        departmentIds: [],
        positionIds: []
      };
      this.resetForm("form");
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.dateRange = [];
      this.resetForm("queryForm");
      this.handleQuery();
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length!=1
      this.multiple = !selection.length
    },
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加员工";
    },
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getEmployee(id).then(response => {
        this.form = response.data;
        this.form.departmentIds = response.data.departmentIds || [];
        this.form.positionIds = response.data.positionIds || [];
        this.open = true;
        this.title = "修改员工";
      });
    },
    submitForm: function() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.id != undefined) {
            updateEmployee(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addEmployee(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
            });
          }
        }
      });
    },
    handleDelete(row) {
      const ids = row.id || this.ids;
      this.$modal.confirm('是否确认删除员工编号为"' + ids + '"的数据项？').then(function() {
        return delEmployee(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    getDeptOptions() {
      getDeptTree().then(response => {
        this.deptOptions = this.flattenDeptTree(response.data || []);
      });
    },
    flattenDeptTree(tree) {
      let result = [];
      for (let node of tree) {
        result.push({ id: node.id, name: node.name });
        if (node.children && node.children.length > 0) {
          result = result.concat(this.flattenDeptTree(node.children));
        }
      }
      return result;
    },
    getPositionOptions() {
      listPosition({ pageNum: 1, pageSize: 1000 }).then(response => {
        this.positionOptions = response.data.items || [];
      });
    }
  }
};
</script>
