import ui from './en-ui.js'
export default {
  app: {
    title: 'IOV Admin Portal'
  },
  common: {
    confirm: 'OK',
    cancel: 'Cancel',
    search: 'Search',
    reset: 'Reset',
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    export: 'Export',
    import: 'Import',
    more: 'More',
    operate: 'Actions',
    status: 'Status',
    createTime: 'Created At',
    updateTime: 'Updated At',
    remark: 'Remark',
    yes: 'Yes',
    no: 'No',
    enable: 'Normal',
    disable: 'Disabled',
    startDate: 'Start Date',
    endDate: 'End Date',
    selectPlaceholder: 'Please select',
    inputPlaceholder: 'Please enter',
    confirmDelete: 'Are you sure to delete',
    confirmStatus: 'Are you sure to',
    tip: 'System Notice',
    success: 'Operation succeeded',
    failed: 'Operation failed',
    close: 'Close'
  },
  error: {
    '401': 'Authentication failed; access denied',
    '403': 'No permission for this operation',
    '404': 'Resource not found',
    default: 'Unknown system error, please report to the administrator',
    sessionExpired: 'Session has expired. You can stay on this page or log in again.',
    relogin: 'Log in again',
    invalidSession: 'Invalid or expired session. Please log in again.',
    duplicateSubmit: 'Request is being processed; do not submit repeatedly'
  },
  login: {
    username: 'Account',
    password: 'Password',
    captcha: 'Captcha',
    rememberMe: 'Remember me',
    submit: 'Sign in',
    submitting: 'Signing in...',
    registerLink: 'Register now',
    ssoLogin: 'EIAM Single Sign-On',
    usernameRequired: 'Please enter your account',
    passwordRequired: 'Please enter your password',
    captchaRequired: 'Please enter the captcha'
  },
  register: {
    title: 'IOV Admin Portal',
    username: 'Account',
    password: 'Password',
    confirmPassword: 'Confirm password',
    captcha: 'Captcha',
    submit: 'Register',
    submitting: 'Registering...',
    loginLink: 'Sign in with existing account',
    usernameRequired: 'Please enter your account',
    usernameSize: 'Account length must be between 2 and 20 characters',
    passwordRequired: 'Please enter your password',
    passwordSize: 'Password length must be between 5 and 20 characters',
    passwordPattern: 'Cannot contain illegal characters: < > " \' \\ |',
    confirmRequired: 'Please enter your password again',
    passwordMismatch: 'The two passwords do not match',
    captchaRequired: 'Please enter the captcha',
    success: 'Congratulations, your account {username} has been registered!'
  },
  navbar: {
    profile: 'Profile',
    layoutSetting: 'Layout Settings',
    logout: 'Sign out',
    logoutConfirm: 'Are you sure to sign out?',
    language: 'Language',
    zhCN: '简体中文',
    enUS: 'English',
    tenantSwitch: 'Tenant Switch',
    alarmNotice: 'Alarms',
    layoutSize: 'Layout Size',
    search: 'Menu Search'
  },
  settings: {
    title: 'Theme Settings',
    themeColor: 'Theme Color',
    layoutTitle: 'Layout Settings',
    topNav: 'Enable TopNav',
    tagsView: 'Enable Tags-Views',
    fixedHeader: 'Fixed Header',
    sidebarLogo: 'Show Logo',
    dynamicTitle: 'Dynamic Title',
    save: 'Save Settings',
    reset: 'Reset Settings',
    saveSuccess: 'Settings saved',
    resetSuccess: 'Clearing settings cache and refreshing, please wait...'
  },
  tagsView: {
    refresh: 'Refresh Page',
    close: 'Close Current',
    closeOthers: 'Close Others',
    closeAll: 'Close All',
    closeLeft: 'Close Left',
    closeRight: 'Close Right'
  },
  headerSearch: {
    placeholder: 'Menu Search',
    noData: 'No matching menu found'
  },
  rightToolbar: {
    refresh: 'Refresh',
    showSearch: 'Show Search',
    hideSearch: 'Hide Search',
    columns: 'Columns',
    columnVisible: 'Show/Hide',
    show: 'Show',
    hide: 'Hide'
  },
  fileUpload: {
    upload: 'Upload File',
    uploadSuccess: 'Upload succeeded',
    uploadFailed: 'Upload failed',
    fileTooLarge: 'File size must not exceed',
    fileType: 'Invalid file format'
  },
  imageUpload: {
    upload: 'Upload Image',
    uploadSuccess: 'Upload succeeded',
    uploadFailed: 'Upload failed',
    fileTooLarge: 'File size must not exceed',
    fileType: 'Invalid file format'
  },
  system: {
    user: {
      title: 'User Management',
      deptName: 'Department Name',
      userName: 'User Name',
      nickName: 'Nickname',
      phone: 'Phone Number',
      status: 'Status',
      dept: 'Department',
      bindEmployee: 'Bound Employee',
      bound: 'Bound',
      unbound: 'Unbound',
      addTitle: 'Add User',
      editTitle: 'Edit User',
      resetPwd: 'Reset Password',
      authRole: 'Assign Roles',
      password: 'Password',
      email: 'Email',
      sex: 'Gender',
      more: 'More',
      importTitle: 'Import Users',
      importTip: 'Update existing user data',
      importTemplate: 'Download Template',
      userList: 'User List',
      employeeOptionsPlaceholder: 'Search employees by code/name',
      createTime: 'Created At',
      statusChangeConfirm: 'Are you sure to',
      statusChangeSuffix: 'this user?'
    },
    role: {
      title: 'Role Management',
      roleName: 'Role Name',
      roleKey: 'Permission Key',
      roleSort: 'Sort Order',
      status: 'Status',
      menuPerm: 'Menu Permissions',
      dataScope: 'Data Scope',
      assignUser: 'Assign Users',
      addTitle: 'Add Role',
      editTitle: 'Edit Role'
    },
    menu: {
      title: 'Menu Management',
      menuName: 'Menu Name',
      menuNameEn: 'Menu Name (English)',
      orderNum: 'Order',
      perms: 'Permission Key',
      component: 'Component Path',
      status: 'Status',
      addTitle: 'Add Menu',
      editTitle: 'Edit Menu',
      parentMenu: 'Parent Menu',
      menuType: 'Menu Type',
      icon: 'Menu Icon',
      path: 'Route Path'
    },
    dict: {
      title: 'Dictionary Management',
      dictName: 'Dictionary Name',
      dictType: 'Dictionary Type',
      dictLabel: 'Dictionary Label',
      dictLabelEn: 'Dictionary Label (English)',
      dictValue: 'Dictionary Value',
      status: 'Status',
      addTitle: 'Add Dictionary Type',
      editTitle: 'Edit Dictionary Type',
      dataTitle: 'Dictionary Data',
      dataAddTitle: 'Add Dictionary Data',
      dataEditTitle: 'Edit Dictionary Data'
    },
    dept: {
      title: 'Department Management',
      deptName: 'Department Name',
      orderNum: 'Sort Order',
      status: 'Status',
      parentDept: 'Parent Department',
      addTitle: 'Add Department',
      editTitle: 'Edit Department'
    },
    post: {
      title: 'Position Management',
      postName: 'Position Name',
      postCode: 'Position Code',
      orderNum: 'Sort Order',
      status: 'Status',
      addTitle: 'Add Position',
      editTitle: 'Edit Position'
    },
    config: {
      title: 'Parameter Settings',
      configName: 'Parameter Name',
      configKey: 'Parameter Key',
      configValue: 'Parameter Value',
      builtIn: 'Built-in',
      addTitle: 'Add Parameter',
      editTitle: 'Edit Parameter'
    },
    notice: {
      title: 'Notifications',
      noticeTitle: 'Notice Title',
      noticeType: 'Notice Type',
      status: 'Status',
      addTitle: 'Add Notice',
      editTitle: 'Edit Notice'
    },
    operlog: {
      title: 'Operation Logs',
      operId: 'Log ID',
      titleCol: 'Module',
      businessType: 'Operation Type',
      operName: 'Operator',
      operIp: 'IP Address',
      operTime: 'Operation Time',
      status: 'Status'
    },
    logininfor: {
      title: 'Login Logs',
      infoId: 'ID',
      userName: 'User Name',
      ipaddr: 'IP Address',
      status: 'Login Status',
      msg: 'Message',
      loginTime: 'Access Time'
    },
    profile: {
      title: 'Profile',
      userInfo: 'Basic Information',
      changePwd: 'Change Password',
      avatar: 'Avatar',
      nickName: 'Nickname',
      phone: 'Phone Number',
      email: 'Email',
      save: 'Save',
      oldPwd: 'Old Password',
      newPwd: 'New Password',
      confirmPwd: 'Confirm Password'
    }
  },
  monitor: {
    online: {
      title: 'Online Users',
      tokenId: 'Session ID',
      userName: 'Login Name',
      deptName: 'Department',
      ipaddr: 'Login IP',
      loginLocation: 'Location',
      browser: 'Browser',
      os: 'OS',
      loginTime: 'Login Time',
      forceLogout: 'Force Logout'
    },
    job: {
      title: 'Scheduled Jobs',
      jobName: 'Job Name',
      jobGroup: 'Job Group',
      invokeTarget: 'Invoke Target',
      cronExpression: 'Cron Expression',
      status: 'Status',
      addTitle: 'Add Job',
      editTitle: 'Edit Job'
    }
  },
  tool: {
    gen: {
      title: 'Code Generation',
      tableName: 'Table Name',
      tableComment: 'Table Comment',
      className: 'Class Name',
      createTime: 'Created At',
      editTitle: 'Edit Generation Config'
    },
    build: {
      title: 'Form Builder'
    }
  },
  ui
}
