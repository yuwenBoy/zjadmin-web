import Vue from "vue";
import Vuex from "vuex";
import io from "socket.io-client";
import { getToken } from "@/utils/storage";
import { getMessageHistory, getChatContactList } from "@/api/im";
import Config from "@/settings";
import Avatar from "@/assets/images/avatar.png";
import { getFullImageUrl } from "@/utils";
import {
  getChatSettings,
  playNotifySound,
  showDesktopNotification,
} from "@/utils/chatNotify";
Vue.use(Vuex);

// 获取 eventBus 的辅助函数
function getEventBus() {
  return Vue.prototype.$eventBus;
}

const state = {
  socket: null,
  messages: [], // 当前会话消息
  currentChat: null, // 当前会话对象
  isConnected: false,
  id: null, // 当前用户ID
  messageStatus: {}, // ✅ 存储消息状态 { messageId: 'sent' }
  contactList: [], // 左侧联系人列表
  currentContact: {}, // 当前联系人
  userStatus: {}, // 用户状态映射 { userId: 'online' | 'busy' | 'offline' }
  pendingMessages: [], // 待发送消息队列（关闭状态下的消息）
  currentUserStatus: 'offline', // 当前用户状态
  chatWindowVisible: false, // 聊天弹窗是否处于打开状态
  autoRepliedUsers: {} // ✅ 记录已发送自动回复的用户 { userId: timestamp }
};
function getIpcRenderer() {
  // 第1层：判断是否在 Electron 环境
  if (typeof window === "undefined") return null;

  // 第2层：判断是否有 electronAPI（preload 注入）
  if (window.electronAPI && window.electronAPI.ipcRenderer) {
    return window.electronAPI.ipcRenderer;
  }

  // 第3层：判断是否有原生 require（旧方式）
  if (window.require) {
    try {
      return window.require("electron").ipcRenderer;
    } catch (e) {
      return null;
    }
  }
  return null;
}

