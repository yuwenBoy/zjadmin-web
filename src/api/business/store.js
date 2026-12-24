import request from "@/utils/request";
export function add(params) {
  return request({
    url: "/store/add",
    method: "post",
    data: params
  });
}

export function edit(params) {
  return request({
    url: "/store/edit",
    method: "post",
    data: params
  });
}

// 审核驳回的新增门店修改并重新提交审核
export function reapplyBranch(params) {
  return request({
    url: "/store/reapplyBranch",
    method: "post",
    data: params
  });
}

/**
 * 修改门店营业时间
 */
export function updateShopServingTime(params) {
  return request({
    url: "/hours/updateShopServingTime",
    method: "post",
    data: params
  });
}

// 查询门店营业时间
export function queryShopServingTime(params) {
  return request({
    url: "/hours/queryShopServingTime",
    method: "post",
    data: params
  });
}

// 查询门店营业状态
export function queryShopStatusViewDetail(params) {
  return request({
    url: "/hours/queryShopStatusViewDetail",
    method: "post",
    data: params,
    showLoading: false
  });
}

// 修改门店信息并提交审核
export function updateStoreAndSubmitAudit(data) {
  return request({
    url: `/store/updateAndSubmitAudit`,
    method: "post",
    data
  });
}

// 修改门店头像申请
export function modifyShopAvatar(data) {
  return request({
    url: `/store/modifyShopAvatar`,
    method: "post",
    data
  });
}

export function del(params) {
  return request({
    url: "/store/delete",
    method: "post",
    data: params
  });
}

export function detail(data) {
  return request({
    url: "/store/getShopInfo",
    method: "post",
    data
  });
}

// 更新门店公告
export function updateStoreNotice(data) {
  return request({
    url: "/store/updateNotice",
    method: "post",
    data,
    showLoading: false
  });
}

// 更新门店简介
export function updateStoreIntro(data) {
  return request({
    url: "/store/updateIntro",
    method: "post",
    data,
    showLoading: false
  });
}

// 上传门店照片
export function uploadStorePhotos(data) {
  return request({
    url: "/store/uploadPhotos",
    method: "post",
    data,
    showLoading: false
  });
}

// 申请解除合作
export function applyTerminateStore(data) {
  return request({
    url: "/store/applyTerminate",
    method: "post",
    data,
    showLoading: false
  });
}

// 门店调控记录
export function getStoreRegulateRecords(params) {
  return request({
    url: "/store/getRegulateRecords",
    method: "get",
    params,
    showLoading: false
  });
}

/**
 *获取门店列表
 * @param {*} params
 */
export function getStoreList(params) {
  return request({
    url: "/store/getStoreList",
    method: "get",
    params
  });
}

/**
 * 获取商家列表（平台端筛选用）
 * @param {*} data
 */
export function getBusinessList(data) {
  return request({
    url: "/business/getBusinessList",
    method: "post",
    data
  });
}


/**
 * 门店上线
 * case 1
 * @param {*} data 
 * @returns 
 */
export function onlineShop(data){
    return request({
        url: `/store/online`,
        method: "post",
        data
    });
}

/**
 * 5分钟后关店
 * case 2
 * @param {*} data 
 * @returns 
 */
export function closeShopDelay(data){
 return request({
        url: `/store/close-delay`,
        method: "post",
        data
    });
}

/**
 * 立即关店
 * case 3
 * @param {*} data 
 */
export function closeShopImmediate(data){
return request({
        url: `/store/close-immediate`,
        method: "post",
        data
    });
}

/**
 * 门店下线
 * case 4
 * @param {*} data
 * @returns
 */
export function offlineShop(data){
    return request({
        url: `/store/offline`,
        method: "post",
        data
    });
}


// =========================
// 特殊营业时间管理（节假日等）
// 后端实体类已就绪，接口路径待后端确认，下方路径为约定，后续按实际接口调整
// =========================

/**
 * 分页查询特殊营业时间列表
 * @param {*} params { storeId, specialDate, type, page, size }
 * @returns
 */
export function getSpecialHoursList(params) {
  return request({
    url: "/specialHours/getByCondition",
    method: "post",
    data: params
  });
}

/**
 * 新增特殊营业时间
 * @param {*} params { storeId, specialDate, type, businessHours, remark }
 * @returns
 */
export function addSpecialHours(params) {
  return request({
    url: "/specialHours/add",
    method: "post",
    data: params
  });
}

/**
 * 编辑特殊营业时间
 * @param {*} params
 * @returns
 */
export function editSpecialHours(params) {
  return request({
    url: "/specialHours/edit",
    method: "post",
    data: params
  });
}

/**
 * 删除特殊营业时间
 * @param {*} params { id }
 * @returns
 */
export function delSpecialHours(params) {
  return request({
    url: "/specialHours/delete",
    method: "post",
    data: params
  });
}


export default {
  add,
  edit,
  reapplyBranch,
  del,
  getStoreList,
  updateShopServingTime,
  queryShopServingTime,
  detail,
  updateStoreNotice,
  updateStoreIntro,
  uploadStorePhotos,
  applyTerminateStore,
  getStoreRegulateRecords,
  getSpecialHoursList,
  addSpecialHours,
  editSpecialHours,
  delSpecialHours,
};
