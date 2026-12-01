<template>
  <el-drawer
    title="投递记录详情（只读）"
    :visible.sync="innerVisible"
    size="640px"
    append-to-body
    @closed="reset"
  >
    <div v-loading="loading" class="umr-detail-body">
      <el-alert
        v-if="error"
        :title="error"
        type="error"
        :closable="false"
        show-icon
      />
      <el-empty v-else-if="!loading && !detail.id" description="投递记录不存在" />
      <template v-else>
        <h4 class="umr-section-title">业务标识</h4>
        <el-descriptions :column="1" border size="small" class="umr-descriptions">
          <el-descriptions-item label="记录ID">{{ text(detail.id) }}</el-descriptions-item>
          <el-descriptions-item label="operationId">{{ text(detail.operationId) }}</el-descriptions-item>
          <el-descriptions-item label="eventType">{{ text(detail.eventType) }}</el-descriptions-item>
          <el-descriptions-item label="bizKey">{{ text(detail.bizKey) }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="umr-section-title">模板与账号</h4>
        <el-descriptions :column="1" border size="small" class="umr-descriptions">
          <el-descriptions-item label="模板代码">{{ text(detail.templateCode) }}</el-descriptions-item>
          <el-descriptions-item label="账号ID">{{ text(detail.accountId) }}</el-descriptions-item>
          <el-descriptions-item label="VIN 掩码">{{ text(detail.vinMasked) }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="umr-section-title">通道结果</h4>
        <el-descriptions :column="1" border size="small" class="umr-descriptions">
          <el-descriptions-item label="投递状态">
            <el-tag :type="stateTagType(detail.state)" size="mini">{{ stateLabel(detail.state) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="重试次数">{{ text(detail.retryCount) }}</el-descriptions-item>
          <el-descriptions-item label="外部结果码">{{ text(detail.externalCode) }}</el-descriptions-item>
          <el-descriptions-item label="外部消息标识">{{ text(detail.externalMsgId) }}</el-descriptions-item>
          <el-descriptions-item label="失败原因">{{ text(detail.failReason) }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="umr-section-title">时间线</h4>
        <el-descriptions :column="1" border size="small" class="umr-descriptions">
          <el-descriptions-item
            v-for="item in timeline"
            :key="item.key"
            :label="item.label"
          >{{ time(item.value) }}</el-descriptions-item>
        </el-descriptions>

        <div class="umr-tip">仅展示白名单字段与 VIN 掩码，不展示 VIN 明文、vin_hash、pushToken 或 extras 原文；本页不提供重发、编辑、删除、导出与统计能力。</div>
      </template>
    </div>
  </el-drawer>
</template>

<script>
/**
 * 推送记录只读详情抽屉（EDD-UMR-DSN-CR-003 §5.3）。
 *
 * 使用行 id 调用 GET /push-record/v1/{id}，分组展示业务标识、模板与账号、
 * 通道结果、失败原因、重试信息与时间线；不提供任何写操作。
 */
import { parseTime } from '@/utils/ruoyi'
import { getPushRecord } from '@/api/edd/umr/pushRecord'
import {
  EMPTY_TEXT,
  buildPushRecordTimeline,
  pushRecordStateLabel,
  pushRecordStateTagType,
  toPushRecordDetail
} from '@/utils/edd/umr/pushRecord'

export default {
  name: 'PushRecordDetailDrawer',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    recordId: {
      type: [Number, String],
      default: null
    }
  },
  data() {
    return {
      loading: false,
      error: null,
      detail: {},
      timeline: []
    }
  },
  computed: {
    innerVisible: {
      get() {
        return this.visible
      },
      set(value) {
        this.$emit('update:visible', value)
      }
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.load()
      }
    }
  },
  methods: {
    load() {
      this.detail = {}
      this.timeline = []
      this.error = null
      if (this.recordId === null || this.recordId === undefined || this.recordId === '') {
        this.error = '缺少投递记录标识'
        return
      }
      this.loading = true
      getPushRecord(this.recordId)
        .then(response => {
          const data = (response && response.data) || null
          if (!data || data.id === undefined || data.id === null) {
            this.error = '投递记录不存在或已被保留期清理'
            return
          }
          this.detail = toPushRecordDetail(data)
          this.timeline = buildPushRecordTimeline(this.detail)
        })
        .catch(() => {
          this.error = '投递记录加载失败，请稍后重试'
        })
        .finally(() => {
          this.loading = false
        })
    },
    stateLabel(state) {
      return pushRecordStateLabel(state)
    },
    stateTagType(state) {
      return pushRecordStateTagType(state)
    },
    text(value) {
      return value === undefined || value === null || value === '' ? EMPTY_TEXT : value
    },
    time(value) {
      return value ? parseTime(value) : EMPTY_TEXT
    },
    reset() {
      this.detail = {}
      this.timeline = []
      this.error = null
      this.loading = false
    }
  }
}
</script>

<style scoped>
.umr-detail-body {
  padding: 0 20px 20px;
}

.umr-section-title {
  margin: 18px 0 8px;
  font-size: 14px;
  color: #303133;
}

.umr-descriptions {
  margin-bottom: 4px;
}

.umr-tip {
  color: #909399;
  font-size: 12px;
  line-height: 18px;
  margin-top: 16px;
}
</style>
