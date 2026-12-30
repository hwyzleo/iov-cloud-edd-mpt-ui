<template>
  <div v-hasPermi="['mkt:cms:appVersion:list']" class="app-container app-version-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">App版本管理</h2>
        <div class="page-subtitle">
          维护手机端 App 版本、渠道可下载确认、发布/停用与更新策略，并查看只读操作记录；首版平台/渠道由元数据驱动。
        </div>
      </div>
      <div class="page-header-tags">
        <el-tag v-if="metadataLoaded" size="mini" type="info">元数据已加载</el-tag>
        <el-tag v-else size="mini" type="warning">元数据未加载（使用默认配置）</el-tag>
      </div>
    </div>

    <el-alert
      v-if="metadataFallback"
      type="warning"
      :closable="false"
      show-icon
      class="mb8"
      title="App 版本元数据获取失败，已按契约默认值安全回退（IOS / App Store）；保存仍以服务端校验为准。"
    />

    <el-form
      v-show="activeTab !== 'logs' && showSearch"
      :inline="true"
      size="small"
      :model="versionQuery"
      class="filter-form"
    >
      <el-form-item label="平台">
        <el-select v-model="platform" placeholder="请选择平台" @change="handlePlatformChange">
          <el-option
            v-for="item in platformOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="渠道">
        <el-select v-model="channel" placeholder="请选择渠道" @change="handleChannelChange">
          <el-option
            v-for="item in channelOptions"
            :key="item.platform + ':' + item.code"
            :label="item.label"
            :value="item.code"
          />
        </el-select>
        <span v-if="!channelValid" class="inline-error">请选择当前平台允许的渠道</span>
      </el-form-item>
      <template v-if="activeTab === 'versions'">
        <el-form-item label="状态">
          <el-select v-model="versionQuery.status" placeholder="全部" clearable @change="handleQuery">
            <el-option label="全部" value="" />
            <el-option
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="关键字">
          <el-input
            v-model="versionQuery.keyword"
            clearable
            maxlength="64"
            placeholder="版本号/构建号"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
      </template>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" :disabled="!filterReady" @click="handleQuery">查询</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <el-tab-pane label="版本列表" name="versions">
        <el-row :gutter="10" class="mb8 list-toolbar">
          <el-col :span="1.5">
            <el-button
              v-hasPermi="['mkt:cms:appVersion:add']"
              type="primary"
              plain
              icon="el-icon-plus"
              size="mini"
              @click="handleAdd"
            >新增版本</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button
              type="default"
              icon="el-icon-refresh"
              size="mini"
              @click="getVersionList"
            >刷新</el-button>
          </el-col>
          <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="handleQuery" />
        </el-row>

        <el-alert
          v-if="versionError"
          type="error"
          :closable="false"
          show-icon
          :title="versionError"
        />
        <div v-if="versionError" class="block-actions">
          <el-button size="mini" type="primary" plain icon="el-icon-refresh" @click="getVersionList">重试</el-button>
        </div>

        <template v-else>
          <el-table v-loading="versionLoading" :data="versionList" empty-text="暂无版本数据">
            <el-table-column
              v-if="columns[0].visible"
              prop="versionName"
              label="版本号"
              width="120"
              align="center"
            />
            <el-table-column
              v-if="columns[1].visible"
              prop="buildNumber"
              label="构建号"
              width="120"
              align="center"
              show-overflow-tooltip
            />
            <el-table-column v-if="columns[2].visible" label="平台" width="90" align="center">
              <template slot-scope="scope">{{ platformLabel(scope.row.platform, metadata) }}</template>
            </el-table-column>
            <el-table-column v-if="columns[3].visible" label="渠道" width="120" align="center">
              <template slot-scope="scope">
                {{ channelLabel(scope.row.channel, scope.row.platform, metadata) }}
              </template>
            </el-table-column>
            <el-table-column v-if="columns[4].visible" label="更新类型" width="110" align="center">
              <template slot-scope="scope">
                <el-tag :type="updateTypeTagType(scope.row.updateType)" size="mini">
                  {{ updateTypeLabel(scope.row.updateType) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column v-if="columns[5].visible" label="渠道确认" width="150" align="center">
              <template slot-scope="scope">
                <el-tooltip
                  :disabled="!scope.row.channelConfirmed"
                  :content="channelConfirmTooltip(scope.row)"
                  placement="top"
                >
                  <el-tag :type="scope.row.channelConfirmed ? 'success' : 'info'" size="mini">
                    {{ scope.row.channelConfirmed ? '已确认' : '未确认' }}
                  </el-tag>
                </el-tooltip>
              </template>
            </el-table-column>
            <el-table-column v-if="columns[6].visible" label="状态" width="100" align="center">
              <template slot-scope="scope">
                <el-tag :type="statusTagType(scope.row.status)" size="mini">
                  {{ statusLabel(scope.row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column v-if="columns[7].visible" label="发布时间" width="170" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.publishedAt) }}</template>
            </el-table-column>
            <el-table-column v-if="columns[8].visible" label="停用时间" width="170" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.disabledAt) }}</template>
            </el-table-column>
            <el-table-column
              label="操作"
              width="340"
              fixed="right"
              align="center"
              class-name="small-padding fixed-width"
            >
              <template slot-scope="scope">
                <el-button
                  v-hasPermi="['mkt:cms:appVersion:query']"
                  type="text"
                  size="mini"
                  @click="handleView(scope.row)"
                >详情</el-button>
                <el-button
                  v-hasPermi="['mkt:cms:appVersion:edit']"
                  type="text"
                  size="mini"
                  @click="handleEdit(scope.row)"
                >编辑</el-button>
                <el-tooltip
                  :disabled="!confirmChannelTooltip(scope.row)"
                  :content="confirmChannelTooltip(scope.row)"
                  placement="top"
                >
                  <span class="action-btn-wrap">
                    <el-button
                      v-hasPermi="['mkt:cms:appVersion:edit']"
                      type="text"
                      size="mini"
                      :disabled="!rowActions(scope.row).confirmChannel"
                      @click="handleConfirmChannel(scope.row)"
                    >确认渠道</el-button>
                  </span>
                </el-tooltip>
                <el-tooltip
                  :disabled="!publishTooltip(scope.row)"
                  :content="publishTooltip(scope.row)"
                  placement="top"
                >
                  <span class="action-btn-wrap">
                    <el-button
                      v-hasPermi="['mkt:cms:appVersion:publish']"
                      type="text"
                      size="mini"
                      :disabled="!rowActions(scope.row).publish"
                      @click="handlePublish(scope.row)"
                    >发布</el-button>
                  </span>
                </el-tooltip>
                <el-tooltip
                  :disabled="!disableTooltip(scope.row)"
                  :content="disableTooltip(scope.row)"
                  placement="top"
                >
                  <span class="action-btn-wrap">
                    <el-button
                      v-hasPermi="['mkt:cms:appVersion:disable']"
                      type="text"
                      size="mini"
                      :disabled="!rowActions(scope.row).disable"
                      @click="handleDisable(scope.row)"
                    >停用</el-button>
                  </span>
                </el-tooltip>
                <el-button
                  v-hasPermi="['mkt:cms:appVersion:history']"
                  type="text"
                  size="mini"
                  @click="handleHistory(scope.row)"
                >历史</el-button>
              </template>
            </el-table-column>
          </el-table>

          <pagination
            v-show="versionTotal > 0"
            :total="versionTotal"
            :page.sync="versionQuery.pageNum"
            :limit.sync="versionQuery.pageSize"
            @pagination="getVersionList"
          />
        </template>
      </el-tab-pane>

      <el-tab-pane label="更新策略" name="policy">
        <policy-panel
          v-if="metadataReady"
          ref="policyPanel"
          :platform="platform"
          :channel="channel"
          :metadata="metadata"
          @policy-change="handlePolicyChange"
          @saved="handlePolicySaved"
        />
      </el-tab-pane>

      <el-tab-pane v-if="canViewHistory" label="操作记录" name="logs">
        <operation-log-panel
          v-if="activeTab === 'logs'"
          :preset="logPreset"
          :preset-key="logPresetKey"
        />
      </el-tab-pane>
    </el-tabs>

    <version-form-dialog
      :visible.sync="formVisible"
      :mode="formMode"
      :metadata="metadata"
      :version="currentVersion"
      @success="handleVersionSaved"
      @refresh="handleDialogRefresh"
    />

    <version-detail-drawer
      ref="detailDrawer"
      :visible.sync="detailVisible"
      :version-id="detailVersionId"
      :metadata="metadata"
      @refresh="getVersionList"
    />

    <confirm-channel-dialog
      :visible.sync="confirmVisible"
      :version="confirmTarget"
      @success="handleActionSuccess"
      @refresh="handleDialogRefresh"
    />

    <publish-dialog
      :visible.sync="publishVisible"
      :version="publishTarget"
      :policy-active="currentPolicyActive"
      @success="handleActionSuccess"
      @refresh="handleDialogRefresh"
    />

    <disable-dialog
      :visible.sync="disableVisible"
      :version="disableTarget"
      @success="handleActionSuccess"
      @refresh="handleDialogRefresh"
    />
  </div>
