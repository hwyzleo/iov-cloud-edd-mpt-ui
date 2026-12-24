<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch">
      <el-form-item label="设备ID" prop="deviceId">
        <el-input
          v-model="queryParams.deviceId"
          placeholder="请输入设备ID"
          clearable
          style="width: 200px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="账号ID" prop="userId">
        <el-input
          v-model="queryParams.userId"
          placeholder="请输入账号ID"
          clearable
          style="width: 200px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="客户端ID" prop="clientId">
        <el-input
          v-model="queryParams.clientId"
          placeholder="请输入客户端ID"
          clearable
          style="width: 200px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="设备名称" prop="deviceName">
        <el-input
          v-model="queryParams.deviceName"
          placeholder="请输入设备名称"
          clearable
          style="width: 150px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="设备系统" prop="deviceOs">
        <el-input
          v-model="queryParams.deviceOs"
          placeholder="请输入设备系统"
          clearable
          style="width: 150px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="设备状态" prop="deviceStatus">
        <el-select
          v-model="queryParams.deviceStatus"
          placeholder="请选择"
          clearable
          style="width: 120px"
        >
          <el-option
            v-for="dict in dict.type.device_status"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="是否可信" prop="trustedFlag">
        <el-select
          v-model="queryParams.trustedFlag"
          placeholder="请选择"
          clearable
          style="width: 120px"
        >
          <el-option label="是" :value="true"/>
          <el-option label="否" :value="false"/>
        </el-select>
      </el-form-item>
      <el-form-item label="语言" prop="language">
        <el-select
          v-model="queryParams.language"
          placeholder="请选择语言"
          clearable
          style="width: 150px"
        >
          <el-option label="简体中文" value="zh-Hans"/>
          <el-option label="英语" value="en"/>
        </el-select>
      </el-form-item>
      <el-form-item label="首次登录时间">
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
      <right-toolbar :showSearch.sync="showSearch" :columns="columns" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-alert
      v-if="pushStatusError"
      title="推送状态加载失败，推送相关列暂不可用"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom: 8px"
    ></el-alert>

    <el-table v-loading="loading" :data="deviceList">
      <el-table-column v-if="columns[0].visible" label="设备ID" prop="deviceId" width="170" show-overflow-tooltip>
        <template slot-scope="scope">
          <el-button type="text" icon="el-icon-document" style="padding: 0; margin-right: 5px;" @click="copyText(scope.row.deviceId)" title="复制"></el-button>
          <span>{{ scope.row.deviceId }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[1].visible" label="账号ID" prop="userId" width="170" show-overflow-tooltip>
        <template slot-scope="scope">
          <el-button type="text" icon="el-icon-document" style="padding: 0; margin-right: 5px;" @click="copyText(scope.row.userId)" title="复制"></el-button>
          <span>{{ scope.row.userId }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[2].visible" label="客户端ID" prop="clientId" width="120" show-overflow-tooltip align="center" />
      <el-table-column v-if="columns[3].visible" label="设备名称" prop="deviceName"/>
      <el-table-column v-if="columns[4].visible" label="设备系统" prop="deviceOs" width="80" align="center"/>
      <el-table-column v-if="columns[5].visible" label="设备状态" prop="deviceStatus" width="80" align="center" >
        <template slot-scope="scope">
          <el-tag :type="scope.row.deviceStatus === 1 ? 'success' : 'info'">
            {{ scope.row.deviceStatus === 1 ? '正常' : '异常' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[6].visible" label="是否可信" prop="trustedFlag" width="80" align="center">
        <template slot-scope="scope">
          <el-tag :type="scope.row.trustedFlag === 1 ? 'success' : 'info'">
            {{ scope.row.trustedFlag === 1 ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[7].visible" label="语言" prop="language" width="100" align="center">
        <template slot-scope="scope">
          <span>{{ scope.row.language === 'zh-Hans' ? '简体中文' : scope.row.language === 'en' ? '英语' : scope.row.language }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[8].visible" label="首次登录时间" align="center" prop="firstLoginTime" width="160">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.firstLoginTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="columns[9].visible" label="最后登录时间" align="center" prop="lastLoginTime" width="160">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.lastLoginTime) }}</span>
        </template>
      </el-table-column>
      <!-- 最近活跃（SEC-CIAM-DSN-CR-009 D009-04）：与最后登录独立，历史 NULL 显示占位符 -->
      <el-table-column v-if="columns[10].visible" label="最近活跃时间" align="center" prop="lastSeenTime" width="160">
        <template slot-scope="scope">
          <span>{{ lastSeenText(scope.row.lastSeenTime, parseTime) }}</span>
        </template>
      </el-table-column>
      <!-- 推送状态（SEC-CIAM-DSN-CR-009）：设备维度唯一，直接随设备列表展示，不再单独打开抽屉 -->
      <el-table-column v-if="hasPushPermission && columns[11].visible" label="推送状态" prop="pushConfigured" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="pushConfiguredTagType(scope.row.pushConfigured)" size="mini">
            {{ pushConfiguredLabel(scope.row.pushConfigured) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="hasPushPermission && columns[12].visible" label="Token 后缀" width="110" align="center">
        <template slot-scope="scope">
          {{ pushTokenSuffixText(scope.row.pushConfigured, scope.row.pushTokenSuffix) }}
        </template>
      </el-table-column>
      <el-table-column v-if="hasPushPermission && columns[13].visible" label="推送通道" width="100" align="center">
        <template slot-scope="scope">
          {{ pushChannelText(scope.row.pushConfigured, scope.row.channel) }}
        </template>
      </el-table-column>
      <el-table-column v-if="hasPushPermission && columns[14].visible" label="推送 appId" prop="appId" width="130" show-overflow-tooltip>
        <template slot-scope="scope">
          {{ pushAppIdText(scope.row.pushConfigured, scope.row.appId) }}
        </template>
      </el-table-column>
      <el-table-column v-if="hasPushPermission && columns[15].visible" label="最后上报" width="160" align="center">
        <template slot-scope="scope">
          {{ scope.row.pushUpdatedTime ? parseTime(scope.row.pushUpdatedTime) : '-' }}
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

  </div>
</template>

<script>
import { getDevicePushStatuses, listDevice, getDevice, getUserDevices } from "@/api/customer/account/device";
import { lastSeenText } from "@/utils/customer/deviceActivity";
import {
  pushAppIdText,
  pushChannelText,
  pushConfiguredLabel,
  pushConfiguredTagType,
  pushTokenSuffixText
} from "@/utils/customer/pushStatus";
import cache from "@/plugins/cache";

// 列显隐状态本地持久化键（仅保存 key + visible，不保存文案）
const COLUMN_CACHE_KEY = "mpt:customer:accountDevice:columns";

// 默认列定义（与列表列顺序一致；推送相关列另受权限点控制）
const DEFAULT_COLUMNS = [
  { key: 0, label: "设备ID", visible: true },
  { key: 1, label: "账号ID", visible: true },
  { key: 2, label: "客户端ID", visible: true },
  { key: 3, label: "设备名称", visible: true },
  { key: 4, label: "设备系统", visible: true },
  { key: 5, label: "设备状态", visible: true },
  { key: 6, label: "是否可信", visible: true },
  { key: 7, label: "语言", visible: true },
  { key: 8, label: "首次登录时间", visible: true },
  { key: 9, label: "最后登录时间", visible: true },
  { key: 10, label: "最近活跃时间", visible: true },
  { key: 11, label: "推送状态", visible: true },
  { key: 12, label: "Token 后缀", visible: false },
  { key: 13, label: "推送通道", visible: true },
  { key: 14, label: "推送 appId", visible: true },
  { key: 15, label: "最后上报", visible: true }
];

// 读取本地持久化的列显隐状态；无缓存/缓存异常时回退默认值
function loadColumns() {
  let saved = null;
  try {
    saved = cache.local.getJSON(COLUMN_CACHE_KEY);
  } catch (e) {
    saved = null;
  }
  return DEFAULT_COLUMNS.map(column => {
    const hit = Array.isArray(saved)
      ? saved.find(item => item && item.key === column.key)
      : null;
    return {
      ...column,
      visible: hit && typeof hit.visible === "boolean" ? hit.visible : column.visible
    };
  });
}

export default {
  name: "Device",
  dicts: [],
  data() {
    return {
      loading: true,
      showSearch: true,
      total: 0,
      deviceList: [],
      // 列信息（显隐列开关，状态本地持久化）
      columns: loadColumns(),
      pushStatusError: false,
      dateRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        deviceId: undefined,
        userId: undefined,
        clientId: undefined,
        deviceName: undefined,
        deviceOs: undefined,
        deviceStatus: undefined,
        trustedFlag: undefined,
        language: undefined
      }
    };
  },
  computed: {
    hasPushPermission() {
      return this.$auth.hasPermi("user:account:device:push:view");
    }
  },
  watch: {
    // 列显隐变化时持久化（RightToolbar 直接修改 columns 项，无需改公共组件）
    columns: {
      deep: true,
      handler(columns) {
        try {
          cache.local.setJSON(COLUMN_CACHE_KEY,
            columns.map(({ key, visible }) => ({ key, visible })));
        } catch (e) {
          // 存储不可用（隐私模式/配额满）时静默降级为仅会话内生效
        }
      }
    }
  },
  created() {
    this.getList();
  },
  methods: {
    lastSeenText,
    pushAppIdText,
    pushChannelText,
    pushConfiguredLabel,
    pushConfiguredTagType,
    pushTokenSuffixText,
    getList() {
      this.loading = true;
      const params = this.addDateRange(this.queryParams, this.dateRange);
      // 时间范围参数转换
      if (params.startTime) {
        params.startTime = params.startTime + ' 00:00:00';
      }
      if (params.endTime) {
        params.endTime = params.endTime + ' 23:59:59';
      }
      // 数值参数转换
      if (params.deviceStatus !== undefined && params.deviceStatus !== '') {
        params.deviceStatus = Number(params.deviceStatus);
      }
      if (params.trustedFlag !== undefined && params.trustedFlag !== '') {
        params.trustedFlag = Number(params.trustedFlag);
      }
      listDevice(params).then(response => {
        this.deviceList = response.data?.items || [];
        this.total = response.data?.total || 0;
        this.loading = false;
        this.loadPushStatus(this.deviceList);
      });
    },
    /**
     * 按当前页设备批量补齐推送状态（SEC-CIAM-DSN-CR-009：设备维度唯一，内联展示）。
     * 受 MPT 推送状态权限点控制；失败时置标记让相关列显式不可用，不伪装为“未配置”。
     */
    loadPushStatus(rows) {
      this.pushStatusError = false;
      if (!this.hasPushPermission || !Array.isArray(rows) || rows.length === 0) {
        return;
      }
      const deviceIds = rows.map(row => row.deviceId).filter(Boolean);
      if (deviceIds.length === 0) {
        return;
      }
      getDevicePushStatuses(deviceIds).then(response => {
        const list = Array.isArray(response && response.data) ? response.data : [];
        const statusMap = new Map(list.map(item => [item.deviceId, item]));
        this.deviceList = this.deviceList.map(row => {
          const status = statusMap.get(row.deviceId);
          return {
            ...row,
            pushConfigured: !!status && status.pushConfigured === true,
            pushTokenSuffix: status ? status.pushTokenSuffix : null,
            channel: status ? status.channel : null,
            appId: status ? status.appId : null,
            pushUpdatedTime: status ? status.pushUpdatedTime : null
          };
        });
      }).catch(() => {
        this.pushStatusError = true;
      });
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    // 复制文本
    copyText(text) {
      if (!text) return
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          this.$modal.msgSuccess('复制成功')
        }).catch(() => {
          this.$modal.msgError('复制失败')
        })
      } else {
        const input = document.createElement('input')
        input.value = text
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        this.$modal.msgSuccess('复制成功')
      }
    },
    resetQuery() {
      this.dateRange = [];
      this.resetForm("queryForm");
      this.handleQuery();
    },
  }
};
</script>

