import axios from 'axios'
import { Notification, MessageBox, Message, Loading } from 'element-ui'
import store from '@/store'
import { getToken } from '@/utils/auth'
import errorCode from '@/utils/errorCode'
import i18n from '@/lang'
import { tansParams, blobValidate } from "@/utils/ruoyi";
import cache from '@/plugins/cache'
import { saveAs } from 'file-saver'
import { DEFAULT_TIMEZONE, getBrowserTimezone, getCachedTimezone } from '@/utils/timezone'

let downloadLoadingInstance;
// 是否显示重新登录
export let isRelogin = { show: false };

axios.defaults.headers['Content-Type'] = 'application/json;charset=utf-8'
// 创建axios实例
const service = axios.create({
  // axios中请求配置有baseURL选项，表示请求URL公共部分
  baseURL: process.env.VUE_APP_BASE_API,
  // 超时
  timeout: 10000
})

// EDD-MPT-DSN-CR-004：门户所选时区（账号偏好/本地缓存/浏览器/默认 Asia/Shanghai）；浏览器时区识别不到且无缓存时提示一次避免刷屏
let timezoneFallbackWarned = false
function warnTimezoneFallback() {
  if (timezoneFallbackWarned) return
  timezoneFallbackWarned = true
  Message.warning('无法获取浏览器时区，时间将按默认时区（Asia/Shanghai）显示，可在导航栏切换时区')
}

// request拦截器
service.interceptors.request.use(config => {
  // 是否需要设置 token
  const isToken = (config.headers || {}).isToken === false
  // 是否需要防止数据重复提交
  const isRepeatSubmit = (config.headers || {}).repeatSubmit === false
  if (getToken() && !isToken) {
    config.headers['Authorization'] = 'Bearer ' + getToken() // 让每个请求携带自定义token 请根据实际情况自行修改
  }
  // EDD-MPT-DSN-CR-003：门户多语言统一语言标识（业务页面直连请求同样携带）
  const currentLang = store.getters.lang || 'zh-CN'
  config.headers['Accept-Language'] = currentLang
  // EDD-MPT-DSN-CR-004：X-Timezone 统一取门户所选时区（TSP-DSN-CR-015 沿用 X-Timezone，后端按 X-Timezone > 默认 Asia/Shanghai 输出展示墙钟）
  const currentTimezone = store.getters.timezone || DEFAULT_TIMEZONE
  config.headers['X-Timezone'] = currentTimezone
  if (!getBrowserTimezone() && !getCachedTimezone()) {
    warnTimezoneFallback()
  }
  // get请求映射params参数
  if (config.method === 'get' && config.params) {
    let url = config.url + '?' + tansParams(config.params);
    url = url.slice(0, -1);
    config.params = {};
    config.url = url;
  }
  if (!isRepeatSubmit && (config.method === 'post' || config.method === 'put')) {
    const requestObj = {
      url: config.url,
      data: typeof config.data === 'object' ? JSON.stringify(config.data) : config.data,
      time: new Date().getTime()
    }
    const requestSize = Object.keys(JSON.stringify(requestObj)).length; // 请求数据大小
    const limitSize = 5 * 1024 * 1024; // 限制存放数据5M
    if (requestSize >= limitSize) {
      console.warn(`[${config.url}]: ` + '请求数据大小超出允许的5M限制，无法进行防重复提交验证。')
      return config;
    }
    const sessionObj = cache.session.getJSON('sessionObj')
    if (sessionObj === undefined || sessionObj === null || sessionObj === '') {
      cache.session.setJSON('sessionObj', requestObj)
    } else {
      const s_url = sessionObj.url;                  // 请求地址
      const s_data = sessionObj.data;                // 请求数据
      const s_time = sessionObj.time;                // 请求时间
      const interval = 1000;                         // 间隔时间(ms)，小于此时间视为重复提交
      if (s_data === requestObj.data && requestObj.time - s_time < interval && s_url === requestObj.url) {
        const message = i18n.t('error.duplicateSubmit');
        console.warn(`[${s_url}]: ` + message)
        return Promise.reject(new Error(message))
      } else {
        cache.session.setJSON('sessionObj', requestObj)
      }
    }
  }
  return config
}, error => {
    console.log(error)
    Promise.reject(error)
})

