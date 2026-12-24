<template>
  <div class="app-container">
    <h4 class="form-header h4">{{ $t('ui.basic_information') }}</h4>
    <el-form ref="form" :model="form" label-width="80px" v-show="showSearch" >
      <el-row>
        <el-col :span="8" :offset="2">
          <el-form-item :label="$t('ui.nickname')" prop="nickName">
            <el-input v-model="form.nickName" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8" :offset="2">
          <el-form-item :label="$t('ui.login_account')" prop="userName">
            <el-input  v-model="form.userName" disabled />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <h4 class="form-header h4">角色信息</h4>
    
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" />
    </el-row>

    <el-table v-loading="loading" :row-key="getRowKey" @row-click="clickRow" ref="table" @selection-change="handleSelectionChange" :data="roles.slice((pageNum-1)*pageSize,pageNum*pageSize)">
      <el-table-column :label="$t('ui.no')" type="index" align="center">
        <template slot-scope="scope">
          <span>{{(pageNum - 1) * pageSize + scope.$index + 1}}</span>
        </template>
      </el-table-column>
      <el-table-column type="selection" :reserve-selection="true" width="55" align="center" ></el-table-column>
      <el-table-column :label="$t('ui.role_id')" align="center" prop="roleId" v-if="columns[0].visible" />
      <el-table-column :label="$t('ui.role_name')" align="center" prop="roleName" v-if="columns[1].visible" />
      <el-table-column :label="$t('ui.permission_key')" align="center" prop="roleKey" v-if="columns[2].visible" />
      <el-table-column :label="$t('ui.created_at')" align="center" prop="createTime" width="180" v-if="columns[3].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total>0" :total="total" :page.sync="pageNum" :limit.sync="pageSize" />

    <el-form label-width="100px">
      <el-form-item style="text-align: center;margin-left:-120px;margin-top:30px;">
        <el-button type="primary" @click="submitForm()">{{ $t('ui.submit') }}</el-button>
        <el-button @click="close()">{{ $t('ui.back') }}</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import { getAuthRole, updateAuthRole } from "@/api/system/user";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "角色编号" },
  { key: 1, label: "角色名称" },
  { key: 2, label: "权限字符" },
  { key: 3, label: "创建时间" }
];

export default {
  name: "AuthRole",
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("AuthRole", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
       // 遮罩层
      loading: true,
      // 分页信息
      total: 0,
      pageNum: 1,
      pageSize: 10,
      // 选中角色编号
      roleIds:[],
      // 角色信息
      roles: [],
      // 用户信息
      form: {}
    };
  },
  created() {
    const userId = this.$route.params && this.$route.params.userId;
    if (userId) {
      this.loading = true;
      getAuthRole(userId).then((response) => {
        this.form = response.user;
        this.roles = response.roles;
        this.total = this.roles.length;
        this.$nextTick(() => {
          this.roles.forEach((row) => {
            if (row.flag) {
              this.$refs.table.toggleRowSelection(row);
            }
          });
        });
        this.loading = false;
      });
    }
  },
  methods: {
    /** 单击选中行数据 */
    clickRow(row) {
      this.$refs.table.toggleRowSelection(row);
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.roleIds = selection.map((item) => item.roleId);
    },
    // 保存选中的数据编号
    getRowKey(row) {
      return row.roleId;
    },
    /** 提交按钮 */
    submitForm() {
      const userId = this.form.userId;
      const roleIds = this.roleIds.join(",");
      updateAuthRole({ userId: userId, roleIds: roleIds }).then((response) => {
        this.$modal.msgSuccess("授权成功");
        this.close();
      });
    },
    /** 关闭按钮 */
    close() {
      const obj = { path: "/system/user" };
      this.$tab.closeOpenPage(obj);
    },
  },
};
</script>