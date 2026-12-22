<template>
  <div class="navbar">
    <hamburger id="hamburger-container" :is-active="sidebar.opened" class="hamburger-container" @toggleClick="toggleSideBar" />

    <breadcrumb id="breadcrumb-container" class="breadcrumb-container" v-if="!topNav"/>
    <top-nav id="topmenu-container" class="topmenu-container" v-if="topNav"/>

    <div class="right-menu">
      <template v-if="device!=='mobile'">
        <search id="header-search" class="right-menu-item" />

        <screenfull id="screenfull" class="right-menu-item hover-effect" />

        <el-tooltip :content="$t('navbar.layoutSize')" effect="dark" placement="bottom">
          <size-select id="size-select" class="right-menu-item hover-effect" />
        </el-tooltip>

      </template>

      <el-dropdown class="right-menu-item hover-effect timezone-dropdown" trigger="click" @command="handleSetTimezone">
        <div class="timezone-trigger">
          <i class="el-icon-time right-menu-icon" />
          <span class="timezone-name">{{ timezoneLabel }}</span>
          <i class="el-icon-arrow-down el-icon--right" />
        </div>
        <el-dropdown-menu slot="dropdown">
          <el-dropdown-item v-for="tz in timezoneOptions" :key="tz" :command="tz" :disabled="tz === timezone">
            {{ timezoneItemLabel(tz) }}
          </el-dropdown-item>
        </el-dropdown-menu>
      </el-dropdown>

      <el-dropdown class="right-menu-item hover-effect language-dropdown" trigger="click" @command="handleSetLang">
        <div class="language-trigger">
          <svg-icon icon-class="international" class-name="right-menu-icon" />
          <span class="language-name">{{ langLabel }}</span>
          <i class="el-icon-arrow-down el-icon--right" />
        </div>
        <el-dropdown-menu slot="dropdown">
          <el-dropdown-item command="zh-CN" :disabled="lang === 'zh-CN'">{{ $t('navbar.zhCN') }}</el-dropdown-item>
          <el-dropdown-item command="en-US" :disabled="lang === 'en-US'">{{ $t('navbar.enUS') }}</el-dropdown-item>
        </el-dropdown-menu>
      </el-dropdown>

      <el-dropdown class="avatar-container right-menu-item hover-effect" trigger="click">
        <div class="avatar-wrapper">
          <img :src="avatar" class="user-avatar">
          <i class="el-icon-caret-bottom" />
        </div>
        <el-dropdown-menu slot="dropdown">
          <router-link to="/user/profile">
            <el-dropdown-item>{{ $t('navbar.profile') }}</el-dropdown-item>
          </router-link>
          <el-dropdown-item @click.native="setting = true">
            <span>{{ $t('navbar.layoutSetting') }}</span>
          </el-dropdown-item>
          <el-dropdown-item divided @click.native="logout">
            <span>{{ $t('navbar.logout') }}</span>
          </el-dropdown-item>
        </el-dropdown-menu>
      </el-dropdown>
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex'
import Breadcrumb from '@/components/Breadcrumb'
import TopNav from '@/components/TopNav'
import Hamburger from '@/components/Hamburger'
import Screenfull from '@/components/Screenfull'
import SizeSelect from '@/components/SizeSelect'
import Search from '@/components/HeaderSearch'
import { COMMON_TIMEZONES, formatTimezoneOffset } from '@/utils/timezone'

export default {
  components: {
    Breadcrumb,
    TopNav,
    Hamburger,
    Screenfull,
    SizeSelect,
    Search
  },
  computed: {
    ...mapGetters([
      'sidebar',
      'avatar',
      'device',
      'lang',
      'timezone'
    ]),
    langLabel() {
      return this.lang === 'en-US' ? this.$t('navbar.enUS') : this.$t('navbar.zhCN')
    },
    timezoneOptions() {
      const list = COMMON_TIMEZONES.slice()
      if (this.timezone && list.indexOf(this.timezone) === -1) {
        list.unshift(this.timezone)
      }
      return list
    },
    timezoneLabel() {
      if (!this.timezone) return ''
      return this.timezone + ' (' + formatTimezoneOffset(this.timezone) + ')'
    },
    setting: {
      get() {
        return this.$store.state.settings.showSettings
      },
      set(val) {
        this.$store.dispatch('settings/changeSetting', {
          key: 'showSettings',
          value: val
        })
      }
    },
    topNav: {
      get() {
        return this.$store.state.settings.topNav
      }
    }
  },
  methods: {
    handleSetLang(lang) {
      if (lang === this.lang) return
      this.$store.dispatch('lang/changeLang', lang)
    },
    handleSetTimezone(tz) {
      if (tz === this.timezone) return
      this.$store.dispatch('timezone/changeTimezone', tz)
    },
    timezoneItemLabel(tz) {
      return tz + ' (' + formatTimezoneOffset(tz) + ')'
    },
    toggleSideBar() {
      this.$store.dispatch('app/toggleSideBar')
    },
    async logout() {
      this.$confirm(this.$t('navbar.logoutConfirm'), this.$t('common.tip'), {
        confirmButtonText: this.$t('common.confirm'),
        cancelButtonText: this.$t('common.cancel'),
        type: 'warning'
      }).then(() => {
        this.$store.dispatch('LogOut').then(() => {
          location.href = '/';
        })
      }).catch(() => {});
    }
  }
}
</script>

<style lang="scss" scoped>
.navbar {
  height: 56px;
  overflow: hidden;
  position: relative;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0,21,41,.08);

  .hamburger-container {
    line-height: 52px;
    height: 100%;
    float: left;
    cursor: pointer;
    transition: background .3s;
    -webkit-tap-highlight-color:transparent;

    &:hover {
      background: rgba(0, 0, 0, .025)
    }
  }

  .breadcrumb-container {
    float: left;
  }

  .topmenu-container {
    position: absolute;
    left: 56px;
  }

  .errLog-container {
    display: inline-block;
    vertical-align: top;
  }

  .right-menu {
    float: right;
    height: 100%;
    line-height: 56px;

    &:focus {
      outline: none;
    }

    .right-menu-item {
      display: inline-block;
      padding: 0 8px;
      height: 100%;
      font-size: 18px;
      color: #5a5e66;
      vertical-align: text-bottom;

      .right-menu-icon {
        width: 20px;
        height: 20px;
        vertical-align: middle;
      }

      &.hover-effect {
        cursor: pointer;
        transition: background .3s;

        &:hover {
          background: rgba(0, 0, 0, .025)
        }
      }
    }

    .timezone-dropdown,
    .language-dropdown {
      .timezone-trigger,
      .language-trigger {
        display: inline-flex;
        align-items: center;
        height: 56px;
        font-size: 13px;
        line-height: 1;
      }

      .timezone-name,
      .language-name {
        font-size: 13px;
        font-weight: 400;
        line-height: 1;
        white-space: nowrap;
      }

      .right-menu-icon {
        width: 16px;
        height: 16px;
        margin-right: 4px;
      }

      .el-icon--right {
        margin-left: 2px;
        font-size: 10px;
      }
    }

    .avatar-container {
      margin-right: 30px;

      .avatar-wrapper {
        margin-top: 5px;
        position: relative;

        .user-avatar {
          cursor: pointer;
          width: 40px;
          height: 40px;
          border-radius: 10px;
        }

        .el-icon-caret-bottom {
          cursor: pointer;
          position: absolute;
          right: -20px;
          top: 25px;
          font-size: 12px;
        }
      }
    }
  }
}
</style>
