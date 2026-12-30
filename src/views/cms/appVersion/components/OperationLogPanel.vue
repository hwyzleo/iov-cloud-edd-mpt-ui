<template>
  <div v-hasPermi="['mkt:cms:appVersion:history']" class="operation-log-panel">
    <el-form v-show="showSearch" :inline="true" size="small" :model="query">
      <el-form-item label="对象类型">
        <el-select v-model="query.objectType" clearable placeholder="全部" @change="handleQuery">
          <el-option label="全部" value="" />
          <el-option
            v-for="item in objectTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="对象 ID">
        <el-input
          v-model="query.objectId"
          clearable
          maxlength="64"
          placeholder="版本ID/策略ID"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="动作">
        <el-select v-model="query.action" clearable placeholder="全部" @change="handleQuery">
          <el-option label="全部" value="" />
          <el-option
            v-for="item in actionOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="操作人">
        <el-input
          v-model="query.operator"
          clearable
          maxlength="64"
          placeholder="精确匹配操作人"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="操作时间">
        <el-date-picker
          v-model="dateRange"
          type="datetimerange"
          value-format="yyyy-MM-dd HH:mm:ss"
          range-separator="至"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          style="width: 380px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" size="mini" icon="el-icon-search" @click="handleQuery">搜索</el-button>
        <el-button size="mini" icon="el-icon-refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8 list-toolbar">
      <el-col :span="1.5">
        <el-button size="mini" icon="el-icon-refresh" @click="getLogs">刷新</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="getLogs" />
    </el-row>

    <el-alert
      v-if="loadError"
      type="error"
      :closable="false"
      show-icon
      :title="loadError"
    />
    <div v-if="loadError" class="block-actions">
      <el-button size="mini" type="primary" plain icon="el-icon-refresh" @click="getLogs">重试</el-button>
    </div>

    <template v-else>
      <el-table v-loading="loading" :data="list" empty-text="暂无操作记录">
        <el-table-column v-if="columns[0].visible" label="操作时间" width="170" align="center">
          <template slot-scope="scope">{{ formatTime(scope.row.operatedAt) }}</template>
        </el-table-column>
        <el-table-column v-if="columns[1].visible" label="对象类型" width="100" align="center">
          <template slot-scope="scope">{{ objectTypeLabel(scope.row.objectType) }}</template>
        </el-table-column>
        <el-table-column v-if="columns[2].visible" prop="objectId" label="对象 ID" min-width="180" show-overflow-tooltip />
        <el-table-column v-if="columns[3].visible" label="动作" width="120" align="center">
          <template slot-scope="scope">
            <el-tag :type="actionTagType(scope.row.action)" size="mini">{{ actionLabel(scope.row.action) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[4].visible" prop="operator" label="操作人" width="120" align="center" />
        <el-table-column v-if="columns[5].visible" label="前后状态" width="200" align="center">
          <template slot-scope="scope">
            {{ formatLogStatusTransition(scope.row.beforeStatus, scope.row.afterStatus) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center" fixed="right" class-name="small-padding fixed-width">
          <template slot-scope="scope">
            <el-button type="text" size="mini" icon="el-icon-view" @click="openSnapshot(scope.row)">查看快照</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        :total="total"
        :page.sync="query.pageNum"
        :limit.sync="query.pageSize"
        @pagination="getLogs"
      />
    </template>

    <snapshot-dialog :visible.sync="snapshotVisible" :log="snapshotLog" />
  </div>
</template>

<script>
import { listAppVersionLogs } from '@/api/cms/appVersion'
import { loadListColumns } from '@/utils/listColumns'
import {
  LOG_ACTION_OPTIONS,
  LOG_OBJECT_TYPE_OPTIONS,
  actionLabel,
  actionTagType,
  buildOperationLogParams,
  formatAppVersionTime,
  formatLogStatusTransition,
  objectTypeLabel,
  resolveAppVersionError
} from '@/utils/cms/appVersion'
import SnapshotDialog from './SnapshotDialog.vue'

const LOG_COLUMN_DEFS = [
  { key: 0, label: '操作时间' },
  { key: 1, label: '对象类型' },
  { key: 2, label: '对象 ID' },
  { key: 3, label: '动作' },
  { key: 4, label: '操作人' },
  { key: 5, label: '前后状态' }
]

function emptyLogQuery() {
  return {
    objectType: '',
    objectId: '',
    action: '',
    operator: '',
    pageNum: 1,
    pageSize: 10
  }
}

export default {
  name: 'OperationLogPanel',
  components: { SnapshotDialog },
  props: {
    preset: {
      type: Object,
      default: null
    },
    presetKey: {
      type: Number,
      default: 0
    }
  },
  data() {
    return {
      columns: loadListColumns('CmsAppVersionLogs', LOG_COLUMN_DEFS),
      showSearch: true,
      loading: false,
      loadError: '',
      list: [],
      total: 0,
      query: emptyLogQuery(),
      dateRange: [],
      snapshotVisible: false,
      snapshotLog: null
    }
  },
  computed: {
    objectTypeOptions() {
      return LOG_OBJECT_TYPE_OPTIONS
    },
    actionOptions() {
      return LOG_ACTION_OPTIONS
    }
  },
  watch: {
    presetKey() {
      this.applyPreset(this.preset)
      this.getLogs()
    }
  },
  created() {
    this.applyPreset(this.preset)
    this.getLogs()
  },
  methods: {
    objectTypeLabel,
    actionLabel,
    actionTagType,
    formatLogStatusTransition,
    formatTime(value) {
      return formatAppVersionTime(value)
    },
    applyPreset(preset) {
      this.query = emptyLogQuery()
      this.dateRange = []
      if (preset && (preset.objectType || preset.objectId)) {
        this.query.objectType = preset.objectType || ''
        this.query.objectId = preset.objectId || ''
      }
    },
    handleQuery() {
      this.query.pageNum = 1
      this.getLogs()
    },
    resetQuery() {
      this.query = emptyLogQuery()
      this.dateRange = []
      this.getLogs()
    },
    getLogs() {
      const params = buildOperationLogParams(this.query, this.dateRange)
      if (params === null) {
        this.$modal.msgWarning('操作时间范围不合法，请重新选择')
        return
      }
      this.loading = true
      this.loadError = ''
      listAppVersionLogs(params)
        .then(response => {
          const data = (response && response.data) || {}
          const items = Array.isArray(data.items) ? data.items : []
          const total = Number(data.total) || 0
          if (!items.length && total > 0 && this.query.pageNum > 1) {
            const maxPage = Math.max(1, Math.ceil(total / this.query.pageSize))
            if (this.query.pageNum > maxPage) {
              this.query.pageNum = maxPage
              this.loading = false
              this.getLogs()
              return
            }
          }
          this.list = items
          this.total = total
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '操作记录加载失败，请稍后重试')
          this.list = []
          this.total = 0
          this.loadError = resolved.displayText
        })
        .finally(() => {
          this.loading = false
        })
    },
    openSnapshot(row) {
      this.snapshotLog = row
      this.snapshotVisible = true
    }
  }
}
</script>

<style lang="scss" scoped>
.block-actions {
  margin-top: 12px;
}
</style>
