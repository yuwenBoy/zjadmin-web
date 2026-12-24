import { login, getUserInfo, logout } from '@/api/system/user'
import { getToken, setToken, removeToken } from '@/utils/storage'
import router from '@/router/routers'
const user = {
    state: {
        token: getToken(),
        user: {},
        roles: [],
        // 当前选中门店ID（按窗口 sessionStorage 持久化，避免 Electron 多窗口串店）
        currentStoreId: sessionStorage.getItem('currentStoreId') || '',
        // 第一次加载菜单时用到
        loadMenus: false
    },

    mutations: {
        SET_TOKEN: (state, token) => {
            state.token = token
        },
        SET_USER: (state, user) => {
            state.user = user
        },
        SET_CURRENT_STORE_ID: (state, storeId) => {
            state.currentStoreId = storeId || ''
            if (storeId) {
                sessionStorage.setItem('currentStoreId', String(storeId))
            } else {
                sessionStorage.removeItem('currentStoreId')
            }
        },
        SET_ROLES: (state, roles) => {
            state.roles = roles
        },
        SET_LOAD_MENUS: (state, loadMenus) => {
            state.loadMenus = loadMenus
        }
    },

    actions: {
        // 登录
        Login({ commit }, userInfo) {
            const rememberMe = userInfo.rememberMe;
            return new Promise((resolve, reject) => {
                login(userInfo).then(async res => {
                       let data = res.result;
                       let userType = data.user.userType;
                       // 构建期端标识校验：商家端只允许商家账号，平台端只允许平台账号；未设置（本地开发）不限制
                       const appEnd = process.env.VUE_APP_APP_END;
                       const isPlatformAccount = Number(userType) === 1;
                       if ((appEnd === 'merchant' && isPlatformAccount) || (appEnd === 'platform' && !isPlatformAccount)) {
                           const error = new Error(appEnd === 'merchant' ? '该账号不是商家账号，请使用商家账号登录' : '该账号不是平台账号，请使用平台管理员账号登录');
                           error.isEndMismatch = true;
                           reject(error);
                           return;
                       }
                         if(window.electronAPI){
                            // ✅ 保存 Token 到主进程
                            window.electronAPI.setToken(data.accessToken)
                            const config = await window.electronAPI.getAppConfig()
                         }
                        setToken(data.accessToken,data.refreshToken)
                        router.push('/');
                        commit('SET_TOKEN',data.accessToken)
                        setUserInfo(data, commit)
                        // 第一次加载菜单时用到， 具体见 src 目录下的 permission.js
                        commit('SET_LOAD_MENUS', true);
                        // 根据 userType 设置 tagsView：1 为后台系统显示标签页，其他为商家版不显示标签页
                        commit('settings/CHANGE_SETTING', { key: 'tagsView', value: userType === 1 ? true : false });
                        resolve();
                }).catch(error => {
                    reject(error)
                })
            })
        },

        // 获取用户信息
        GetInfo({ commit }) {
            return new Promise((resolve, reject) => {
                getUserInfo().then(res => {
                    setUserInfo(res.result, commit)
                    resolve(res.result)
                }).catch(error => {
                    reject(error)
                })
            })
        },
        // 登出
        LogOut({ commit }) {
            return new Promise((resolve, reject) => {
                logout().then(res => {
                    logOut(commit)
                    resolve()
                }).catch(error => {
                    logOut(commit)
                    reject(error)
                })
            })
        },

        updateLoadMenus({ commit }) {
            return new Promise((resolve, reject) => {
                commit('SET_LOAD_MENUS', false)
            })
        }
    }
}

export const logOut = async (commit) => {
    commit('SET_TOKEN', '')
    commit('SET_ROLES', [])
    commit('SET_CURRENT_STORE_ID', '')
    if (window.electronAPI) {
        const result = await window.electronAPI.removeToken()
    }
    removeToken()
}

export const setUserInfo = (res, commit) => {
    // 如果没有任何权限，则赋予一个默认的权限，避免请求死循环
    if (res.roles.length === 0) {
        commit('SET_ROLES', ['ROLE_SYSTEM_DEFAULT'])
    } else {
        commit('SET_ROLES', res.roles)
    }
    commit('SET_USER', res.user)
    // 商家账号：当前选中门店不在门店列表中时，回退到默认门店/第一家门店
    if (Number(res.user && res.user.userType) === 2) {
        const stores = (res.user.business && res.user.business.store) || []
        const current = sessionStorage.getItem('currentStoreId')
        if (!current || !stores.some(s => String(s.id) === String(current))) {
            const fallback = stores.find(s => Number(s.isDefault) === 1) || stores[0]
            commit('SET_CURRENT_STORE_ID', fallback ? fallback.id : '')
        }
    }
}

export default user