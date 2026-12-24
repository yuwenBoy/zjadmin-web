import axios from "axios";
import jwtDecode from "jwt-decode";
import router from "@/router/routers";
import { Notification, MessageBox, Loading } from "element-ui";
import store from "../store";
import { getToken, setToken, getRTExp, getRefreshToken } from "@/utils/storage";
import Config from "@/settings";
// 改成
import { BASE_API } from '@/config/api.js';
let loading,
  isRefreshing = false,
  retryReqs = [];
// 全局loading加载开始
function startLoading() {
  loading = Loading.service({
    lock: true,
    text: "数据加载中，请稍等",
    spinner: "el-icon-loading",
    background: "rgba(255, 255, 255, 0.8)",
    customClass: "global-ajax-loading"
  });
}

// 全局loading加载完毕
function endLoading() {
  if (loading) {
    loading.close();
    loading = null;
  }
}

// 创建axios实例
const service = axios.create({
  baseURL: BASE_API,// process.env.VUE_APP_BASEURL,
  timeout: Config.timeout // 请求超时时间
});

// request拦截器
service.interceptors.request.use(
  async config => {
    // 获取 Token
    let token;
    token = getToken(); // 优先使用当前窗口 localStorage 中的 token，保证与路由守卫判断一致
    if (!token && window.electronAPI) {
      const appConfig = await window.electronAPI.getAppConfig()
      token = appConfig.token // Electron 兜底
    }
    if (token) {
      config.headers["Authorization"] = token;
    }
    config.headers["Content-Type"] = "application/json";
    const currentUser = store.getters.user || {};
    let storeId = null;
    if (Number(currentUser.userType) === 2) {
      const storeList = (currentUser.business && currentUser.business.store) || [];
      const currentId = store.getters.currentStoreId;
      const matched = currentId
        ? storeList.find(item => String(item.id) === String(currentId))
        : null;
      const targetStore =
        matched || storeList.find(item => Number(item.isDefault) === 1) || storeList[0];
      if (targetStore) {
        storeId = targetStore.id;
      }
    }
    if (storeId) {
      config.headers["X-Store-Id"] = storeId;
      const url = config.url || "";
      // 门店管理接口本身由页面显式传 storeId，避免强制注入覆盖页面操作目标
      const isStoreManageApi = url.indexOf("/store/") !== -1;
      if (!isStoreManageApi) {
        const method = (config.method || "get").toLowerCase();
        if (method === "get" || method === "delete") {
          const params = Object.assign({}, config.params || {});
          if (params.storeId === undefined || params.storeId === null || params.storeId === "") {
            params.storeId = storeId;
          }
          config.params = params;
        } else if (!(config.data instanceof FormData)) {
          let body = config.data;
          if (typeof body === "string") {
            try {
              body = JSON.parse(body);
            } catch (e) {
              body = null;
            }
          }
          if (body && typeof body === "object" && !Array.isArray(body)) {
            const data = Object.assign({}, body);
            if (data.storeId === undefined || data.storeId === null || data.storeId === "") {
              data.storeId = storeId;
            }
            config.data = data;
          }
        }
      }
    }
    if(config.showLoading === undefined || config.showLoading){
          startLoading();
    }
    return config;
  },
  error => {
    // Do something with request error
    Promise.reject(error);
  }
);

// response 拦截器
service.interceptors.response.use(
  response => {
    endLoading();
    if (response.config.responseType === "blob") {
      if (response.status === 200) {
        return response;
      } else {
        Notification.error({ title: "文件下载失败，或此文件不存在。" });
      }
    } else {
      return response.data;
    }
  },
  async error => {
    endLoading();
    if (error.toString().indexOf("Error: timeout") !== -1) {
      Notification.error({
        title: "网络请求超时",
        duration: 5000
      });
      return Promise.reject(error);
    }
    
    const response = error.response;
    const config = response.config;
    let code = response.status;
    if (code) {
      if (code === 401) {
        // 免登录公开页面（登录页、商家入驻申请页）不弹登录过期提示、不跳转
        const publicPaths = ["/login", "/adminLogin", "/businessLogin", "/merchantApplication"];
        if (publicPaths.indexOf(router.currentRoute.path) !== -1) {
          return Promise.reject(error);
        }
        // 如果刷新的过期时间小于当前时间，刷新token再请求一次获取新token
        if (getRTExp() <= Date.now()) {
          MessageBox.confirm(
            "登录状态已过期，您可以继续留在该页面，或者重新登录？",
            "提示",
            {
              confirmButtonText: "重新登录",
              cancelButtonText: "取消",
              type: "warning"
            }
          ).then(() => {
            store.dispatch("LogOut").then(() => {
              location.reload(); // 为了重新实例化vue-router对象 避免bug
            });
          }).catch(() => {
            // 用户取消，留在当前页面
          });
        } else if (!isRefreshing) {
          try {
            isRefreshing = true;
            let user = jwtDecode(getRefreshToken());
            const res = await request({
              url: "/auth/updateToken",
              method: "post",
              data: { id: user.id, username: user.username, business_id: user.business_id, userType: user.userType }
            });
            if (res.code === 0) {
              const data = res.result;
              setToken(data.accessToken, data.refreshToken);
              // 队列中的请求刷新成功后，再请求一次
              for (let i = 0, len = retryReqs.length; i < len; i++) {
                retryReqs[i](data.accessToken);
              }
              // 队列请求完成，清空
              retryReqs = [];
              // 返回触发 401 接口正常结果
              config.baseURL = "";
              config.headers = {
                ...config.headers,
                Authorization: data.accessToken
              };
              return await request(config);
            }
          } catch (error) {
            Notification.error({
              title: "登录状态已过期，请重新登录",
              duration: 5000
            });
            store.dispatch("LogOut").then(() => {
              location.reload();
            });
          } finally {
            isRefreshing = false;
          }
        } else {
          // 刷新 token 期间，将其他请求存入队列，刷新成功之后重新请求一次
          return new Promise((resolve, reject) => {
            config.baseURL = "";
            retryReqs.push(token => {
              config.headers = { ...config.headers, Authorization: token };
              resolve(request(config));
            });
          });
        }
      } else if (code === 403) {
        router.push({ path: "/401" });
      } else {
        const errorMsg = response.data.message;
        if (errorMsg !== undefined) {
          Notification.error({
            title: errorMsg,
            duration: 5000
          });
        }
      }
    } else {
      Notification.error({
        title: "接口请求失败",
        duration: 5000
      });
    }
    return Promise.reject(error);
  }
);
async function request(req) {
  return service.request(req);
}

export default service;
