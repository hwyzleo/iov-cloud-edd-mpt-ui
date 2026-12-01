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
        <span>{{ scopeLabel }}：{{ targetId || '-' }}</span>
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
      <el-table v-else v-loading="loading" :data="rows" size="small">
        <el-table-column label="设备ID" prop="deviceId" width="170" show-overflow-tooltip/>
        <el-table-column
          v-if="mode === 'device'"
          label="账号ID"
          prop="userId"
          width="170"
          show-overflow-tooltip
        />
        <el-table-column label="客户端ID" prop="clientId" width="120" show-overflow-tooltip/>
        <el-table-column label="类型" prop="clientType" width="80" align="center"/>
        <el-table-column label="设备系统" prop="deviceOs" width="100" align="center"/>
        <el-table-column label="设备状态" prop="deviceStatusText" width="90" align="center"/>
        <el-table-column label="推送状态" prop="pushConfiguredText" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="pushConfiguredTagType(scope.row.pushConfigured)" size="mini">
              {{ scope.row.pushConfiguredText }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Token 后缀" prop="pushTokenSuffixText" width="110" align="center"/>
        <el-table-column label="通道" prop="channelText" width="100" align="center"/>
        <el-table-column label="appId" prop="appIdText" width="130" show-overflow-tooltip/>
        <el-table-column label="最后上报" width="160" align="center">
          <template slot-scope="scope">
            {{ scope.row.pushUpdatedTime ? parseTime(scope.row.pushUpdatedTime) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="最后登录" width="160" align="center">
          <template slot-scope="scope">
            {{ scope.row.lastLoginTime ? parseTime(scope.row.lastLoginTime) : '-' }}
          </template>
        </el-table-column>
      </el-table>
    </div>
  </el-drawer>
</template>

<script>
/**
 * 设备推送状态只读抽屉（SEC-CIAM-DSN-CR-008 D008-09，SEC-CIAM-DSN-CR-009 双维度扩展）。
 *
 * 两种维度共用同一脱敏与空态规则：
 * - mode="account"：按账号查该账号下全部设备及推送状态（账号管理页入口）；
 * - mode="device"：按设备查当前归属账号及推送状态（设备管理页入口；设备表一行仅一个当前账号）。
 * 任何情况下都不返回/展示完整 token，也不提供编辑、清除或测试推送能力。
 */
import { getDevicePushStatus, getDevicePushTargets } from "@/api/customer/account/device";
import {
  EMPTY_TEXT_ACCOUNT,
  EMPTY_TEXT_DEVICE,
  configuredCount,
  normalizePushStatusRows,
  pushConfiguredTagType,
  pushStatusPlaceholder
} from "@/utils/customer/pushStatus";

export default {
  name: "PushStatusDrawer",
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    /** account：账号维度；device：设备维度 */
    mode: {
      type: String,
      default: "account"
    },
    /** mode=account 时为 userId；mode=device 时为 deviceId */
    targetId: {
      type: String,
      default: ""
    }
  },
  data() {
    return {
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
    isDeviceScope() {
      return this.mode === "device";
    },
    scopeLabel() {
      return this.isDeviceScope ? "设备ID" : "账号ID";
    },
    drawerTitle() {
      return this.isDeviceScope
        ? "设备当前账号与推送状态（只读）"
        : "账号设备推送状态（只读）";
    },
    placeholder() {
      return pushStatusPlaceholder(
        this.loading,
        this.error,
        this.rows.length,
        this.isDeviceScope ? EMPTY_TEXT_DEVICE : EMPTY_TEXT_ACCOUNT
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
      const request = this.isDeviceScope
        ? getDevicePushStatus(this.targetId)
        : getDevicePushTargets(this.targetId);
      request.then(response => {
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