</template>

<script>
import { getAppVersion, getAppVersionMetadata, listAppVersions } from '@/api/cms/appVersion'
import { loadListColumns } from '@/utils/listColumns'
import { checkPermi } from '@/utils/permission'
import {
  APP_VERSION_PERMISSIONS,
  buildVersionListParams,
  channelLabel,
  channelsOfPlatform,
  confirmChannelDisabledReason,
  disableDisabledReason,
  formatAppVersionTime,
  normalizeAppVersionMetadata,
  platformLabel,
  publishDisabledReason,
  resolveAppVersionError,
  resolveRowActions,
  statusLabel,
  statusTagType,
  updateTypeLabel,
  updateTypeTagType,
  validateVersionListQuery
} from '@/utils/cms/appVersion'
import VersionFormDialog from './components/VersionFormDialog.vue'
import VersionDetailDrawer from './components/VersionDetailDrawer.vue'
import ConfirmChannelDialog from './components/ConfirmChannelDialog.vue'
import PublishDialog from './components/PublishDialog.vue'
import DisableDialog from './components/DisableDialog.vue'
import PolicyPanel from './components/PolicyPanel.vue'
import OperationLogPanel from './components/OperationLogPanel.vue'

const COLUMN_DEFS = [
  { key: 0, label: '版本号' },
  { key: 1, label: '构建号' },
  { key: 2, label: '平台' },
  { key: 3, label: '渠道' },
  { key: 4, label: '更新类型' },
  { key: 5, label: '渠道确认' },
  { key: 6, label: '状态' },
  { key: 7, label: '发布时间' },
  { key: 8, label: '停用时间' }
]