const mutations = {
  SET_SOCKET(state, socket) {
    state.socket = socket;
  },
  SET_CONNECTED(state, status) {
    state.isConnected = status;
  },
  SET_CURRENT_CHAT(state, chat) {
    state.currentChat = chat;
    state.messages = []; // 切换会话时清空消息
  },
  SET_CHAT_WINDOW_VISIBLE(state, visible) {
    state.chatWindowVisible = !!visible;
  },
  ADD_MESSAGE(state, message) {
      message.senderAvatar = getFullImageUrl(message.senderAvatar, Avatar);
    state.messages.push(message);
  },
  REPLACE_MESSAGE(state, { oldId, message }) {
    const index = state.messages.findIndex(m => m.id === oldId);
    if (index === -1) return;
    message.senderAvatar = getFullImageUrl(message.senderAvatar, Avatar);
    // 保留本地消息已有字段（如 isAutoReply），用服务端回执补齐 id/createdAt/status 等
    state.messages.splice(index, 1, { ...state.messages[index], ...message });
  },
  SET_MESSAGES(state, messages) {
    state.messages = messages;
  },
  SET_MESSAGE_STATUS(state, { messageId, status }) {
    state.messageStatus = {
      ...state.messageStatus,
      [messageId]: status
    };
  },

  UPDATE_MESSAGE_STATUS(state, { messageId, status, readAt }) {
    const message = state.messages.find(m => m.id === messageId);
    if (message) {
      message.status = status;
      if (readAt) message.readAt = readAt;
    }

    state.messageStatus = {
      ...state.messageStatus,
      [messageId]: status
    };
  },

  SET_CONTACT_LIST(state, contactList) {
    state.contactList = contactList;
  },
  SET_CURRENT_CONTACT(state, contact) {
    state.currentContact = contact;
  },
  
  // 更新用户状态
  UPDATE_USER_STATUS(state, { userId, status }) {
    state.userStatus = {
      ...state.userStatus,
      [userId]: status
    };
  },

  // 整表替换在线用户状态（用于 get_online_users 全量快照）
  SET_USER_STATUS_MAP(state, statusMap) {
    state.userStatus = { ...statusMap };
  },

  // 用联系人列表返回的 online_status 兜底填充状态（不覆盖已通过 Socket 更新的状态）
  SET_USER_STATUS_FROM_CONTACTS(state, contacts) {
    const next = { ...state.userStatus };
    (contacts || []).forEach(contact => {
      if (!contact || contact.id === undefined || contact.id === null) return;
      if (Object.prototype.hasOwnProperty.call(next, contact.id)) return;
      if (contact.online_status) {
        next[contact.id] = contact.online_status;
      }
    });
    state.userStatus = next;
  },

  // 更新当前用户状态
  UPDATE_CURRENT_USER_STATUS(state, status) {
    const previousStatus = state.currentUserStatus;
    state.currentUserStatus = status;
    
    // 如果从关闭状态切换到在线状态，发送待发送的消息
    if (previousStatus === 'offline' && status !== 'offline' && state.pendingMessages.length > 0) {
      // 逐个发送待发送的消息
      state.pendingMessages.forEach(pendingMessage => {
        state.socket.emit('private_message', {
          receiverId: pendingMessage.receiverId,
          content: pendingMessage.content,
          targetId: pendingMessage.targetId,
          targetType: pendingMessage.targetType
        });
        
        // 更新本地消息状态
        const message = state.messages.find(m => m.id === pendingMessage.id);
        if (message) {
          message.status = 1; // 更新为已发送状态
        }
      });
      state.pendingMessages = [];
    }
  },

  // 添加待发送消息
  ADD_PENDING_MESSAGE(state, message) {
    state.pendingMessages.push(message);
  },
  
  // 记录已发送自动回复的用户
  SET_AUTO_REPLIED(state, { userId }) {
    state.autoRepliedUsers = {
      ...state.autoRepliedUsers,
      [userId]: Date.now()
    };
  },
  
  UPDATE_CONTACT_LAST_MSG(
    state,
    {
      contactId,
      lastMessage,
      lastTime,
      isIncoming = false,
      senderName,
      senderAvatar
    }
  ) {
    // ✅ 类型安全：统一转成数字
    const targetId = Number(contactId);
    let contact = state.contactList.find(c => Number(c.id) === targetId);
    const isCurrentChat =
      state.currentContact &&
      Number(state.currentContact.id) === parseInt(targetId);
    // ✅ 查找联系人（如果找不到，自动创建）
    if (contact) {
      contact.last_message = lastMessage;
      contact.last_time = lastTime;
      // ✅ 根据 isIncoming 更新未读数
      if (isIncoming) {
        if (!isCurrentChat) {
          contact.unread_count = (parseInt(contact.unread_count) || 0) + 1;
        }
      } else {
        contact.unread_count = 0; // ✅ 自己发的：未读清零
      }
    } else {
        let avatarUrl = getFullImageUrl(senderAvatar, Avatar);
        contact = {
          id: targetId,
          name: senderName || `用户${targetId}`,
          avatar: avatarUrl,
          last_message: lastMessage,
          last_time: lastTime,
          unread_count: isIncoming && !isCurrentChat ? 1 : 0
        };
        state.contactList.push(contact);
      }
  },
  APPEND_HISTORY_MESSAGES(state, newMessages) {
    if (newMessages) {
      // 处理每条消息的头像
      const processedMessages = newMessages.map(message => {
        message.senderAvatar = getFullImageUrl(message.senderAvatar, Avatar);
        return message;
      });
      state.messages = [...processedMessages, ...state.messages];
    }
  },
  RESET_MESSAGES(state) {
    state.messages = [];
  }
};

