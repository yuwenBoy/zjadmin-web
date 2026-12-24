import router from './routers'
import Layout from '../layout/index'
import store from '@/store'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css' // progress bar style
import { getToken } from '@/utils/storage'
import { getModuleAll } from '@/api/system/module'
import { filterAsyncRouter } from '@/store/modules/permission'
import Config from '@/settings'
NProgress.configure({ showSpinner: false })
const whiteList = ['/login','/adminLogin','/businessLogin','/merchantApplication']
// 构建期注入的端标识：merchant=商家端，platform=平台端，未设置（本地开发）不限制
const APP_END = process.env.VUE_APP_APP_END
const HOME_LOGIN = APP_END === 'merchant' ? '/businessLogin' : APP_END === 'platform' ? '/adminLogin' : '/login'
// 非本端的登录入口，直接归位
const foreignLoginPaths = APP_END === 'merchant' ? ['/login', '/adminLogin'] : APP_END === 'platform' ? ['/login', '/businessLogin'] : []
router.beforeEach((to, from, next) => {
  if (to.meta.title) {
    document.title = to.meta.title + '-' + Config.title
  }
  NProgress.start()
  if (foreignLoginPaths.indexOf(to.path) !== -1) {
    NProgress.done()
    return next(getToken() ? '/' : HOME_LOGIN)
  }
  // 免登录白名单页面（如商家入驻申请）直接放行，不拉取用户信息和菜单，避免残留过期 token 触发 401
  if (whiteList.indexOf(to.path) !== -1) {
    NProgress.done()
    return next()
  }
  if (getToken()) {
    
    // 已登录且要跳转的页面是登录页
    if (to.path === '/login') {
      next({ path: '/' })
      NProgress.done()
    } else {
      if (store.getters.roles.length === 0) {
        //  判断当前用户是否已拉取完user_info信息
        store.dispatch('GetInfo').then(res => {
          // 拉取userInfo
          // 用户信息获取成功后初始化 WebSocket
          store.dispatch('chat/initSocket')
          loadMenus(next, to)
        }).catch((err) => {
          store.dispatch('LogOut').then(() => {
            location.reload() // 为了重新实例化vue-router对象 避免bug
          })
        })
        // next()
      } else if (store.getters.loadMenus) {
        // 修改成false，防止死循环
        store.dispatch('updateLoadMenus').then(res => {})
        loadMenus(next, to)
      } else {
        next()
      }
    }
  } else {
    if (whiteList.indexOf(to.path) !== -1) { // 在免登录白名单，直接进入
      next()
    } else {
      next(`${HOME_LOGIN}?redirect=${to.fullPath}`) // 未登录统一去本端登录页
      NProgress.done()
    }
  }
})

// 加载菜单
export const loadMenus = (next, to) => {
  getModuleAll().then(res => {
    const asyncRouter = filterAsyncRouter(res.result || [])
    asyncRouter.push({ path: '*', redirect: '/404', hidden: true });
    store.dispatch('GenerateRoutes', asyncRouter).then(() => { // 存储路由
      router.addRoutes(asyncRouter) // 动态添加可访问路由表
      next({ ...to, replace: true })
    })
  })
}

// 维护历史栈用于判断（简单版）
const historyStack = [];
let currentIndex = -1;
router.afterEach((to) => {
  // 更新历史栈
  if (currentIndex < historyStack.length - 1) {
    // 如果在中间插入新路由，截断后面的
    historyStack.splice(currentIndex + 1);
  }
  historyStack.push(to.path);
  currentIndex++;
  
  // 同步状态给 Electron 主进程
  if (window.electronAPI) {
      window.electronAPI.updateRouterState({
        canGoBack: currentIndex > 0 && to.path !== '/login', // 登录页不能返回
        canGoForward: currentIndex < historyStack.length - 1,
        currentPath: to.path
      });
  }
  NProgress.done()
})
