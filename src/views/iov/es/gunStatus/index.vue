<template>
  <div class="app-container">
    <div v-hasPermi="['iov:es:gunStatus:list']">
      <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true" label-width="76px">
        <el-form-item label="站点ID" prop="stationId">
          <el-input v-model="queryParams.stationId" placeholder="请输入站点ID" clearable style="width: 180px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="枪ID" prop="gunId">
          <el-input v-model="queryParams.gunId" placeholder="请输入枪ID" clearable style="width: 180px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="枪状态" prop="status">
          <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="item in gunStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
          <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5">
          <span class="es-hint">枪状态按 status_time + TTL（默认 30 分钟）判定有效期，过期视为未知；真实来源枪状态不可手工设置。</span>
        </el-col>
        <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="gunStatusList">
        <el-table-column v-if="columns[0].visible" label="枪" min-width="160" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ scope.row.gunCode || scope.row.gunId || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[1].visible" label="桩/站点" min-width="150" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ scope.row.pileCode || scope.row.pileId || '--' }} / {{ scope.row.stationName || scope.row.stationId || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[2].visible" label="枪状态" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="tagOf(gunStatusOptions, scope.row.status)" size="mini">{{ labelOf(gunStatusOptions, scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[3].visible" label="状态时间" width="160" align="center">
          <template slot-scope="scope">
            <span>{{ timeText(scope.row.statusTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[4].visible" label="来源类型" width="110" align="center">
          <template slot-scope="scope">
            <el-tag :type="tagOf(sourceTypeOptions, scope.row.sourceType)" size="mini">{{ labelOf(sourceTypeOptions, scope.row.sourceType) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[5].visible" label="来源标记" width="90" align="center">
          <template slot-scope="scope">
            <el-tag :type="isSimulated(scope.row) ? 'warning' : 'info'" size="mini">{{ isSimulated(scope.row) ? '模拟' : '真实/未知' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[6].visible" label="状态有效期" width="120" align="center">
          <template slot-scope="scope">
            <el-tag :type="isExpired(scope.row) ? 'warning' : 'success'" size="mini">{{ isExpired(scope.row) ? '已过期（视为未知）' : '有效' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="130" align="center" fixed="right" class-name="small-padding fixed-width">
          <template slot-scope="scope">
            <el-button
              v-hasPermi="['iov:es:gunStatus:edit']"
              type="text"
              size="mini"
              icon="el-icon-edit"
              :disabled="!canManualSet(scope.row)"
              :title="canManualSet(scope.row) ? '' : '真实来源枪状态不可手工设置'"
              @click="openSetStatus(scope.row)"
            >设置状态</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />
    </div>

    <el-dialog title="设置枪状态" :visible.sync="statusFormOpen" width="520px" append-to-body :close-on-click-modal="false">
      <el-alert title="仅模拟来源（SELF_SIMULATED）枪支持手工设置状态；每次设置写入枪状态当前态与操作日志（GUN_STATUS_SET）。" type="info" :closable="false" show-icon style="margin-bottom: 12px" />
      <el-form ref="statusForm" :model="statusForm" :rules="statusRules" label-width="90px">
        <el-form-item label="枪">
          <span>{{ statusForm.gunCode || statusForm.gunId }}</span>
        </el-form-item>
        <el-form-item label="枪状态" prop="status">
          <el-radio-group v-model="statusForm.status">
            <el-radio v-for="item in editableStatusOptions" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="statusSubmitting" @click="submitStatusForm">确 定</el-button>
        <el-button @click="statusFormOpen = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  GUN_STATUS_OPTIONS,
  SOURCE_TYPE_OPTIONS,
  optionLabel,
  optionTag,
  normalizeQuery,
  hasPermission,
  canManualSetGunStatus
} from '../esMeta'
import { listGunStatus, setGunStatus } from '@/api/iov/es/gunStatus'

const COLUMN_DEFS = [
  { key: 0, label: '枪' },
  { key: 1, label: '桩/站点' },
  { key: 2, label: '枪状态' },
  { key: 3, label: '状态时间' },
  { key: 4, label: '来源类型' },
  { key: 5, label: '来源标记' },
  { key: 6, label: '状态有效期' }
]

export default {
  name: 'IovEsGunStatus',
  data() {
    return {
      columns: loadListColumns('IovEsGunStatus', COLUMN_DEFS),
      showSearch: true,
      loading: false,
      total: 0,
      gunStatusList: [],
      gunStatusOptions: GUN_STATUS_OPTIONS,
      sourceTypeOptions: SOURCE_TYPE_OPTIONS,
      editableStatusOptions: GUN_STATUS_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        stationId: undefined,
        gunId: undefined,
        status: undefined
      },
      statusFormOpen: false,
      statusSubmitting: false,
      statusForm: {
        gunId: undefined,
        gunCode: '',
        status: 'UNKNOWN'
      },
      statusRules: {
        status: [{ required: true, message: '请选择枪状态', trigger: 'change' }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    labelOf(options, value) {
      return optionLabel(options, value)
    },
    tagOf(options, value) {
      return optionTag(options, value)
    },
    timeText(value) {
      return this.parseTime(value) || '--'
    },
    hasPermi(code) {
      const permissions = (this.$store && this.$store.getters && this.$store.getters.permissions) || []
      return hasPermission(permissions, code)
    },
    isSimulated(row) {
      if (row && typeof row.simulated === 'boolean') {
        return row.simulated
      }
      return !!(row && row.sourceType === 'SELF_SIMULATED')
    },
    isExpired(row) {
      if (!row) {
        return false
      }
      if (typeof row.valid === 'boolean') {
        return !row.valid
      }
      if (typeof row.expired === 'boolean') {
        return row.expired
      }
      return false
    },
    canManualSet(row) {
      return canManualSetGunStatus(row)
    },
    getList() {
      this.loading = true
      listGunStatus(normalizeQuery(this.queryParams)).then(response => {
        const data = (response && response.data) || {}
        this.gunStatusList = data.items || data.list || data.rows || []
        this.total = data.total || 0
      }).catch(() => {
        this.gunStatusList = []
        this.total = 0
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 20,
        stationId: undefined,
        gunId: undefined,
        status: undefined
      }
      this.handleQuery()
    },
    openSetStatus(row) {
      if (!this.canManualSet(row)) {
        this.$modal.msgWarning('真实来源枪状态不可手工设置')
        return
      }
      this.statusForm = {
        gunId: row.gunId !== undefined ? row.gunId : row.id,
        gunCode: row.gunCode || '',
        status: row.status || 'UNKNOWN'
      }
      this.statusFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.statusForm) {
          this.$refs.statusForm.clearValidate()
        }
      })
    },
    submitStatusForm() {
      this.$refs.statusForm.validate(valid => {
        if (!valid) {
          return
        }
        this.statusSubmitting = true
        setGunStatus(this.statusForm.gunId, this.statusForm.status).then(() => {
          this.$modal.msgSuccess('枪状态设置成功')
          this.statusFormOpen = false
          this.getList()
        }).catch(() => {
          // 错误提示由 request 拦截器统一展示
        }).finally(() => {
          this.statusSubmitting = false
        })
      })
    }
  }
}
</script>

<style scoped>
.es-hint {
  font-size: 12px;
  color: #64748b;
  line-height: 28px;
}
</style>
