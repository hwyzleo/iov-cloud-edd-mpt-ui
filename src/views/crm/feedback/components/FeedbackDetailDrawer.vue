<template>
  <detail-drawer
    :visible.sync="innerVisible"
    title="意见反馈详情"
    size="760px"
    append-to-body
  >
    <div v-loading="loading" class="feedback-detail">
      <div class="detail-toolbar">
        <span class="detail-tip">反馈内容按纯文本展示，不解析 HTML；截图地址为短期签名地址</span>
        <el-button size="mini" icon="el-icon-refresh" @click="reload">刷新详情</el-button>
      </div>

      <el-alert
        v-if="error"
        :title="error"
        type="error"
        :closable="false"
        show-icon
      />
      <div v-if="error" class="error-actions">
        <el-button size="mini" type="primary" plain icon="el-icon-refresh" @click="reload">重试</el-button>
      </div>

      <template v-else-if="hasDetail">
        <h4 class="detail-section-title">基本信息</h4>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="反馈编号">{{ text(detail.feedbackNo) }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ typeLabel(detail.type) }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusTag(detail.status)" size="mini">{{ statusLabel(detail.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="用户标识">{{ text(detail.userId) }}</el-descriptions-item>
          <el-descriptions-item label="来源">{{ sourceLabel(detail.source) }}</el-descriptions-item>
          <el-descriptions-item label="提交时间">{{ formatTime(detail.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ formatTime(detail.updatedAt) }}</el-descriptions-item>
          <el-descriptions-item label="完成时间">{{ formatTime(detail.completedAt) }}</el-descriptions-item>
          <el-descriptions-item label="处理人">{{ text(detail.handler) }}</el-descriptions-item>
          <el-descriptions-item label="联系方式">{{ contactText(detail.contact) }}</el-descriptions-item>
          <el-descriptions-item label="车辆关联">{{ relationText(detail.vehicleId) }}</el-descriptions-item>
          <el-descriptions-item label="订单关联">{{ relationText(detail.orderId) }}</el-descriptions-item>
          <el-descriptions-item label="分类">{{ categoryText(detail.category) }}</el-descriptions-item>
          <el-descriptions-item label="版本">{{ text(detail.version) }}</el-descriptions-item>
          <el-descriptions-item label="内部备注" :span="2">{{ remarkText(detail.internalRemark) }}</el-descriptions-item>
          <el-descriptions-item label="对外处理结果" :span="2">{{ handleResultText(detail.handleResult) }}</el-descriptions-item>
        </el-descriptions>

        <h4 class="detail-section-title">原始反馈内容</h4>
        <div class="feedback-content">{{ detail.content }}</div>

        <h4 class="detail-section-title">截图</h4>
        <template v-if="images.length">
          <div class="feedback-image-note">{{ imageNote }}</div>
          <div class="feedback-images">
            <el-image
              v-for="(image, index) in images"
              :key="image.imageId || index"
              :src="image.url"
              :preview-src-list="previewUrls"
              fit="cover"
              class="feedback-image"
            >
              <div slot="error" class="feedback-image-error">
                <i class="el-icon-picture-outline" />
              </div>
            </el-image>
          </div>
        </template>
        <div v-else class="feedback-empty-note">{{ imageNote }}</div>

        <h4 class="detail-section-title">操作记录</h4>
        <el-timeline v-if="operations.length" class="feedback-timeline">
          <el-timeline-item
            v-for="(item, index) in operations"
            :key="index"
            :timestamp="formatTime(item.createdAt)"
            placement="top"
          >
            <div class="operation-line">
              <span class="operation-operator">{{ text(item.operator) }}</span>
              <el-tag size="mini" type="info">{{ actionLabel(item.action) }}</el-tag>
            </div>
            <div class="operation-detail">{{ text(item.detail) }}</div>
          </el-timeline-item>
        </el-timeline>
        <div v-else class="feedback-empty-note">暂无操作记录</div>
      </template>

      <el-empty v-else-if="!loading" description="暂无数据" :image-size="80" />
    </div>

    <template slot="footer">
      <el-button size="mini" @click="innerVisible = false">关闭</el-button>
      <el-button
        v-if="canOrganize(detail.status)"
        v-hasPermi="['mkt:crm:feedback:handle']"
        size="mini"
        type="primary"
        plain
        @click="$emit('organize', detail)"
      >整理</el-button>
      <el-button
        v-if="canStart(detail.status)"
        v-hasPermi="['mkt:crm:feedback:handle']"
        size="mini"
        type="success"
        plain
        @click="$emit('start', detail)"
      >开始处理</el-button>
      <el-button
        v-if="canComplete(detail.status)"
        v-hasPermi="['mkt:crm:feedback:handle']"
        size="mini"
        type="warning"
        plain
        @click="$emit('complete', detail)"
      >完成处理</el-button>
    </template>
  </detail-drawer>
</template>

<script>
import { getFeedbackDetail } from '@/api/crm/feedback'
import {
  feedbackTypeLabel,
  feedbackStatusLabel,
  feedbackStatusTag,
  feedbackSourceLabel,
  feedbackOperationActionLabel,
  formatFeedbackTime,
  displayText,
  displayContact,
  displayCategory,
  displayInternalRemark,
  displayHandleResult,
  displayRelation,
  displayImageNote,
  canStart,
  canComplete,
  canOrganize
} from '@/utils/crm/feedback'

export default {
  name: 'FeedbackDetailDrawer',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    feedbackNo: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      loading: false,
      error: '',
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
    hasDetail() {
      return !!(this.detail && this.detail.feedbackNo)
    },
    images() {
      return Array.isArray(this.detail.images) ? this.detail.images : []
    },
    operations() {
      return Array.isArray(this.detail.operations) ? this.detail.operations : []
    },
    previewUrls() {
      return this.images.map(image => image && image.url).filter(Boolean)
    },
    imageNote() {
      return displayImageNote(this.images)
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.load()
      }
    },
    feedbackNo(value) {
      if (this.visible && value) {
        this.load()
      }
    }
  },
  methods: {
    typeLabel(value) {
      return feedbackTypeLabel(value)
    },
    statusLabel(value) {
      return feedbackStatusLabel(value)
    },
    statusTag(value) {
      return feedbackStatusTag(value)
    },
    sourceLabel(value) {
      return feedbackSourceLabel(value)
    },
    actionLabel(value) {
      return feedbackOperationActionLabel(value)
    },
    formatTime(value) {
      return formatFeedbackTime(value)
    },
    text(value) {
      return displayText(value)
    },
    contactText(value) {
      return displayContact(value)
    },
    categoryText(value) {
      return displayCategory(value)
    },
    remarkText(value) {
      return displayInternalRemark(value)
    },
    handleResultText(value) {
      return displayHandleResult(value)
    },
    relationText(value) {
      return displayRelation(value)
    },
    canStart,
    canComplete,
    canOrganize,
    reload() {
      this.load()
    },
    load() {
      if (!this.feedbackNo) {
        this.detail = {}
        this.error = '缺少反馈编号'
        return
      }
      this.loading = true
      this.error = ''
      this.detail = {}
      getFeedbackDetail(this.feedbackNo)
        .then(response => {
          const data = (response && response.data) || null
          if (!data || !data.feedbackNo) {
            this.error = '意见反馈不存在或已删除'
            return
          }
          this.detail = data
        })
        .catch(() => {
          this.detail = {}
          this.error = '详情加载失败，请稍后重试'
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>

<style scoped lang="scss">
.feedback-detail {
  padding-bottom: 16px;
  min-height: 200px;

  .detail-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .detail-tip {
    color: #64748b;
    font-size: 12px;
    line-height: 18px;
  }

  .error-actions {
    margin-top: 12px;
  }

  .detail-section-title {
    margin: 20px 0 8px;
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
  }

  .feedback-content {
    padding: 12px;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    background: #f8fafc;
    color: #334155;
    font-size: 13px;
    line-height: 20px;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .feedback-image-note {
    margin-bottom: 8px;
    color: #64748b;
    font-size: 12px;
    line-height: 18px;
  }

  .feedback-images {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .feedback-image {
    width: 120px;
    height: 120px;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    overflow: hidden;
  }

  .feedback-image-error {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    color: #94a3b8;
    font-size: 24px;
    background: #f1f5f9;
  }

  .feedback-empty-note {
    color: #94a3b8;
    font-size: 13px;
    line-height: 20px;
  }

  .feedback-timeline {
    padding-left: 2px;
  }

  .operation-line {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }

  .operation-operator {
    color: #0f172a;
    font-size: 13px;
    font-weight: 500;
  }

  .operation-detail {
    color: #475569;
    font-size: 13px;
    line-height: 20px;
    white-space: pre-wrap;
    word-break: break-word;
  }
}
</style>
