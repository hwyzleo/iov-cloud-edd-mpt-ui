<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch">
      <el-form-item label="软件包名称" prop="packageName">
        <el-input
          v-model="queryParams.packageName"
          placeholder="请输入软件包名称"
          clearable
          style="width: 200px"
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
          v-hasPermi="['ota:fota:softwarePackage:add']"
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
          v-hasPermi="['ota:fota:softwarePackage:edit']"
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
          v-hasPermi="['ota:fota:softwarePackage:remove']"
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
          v-hasPermi="['ota:fota:softwarePackage:export']"
        >导出
        </el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="list" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="软件包名称" prop="packageName" min-width="200" fixed="left" v-if="columns[0].visible" />
      <el-table-column label="设备" prop="deviceCode" width="200" align="left" fixed="left" v-if="columns[1].visible" />
      <el-table-column label="软件包类型" prop="packageType" width="90" align="center" fixed="left" v-if="columns[2].visible" >
        <template slot-scope="scope">
          <span v-if="scope.row.packageType==='FULL'">全量</span>
          <span v-if="scope.row.packageType==='DELTA'">差分</span>
        </template>
      </el-table-column>
      <el-table-column label="软件包状态" prop="packageState" width="90" align="center" fixed="left" v-if="columns[3].visible" >
        <template slot-scope="scope">
          <el-tag :type="getPackageStateTagType(scope.row.packageState)">{{ getPackageStateLabel(scope.row.packageState) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="软件零件号" prop="softwarePn" width="120" align="center" v-if="columns[4].visible" />
      <el-table-column label="适配级别" prop="packageAdaptiveLevel" width="120" align="center" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <span v-if="scope.row.packageAdaptiveLevel === 1">基础版本及以下</span>
          <span v-else-if="scope.row.packageAdaptiveLevel === 2">基础版本及以上</span>
          <span v-else-if="scope.row.packageAdaptiveLevel === 3">与基础版本一致</span>
          <span v-else>未知</span>
        </template>
      </el-table-column>
      <el-table-column label="适配总成零件号" prop="adaptiveAssemblyPn" width="120" align="center" v-if="columns[6].visible" />
      <el-table-column label="是否OTA包" prop="ota" width="90" align="center" v-if="columns[7].visible" >
        <template slot-scope="scope">
          <span>{{ scope.row.ota ? '是' : '否' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="软件包来源" prop="packageSource" width="90" align="center" v-if="columns[8].visible" />
      <el-table-column label="发布时间" align="center" prop="releaseDate" width="120" v-if="columns[9].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.releaseDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="200" class-name="small-padding fixed-width" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['ota:fota:softwarePackage:edit']"
          >修改
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ota:fota:softwarePackage:remove']"
          >删除
          </el-button>
          <el-dropdown @command="(command) => handleStatusCommand(command, scope.row)" v-hasPermi="['ota:fota:softwarePackage:edit']">
            <el-button size="mini" type="text" icon="el-icon-d-arrow-right">更多</el-button>
            <el-dropdown-menu slot="dropdown">
              <el-dropdown-item command="deprecate" icon="el-icon-warning">停用</el-dropdown-item>
              <el-dropdown-item command="revoke" icon="el-icon-circle-close">吊销</el-dropdown-item>
              <el-dropdown-item command="retire" icon="el-icon-remove">退役</el-dropdown-item>
            </el-dropdown-menu>
          </el-dropdown>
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

    <!-- 添加或修改软件包信息对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="900px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="140px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="设备" prop="deviceCode">
              <el-select
                v-model="form.deviceCode"
                placeholder="设备"
                clearable
                @change="handleDeviceChange"
                style="width: 100%"
              >
                <el-option
                  v-for="device in this.deviceList"
                  :key="device.code"
                  :label="device.code + '(' + device.label + ')'"
                  :value="device.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="软件零件号" prop="softwarePn">
              <div style="display: flex; width: 100%;">
                <el-autocomplete
                  v-model="form.softwarePn"
                  :fetch-suggestions="querySoftwarePart"
                  placeholder="请输入软件零件号"
                  :disabled="form.deviceCode === undefined || form.deviceCode === ''"
                  :trigger-on-focus="false"
                  clearable
                  style="flex: 1;"
                >
                  <template #default="{ item }">
                    <div>{{ item.code }} - {{ item.name }}</div>
                  </template>
                </el-autocomplete>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="软件包来源" prop="packageSource">
              <el-select
                v-model="form.packageSource"
                placeholder="软件包来源"
                disabled
                style="width: 100%"
              >
                <el-option key="BOM" label="BOM" value="BOM" />
                <el-option key="OTA" label="OTA" value="OTA" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="软件包类型" prop="packageType">
              <el-select
                v-model="form.packageType"
                placeholder="软件包类型"
                clearable
                style="width: 100%"
              >
                <el-option key="FULL" label="全量" value="FULL" />
                <el-option key="DELTA" label="差分" value="DELTA" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="软件包名称" prop="packageName">
          <el-input v-model="form.packageName" placeholder="请输入软件包名称"/>
        </el-form-item>
        <el-form-item label="软件包代码" prop="packageCode">
          <el-input v-model="form.packageCode" placeholder="系统自动生成" readonly disabled/>
        </el-form-item>
        <el-form-item label="软件包URL" prop="packageCode">
          <el-input v-model="form.packageUrl" placeholder="请输入软件包URL"/>
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="软件包大小" prop="packageSize">
              <el-input-number v-model="form.packageSize" controls-position="right" :min="0"/>
              Byte
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="软件包MD5" prop="packageMd5">
              <el-input v-model="form.packageMd5" placeholder="请输入软件包MD5"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="软件包SHA256" prop="packageSha256">
          <el-input v-model="form.packageSha256" placeholder="请输入软件包SHA256"/>
        </el-form-item>
        <el-form-item label="软件包说明" prop="packageDesc">
          <el-input v-model="form.packageDesc" type="textarea" placeholder="请输入软件包说明"></el-input>
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="基础软件零件号" prop="baseSoftwarePn">
              <el-input v-model="form.baseSoftwarePn" :placeholder="form.packageType === 'DELTA' ? '差分包必填' : '请输入基础软件零件号'"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="软件包适配级别" prop="packageAdaptiveLevel">
              <el-select
                v-model="form.packageAdaptiveLevel"
                :placeholder="form.packageType === 'DELTA' ? '差分包必填' : '软件包适配级别'"
                clearable
                style="width: 100%"
              >
                <el-option :key="1" label="基础版本及以下" :value="1" />
                <el-option :key="2" label="基础版本及以上" :value="2" />
                <el-option :key="3" label="与基础版本一致" :value="3" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="适配总成零件号" prop="adaptiveAssemblyPn">
              <el-input v-model="form.adaptiveAssemblyPn" placeholder="请输入适配的总成零件号"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否是OTA包">
              <el-radio-group v-model="form.ota">
                <el-radio
                  :label="true"
                >是
                </el-radio>
                <el-radio
                  :label="false"
                >否
                </el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="发布日期" prop="releaseDate">
              <el-date-picker
                v-model="form.releaseDate"
                type="date"
                placeholder="请选择发布日期"
                value-format="timestamp"
                style="width: 100%"
              >
              </el-date-picker>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="预计升级时间" prop="estimatedInstallTime">
              <el-input-number v-model="form.estimatedInstallTime" controls-position="right" :min="0"/>
              分钟
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="form.description" type="textarea" placeholder="请输入内容"></el-input>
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
  listSoftwarePackage,
  getSoftwarePackage,
  addSoftwarePackage,
  updateSoftwarePackage,
  delSoftwarePackage,
  deprecateSoftwarePackage,
  revokeSoftwarePackage,
  retireSoftwarePackage
} from "@/api/iov/ota/softwarepackage";
import {
  listAllVehicleNode,
} from "@/api/mdm/vehicleNode";
import {
  listPart
} from "@/api/mdm/part";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "软件包名称" },
  { key: 1, label: "设备" },
  { key: 2, label: "软件包类型" },
  { key: 3, label: "软件包状态" },
  { key: 4, label: "软件零件号" },
  { key: 5, label: "适配级别" },
  { key: 6, label: "适配总成零件号" },
  { key: 7, label: "是否OTA包" },
  { key: 8, label: "软件包来源" },
  { key: 9, label: "发布时间" }
];

export default {
  name: "SoftwarePackage",
  dicts: [],
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("SoftwarePackage", COLUMN_DEFS),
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
      // 表格数据
      list: [],
      softwarePartList: [],
      deviceList: [],
      selectDevice: "",
      selectSoftwarePn: "",
      selectKey: 0,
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
        deviceCode: [
          {required: true, message: "设备不能为空", trigger: "blur"}
        ],
        softwarePn: [
          {required: true, message: "软件零件号不能为空", trigger: "blur"}
        ],
        packageName: [
          {required: true, message: "软件包名称不能为空", trigger: "blur"}
        ],
        packageType: [
          {required: true, message: "软件包类型不能为空", trigger: "blur"}
        ],
        packageSource: [
          {required: true, message: "软件包来源不能为空", trigger: "blur"}
        ],
        baseSoftwarePn: [],
        packageAdaptiveLevel: [],
        adaptiveAssemblyPn: [
          {required: true, message: "适配的总成零件号不能为空", trigger: "blur"}
        ],
        releaseDate: [
          {required: true, message: "发布日期不能为空", trigger: "blur"}
        ]
      },
    };
  },
  created() {
    this.getDeviceList();
    this.getList();
  },
  watch: {
    'form.packageType': {
      handler(newVal) {
        this.updateValidationRules(newVal);
      },
      immediate: false
    }
  },
  methods: {
    /** 根据软件包类型更新验证规则和默认值 */
    updateValidationRules(packageType) {
      if (packageType === 'DELTA') {
        this.rules.baseSoftwarePn = [
          {required: true, message: "基础软件零件号不能为空", trigger: "blur"}
        ];
        this.rules.packageAdaptiveLevel = [
          {required: true, message: "软件包适配级别不能为空", trigger: "blur"}
        ];
      } else {
        this.rules.baseSoftwarePn = [];
        this.rules.packageAdaptiveLevel = [];
        if (packageType === 'FULL' && !this.form.packageAdaptiveLevel) {
          this.form.packageAdaptiveLevel = 1;
        }
      }
      if (this.$refs.form) {
        this.$refs.form.clearValidate(['baseSoftwarePn', 'packageAdaptiveLevel']);
      }
    },
    /** 查询软件包列表 */
    getList() {
      this.loading = true;
      listSoftwarePackage(this.addDateRange(this.queryParams, this.dateRange)).then(response => {
          this.list = response.data.items;
          this.total = response.data.total;
          this.loading = false;
        }
      );
    },
    getDeviceList() {
      listAllVehicleNode().then(response => {
          this.deviceList = response.data.map(item => ({ code: item.nodeCode, label: item.name }));
        }
      );
    },
    querySoftwarePart(queryString, cb) {
      if (!this.selectDevice || !queryString) {
        cb([]);
        return;
      }
      listPart({
        vehicleNodeCode: this.selectDevice,
        keyword: queryString,
        isSoftware: true
      }).then(response => {
        if (response.data && response.data.rows && response.data.rows.length > 0) {
          const suggestions = response.data.rows.map(item => {
            return {
              value: item.code,
              ...item
            };
          });
          cb(suggestions);
        } else {
          cb([]);
        }
      }).catch(() => {
        cb([]);
      });
    },
    /** 取消按钮 */
    cancel() {
      this.open = false;
      this.reset();
    },
    /** 表单重置 */
    reset() {
      this.form = {
        softwarePartVersionId: undefined,
        packageCode: undefined,
        packageName: undefined,
        packageType: undefined,
        packageSize: undefined,
        packageMd5: undefined,
        packageSha256: undefined,
        packageDesc: undefined,
        packageSource: undefined,
        baseSoftwarePn: undefined,
        baseSoftwareVer: undefined,
        packageAdaptiveLevel: undefined,
        adaptiveSoftwarePn: undefined,
        publishDate: undefined,
        estimatedInstallTime: undefined,
        ota: undefined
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
      this.title = "添加软件包信息";
      this.form = {
        ota: true,
        packageSource: "OTA",
        packageAdaptiveLevel: 1
      };
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const softwarePackageId = row.id || this.ids
      getSoftwarePackage(softwarePackageId).then(response => {
        this.form = response.data;
        this.open = true;
      });
      this.title = "修改软件包信息";
    },
    handleDeviceChange(value) {
      if (value) {
        const selectedDevice = this.deviceList.find(device => device.code === value);
        if (selectedDevice) {
          this.selectDevice = selectedDevice.code
        }
      } else {
        this.selectDevice = '';
      }
    },
    /** 提交按钮 */
    submitForm: function () {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.packageType === 'FULL' && !this.form.packageAdaptiveLevel) {
            this.form.packageAdaptiveLevel = 1;
          }
          if (this.form.id !== undefined) {
            updateSoftwarePackage(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addSoftwarePackage(this.form).then(response => {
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
      const softwarePackageIds = row.id || this.ids;
      this.$modal.confirm('是否确认删除软件包ID为"' + softwarePackageIds + '"的数据项？').then(function () {
        return delSoftwarePackage(softwarePackageIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('/iov-ota/api/mpt/softwarePackage/v1/export', {
        ...this.queryParams
      }, `software_package_${new Date().getTime()}.xlsx`)
    },
    /** 获取软件包状态标签类型 */
    getPackageStateTagType(packageState) {
      const stateMap = {
        1: 'success',
        2: 'warning',
        3: 'danger',
        4: 'info'
      }
      return stateMap[packageState] || 'info'
    },
    /** 获取软件包状态文本 */
    getPackageStateLabel(packageState) {
      const stateMap = {
        1: '可用',
        2: '停用',
        3: '吊销',
        4: '退役'
      }
      return stateMap[packageState] || '未知'
    },
    /** 状态流转命令处理 */
    handleStatusCommand(command, row) {
      const softwarePackageId = row.id;
      const actions = {
        deprecate: { api: deprecateSoftwarePackage, msg: '停用' },
        revoke: { api: revokeSoftwarePackage, msg: '吊销' },
        retire: { api: retireSoftwarePackage, msg: '退役' }
      };
      const action = actions[command];
      if (!action) return;
      this.$modal.confirm('是否确认' + action.msg + '软件包ID为"' + softwarePackageId + '"的数据项？').then(function () {
        return action.api(softwarePackageId);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess(action.msg + "成功");
      }).catch(() => {});
    }
  }
};
</script>