const actions = {
  // 登录后初始化 WebSocket 连接
  initSocket({ commit, rootState, state, dispatch }) {
    // 如果已经连接，先断开并清理事件监听器
    if (state.socket) {
      state.socket.removeAllListeners();
      state.socket.close();
      commit("SET_SOCKET", null);
    }
    
    state.id = rootState.user.user.id;
    let _token = getToken();
    if (!_token) {
      return;
    }
    if (!state.id) {
      return;
    }
    const socket = io(rootState.api.socketApi, {
      path: "/socket.io",
      transports: ["websocket"], // 明确指定传输方式
      auth: { token: _token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    });

    // 监听 WebSocket 连接
    socket.on("connect", () => {
      commit("SET_CONNECTED", true);
      socket.data = { userId: state.id };
      // 连接（含重连）后拉取一次全量在线用户状态，解决进入页面时对方已在线但本地无状态的问题
      socket.emit("get_online_users");
    });

    // 监听 WebSocket 断开
    socket.on("disconnect", () => {
      commit("SET_CONNECTED", false);
    });

    // 监听连接错误（包括认证失败 401）
    socket.on("connect_error", async (error) => {
      commit("SET_CONNECTED", false);
      // 检查是否是认证错误（Token过期）
      if (error && (error.message.includes("401") || error.message.includes("Unauthorized"))) {
        try {
          // 尝试刷新 Token
          const refreshRes = await Vue.prototype.$http.post("/auth/updateToken");
          if (refreshRes && refreshRes.result) {
            const { accessToken, refreshToken } = refreshRes.result;
            setToken(accessToken, refreshToken);
            // Token 刷新成功，重新初始化 Socket 连接
            dispatch("initSocket");
          }
        } catch (e) {
          // Token 刷新失败，提示用户重新登录
          Vue.prototype.$message.error('登录已过期，请重新登录');
        }
      }
    });

    // 监听认证失败事件
    socket.on("unauthorized", (error) => {
      commit("SET_CONNECTED", false);
      // 尝试刷新 Token 并重连
      dispatch("handleTokenExpired", { socket });
    });

    // 监听消息状态更新
    socket.on("message_status_updated", data => {
      commit("UPDATE_MESSAGE_STATUS", data);
    });

    // 监听新消息
    socket.on("new_message", message => {
      const isIncoming =
        !message.isAutoReply && Number(message.senderId) !== Number(state.id);

      // ✅ 转成左侧列表更新
      commit("UPDATE_CONTACT_LAST_MSG", {
        contactId: message.senderId,
        lastMessage: message.content,
        lastTime: message.createdAt,
        isIncoming, // 关键：只有非自动回复且不是自己发送的消息才视为收到的消息
        senderName: message.senderCname,
        senderAvatar: message.senderAvatar
      });
      commit("ADD_MESSAGE", message);

      // 消息携带的发送方状态可顺带刷新在线状态
      if (message.senderId && message.senderStatus) {
        commit("UPDATE_USER_STATUS", { userId: message.senderId, status: message.senderStatus });
      }

      const isCurrentChat =
        state.currentContact &&
        Number(state.currentContact.id) === Number(message.senderId);

      // 如果当前用户是忙碌状态，自动回复
      // 商家账号的忙碌/打烊自动回复由后端 message_auto_reply 统一发送，前端仅处理平台客服等非商家账号，避免重复回复
      if (isIncoming && state.currentUserStatus === 'busy') {
        const currentUser = (rootState.user && rootState.user.user) || null;
        const isMerchantAccount = !!(currentUser && (
          Number(currentUser.userType) === 2 ||
          Number(currentUser.user_type) === 2 ||
          currentUser.business_id ||
          (currentUser.business && currentUser.business.id)
        ));
        if (!isMerchantAccount) {
          const FIVE_MINUTES = 5 * 60 * 1000;
          const lastReplyTime = state.autoRepliedUsers[message.senderId];
          if (!lastReplyTime || Date.now() - lastReplyTime >= FIVE_MINUTES) {
            // 记录已回复
            commit("SET_AUTO_REPLIED", { userId: message.senderId });

            // 从localStorage读取忙碌状态自动回复内容
            let busyAutoReply = '您好，我现在忙碌中，会尽快回复您的消息。';
            try {
              const savedSettings = localStorage.getItem('chatSettings');
              if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                if (settings.busyAutoReply) {
                  busyAutoReply = settings.busyAutoReply;
                }
              }
            } catch (e) {
              // 读取自动回复设置失败已在上层处理
            }

            const autoReply = {
              receiverId: message.senderId,
              content: busyAutoReply,
              targetId: message.senderId,
              targetType: 2
            };

            // 延迟1秒发送自动回复，避免太突兀
            setTimeout(() => {
              socket.emit('private_message', autoReply);

              // 在本地显示自动回复消息
              const autoReplyMessage = {
                id: `auto_${Date.now()}`,
                senderId: state.id,
                receiverId: message.senderId,
                content: autoReply.content,
                targetId: autoReply.targetId,
                targetType: autoReply.targetType,
                createdAt: new Date().toISOString(),
                senderUsername: '我',
                senderAvatar: '',
                isAutoReply: true,
                status: 1
              };
              commit("ADD_MESSAGE", autoReplyMessage);

              // 更新联系人列表的最后消息
              commit("UPDATE_CONTACT_LAST_MSG", {
                contactId: message.senderId,
                lastMessage: autoReply.content,
                lastTime: new Date().toISOString(),
                isIncoming: false,
                senderName: '我',
                senderAvatar: ''
              });
            }, 1000);
          }
        }
      }

      // ✅ 关键：如果是当前会话，立即发送已读回执
      if (isCurrentChat) {
        setTimeout(() => {
          // 当前会话：立即标记已读
          socket.emit("mark_as_read", { messageIds: [message.id] });
        }, 1000);
      }

      // 收到对方消息时的提醒：当前会话且窗口可见时不打扰
      if (isIncoming) {
        const shouldNotify =
          !isCurrentChat ||
          !state.chatWindowVisible ||
          (typeof document !== "undefined" && document.hidden);
        if (shouldNotify) {
          const settings = getChatSettings();
          // 消息通知开关（消息设置-系统通知设置-消息通知）
          if (settings.auditLogEnabled !== false) {
            if (settings.soundEnabled) {
              playNotifySound("message");
            }
            if (settings.popupEnabled) {
              const title =
                message.senderCname || message.senderName || message.senderUsername || "新消息";
              const body = message.storeName
                ? `[${message.storeName}] ${message.content}`
                : message.content;
              const onClick = () => {
                const eventBus = getEventBus();
                if (eventBus) {
                  eventBus.$emit("open-chat-contact", {
                    userId: message.senderId,
                    name: title,
                  });
                }
              };
              const shown = showDesktopNotification({
                title: `新消息 - ${title}`,
                body,
                tag: `chat_msg_${message.senderId}`,
                onClick,
              });
              if (!shown && Vue.prototype.$notify) {
                Vue.prototype.$notify({
                  title: `新消息 - ${title}`,
                  message: body,
                  type: "info",
                  position: "bottom-right",
                  duration: 5000,
                  onClick,
                });
              }
            }
          }

          // Electron 环境下发送通知
          const ipcRenderer = getIpcRenderer();
          if (ipcRenderer && window.electronAPI) {
            window.electronAPI.notify("message");
          }
        }
      }
    });

    // ==============================
    // 🔥 监听【新订单推送】给商家
    // ==============================
    socket.on("new_shop_order", order => {
      const settings = getChatSettings();
      // 触发全局事件，通知订单推送组件（订单通知关闭时不弹卡片/系统通知）
      const eventBus = getEventBus();
      if (eventBus) {
        if (settings.systemNoticeEnabled !== false) {
          eventBus.$emit("new-shop-order", order);
        }
        // 同时触发刷新订单列表和统计
        eventBus.$emit("refresh-order-list");
      }

      // Electron 环境下发送通知
      if (settings.systemNoticeEnabled !== false) {
        const ipcRenderer = getIpcRenderer();
        if (ipcRenderer && window.electronAPI) {
          window.electronAPI.notify("newOrder");
        }
      }
    });

    // ==============================
    // 订单送达提醒（推送给商家）
    // ==============================
    socket.on("order_delivered", data => {
      const settings = getChatSettings();
      const eventBus = getEventBus();
      if (eventBus) {
        eventBus.$emit("refresh-order-list");
        eventBus.$emit("order-delivered", data);
      }
      if (settings.deliveryReminderEnabled === false) return;

      const orderNo = (data && (data.orderNo || data.orderId)) || "";
      const body = `订单 ${orderNo} 已送达`;
      const onClick = () => {
        if (eventBus) {
          eventBus.$emit("highlight-order", data && data.orderId);
        }
      };

      if (settings.deliverySoundEnabled !== false) {
        playNotifySound("delivery");
      }

      const shown = showDesktopNotification({
        title: "订单送达提醒",
        body,
        tag: `order_delivered_${orderNo}`,
        onClick,
      });
      if (!shown && Vue.prototype.$notify) {
        Vue.prototype.$notify({
          title: "订单送达提醒",
          message: body,
          type: "success",
          position: "bottom-right",
          duration: 6000,
          onClick,
        });
      }
    });

    // ✅ 监听自己发送的消息确认（已发送）
    socket.on("message_sent", message => {
      // 更新状态为已发送（1）
      commit("UPDATE_MESSAGE_STATUS", { messageId: message.id, status: 1 });
      
      // 发送已送达确认请求
      setTimeout(() => {
        socket.emit("mark_as_delivered", { messageIds: [message.id] });
      }, 1000);
      
      if (state.currentChat) {
        // 本地乐观渲染的自动回复消息（id 形如 auto_xxx）收到服务端回执后直接用服务端消息替换，避免出现两条
        const localAutoReply = state.messages.find(m =>
          typeof m.id === 'string' &&
          m.id.startsWith('auto_') &&
          Number(m.senderId) === Number(message.senderId) &&
          m.content === message.content
        );
        if (localAutoReply) {
          commit("REPLACE_MESSAGE", { oldId: localAutoReply.id, message });
        } else {
          // 检查是否已经存在相同的消息（避免重复添加）
          const exists = state.messages.find(m => m.id === message.id || 
            (m.senderId === message.senderId && m.content === message.content && m.createdAt === message.createdAt));
          if (!exists) {
            commit("ADD_MESSAGE", message);
          }
        }
      }
    });
    
    // ✅ 监听已送达确认
    socket.on("message_delivered", data => {
      if (data.messageIds && data.messageIds.length > 0) {
        data.messageIds.forEach(messageId => {
          commit("UPDATE_MESSAGE_STATUS", { messageId, status: 2 });
        });
      }
    });
    
    // ✅ 监听已读确认（当对方阅读消息后，服务器推送已读状态）
    socket.on("message_read", data => {
      if (data.messageIds && data.messageIds.length > 0) {
        data.messageIds.forEach(messageId => {
          commit("UPDATE_MESSAGE_STATUS", { messageId, status: 3, readAt: data.readAt || Date.now() });
        });
      }
    });
    
    // ✅ 监听消息状态同步响应
    socket.on("message_status_sync", data => {
      if (data.statusMap) {
        Object.entries(data.statusMap).forEach(([messageId, statusData]) => {
          const status = statusData.status;
          const readAt = statusData.readAt;
          commit("UPDATE_MESSAGE_STATUS", { messageId: parseInt(messageId), status, readAt });
        });
      }
    });

    // 监听连接确认
    socket.on("connected", data => {
      socket.data = { userId: data.userId }; // 保存用户ID
      // 更新本地状态
      if (data.status) {
        // 更新当前用户状态
        commit("UPDATE_CURRENT_USER_STATUS", data.status);
      }
      // 设置面板关闭了“在线联系”时，连接后保持离线状态
      const settings = getChatSettings();
      if (settings.onlineEnabled === false) {
        socket.emit("update_status", { status: "offline" });
        commit("UPDATE_CURRENT_USER_STATUS", "offline");
      }
      // 服务端连接初始化完成后再次拉取全量在线状态，确保快照完整
      socket.emit("get_online_users");
    });
    
    // 监听状态更新
    socket.on("status_updated", data => {
      // 更新本地状态
      if (data.userId) {
        commit("UPDATE_USER_STATUS", { userId: data.userId, status: data.status });
      }
    });
    
    // 监听待发送消息发送成功
    socket.on("pending_messages_sent", data => {
      // 更新本地消息状态
      data.messageIds.forEach(messageId => {
        const message = state.messages.find(m => m.id === messageId);
        if (message) {
          message.status = 1; // 更新为已发送状态
        }
      });
    });
    
    // 监听用户状态变更
    socket.on("user_status_changed", data => {
      // 更新本地状态
      if (data.userId) {
        commit("UPDATE_USER_STATUS", { userId: data.userId, status: data.status });
      }
    });

    // 在线用户全量快照响应
    socket.on("online_users_response", res => {
      const list = (res && Array.isArray(res.onlineUsers)) ? res.onlineUsers : [];
      const statusMap = {};
      list.forEach(item => {
        if (item && item.userId !== undefined && item.userId !== null) {
          statusMap[item.userId] = item.status || "offline";
        }
      });
      commit("SET_USER_STATUS_MAP", statusMap);
    });

    // 单个用户状态查询响应
    socket.on("user_status_response", data => {
      if (data && data.userId !== undefined && data.userId !== null) {
        commit("UPDATE_USER_STATUS", { userId: data.userId, status: data.status || "offline" });
      }
    });

    commit("SET_SOCKET", socket);
  },

  // 发送私聊消息
  sendPrivateMessage(
    { commit, state },
    { receiverId, content, targetId, targetType, storeId }
  ) {
    const payload = {
      receiverId,
      content,
      targetId,
      targetType
    };
    if (storeId) {
      payload.storeId = storeId;
    }
    state.socket.emit("private_message", payload);
    // 暂时用时间戳作为临时ID
    const tempId = `temp_${Date.now()}`;
    commit("SET_MESSAGE_STATUS", {
      messageId: tempId,
      status: 0
    });
  },

  // 发送群聊消息
  sendGroupMessage({ state }, { groupId, content }) {
    state.socket.emit("group_message", {
      groupId,
      content
    });
  },

  // 更新消息
  updateMessage({ state, commit }, { targetId, lastMessage, lastTime }) {
    // ✅ 异步通知后端（不影响前端响应）
    state.socket.emit("message_update", { targetId, lastMessage, lastTime }, () => {
      // ✅ 直接本地更新，不等待后端（假设后端一定会成功）
      commit("UPDATE_CONTACT_LAST_MSG", { contactId: targetId, lastMessage, lastTime, isIncoming: false });
    });
    return Promise.resolve({ targetId, lastMessage, lastTime });
  },

  // 获取联系人列表
  async loadContacts({ commit, state }, { type }) {
    const response = await getChatContactList({ type });
    const contacts = response.result || [];
    commit("SET_CONTACT_LIST", contacts);
    commit("SET_USER_STATUS_FROM_CONTACTS", contacts);
    // if (response.result.length > 0) {
    //   commit("SET_CURRENT_CONTACT", response.result[0]);
    // }
  },

  // 主动查询单个用户当前在线状态
  requestUserStatus({ state }, userId) {
    if (!userId || !state.socket) return;
    state.socket.emit("get_user_status", { userId: Number(userId) });
  },

  // 加载历史消息
  async loadHistory({ commit }, { type, id, page = 1 }) {
    if (page === 1) {
      commit("RESET_MESSAGES");
    }
    const response = await getMessageHistory({ userId: id, page, type });
    const messages = response.result || [];
    // 按时间正序排列
    messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    // ✅ 只有返回有数据时，才追加消息（空数组不处理）
    if (messages.length > 0) {
      commit("APPEND_HISTORY_MESSAGES", messages);
    }
    return messages;
  },

  // /**
  //  * ✅ 标记消息为已送达（发送方调用）
  //  */
  // markAsDelivered({ state }, messageIds) {
  //   state.socket.emit("mark_as_delivered", { messageIds });
  // },

  /**
   * ✅ 标记消息为已读（接收方调用）
   */
  markAsRead({ state }, messageIds) {
    state.socket.emit("mark_as_read", { messageIds });
  },

  /**
   * ✅ 自动标记可见消息为已读
   */
  async autoMarkAsRead({ state, dispatch }) {
    if (!state.currentChat || !state.messages.length) return;

    const unreadMessageIds = state.messages
      .filter(m => !m.isRead && m.senderId !== state.id)
      .map(m => m.id);

    if (unreadMessageIds.length > 0) {
      dispatch("markAsRead", unreadMessageIds);
    }
  },

  /**
   * ✅ 处理 Token 过期，刷新并重连
   */
  async handleTokenExpired({ dispatch }) {
    try {
      // 尝试刷新 Token
      const refreshRes = await Vue.prototype.$http.post("/auth/updateToken");
      if (refreshRes && refreshRes.result) {
        const { accessToken, refreshToken } = refreshRes.result;
        setToken(accessToken, refreshToken);
        // Token 刷新成功，重新初始化 Socket 连接
        dispatch("initSocket");
      }
    } catch (e) {
      // Token 刷新失败，提示用户重新登录
      Vue.prototype.$message.error('登录已过期，请重新登录');
    }
  }
};

export default {
  namespaced: true,
  state,
  mutations,
  actions
};
