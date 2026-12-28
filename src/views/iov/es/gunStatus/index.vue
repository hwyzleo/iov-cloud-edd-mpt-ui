<template>
  <div class="app-container">
    <div v-hasPermi="['iov:es:gunStatus:list']">
      <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true" label-width="88px">
        <el-form-item label="所属站点" prop="stationId">
          <station-select v-model="queryParams.stationId" placeholder="请选择所属站点" style="width: 260px" />
        </el-form-item>
        <el-form-item label="枪编码" prop="gunCode">
          <el-input v-model="queryParams.gunCode" placeholder="请输入枪编码" clearable style="width: 180px" @keyup.enter.native="handleQuery" />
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
          <el-button v-hasPermi="['iov:es:gun:add']" type="primary" plain icon="el-icon-plus" size="mini" @click="openAddGun">新增枪</el-button>
        </el-col>
        <el-col :span="1.5">
          <span class="es-hint">枪状态按 status_time + TTL（默认 30 分钟）判定有效期，过期视为未知；真实来源枪状态不可手工设置。新增枪后可在列表点击「设置状态」。</span>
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

    <el-dialog title="新增枪" :visible.sync="gunFormOpen" width="720px" append-to-body :close-on-click-modal="false">
      <el-alert v-if="!hasPermi('iov:es:station:list')" title="当前账号无站点查看权限（iov:es:station:list），无法选择所属站点" type="warning" :closable="false" show-icon style="margin-bottom: 12px" />
      <el-form ref="gunForm" :model="gunForm" :rules="gunRules" label-width="110px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="所属站点" prop="stationId">
              <station-select v-model="gunForm.stationId" placeholder="请选择所属站点" @input="handleGunStationChange" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属桩" prop="pileId">
              <el-select v-model="gunForm.pileId" :placeholder="pilePlaceholder" :loading="pileLoading" :disabled="gunForm.stationId === '' || gunForm.stationId === null || gunForm.stationId === undefined || !hasPermi('iov:es:pile:list')" filterable clearable style="width: 100%">
                <el-option v-for="item in pileOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="枪编码" prop="gunCode">
              <el-input v-model="gunForm.gunCode" placeholder="请输入内部枪编码（全局唯一）" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="接口标准" prop="interfaceStandard">
              <el-select v-model="gunForm.interfaceStandard" placeholder="请选择接口标准" filterable style="width: 100%">
                <el-option v-for="item in interfaceStandardOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="额定功率(kW)" prop="ratedPower">
              <el-input v-model="gunForm.ratedPower" placeholder="例如 60.00" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="电压范围" prop="voltageRange">
              <el-input v-model="gunForm.voltageRange" placeholder="例如 500-750V" maxlength="64" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="电流范围" prop="currentRange">
              <el-input v-model="gunForm.currentRange" placeholder="例如 0-250A" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="来源标识" prop="sourceId">
              <source-select v-model="gunForm.sourceId" placeholder="请选择来源（可选）" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="外部标识" prop="externalId">
              <el-input v-model="gunForm.externalId" placeholder="外部接口标识（可选）" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="来源更新时间" prop="sourceUpdateTime">
              <el-date-picker v-model="gunForm.sourceUpdateTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="选填" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="gunSubmitting" @click="submitGunForm">确 定</el-button>
        <el-button @click="gunFormOpen = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import SourceSelect from '../components/SourceSelect.vue'
import StationSelect from '../components/StationSelect.vue'
import {
  GUN_STATUS_OPTIONS,
  SOURCE_TYPE_OPTIONS,
  optionLabel,
  optionTag,
  normalizeQuery,
  normalizeOptions,
  normalizePileOptions,
  buildPileListParams,
  buildGunPayload,
  validateNewGunForm,
  buildGunStatusQueryParams,
  hasPermission,
  canManualSetGunStatus
} from '../esMeta'
import { listGunStatus, setGunStatus } from '@/api/iov/es/gunStatus'
import { listPile } from '@/api/iov/es/pile'
import { addGun } from '@/api/iov/es/gun'
import { getInterfaceStandardOptions } from '@/api/iov/es/dict'

