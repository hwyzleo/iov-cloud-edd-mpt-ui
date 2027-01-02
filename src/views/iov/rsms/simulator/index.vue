<template>
  <div class="app-container rsms-page simulator-page" v-hasPermi="['iov:rsms:simulator:list']">
    <!-- 页面权限（菜单下发）：iov:rsms:simulator:list -->
    <!-- 按钮权限：iov:rsms:simulator:query / iov:rsms:simulator:config -->

    <!-- 顶部运行状态卡片 -->
    <el-card shadow="never" class="sim-card sim-status-card" v-loading="statusLoading">
      <div class="sim-card-header">
        <div class="sim-card-title">{{ $t('rsms.simulator.statusTitle') }}</div>
        <div class="sim-card-actions">
          <span v-if="status && status.online" class="sim-checked-at">
            {{ $t('rsms.simulator.checkedAt') }}: {{ formatTime(status.checkedAt) }}
          </span>
          <el-button
            type="primary"
            size="mini"
            icon="el-icon-s-operation"
            v-hasPermi="['iov:rsms:simulator:config']"
            @click="handleOpenPolicy"
          >{{ $t('rsms.simulator.switchPolicy') }}</el-button>
          <el-button type="text" icon="el-icon-refresh" size="mini" @click="refreshAll">
            {{ $t('rsms.common.retry') }}
          </el-button>
        </div>
      </div>

      <el-alert v-if="statusError" :title="statusError" type="error" show-icon :closable="false" class="sim-alert">
        <el-button type="text" @click="loadStatus">{{ $t('rsms.common.retry') }}</el-button>
      </el-alert>
      <el-alert
        v-else-if="status && !status.online"
        :title="$t('rsms.simulator.offlineTitle')"
        :description="status.message"
        type="warning"
        show-icon
        :closable="false"
        class="sim-alert"
      >
        <el-button type="text" @click="loadStatus">{{ $t('rsms.common.retry') }}</el-button>
      </el-alert>
      <template v-else-if="status && status.online">
        <div class="sim-online-row">
          <el-tag type="success" size="mini">{{ $t('rsms.simulator.online') }}</el-tag>
          <span class="sim-online-message">{{ safeText(status.message) }}</span>
        </div>
        <el-descriptions v-if="configSummary.length" :column="3" border size="small" class="sim-config-desc">
          <el-descriptions-item
            v-for="item in configSummary"
            :key="item.key"
            :label="$t('rsms.simulator.config.' + item.key)"
          >{{ configSummaryValue(item) }}</el-descriptions-item>
        </el-descriptions>
      </template>
    </el-card>

    <!-- 统计卡片区 -->
    <el-card shadow="never" class="sim-card sim-stats-card" v-loading="statsLoading">
      <div class="sim-card-header">
        <div class="sim-card-title">{{ $t('rsms.simulator.stats.title') }}</div>
        <el-button type="text" icon="el-icon-refresh" size="mini" @click="loadStats">
          {{ $t('rsms.common.retry') }}
        </el-button>
      </div>
      <el-alert v-if="statsError" :title="statsError" type="error" show-icon :closable="false" class="sim-alert">
        <el-button type="text" @click="loadStats">{{ $t('rsms.common.retry') }}</el-button>
      </el-alert>
      <el-alert
        v-else-if="stats && !stats.online"
        :title="$t('rsms.simulator.stats.offline')"
        :description="stats.message"
        type="warning"
        show-icon
        :closable="false"
        class="sim-alert"
      >
        <el-button type="text" @click="loadStats">{{ $t('rsms.common.retry') }}</el-button>
      </el-alert>
      <template v-else-if="stats && stats.online">
        <el-row :gutter="12" class="sim-stat-cards">
          <el-col v-for="card in statCards" :key="card.key" :xs="12" :sm="8" :md="6" :lg="3">
            <el-card shadow="hover" class="sim-stat-card">
              <div class="sim-stat-label">{{ card.label }}</div>
              <div class="sim-stat-value">{{ card.value }}</div>
            </el-card>
          </el-col>
        </el-row>
        <div v-if="extraStats.length" class="sim-extra-stats">
          <div class="sim-extra-title">{{ $t('rsms.simulator.stats.extra') }}</div>
          <el-descriptions :column="2" border size="small" class="sim-extra-desc">
            <el-descriptions-item v-for="item in extraStats" :key="item.key" :label="item.key">
              {{ item.value }}
            </el-descriptions-item>
          </el-descriptions>
        </div>
        <div class="sim-latest-section">
          <div class="sim-extra-title">{{ $t('rsms.simulator.stats.latestTitle') }}</div>
          <el-table
            v-if="latestByVinList.length"
            :data="latestByVinList"
            size="mini"
            border
            max-height="240"
            class="sim-latest-table"
          >
            <el-table-column prop="vin" :label="$t('rsms.simulator.stats.latestVin')" min-width="170" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.simulator.stats.latestSamplingTime')" min-width="160" show-overflow-tooltip>
              <template slot-scope="scope">{{ latestTimeCell(scope.row.lastSamplingTime) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.stats.latestReceivedAt')" min-width="160" show-overflow-tooltip>
              <template slot-scope="scope">{{ latestTimeCell(scope.row.lastReceivedAt) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.stats.latestMessageType')" min-width="150" show-overflow-tooltip>
              <template slot-scope="scope">{{ latestMessageCell(scope.row.messageType) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.stats.latestProtocolVersion')" min-width="140" show-overflow-tooltip>
              <template slot-scope="scope">{{ latestProtocolCell(scope.row.protocolVersion) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.stats.latestValidationStatus')" min-width="120" show-overflow-tooltip>
              <template slot-scope="scope">
                {{ scope.row.validationStatus ? validationStatusLabel(scope.row.validationStatus) : '--' }}
              </template>
            </el-table-column>
          </el-table>
          <div v-else class="sim-latest-empty">{{ $t('rsms.simulator.stats.latestEmpty') }}</div>
        </div>
      </template>
      <div v-else class="sim-latest-empty">{{ $t('rsms.simulator.stats.latestEmpty') }}</div>
    </el-card>

    <!-- 帧留痕 / 会话 / 校验结果 -->
    <el-card shadow="never" class="sim-card sim-table-card">
      <el-tabs v-model="activeTab" @tab-click="handleTabClick">
        <el-tab-pane :label="$t('rsms.simulator.tabs.frames')" name="frames">
          <el-form ref="frameForm" :model="frameQuery" size="small" :inline="true">
            <el-form-item prop="vin">
              <template slot="label">
                <span>{{ $t('rsms.simulator.frame.identifier') }}</span>
                <el-tooltip :content="$t('rsms.simulator.frame.identifierHint')" placement="top">
                  <i class="el-icon-question sim-label-tip" />
                </el-tooltip>
              </template>
              <el-input
                v-model="frameQuery.vin"
                :placeholder="$t('rsms.simulator.frame.identifierPlaceholder')"
                clearable
                style="width: 220px"
                @keyup.enter.native="handleQuery"
              />
            </el-form-item>
            <el-form-item :label="$t('rsms.simulator.frame.messageType')" prop="messageType">
              <el-select v-model="frameQuery.messageType" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 180px">
                <el-option v-for="item in messageTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item :label="$t('rsms.simulator.frame.protocolVersion')" prop="protocolVersion">
              <el-select v-model="frameQuery.protocolVersion" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 170px">
                <el-option v-for="item in protocolVersionOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item :label="$t('rsms.simulator.frame.validationStatus')" prop="validationStatus">
              <el-select v-model="frameQuery.validationStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 140px">
                <el-option v-for="item in validationStatusOptions" :key="item.value" :label="validationStatusLabel(item.value)" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item :label="$t('rsms.simulator.frame.sourceIp')" prop="sourceIp">
              <el-input
                v-model="frameQuery.sourceIp"
                :placeholder="$t('rsms.simulator.frame.sourceIpPlaceholder')"
                clearable
                style="width: 150px"
                @keyup.enter.native="handleQuery"
              />
            </el-form-item>
            <el-form-item :label="$t('rsms.simulator.frame.timeRange')">
              <el-date-picker
                v-model="frameTimeRange"
                style="width: 340px"
                value-format="yyyy-MM-dd HH:mm:ss"
                :default-time="['00:00:00', '23:59:59']"
                type="datetimerange"
                range-separator="-"
                :start-placeholder="$t('rsms.common.startTime')"
                :end-placeholder="$t('rsms.common.endTime')"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">{{ $t('rsms.common.search') }}</el-button>
              <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">{{ $t('rsms.common.reset') }}</el-button>
            </el-form-item>
          </el-form>

          <el-row :gutter="10" class="mb8">
            <el-col :span="1.5">
              <el-button
                type="warning"
                plain
                icon="el-icon-download"
                size="mini"
                :loading="exportLoading"
                v-hasPermi="['iov:rsms:simulator:query']"
                @click="handleExport"
              >{{ $t('rsms.common.export') }}</el-button>
            </el-col>
            <right-toolbar @queryTable="loadFrames" />
          </el-row>

          <el-alert v-if="framesError" :title="framesError" type="error" show-icon :closable="false" class="sim-alert">
            <el-button type="text" @click="loadFrames">{{ $t('rsms.common.retry') }}</el-button>
          </el-alert>

          <el-table v-loading="framesLoading" :data="frameList" :empty-text="framesEmptyText" border>
            <el-table-column prop="vin" min-width="190" fixed="left" show-overflow-tooltip>
              <template slot="header">
                <span>{{ $t('rsms.simulator.frame.identifier') }}</span>
                <el-tooltip :content="$t('rsms.simulator.frame.identifierHint')" placement="top">
                  <i class="el-icon-question sim-label-tip" />
                </el-tooltip>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.frame.messageType')" min-width="150" align="center">
              <template slot-scope="scope">{{ messageTypeLabel(scope.row.messageType) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.frame.protocolVersion')" width="150" align="center">
              <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.frame.validationStatus')" width="110" align="center">
              <template slot-scope="scope">
                <el-tag :type="validationStatusTagType(scope.row.validationStatus)" size="mini">
                  {{ validationStatusLabel(scope.row.validationStatus) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.frame.responsePolicy')" min-width="170" align="center">
              <template slot-scope="scope">
                <div>
                  <el-tag :type="policyTagType(scope.row.responsePolicy)" size="mini">
                    {{ policyLabel(scope.row.responsePolicy) }}
                  </el-tag>
                </div>
                <div v-if="frameAckLabel(scope.row)" class="sim-sub-text">{{ frameAckLabel(scope.row) }}</div>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.frame.responseSent')" width="100" align="center">
              <template slot-scope="scope">
                <el-tag :type="responseSentTagType(scope.row.responseSent)" size="mini">
                  {{ responseSentLabel(scope.row.responseSent) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.frame.sourceIp')" width="140" align="center">
              <template slot-scope="scope">{{ safeText(scope.row.sourceIp) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.frame.receivedAt')" width="170" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.receivedAt) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.common.actions')" width="100" align="center" fixed="right">
              <template slot-scope="scope">
                <el-button
                  size="mini"
                  type="text"
                  icon="el-icon-view"
                  v-hasPermi="['iov:rsms:simulator:query']"
                  @click="handleDetail(scope.row)"
                >{{ $t('rsms.common.detail') }}</el-button>
              </template>
            </el-table-column>
          </el-table>

          <pagination
            v-show="frameTotal > 0"
            :total="frameTotal"
            :page.sync="frameQuery.pageNum"
            :limit.sync="frameQuery.pageSize"
            @pagination="loadFrames"
          />
        </el-tab-pane>

        <el-tab-pane :label="$t('rsms.simulator.tabs.sessions')" name="sessions">
          <el-row :gutter="10" class="mb8">
            <el-col :span="1.5">
              <el-button type="primary" plain icon="el-icon-refresh" size="mini" @click="loadSessions">
                {{ $t('rsms.common.retry') }}
              </el-button>
            </el-col>
          </el-row>
          <el-alert v-if="sessionsError" :title="sessionsError" type="error" show-icon :closable="false" class="sim-alert">
            <el-button type="text" @click="loadSessions">{{ $t('rsms.common.retry') }}</el-button>
          </el-alert>
          <el-table v-loading="sessionsLoading" :data="sessionList" :empty-text="sessionsEmptyText" border>
            <el-table-column :label="$t('rsms.simulator.session.sessionId')" prop="sessionId" min-width="190" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.simulator.session.remoteAddress')" prop="remoteAddress" width="160" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.simulator.session.username')" width="140" align="center">
              <template slot-scope="scope">{{ maskUsername(scope.row) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.session.uniqueCode')" width="150" align="center">
              <template slot-scope="scope">{{ maskUniqueCode(scope.row.uniqueCode) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.session.protocolVersion')" width="150" align="center">
              <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.session.loggedIn')" width="100" align="center">
              <template slot-scope="scope">
                <el-tag :type="loggedInTagType(scope.row.loggedIn)" size="mini">
                  {{ loggedInLabel(scope.row.loggedIn) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.session.frameCount')" prop="frameCount" width="100" align="center">
              <template slot-scope="scope">{{ safeText(scope.row.frameCount) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.session.connectedAt')" width="170" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.connectedAt) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.session.lastActivityAt')" width="170" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.lastActivityAt) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.session.status')" min-width="100" align="center">
              <template slot-scope="scope">{{ safeText(scope.row.status) }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane :label="$t('rsms.simulator.tabs.checkResults')" name="checkResults">
          <el-form :model="checkQuery" size="small" :inline="true">
            <el-form-item :label="$t('rsms.simulator.checkResult.identifier')" prop="vin">
              <el-input
                v-model="checkQuery.vin"
                :placeholder="$t('rsms.simulator.checkResult.identifierPlaceholder')"
                clearable
                style="width: 220px"
                @keyup.enter.native="handleCheckQuery"
              />
            </el-form-item>
            <el-form-item :label="$t('rsms.simulator.checkResult.validationStatus')" prop="validationStatus">
              <el-select v-model="checkQuery.validationStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 140px">
                <el-option v-for="item in validationStatusOptions" :key="item.value" :label="validationStatusLabel(item.value)" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item :label="$t('rsms.simulator.checkResult.messageType')" prop="messageType">
              <el-select v-model="checkQuery.messageType" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 180px">
                <el-option v-for="item in messageTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="el-icon-search" size="mini" @click="handleCheckQuery">{{ $t('rsms.common.search') }}</el-button>
              <el-button icon="el-icon-refresh" size="mini" @click="resetCheckQuery">{{ $t('rsms.common.reset') }}</el-button>
            </el-form-item>
          </el-form>

          <el-alert v-if="checkError" :title="checkError" type="error" show-icon :closable="false" class="sim-alert">
            <el-button type="text" @click="loadCheckResults">{{ $t('rsms.common.retry') }}</el-button>
          </el-alert>

          <el-table v-loading="checkLoading" :data="checkResultList" :empty-text="checkEmptyText" border>
            <el-table-column type="expand">
              <template slot-scope="props">
                <pre class="issue-block">{{ checkIssues(props.row) }}</pre>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.checkResult.id')" prop="id" min-width="150" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.simulator.checkResult.identifier')" prop="vin" min-width="190" show-overflow-tooltip />
            <el-table-column :label="$t('rsms.simulator.frame.protocolVersion')" width="150" align="center">
              <template slot-scope="scope">{{ protocolVersionLabel(scope.row.protocolVersion) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.checkResult.messageType')" min-width="150" align="center">
              <template slot-scope="scope">{{ messageTypeLabel(scope.row.messageType) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.checkResult.validationStatus')" width="110" align="center">
              <template slot-scope="scope">
                <el-tag :type="validationStatusTagType(scope.row.validationStatus)" size="mini">
                  {{ validationStatusLabel(scope.row.validationStatus) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.checkResult.issues')" min-width="220" show-overflow-tooltip>
              <template slot-scope="scope">{{ checkIssues(scope.row) }}</template>
            </el-table-column>
            <el-table-column :label="$t('rsms.simulator.checkResult.receivedAt')" width="170" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.receivedAt) }}</template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 帧详情抽屉（detail-drawer 封装 el-drawer，纯文本渲染） -->
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.simulator.frame.detailTitle')" size="640px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false">
          <el-button type="text" @click="loadFrameDetail(currentFrameId)">{{ $t('rsms.common.retry') }}</el-button>
        </el-alert>
        <el-alert
          v-else-if="detailOffline"
          :title="$t('rsms.simulator.offlineTitle')"
          :description="detailOffline"
          type="warning"
          show-icon
          :closable="false"
        />
        <el-alert
          v-else-if="detailNotFound"
          :title="$t('rsms.simulator.frame.frameNotFound')"
          :description="detailNotFoundMessage"
          type="info"
          show-icon
          :closable="false"
        />
        <template v-else>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item :label="$t('rsms.simulator.frame.id')">
              {{ safeText(detail.id !== undefined && detail.id !== null && detail.id !== '' ? detail.id : currentFrameId) }}
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.sessionId')">{{ safeText(detailDisplay.sessionId) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.sourceIp')">{{ safeText(detailDisplay.sourceIp) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.protocolVersion')">{{ detailDisplay.protocolVersion }}</el-descriptions-item>
            <el-descriptions-item :label="$t(detailIdentifierLabelKey)">
              <div>{{ safeText(detailDisplay.vin) }}</div>
              <div class="sim-detail-hint">{{ $t('rsms.simulator.frame.identifierHint') }}</div>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.messageType')">{{ detailDisplay.messageType }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.commandFlag')">{{ safeText(detailDisplay.commandFlag) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.ackFlag')">{{ safeText(detailDisplay.ackFlag) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.encryptionMethod')">{{ safeText(detailDisplay.encryptionMethod) }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.validationStatus')">
              <el-tag :type="validationStatusTagType(detail.validationStatus)" size="mini">
                {{ detailDisplay.validationStatus }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.receivedAt')">{{ detailDisplay.receivedAt }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.responsePolicy')">{{ detailDisplay.responsePolicy }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.responseAckCode')">{{ detailDisplay.responseAckCode }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.responseSent')">{{ detailDisplay.responseSent }}</el-descriptions-item>
            <el-descriptions-item :label="$t('rsms.simulator.frame.error')">{{ safeText(detailDisplay.error) }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">{{ $t('rsms.simulator.frame.rawHex') }}</div>
          <pre class="code-block">{{ detailDisplay.rawHex }}</pre>
          <div class="section-title">{{ $t('rsms.simulator.frame.rawBase64') }}</div>
          <pre class="code-block">{{ detailDisplay.rawBase64 }}</pre>
          <div class="section-title">{{ $t('rsms.simulator.frame.parsedFields') }}</div>
          <pre class="code-block">{{ detailDisplay.parsedFieldsText }}</pre>
          <div class="section-title">{{ $t('rsms.simulator.frame.validationIssues') }}</div>
          <pre class="code-block">{{ detailDisplay.validationIssuesText }}</pre>
        </template>
      </div>
    </detail-drawer>

    <!-- 切换策略弹窗 -->
    <el-dialog
      :title="$t('rsms.simulator.policyTitle')"
      :visible.sync="policyOpen"
      width="700px"
      append-to-body
      :close-on-click-modal="false"
    >
      <div v-loading="policyLoading">
        <el-alert v-if="policyError" :title="policyError" type="error" show-icon :closable="false" class="sim-alert" />
        <template v-if="currentConfigSummary.length">
          <div class="section-title">{{ $t('rsms.simulator.policyCurrent') }}</div>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item
              v-for="item in currentConfigSummary"
              :key="item.key"
              :label="$t('rsms.simulator.config.' + item.key)"
            >{{ configSummaryValue(item) }}</el-descriptions-item>
          </el-descriptions>
        </template>

        <div class="section-title">{{ $t('rsms.simulator.policyFormTitle') }}</div>
        <el-form :model="policyForm" label-width="160px" size="small">
          <el-form-item :label="$t('rsms.simulator.fields.policy')" prop="policy">
            <el-select v-model="policyForm.policy" style="width: 100%">
              <el-option v-for="item in policyOptions" :key="item.value" :label="policyLabel(item.value)" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item :label="$t('rsms.simulator.fields.delayMs')" prop="delayMs">
            <el-input-number v-model="policyForm.delayMs" :min="0" :step="1" controls-position="right" style="width: 220px" />
          </el-form-item>
          <el-form-item :label="$t('rsms.simulator.fields.rateLimitMaxPerWindow')" prop="rateLimitMaxPerWindow">
            <el-input-number v-model="policyForm.rateLimitMaxPerWindow" :min="0" :step="1" controls-position="right" style="width: 220px" />
          </el-form-item>
          <el-form-item :label="$t('rsms.simulator.fields.rateLimitWindowMs')" prop="rateLimitWindowMs">
            <el-input-number v-model="policyForm.rateLimitWindowMs" :min="0" :step="1" controls-position="right" style="width: 220px" />
          </el-form-item>
          <el-form-item :label="$t('rsms.simulator.fields.invalidFrameAction')" prop="invalidFrameAction">
            <el-select v-model="policyForm.invalidFrameAction" style="width: 100%">
              <el-option
                v-for="item in invalidFrameActionOptions"
                :key="item.value"
                :label="invalidActionLabel(item.value)"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-form>
      </div>
      <div slot="footer">
        <el-button size="small" @click="policyOpen = false">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button
          type="primary"
          size="small"
          :loading="policySubmitLoading"
          :disabled="policySubmitLoading"
          @click="submitPolicy"
        >{{ $t('rsms.simulator.submit') }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// 页面权限（菜单下发）：iov:rsms:simulator:list
// 按钮权限：iov:rsms:simulator:query / iov:rsms:simulator:config
// 语义：模拟平台用于查看 GB/T 32960 模拟器运行状态、帧留痕、会话、校验结果及切换应答策略。
import { saveAs } from 'file-saver'
import {
  getSimulatorStatus,
  getSimulatorConfig,
  updateSimulatorConfig,
  getSimulatorStats,
  listSimulatorFrames,
  getSimulatorFrame,
  listSimulatorCheckResults,
  listSimulatorSessions,
  exportSimulatorFrames
} from '@/api/iov/rsms/simulator'
import {
  SIMULATOR_POLICY_OPTIONS,
  SIMULATOR_VALIDATION_STATUS_OPTIONS,
  SIMULATOR_INVALID_FRAME_ACTION_OPTIONS,
  SIMULATOR_PROTOCOL_VERSION_OPTIONS,
  SIMULATOR_MESSAGE_TYPE_OPTIONS,
  SIMULATOR_FRAME_EXPORT_COLUMNS,
  normalizeSimulatorStatus,
  normalizeSimulatorConfigResponse,
  normalizeSimulatorStats,
  normalizeSimulatorFrameList,
  normalizeSimulatorFrameDetail,
  normalizeSimulatorListResult,
  buildSimulatorConfigSummary,
  buildSimulatorConfigForm,
  buildSimulatorConfigPayload,
  validateSimulatorConfigForm,
  cleanSimulatorFrameQuery,
  buildSimulatorExportQuery,
  buildSimulatorCheckResultQuery,
  buildSimulatorFrameDetailDisplay,
  buildSimulatorFramesCsv,
  simulatorCsvFileName,
  buildSimulatorExtraStats,
  buildSimulatorLatestByVinList,
  simulatorFrameAckLabel,
  formatSimulatorStatValue,
  formatSimulatorRate,
  formatSimulatorTime,
  formatSimulatorIssues,
  simulatorPolicyLabel,
  simulatorPolicyTagType,
  simulatorValidationStatusLabel,
  simulatorValidationStatusTagType,
  maskSimulatorUsername,
  maskSimulatorUniqueCode,
  simulatorResponseSentTagType,
  simulatorLoggedInTagType,
  simulatorProtocolVersionLabel,
  simulatorMessageTypeLabel,
  simulatorIdentifierLabelKey
} from '@/utils/iov/rsmsSimulator'

const VALIDATION_ALIASES = {
  VALID: 'VALID',
  PASS: 'VALID',
  PASSED: 'VALID',
  OK: 'VALID',
  WARNING: 'WARNING',
  WARN: 'WARNING',
  INVALID: 'INVALID',
  FAIL: 'INVALID',
  FAILED: 'INVALID',
  ERROR: 'INVALID'
}

function toBoolFlag(value) {
  if (value === true || value === 'true' || value === 1 || value === '1') return true
  if (value === false || value === 'false' || value === 0 || value === '0') return false
  return undefined
}

export default {
  name: 'RsmsSimulator',
  data() {
    return {
      statusLoading: false,
      statusError: '',
      status: null,
      statsLoading: false,
      statsError: '',
      stats: null,
      activeTab: 'frames',
      policyOptions: SIMULATOR_POLICY_OPTIONS,
      validationStatusOptions: SIMULATOR_VALIDATION_STATUS_OPTIONS,
      invalidFrameActionOptions: SIMULATOR_INVALID_FRAME_ACTION_OPTIONS,
      protocolVersionOptions: SIMULATOR_PROTOCOL_VERSION_OPTIONS,
      messageTypeOptions: SIMULATOR_MESSAGE_TYPE_OPTIONS,
      frameQuery: {
        pageNum: 1,
        pageSize: 20,
        vin: '',
        messageType: undefined,
        protocolVersion: undefined,
        validationStatus: undefined,
        sourceIp: undefined
      },
      frameTimeRange: [],
      framesLoading: false,
      framesError: '',
      framesOffline: '',
      frameList: [],
      frameTotal: 0,
      exportLoading: false,
      detailOpen: false,
      detailLoading: false,
      detailError: '',
      detailOffline: '',
      detailNotFound: false,
      detailNotFoundMessage: '',
      detail: {},
      detailDisplay: buildSimulatorFrameDetailDisplay(null),
      currentFrameId: '',
      sessionsLoading: false,
      sessionsError: '',
      sessionsOffline: '',
      sessionList: [],
      checkQuery: {
        vin: '',
        validationStatus: undefined,
        messageType: undefined
      },
      checkLoading: false,
      checkError: '',
      checkOffline: '',
      checkResultList: [],
      policyOpen: false,
      policyLoading: false,
      policyError: '',
      policySubmitLoading: false,
      policyCurrentConfig: null,
      policyForm: buildSimulatorConfigForm(null)
    }
  },
  computed: {
    configSummary() {
      if (!this.status || !this.status.online) return []
      return buildSimulatorConfigSummary(this.status.config)
    },
    currentConfigSummary() {
      return buildSimulatorConfigSummary(this.policyCurrentConfig)
    },
    statCards() {
      const stats = (this.stats && this.stats.stats) || {}
      return [
        {
          key: 'totalReceived',
          label: this.$t('rsms.simulator.stats.totalReceived'),
          value: formatSimulatorStatValue(stats.totalReceived)
        },
        {
          key: 'validCount',
          label: this.$t('rsms.simulator.stats.validCount'),
          value: formatSimulatorStatValue(stats.validCount)
        },
        {
          key: 'warningCount',
          label: this.$t('rsms.simulator.stats.warningCount'),
          value: formatSimulatorStatValue(stats.warningCount)
        },
        {
          key: 'invalidCount',
          label: this.$t('rsms.simulator.stats.invalidCount'),
          value: formatSimulatorStatValue(stats.invalidCount)
        },
        {
          key: 'abnormalValueFrames',
          label: this.$t('rsms.simulator.stats.abnormalValueFrames'),
          value: formatSimulatorStatValue(stats.abnormalValueFrames)
        },
        {
          key: 'emptyVinCount',
          label: this.$t('rsms.simulator.stats.emptyVinCount'),
          value: formatSimulatorStatValue(stats.emptyVinCount)
        },
        {
          key: 'emptyRate',
          label: this.$t('rsms.simulator.stats.emptyRate'),
          value: formatSimulatorRate(stats.emptyRate)
        },
        {
          key: 'abnormalRate',
          label: this.$t('rsms.simulator.stats.abnormalRate'),
          value: formatSimulatorRate(stats.abnormalRate)
        }
      ]
    },
    extraStats() {
      return buildSimulatorExtraStats(this.stats && this.stats.stats)
    },
    latestByVinList() {
      if (!this.stats || !this.stats.online) return []
      return buildSimulatorLatestByVinList(this.stats && this.stats.stats)
    },
    detailIdentifierLabelKey() {
      return simulatorIdentifierLabelKey(this.detail && this.detail.messageType)
    },
    framesEmptyText() {
      return this.framesOffline ? this.$t('rsms.simulator.offlineNoData') : this.$t('rsms.simulator.frame.empty')
    },
    sessionsEmptyText() {
      return this.sessionsOffline ? this.$t('rsms.simulator.offlineNoData') : this.$t('rsms.simulator.session.empty')
    },
    checkEmptyText() {
      return this.checkOffline ? this.$t('rsms.simulator.offlineNoData') : this.$t('rsms.simulator.checkResult.empty')
    }
  },
  created() {
    this.loadStatus()
    this.loadStats()
    this.loadFrames()
    this.loadSessions()
    this.loadCheckResults()
  },
  methods: {
    safeText(value) {
      if (value === null || value === undefined || value === '') return '-'
      return String(value)
    },
    formatTime(value) {
      return formatSimulatorTime(value)
    },
    extractError(err, fallback) {
      if (!err) return fallback
      if (typeof err === 'string') return err || fallback
      if (err.message) return err.message
      const data = err.response && err.response.data
      if (data && (data.message || data.msg)) return data.message || data.msg
      return fallback
    },
    policyLabel(value) {
      const code = value === null || value === undefined ? '' : String(value).trim().toUpperCase()
      const key = 'rsms.simulator.policyOptions.' + code
      if (code && this.$te(key)) return this.$t(key)
      return simulatorPolicyLabel(value)
    },
    policyTagType(value) {
      return simulatorPolicyTagType(value)
    },
    validationStatusLabel(value) {
      const raw = value === null || value === undefined ? '' : String(value).trim().toUpperCase()
      const code = VALIDATION_ALIASES[raw] || raw
      const key = 'rsms.simulator.validationOptions.' + code
      if (code && this.$te(key)) return this.$t(key)
      return simulatorValidationStatusLabel(value)
    },
    validationStatusTagType(value) {
      return simulatorValidationStatusTagType(value)
    },
    invalidActionLabel(value) {
      const code = value === null || value === undefined ? '' : String(value).trim().toUpperCase()
      const key = 'rsms.simulator.invalidFrameActions.' + code
      if (code && this.$te(key)) return this.$t(key)
      if (code === 'IGNORE') return 'IGNORE'
      if (code === 'DISCONNECT') return 'DISCONNECT'
      return '-'
    },
    frameAckLabel(row) {
      return simulatorFrameAckLabel(row)
    },
    latestTimeCell(value) {
      if (!value) return '--'
      const text = formatSimulatorTime(value, '')
      return text || '--'
    },
    latestMessageCell(value) {
      if (!value) return '--'
      const text = simulatorMessageTypeLabel(value)
      return text && text !== '-' ? text : '--'
    },
    latestProtocolCell(value) {
      if (!value) return '--'
      const text = simulatorProtocolVersionLabel(value)
      return text && text !== '-' ? text : '--'
    },
    messageTypeLabel(value) {
      return simulatorMessageTypeLabel(value)
    },
    protocolVersionLabel(value) {
      return simulatorProtocolVersionLabel(value)
    },
    responseSentLabel(value) {
      const flag = toBoolFlag(value)
      if (flag === true) return this.$t('rsms.simulator.sent')
      if (flag === false) return this.$t('rsms.simulator.notSent')
      return '-'
    },
    responseSentTagType(value) {
      return simulatorResponseSentTagType(value)
    },
    loggedInLabel(value) {
      const flag = toBoolFlag(value)
      if (flag === true) return this.$t('rsms.simulator.loggedIn')
      if (flag === false) return this.$t('rsms.simulator.loggedOut')
      return '-'
    },
    loggedInTagType(value) {
      return simulatorLoggedInTagType(value)
    },
    maskUsername(row) {
      return maskSimulatorUsername(row)
    },
    maskUniqueCode(value) {
      return maskSimulatorUniqueCode(value)
    },
    configSummaryValue(item) {
      if (!item) return '-'
      if (item.key === 'policy' && item.code) return this.policyLabel(item.code)
      if (item.key === 'invalidFrameAction' && item.code) return this.invalidActionLabel(item.code)
      if (item.key === 'protocolVersion' && item.code) return this.protocolVersionLabel(item.code)
      if (item.key === 'expectedPasswordConfigured' && item.code) {
        return item.code === 'true' ? this.$t('rsms.simulator.configured') : this.$t('rsms.simulator.unconfigured')
      }
      if (item.key === 'persistenceEnabled' && item.code) {
        return item.code === 'true' ? this.$t('rsms.simulator.enabled') : this.$t('rsms.simulator.disabled')
      }
      return item.value
    },
    checkIssues(row) {
      if (!row) return '-'
      const issues = row.validationIssues !== undefined ? row.validationIssues : row.issues
      return formatSimulatorIssues(issues)
    },
    refreshAll() {
      this.loadStatus()
      this.loadStats()
      this.loadFrames()
      this.loadSessions()
      this.loadCheckResults()
    },
    loadStatus() {
      this.statusLoading = true
      this.statusError = ''
      getSimulatorStatus().then(response => {
        this.status = normalizeSimulatorStatus(response)
      }).catch(err => {
        this.status = null
        this.statusError = this.extractError(err, this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.statusLoading = false
      })
    },
    loadStats() {
      this.statsLoading = true
      this.statsError = ''
      getSimulatorStats().then(response => {
        this.stats = normalizeSimulatorStats(response)
      }).catch(err => {
        this.stats = null
        this.statsError = this.extractError(err, this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.statsLoading = false
      })
    },
    buildFrameParams() {
      return cleanSimulatorFrameQuery(Object.assign({}, this.frameQuery, { timeRange: this.frameTimeRange }))
    },
    loadFrames() {
      this.framesLoading = true
      this.framesError = ''
      listSimulatorFrames(this.buildFrameParams()).then(response => {
        const result = normalizeSimulatorFrameList(response)
        this.frameList = result.records
        this.frameTotal = result.total
        this.framesOffline = result.online ? '' : (result.message || this.$t('rsms.simulator.offlineTitle'))
      }).catch(err => {
        this.frameList = []
        this.frameTotal = 0
        this.framesError = this.extractError(err, this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.framesLoading = false
      })
    },
    handleQuery() {
      this.frameQuery.pageNum = 1
      this.loadFrames()
    },
    resetQuery() {
      this.frameQuery.pageNum = 1
      this.frameQuery.vin = ''
      this.frameQuery.messageType = undefined
      this.frameQuery.protocolVersion = undefined
      this.frameQuery.validationStatus = undefined
      this.frameQuery.sourceIp = undefined
      this.frameTimeRange = []
      this.handleQuery()
    },
    handleTabClick(tab) {
      const name = tab && tab.name ? tab.name : this.activeTab
      if (name === 'frames') this.loadFrames()
      else if (name === 'sessions') this.loadSessions()
      else if (name === 'checkResults') this.loadCheckResults()
    },
    handleDetail(row) {
      this.currentFrameId = row && row.id !== undefined && row.id !== null ? row.id : ''
      this.detailOpen = true
      this.loadFrameDetail(this.currentFrameId)
    },
    loadFrameDetail(id) {
      this.detailLoading = true
      this.detailError = ''
      this.detailOffline = ''
      this.detailNotFound = false
      this.detailNotFoundMessage = ''
      this.detail = {}
      this.detailDisplay = buildSimulatorFrameDetailDisplay(null)
      if (id === '' || id === null || id === undefined) {
        this.detailLoading = false
        this.detailNotFound = true
        this.detailNotFoundMessage = this.$t('rsms.simulator.frame.frameNotFound')
        return
      }
      getSimulatorFrame(id).then(response => {
        const result = normalizeSimulatorFrameDetail(response)
        if (!result.online) {
          this.detailOffline = result.message || this.$t('rsms.simulator.offlineTitle')
          return
        }
        if (result.notFound || !result.frame) {
          this.detailNotFound = true
          this.detailNotFoundMessage = result.message || this.$t('rsms.simulator.frame.frameNotFound')
          return
        }
        this.detail = result.frame
        this.detailDisplay = buildSimulatorFrameDetailDisplay(result.frame)
      }).catch(err => {
        this.detailError = this.extractError(err, this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.detailLoading = false
      })
    },
    loadSessions() {
      this.sessionsLoading = true
      this.sessionsError = ''
      listSimulatorSessions().then(response => {
        const result = normalizeSimulatorListResult(response)
        this.sessionList = result.records
        this.sessionsOffline = result.online ? '' : (result.message || this.$t('rsms.simulator.offlineTitle'))
      }).catch(err => {
        this.sessionList = []
        this.sessionsError = this.extractError(err, this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.sessionsLoading = false
      })
    },
    loadCheckResults() {
      this.checkLoading = true
      this.checkError = ''
      listSimulatorCheckResults(buildSimulatorCheckResultQuery(this.checkQuery)).then(response => {
        const result = normalizeSimulatorListResult(response)
        this.checkResultList = result.records
        this.checkOffline = result.online ? '' : (result.message || this.$t('rsms.simulator.offlineTitle'))
      }).catch(err => {
        this.checkResultList = []
        this.checkError = this.extractError(err, this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.checkLoading = false
      })
    },
    handleCheckQuery() {
      this.loadCheckResults()
    },
    resetCheckQuery() {
      this.checkQuery.vin = ''
      this.checkQuery.validationStatus = undefined
      this.checkQuery.messageType = undefined
      this.handleCheckQuery()
    },
    handleExport() {
      this.exportLoading = true
      const filter = Object.assign({}, this.frameQuery, { timeRange: this.frameTimeRange })
      exportSimulatorFrames(buildSimulatorExportQuery(filter)).then(response => {
        const result = normalizeSimulatorListResult(response)
        if (!result.online) {
          this.$modal.msgWarning(result.message || this.$t('rsms.simulator.offlineTitle'))
          return
        }
        if (!result.records.length) {
          this.$modal.msgWarning(this.$t('rsms.common.exportEmpty'))
          return
        }
        const csv = buildSimulatorFramesCsv(result.records, SIMULATOR_FRAME_EXPORT_COLUMNS)
        saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), simulatorCsvFileName())
        this.$modal.msgSuccess(this.$t('rsms.common.exportSuccess'))
      }).catch(err => {
        this.$modal.msgError(this.extractError(err, this.$t('rsms.common.loadFailed')))
      }).finally(() => {
        this.exportLoading = false
      })
    },
    handleOpenPolicy() {
      this.policyOpen = true
      this.policyError = ''
      this.policyLoading = true
      this.policyCurrentConfig = null
      const statusConfig = this.status && this.status.config ? this.status.config : null
      this.policyForm = buildSimulatorConfigForm(statusConfig)
      getSimulatorConfig().then(response => {
        const result = normalizeSimulatorConfigResponse(response)
        if (!result.online) {
          this.policyError = result.message || this.$t('rsms.simulator.offlineTitle')
          if (statusConfig) {
            this.policyCurrentConfig = statusConfig
            this.policyForm = buildSimulatorConfigForm(statusConfig)
          }
          return
        }
        this.policyCurrentConfig = result.config || statusConfig
        this.policyForm = buildSimulatorConfigForm(this.policyCurrentConfig)
      }).catch(err => {
        this.policyError = this.extractError(err, this.$t('rsms.common.loadFailed'))
        if (statusConfig) {
          this.policyCurrentConfig = statusConfig
          this.policyForm = buildSimulatorConfigForm(statusConfig)
        }
      }).finally(() => {
        this.policyLoading = false
      })
    },
    submitPolicy() {
      if (this.policySubmitLoading) return
      const validationKey = validateSimulatorConfigForm(this.policyForm)
      if (validationKey) {
        this.$modal.msgError(this.$t('rsms.simulator.validation.' + validationKey))
        return
      }
      this.$modal.confirm(this.$t('rsms.simulator.policyConfirm')).then(() => {
        if (this.policySubmitLoading) return
        const payload = buildSimulatorConfigPayload(this.policyForm)
        this.policySubmitLoading = true
        this.policyError = ''
        return updateSimulatorConfig(payload).then(response => {
          const result = normalizeSimulatorConfigResponse(response)
          if (!result.online) {
            const message = result.message || this.$t('rsms.simulator.offlineTitle')
            this.policyError = message
            this.$modal.msgWarning(message)
            this.loadStatus()
            this.loadStats()
            return
          }
          this.policyCurrentConfig = result.config || this.policyCurrentConfig
          this.$modal.msgSuccess(this.$t('rsms.simulator.policyUpdateSuccess'))
          this.policyOpen = false
          this.refreshAll()
        }).catch(err => {
          const message = this.extractError(err, this.$t('rsms.common.loadFailed'))
          this.policyError = message
          this.$modal.msgError(message)
        }).finally(() => {
          this.policySubmitLoading = false
        })
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.simulator-page .sim-card {
  margin-bottom: 16px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  background: #FFFFFF;
}
.sim-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.sim-card-title {
  font-size: 16px;
  font-weight: 600;
  color: #0F172A;
}
.sim-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sim-checked-at {
  color: #64748B;
  font-size: 12px;
}
.sim-alert {
  margin-bottom: 12px;
}
.sim-online-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.sim-online-message {
  color: #64748B;
  font-size: 13px;
}
.sim-config-desc {
  margin-top: 4px;
}
.sim-stat-cards {
  margin-bottom: 4px;
}
.sim-stat-card {
  margin-bottom: 12px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
}
.sim-stat-label {
  color: #64748B;
  font-size: 12px;
  line-height: 18px;
}
.sim-stat-value {
  color: #0F172A;
  font-size: 24px;
  font-weight: 600;
  margin-top: 6px;
  word-break: break-all;
}
.sim-extra-stats {
  margin-top: 8px;
  min-width: 0;
}
.sim-extra-desc {
  table-layout: fixed;
  width: 100%;
}
.sim-extra-desc ::v-deep .el-descriptions__body {
  table-layout: fixed;
  width: 100%;
}
.sim-extra-desc ::v-deep table {
  table-layout: fixed;
  width: 100%;
}
.sim-extra-desc ::v-deep .el-descriptions-item__cell,
.sim-extra-desc ::v-deep .el-descriptions-item__content {
  word-break: break-all;
  white-space: normal;
  max-width: 100%;
}
.sim-latest-section {
  margin-top: 12px;
  min-width: 0;
}
.sim-latest-table {
  width: 100%;
}
.sim-latest-empty {
  padding: 8px 0;
  color: #94A3B8;
  font-size: 12px;
}
.sim-extra-title {
  margin: 8px 0;
  color: #475569;
  font-size: 13px;
  font-weight: 500;
}
.sim-sub-text {
  margin-top: 4px;
  color: #64748B;
  font-size: 12px;
}
.sim-label-tip {
  margin-left: 4px;
  color: #909399;
  cursor: pointer;
}
.sim-detail-hint {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
.drawer-body {
  padding: 8px 0 24px;
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #0F172A;
  margin: 16px 0 8px;
}
.section-title:first-child {
  margin-top: 0;
}
.code-block {
  margin: 0;
  padding: 8px;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  max-height: 180px;
  overflow: auto;
  background: #F8FAFC;
  border: 1px solid #E2E8F0;
  border-radius: 4px;
}
.issue-block {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
}
</style>
