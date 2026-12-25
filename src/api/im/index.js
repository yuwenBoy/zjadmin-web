
import request from "@/utils/request";
// 获取消息历史记录
export const getMessageHistory = params => {
  return request({
    url: "/messages/MessageHistory",
    method: "post",
    data: params,
    showLoading:false,
  });
};

// 获取chat联系人列表
export const getChatContactList = params => {
  return request({
    url: "/user/getChatContactList",
    method: "post",
    data: params
  });
};

// 获取当前用户（商家）自动回复配置
export const getAutoReplyConfig = () => {
  return request({
    url: "/messages/autoReplyConfig",
    method: "get",
    showLoading: false,
  });
};

// 保存当前用户（商家）自动回复配置：{ busy?, offline?, close? }
export const saveAutoReplyConfig = data => {
  return request({
    url: "/messages/autoReplyConfig",
    method: "post",
    data,
    showLoading: false,
  });
};