import { API_BASE_ORIGIN } from '@/config/api';

// 统一请求路径前缀
const baseUrl = process.env.VUE_APP_BASEURL || 'basic-api';
const apiUrl = API_BASE_ORIGIN + '/';

const api = {
    state: {
        // 部署包上传
        deployUploadApi: baseUrl + '/api/deploy/upload',
        // SQL脚本上传
        databaseUploadApi: baseUrl + '/api/database/upload',
        // 实时控制台
        socketApi: apiUrl + 'chat',
        // 图片上传
        imagesUploadApi: apiUrl + baseUrl + '/oss/pictures',
        // 上传文件到七牛云
        qiNiuUploadApi: baseUrl + '/api/qiNiuContent',
        // Sql 监控
        sqlApi: baseUrl + '/druid/index.html',
        // swagger
        swaggerApi: baseUrl + '/swagger-ui.html',
        // 文件上传
        fileUploadApi: baseUrl + '/api/localStorage',
        // baseUrl，
        baseApi: baseUrl
    }
}

export default api
