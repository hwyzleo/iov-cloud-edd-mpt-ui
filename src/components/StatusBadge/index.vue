<template>
  <span
    class="status-badge"
    :class="[
      `status-badge--${type}`,
      { 'status-badge--pulse': pulse && dot }
    ]"
    :style="customStyle"
  >
    <span v-if="dot" class="status-badge__dot" :style="dotStyle" />
    <span class="status-badge__text">{{ text || label }}</span>
  </span>
</template>

<script>
/**
 * 状态微徽章（设计规范：高度 22px / 圆角 4px / 6px 呼吸圆点）
 * 语义映射：
 *   normal  -> 正常/纯电   #10B981
 *   transit -> 在途/燃油   #0284C7
 *   warning -> 预警/临界   #D97706
 *   danger  -> 严重/危险   #DC2626
 *   offline -> 离线/停用   #64748B
 */
const PALETTE = {
  normal: { color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', text: '#047857' },
  transit: { color: '#0284C7', bg: '#F0F9FF', border: '#BAE6FD', text: '#0369A1' },
  warning: { color: '#D97706', bg: '#FFFBEB', border: '#FDE68A', text: '#B45309' },
  danger: { color: '#DC2626', bg: '#FEF2F2', border: '#FECACA', text: '#B91C1C' },
  offline: { color: '#64748B', bg: '#F1F5F9', border: '#CBD5E1', text: '#475569' }
}

export default {
  name: 'StatusBadge',
  props: {
    // 语义类型：normal / transit / warning / danger / offline
    type: {
      type: String,
      default: 'normal',
      validator: v => Object.prototype.hasOwnProperty.call(PALETTE, v)
    },
    text: {
      type: String,
      default: ''
    },
    label: {
      type: String,
      default: ''
    },
    // 是否显示圆点
    dot: {
      type: Boolean,
      default: true
    },
    // 是否呼吸动画
    pulse: {
      type: Boolean,
      default: true
    },
    // 自定义主色（覆盖 type 预设）
    color: {
      type: String,
      default: ''
    }
  },
  computed: {
    palette() {
      return PALETTE[this.type] || PALETTE.normal
    },
    customStyle() {
      if (!this.color) return {}
      return {
        color: this.color,
        borderColor: this.color,
        backgroundColor: `${this.color}14`
      }
    },
    dotStyle() {
      return { backgroundColor: this.color || this.palette.color }
    }
  }
}
</script>

<style lang="scss" scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 4px;
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  box-sizing: border-box;
  vertical-align: middle;

  &__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    margin-right: 6px;
    flex-shrink: 0;
  }

  &__text {
    display: inline-block;
  }

  &--normal {
    color: #047857;
    background-color: #ECFDF5;
    border-color: #A7F3D0;
  }

  &--transit {
    color: #0369A1;
    background-color: #F0F9FF;
    border-color: #BAE6FD;
  }

  &--warning {
    color: #B45309;
    background-color: #FFFBEB;
    border-color: #FDE68A;
  }

  &--danger {
    color: #B91C1C;
    background-color: #FEF2F2;
    border-color: #FECACA;
  }

  &--offline {
    color: #475569;
    background-color: #F1F5F9;
    border-color: #CBD5E1;
  }

  &--pulse .status-badge__dot {
    animation: status-badge-pulse 1.6s ease-in-out infinite;
  }
}

@keyframes status-badge-pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.45);
  }
  70% {
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
  }
}
</style>
