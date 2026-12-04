<template>
  <el-drawer
    :visible.sync="visible"
    :title="title"
    :size="size"
    direction="rtl"
    :append-to-body="appendToBody"
    :modal="modal"
    :wrapper-closable="wrapperClosable"
    :destroy-on-close="destroyOnClose"
    class="detail-drawer"
    @open="handleOpen"
    @opened="handleOpened"
    @close="handleClose"
    @closed="handleClosed"
  >
    <div class="detail-drawer__body">
      <slot />
    </div>
    <div v-if="$slots.footer" class="detail-drawer__footer">
      <slot name="footer" />
    </div>
  </el-drawer>
</template>

<script>
/**
 * 详情侧滑抽屉（设计规范：480px / 640px，从右侧滑出，不破坏主列表分页）
 * - size 默认 480px，可传 '640px' 或 '50%' 等任意 el-drawer size 值
 * - 内置规范的标题、内边距、底部操作区样式
 */
export default {
  name: 'DetailDrawer',
  model: {
    prop: 'visible',
    event: 'update:visible'
  },
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: ''
    },
    // 规范尺寸：'480px' 或 '640px'
    size: {
      type: String,
      default: '480px'
    },
    appendToBody: {
      type: Boolean,
      default: true
    },
    modal: {
      type: Boolean,
      default: true
    },
    wrapperClosable: {
      type: Boolean,
      default: true
    },
    destroyOnClose: {
      type: Boolean,
      default: false
    }
  },
  methods: {
    handleOpen() {
      this.$emit('open')
    },
    handleOpened() {
      this.$emit('opened')
    },
    handleClose() {
      this.$emit('update:visible', false)
      this.$emit('close')
    },
    handleClosed() {
      this.$emit('closed')
    }
  }
}
</script>

<style lang="scss" scoped>
.detail-drawer {
  &__body {
    padding: 0 20px;
  }

  &__footer {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 12px 20px;
    background: #FFFFFF;
    border-top: 1px solid #E2E8F0;
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
}
</style>

<style lang="scss">
// el-drawer 全局规范样式（影响所有 detail-drawer 及业务 drawer）
.detail-drawer.el-drawer {
  .el-drawer__header {
    height: 56px;
    line-height: 56px;
    padding: 0 20px;
    margin-bottom: 0;
    border-bottom: 1px solid #E2E8F0;
    color: #0F172A;
    font-weight: 600;
    font-size: 16px;
  }

  .el-drawer__body {
    padding: 16px 0;
    background: #FFFFFF;
  }
}
</style>
