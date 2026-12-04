// 后端服务地址：构建期由 .env 注入，未设置时回落到本机 9000
const API_ORIGIN = (process.env.VUE_APP_URL || 'http://127.0.0.1:9000').replace(/\/+$/, '');
const API_PREFIX = process.env.VUE_APP_BASEURL || 'basic-api';

const isElectron = !!(window.electronAPI && window.electronAPI.isElectron);

// Electron 加载 file:// 页面，相对路径失效，必须用绝对地址；
// 浏览器端走同域反代，保持相对路径。
export const BASE_API = isElectron
  ? `${API_ORIGIN}/${API_PREFIX}`
  : `/${API_PREFIX}`;

// socket.io / 图片上传等需要带 origin 的地址
export const API_BASE_ORIGIN = API_ORIGIN;

export function request(url, data) {
  return uni.request({
    url: BASE_API + url,
    method: 'POST',
    data: data
  });
}
