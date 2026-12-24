<template>
  <el-drawer
    :title="drawerTitle"
    :visible.sync="innerVisible"
    size="820px"
    append-to-body
    @closed="reset"
  >
    <div class="push-status-body">
      <div class="push-status-summary">
        <span>账号ID：{{ targetId || '-' }}</span>
        <span>记录数：{{ rows.length }}</span>
        <span>已配置推送：{{ configured }}</span>
      </div>
      <div class="push-status-tip">仅展示脱敏后缀，不提供复制完整 token、编辑、清除或测试推送能力。</div>
      <el-alert
        v-if="error"
        :title="error"
        type="error"
        :closable="false"
        show-icon
      ></el-alert>
      <div v-else-if="placeholder" class="push-status-empty">{{ placeholder }}</div>
      
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="load" />
    </el-row>

    <el-table v-if="!error && !placeholder" v-loading="loading" :data="rows">
        <el-table-column label="设备ID" prop="deviceId" width="170" show-overflow-tooltip v-if="columns[0].visible" />
        <el-table-column label="客户端ID" prop="clientId" width="120" show-overflow-tooltip v-if="columns[1].visible" align="center" />
        <el-table-column label="类型" prop="clientType" width="80" align="center" v-if="columns[2].visible" />
        <el-table-column label="设备系统" prop="deviceOs" width="100" align="center" v-if="columns[3].visible" />
        <el-table-column label="设备状态" prop="deviceStatusText" width="90" align="center" v-if="columns[4].visible" />
        <el-table-column label="推送状态" prop="pushConfiguredText" width="100" align="center" v-if="columns[5].visible" >
          <template slot-scope="scope">
            <el-tag :type="pushConfiguredTagType(scope.row.pushConfigured)" size="mini">
              {{ scope.row.pushConfiguredText }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Token 后缀" prop="pushTokenSuffixText" width="110" align="center" v-if="columns[6].visible" />
        <el-table-column label="通道" prop="channelText" width="100" align="center" v-if="columns[7].visible" />
        <el-table-column label="appId" prop="appIdText" width="130" show-overflow-tooltip v-if="columns[8].visible" />
        <el-table-column label="最后上报" width="160" align="center" v-if="columns[9].visible" >
          <template slot-scope="scope">
            {{ scope.row.pushUpdatedTime ? parseTime(scope.row.pushUpdatedTime) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="最后登录" width="160" align="center" v-if="columns[10].visible" >
          <template slot-scope="scope">
            {{ scope.row.lastLoginTime ? parseTime(scope.row.lastLoginTime) : '-' }}
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-drawer>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
/**
 * 账号维度设备推送状态只读抽屉（SEC-CIAM-DSN-CR-008 D008-09，SEC-CIAM-DSN-CR-009 修订）。
 *
 * 按账号查询该账号下全部设备及推送状态（账号管理页入口）。
 * 设备维度因“一设备一当前账号且推送状态唯一”，已在设备管理页随列表内联展示，不再使用抽屉。
 * 任何情况下都不返回/展示完整 token，也不提供编辑、清除或测试推送能力。
 */
import { getDevicePushTargets } from "@/api/customer/account/device";
import {
  EMPTY_TEXT_ACCOUNT,
  configuredCount,
  normalizePushStatusRows,
  pushConfiguredTagType,
  pushStatusPlaceholder
} from "@/utils/customer/pushStatus";

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "设备ID" },
  { key: 1, label: "客户端ID" },
  { key: 2, label: "类型" },
  { key: 3, label: "设备系统" },
  { key: 4, label: "设备状态" },
  { key: 5, label: "推送状态" },
  { key: 6, label: "Token 后缀" },
  { key: 7, label: "通道" },
  { key: 8, label: "应用ID" },
  { key: 9, label: "最后上报" },
  { key: 10, label: "最后登录" }
];

export default {
  name: "PushStatusDrawer",
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    /** 账号业务唯一标识 */
    targetId: {
      type: String,
      default: ""
    }
  },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("PushStatusDrawer", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      loading: false,
      error: null,
      rows: [],
      configured: 0
    };
  },
  computed: {
    innerVisible: {
      get() {
        return this.visible;
      },
      set(value) {
        this.$emit("update:visible", value);
      }
    },
    drawerTitle() {
      return "账号设备推送状态（只读）";
    },
    placeholder() {
      return pushStatusPlaceholder(
        this.loading,
        this.error,
        this.rows.length,
        EMPTY_TEXT_ACCOUNT
      );
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.load();
      }
    },
    targetId() {
      if (this.visible) {
        this.load();
      }
    }
  },
  methods: {
    pushConfiguredTagType,
    load() {
      if (!this.targetId) {
        this.rows = [];
        this.configured = 0;
        this.error = null;
        return;
      }
      this.loading = true;
      this.error = null;
      getDevicePushTargets(this.targetId).then(response => {
        this.rows = normalizePushStatusRows(response && response.data);
        this.configured = configuredCount(this.rows);
      }).catch(error => {
        this.rows = [];
        this.configured = 0;
        this.error = (error && (error.msg || error.message)) || "推送状态接口异常，请稍后重试";
      }).finally(() => {
        this.loading = false;
      });
    },
    reset() {
      this.loading = false;
      this.error = null;
      this.rows = [];
      this.configured = 0;
    }
  }
};
</script>

<style scoped>
.push-status-body {
  padding: 16px 20px 24px;
}

.push-status-summary {
  display: flex;
  gap: 24px;
  font-size: 13px;
  color: #606266;
  margin-bottom: 12px;
}

.push-status-tip {
  font-size: 12px;
  color: #909399;
  margin-bottom: 16px;
}

.push-status-empty {
  padding: 32px 0;
  text-align: center;
  color: #909399;
  font-size: 13px;
}
</style>
