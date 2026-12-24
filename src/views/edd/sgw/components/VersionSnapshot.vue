<template>
  <el-tabs v-model="activeTab" type="border-card">
    <el-tab-pane label="路由" name="routes">
      
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" />
    </el-row>

    <el-table :data="routes" max-height="420">
        <el-table-column label="编码" prop="routeCode" min-width="140" v-if="columns[0].visible" />
        <el-table-column label="名称" prop="routeName" min-width="140" v-if="columns[1].visible" />
        <el-table-column label="优先级" prop="priority" width="80" align="center" v-if="columns[2].visible" />
        <el-table-column label="状态" width="80" align="center" v-if="columns[3].visible" >
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="匹配路径" min-width="180" v-if="columns[4].visible" >
          <template slot-scope="scope">
            {{ (scope.row.match && scope.row.match.paths ? scope.row.match.paths : []).join(', ') }}
          </template>
        </el-table-column>
        <el-table-column label="方法" width="140" v-if="columns[5].visible" >
          <template slot-scope="scope">
            {{ (scope.row.match && scope.row.match.methods ? scope.row.match.methods : []).join(', ') }}
          </template>
        </el-table-column>
        <el-table-column label="目标" min-width="180" v-if="columns[6].visible" >
          <template slot-scope="scope">
            {{ targetLabel(scope.row.target) }}
          </template>
        </el-table-column>
        <el-table-column label="策略引用" min-width="180" v-if="columns[7].visible" >
          <template slot-scope="scope">
            <div>认证：{{ scope.row.authPolicyCode || '-' }}</div>
            <div>流量：{{ scope.row.trafficPolicyCode || '-' }}</div>
            <div>灰度：{{ scope.row.canaryPolicyCode || '-' }}</div>
          </template>
        </el-table-column>
      </el-table>
    </el-tab-pane>

    <el-tab-pane label="认证授权策略" name="auth">
      <el-row :gutter="10" class="mb8 list-toolbar">
        <right-toolbar :columns="columns2" />
      </el-row>
      <el-table :data="authPolicies" max-height="420">
        <el-table-column label="编码" prop="policyCode" min-width="140" v-if="columns2[0].visible" />
        <el-table-column label="名称" prop="policyName" min-width="140" v-if="columns2[1].visible" />
        <el-table-column label="访问模式" width="120" align="center" v-if="columns2[2].visible" >
          <template slot-scope="scope">{{ accessModeLabel(scope.row.accessMode) }}</template>
        </el-table-column>
        <el-table-column label="凭据要求" width="140" align="center" v-if="columns2[3].visible" >
          <template slot-scope="scope">{{ credentialRequirementLabel(scope.row.credentialRequirement) }}</template>
        </el-table-column>
        <el-table-column label="客户端类型" min-width="140" align="center" v-if="columns2[4].visible" >
          <template slot-scope="scope">{{ (scope.row.allowedClientTypes || []).join(', ') }}</template>
        </el-table-column>
        <el-table-column label="scope" min-width="160" v-if="columns2[5].visible" >
          <template slot-scope="scope">{{ (scope.row.requiredScopes || []).join(', ') }}</template>
        </el-table-column>
        <el-table-column label="权限点" min-width="160" v-if="columns2[6].visible" >
          <template slot-scope="scope">{{ (scope.row.requiredPermissions || []).join(', ') }}</template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center" v-if="columns2[7].visible" >
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-tab-pane>

    <el-tab-pane label="流量治理策略" name="traffic">
      <el-row :gutter="10" class="mb8 list-toolbar">
        <right-toolbar :columns="columns3" />
      </el-row>
      <el-table :data="trafficPolicies" max-height="420">
        <el-table-column label="编码" prop="policyCode" min-width="140" v-if="columns3[0].visible" />
        <el-table-column label="名称" prop="policyName" min-width="140" v-if="columns3[1].visible" />
        <el-table-column label="连接超时(ms)" prop="connectTimeoutMillis" width="120" align="center" v-if="columns3[2].visible" />
        <el-table-column label="响应超时(ms)" prop="responseTimeoutMillis" width="120" align="center" v-if="columns3[3].visible" />
        <el-table-column label="限流规则" width="100" align="center" v-if="columns3[4].visible" >
          <template slot-scope="scope">{{ (scope.row.rateLimits || []).length }}</template>
        </el-table-column>
        <el-table-column label="并发上限" prop="maxConcurrentRequests" width="100" align="center" v-if="columns3[5].visible" />
        <el-table-column label="熔断" width="90" align="center" v-if="columns3[6].visible" >
          <template slot-scope="scope">{{ scope.row.circuitBreaker ? '已配置' : '-' }}</template>
        </el-table-column>
        <el-table-column label="重试" width="90" align="center" v-if="columns3[7].visible" >
          <template slot-scope="scope">
            {{ scope.row.retry ? ('最多 ' + scope.row.retry.maxAttempts + ' 次') : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center" v-if="columns3[8].visible" >
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-tab-pane>

    <el-tab-pane label="灰度策略" name="canary">
      <el-row :gutter="10" class="mb8 list-toolbar">
        <right-toolbar :columns="columns4" />
      </el-row>
      <el-table :data="canaryPolicies" max-height="420">
        <el-table-column label="编码" prop="policyCode" min-width="140" v-if="columns4[0].visible" />
        <el-table-column label="名称" prop="policyName" min-width="140" v-if="columns4[1].visible" />
        <el-table-column label="稳定键" width="150" align="center" v-if="columns4[2].visible" >
          <template slot-scope="scope">{{ stableKeyLabel(scope.row.stableKey) }}</template>
        </el-table-column>
        <el-table-column label="规则数" width="90" align="center" v-if="columns4[3].visible" >
          <template slot-scope="scope">{{ (scope.row.rules || []).length }}</template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center" v-if="columns4[4].visible" >
          <template slot-scope="scope">
            <el-tag :type="scope.row.enabled ? 'success' : 'info'" size="mini">
              {{ scope.row.enabled ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-tab-pane>
  </el-tabs>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import { ACCESS_MODES, CREDENTIAL_REQUIREMENTS, STABLE_KEYS, labelOf } from '@/views/edd/sgw/sgw-options'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "编码" },
  { key: 1, label: "名称" },
  { key: 2, label: "优先级" },
  { key: 3, label: "状态" },
  { key: 4, label: "匹配路径" },
  { key: 5, label: "方法" },
  { key: 6, label: "目标" },
  { key: 7, label: "策略引用" }
];

// 列显隐定义（columns2，与表格列顺序一致）
const COLUMN_DEFS_2 = [
  { key: 0, label: "编码" },
  { key: 1, label: "名称" },
  { key: 2, label: "访问模式" },
  { key: 3, label: "凭据要求" },
  { key: 4, label: "客户端类型" },
  { key: 5, label: "scope" },
  { key: 6, label: "权限点" },
  { key: 7, label: "状态" }
];

// 列显隐定义（columns3，与表格列顺序一致）
const COLUMN_DEFS_3 = [
  { key: 0, label: "编码" },
  { key: 1, label: "名称" },
  { key: 2, label: "连接超时(ms)" },
  { key: 3, label: "响应超时(ms)" },
  { key: 4, label: "限流规则" },
  { key: 5, label: "并发上限" },
  { key: 6, label: "熔断" },
  { key: 7, label: "重试" },
  { key: 8, label: "状态" }
];

// 列显隐定义（columns4，与表格列顺序一致）
const COLUMN_DEFS_4 = [
  { key: 0, label: "编码" },
  { key: 1, label: "名称" },
  { key: 2, label: "稳定键" },
  { key: 3, label: "规则数" },
  { key: 4, label: "状态" }
];

export default {
  name: 'SgwVersionSnapshot',
  props: {
    snapshot: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns2: loadListColumns("SgwVersionSnapshot#columns2", COLUMN_DEFS_2),
      columns3: loadListColumns("SgwVersionSnapshot#columns3", COLUMN_DEFS_3),
      columns4: loadListColumns("SgwVersionSnapshot#columns4", COLUMN_DEFS_4),
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("SgwVersionSnapshot", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      activeTab: 'routes'
    }
  },
  computed: {
    routes() {
      return this.snapshot && Array.isArray(this.snapshot.routes) ? this.snapshot.routes : []
    },
    authPolicies() {
      return this.snapshot && Array.isArray(this.snapshot.authPolicies) ? this.snapshot.authPolicies : []
    },
    trafficPolicies() {
      return this.snapshot && Array.isArray(this.snapshot.trafficPolicies) ? this.snapshot.trafficPolicies : []
    },
    canaryPolicies() {
      return this.snapshot && Array.isArray(this.snapshot.canaryPolicies) ? this.snapshot.canaryPolicies : []
    }
  },
  methods: {
    targetLabel(target) {
      if (!target) {
        return '-'
      }
      if (target.type === 'SERVICE') {
        return 'SERVICE → ' + target.serviceId
      }
      return target.type + ' → ' + target.uri
    },
    accessModeLabel(mode) {
      return labelOf(ACCESS_MODES, mode)
    },
    credentialRequirementLabel(value) {
      return labelOf(CREDENTIAL_REQUIREMENTS, value || 'TOKEN')
    },
    stableKeyLabel(key) {
      return labelOf(STABLE_KEYS, key)
    }
  }
}
</script>
