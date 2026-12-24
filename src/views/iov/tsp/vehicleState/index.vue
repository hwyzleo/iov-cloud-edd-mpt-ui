<template>
  <div class="app-container">
    <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true">
      <el-form-item label="VIN" prop="vin">
        <el-input
          v-model="queryParams.vin"
          placeholder="请输入17位VIN（单值查询）"
          clearable
          style="width: 240px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">查询</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['tsp:vehicle:status:edit']"
          type="warning"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="!editable"
          @click="openEdit"
        >测试编辑
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['tsp:vehicle:status:edit']"
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="!editable || !testOverrideActive"
          @click="clearOverrides"
        >清除测试覆盖
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <span class="snapshot-hint">快照非实时：查询只读取云端快照，不会唤醒车辆</span>
      </el-col>
      <el-col :span="1.5">
        <span class="snapshot-hint">连接状态按最近上报新鲜度估算，非实时 MQTT 会话</span>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" @queryTable="getSnapshot" :columns="columns" />
    </el-row>

    <el-alert
      v-if="snapshot && snapshot.testOverrideActive"
      title="当前展示包含 MPT 测试覆盖字段（来源=测试覆盖），不代表真实车端车况"
      type="warning"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
    />
    <el-alert
      v-if="snapshot && !snapshot.testOverrideEnabled"
      title="测试覆盖能力已关闭（test-override-enabled=false），仅展示真实车端快照"
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
    />

    <el-descriptions v-if="snapshot" :column="3" border size="small" class="mb16">
      <el-descriptions-item label="VIN">{{ snapshot.vin || '--' }}</el-descriptions-item>
      <el-descriptions-item label="整体质量">
        <el-tag :type="overallType(snapshot.overallQuality)" size="mini">
          {{ overallText(snapshot.overallQuality) }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="是否实时">{{ snapshot.isRealtime ? '是' : '否' }}</el-descriptions-item>
      <el-descriptions-item label="快照时刻">{{ formatVehicleStateWallClock(snapshot.snapshotAt) }}</el-descriptions-item>
      <el-descriptions-item label="最旧采集时刻">{{ formatVehicleStateWallClock(snapshot.oldestCollectedAt) }}</el-descriptions-item>
      <el-descriptions-item label="快照版本">{{ snapshot.snapshotVersion || '--' }}</el-descriptions-item>
      <el-descriptions-item label="能力目录">{{ (snapshot.capabilities && snapshot.capabilities.version) || '--' }}</el-descriptions-item>
      <el-descriptions-item label="字段数量">{{ (snapshot.fields || []).length }}</el-descriptions-item>
      <el-descriptions-item label="连接状态">
        <el-tag :type="linkStatusType(snapshot.linkStatus)" size="mini">
          {{ linkStatusText(snapshot.linkStatus) }}
        </el-tag>
        <el-tooltip content="连接状态按最近上报新鲜度估算，非实时 MQTT 会话" placement="top">
          <i class="el-icon-info field-code-tip" />
        </el-tooltip>
      </el-descriptions-item>
      <el-descriptions-item label="最近上报时刻">
        {{ formatVehicleStateWallClock(snapshot.lastReportedAt) }}
      </el-descriptions-item>
      <el-descriptions-item label="测试覆盖">
        <el-tag :type="snapshot.testOverrideActive ? 'warning' : 'info'" size="mini">
          {{ snapshot.testOverrideActive ? '已生效' : (snapshot.testOverrideEnabled ? '未启用覆盖' : '能力关闭') }}
        </el-tag>
      </el-descriptions-item>
    </el-descriptions>

    <div v-loading="loading">
      <el-card v-for="group in groups" :key="group.key" class="mb16" shadow="never">
        <div slot="header" class="group-header">
          <span>{{ group.label }}</span>
        </div>
        <el-table :data="group.fields">
          <el-table-column label="字段" min-width="140" v-if="columns[0].visible" >
            <template slot-scope="scope">
              <span>{{ fieldLabel(scope.row.fieldCode) }}</span>
              <el-tooltip :content="scope.row.fieldCode" placement="top">
                <i class="el-icon-info field-code-tip" />
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column label="值" min-width="140" v-if="columns[1].visible" >
            <template slot-scope="scope">
              <span>{{ formatFieldValue(scope.row) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="质量" width="100" align="center" v-if="columns[2].visible" >
            <template slot-scope="scope">
              <el-tag :type="qualityType(scope.row.quality)" size="mini">{{ qualityText(scope.row.quality) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="来源" width="110" align="center" v-if="columns[3].visible" >
            <template slot-scope="scope">
              <el-tag v-if="scope.row.source" :type="sourceType(scope.row.source)" size="mini">
                {{ sourceText(scope.row.source) }}
              </el-tag>
              <span v-else>--</span>
            </template>
          </el-table-column>
          <el-table-column label="采集时间" width="160" align="center" v-if="columns[4].visible" >
            <template slot-scope="scope">
              <span>{{ formatVehicleStateWallClock(scope.row.collectedAt) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="接收时间" width="160" align="center" v-if="columns[5].visible" >
            <template slot-scope="scope">
              <span>{{ formatVehicleStateWallClock(scope.row.receivedAt) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="过期时间" width="160" align="center" v-if="columns[6].visible" >
            <template slot-scope="scope">
              <span>{{ formatVehicleStateWallClock(scope.row.expiresAt) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="原因码" min-width="140" v-if="columns[7].visible" >
            <template slot-scope="scope">
              <span>{{ scope.row.reasonCode ? reasonText(scope.row.reasonCode) : '--' }}</span>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
      <el-empty v-if="!loading && !snapshot" description="请输入 VIN 查询车辆状态快照" />
    </div>

    <!-- 测试覆盖编辑抽屉（右侧，整批提交） -->
    <el-drawer
      title="测试覆盖编辑"
      :visible.sync="editOpen"
      direction="rtl"
      size="900px"
      :modal="true"
      :append-to-body="true"
      @close="closeEdit"
    >
      <div class="drawer-content">
        <el-alert
          title="测试覆盖只影响 MPT 与 App 的有效读视图，不写入车端真实快照；App 位置仍受当前关系周期授权约束"
          type="warning"
          :closable="false"
          show-icon
          style="margin-bottom: 12px"
        />
        <el-table :data="overrideRows">
          <el-table-column label="字段" min-width="180">
            <template slot-scope="scope">
              <el-select
                v-model="scope.row.fieldCode"
                filterable
                placeholder="选择字段"
                size="small"
                @change="onFieldChange(scope.row)"
              >
                <el-option v-for="item in fieldOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="质量" width="130">
            <template slot-scope="scope">
              <el-select v-model="scope.row.quality" size="small" @change="onQualityChange(scope.row)">
                <el-option v-for="item in qualityOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="值" min-width="180">
            <template slot-scope="scope">
              <el-select
                v-if="scope.row.quality === 'VALID' && isEnum(scope.row.fieldCode)"
                v-model="scope.row.value"
                size="small"
                placeholder="选择枚举值"
                :disabled="!scope.row.fieldCode"
              >
                <el-option
                  v-for="item in enumOptions(scope.row.fieldCode)"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <el-input
                v-else-if="scope.row.quality === 'VALID'"
                v-model="scope.row.value"
                size="small"
                :disabled="!scope.row.fieldCode"
                placeholder="输入受控值（数字/枚举）"
              />
              <span v-else>--</span>
            </template>
          </el-table-column>
          <el-table-column label="模拟采集时刻" width="220">
            <template slot-scope="scope">
              <el-date-picker
                v-if="scope.row.quality === 'VALID'"
                v-model="scope.row.collectedAt"
                type="datetime"
                size="small"
                value-format="timestamp"
                placeholder="选择绝对时刻"
                style="width: 100%"
              />
              <span v-else>--</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80" align="center" fixed="right" >
            <template slot-scope="scope">
              <el-button type="text" size="small" @click="removeRow(scope.$index)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="drawer-actions">
          <el-button size="mini" icon="el-icon-plus" @click="addRow">添加字段</el-button>
          <span class="drawer-tip">非 VALID 值固定为 null；VALID 必填值与采集时刻；重复字段整批拒绝</span>
        </div>
      </div>
      <div class="drawer-footer">
        <el-button @click="closeEdit">取 消</el-button>
        <el-button type="primary" :loading="editLoading" @click="submitOverrides">整批提交</el-button>
      </div>
    </el-drawer>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  getVehicleStateSnapshot,
  patchVehicleStateTestOverrides,
  clearVehicleStateTestOverrides
} from '@/api/iov/tsp/vehicleState'
import {
  P0_FIELD_CODES,
  fieldLabel,
  fieldValueType,
  fieldEnumValues,
  enumLabel,
  qualityLabel,
  qualityTagType,
  sourceLabel,
  sourceTagType,
  reasonLabel,
  overallQualityLabel,
  overallQualityTagType,
  linkStatusLabel,
  linkStatusTagType,
  formatVehicleStateWallClock,
  formatFieldValue,
  groupFields,
  canEditTestOverrides,
  buildTestOverridePayload,
  emptyOverrideRow
} from './vehicleStateDisplay'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "字段" },
  { key: 1, label: "值" },
  { key: 2, label: "质量" },
  { key: 3, label: "来源" },
  { key: 4, label: "采集时间" },
  { key: 5, label: "接收时间" },
  { key: 6, label: "过期时间" },
  { key: 7, label: "原因码" }
];

export default {
  name: 'TspVehicleStateSnapshot',
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("TspVehicleStateSnapshot", COLUMN_DEFS),
      showSearch: true,
      loading: false,
      queryParams: {
        vin: this.$route.query.vin || ''
      },
      snapshot: null,
      groups: [],
      editOpen: false,
      editLoading: false,
      overrideRows: [],
      fieldOptions: P0_FIELD_CODES.map(code => ({ value: code, label: fieldLabel(code) })),
      qualityOptions: [
        { value: 'VALID', label: 'VALID（有效）' },
        { value: 'INVALID', label: 'INVALID（无效）' },
        { value: 'UNSUPPORTED', label: 'UNSUPPORTED（不支持）' },
        { value: 'UNKNOWN', label: 'UNKNOWN（未知）' }
      ]
    }
  },
  computed: {
    editable() {
      return canEditTestOverrides(this.snapshot)
    },
    testOverrideActive() {
      return !!(this.snapshot && this.snapshot.testOverrideActive)
    }
  },
  created() {
    if (this.queryParams.vin) {
      this.getSnapshot()
    }
  },
  methods: {
    formatVehicleStateWallClock,
    formatFieldValue,
    fieldLabel,
    qualityText: qualityLabel,
    qualityType: qualityTagType,
    sourceText: sourceLabel,
    sourceType: sourceTagType,
    reasonText: reasonLabel,
    overallText: overallQualityLabel,
    overallType: overallQualityTagType,
    linkStatusText: linkStatusLabel,
    linkStatusType: linkStatusTagType,
    isEnum(fieldCode) {
      return fieldValueType(fieldCode) === 'ENUM'
    },
    enumOptions(fieldCode) {
      return fieldEnumValues(fieldCode).map(value => ({ value, label: enumLabel(value) }))
    },
    getSnapshot() {
      const vin = (this.queryParams.vin || '').trim()
      if (!vin) {
        this.$modal.msgWarning('请输入 VIN')
        return
      }
      this.loading = true
      getVehicleStateSnapshot(vin).then(response => {
        this.snapshot = response.data
        this.groups = groupFields(this.snapshot.fields)
        this.queryParams.vin = this.snapshot.vin || vin
      }).catch(() => {
        // 401202/401203/401206 等业务码由统一请求层提示，此处不伪造空快照
        this.snapshot = null
        this.groups = []
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.getSnapshot()
    },
    resetQuery() {
      this.queryParams.vin = ''
      this.snapshot = null
      this.groups = []
    },
    openEdit() {
      if (!this.editable) {
        this.$modal.msgWarning('测试覆盖能力已关闭（test-override-enabled=false）')
        return
      }
      this.overrideRows = [emptyOverrideRow()]
      this.editOpen = true
    },
    closeEdit() {
      this.editOpen = false
      this.overrideRows = []
    },
    addRow() {
      this.overrideRows.push(emptyOverrideRow())
    },
    removeRow(index) {
      this.overrideRows.splice(index, 1)
    },
    onFieldChange(row) {
      row.value = ''
    },
    onQualityChange(row) {
      if (row.quality !== 'VALID') {
        row.value = ''
        row.collectedAt = null
      }
    },
    submitOverrides() {
      const built = buildTestOverridePayload(this.overrideRows)
      if (built.errors.length > 0) {
        this.$modal.msgWarning(built.errors.join('；'))
        return
      }
      this.editLoading = true
      patchVehicleStateTestOverrides(this.snapshot.vin || this.queryParams.vin, { fields: built.fields })
        .then(response => {
          this.snapshot = response.data
          this.groups = groupFields(this.snapshot.fields)
          this.$modal.msgSuccess('测试覆盖已生效')
          this.closeEdit()
        }).catch(() => {
          // 401203/401204/401206 由统一请求层提示；整批未生效，保持抽屉内容供修正
        }).finally(() => {
          this.editLoading = false
        })
    },
    clearOverrides() {
      if (!this.editable) {
        this.$modal.msgWarning('测试覆盖能力已关闭（test-override-enabled=false）')
        return
      }
      this.$confirm('确认清除该车辆全部测试覆盖？清除后立即展示最新真实车端快照。', '清除测试覆盖', {
        confirmButtonText: '确定清除',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.loading = true
        return clearVehicleStateTestOverrides(this.snapshot.vin || this.queryParams.vin).then(response => {
          this.snapshot = response.data
          this.groups = groupFields(this.snapshot.fields)
          this.$modal.msgSuccess('测试覆盖已清除')
        })
      }).catch(() => {
        // 取消或失败：取消不提示；失败由统一请求层提示
      }).finally(() => {
        this.loading = false
      })
    }
  }
}
</script>

<style scoped>
.snapshot-hint {
  color: #909399;
  font-size: 12px;
  line-height: 28px;
}

.group-header {
  font-weight: 600;
}

.field-code-tip {
  color: #c0c4cc;
  margin-left: 4px;
}

.mb16 {
  margin-bottom: 16px;
}

.drawer-content {
  padding: 0 20px;
}

.drawer-actions {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.drawer-tip {
  color: #909399;
  font-size: 12px;
}

.drawer-footer {
  padding: 12px 20px;
  text-align: right;
  border-top: 1px solid #ebeef5;
}
</style>
