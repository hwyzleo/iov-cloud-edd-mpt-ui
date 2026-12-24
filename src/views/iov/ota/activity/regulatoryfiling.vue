<template>
  <div class="app-container">
    <el-page-header @back="goBack" content="监管备案管理"/>
    <el-divider/>
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" size="mini" icon="el-icon-plus"
          plain
          @click="handleAdd"
          v-hasPermi="['ota:fota:filing:add']"
        >新增
        </el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="备案类型" prop="filingType" width="180" align="center" v-if="columns[0].visible" >
        <template slot-scope="scope">
          <span v-if="scope.row.filingType === 'TYPE_APPROVAL'">型式批准相关备案</span>
          <span v-else-if="scope.row.filingType === 'REGULATORY'">一般软件更新备案</span>
          <span v-else>{{ scope.row.filingType }}</span>
        </template>
      </el-table-column>
      <el-table-column label="备案编号" prop="filingNo" width="160" v-if="columns[1].visible" />
      <el-table-column label="软件内容引用" prop="swContentRef" show-overflow-tooltip v-if="columns[2].visible" />
      <el-table-column label="ReleaseNote引用" prop="releaseNoteRef" show-overflow-tooltip v-if="columns[3].visible" />
      <el-table-column label="备案状态" prop="filingStatus" width="120" align="center" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <el-tag :type="scope.row.filingStatus === 'APPROVED' ? 'success' : (scope.row.filingStatus === 'PENDING' ? 'warning' : 'info')" size="small">
            {{ scope.row.filingStatus === 'APPROVED' ? '已批准' : (scope.row.filingStatus === 'PENDING' ? '待审批' : scope.row.filingStatus) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="200" class-name="small-padding fixed-width" fixed="right" >
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['ota:fota:filing:add']"
          >修改
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ota:fota:filing:remove']"
          >删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog :title="title" :visible.sync="open" width="600px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="140px">
        <el-form-item label="备案类型">
          <el-input :value="filingTypeLabel" disabled/>
        </el-form-item>
        <el-form-item label="备案编号" prop="filingNo">
          <el-input v-model="form.filingNo" placeholder="请输入备案编号"/>
        </el-form-item>
        <el-form-item label="软件内容引用" prop="swContentRef">
          <el-input v-model="form.swContentRef" type="textarea" placeholder="请输入软件内容引用"/>
        </el-form-item>
        <el-form-item label="ReleaseNote引用" prop="releaseNoteRef">
          <el-input v-model="form.releaseNoteRef" type="textarea" placeholder="请输入ReleaseNote引用"/>
        </el-form-item>
        <el-form-item label="备案状态" prop="filingStatus">
          <el-select v-model="form.filingStatus" placeholder="请选择备案状态" style="width: 100%">
            <el-option label="待审批" value="PENDING"/>
            <el-option label="已批准" value="APPROVED"/>
            <el-option label="已拒绝" value="REJECTED"/>
          </el-select>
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
import {
  listRegulatoryFiling,
  saveRegulatoryFiling,
  deleteRegulatoryFiling,
  getActivity
} from "@/api/iov/ota/activity";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "备案类型" },
  { key: 1, label: "备案编号" },
  { key: 2, label: "软件内容引用" },
  { key: 3, label: "ReleaseNote引用" },
  { key: 4, label: "备案状态" }
];

export default {
  name: "ActivityRegulatoryFiling",
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("ActivityRegulatoryFiling", COLUMN_DEFS),
      loading: true,
      list: [],
      showSearch: true,
      title: "",
      open: false,
      activityId: undefined,
      isTypeApprovalRelevant: false,
      form: {},
      rules: {
        filingNo: [
          { required: true, message: "备案编号不能为空", trigger: "blur" }
        ]
      }
    };
  },
  computed: {
    filingTypeLabel() {
      return this.isTypeApprovalRelevant ? '型式批准相关备案' : '一般软件更新备案';
    }
  },
  created() {
    this.activityId = this.$route.query.id;
    this.getActivityInfo();
    this.getList();
  },
  methods: {
    getActivityInfo() {
      getActivity(this.activityId).then(response => {
        this.isTypeApprovalRelevant = response.data.isTypeApprovalRelevant || false;
      });
    },
    getList() {
      this.loading = true;
      listRegulatoryFiling(this.activityId).then(response => {
        this.list = response.data;
        this.loading = false;
      });
    },
    goBack() {
      this.$router.back();
    },
    cancel() {
      this.open = false;
      this.reset();
    },
    reset() {
      this.form = {
        id: undefined,
        filingType: this.isTypeApprovalRelevant ? 'TYPE_APPROVAL' : 'REGULATORY',
        filingNo: undefined,
        swContentRef: undefined,
        releaseNoteRef: undefined,
        filingStatus: 'PENDING'
      };
      this.resetForm("form");
    },
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "新增监管备案";
    },
    handleUpdate(row) {
      this.reset();
      this.form = { ...row };
      this.open = true;
      this.title = "修改监管备案";
    },
    handleDelete(row) {
      this.$modal.confirm('是否确认删除该监管备案？').then(() => {
        return deleteRegulatoryFiling(this.activityId, row.id);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          saveRegulatoryFiling(this.activityId, this.form).then(response => {
            this.$modal.msgSuccess(this.form.id ? "修改成功" : "新增成功");
            this.open = false;
            this.getList();
          });
        }
      });
    }
  }
};
</script>
