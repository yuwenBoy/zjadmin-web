<!-- sidebar.vue -->
<template>
  <div class="sidebar">
    <div class="tabs-nav-wrap">
      <el-tabs v-model="imTabActive" @tab-click="handleImTabClick">
        <el-tab-pane :label="item.label" :name="item.name" :key="index" v-for="(item,index) in imTabsList">
            <div class="contact-list" v-if="contactList.length>0">
                <div v-for="(merchant, index) in contactList"
                    :key="index"
                    class="merchant-item"
                    :class="{ active: currentContact && currentContact.id === merchant.id }"
                    @click="selectContact(merchant)">
                    <div class="contact-avatar">
                        <user-avatar :src="merchant.avatar" />
                        <span class="status-indicator" :class="getStatusClass(merchant.id, merchant)"></span>
                    </div>
                    <div class="contact-info">
                       <div class="merchant-name">
                           <span class="contact-name-text">{{ getContactName(merchant) }}</span>
                           <span class="role-tag" :class="getRoleTagClass(merchant)" v-if="getRoleTag(merchant)">{{ getRoleTag(merchant) }}</span>
                       </div>
                       <div class="last-message">{{ merchant.last_message }}</div>
                    </div>
                    <div class="last-time-wrap">
                      <span class="last-time-text">{{ merchant.last_time && formatChatTimestamp(merchant.last_time) }}</span>
                      <span class="unread-badge" v-if="merchant.unread_count && parseInt(merchant.unread_count) > 0">
                        {{ parseInt(merchant.unread_count) > 99 ? '99+' : merchant.unread_count }}
                      </span>
                    </div>
                </div>
             </div>
             <div v-else class="no-contact" style="margin-top:10px;font-size:14px;">暂无会话</div>
        </el-tab-pane>
     </el-tabs>
    </div>
  </div>
</template>
<script>
import { formatChatTimestamp } from "@/utils";
import { mapState,mapGetters } from 'vuex';
import userAvatar from "@/components/System/user/userAvatar.vue";
export default {
  name: "LeftSidebar",
  data() {
    return {
      imTabActive: "NEEDED",
      imTabsList: [{ label: "需回复", name: "NEEDED" }, { label: "顾客消息", name: "CUSTMSG" }, { label: "平台会话", name: "ADMIN" }],
    };
  },
  components:{userAvatar},
  computed: {
     ...mapState('chat', ['currentContact', 'contactList', 'userStatus']),
      ...mapGetters(["user"]),
  },
  watch: {
  },
  async mounted() {
      if(this.user.userType == 1){
        this.imTabsList = [{ label: "需回复", name: "NEEDED" }, { label: "顾客消息", name: "CUSTMSG" }, { label: "商家消息", name: "BUSSINESS" }]
      } 
      await this.$store.dispatch("chat/loadContacts", {
        type: this.imTabActive,
      })
  },
  methods: {
    formatChatTimestamp,
    // 选择联系人
    selectContact(contact) {
      this.$emit("selectContact", contact);
    },
   async handleImTabClick(tab, event){
        this.imTabActive = tab.name;
        await this.$store.dispatch("chat/loadContacts", {
        type: this.imTabActive,
      })
    },
    
    // 获取用户状态类名
    getStatusClass(userId, contact) {
      const status = this.userStatus[userId] || (contact && contact.online_status);
      switch (status) {
        case 'online':
          return 'online';
        case 'busy':
          return 'busy';
        case 'offline':
          return 'offline';
        default:
          return 'offline';
      }
    },
    // 获取联系人角色标签（按 t_user.user_type：1平台 2商家 3客户 4骑手）
    getRoleTag(contact) {
      const roleMap = { 1: '平台', 2: '商家', 3: '客户', 4: '骑手' };
      return roleMap[Number(contact && contact.user_type)] || '';
    },
    getRoleTagClass(contact) {
      const classMap = { 1: 'role-admin', 2: 'role-business', 3: 'role-client', 4: 'role-rider' };
      return classMap[Number(contact && contact.user_type)] || '';
    },
    // 获取联系人名称
    getContactName(merchant) {
      // 如果 user_type = 3 且 name 为空，显示 phone 后四位
      if (merchant.user_type === 3 && (!merchant.name || merchant.name.trim() === '')) {
         return merchant.nick_name;
      }
      // 原有逻辑
      if (this.user.userType === 1) {
        return merchant.name;
      }
      return merchant.role_name ? (merchant.role_name + '-' + merchant.name) : merchant.name;
    }
  },
};
</script>
<style lang="scss">
/* 左侧边栏 */
.sidebar {
  width: 288px;
  min-width: 288px;
  border-right: 1px solid #e5e5e5;
  display: flex;
  flex-direction: column;
}