function emptyPolicy() {
  return {
    platform: '',
    channel: '',
    policyId: null,
    minSupportedVersion: null,
    enabled: false,
    lockVersion: 0,
    exists: false
  }
}

export default {
  name: 'CmsAppVersion',
  components: {
    VersionFormDialog,
    VersionDetailDrawer,
    ConfirmChannelDialog,
    PublishDialog,
    DisableDialog,
    PolicyPanel,
    OperationLogPanel
  },
  data() {
    return {
      metadata: normalizeAppVersionMetadata(null),
      metadataLoaded: false,
      metadataReady: false,
      metadataFallback: false,
      platform: 'IOS',
      channel: 'APP_STORE',
      showSearch: true,
      columns: loadListColumns('CmsAppVersion', COLUMN_DEFS),
      activeTab: 'versions',
      versionQuery: {
        status: '',
        keyword: '',
        pageNum: 1,
        pageSize: 10
      },
      versionLoading: false,
      versionError: '',
      versionList: [],
      versionTotal: 0,
      currentPolicy: emptyPolicy(),
      formVisible: false,
      formMode: 'create',
      currentVersion: null,
      detailVisible: false,
      detailVersionId: '',
      confirmVisible: false,
      confirmTarget: null,
      publishVisible: false,
      publishTarget: null,
      disableVisible: false,
      disableTarget: null,
      logPreset: null,
      logPresetKey: 0
    }
  },
  computed: {
    platformOptions() {
      return this.metadata.platformOptions || []
    },
    channelOptions() {
      return channelsOfPlatform(this.metadata, this.platform)
    },
    channelValid() {
      return this.channelOptions.some(item => item.code === this.channel)
    },
    filterReady() {
      return !!this.platform && this.channelValid
    },
    statusOptions() {
      return this.metadata.statusOptions || []
    },
    canViewHistory() {
      return checkPermi([APP_VERSION_PERMISSIONS.history])
    },
    currentPolicyActive() {
      return !!(this.currentPolicy && this.currentPolicy.enabled && this.currentPolicy.minSupportedVersion)
    }
  },
  created() {
    this.loadMetadata().then(() => {
      this.getVersionList()
    })
  },
  methods: {
    platformLabel,
    channelLabel,
    statusLabel,
    statusTagType,
    updateTypeLabel,
    updateTypeTagType,
    formatTime(value) {
      return formatAppVersionTime(value)
    },
    loadMetadata() {
      return getAppVersionMetadata()
        .then(response => {
          const raw = (response && response.data) || null
          this.metadata = normalizeAppVersionMetadata(raw)
          this.metadataLoaded = this.metadata.metadataLoaded
          this.metadataFallback = !this.metadata.metadataLoaded
        })
        .catch(() => {
          this.metadata = normalizeAppVersionMetadata(null)
          this.metadataLoaded = false
          this.metadataFallback = true
        })
        .finally(() => {
          this.ensureDefaultContext()
          this.metadataReady = true
        })
    },
    ensureDefaultContext() {
      const platforms = this.metadata.platforms || []
      if (platforms.length && platforms.indexOf(this.platform) === -1) {
        this.platform = platforms[0]
      }
      const channels = channelsOfPlatform(this.metadata, this.platform)
      if (!channels.some(item => item.code === this.channel)) {
        this.channel = channels.length ? channels[0].code : 'APP_STORE'
      }
    },
    handlePlatformChange() {
      const channels = this.channelOptions
      if (!channels.some(item => item.code === this.channel)) {
        this.channel = channels.length ? channels[0].code : ''
      }
      this.versionQuery.pageNum = 1
      this.currentPolicy = emptyPolicy()
      if (this.filterReady) {
        this.getVersionList()
      }
    },
    handleChannelChange() {
      if (!this.channelValid) {
        this.$modal.msgWarning('请选择当前平台允许的渠道')
        this.versionList = []
        this.versionTotal = 0
        this.versionError = '请选择合法的平台和渠道后查询版本'
        return
      }
      this.versionQuery.pageNum = 1
      this.currentPolicy = emptyPolicy()
      this.getVersionList()
    },
    handleQuery() {
      if (this.activeTab === 'policy') {
        if (!this.filterReady) {
          this.$modal.msgWarning('请选择合法的平台和渠道')
          return
        }
        if (this.$refs.policyPanel) {
          this.$refs.policyPanel.reload()
        }
        return
      }
      this.versionQuery.pageNum = 1
      this.getVersionList()
    },
    resetQuery() {
      const platforms = this.metadata.platforms || []
      this.platform = platforms.length ? platforms[0] : 'IOS'
      const channels = channelsOfPlatform(this.metadata, this.platform)
      this.channel = channels.length ? channels[0].code : 'APP_STORE'
      this.versionQuery = {
        status: '',
        keyword: '',
        pageNum: 1,
        pageSize: 10
      }
      this.currentPolicy = emptyPolicy()
      if (this.activeTab === 'policy') {
        if (this.$refs.policyPanel) {
          this.$refs.policyPanel.reload()
        }
        return
      }
      this.getVersionList()
    },
    handleTabClick(tab) {
      if (tab && tab.name === 'policy' && this.filterReady && this.$refs.policyPanel) {
        this.$refs.policyPanel.reload()
      }
    },
    getVersionList() {
      if (!this.filterReady) {
        this.versionList = []
        this.versionTotal = 0
        this.versionError = '请选择合法的平台和渠道后查询版本'
        return
      }
      const queryCheck = validateVersionListQuery(this.versionQuery)
      if (!queryCheck.valid) {
        this.$modal.msgWarning(queryCheck.message)
        return
      }
      this.versionLoading = true
      this.versionError = ''
      const params = buildVersionListParams({
        platform: this.platform,
        channel: this.channel,
        status: this.versionQuery.status,
        keyword: this.versionQuery.keyword,
        pageNum: this.versionQuery.pageNum,
        pageSize: this.versionQuery.pageSize
      })
      listAppVersions(params)
        .then(response => {
          const data = (response && response.data) || {}
          const items = Array.isArray(data.items) ? data.items : []
          const total = Number(data.total) || 0
          if (!items.length && total > 0 && this.versionQuery.pageNum > 1) {
            const maxPage = Math.max(1, Math.ceil(total / this.versionQuery.pageSize))
            if (this.versionQuery.pageNum > maxPage) {
              this.versionQuery.pageNum = maxPage
              this.versionLoading = false
              this.getVersionList()
              return
            }
          }
          this.versionList = items
          this.versionTotal = total
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '版本列表加载失败，请稍后重试')
          this.versionList = []
          this.versionTotal = 0
          this.versionError = resolved.displayText
        })
        .finally(() => {
          this.versionLoading = false
        })
    },
    rowActions(row) {
      return resolveRowActions(row, { policyActive: this.currentPolicyActive })
    },
    channelConfirmTooltip(row) {
      if (!row || row.channelConfirmed !== true) {
        return ''
      }
      const by = row.channelConfirmedBy || '-'
      const at = this.formatTime(row.channelConfirmedAt)
      return '确认人：' + by + '；确认时间：' + at
    },
    confirmChannelTooltip(row) {
      return confirmChannelDisabledReason(row)
    },
    publishTooltip(row) {
      const disabledReason = publishDisabledReason(row)
      if (disabledReason) {
        return disabledReason
      }
      return this.rowActions(row).publishPolicyWarning || ''
    },
    disableTooltip(row) {
      return disableDisabledReason(row)
    },
    handleAdd() {
      this.formMode = 'create'
      this.currentVersion = null
      this.formVisible = true
    },
    handleEdit(row) {
      if (!row || !row.versionId) {
        this.$modal.msgWarning('缺少版本标识，请刷新列表后重试')
        return
      }
      getAppVersion(row.versionId)
        .then(response => {
          const data = (response && response.data) || null
          if (!data || !data.versionId) {
            this.$modal.msgError('版本不存在或已被移除')
            this.getVersionList()
            return
          }
          this.formMode = 'edit'
          this.currentVersion = data
          this.formVisible = true
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '版本详情加载失败，请稍后重试')
          this.$modal.msgError(resolved.displayText)
          if (resolved.shouldRefreshList) {
            this.getVersionList()
          }
        })
    },
    handleView(row) {
      if (!row || !row.versionId) {
        this.$modal.msgWarning('缺少版本标识，请刷新列表后重试')
        return
      }
      this.detailVersionId = row.versionId
      this.detailVisible = true
    },
    handleConfirmChannel(row) {
      if (!this.rowActions(row).confirmChannel) {
        this.$modal.msgWarning(this.confirmChannelTooltip(row) || '当前版本无需确认渠道')
        return
      }
      this.confirmTarget = row
      this.confirmVisible = true
    },
    handlePublish(row) {
      if (!this.rowActions(row).publish) {
        this.$modal.msgWarning(this.publishTooltip(row) || '当前状态不允许发布')
        return
      }
      this.publishTarget = row
      this.publishVisible = true
    },
    handleDisable(row) {
      if (!this.rowActions(row).disable) {
        this.$modal.msgWarning(this.disableTooltip(row) || '当前状态不允许停用')
        return
      }
      this.disableTarget = row
      this.disableVisible = true
    },
    handleHistory(row) {
      if (!row || !row.versionId) {
        return
      }
      this.logPreset = { objectType: 'APP_VERSION', objectId: row.versionId }
      this.logPresetKey += 1
      this.activeTab = 'logs'
    },
    handleVersionSaved(data) {
      this.getVersionList()
      if (data && data.versionId) {
        this.refreshDetailIfOpen(data.versionId)
      }
    },
    handleActionSuccess() {
      const versionId = (this.confirmTarget && this.confirmTarget.versionId) ||
        (this.publishTarget && this.publishTarget.versionId) ||
        (this.disableTarget && this.disableTarget.versionId) ||
        ''
      this.getVersionList()
      if (versionId) {
        this.refreshDetailIfOpen(versionId)
      }
    },
    handleDialogRefresh() {
      this.getVersionList()
    },
    refreshDetailIfOpen(versionId) {
      if (this.detailVisible && this.detailVersionId === versionId &&
        this.$refs.detailDrawer && typeof this.$refs.detailDrawer.reload === 'function') {
        this.$refs.detailDrawer.reload()
      }
    },
    handlePolicyChange(policy) {
      this.currentPolicy = policy || emptyPolicy()
    },
    handlePolicySaved(policy) {
      if (policy) {
        this.currentPolicy = policy
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #0f172a;
  line-height: 28px;
}

.page-subtitle {
  margin-top: 4px;
  color: #64748b;
  font-size: 13px;
  line-height: 20px;
}

.page-header-tags {
  flex: 0 0 auto;
  padding-top: 4px;
}

.mb8 {
  margin-bottom: 12px;
}

.inline-error {
  margin-left: 8px;
  color: #dc2626;
  font-size: 12px;
}

.block-actions {
  margin-top: 12px;
}

.action-btn-wrap {
  display: inline-block;
  margin-left: 4px;
}

.action-btn-wrap:first-child {
  margin-left: 0;
}
</style>