const COLUMN_DEFS = [
  { key: 0, label: '枪' },
  { key: 1, label: '桩/站点' },
  { key: 2, label: '枪状态' },
  { key: 3, label: '状态时间' },
  { key: 4, label: '来源类型' },
  { key: 5, label: '来源标记' },
  { key: 6, label: '状态有效期' }
]

const emptyGunForm = () => ({
  stationId: '',
  pileId: '',
  gunCode: '',
  interfaceStandard: '',
  ratedPower: '',
  voltageRange: '',
  currentRange: '',
  sourceId: '',
  externalId: '',
  sourceUpdateTime: null
})

export default {
  name: 'IovEsGunStatus',
  components: { SourceSelect, StationSelect },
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
        gunCode: undefined,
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
      },
      interfaceStandardOptions: [],
      gunFormOpen: false,
      gunSubmitting: false,
      gunForm: emptyGunForm(),
      gunRules: {
        stationId: [{ required: true, message: '请选择所属站点', trigger: 'change' }],
        pileId: [{ required: true, message: '请选择所属桩', trigger: 'change' }],
        gunCode: [{ required: true, message: '枪编码不能为空', trigger: 'blur' }],
        interfaceStandard: [{ required: true, message: '请选择接口标准', trigger: 'change' }],
        ratedPower: [{ pattern: /^\d+(\.\d{1,2})?$/, message: '额定功率须为非负数字，最多两位小数', trigger: 'blur' }]
      },
      pileOptions: [],
      pileLoading: false,
      pileRequestSeq: 0
    }
  },
  computed: {
    pilePlaceholder() {
      if (!this.hasPermi('iov:es:pile:list')) {
        return '无可选桩（无桩查看权限）'
      }
      if (this.gunForm.stationId === '' || this.gunForm.stationId === null || this.gunForm.stationId === undefined) {
        return '请先选择站点'
      }
      if (this.pileLoading) {
        return '加载桩中...'
      }
      return '请选择所属桩'
    }
  },
  created() {
    this.getList()
    this.loadInterfaceStandards()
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
    loadInterfaceStandards() {
      getInterfaceStandardOptions().then(response => {
        this.interfaceStandardOptions = normalizeOptions(response && response.data)
      }).catch(() => {
        this.interfaceStandardOptions = []
      })
    },
    getList() {
      this.loading = true
      listGunStatus(buildGunStatusQueryParams(this.queryParams)).then(response => {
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
        gunCode: undefined,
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
    },
    openAddGun() {
      this.gunForm = emptyGunForm()
      this.pileOptions = []
      this.gunFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.gunForm) {
          this.$refs.gunForm.clearValidate()
        }
      })
    },
    handleGunStationChange(stationId) {
      this.gunForm.stationId = stationId === null || stationId === undefined ? '' : stationId
      this.gunForm.pileId = ''
      this.pileOptions = []
      if (this.gunForm.stationId === '') {
        return
      }
      this.loadPilesForGun(this.gunForm.stationId)
    },
    loadPilesForGun(stationId) {
      if (!this.hasPermi('iov:es:pile:list')) {
        this.pileOptions = []
        return
      }
      const seq = ++this.pileRequestSeq
      this.pileLoading = true
      listPile(normalizeQuery(buildPileListParams(stationId))).then(response => {
        if (seq !== this.pileRequestSeq) {
          return
        }
        const data = (response && response.data) || {}
        const items = data.items || data.list || data.rows || []
        this.pileOptions = normalizePileOptions(items)
      }).catch(() => {
        if (seq === this.pileRequestSeq) {
          this.pileOptions = []
        }
      }).finally(() => {
        if (seq === this.pileRequestSeq) {
          this.pileLoading = false
        }
      })
    },
    submitGunForm() {
      this.$refs.gunForm.validate(valid => {
        if (!valid) {
          return
        }
        const errors = validateNewGunForm(this.gunForm)
        if (errors.length > 0) {
          this.$modal.msgWarning(errors[0])
          return
        }
        const payload = buildGunPayload(this.gunForm)
        this.gunSubmitting = true
        addGun(payload).then(() => {
          this.$modal.msgSuccess('枪新增成功')
          this.gunFormOpen = false
          this.getList()
        }).catch(() => {
          // 错误提示由 request 拦截器统一展示
        }).finally(() => {
          this.gunSubmitting = false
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
