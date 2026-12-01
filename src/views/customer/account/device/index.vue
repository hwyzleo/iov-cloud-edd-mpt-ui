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
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="deviceList">
      <el-table-column label="设备ID" prop="deviceId" width="170" show-overflow-tooltip>
        <template slot-scope="scope">
          <el-button type="text" icon="el-icon-document" style="padding: 0; margin-right: 5px;" @click="copyText(scope.row.deviceId)" title="复制"></el-button>
          <span>{{ scope.row.deviceId }}</span>
        </template>
      </el-table-column>
      <el-table-column label="账号ID" prop="userId" width="170" show-overflow-tooltip>
        <template slot-scope="scope">
          <el-button type="text" icon="el-icon-document" style="padding: 0; margin-right: 5px;" @click="copyText(scope.row.userId)" title="复制"></el-button>
          <span>{{ scope.row.userId }}</span>
        </template>
      </el-table-column>
      <el-table-column label="客户端ID" prop="clientId"  width="120" show-overflow-tooltip/>
      <el-table-column label="设备名称" prop="deviceName"/>
      <el-table-column label="设备系统" prop="deviceOs" width="80" align="center"/>
      <el-table-column label="设备状态" prop="deviceStatus" width="80">
        <template slot-scope="scope">
          <el-tag :type="scope.row.deviceStatus === 1 ? 'success' : 'info'">
            {{ scope.row.deviceStatus === 1 ? '正常' : '异常' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="是否可信" prop="trustedFlag" width="80" align="center">
        <template slot-scope="scope">
          <el-tag :type="scope.row.trustedFlag === 1 ? 'success' : 'info'">
            {{ scope.row.trustedFlag === 1 ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="语言" prop="language" width="100" align="center">
        <template slot-scope="scope">
          <span>{{ scope.row.language === 'zh-Hans' ? '简体中文' : scope.row.language === 'en' ? '英语' : scope.row.language }}</span>
        </template>
      </el-table-column>
      <el-table-column label="首次登录时间" align="center" prop="firstLoginTime" width="160">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.firstLoginTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="最后登录时间" align="center" prop="lastLoginTime" width="160">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.lastLoginTime) }}</span>
        </template>
      </el-table-column>
      <!-- 最近活跃（SEC-CIAM-DSN-CR-009 D009-04）：与最后登录独立，历史 NULL 显示占位符 -->
      <el-table-column label="最近活跃时间" align="center" prop="lastSeenTime" width="160">
        <template slot-scope="scope">
          <span>{{ lastSeenText(scope.row.lastSeenTime, parseTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="120" fixed="right">
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['user:account:device:push:view']"
            type="text"
            size="mini"
            icon="el-icon-bell"
            @click="openPushStatus(scope.row)"
          >推送状态</el-button>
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

    <!-- 推送状态只读抽屉（SEC-CIAM-DSN-CR-008 D008-09） -->
    <el-drawer
      title="设备推送状态（只读）"
      :visible.sync="pushDrawer.visible"
      size="760px"
      append-to-body
      @closed="resetPushDrawer"
    >
      <div class="push-status-body">
        <div class="push-status-summary">
          <span>账号ID：{{ pushDrawer.userId || '-' }}</span>
          <span>设备数：{{ pushDrawer.rows.length }}</span>
          <span>已配置推送：{{ pushDrawer.configured }}</span>
        </div>
        <div class="push-status-tip">仅展示脱敏后缀，不提供复制完整 token、编辑、清除或测试推送能力。</div>
        <el-alert
          v-if="pushDrawer.error"
          :title="pushDrawer.error"
          type="error"
          :closable="false"
          show-icon
        ></el-alert>
        <div v-else-if="pushPlaceholder" class="push-status-empty">{{ pushPlaceholder }}</div>
        <el-table v-else v-loading="pushDrawer.loading" :data="pushDrawer.rows" size="small">
          <el-table-column label="设备ID" prop="deviceId" width="170" show-overflow-tooltip/>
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
  </div>
</template>

<script>
import { listDevice, getDevice, getUserDevices, getDevicePushTargets } from "@/api/customer/account/device";
import {
  normalizePushStatusRows,
  pushStatusPlaceholder,
  configuredCount,
  pushConfiguredTagType
} from "@/utils/customer/pushStatus";
import { lastSeenText } from "@/utils/customer/deviceActivity";

export default {
  name: "Device",
  dicts: [],
  data() {
    return {
      loading: true,
      showSearch: true,
      total: 0,
      deviceList: [],
      dateRange: [],
      pushDrawer: {
        visible: false,
        loading: false,
        error: null,
        userId: "",
        rows: [],
        configured: 0
      },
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
  created() {
    this.getList();
  },
  computed: {
    pushPlaceholder() {
      return pushStatusPlaceholder(
        this.pushDrawer.loading,
        this.pushDrawer.error,
        this.pushDrawer.rows.length
      );
    }
  },
  methods: {
    pushConfiguredTagType,
    lastSeenText,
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
    // ---- 推送状态（SEC-CIAM-DSN-CR-008 D008-09）----
    openPushStatus(row) {
      this.pushDrawer.visible = true;
      this.pushDrawer.userId = row.userId;
      this.loadPushStatus(row.userId);
    },
    loadPushStatus(userId) {
      this.pushDrawer.loading = true;
      this.pushDrawer.error = null;
      getDevicePushTargets(userId).then(response => {
        this.pushDrawer.rows = normalizePushStatusRows(response && response.data);
        this.pushDrawer.configured = configuredCount(this.pushDrawer.rows);
      }).catch(error => {
        this.pushDrawer.rows = [];
        this.pushDrawer.configured = 0;
        this.pushDrawer.error = (error && (error.msg || error.message)) || "推送状态接口异常，请稍后重试";
      }).finally(() => {
        this.pushDrawer.loading = false;
      });
    },
    resetPushDrawer() {
      this.pushDrawer = {
        visible: false,
        loading: false,
        error: null,
        userId: "",
        rows: [],
        configured: 0
      };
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