// 响应拦截器
service.interceptors.response.use(res => {
    // 未设置状态码则默认成功状态
    const code = Number(res.data.code) || 200;
    // 获取错误信息（兼容后端 ApiResponse 的 message 字段）
    const msg = res.data.msg || res.data.message || errorCode[String(code)] || i18n.t('error.default')
    // 二进制数据则直接返回
    if (res.request.responseType ===  'blob' || res.request.responseType ===  'arraybuffer') {
      return res.data
    }
    if (code === 401) {
      if (!isRelogin.show) {
        isRelogin.show = true;
        MessageBox.confirm(i18n.t('error.sessionExpired'), i18n.t('common.tip'), { confirmButtonText: i18n.t('error.relogin'), cancelButtonText: i18n.t('common.cancel'), type: 'warning' }).then(() => {
          isRelogin.show = false;
          store.dispatch('LogOut').then(() => {
            location.href = '/';
          })
      }).catch(() => {
        isRelogin.show = false;
      });
    }
      return Promise.reject(i18n.t('error.invalidSession'))
    } else if (code === 500) {
      if (!res.config || !res.config.silent) {
        Message({ message: msg, type: 'error' })
      }
      return Promise.reject(new Error(msg))
    } else if (code === 601) {
      if (!res.config || !res.config.silent) {
        Message({ message: msg, type: 'warning' })
      }
      return Promise.reject('error')
    } else if (code !== 200) {
      if (!res.config || !res.config.silent) {
        Notification.error({ title: msg })
      }
      return Promise.reject('error')
    } else {
      return res.data
    }
  },
  error => {
    console.log('err' + error)
    const silent = error && error.config && error.config.silent
    // 后端返回统一 ApiResponse 时优先展示其脱敏业务消息（如服务网关 SGW-* 错误）
    const responseData = error && error.response && error.response.data
    if (responseData && responseData.code && (responseData.message || responseData.msg)) {
      if (!silent) {
        Message({
          message: responseData.message || responseData.msg,
          type: 'error',
          duration: 5 * 1000
        })
      }
      return Promise.reject(error)
    }
    let { message } = error;
    if (message == "Network Error") {
      message = "后端接口连接异常";
    } else if (message.includes("timeout")) {
      message = "系统接口请求超时";
    } else if (message.includes("Request failed with status code")) {
      message = "系统接口" + message.substr(message.length - 3) + "异常";
    }
    if (!silent) {
      Message({ message: message, type: 'error', duration: 5 * 1000 })
    }
    return Promise.reject(error)
  }
)

// 通用下载方法
export function download(url, params, filename, config) {
  downloadLoadingInstance = Loading.service({ text: "正在下载数据，请稍候", spinner: "el-icon-loading", background: "rgba(0, 0, 0, 0.7)", })
  return service.post(url, params, {
    transformRequest: [(params) => { return tansParams(params) }],
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    responseType: 'blob',
    ...config
  }).then(async (data) => {
    const isBlob = blobValidate(data);
    if (isBlob) {
      const blob = new Blob([data])
      saveAs(blob, filename)
    } else {
      const resText = await data.text();
      const rspObj = JSON.parse(resText);
      const errMsg = errorCode[rspObj.code] || rspObj.msg || rspObj.message || errorCode['default']
      Message.error(errMsg);
    }
    downloadLoadingInstance.close();
  }).catch((r) => {
    console.error(r)
    Message.error('下载文件出现错误，请联系管理员！')
    downloadLoadingInstance.close();
  })
}

export default service
