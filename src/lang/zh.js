import ui from './zh-ui.js'
export default {
  app: {
    title: 'IOV后台管理系统'
  },
  common: {
    confirm: '确定',
    cancel: '取消',
    search: '搜索',
    reset: '重置',
    add: '新增',
    edit: '修改',
    delete: '删除',
    export: '导出',
    import: '导入',
    more: '更多',
    operate: '操作',
    status: '状态',
    createTime: '创建时间',
    updateTime: '更新时间',
    remark: '备注',
    yes: '是',
    no: '否',
    enable: '正常',
    disable: '停用',
    startDate: '开始日期',
    endDate: '结束日期',
    selectPlaceholder: '请选择',
    inputPlaceholder: '请输入',
    confirmDelete: '是否确认删除',
    confirmStatus: '确认要',
    tip: '系统提示',
    success: '操作成功',
    failed: '操作失败',
    close: '关闭'
  },
  error: {
    '401': '认证失败，无法访问系统资源',
    '403': '当前操作没有权限',
    '404': '访问资源不存在',
    default: '系统未知错误，请反馈给管理员',
    sessionExpired: '登录状态已过期，您可以继续留在该页面，或者重新登录',
    relogin: '重新登录',
    invalidSession: '无效的会话，或者会话已过期，请重新登录。',
    duplicateSubmit: '数据正在处理，请勿重复提交'
  },
  login: {
    username: '账号',
    password: '密码',
    captcha: '验证码',
    rememberMe: '记住密码',
    submit: '登 录',
    submitting: '登 录 中...',
    registerLink: '立即注册',
    ssoLogin: 'EIAM 单点登录',
    usernameRequired: '请输入您的账号',
    passwordRequired: '请输入您的密码',
    captchaRequired: '请输入验证码'
  },
  register: {
    title: 'IOV后台管理系统',
    username: '账号',
    password: '密码',
    confirmPassword: '确认密码',
    captcha: '验证码',
    submit: '注 册',
    submitting: '注 册 中...',
    loginLink: '使用已有账户登录',
    usernameRequired: '请输入您的账号',
    usernameSize: '用户账号长度必须介于 2 和 20 之间',
    passwordRequired: '请输入您的密码',
    passwordSize: '用户密码长度必须介于 5 和 20 之间',
    passwordPattern: '不能包含非法字符：< > " \' \\ |',
    confirmRequired: '请再次输入您的密码',
    passwordMismatch: '两次输入的密码不一致',
    captchaRequired: '请输入验证码',
    success: '恭喜你，您的账号 {username} 注册成功！'
  },
  navbar: {
    profile: '个人中心',
    layoutSetting: '布局设置',
    logout: '退出登录',
    logoutConfirm: '确定注销并退出系统吗？',
    language: '语言',
    zhCN: '简体中文',
    enUS: 'English',
    tenantSwitch: '租户切换',
    alarmNotice: '告警通知',
    layoutSize: '布局大小',
    search: '菜单搜索'
  },
  settings: {
    title: '主题风格设置',
    themeColor: '主题颜色',
    layoutTitle: '系统布局配置',
    topNav: '开启 TopNav',
    tagsView: '开启 Tags-Views',
    fixedHeader: '固定 Header',
    sidebarLogo: '显示 Logo',
    dynamicTitle: '动态标题',
    save: '保存配置',
    reset: '重置配置',
    saveSuccess: '设置保存成功',
    resetSuccess: '正在清除设置缓存并刷新，请稍候...'
  },
  tagsView: {
    refresh: '刷新页面',
    close: '关闭当前',
    closeOthers: '关闭其他',
    closeAll: '关闭所有',
    closeLeft: '关闭左侧',
    closeRight: '关闭右侧'
  },
  headerSearch: {
    placeholder: '菜单搜索',
    noData: '没有找到相关菜单'
  },
  rightToolbar: {
    refresh: '刷新',
    showSearch: '显示搜索',
    hideSearch: '隐藏搜索',
    columns: '显隐列',
    columnVisible: '显示/隐藏',
    show: '显示',
    hide: '隐藏'
  },
  fileUpload: {
    upload: '上传文件',
    uploadSuccess: '上传成功',
    uploadFailed: '上传失败',
    fileTooLarge: '文件大小不能超过',
    fileType: '文件格式不正确'
  },
  imageUpload: {
    upload: '上传图片',
    uploadSuccess: '上传成功',
    uploadFailed: '上传失败',
    fileTooLarge: '文件大小不能超过',
    fileType: '文件格式不正确'
  },
  system: {
    user: {
      title: '用户管理',
      deptName: '部门名称',
      userName: '用户名称',
      nickName: '用户昵称',
      phone: '手机号码',
      status: '状态',
      dept: '归属部门',
      bindEmployee: '绑定员工',
      bound: '已绑定',
      unbound: '未绑定',
      addTitle: '添加用户',
      editTitle: '修改用户',
      resetPwd: '重置密码',
      authRole: '分配角色',
      password: '用户密码',
      email: '邮箱',
      sex: '性别',
      more: '更多',
      importTitle: '用户导入',
      importTip: '是否更新已经存在的用户数据',
      importTemplate: '下载模板',
      userList: '用户列表',
      employeeOptionsPlaceholder: '输入工号/姓名搜索员工',
      createTime: '创建时间',
      statusChangeConfirm: '确认要',
      statusChangeSuffix: '用户吗？'
    },
    role: {
      title: '角色管理',
      roleName: '角色名称',
      roleKey: '权限字符',
      roleSort: '显示顺序',
      status: '状态',
      menuPerm: '菜单权限',
      dataScope: '数据范围',
      assignUser: '分配用户',
      addTitle: '添加角色',
      editTitle: '修改角色'
    },
    menu: {
      title: '菜单管理',
      menuName: '菜单名称',
      menuNameEn: '菜单英文名',
      orderNum: '排序',
      perms: '权限标识',
      component: '组件路径',
      status: '状态',
      addTitle: '添加菜单',
      editTitle: '修改菜单',
      parentMenu: '上级菜单',
      menuType: '菜单类型',
      icon: '菜单图标',
      path: '路由地址'
    },
    dict: {
      title: '字典管理',
      dictName: '字典名称',
      dictType: '字典类型',
      dictLabel: '字典标签',
      dictLabelEn: '字典标签(英文)',
      dictValue: '字典键值',
      status: '状态',
      addTitle: '添加字典类型',
      editTitle: '修改字典类型',
      dataTitle: '字典数据',
      dataAddTitle: '添加字典数据',
      dataEditTitle: '修改字典数据'
    },
    dept: {
      title: '部门管理',
      deptName: '部门名称',
      orderNum: '显示顺序',
      status: '状态',
      parentDept: '上级部门',
      addTitle: '添加部门',
      editTitle: '修改部门'
    },
    post: {
      title: '岗位管理',
      postName: '岗位名称',
      postCode: '岗位编码',
      orderNum: '岗位顺序',
      status: '状态',
      addTitle: '添加岗位',
      editTitle: '修改岗位'
    },
    config: {
      title: '参数设置',
      configName: '参数名称',
      configKey: '参数键名',
      configValue: '参数键值',
      builtIn: '系统内置',
      addTitle: '添加参数',
      editTitle: '修改参数'
    },
    notice: {
      title: '通知公告',
      noticeTitle: '公告标题',
      noticeType: '公告类型',
      status: '状态',
      addTitle: '添加公告',
      editTitle: '修改公告'
    },
    operlog: {
      title: '操作日志',
      operId: '日志编号',
      titleCol: '系统模块',
      businessType: '操作类型',
      operName: '操作人员',
      operIp: '操作地址',
      operTime: '操作日期',
      status: '操作状态'
    },
    logininfor: {
      title: '登录日志',
      infoId: '访问编号',
      userName: '用户名称',
      ipaddr: '登录地址',
      status: '登录状态',
      msg: '操作信息',
      loginTime: '访问时间'
    },
    profile: {
      title: '个人中心',
      userInfo: '基本资料',
      changePwd: '修改密码',
      avatar: '头像',
      nickName: '用户昵称',
      phone: '手机号码',
      email: '邮箱',
      save: '保存',
      oldPwd: '旧密码',
      newPwd: '新密码',
      confirmPwd: '确认密码'
    }
  },
  monitor: {
    online: {
      title: '在线用户',
      tokenId: '会话编号',
      userName: '登录名称',
      deptName: '所属部门',
      ipaddr: '登录IP',
      loginLocation: '登录地点',
      browser: '浏览器',
      os: '操作系统',
      loginTime: '登录时间',
      forceLogout: '强退'
    },
    job: {
      title: '定时任务',
      jobName: '任务名称',
      jobGroup: '任务组名',
      invokeTarget: '调用目标字符串',
      cronExpression: 'cron执行表达式',
      status: '状态',
      addTitle: '添加任务',
      editTitle: '修改任务'
    }
  },
  tool: {
    gen: {
      title: '代码生成',
      tableName: '表名称',
      tableComment: '表描述',
      className: '实体类名称',
      createTime: '创建时间',
      editTitle: '修改生成配置'
    },
    build: {
      title: '表单构建'
    }
  },
  ui
}
