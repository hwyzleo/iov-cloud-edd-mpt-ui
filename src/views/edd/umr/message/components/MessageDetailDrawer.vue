<template>
  <el-drawer
    title="消息详情"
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
      <el-empty v-else-if="!loading && !detail.id" description="消息不存在" />
      <template v-else>
        <h4 class="umr-section-title">基本信息</h4>
        <el-descriptions :column="1" border size="small" class="umr-descriptions">
          <el-descriptions-item label="消息ID">{{ text(detail.id) }}</el-descriptions-item>
          <el-descriptions-item label="分类">{{ text(detail.categoryCode) }}</el-descriptions-item>
          <el-descriptions-item label="模板代码">{{ text(detail.templateCode) }}</el-descriptions-item>
          <el-descriptions-item label="来源">{{ sourceLabel(detail.source) }}</el-descriptions-item>
          <el-descriptions-item label="目标类型">{{ targetLabel(detail.targetType) }}</el-descriptions-item>
          <el-descriptions-item label="业务键">{{ text(detail.bizKey) }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="stateTagType(detail.state)" size="mini">{{ stateLabel(detail.state) }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <h4 class="umr-section-title">内容（渲染后）</h4>
        <el-descriptions :column="1" border size="small" class="umr-descriptions">
          <el-descriptions-item label="标题">{{ text(detail.title) }}</el-descriptions-item>
          <el-descriptions-item label="正文">
            <div class="umr-content">{{ text(detail.content) }}</div>
          </el-descriptions-item>
          <el-descriptions-item label="跳转链接">{{ text(detail.deepLink) }}</el-descriptions-item>
          <el-descriptions-item label="跳转参数">{{ bizParamsText }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="umr-section-title">推送与有效期</h4>
        <el-descriptions :column="1" border size="small" class="umr-descriptions">
          <el-descriptions-item label="是否推送">{{ detail.pushEnabled ? '是' : '否' }}</el-descriptions-item>
          <el-descriptions-item label="推送模板">{{ text(detail.pushTemplateCode) }}</el-descriptions-item>
          <el-descriptions-item label="发布时间">{{ time(detail.publishTime) }}</el-descriptions-item>
          <el-descriptions-item label="撤回时间">{{ time(detail.revokeTime) }}</el-descriptions-item>
          <el-descriptions-item label="过期时间">{{ time(detail.expireTime) }}</el-descriptions-item>
          <el-descriptions-item label="记录版本">{{ text(detail.rowVersion) }}</el-descriptions-item>
        </el-descriptions>

        <div v-if="detail.targetType === 'LIST'" class="umr-target-list">
          <h4 class="umr-section-title">指定账号</h4>
          <el-tag
            v-for="accountId in targetAccountIds"
            :key="accountId"
            size="mini"
            style="margin: 0 6px 6px 0"
          >{{ accountId }}</el-tag>
        </div>

        <div class="umr-tip">仅展示渲染后的标题与正文；后端不返回模板变量原文，页面也不展示 pushToken、VIN 明文或通道凭据。</div>
      </template>
    </div>
  </el-drawer>
</template>

<script>
/**
 * 消息详情抽屉（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 使用 umr:message:list 权限读取 GET /api/mpt/message/v1/{id}；
 * 仅展示设计约定的白名单字段。
 */
import { parseTime } from '@/utils/ruoyi'
import { getMessage } from '@/api/edd/umr/message'
import {
  EMPTY_TEXT,
  messageSourceLabel,
  messageStateLabel,
  messageStateTagType,
  messageTargetLabel,
  toMessageDetail
} from '@/utils/edd/umr/message'

export default {
  name: 'MessageDetailDrawer',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    messageId: {
      type: [Number, String],
      default: null
    }
  },
  data() {
    return {
      loading: false,
      error: null,
      detail: {}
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
    },
    targetAccountIds() {
      return Array.isArray(this.detail.targetAccountIds) ? this.detail.targetAccountIds : []
    },
    bizParamsText() {
      const bizParams = this.detail.bizParams
      if (!bizParams || Object.keys(bizParams).length === 0) {
        return EMPTY_TEXT
      }
      return JSON.stringify(bizParams)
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
      this.error = null
      if (this.messageId === null || this.messageId === undefined || this.messageId === '') {
        this.error = '缺少消息标识'
        return
      }
      this.loading = true
      getMessage(this.messageId)
        .then(response => {
          const data = (response && response.data) || null
          if (!data || data.id === undefined || data.id === null) {
            this.error = '消息不存在或已删除'
            return
          }
          this.detail = toMessageDetail(data)
        })
        .catch(() => {
          this.error = '消息加载失败，请稍后重试'
        })
        .finally(() => {
          this.loading = false
        })
    },
    stateLabel(state) {
      return messageStateLabel(state)
    },
    stateTagType(state) {
      return messageStateTagType(state)
    },
    sourceLabel(source) {
      return messageSourceLabel(source)
    },
    targetLabel(targetType) {
      return messageTargetLabel(targetType)
    },
    text(value) {
      return value === undefined || value === null || value === '' ? EMPTY_TEXT : value
    },
    time(value) {
      return value ? parseTime(value) : EMPTY_TEXT
    },
    reset() {
      this.detail = {}
      this.error = null
      this.loading = false
    }
  }
}
</script>

<style scoped>
.umr-section-title {
  margin: 16px 0 8px;
  font-size: 14px;
  color: #303133;
}

.umr-descriptions {
  margin-bottom: 8px;
}

.umr-content {
  white-space: pre-wrap;
  word-break: break-all;
}

.umr-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-top: 12px;
}
</style>