.tabs-nav-wrap {
  height: 40px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e5e5e5;
  .el-tabs{margin:0;padding:0px;height: 40px;line-height: 40px;width: 100%;
    .el-tabs__nav-wrap::after{
        height: 0px !important;
    }
   .el-tabs__header{margin:0;}
   .el-tabs__item{padding: 0 13px !important;}
}
}
.contact-list {
  flex: 1;
  overflow-y: auto;
  min-height: 350px;
  max-height: 500px;
}

.merchant-item {
  display: flex;
  align-items: flex-start;
  padding: 10px 15px;
  height: 62px;
  cursor: pointer;
  border-bottom: 1px solid #f5f5f5;
  transition: background-color 0.3s;
}

.merchant-item:hover {
  background-color: #f5f7fa;
}

.merchant-item.active {
  background-color: #F5F7FC !important;
}

.contact-avatar {
  position: relative;
  .status-indicator {
    position: absolute;
    bottom: 0;
    right: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    border: 2px solid white;
    &.online {
      background-color: #67C23A;
    }
    &.busy {
      background-color: #E6A23C;
    }
    &.offline {
      background-color: #909399;
    }
  }
}

.contact-info {
  flex: 1;
  margin-left: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.merchant-name {
  display: flex;
  align-items: center;
  font-size: 14px;
  font-weight: 500;
  color: #333;
  height: 20px;
  line-height: 20px;
  white-space: nowrap;
  overflow: hidden;
}

.contact-name-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.role-tag {
  flex-shrink: 0;
  margin-left: 6px;
  padding: 0 5px;
  height: 16px;
  line-height: 14px;
  font-size: 10px;
  font-weight: 400;
  border-radius: 3px;
  border: 1px solid transparent;
  white-space: nowrap;

  &.role-admin {
    color: #606266;
    background-color: #f4f4f5;
    border-color: #e9e9eb;
  }

  &.role-business {
    color: #e6a23c;
    background-color: #fdf6ec;
    border-color: #f5dab1;
  }

  &.role-client {
    color: #409eff;
    background-color: #ecf5ff;
    border-color: #b3d8ff;
  }

  &.role-rider {
    color: #67c23a;
    background-color: #f0f9eb;
    border-color: #c2e7b0;
  }
}

.last-message {
  font-size: 12px;
  height: 18px;
  line-height: 18px;
  color: #888;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.last-time-wrap {
  margin-left: 10px;
  flex-shrink: 0;
  height: 42px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  padding-top: 2px;
  box-sizing: border-box;
}

.last-time-text {
  font-size: 12px;
  line-height: 16px;
  color: #888;
  white-space: nowrap;
}

.unread-badge {
  min-width: 18px;
  height: 18px;
  line-height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background-color: #f56c6c;
  color: #fff;
  font-size: 11px;
  text-align: center;
  box-sizing: border-box;
  box-shadow: 0 1px 3px rgba(245, 108, 108, 0.35);
}
.message-time {
  text-align: center;
  font-size: 12px;
  color: #999;
  margin-bottom: 10px;
}

.avatar {
  flex-shrink: 0;
}
</style>
