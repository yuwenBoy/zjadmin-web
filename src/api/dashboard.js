import request from '@/utils/request';

/**
 * 首页聚合数据（按登录用户类型自动返回商家端或系统管理员端数据）
 */
export function getDashboardHome(params = {}) {
  return request({
    url: '/dashboard/home',
    method: 'post',
    data: params,
    showLoading: false
  });
}

export default { getDashboardHome };
