<template>
  <div class="app-container rsms-page">
    <!-- 页面权限（菜单下发）：iov:rsms:clientPlatform:list -->
    <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" v-show="showSearch">
      <el-form-item :label="$t('rsms.common.keyword')" prop="keyword">
        <el-input
          v-model="queryParams.keyword"
          :placeholder="$t('rsms.common.keywordPlaceholder')"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item :label="$t('rsms.clientPlatform.serverPlatformCode')" prop="serverPlatformCode">
        <el-select
          v-model="queryParams.serverPlatformCode"
          :placeholder="$t('rsms.common.selectPlaceholder')"
          clearable
          filterable
          style="width: 170px"
        >
          <el-option
            v-for="item in serverPlatformOptions"
            :key="item.code"
            :label="optionLabel(item)"
            :value="item.code"
          />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.clientPlatform.uniqueCode')" prop="uniqueCode">
        <el-input v-model="queryParams.uniqueCode" clearable style="width: 160px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item :label="$t('rsms.clientPlatform.enable')" prop="enable">
        <el-select v-model="queryParams.enable" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 120px">
          <el-option v-for="item in enabledOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item :label="$t('rsms.platform.accessStatus')" prop="accessStatus">
        <el-select v-model="queryParams.accessStatus" :placeholder="$t('rsms.common.selectPlaceholder')" clearable style="width: 140px">
          <el-option v-for="item in accessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">{{ $t('rsms.common.search') }}</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">{{ $t('rsms.common.reset') }}</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAdd"
          v-hasPermi="['iov:rsms:clientPlatform:add']"
        >{{ $t('rsms.common.add') }}</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
    </el-row>

    <el-alert
      v-if="loadError"
      :title="loadError"
      type="error"
      show-icon
      :closable="false"
      class="rsms-error"
    >
      <el-button type="text" @click="getList">{{ $t('rsms.common.retry') }}</el-button>
    </el-alert>

    <el-table v-loading="loading" :data="list" :empty-text="$t('rsms.common.noData')" border>
      <el-table-column :label="$t('rsms.clientPlatform.serverPlatformCode')" min-width="150" show-overflow-tooltip>
        <template slot-scope="scope">
          <div>{{ safeText(scope.row.serverPlatformCode) }}</div>
          <div class="sub-text">{{ safeText(scope.row.serverPlatformName) }}</div>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.clientPlatform.uniqueCode')" prop="uniqueCode" min-width="150" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.clientPlatform.collectFrequency')" prop="collectFrequency" width="100" align="center" />
      <el-table-column :label="$t('rsms.clientPlatform.reportFrequency')" prop="reportFrequency" width="100" align="center" />
      <el-table-column :label="$t('rsms.clientPlatform.encryptType')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="encryptTypeTagType(scope.row.encryptType)" size="mini">
            {{ scope.row.encryptTypeName || encryptTypeLabel(scope.row.encryptType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.clientPlatform.encryptKey')" width="150" align="center">
        <template slot-scope="scope">{{ encryptKeyDisplay(scope.row) }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.clientPlatform.enable')" width="80" align="center">
        <template slot-scope="scope">
          <el-tag :type="isEnabled(scope.row.enable) ? 'success' : 'info'" size="mini">{{ enabledLabel(scope.row.enable) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.clientPlatform.hostname')" prop="hostname" min-width="130" show-overflow-tooltip />
      <el-table-column :label="$t('rsms.platform.accessStatus')" width="110" align="center">
        <template slot-scope="scope">
          <el-tag :type="accessStatusTagType(scope.row.accessStatus)" size="mini">{{ accessStatusLabel(scope.row.accessStatus) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.clientPlatform.sessionState')" width="100" align="center">
        <template slot-scope="scope">
          <el-tag :type="sessionStateTagType(sessionStateOf(scope.row))" size="mini">{{ sessionStateLabel(sessionStateOf(scope.row)) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.clientPlatform.accountCount')" width="90" align="center">
        <template slot-scope="scope">{{ safeText(scope.row.accountCount, '0') }}</template>
      </el-table-column>
      <el-table-column :label="$t('rsms.clientPlatform.lastTest')" min-width="190" show-overflow-tooltip>
        <template slot-scope="scope">
          <div>{{ formatTime(scope.row.lastTestTime) }}</div>
          <el-tag :type="scope.row.lastTestSuccess ? 'success' : 'danger'" size="mini">
            {{ scope.row.lastTestSuccess ? $t('rsms.platform.testSuccess') : $t('rsms.platform.testFailed') }}
          </el-tag>
          <span class="test-message">{{ safeText(scope.row.lastTestMessage) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="$t('rsms.common.actions')" width="470" align="center" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:query']"
          >{{ $t('rsms.common.detail') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleEdit(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:edit']"
          >{{ $t('rsms.common.edit') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-connection"
            :loading="isTesting(scope.row)"
            @click="handleTest(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:test']"
          >{{ $t('rsms.common.test') }}</el-button>
          <el-button
            size="mini"
            type="text"
            :icon="isEnabled(scope.row.enable) ? 'el-icon-video-pause' : 'el-icon-video-play'"
            @click="handleToggleEnable(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:edit']"
          >{{ isEnabled(scope.row.enable) ? $t('rsms.clientPlatform.disable') : $t('rsms.clientPlatform.enableAction') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-user"
            @click="handleOpenAccounts(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:query']"
          >{{ $t('rsms.clientPlatform.accounts') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-time"
            @click="handleOpenLoginHistory(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:query']"
          >{{ $t('rsms.clientPlatform.loginHistory') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-cpu"
            @click="handleOpenSession(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:query']"
          >{{ $t('rsms.clientPlatform.sessionTitle') }}</el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['iov:rsms:clientPlatform:delete']"
          >{{ $t('rsms.common.delete') }}</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 详情抽屉 -->
    <detail-drawer :visible.sync="detailOpen" :title="$t('rsms.common.detail')" size="700px">
      <div v-loading="detailLoading" class="drawer-body">
        <el-alert v-if="detailError" :title="detailError" type="error" show-icon :closable="false" />
        <el-descriptions v-else :column="1" border size="small">
          <el-descriptions-item :label="$t('rsms.clientPlatform.serverPlatformCode')">
            {{ safeText(detail.serverPlatformCode) }} / {{ safeText(detail.serverPlatformName) }}
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.uniqueCode')">{{ safeText(detail.uniqueCode) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.collectFrequency')">{{ safeText(detail.collectFrequency) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.reportFrequency')">{{ safeText(detail.reportFrequency) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.encryptType')">
            {{ detail.encryptTypeName || encryptTypeLabel(detail.encryptType) }}
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.encryptKey')">{{ encryptKeyDisplay(detail) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.enable')">{{ enabledLabel(detail.enable) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.hostname')">{{ safeText(detail.hostname) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.description')">{{ safeText(detail.description) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.vehicleScope')"><pre class="json-block">{{ prettyJson(detail.vehicleScope) }}</pre></el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.messageMapping')"><pre class="json-block">{{ prettyJson(detail.messageMapping) }}</pre></el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.platform.accessStatus')">{{ accessStatusLabel(detail.accessStatus) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.sessionState')">{{ sessionStateLabel(sessionStateOf(detail)) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.accountCount')">{{ safeText(detail.accountCount, '0') }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.lastTest')">
            {{ formatTime(detail.lastTestTime) }} / {{ detail.lastTestSuccess ? $t('rsms.platform.testSuccess') : $t('rsms.platform.testFailed') }} / {{ safeText(detail.lastTestMessage) }}
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.lastConnectedTime')">{{ formatTime(detail.lastConnectedTime) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.certExpireTime')">{{ formatTime(detail.certExpireTime) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.rowVersion')">{{ safeText(detail.rowVersion) }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </detail-drawer>

    <!-- 新增/编辑弹窗 -->
    <el-dialog :title="formTitle" :visible.sync="open" width="740px" append-to-body :close-on-click-modal="false" @close="cancel">
      <el-form ref="form" :model="form" :rules="rules" label-width="130px" size="small">
        <el-form-item :label="$t('rsms.clientPlatform.serverPlatformCode')" prop="serverPlatformCode">
          <el-select v-model="form.serverPlatformCode" filterable style="width: 100%">
            <el-option
              v-for="item in serverPlatformOptions"
              :key="item.code"
              :label="optionLabel(item)"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.uniqueCode')" prop="uniqueCode">
          <el-input v-model="form.uniqueCode" maxlength="255" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.collectFrequency')" prop="collectFrequency">
          <el-input-number v-model="form.collectFrequency" :min="1" :max="32767" controls-position="right" style="width: 200px" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.reportFrequency')" prop="reportFrequency">
          <el-input-number v-model="form.reportFrequency" :min="1" :max="32767" controls-position="right" style="width: 200px" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.encryptType')" prop="encryptType">
          <el-select v-model="form.encryptType" style="width: 100%">
            <el-option v-for="item in encryptTypeOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.encryptKey')" prop="encryptKey">
          <el-input
            v-model="form.encryptKey"
            type="password"
            :placeholder="$t('rsms.clientPlatform.encryptKeyPlaceholder')"
            autocomplete="new-password"
          />
          <div class="form-tip">{{ $t('rsms.clientPlatform.encryptKeyStatus') }}: {{ currentEncryptKey }}</div>
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.enable')" prop="enable">
          <el-switch v-model="form.enable" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.hostname')" prop="hostname">
          <el-input v-model="form.hostname" maxlength="255" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.description')" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.vehicleScope')" prop="vehicleScope">
          <el-input v-model="form.vehicleScope" type="textarea" :rows="2" :placeholder="$t('rsms.platform.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.messageMapping')" prop="messageMapping">
          <el-input v-model="form.messageMapping" type="textarea" :rows="3" :placeholder="$t('rsms.platform.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.platform.accessStatus')" prop="accessStatus">
          <el-select v-model="form.accessStatus" style="width: 100%">
            <el-option v-for="item in accessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="cancel">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button type="primary" size="small" :loading="submitLoading" @click="submitForm">{{ $t('rsms.common.save') }}</el-button>
      </div>
    </el-dialog>

    <!-- 账号管理 -->
    <el-dialog :title="$t('rsms.clientPlatform.accountsTitle')" :visible.sync="accountsOpen" width="720px" append-to-body>
      <div class="dialog-toolbar">
        <span class="dialog-title-extra">{{ currentClientLabel }}</span>
        <el-button
          type="primary"
          plain
          icon="el-icon-plus"
          size="mini"
          @click="handleAddAccount"
          v-hasPermi="['iov:rsms:clientPlatform:add']"
        >{{ $t('rsms.common.add') }}</el-button>
      </div>
      <el-alert v-if="accountsError" :title="accountsError" type="error" show-icon :closable="false" class="rsms-error" />
      <el-table v-loading="accountsLoading" :data="accounts" :empty-text="$t('rsms.common.noData')" border size="mini">
        <el-table-column :label="$t('rsms.clientPlatform.accountUsername')" prop="username" min-width="120" show-overflow-tooltip />
        <el-table-column :label="$t('rsms.clientPlatform.accountPassword')" width="150" align="center">
          <template slot-scope="scope">{{ accountPasswordDisplay(scope.row) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.accountUseLimit')" prop="useLimit" width="90" align="center" />
        <el-table-column :label="$t('rsms.clientPlatform.accountEnable')" width="80" align="center">
          <template slot-scope="scope">
            <el-tag :type="isEnabled(scope.row.enable) ? 'success' : 'info'" size="mini">{{ enabledLabel(scope.row.enable) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.accountSort')" prop="sort" width="70" align="center" />
        <el-table-column :label="$t('rsms.clientPlatform.description')" prop="description" min-width="120" show-overflow-tooltip />
        <el-table-column :label="$t('rsms.common.actions')" width="150" align="center">
          <template slot-scope="scope">
            <el-button
              size="mini"
              type="text"
              @click="handleEditAccount(scope.row)"
              v-hasPermi="['iov:rsms:clientPlatform:edit']"
            >{{ $t('rsms.common.edit') }}</el-button>
            <el-button
              size="mini"
              type="text"
              @click="handleDeleteAccount(scope.row)"
              v-hasPermi="['iov:rsms:clientPlatform:delete']"
            >{{ $t('rsms.common.delete') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div slot="footer">
        <el-button size="small" @click="accountsOpen = false">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>

    <!-- 新增/编辑账号 -->
    <el-dialog :title="accountFormTitle" :visible.sync="accountOpen" width="540px" append-to-body :close-on-click-modal="false">
      <el-form ref="accountForm" :model="accountForm" :rules="accountRules" label-width="110px" size="small">
        <el-form-item :label="$t('rsms.clientPlatform.accountUsername')" prop="username">
          <el-input v-model="accountForm.username" maxlength="128" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.accountPassword')" prop="password">
          <el-input
            v-model="accountForm.password"
            type="password"
            :placeholder="$t('rsms.clientPlatform.accountPasswordPlaceholder')"
            autocomplete="new-password"
          />
          <div class="form-tip">{{ $t('rsms.clientPlatform.accountPassword') }}: {{ currentAccountPassword }}</div>
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.accountUseLimit')" prop="useLimit">
          <el-input-number v-model="accountForm.useLimit" :min="0" controls-position="right" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.accountEnable')" prop="enable">
          <el-switch v-model="accountForm.enable" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.accountSort')" prop="sort">
          <el-input-number v-model="accountForm.sort" :min="0" controls-position="right" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.description')" prop="description">
          <el-input v-model="accountForm.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button size="small" @click="accountOpen = false">{{ $t('rsms.common.cancel') }}</el-button>
        <el-button type="primary" size="small" :loading="accountSubmitLoading" @click="submitAccount">{{ $t('rsms.common.save') }}</el-button>
      </div>
    </el-dialog>

    <!-- 登录历史 -->
    <el-dialog :title="$t('rsms.clientPlatform.loginHistoryTitle')" :visible.sync="loginHistoryOpen" width="860px" append-to-body>
      <div class="dialog-toolbar">
        <span class="dialog-title-extra">{{ currentClientLabel }}</span>
      </div>
      <el-alert v-if="loginHistoryError" :title="loginHistoryError" type="error" show-icon :closable="false" class="rsms-error" />
      <el-table v-loading="loginHistoryLoading" :data="loginHistoryList" :empty-text="$t('rsms.common.noData')" border size="mini">
        <el-table-column :label="$t('rsms.clientPlatform.accountUsername')" prop="username" min-width="120" show-overflow-tooltip />
        <el-table-column :label="$t('rsms.clientPlatform.hostname')" prop="hostname" min-width="130" show-overflow-tooltip />
        <el-table-column :label="$t('rsms.clientPlatform.loginTime')" width="150" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.loginTime) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.loginSn')" prop="loginSn" width="80" align="center" />
        <el-table-column :label="$t('rsms.clientPlatform.loginResult')" width="90" align="center">
          <template slot-scope="scope">
            <el-tag :type="loginResultTagType(scope.row.loginResult)" size="mini">{{ loginResultLabel(scope.row.loginResult) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.failureReason')" prop="failureReason" width="110" align="center" />
        <el-table-column :label="$t('rsms.clientPlatform.failureCount')" prop="failureCount" width="90" align="center" />
        <el-table-column :label="$t('rsms.clientPlatform.logoutTime')" width="150" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.logoutTime) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.description')" prop="description" min-width="120" show-overflow-tooltip />
      </el-table>
      <pagination
        v-show="loginHistoryTotal > 0"
        :total="loginHistoryTotal"
        :page.sync="loginHistoryQuery.pageNum"
        :limit.sync="loginHistoryQuery.pageSize"
        @pagination="getLoginHistory"
      />
      <div slot="footer">
        <el-button size="small" @click="loginHistoryOpen = false">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>

    <!-- 会话状态与命令 -->
    <el-dialog :title="$t('rsms.clientPlatform.sessionTitle')" :visible.sync="sessionOpen" width="900px" append-to-body>
      <div class="dialog-toolbar">
        <span class="dialog-title-extra">{{ currentClientLabel }}</span>
        <el-button type="text" icon="el-icon-refresh" size="mini" @click="loadSessionAndCommands">{{ $t('rsms.common.retry') }}</el-button>
      </div>
      <el-alert v-if="sessionError" :title="sessionError" type="error" show-icon :closable="false" class="rsms-error" />
      <div v-loading="sessionLoading">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item :label="$t('rsms.clientPlatform.sessionState')">
            <el-tag :type="sessionStateTagType(sessionData.state)" size="mini">{{ sessionStateLabel(sessionData.state) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.sessionId')">{{ safeText(sessionData.sessionId) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.remoteAddress')">{{ safeText(sessionData.remoteAddress) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.connectedAt')">{{ formatTime(sessionData.connectedAt) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.lastHeartbeatAt')">{{ formatTime(sessionData.lastHeartbeatAt) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.lastLoginSn')">{{ safeText(sessionData.lastLoginSn) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.failureCount')">{{ safeText(sessionData.failureCount, '0') }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.nextRetryAt')">{{ formatTime(sessionData.nextRetryAt) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('rsms.clientPlatform.lastError')" :span="2">{{ safeText(sessionData.lastError) }}</el-descriptions-item>
        </el-descriptions>
      </div>

      <div class="section-title">{{ $t('rsms.clientPlatform.sendCommand') }}</div>
      <el-form :model="commandForm" size="small" :inline="true" class="command-form">
        <el-form-item :label="$t('rsms.clientPlatform.cmdType')">
          <el-select v-model="commandForm.cmdType" style="width: 150px">
            <el-option v-for="item in commandTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.cmdPayload')">
          <el-input v-model="commandForm.payload" style="width: 220px" :placeholder="$t('rsms.platform.jsonPlaceholder')" />
        </el-form-item>
        <el-form-item :label="$t('rsms.clientPlatform.traceId')">
          <el-input v-model="commandForm.traceId" style="width: 140px" />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            size="mini"
            :loading="commandSubmitLoading"
            @click="submitCommand"
            v-hasPermi="['iov:rsms:clientPlatform:edit']"
          >{{ $t('rsms.clientPlatform.sendCommand') }}</el-button>
        </el-form-item>
      </el-form>

      <div class="section-title">{{ $t('rsms.clientPlatform.commands') }}</div>
      <el-alert v-if="commandError" :title="commandError" type="error" show-icon :closable="false" class="rsms-error" />
      <el-table v-loading="commandsLoading" :data="commands" :empty-text="$t('rsms.common.noData')" border size="mini">
        <el-table-column :label="$t('rsms.clientPlatform.commandId')" prop="commandId" min-width="140" show-overflow-tooltip />
        <el-table-column :label="$t('rsms.clientPlatform.cmdType')" width="120" align="center">
          <template slot-scope="scope">{{ commandTypeLabel(scope.row.cmdType) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.cmdStatus')" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="commandStatusTagType(scope.row.status)" size="mini">{{ commandStatusLabel(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.sentAt')" width="150" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.sentAt) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.ackAt')" width="150" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.ackAt) }}</template>
        </el-table-column>
        <el-table-column :label="$t('rsms.clientPlatform.retryCount')" prop="retryCount" width="90" align="center" />
        <el-table-column :label="$t('rsms.clientPlatform.lastError')" prop="error" min-width="150" show-overflow-tooltip />
        <el-table-column :label="$t('rsms.clientPlatform.traceId')" prop="traceId" min-width="120" show-overflow-tooltip />
      </el-table>
      <pagination
        v-show="commandTotal > 0"
        :total="commandTotal"
        :page.sync="commandQuery.pageNum"
        :limit.sync="commandQuery.pageSize"
        @pagination="getCommands"
      />
      <div slot="footer">
        <el-button size="small" @click="sessionOpen = false">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>

    <!-- 连通性测试结果 -->
    <el-dialog :title="$t('rsms.platform.testTitle')" :visible.sync="testDialog.visible" width="520px" append-to-body>
      <el-alert
        :type="testDialog.success ? 'success' : 'error'"
        :title="testDialog.success ? $t('rsms.platform.testSuccess') : $t('rsms.platform.testFailed')"
        :description="testDialog.message"
        show-icon
        :closable="false"
      />
      <div class="test-meta">
        <div>{{ $t('rsms.platform.testMessage') }}: {{ safeText(testDialog.diagnostic || testDialog.message) }}</div>
        <div>{{ $t('rsms.platform.testedAt') }}: {{ formatTime(testDialog.testedAt) }}</div>
      </div>
      <div slot="footer">
        <el-button type="primary" size="small" @click="testDialog.visible = false">{{ $t('rsms.common.confirm') }}</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
// 页面权限（菜单下发）：iov:rsms:clientPlatform:list
// 按钮权限：iov:rsms:clientPlatform:query / add / edit / delete / test
// 账号/登录历史/会话复用 query/add/edit/delete；语义：客户端平台 = 企业侧接入客户端实例（数据发送方）。
import {
  listClientPlatforms,
  getClientPlatform,
  addClientPlatform,
  updateClientPlatform,
  deleteClientPlatform,
  testClientPlatform,
  enableClientPlatform,
  disableClientPlatform,
  listClientPlatformAccounts,
  addClientPlatformAccount,
  updateClientPlatformAccount,
  deleteClientPlatformAccount,
  listClientPlatformLoginHistory,
  getClientPlatformSession,
  listClientPlatformCommands,
  createClientPlatformCommand,
  listServerPlatformOptions
} from '@/api/iov/rsms'
import {
  ENABLED_OPTIONS,
  ACCESS_STATUS_OPTIONS,
  ENCRYPT_TYPE_OPTIONS,
  COMMAND_TYPE_OPTIONS,
  normalizePageResponse,
  normalizeListResponse,
  unwrapApiData,
  cleanQueryParams,
  buildClientPlatformPayload,
  validateClientPlatformForm,
  isVersionConflictError,
  applyLatestRowVersion,
  buildClientPlatformAccountPayload,
  validateClientPlatformAccountForm,
  buildClientPlatformCommandPayload,
  validateClientPlatformCommandForm,
  encryptKeyDisplay,
  encryptTypeLabel,
  encryptTypeTagType,
  accountPasswordDisplay,
  sessionStateLabel,
  sessionStateTagType,
  commandStatusLabel,
  commandStatusTagType,
  commandTypeLabel,
  loginResultLabel,
  loginResultTagType,
  enabledLabel,
  accessStatusLabel,
  accessStatusTagType,
  connectivityResult,
  normalizeBoolean,
  prettyJson,
  safeText
} from '@/utils/iov/rsms'

function defaultForm() {
  return {
    id: undefined,
    serverPlatformCode: '',
    uniqueCode: '',
    collectFrequency: 10,
    reportFrequency: 30,
    encryptType: 1,
    encryptKey: '',
    enable: true,
    hostname: '',
    description: '',
    vehicleScope: '',
    messageMapping: '',
    accessStatus: 'PENDING',
    rowVersion: undefined
  }
}

function defaultAccountForm() {
  return {
    id: undefined,
    username: '',
    password: '',
    useLimit: 0,
    enable: true,
    sort: 99,
    description: '',
    rowVersion: undefined
  }
}

function toJsonText(value) {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch (e) {
    return String(value)
  }
}

export default {
  name: 'RsmsClientPlatform',
  data() {
    return {
      loading: false,
      detailLoading: false,
      submitLoading: false,
      testLoadingId: null,
      showSearch: true,
      loadError: '',
      total: 0,
      list: [],
      serverPlatformOptions: [],
      enabledOptions: ENABLED_OPTIONS,
      accessStatusOptions: ACCESS_STATUS_OPTIONS,
      encryptTypeOptions: ENCRYPT_TYPE_OPTIONS,
      commandTypeOptions: COMMAND_TYPE_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        keyword: undefined,
        serverPlatformCode: undefined,
        uniqueCode: undefined,
        enable: undefined,
        accessStatus: undefined
      },
      detailOpen: false,
      detailError: '',
      detail: {},
      open: false,
      formTitle: '',
      form: defaultForm(),
      currentEncryptKey: '未配置',
      rules: {
        serverPlatformCode: [{ required: true, message: '请选择服务端平台', trigger: 'change' }],
        uniqueCode: [{ required: true, message: '请输入企业唯一识别码', trigger: 'blur' }],
        encryptType: [{ required: true, message: '请选择加密方式', trigger: 'change' }]
      },
      testDialog: {
        visible: false,
        success: false,
        message: '',
        diagnostic: '',
        testedAt: ''
      },
      // 账号
      accountsOpen: false,
      accountsLoading: false,
      accountsError: '',
      accounts: [],
      currentClientId: undefined,
      currentClientLabel: '',
      accountOpen: false,
      accountFormTitle: '',
      accountSubmitLoading: false,
      accountForm: defaultAccountForm(),
      currentAccountPassword: '未配置',
      accountRules: {
        username: [{ required: true, message: '请输入账号用户名', trigger: 'blur' }]
      },
      // 登录历史
      loginHistoryOpen: false,
      loginHistoryLoading: false,
      loginHistoryError: '',
      loginHistoryList: [],
      loginHistoryTotal: 0,
      loginHistoryQuery: { pageNum: 1, pageSize: 10 },
      // 会话与命令
      sessionOpen: false,
      sessionLoading: false,
      sessionError: '',
      sessionData: {},
      commandForm: { cmdType: 'LOGIN', payload: '', traceId: '' },
      commandSubmitLoading: false,
      commandsLoading: false,
      commandError: '',
      commands: [],
      commandTotal: 0,
      commandQuery: { pageNum: 1, pageSize: 10 }
    }
  },
  created() {
    this.loadServerPlatformOptions()
    this.getList()
  },
  methods: {
    isEnabled: normalizeBoolean,
    enabledLabel,
    accessStatusLabel,
    accessStatusTagType,
    encryptTypeLabel,
    encryptTypeTagType,
    sessionStateLabel,
    sessionStateTagType,
    commandStatusLabel,
    commandStatusTagType,
    commandTypeLabel,
    loginResultLabel,
    loginResultTagType,
    encryptKeyDisplay,
    accountPasswordDisplay,
    prettyJson,
    safeText,
    optionLabel(item) {
      if (!item) return ''
      return (item.code || '') + (item.name ? ' - ' + item.name : '')
    },
    sessionStateOf(row) {
      if (!row) return undefined
      if (row.sessionState) return row.sessionState
      if (row.session && row.session.state) return row.session.state
      return row.state
    },
    isTesting(row) {
      if (this.testLoadingId === null || this.testLoadingId === undefined) return false
      if (!row || row.id === undefined || row.id === null) return false
      return String(this.testLoadingId) === String(row.id)
    },
    formatTime(value) {
      if (!value) return '--'
      const formatted = this.parseTime(value, '{y}-{m}-{d} {h}:{i}:{s}')
      return formatted || String(value)
    },
    buildQuery() {
      return cleanQueryParams(this.queryParams)
    },
    loadServerPlatformOptions() {
      listServerPlatformOptions().then(response => {
        this.serverPlatformOptions = normalizeListResponse(response)
      }).catch(() => {
        this.serverPlatformOptions = []
      })
    },
    getList() {
      this.loading = true
      this.loadError = ''
      listClientPlatforms(this.buildQuery()).then(response => {
        const page = normalizePageResponse(response)
        this.list = page.records
        this.total = page.total
      }).catch(err => {
        this.list = []
        this.total = 0
        this.loadError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams.keyword = undefined
      this.queryParams.serverPlatformCode = undefined
      this.queryParams.uniqueCode = undefined
      this.queryParams.enable = undefined
      this.queryParams.accessStatus = undefined
      this.handleQuery()
    },
    loadDetail(id) {
      return getClientPlatform(id).then(response => unwrapApiData(response) || {})
    },
    handleDetail(row) {
      this.detailOpen = true
      this.detailError = ''
      this.detail = {}
      this.detailLoading = true
      this.loadDetail(row.id).then(data => {
        this.detail = data
      }).catch(err => {
        this.detailError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.detailLoading = false
      })
    },
    handleAdd() {
      this.form = defaultForm()
      this.currentEncryptKey = encryptKeyDisplay(null)
      this.formTitle = this.$t('rsms.common.add') + ' - ' + this.$t('rsms.clientPlatform.title')
      this.open = true
      if (this.serverPlatformOptions.length === 0) this.loadServerPlatformOptions()
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    handleEdit(row) {
      this.form = defaultForm()
      this.form.id = row.id
      this.formTitle = this.$t('rsms.common.edit') + ' - ' + this.$t('rsms.clientPlatform.title')
      this.open = true
      this.currentEncryptKey = encryptKeyDisplay(row)
      this.submitLoading = true
      this.loadDetail(row.id).then(data => {
        this.form.serverPlatformCode = data.serverPlatformCode || ''
        this.form.uniqueCode = data.uniqueCode || ''
        this.form.collectFrequency = data.collectFrequency !== undefined && data.collectFrequency !== null ? Number(data.collectFrequency) : 0
        this.form.reportFrequency = data.reportFrequency !== undefined && data.reportFrequency !== null ? Number(data.reportFrequency) : 0
        this.form.encryptType = data.encryptType !== undefined && data.encryptType !== null ? Number(data.encryptType) : 1
        this.form.enable = normalizeBoolean(data.enable, true)
        this.form.hostname = data.hostname || ''
        this.form.description = data.description || ''
        this.form.vehicleScope = toJsonText(data.vehicleScope)
        this.form.messageMapping = toJsonText(data.messageMapping)
        this.form.accessStatus = data.accessStatus || 'PENDING'
        this.form.rowVersion = data.rowVersion
        // 密钥只写：编辑时清空 encryptKey，不回显明文
        this.form.encryptKey = ''
        this.currentEncryptKey = encryptKeyDisplay(data)
      }).catch(err => {
        this.$modal.msgError((err && err.message) || this.$t('rsms.common.loadFailed'))
      }).finally(() => {
        this.submitLoading = false
      })
    },
    cancel() {
      this.open = false
      this.form = defaultForm()
    },
    validateJsonField(value, label) {
      if (value === null || value === undefined || String(value).trim() === '') return ''
      try {
        JSON.parse(String(value))
        return ''
      } catch (e) {
        return label + ' ' + this.$t('rsms.platform.jsonInvalid')
      }
    },
    submitForm() {
      if (!this.$refs.form) return
      this.$refs.form.validate(valid => {
        if (!valid) return
        const isEdit = Boolean(this.form.id)
        const error = validateClientPlatformForm(this.form)
        if (error) {
          this.$modal.msgError(error)
          return
        }
        const jsonError = this.validateJsonField(this.form.vehicleScope, this.$t('rsms.platform.vehicleScope')) ||
          this.validateJsonField(this.form.messageMapping, this.$t('rsms.platform.messageMapping'))
        if (jsonError) {
          this.$modal.msgError(jsonError)
          return
        }
        this.submitLoading = true
        // 编辑保存遇到 610003 版本冲突：拉取最新 rowVersion，仅更新版本号并重试一次
        const submitOnce = allowRetry => {
          const payload = buildClientPlatformPayload(this.form, isEdit)
          const request = isEdit
            ? updateClientPlatform(this.form.id, payload)
            : addClientPlatform(payload)
          return request.catch(err => {
            if (!allowRetry || !isEdit || !isVersionConflictError(err)) return Promise.reject(err)
            return getClientPlatform(this.form.id).then(response => {
              if (!applyLatestRowVersion(this.form, response)) return Promise.reject(err)
              return submitOnce(false)
            })
          })
        }
        submitOnce(isEdit).then(() => {
          this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
          this.open = false
          this.getList()
        }).catch(() => {}).finally(() => {
          this.submitLoading = false
        })
      })
    },
    handleDelete(row) {
      this.$modal.confirm(this.$t('rsms.common.deleteConfirm')).then(() => {
        return deleteClientPlatform(row.id)
      }).then(() => {
        this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
        this.getList()
      }).catch(() => {})
    },
    handleToggleEnable(row) {
      const enabled = normalizeBoolean(row.enable, false)
      const actionText = enabled ? this.$t('rsms.clientPlatform.disable') : this.$t('rsms.clientPlatform.enableAction')
      this.$modal.confirm(this.$t('rsms.common.confirm') + ' ' + actionText + '?').then(() => {
        return enabled ? disableClientPlatform(row.id) : enableClientPlatform(row.id)
      }).then(() => {
        this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
        this.getList()
      }).catch(() => {})
    },
    handleTest(row) {
      this.testLoadingId = row.id
      testClientPlatform(row.id).then(response => {
        const result = connectivityResult(unwrapApiData(response))
        this.testDialog = {
          visible: true,
          success: result.success,
          message: result.message,
          diagnostic: result.diagnostic,
          testedAt: result.testedAt
        }
        if (result.success) {
          this.$modal.msgSuccess(this.$t('rsms.platform.testSuccess'))
        } else {
          this.$modal.msgError(result.message || this.$t('rsms.platform.testFailed'))
        }
        this.getList()
      }).catch(err => {
        const message = (err && (err.message || (err.response && err.response.data && (err.response.data.message || err.response.data.msg)))) || this.$t('rsms.platform.testFailed')
        this.testDialog = {
          visible: true,
          success: false,
          message: message,
          diagnostic: message,
          testedAt: ''
        }
      }).finally(() => {
        this.testLoadingId = null
      })
    },
    // ==================== 账号管理 ====================
    handleOpenAccounts(row) {
      this.currentClientId = row.id
      this.currentClientLabel = (row.uniqueCode || row.serverPlatformCode || '') + ' (' + row.id + ')'
      this.accounts = []
      this.accountsError = ''
      this.accountsOpen = true
      this.getAccounts()
    },
    getAccounts() {
      if (!this.currentClientId) return
      this.accountsLoading = true
      this.accountsError = ''
      listClientPlatformAccounts(this.currentClientId).then(response => {
        this.accounts = normalizeListResponse(response)
      }).catch(err => {
        this.accounts = []
        this.accountsError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.accountsLoading = false
      })
    },
    handleAddAccount() {
      this.accountForm = defaultAccountForm()
      this.currentAccountPassword = accountPasswordDisplay(null)
      this.accountFormTitle = this.$t('rsms.common.add') + ' - ' + this.$t('rsms.clientPlatform.accounts')
      this.accountOpen = true
      this.$nextTick(() => {
        if (this.$refs.accountForm) this.$refs.accountForm.clearValidate()
      })
    },
    handleEditAccount(row) {
      this.accountForm = defaultAccountForm()
      this.accountForm.id = row.id
      this.accountForm.username = row.username || ''
      this.accountForm.useLimit = row.useLimit !== undefined && row.useLimit !== null ? Number(row.useLimit) : 0
      this.accountForm.enable = normalizeBoolean(row.enable, true)
      this.accountForm.sort = row.sort !== undefined && row.sort !== null ? Number(row.sort) : 99
      this.accountForm.description = row.description || ''
      this.accountForm.rowVersion = row.rowVersion
      this.accountForm.password = ''
      this.currentAccountPassword = accountPasswordDisplay(row)
      this.accountFormTitle = this.$t('rsms.common.edit') + ' - ' + this.$t('rsms.clientPlatform.accounts')
      this.accountOpen = true
      this.$nextTick(() => {
        if (this.$refs.accountForm) this.$refs.accountForm.clearValidate()
      })
    },
    submitAccount() {
      if (!this.$refs.accountForm) return
      this.$refs.accountForm.validate(valid => {
        if (!valid) return
        const isEdit = Boolean(this.accountForm.id)
        const error = validateClientPlatformAccountForm(this.accountForm, isEdit)
        if (error) {
          this.$modal.msgError(error)
          return
        }
        const payload = buildClientPlatformAccountPayload(this.accountForm, isEdit)
        this.accountSubmitLoading = true
        const request = isEdit
          ? updateClientPlatformAccount(this.currentClientId, this.accountForm.id, payload)
          : addClientPlatformAccount(this.currentClientId, payload)
        request.then(() => {
          this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
          this.accountOpen = false
          this.getAccounts()
          this.getList()
        }).catch(() => {}).finally(() => {
          this.accountSubmitLoading = false
        })
      })
    },
    handleDeleteAccount(row) {
      this.$modal.confirm(this.$t('rsms.common.deleteConfirm')).then(() => {
        return deleteClientPlatformAccount(this.currentClientId, row.id)
      }).then(() => {
        this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
        this.getAccounts()
        this.getList()
      }).catch(() => {})
    },
    // ==================== 登录历史 ====================
    handleOpenLoginHistory(row) {
      this.currentClientId = row.id
      this.currentClientLabel = (row.uniqueCode || row.serverPlatformCode || '') + ' (' + row.id + ')'
      this.loginHistoryList = []
      this.loginHistoryTotal = 0
      this.loginHistoryError = ''
      this.loginHistoryQuery = { pageNum: 1, pageSize: 10 }
      this.loginHistoryOpen = true
      this.getLoginHistory()
    },
    getLoginHistory() {
      if (!this.currentClientId) return
      this.loginHistoryLoading = true
      this.loginHistoryError = ''
      listClientPlatformLoginHistory(this.currentClientId, cleanQueryParams(this.loginHistoryQuery)).then(response => {
        const page = normalizePageResponse(response)
        this.loginHistoryList = page.records
        this.loginHistoryTotal = page.total
      }).catch(err => {
        this.loginHistoryList = []
        this.loginHistoryTotal = 0
        this.loginHistoryError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.loginHistoryLoading = false
      })
    },
    // ==================== 会话与命令 ====================
    handleOpenSession(row) {
      this.currentClientId = row.id
      this.currentClientLabel = (row.uniqueCode || row.serverPlatformCode || '') + ' (' + row.id + ')'
      this.sessionData = {}
      this.sessionError = ''
      this.commands = []
      this.commandTotal = 0
      this.commandError = ''
      this.commandQuery = { pageNum: 1, pageSize: 10 }
      this.commandForm = { cmdType: 'LOGIN', payload: '', traceId: '' }
      this.sessionOpen = true
      this.loadSessionAndCommands()
    },
    loadSessionAndCommands() {
      this.loadSession()
      this.getCommands()
    },
    loadSession() {
      if (!this.currentClientId) return
      this.sessionLoading = true
      this.sessionError = ''
      getClientPlatformSession(this.currentClientId).then(response => {
        this.sessionData = unwrapApiData(response) || {}
      }).catch(err => {
        this.sessionData = {}
        this.sessionError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.sessionLoading = false
      })
    },
    getCommands() {
      if (!this.currentClientId) return
      this.commandsLoading = true
      this.commandError = ''
      listClientPlatformCommands(this.currentClientId, cleanQueryParams(this.commandQuery)).then(response => {
        const page = normalizePageResponse(response)
        this.commands = page.records
        this.commandTotal = page.total
      }).catch(err => {
        this.commands = []
        this.commandTotal = 0
        this.commandError = (err && err.message) || this.$t('rsms.common.loadFailed')
      }).finally(() => {
        this.commandsLoading = false
      })
    },
    submitCommand() {
      if (!this.currentClientId) return
      const error = validateClientPlatformCommandForm(this.commandForm)
      if (error) {
        this.$modal.msgError(error)
        return
      }
      let payload
      try {
        payload = buildClientPlatformCommandPayload(this.commandForm)
      } catch (e) {
        this.$modal.msgError(e.message)
        return
      }
      this.commandSubmitLoading = true
      createClientPlatformCommand(this.currentClientId, payload).then(() => {
        this.$modal.msgSuccess(this.$t('rsms.common.operationSuccess'))
        this.commandForm.payload = ''
        this.commandForm.traceId = ''
        this.commandQuery.pageNum = 1
        this.loadSession()
        this.getCommands()
      }).catch(() => {}).finally(() => {
        this.commandSubmitLoading = false
      })
    }
  }
}
</script>

<style scoped>
.rsms-page .rsms-error {
  margin-bottom: 12px;
}
.drawer-body {
  padding: 8px 0 24px;
}
.json-block {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
}
.form-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-top: 4px;
}
.test-meta {
  margin-top: 12px;
  color: #606266;
  font-size: 13px;
}
.test-message {
  margin-left: 6px;
  color: #909399;
  font-size: 12px;
}
.sub-text {
  color: #909399;
  font-size: 12px;
}
.dialog-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.dialog-title-extra {
  color: #606266;
  font-size: 13px;
}
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  margin: 16px 0 8px;
}
.command-form {
  margin-bottom: 4px;
}
</style>
