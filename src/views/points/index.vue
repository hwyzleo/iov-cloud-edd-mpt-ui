<template>
  <div class="app-container points-page">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <!-- ================= 账户查询 ================= -->
      <el-tab-pane label="账户查询" name="account">
        <el-form :inline="true" size="small" v-show="showSearch" >
          <el-form-item label="用户标识">
            <el-input v-model="accountQuery.userId" placeholder="支持模糊匹配" clearable style="width: 200px" @keyup.enter.native="handleAccountSearch" />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="accountQuery.status" clearable placeholder="全部" style="width: 130px" @change="handleAccountSearch">
              <el-option label="正常" value="ENABLED" />
              <el-option label="冻结" value="FROZEN" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleAccountSearch">搜索</el-button>
            <el-tag type="info">首版单一点数类型 POINTS；余额只由积分服务派生更新</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="handleAccountSearch" />
    </el-row>

    <el-table v-loading="loading" :data="accounts">
          <el-table-column label="用户标识" min-width="160" show-overflow-tooltip v-if="columns[0].visible" >
            <template slot-scope="scope">{{ nicknameOf(scope.row.userId) }}</template>
          </el-table-column>
          <el-table-column prop="pointsType" label="点数类型" width="110" align="center" v-if="columns[1].visible" />
          <el-table-column prop="balance" label="可用余额" width="120" align="right" v-if="columns[2].visible" />
          <el-table-column prop="totalEarned" label="累计获取" width="120" align="right" v-if="columns[3].visible" />
          <el-table-column prop="totalConsumed" label="累计消耗" width="120" align="right" v-if="columns[4].visible" />
          <el-table-column label="状态" width="100" align="center" v-if="columns[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'danger'" size="mini">
                {{ scope.row.status === 'ENABLED' ? '正常' : '冻结' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="180" align="center" v-if="columns[6].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button type="text" size="mini" @click="openAccountDetail(scope.row)">详情</el-button>
              <el-button v-if="scope.row.status === 'ENABLED'" v-hasPermi="['mkt:points:account:status']" type="text" size="mini" class="danger-text" @click="toggleAccountStatus(scope.row, 'FROZEN')">冻结</el-button>
              <el-button v-if="scope.row.status === 'FROZEN'" v-hasPermi="['mkt:points:account:status']" type="text" size="mini" @click="toggleAccountStatus(scope.row, 'ENABLED')">解冻</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="accountTotal" :page-size="accountQuery.pageSize" :current-page="accountQuery.pageNum" :page-sizes="[10, 20, 50]" @current-change="handleAccountPage" @size-change="handleAccountSize" />
      </el-tab-pane>

      <!-- ================= 流水查询 ================= -->
      <el-tab-pane label="流水查询" name="ledger">
        <el-form :inline="true" size="small">
          <el-form-item label="用户标识">
            <el-input v-model="ledgerQuery.userId" placeholder="精确匹配" clearable style="width: 170px" @keyup.enter.native="handleLedgerSearch" />
          </el-form-item>
          <el-form-item label="方向">
            <el-select v-model="ledgerQuery.direction" clearable placeholder="全部" style="width: 150px" @change="handleLedgerSearch">
              <el-option v-for="item in directions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="幂等键">
            <el-input v-model="ledgerQuery.requestId" placeholder="requestId 对账" clearable style="width: 200px" @keyup.enter.native="handleLedgerSearch" />
          </el-form-item>
          <el-form-item label="发生时间">
            <el-date-picker v-model="ledgerDateRange" type="daterange" value-format="yyyy-MM-dd" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 240px" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleLedgerSearch">搜索</el-button>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns2" @queryTable="handleLedgerSearch" />
    </el-row>

    <el-table v-loading="loading" :data="ledgers">
          <el-table-column prop="ledgerId" label="流水号" width="220" show-overflow-tooltip v-if="columns2[0].visible" />
          <el-table-column label="用户标识" width="140" show-overflow-tooltip v-if="columns2[1].visible" >
            <template slot-scope="scope">{{ nicknameOf(scope.row.userId) }}</template>
          </el-table-column>
          <el-table-column label="方向" width="120" align="center" v-if="columns2[2].visible" >
            <template slot-scope="scope">
              <el-tag :type="directionTag(scope.row.direction)" size="mini">{{ directionLabel(scope.row.direction) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="amount" label="数量" width="90" align="right" v-if="columns2[3].visible" />
          <el-table-column prop="balanceAfter" label="变动后余额" width="110" align="right" v-if="columns2[4].visible" />
          <el-table-column label="场景" width="160" align="center" v-if="columns2[5].visible" >
            <template slot-scope="scope">{{ scope.row.sourceType || scope.row.consumeType || '-' }}</template>
          </el-table-column>
          <el-table-column prop="bizId" label="业务标识" width="150" show-overflow-tooltip v-if="columns2[6].visible" />
          <el-table-column prop="requestId" label="幂等键" width="190" show-overflow-tooltip v-if="columns2[7].visible" />
          <el-table-column prop="operator" label="操作者" width="110" show-overflow-tooltip align="center" />
          <el-table-column label="发生时间" width="180" align="center" v-if="columns2[8].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.occurredAt) }}</template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="ledgerTotal" :page-size="ledgerQuery.pageSize" :current-page="ledgerQuery.pageNum" :page-sizes="[10, 20, 50]" @current-change="handleLedgerPage" @size-change="handleLedgerSize" />
      </el-tab-pane>

      <!-- ================= 规则管理 ================= -->
      <el-tab-pane label="规则管理" name="rule">
        <el-form :inline="true" size="small">
          <el-form-item label="场景类型">
            <el-select v-model="ruleQuery.sceneType" clearable placeholder="全部" style="width: 130px" @change="handleRuleSearch">
              <el-option label="获取" value="EARN" />
              <el-option label="消耗" value="CONSUME" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="ruleQuery.status" clearable placeholder="全部" style="width: 130px" @change="handleRuleSearch">
              <el-option label="启用" value="ENABLED" />
              <el-option label="停用" value="DISABLED" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键词">
            <el-input v-model="ruleQuery.keyword" placeholder="编码或名称" clearable style="width: 170px" @keyup.enter.native="handleRuleSearch" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleRuleSearch">搜索</el-button>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:points:rule:add']" @click="openRuleDialog(null)">新建规则</el-button>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns3" @queryTable="handleRuleSearch" />
    </el-row>

    <el-table v-loading="loading" :data="rules">
          <el-table-column prop="ruleCode" label="规则编码" width="190" show-overflow-tooltip v-if="columns3[0].visible" />
          <el-table-column prop="ruleName" label="名称" min-width="150" show-overflow-tooltip v-if="columns3[1].visible" />
          <el-table-column prop="sceneType" label="场景类型" width="100" align="center" v-if="columns3[2].visible" />
          <el-table-column prop="sceneValue" label="场景值" width="160" align="center" v-if="columns3[3].visible" />
          <el-table-column prop="pointsValue" label="积分值" width="90" align="center" v-if="columns3[4].visible" />
          <el-table-column label="上限（单次/日/周/月）" width="210" v-if="columns3[5].visible" >
            <template slot-scope="scope">{{ limitText(scope.row) }}</template>
          </el-table-column>
          <el-table-column label="入账有效期" width="110" align="center" v-if="columns3[6].visible" >
            <template slot-scope="scope">{{ scope.row.validDays ? scope.row.validDays + ' 天' : '默认' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center" v-if="columns3[7].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">
                {{ scope.row.status === 'ENABLED' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:points:rule:edit']" type="text" size="mini" @click="openRuleDialog(scope.row)">编辑</el-button>
              <el-button v-if="scope.row.status === 'DISABLED'" v-hasPermi="['mkt:points:rule:edit']" type="text" size="mini" @click="toggleRuleStatus(scope.row, 'ENABLED')">启用</el-button>
              <el-button v-if="scope.row.status === 'ENABLED'" v-hasPermi="['mkt:points:rule:edit']" type="text" size="mini" class="danger-text" @click="toggleRuleStatus(scope.row, 'DISABLED')">停用</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="ruleTotal" :page-size="ruleQuery.pageSize" :current-page="ruleQuery.pageNum" :page-sizes="[10, 20, 50]" @current-change="handleRulePage" @size-change="handleRuleSize" />
      </el-tab-pane>

      <!-- ================= 人工调整 ================= -->
      <el-tab-pane label="人工调整" name="adjust">
        <el-alert type="info" :closable="false" show-icon title="人工发放与扣减均生成流水与操作留痕；扣减不得使余额为负，幂等键重复提交返回首次结果。" />
        <el-form ref="adjustForm" :model="adjustForm" :rules="adjustRules" :inline="true" size="small" class="adjust-form">
          <el-form-item label="用户标识" prop="userId">
            <el-input v-model="adjustForm.userId" placeholder="用户标识" style="width: 180px" />
          </el-form-item>
          <el-form-item label="数量" prop="amount">
            <el-input-number v-model="adjustForm.amount" :min="1" :step="10" style="width: 150px" />
          </el-form-item>
          <el-form-item label="原因" prop="reason">
            <el-input v-model="adjustForm.reason" placeholder="必填，写入操作留痕" style="width: 240px" />
          </el-form-item>
          <el-form-item>
            <el-button v-hasPermi="['mkt:points:adjust:grant']" type="success" size="mini" :loading="submitting" @click="submitAdjust('grant')">人工发放</el-button>
            <el-button v-hasPermi="['mkt:points:adjust:deduct']" type="danger" size="mini" :loading="submitting" @click="submitAdjust('deduct')">人工扣减</el-button>
          </el-form-item>
        </el-form>
        <el-form :inline="true" size="small">
          <el-form-item label="时间范围">
            <el-date-picker v-model="adjustDateRange" type="daterange" value-format="yyyy-MM-dd" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 240px" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleAdjustSearch">查询记录</el-button>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns4" @queryTable="handleAdjustSearch" />
    </el-row>

    <el-table v-loading="loading" :data="adjustments">
          <el-table-column prop="operationId" label="操作标识" width="200" show-overflow-tooltip align="center" />
          <el-table-column label="动作" width="130" v-if="columns4[0].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.action === 'ADJUST_GRANT' ? 'success' : 'danger'" size="mini">
                {{ scope.row.action === 'ADJUST_GRANT' ? '人工发放' : '人工扣减' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="objectId" label="账户" width="190" show-overflow-tooltip v-if="columns4[1].visible" />
          <el-table-column prop="operator" label="操作者" width="120" align="center" />
          <el-table-column prop="remark" label="原因" min-width="180" show-overflow-tooltip v-if="columns4[2].visible" />
          <el-table-column label="操作时间" width="180" align="center" >
            <template slot-scope="scope">{{ formatTime(scope.row.operatedAt) }}</template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="adjustTotal" :page-size="adjustQuery.pageSize" :current-page="adjustQuery.pageNum" :page-sizes="[10, 20, 50]" @current-change="handleAdjustPage" @size-change="handleAdjustSize" />
      </el-tab-pane>

      <!-- ================= 到期清算 ================= -->
      <el-tab-pane label="到期清算" name="expire">
        <el-form :inline="true" size="small">
          <el-form-item label="单批上限">
            <el-input-number v-model="expireBatchSize" :min="1" :max="1000" :step="50" style="width: 140px" />
          </el-form-item>
          <el-form-item>
            <el-button v-hasPermi="['mkt:points:expire:run']" type="primary" size="mini" :loading="submitting" @click="runExpiration">手动清算一批</el-button>
            <el-tag type="info">调度任务按配置周期自动清算；EXPIRE 流水按明细幂等</el-tag>
          </el-form-item>
        </el-form>
        <el-form :inline="true" size="small">
          <el-form-item label="用户标识">
            <el-input v-model="expireQuery.userId" placeholder="精确匹配" clearable style="width: 180px" @keyup.enter.native="handleExpireSearch" />
          </el-form-item>
          <el-form-item label="时间范围">
            <el-date-picker v-model="expireDateRange" type="daterange" value-format="yyyy-MM-dd" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 240px" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleExpireSearch">查询清算记录</el-button>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns5" @queryTable="handleExpireSearch" />
    </el-row>

    <el-table v-loading="loading" :data="expirations">
          <el-table-column prop="ledgerId" label="流水号" width="220" show-overflow-tooltip v-if="columns5[0].visible" />
          <el-table-column prop="userId" label="用户标识" width="150" show-overflow-tooltip v-if="columns5[1].visible" />
          <el-table-column prop="amount" label="清零数量" width="100" align="right" v-if="columns5[2].visible" />
          <el-table-column prop="balanceAfter" label="清零后余额" width="110" align="right" v-if="columns5[3].visible" />
          <el-table-column prop="sourceType" label="原入账来源" width="160" align="center" v-if="columns5[4].visible" />
          <el-table-column prop="requestId" label="幂等键" width="220" show-overflow-tooltip v-if="columns5[5].visible" />
          <el-table-column label="发生时间" width="180" align="center" v-if="columns5[6].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.occurredAt) }}</template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="expireTotal" :page-size="expireQuery.pageSize" :current-page="expireQuery.pageNum" :page-sizes="[10, 20, 50]" @current-change="handleExpirePage" @size-change="handleExpireSize" />
      </el-tab-pane>
    </el-tabs>

    <!-- 账户详情 -->
    <el-dialog title="账户详情" :visible.sync="accountDetail.visible" width="520px">
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="用户标识">{{ accountDetail.data.userId }}</el-descriptions-item>
        <el-descriptions-item label="点数类型">{{ accountDetail.data.pointsType }}</el-descriptions-item>
        <el-descriptions-item label="可用余额">{{ accountDetail.data.balance }}</el-descriptions-item>
        <el-descriptions-item label="累计获取">{{ accountDetail.data.totalEarned }}</el-descriptions-item>
        <el-descriptions-item label="累计消耗">{{ accountDetail.data.totalConsumed }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ accountDetail.data.status }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ formatTime(accountDetail.data.updatedAt) }}</el-descriptions-item>
      </el-descriptions>
      <span slot="footer">
        <el-button size="small" @click="accountDetail.visible = false">关闭</el-button>
      </span>
    </el-dialog>

    <!-- 规则弹窗 -->
    <el-dialog :title="ruleDialog.editing ? '编辑规则' : '新建规则'" :visible.sync="ruleDialog.visible" width="640px">
      <el-form ref="ruleForm" :model="ruleDialog.form" :rules="ruleFormRules" label-width="130px" size="small">
        <el-form-item label="规则编码" prop="ruleCode">
          <el-input v-model="ruleDialog.form.ruleCode" :disabled="ruleDialog.editing" placeholder="稳定唯一，创建后不可修改" />
        </el-form-item>
        <el-form-item label="规则名称" prop="ruleName">
          <el-input v-model="ruleDialog.form.ruleName" />
        </el-form-item>
        <el-form-item label="场景类型" prop="sceneType">
          <el-select v-model="ruleDialog.form.sceneType" :disabled="ruleDialog.editing" style="width: 100%">
            <el-option label="获取（EARN）" value="EARN" />
            <el-option label="消耗（CONSUME）" value="CONSUME" />
          </el-select>
        </el-form-item>
        <el-form-item label="场景值" prop="sceneValue">
          <el-input v-model="ruleDialog.form.sceneValue" :disabled="ruleDialog.editing" placeholder="如 COMMUNITY_POST / DAILY_CHECK_IN / MALL_REDEEM" />
        </el-form-item>
        <el-form-item label="积分值" prop="pointsValue">
          <el-input-number v-model="ruleDialog.form.pointsValue" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="单次上限">
          <el-input-number v-model="ruleDialog.form.singleLimit" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="日上限">
          <el-input-number v-model="ruleDialog.form.dailyLimit" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="周上限">
          <el-input-number v-model="ruleDialog.form.weeklyLimit" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="月上限">
          <el-input-number v-model="ruleDialog.form.monthlyLimit" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="入账有效期(天)">
          <el-input-number v-model="ruleDialog.form.validDays" :min="0" :max="36500" style="width: 100%" />
          <div class="form-tip">留空或 0 表示使用服务全局默认有效期</div>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="ruleDialog.form.status">
            <el-radio label="DISABLED">停用</el-radio>
            <el-radio label="ENABLED">启用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="ruleDialog.visible = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitRule">保存</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listPointsAccounts,
  getPointsAccount,
  changePointsAccountStatus,
  listPointsLedgers,
  listPointsRules,
  createPointsRule,
  updatePointsRule,
  changePointsRuleStatus,
  grantPoints,
  deductPoints,
  listPointsAdjustments,
  runPointsExpiration,
  listPointsExpirations
} from '@/api/points'
import { listAccount } from '@/api/customer/account/info'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "用户标识" },
  { key: 1, label: "点数类型" },
  { key: 2, label: "可用余额" },
  { key: 3, label: "累计获取" },
  { key: 4, label: "累计消耗" },
  { key: 5, label: "状态" },
  { key: 6, label: "更新时间" }
];

// 列显隐定义（columns2，与表格列顺序一致）
const COLUMN_DEFS_2 = [
  { key: 0, label: "流水号" },
  { key: 1, label: "用户标识" },
  { key: 2, label: "方向" },
  { key: 3, label: "数量" },
  { key: 4, label: "变动后余额" },
  { key: 5, label: "场景" },
  { key: 6, label: "业务标识" },
  { key: 7, label: "幂等键" },
  { key: 8, label: "发生时间" }
];

// 列显隐定义（columns3，与表格列顺序一致）
const COLUMN_DEFS_3 = [
  { key: 0, label: "规则编码" },
  { key: 1, label: "名称" },
  { key: 2, label: "场景类型" },
  { key: 3, label: "场景值" },
  { key: 4, label: "积分值" },
  { key: 5, label: "上限（单次/日/周/月）" },
  { key: 6, label: "入账有效期" },
  { key: 7, label: "状态" }
];

// 列显隐定义（columns4，与表格列顺序一致）
const COLUMN_DEFS_4 = [
  { key: 0, label: "动作" },
  { key: 1, label: "账户" },
  { key: 2, label: "原因" }
];

// 列显隐定义（columns5，与表格列顺序一致）
const COLUMN_DEFS_5 = [
  { key: 0, label: "流水号" },
  { key: 1, label: "用户标识" },
  { key: 2, label: "清零数量" },
  { key: 3, label: "清零后余额" },
  { key: 4, label: "原入账来源" },
  { key: 5, label: "幂等键" },
  { key: 6, label: "发生时间" }
];

export default {
  name: 'PointsManagement',
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns2: loadListColumns("PointsManagement#columns2", COLUMN_DEFS_2),
      columns3: loadListColumns("PointsManagement#columns3", COLUMN_DEFS_3),
      columns4: loadListColumns("PointsManagement#columns4", COLUMN_DEFS_4),
      columns5: loadListColumns("PointsManagement#columns5", COLUMN_DEFS_5),
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("PointsManagement", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      activeTab: 'account',
      loading: false,
      submitting: false,
      directions: [
        { value: 'EARN', label: '获取' },
        { value: 'CONSUME', label: '消耗' },
        { value: 'EXPIRE', label: '到期清零' },
        { value: 'ADJUST_GRANT', label: '人工发放' },
        { value: 'ADJUST_DEDUCT', label: '人工扣减' },
        { value: 'CONSUME_REFUND', label: '消耗撤销' }
      ],
      accountQuery: { userId: '', status: '', pageNum: 1, pageSize: 10 },
      accounts: [],
      accountTotal: 0,
      accountDetail: { visible: false, data: {}},
      nicknameMap: {},
      ledgerQuery: { userId: '', direction: '', requestId: '', pageNum: 1, pageSize: 10 },
      ledgerDateRange: null,
      ledgers: [],
      ledgerTotal: 0,
      ruleQuery: { sceneType: '', status: '', keyword: '', pageNum: 1, pageSize: 10 },
      rules: [],
      ruleTotal: 0,
      ruleDialog: { visible: false, editing: false, form: this.emptyRuleForm() },
      adjustForm: { userId: '', amount: 10, reason: '' },
      adjustDateRange: null,
      adjustQuery: { pageNum: 1, pageSize: 10 },
      adjustments: [],
      adjustTotal: 0,
      expireBatchSize: 200,
      expireQuery: { userId: '', pageNum: 1, pageSize: 10 },
      expireDateRange: null,
      expirations: [],
      expireTotal: 0,
      ruleFormRules: {
        ruleCode: [{ required: true, message: '请输入规则编码', trigger: 'blur' }],
        ruleName: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
        sceneType: [{ required: true, message: '请选择场景类型', trigger: 'change' }],
        sceneValue: [{ required: true, message: '请输入场景值', trigger: 'blur' }],
        pointsValue: [{ required: true, message: '请输入积分值', trigger: 'blur' }]
      },
      adjustRules: {
        userId: [{ required: true, message: '请输入用户标识', trigger: 'blur' }],
        amount: [{ required: true, message: '请输入数量', trigger: 'blur' }],
        reason: [{ required: true, message: '请输入调整原因', trigger: 'blur' }]
      }
    }
  },
  created() {
    this.loadAccounts()
  },
  methods: {
    emptyRuleForm() {
      return {
        ruleCode: '', ruleName: '', sceneType: 'EARN', sceneValue: '', pointsValue: 1,
        singleLimit: null, dailyLimit: null, weeklyLimit: null, monthlyLimit: null,
        validDays: null, status: 'DISABLED', expectedLockVersion: null
      }
    },
    handleTabClick(tab) {
      if (tab.name === 'account') this.loadAccounts()
      if (tab.name === 'ledger') this.loadLedgers()
      if (tab.name === 'rule') this.loadRules()
      if (tab.name === 'adjust') this.loadAdjustments()
      if (tab.name === 'expire') this.loadExpirations()
    },
    // ---------------- 账户 ----------------
    async loadAccounts() {
      this.loading = true
      try {
        const response = await listPointsAccounts(this.cleanParams(this.accountQuery))
        const data = response.data || {}
        this.accounts = data.items || []
        this.accountTotal = data.total || 0
        await this.resolveNicknames(this.accounts.map(item => item.userId))
      } finally {
        this.loading = false
      }
    },
    handleAccountSearch() {
      this.accountQuery.pageNum = 1
      this.loadAccounts()
    },
    handleAccountPage(page) {
      this.accountQuery.pageNum = page
      this.loadAccounts()
    },
    handleAccountSize(size) {
      this.accountQuery.pageSize = size
      this.accountQuery.pageNum = 1
      this.loadAccounts()
    },
    async openAccountDetail(row) {
      const response = await getPointsAccount(row.userId, 'POINTS')
      this.accountDetail = { visible: true, data: response.data || {}}
    },
    toggleAccountStatus(row, status) {
      const label = status === 'FROZEN' ? '冻结' : '解冻'
      this.$modal.confirm('确认' + label + '账户「' + row.userId + '」？').then(async() => {
        await changePointsAccountStatus(row.userId, {
          pointsType: 'POINTS',
          status: status,
          expectedLockVersion: row.lockVersion
        })
        this.$modal.msgSuccess('操作成功')
        this.loadAccounts()
      })
    },
    // ---------------- 流水 ----------------
    async loadLedgers() {
      this.loading = true
      try {
        const params = this.cleanParams(this.ledgerQuery)
        this.applyDateRange(params, this.ledgerDateRange)
        const response = await listPointsLedgers(params)
        const data = response.data || {}
        this.ledgers = data.items || []
        this.ledgerTotal = data.total || 0
        await this.resolveNicknames(this.ledgers.map(item => item.userId))
      } finally {
        this.loading = false
      }
    },
    handleLedgerSearch() {
      this.ledgerQuery.pageNum = 1
      this.loadLedgers()
    },
    handleLedgerPage(page) {
      this.ledgerQuery.pageNum = page
      this.loadLedgers()
    },
    handleLedgerSize(size) {
      this.ledgerQuery.pageSize = size
      this.ledgerQuery.pageNum = 1
      this.loadLedgers()
    },
    // ---------------- 规则 ----------------
    async loadRules() {
      this.loading = true
      try {
        const response = await listPointsRules(this.cleanParams(this.ruleQuery))
        const data = response.data || {}
        this.rules = data.items || []
        this.ruleTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleRuleSearch() {
      this.ruleQuery.pageNum = 1
      this.loadRules()
    },
    handleRulePage(page) {
      this.ruleQuery.pageNum = page
      this.loadRules()
    },
    handleRuleSize(size) {
      this.ruleQuery.pageSize = size
      this.ruleQuery.pageNum = 1
      this.loadRules()
    },
    openRuleDialog(row) {
      this.ruleDialog = {
        visible: true,
        editing: !!row,
        form: row ? Object.assign(this.emptyRuleForm(), row) : this.emptyRuleForm()
      }
    },
    submitRule() {
      this.$refs.ruleForm.validate(async(valid) => {
        if (!valid) return
        this.submitting = true
        try {
          const form = this.normalizeRuleForm()
          if (this.ruleDialog.editing) {
            await updatePointsRule(form.ruleCode, form)
          } else {
            await createPointsRule(form)
          }
          this.ruleDialog.visible = false
          this.$modal.msgSuccess('保存成功')
          this.loadRules()
        } finally {
          this.submitting = false
        }
      })
    },
    toggleRuleStatus(row, status) {
      this.$modal.confirm('确认将规则「' + row.ruleCode + '」' + (status === 'ENABLED' ? '启用' : '停用') + '？').then(async() => {
        await changePointsRuleStatus(row.ruleCode, {
          status: status,
          expectedLockVersion: row.lockVersion
        })
        this.$modal.msgSuccess('操作成功')
        this.loadRules()
      })
    },
    // ---------------- 人工调整 ----------------
    submitAdjust(mode) {
      this.$refs.adjustForm.validate(async(valid) => {
        if (!valid) return
        this.submitting = true
        try {
          const payload = {
            userId: this.adjustForm.userId,
            pointsType: 'POINTS',
            amount: this.adjustForm.amount,
            reason: this.adjustForm.reason,
            requestId: this.newRequestId()
          }
          if (mode === 'grant') {
            await grantPoints(payload)
          } else {
            await deductPoints(payload)
          }
          this.$modal.msgSuccess('操作成功')
          this.adjustForm.reason = ''
          this.loadAdjustments()
        } finally {
          this.submitting = false
        }
      })
    },
    async loadAdjustments() {
      this.loading = true
      try {
        const params = this.cleanParams(this.adjustQuery)
        this.applyDateRange(params, this.adjustDateRange)
        const response = await listPointsAdjustments(params)
        const data = response.data || {}
        this.adjustments = data.items || []
        this.adjustTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleAdjustSearch() {
      this.adjustQuery.pageNum = 1
      this.loadAdjustments()
    },
    handleAdjustPage(page) {
      this.adjustQuery.pageNum = page
      this.loadAdjustments()
    },
    handleAdjustSize(size) {
      this.adjustQuery.pageSize = size
      this.adjustQuery.pageNum = 1
      this.loadAdjustments()
    },
    // ---------------- 到期清算 ----------------
    runExpiration() {
      this.$modal.confirm('确认立即执行一批到期清算？').then(async() => {
        this.submitting = true
        try {
          const response = await runPointsExpiration({ batchSize: this.expireBatchSize })
          const data = response.data || {}
          this.$modal.msgSuccess('清算完成：扫描 ' + (data.scannedEntries || 0) + ' 条，清零 ' +
            (data.expiredEntries || 0) + ' 条，合计 ' + (data.expiredAmount || 0) + ' 积分')
          this.loadExpirations()
        } finally {
          this.submitting = false
        }
      })
    },
    async loadExpirations() {
      this.loading = true
      try {
        const params = this.cleanParams(this.expireQuery)
        this.applyDateRange(params, this.expireDateRange)
        const response = await listPointsExpirations(params)
        const data = response.data || {}
        this.expirations = data.items || []
        this.expireTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleExpireSearch() {
      this.expireQuery.pageNum = 1
      this.loadExpirations()
    },
    handleExpirePage(page) {
      this.expireQuery.pageNum = page
      this.loadExpirations()
    },
    handleExpireSize(size) {
      this.expireQuery.pageSize = size
      this.expireQuery.pageNum = 1
      this.loadExpirations()
    },
    // ---------------- 工具 ----------------
    async resolveNicknames(userIds) {
      const ids = Array.from(new Set((userIds || []).filter(id => id && !(id in this.nicknameMap))))
      await Promise.all(ids.map(async id => {
        try {
          const response = await listAccount({ userId: id, pageNum: 1, pageSize: 1 }, { silent: true })
          const data = response.data || response
          const rows = data.rows || data.items || []
          const hit = rows.find(item => item.userId === id) || rows[0]
          this.$set(this.nicknameMap, id, (hit && hit.nickname) || '')
        } catch (e) {
          this.$set(this.nicknameMap, id, '')
        }
      }))
    },
    nicknameOf(userId) {
      if (!userId) return '-'
      return this.nicknameMap[userId] || userId
    },
    cleanParams(source) {
      const params = Object.assign({}, source)
      Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null || params[key] === undefined) {
          delete params[key]
        }
      })
      return params
    },
    applyDateRange(params, range) {
      if (range && range.length === 2) {
        params.beginTime = range[0] + 'T00:00:00Z'
        params.endTime = range[1] + 'T23:59:59Z'
      }
    },
    normalizeRuleForm() {
      const form = Object.assign({}, this.ruleDialog.form)
      if (!form.validDays) form.validDays = null
      if (form.validDays === 0) form.validDays = null
      return form
    },
    newRequestId() {
      return 'MPT-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10)
    },
    formatTime(value) {
      if (!value) return '-'
      const date = new Date(value)
      if (isNaN(date.getTime())) return value
      const pad = n => (n < 10 ? '0' + n : '' + n)
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
        ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
    },
    directionLabel(value) {
      const found = this.directions.find(item => item.value === value)
      return found ? found.label : value
    },
    directionTag(value) {
      if (value === 'EARN' || value === 'ADJUST_GRANT' || value === 'CONSUME_REFUND') return 'success'
      if (value === 'CONSUME' || value === 'ADJUST_DEDUCT') return 'warning'
      return 'info'
    },
    limitText(row) {
      const text = [row.singleLimit, row.dailyLimit, row.weeklyLimit, row.monthlyLimit]
        .map(value => (value === null || value === undefined ? '-' : value))
        .join(' / ')
      return text
    }
  }
}
</script>

<style scoped lang="scss">
.points-page {
  .pager {
    margin-top: 12px;
    text-align: right;
  }
  .danger-text {
    color: #e6a23c;
  }
  .form-tip {
    color: #909399;
    font-size: 12px;
    line-height: 18px;
  }
  .adjust-form {
    margin-bottom: 4px;
  }
}
</style>
