<template>
  <div>
    <div style="width: 70%; margin: 10px auto">
      <el-tabs
        v-model="activeName"
        @tab-click="handleClick"
        style="background: #ffffff"
      >
      <el-tab-pane label="基本信息" name="first">
        <div class="storeInfo">
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">门店头像</div>
              <div class="describe">
                <el-image
                  style="width: 45px; height: 45px"
                  :src="requestStore.avatarImg || ''"
                ></el-image>
              </div>
            </div>
            <div class="operation" @click="modifyAvatarEdit">
              {{ requestStore.avatarImg ? "申请修改" : "上传" }}
            </div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">门店名称</div>
              <div class="describe">{{ requestStore.storeName }}</div>
            </div>
            <div class="operation" @click="modifyShopEdit">
              <span v-html="getBtnText()"></span>
            </div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">门店电话</div>
              <div class="describe">
                <template v-if="!isEditingPhone">{{ requestStore.contactInfo || '未设置' }}</template>
                <template v-else>
                  <el-input v-model="editPhone" size="small" class="edit-input" />
                </template>
              </div>
            </div>
            <div class="operation" v-if="!isEditingPhone" @click="startEditPhone">修改</div>
            <div v-else class="operation-group">
              <el-link type="primary" :underline="false" :disabled="savingPhone" @click="savePhone">{{ savingPhone ? '保存中...' : '保存' }}</el-link>
              <el-link :underline="false" class="cancel-link" :disabled="savingPhone" @click="cancelEditPhone">取消</el-link>
            </div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">门店地址</div>
              <div class="describe">{{ requestStore.detail_address || requestStore.address || '未设置' }}</div>
            </div>
            <div class="operation" @click="modifyShopEdit">
              <span v-html="getBtnText()"></span>
            </div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">门店品类</div>
              <div class="describe">{{ requestStore.name || '未设置' }}</div>
            </div>
            <div class="operation" @click="modifyShopEdit">
              <span v-html="getBtnText()"></span>
            </div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">商家相册</div>
              <div class="describe">
                <div v-if="allStorePhotos.length > 0" class="photo-preview">
                  <el-image
                    v-for="(photo, index) in allStorePhotos"
                    :key="index"
                    :src="photo"
                    style="width: 60px; height: 60px; margin-right: 8px; border-radius: 4px"
                    :preview-src-list="allStorePhotos"
                  ></el-image>
                </div>
                <span v-else>未上传</span>
              </div>
            </div>
            <div class="operation" @click="openAlbumDialog">管理</div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">门店二维码</div>
              <div class="describe">
                <div v-if="requestStore.qrCode" class="qr-code">
                  <el-image :src="requestStore.qrCode" style="width: 80px; height: 80px"></el-image>
                </div>
                <span v-else>未生成</span>
              </div>
            </div>
            <div class="operation" v-if="requestStore.qrCode" @click="downloadQrCode">保存二维码</div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">门店号</div>
              <div class="describe">{{ requestStore.id }}</div>
            </div>
          </div>
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">申请解除合作</div>
              <div class="describe"></div>
            </div>
            <div class="operation danger" @click="applyTerminate">申请解除</div>
          </div>
        </div>
      </el-tab-pane>
      <el-tab-pane label="营业信息" name="second">
        <div class="storeInfo">
          <div class="storeWapper">
            <div class="storeWapper-Item">
              <div class="text">营业时间</div>
              <div
                class="describe business-time-summary"
                v-if="!isEditBusinessTime"
              >
                {{ businessTimeSummaryText || "未设置" }}
              </div>
              <div v-else>
                <el-form
                  ref="form"
                  :model="form"
                  size="mini"
                  label-width="70px"
                >
                  <div
                    class="hours-bg"
                    v-for="(item, index) in form.normalServingTimeList"
                    :key="index"
                  >
                    <el-form-item label="营业日" prop="storeName">
                      <el-checkbox-group v-model="item.weeks">
                        <el-checkbox
                          size="mini"
                          v-for="ditem in weekList"
                          :key="ditem.value"
                          :label="ditem.value"
                          border
                          >{{ ditem.name }}</el-checkbox
                        >
                      </el-checkbox-group>
                    </el-form-item>
                    <el-form-item
                      label="营业时段"
                      v-for="(hItem, hindex) in item.buinessHours"
                      :key="hindex"
                    >
                      <el-time-picker
                        size="mini"
                        v-model="hItem.startTime"
                        :clearable="false"
                        placeholder="选择时间"
                        format="HH:mm"
                        value-format="HH:mm"
                      >
                      </el-time-picker>
                      <span>至</span>
                      <el-time-picker
                        size="mini"
                        v-model="hItem.endTime"
                        :clearable="false"
                        placeholder="选择时间"
                        format="HH:mm"
                        value-format="HH:mm"
                      ></el-time-picker>
                      <el-link v-show="item.buinessHours.length > 1">
                        <i
                          class="el-icon-delete"
                          @click="removeBuinessHours(index, hindex)"
                        ></i
                      ></el-link>
                    </el-form-item>
                    <el-link
                      style="padding-left: 65px"
                      :underline="false"
                      type="primary"
                      icon="el-icon-plus"
                      v-show="
                        item.buinessHours.length === maxBuinessHours
                          ? false
                          : true
                      "
                      @click="addBuinessHours(index)"
                      >新增营业时段({{ item.buinessHours.length }}/{{
                        maxBuinessHours
                      }})</el-link
                    >
                  </div>
                  <footer>
                    <div style="margin-bottom: 16px">
                      <el-link
                        :underline="false"
                        type="primary"
                        icon="el-icon-plus"
                        @click="addNormalServingTimeList"
                        v-show="isShowAddNormalServingTimeList"
                        >新增营业日</el-link
                      >
                    </div>
                    <el-button
                      type="primary"
                      :disabled="saveNormalServingTimeListDisabled"
                      @click="saveNormalServingTime('form')"
                      >保存</el-button
                    >
                    <el-button @click="isEditBusinessTime = false"
                      >取消</el-button
                    >
                  </footer>
                </el-form>
              </div>
            </div>
            <div
              class="operation"
              v-if="!isEditBusinessTime"
              @click="editBusinessTime"
            >
              修改
            </div>
          </div>
          <div class="storeWapper text-edit-row" :class="{ 'is-editing': isEditingNotice }">
            <div class="storeWapper-Item">
              <div class="text">门店公告</div>
              <div class="describe">
                <template v-if="!isEditingNotice">
                  <span class="pre-wrap-text">{{ storeNotice || '未设置' }}</span>
                </template>
                <template v-else>
                  <el-input
                    v-model="editNotice"
                    type="textarea"
                    :rows="3"
                    maxlength="200"
                    show-word-limit
                    placeholder="请输入门店公告，将展示在客户端门店详情页"
                    class="store-desc-textarea"
                  />
                </template>
              </div>
            </div>
            <div class="operation" v-if="!isEditingNotice" @click="startEditNotice">修改</div>
            <div v-else class="operation-group">
              <el-link type="primary" :underline="false" :disabled="savingNotice" @click="saveNotice">{{ savingNotice ? '保存中...' : '保存' }}</el-link>
              <el-link :underline="false" class="cancel-link" :disabled="savingNotice" @click="cancelEditNotice">取消</el-link>
            </div>
          </div>
          <div class="storeWapper text-edit-row" :class="{ 'is-editing': isEditingIntro }">
            <div class="storeWapper-Item">
              <div class="text">门店简介</div>
              <div class="describe">
                <template v-if="!isEditingIntro">
                  <span class="pre-wrap-text">{{ storeIntro || '未设置' }}</span>
                </template>
                <template v-else>
                  <el-input
                    v-model="editIntro"
                    type="textarea"
                    :rows="3"
                    maxlength="200"
                    show-word-limit
                    placeholder="请输入门店简介，将展示在客户端门店详情页"
                    class="store-desc-textarea"
                  />
                </template>
              </div>
            </div>
            <div class="operation" v-if="!isEditingIntro" @click="startEditIntro">修改</div>
            <div v-else class="operation-group">
              <el-link type="primary" :underline="false" :disabled="savingIntro" @click="saveIntro">{{ savingIntro ? '保存中...' : '保存' }}</el-link>
              <el-link :underline="false" class="cancel-link" :disabled="savingIntro" @click="cancelEditIntro">取消</el-link>
            </div>
          </div>
        </div>
      </el-tab-pane>
      <el-tab-pane label="资质认证" name="third">
        <div class="storeInfo">
          <div class="cert-section">
            <h3>主体资质</h3>
            <div v-if="licenseInfo" class="cert-card">
              <div class="cert-item">
                <span class="label">证照类型</span>
                <span class="value">{{ getLicenseTypeName(licenseInfo.license_type) }}</span>
              </div>
              <div class="cert-item">
                <span class="label">注册号</span>
                <span class="value">{{ licenseInfo.license_no || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">单位名称</span>
                <span class="value">{{ licenseInfo.company_name || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">法定代表人</span>
                <span class="value">{{ licenseInfo.legal_person || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">经营场所</span>
                <span class="value">{{ licenseInfo.license_plan || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">营业期限</span>
                <span class="value">{{ licenseInfo.is_long_term ? '长期' : (licenseInfo.license_valid_date || '-') }}</span>
              </div>
              <div class="cert-item">
                <span class="label">证照图片</span>
                <div class="value">
                  <el-image v-if="licenseInfo.license_pic" :src="licenseInfo.license_pic" style="width: 100px; height: 100px"></el-image>
                  <span v-else>未上传</span>
                </div>
              </div>
            </div>
            <div v-else class="empty-tip">暂无主体资质信息</div>
          </div>
          <div class="cert-section">
            <h3>行业资质</h3>
            <div v-if="permitInfo" class="cert-card">
              <div class="cert-item">
                <span class="label">证照类型</span>
                <span class="value">{{ getPermitTypeName(permitInfo.permit_type) }}</span>
              </div>
              <div class="cert-item">
                <span class="label">许可证编号</span>
                <span class="value">{{ permitInfo.permit_no || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">单位名称</span>
                <span class="value">{{ permitInfo.permit_name || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">法定代表人</span>
                <span class="value">{{ permitInfo.permit_legalPerson || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">经营场所</span>
                <span class="value">{{ permitInfo.permit_address || '-' }}</span>
              </div>
              <div class="cert-item">
                <span class="label">证照图片</span>
                <div class="value">
                  <el-image v-if="permitInfo.permit_pic" :src="permitInfo.permit_pic" style="width: 100px; height: 100px"></el-image>
                  <span v-else>未上传</span>
                </div>
              </div>
            </div>
            <div v-else class="empty-tip">暂无行业资质信息</div>
          </div>
          <div class="cert-section">
            <h3>资质状态</h3>
            <div class="status-card">
              <div class="status-item">
                <span class="label">审核状态</span>
                <el-tag :type="getCertStatusTag(certStatus)">{{ getCertStatusName(certStatus) }}</el-tag>
              </div>
              <div class="status-item">
                <span class="label">审核时间</span>
                <span class="value">{{ certAuditTime || '-' }}</span>
              </div>
              <div class="status-item">
                <span class="label">审核意见</span>
                <span class="value">{{ certAudit意见 || '-' }}</span>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>
      <el-tab-pane label="调控记录" name="fourth">
        <div class="storeInfo">
          <div class="record-list" v-if="regulateRecords && regulateRecords.length > 0">
            <div class="record-item" v-for="(record, index) in regulateRecords" :key="index">
              <div class="record-header">
                <span class="record-type" :class="'type-' + record.type">{{ getRecordTypeName(record.type) }}</span>
                <span class="record-time">{{ record.createTime }}</span>
              </div>
              <div class="record-content">
                <p>{{ record.content }}</p>
              </div>
              <div class="record-operator">操作人：{{ record.operatorName || '-' }}</div>
            </div>
          </div>
          <div v-else class="empty-tip">暂无调控记录</div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>

  <!-- 商家相册弹窗：门面 / 大堂 / 后厨 / 其他 -->
  <el-dialog title="商家相册" :visible.sync="showAlbumDialog" width="760px">
    <div
      class="album-category"
      v-for="cat in albumCategories"
      :key="cat.key"
    >
      <div class="album-category-head">
        <span class="album-category-title">{{ cat.label }}</span>
        <span class="album-category-tip">{{ cat.tip }}</span>
      </div>
      <pic-upload
        v-model="albumForm[cat.key]"
        :max-upload-count="4"
        :css="{ width: '110px', height: '110px' }"
      />
    </div>
    <div slot="footer">
      <el-button @click="showAlbumDialog = false">取消</el-button>
      <el-button type="primary" :loading="uploadingPhotos" @click="submitAlbum">保存</el-button>
    </div>
  </el-dialog>

  <!-- 申请解除合作弹窗 -->
  <el-dialog title="申请解除合作" :visible.sync="showTerminateDialog" width="480px">
    <el-form>
      <el-form-item label="解除原因" label-width="80px">
        <el-input
          v-model="terminateReason"
          type="textarea"
          :rows="4"
          maxlength="200"
          show-word-limit
          placeholder="请输入解除合作的原因"
        ></el-input>
      </el-form-item>
    </el-form>
    <div slot="footer">
      <el-button :disabled="submittingTerminate" @click="showTerminateDialog = false">取消</el-button>
      <el-button type="danger" :loading="submittingTerminate" @click="submitTerminate">确认申请</el-button>
    </div>
  </el-dialog>
  </div>
</template>
<script>
import picUpload from "@/components/file";
import {
  updateShopServingTime,
  queryShopServingTime,
  detail,
  edit as editStore,
  updateStoreNotice,
  updateStoreIntro,
  uploadStorePhotos,
  applyTerminateStore,
  getStoreRegulateRecords,
} from "@/api/business/store";
export default {
  components: { picUpload },
  data() {
    return {
      activeName: "first",
      requestStore: {},
      isEditBusinessTime: false,
      maxBuinessHours: 3,
      normalServingTimeListMax: 7,
      saveNormalServingTimeListDisabled: false,
      isShowAddNormalServingTimeList: true,
      weekList: [
        { value: 1, name: "周一" },
        { value: 2, name: "周二" },
        { value: 3, name: "周三" },
        { value: 4, name: "周四" },
        { value: 5, name: "周五" },
        { value: 6, name: "周六" },
        { value: 0, name: "周日" },
      ],
      form: {
        storeId: null,
        normalServingTimeList: [
          { weeks: [], buinessHours: [{ startTime: "", endTime: "" }] },
        ],
      },
      flexibleServingTimeStrList: [],
      // 电话编辑
      isEditingPhone: false,
      editPhone: "",
      savingPhone: false,
      // 公告编辑
      isEditingNotice: false,
      editNotice: "",
      storeNotice: "",
      savingNotice: false,
      // 简介编辑
      isEditingIntro: false,
      editIntro: "",
      storeIntro: "",
      savingIntro: false,
      // 商家相册（门面/大堂/后厨/其他）
      album: {
        door: [],
        hall: [],
        kitchen: [],
        other: [],
      },
      albumCategories: [
        { key: "door", label: "门面", tip: "建议上传4张，展示招牌及周边环境" },
        { key: "hall", label: "大堂", tip: "建议上传4张，展示收银以及就餐环境" },
        { key: "kitchen", label: "后厨", tip: "建议上传4张，展示后厨备餐环境" },
        { key: "other", label: "其他", tip: "建议上传4张，展示其他门店环境" },
      ],
      showAlbumDialog: false,
      albumForm: {
        door: "",
        hall: "",
        kitchen: "",
        other: "",
      },
      uploadingPhotos: false,
      // 资质信息
      licenseInfo: null,
      permitInfo: null,
      certStatus: 0,
      certAuditTime: "",
      certAudit意见: "",
      licenseTypeList: [
        { id: 1, name: "营业执照" },
        { id: 2, name: "组织机构代码证" },
        { id: 3, name: "税务登记证" },
      ],
      permitTypeList: [
        { id: 1, name: "食品经营许可证" },
        { id: 2, name: "卫生许可证" },
        { id: 3, name: "消防许可证" },
      ],
      // 调控记录
      regulateRecords: [],
      // 解除合作
      showTerminateDialog: false,
      terminateReason: "",
      submittingTerminate: false,
    };
  },
  mounted() {
    const business = this.$store.state.user.user.business || {};
    const storeList = business.store || [];
    const currentStoreId = this.$store.getters.currentStoreId;
    this.requestStore =
      storeList.find((t) => String(t.id) === String(currentStoreId)) ||
      storeList.find((t) => Number(t.isDefault) === 1) ||
      storeList[0] ||
      {};
    this.activeName = this.$route.query.name || "first";
    if (this.activeName === "second") {
      this.queryShopServingTime();
    }
    this.loadStoreDetail();
    this.loadCertInfo();
  },
  watch: {
    "$route.query": {
      handler(query) {
        const tab = (query && query.name) || "first";
        if (tab !== this.activeName) {
          this.activeName = tab;
          if (tab === "second") {
            this.queryShopServingTime();
          }
        }
      },
    },
  },
  computed: {
    allStorePhotos() {
      const album = this.album || {};
      return [].concat(
        album.door || [],
        album.hall || [],
        album.kitchen || [],
        album.other || []
      );
    },
    // 将相同营业时间的连续星期合并为「周一至周五 09:00-22:00」形式
    businessTimeSummaryLines() {
      const dayLabels = {
        1: "周一",
        2: "周二",
        3: "周三",
        4: "周四",
        5: "周五",
        6: "周六",
        7: "周日",
      };
      const slotsByDay = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
      const list = this.form.normalServingTimeList || [];
      list.forEach((group) => {
        const slots = [];
        (group.buinessHours || []).forEach((h) => {
          const st = String(h.startTime || "").slice(0, 5);
          const et = String(h.endTime || "").slice(0, 5);
          if (st && et) slots.push(`${st}-${et}`);
        });
        if (!slots.length) return;
        (group.weeks || []).forEach((w) => {
          const num = Number(w);
          const d = num === 0 ? 7 : num;
          if (d >= 1 && d <= 7) {
            slotsByDay[d] = slotsByDay[d].concat(slots);
          }
        });
      });
      const keyByDay = {};
      for (let d = 1; d <= 7; d++) {
        const unique = Array.from(new Set(slotsByDay[d])).sort();
        if (unique.length) keyByDay[d] = unique.join("、");
      }
      const lines = [];
      let d = 1;
      while (d <= 7) {
        const key = keyByDay[d];
        if (!key) {
          d++;
          continue;
        }
        let end = d;
        while (end + 1 <= 7 && keyByDay[end + 1] === key) {
          end++;
        }
        const rangeText =
          d === end ? dayLabels[d] : `${dayLabels[d]}至${dayLabels[end]}`;
        lines.push(`${rangeText} ${key}`);
        d = end + 1;
      }
      return lines;
    },
    businessTimeSummaryText() {
      return this.businessTimeSummaryLines.join("，");
    },
  },
  methods: {
    handleClick(tab, event) {
      if (tab.name === "second") {
        this.queryShopServingTime();
      }
      if (tab.name === "third") {
        this.loadCertInfo();
      }
      if (tab.name === "fourth") {
        this.loadRegulateRecords();
      }
    },
    async loadStoreDetail() {
      if (this.requestStore && this.requestStore.id) {
        try {
          const res = await detail({ storeId: this.requestStore.id });
          if (res.success && res.result) {
            const result = res.result;
            const store = result.store || result;
            this.storeNotice = store.notice || "";
            this.storeIntro = store.remark || store.intro || "";
            const toPhotoList = (val) => {
              const list = Array.isArray(val)
                ? val
                : String(val || "").split(",");
              return list.map((t) => String(t || "").trim()).filter(Boolean);
            };
            if (result.album) {
              this.album = {
                door: toPhotoList(result.album.door),
                hall: toPhotoList(result.album.hall),
                kitchen: toPhotoList(result.album.kitchen),
                other: toPhotoList(result.album.other),
              };
            } else {
              this.album = {
                door: toPhotoList(store.doorPhoto),
                hall: toPhotoList(store.envPhoto),
                kitchen: toPhotoList(store.kitchenPhoto),
                other: toPhotoList(store.otherPhoto),
              };
            }
            // 用接口最新数据同步页面展示字段，避免依赖登录时缓存的 storeList 导致头像等显示旧值
            const syncFields = [
              "storeName",
              "avatarImg",
              "contactInfo",
              "detail_address",
              "address",
              "name",
              "qrCode",
              "status",
              "online",
            ];
            syncFields.forEach((key) => {
              if (store[key] !== undefined) {
                this.$set(this.requestStore, key, store[key]);
              }
            });
            this.applyCertResult(result);
          }
        } catch (e) {
          // 错误提示由请求拦截器统一处理
        }
      }
    },
    formatDateTime(val) {
      if (!val) return "";
      const date = new Date(val);
      if (isNaN(date.getTime())) return String(val);
      const pad = (n) => String(n).padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
        date.getDate()
      )} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
        date.getSeconds()
      )}`;
    },
    applyCertResult(result) {
      if (!result) return;
      const afterData = result.afterData || {};
      if (result.licenseInfo || afterData.licenseInfo) {
        this.licenseInfo = result.licenseInfo || afterData.licenseInfo;
      }
      if (result.permitInfo || afterData.permitInfo) {
        this.permitInfo = result.permitInfo || afterData.permitInfo;
      }
      if (result.certStatus !== undefined || result.status !== undefined) {
        const status =
          result.certStatus !== undefined ? result.certStatus : result.status;
        this.certStatus = Number(status) || 0;
      }
      const auditTime =
        result.certAuditTime || result.auditAt || result.updatedAt || "";
      this.certAuditTime = this.formatDateTime(auditTime);
      let reason =
        result.certAuditReason !== undefined
          ? result.certAuditReason
          : result.reason;
      if (typeof reason === "string" && /^[\[{]/.test(reason.trim())) {
        try {
          reason = JSON.parse(reason);
        } catch (e) {
          // 非 JSON 字符串时按原文展示
        }
      }
      if (reason === null || reason === undefined || reason === "" || reason === "门店通过审核") {
        this.certAudit意见 = "";
      } else if (Array.isArray(reason)) {
        this.certAudit意见 = reason
          .map((item) => (typeof item === "string" ? item : item && (item.message || item.reason) ? item.message || item.reason : JSON.stringify(item)))
          .join("；");
      } else if (typeof reason === "object") {
        this.certAudit意见 = Object.values(reason).join("；");
      } else {
        this.certAudit意见 = String(reason);
      }
    },
    modifyAvatarEdit() {
      this.$router.push({
        name: "modifyShopAvatar",
        query: {
          storeId: this.requestStore.id,
          avatarUrl: this.requestStore.avatarImg,
        },
      });
    },
    modifyShopEdit() {
      this.$router.push({
        name: "modifyShopEdit",
        query: {
          storeId: this.requestStore.id,
          status: this.requestStore.status,
        },
      });
    },
    getBtnText() {
      let _status = this.requestStore.status;
      if (_status === 0) return "申请修改";
      else if (_status === 1) return '<span style="color:#333">审核中</span>';
      else if (_status === 2) return '<span style="color:#333">审核通过</span>';
      else if (_status === 6)
        return '<span style="color:#ff1a38">审核驳回</span>';
    },
    // 电话编辑
    startEditPhone() {
      this.editPhone = this.requestStore.contactInfo || "";
      this.isEditingPhone = true;
    },
    async savePhone() {
      if (this.savingPhone) return;
      const phone = (this.editPhone || "").trim();
      if (!phone) {
        this.$msg.alert("请输入门店电话", "warning");
        return;
      }
      if (phone.length > 50) {
        this.$msg.alert("门店电话不能超过50个字符", "warning");
        return;
      }
      if (!this.requestStore || !this.requestStore.id) {
        this.$msg.alert("未获取到门店信息，请刷新重试", "warning");
        return;
      }
      this.savingPhone = true;
      try {
        const res = await editStore({
          id: this.requestStore.id,
          contactInfo: phone,
        });
        if (res && (res.success || res.code === 0)) {
          this.$msg.success("保存成功");
          this.$set(this.requestStore, "contactInfo", phone);
          this.isEditingPhone = false;
        } else if (res && res.message) {
          this.$msg.error(res.message);
        }
      } catch (e) {
        if (!e || !e.response || !e.response.data || !e.response.data.message) {
          this.$msg.error("电话保存失败，请稍后重试");
        }
      } finally {
        this.savingPhone = false;
      }
    },
    cancelEditPhone() {
      this.isEditingPhone = false;
      this.editPhone = this.requestStore.contactInfo || "";
    },
    // 公告编辑
    startEditNotice() {
      this.editNotice = this.storeNotice || "";
      this.isEditingNotice = true;
    },
    async saveNotice() {
      if (this.savingNotice) return;
      const notice = (this.editNotice || "").trim();
      if (notice.length > 200) {
        this.$msg.alert("门店公告不能超过200字", "warning");
        return;
      }
      if (!this.requestStore || !this.requestStore.id) {
        this.$msg.alert("未获取到门店信息，请刷新重试", "warning");
        return;
      }
      this.savingNotice = true;
      try {
        const res = await updateStoreNotice({
          storeId: this.requestStore.id,
          notice,
        });
        if (res && (res.success || res.code === 0)) {
          this.storeNotice = notice;
          this.editNotice = notice;
          this.$set(this.requestStore, "notice", notice);
          this.isEditingNotice = false;
          this.$msg.success("保存成功");
        } else {
          this.$msg.error((res && res.message) || "公告保存失败");
        }
      } catch (e) {
        // HTTP 错误优先由响应拦截器提示；无 response 的异常（断网/跨域等）在此兜底提示
        if (!e || !e.response || !e.response.data || !e.response.data.message) {
          this.$msg.error("公告保存失败，请稍后重试");
        }
      } finally {
        this.savingNotice = false;
      }
    },
    cancelEditNotice() {
      this.isEditingNotice = false;
      this.editNotice = this.storeNotice || "";
    },
    // 简介编辑
    startEditIntro() {
      this.editIntro = this.storeIntro || "";
      this.isEditingIntro = true;
    },
    async saveIntro() {
      if (this.savingIntro) return;
      const intro = (this.editIntro || "").trim();
      if (intro.length > 200) {
        this.$msg.alert("门店简介不能超过200字", "warning");
        return;
      }
      if (!this.requestStore || !this.requestStore.id) {
        this.$msg.alert("未获取到门店信息，请刷新重试", "warning");
        return;
      }
      this.savingIntro = true;
      try {
        const res = await updateStoreIntro({
          storeId: this.requestStore.id,
          intro,
        });
        if (res && (res.success || res.code === 0)) {
          this.storeIntro = intro;
          this.editIntro = intro;
          this.$set(this.requestStore, "remark", intro);
          this.isEditingIntro = false;
          this.$msg.success("保存成功");
        } else {
          this.$msg.error((res && res.message) || "简介保存失败");
        }
      } catch (e) {
        if (!e || !e.response || !e.response.data || !e.response.data.message) {
          this.$msg.error("简介保存失败，请稍后重试");
        }
      } finally {
        this.savingIntro = false;
      }
    },
    cancelEditIntro() {
      this.isEditingIntro = false;
      this.editIntro = this.storeIntro || "";
    },
    // 商家相册管理
    openAlbumDialog() {
      const toStr = (list) => (Array.isArray(list) ? list.join(",") : list || "");
      this.albumForm = {
        door: toStr(this.album.door),
        hall: toStr(this.album.hall),
        kitchen: toStr(this.album.kitchen),
        other: toStr(this.album.other),
      };
      this.showAlbumDialog = true;
    },
    async submitAlbum() {
      if (this.uploadingPhotos) return;
      if (!this.requestStore || !this.requestStore.id) {
        this.$msg.alert("未获取到门店信息，请刷新重试", "warning");
        return;
      }
      this.uploadingPhotos = true;
      try {
        const toList = (val) =>
          (Array.isArray(val) ? val : String(val || "").split(","))
            .map((t) => String(t || "").trim())
            .filter(Boolean);
        const keys = ["door", "hall", "kitchen", "other"];
        let latestAlbum = null;
        for (const key of keys) {
          const photos = toList(this.albumForm[key]);
          const res = await uploadStorePhotos({
            storeId: this.requestStore.id,
            category: key,
            photos,
          });
          if (!res || !(res.success || res.code === 0)) {
            throw new Error((res && res.message) || "照片保存失败");
          }
          if (res.result && res.result.album) {
            latestAlbum = res.result.album;
          }
        }
        if (latestAlbum) {
          this.album = {
            door: toList(latestAlbum.door),
            hall: toList(latestAlbum.hall),
            kitchen: toList(latestAlbum.kitchen),
            other: toList(latestAlbum.other),
          };
        } else {
          this.album = {
            door: toList(this.albumForm.door),
            hall: toList(this.albumForm.hall),
            kitchen: toList(this.albumForm.kitchen),
            other: toList(this.albumForm.other),
          };
        }
        this.$msg.success("保存成功");
        this.showAlbumDialog = false;
      } catch (e) {
        const message =
          (e && e.response && e.response.data && e.response.data.message) ||
          (e && e.message) ||
          "照片保存失败，请稍后重试";
        this.$msg.error(message);
      } finally {
        this.uploadingPhotos = false;
      }
    },
    // 二维码下载
    downloadQrCode() {
      if (this.requestStore.qrCode) {
        const link = document.createElement("a");
        link.href = this.requestStore.qrCode;
        link.download = "门店二维码.png";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    },
    // 申请解除合作
    applyTerminate() {
      this.showTerminateDialog = true;
    },
    async submitTerminate() {
      if (this.submittingTerminate) return;
      const reason = (this.terminateReason || "").trim();
      if (!reason) {
        this.$msg.alert("请输入解除原因", "warning");
        return;
      }
      if (!this.requestStore || !this.requestStore.id) {
        this.$msg.alert("未获取到门店信息，请刷新重试", "warning");
        return;
      }
      this.submittingTerminate = true;
      try {
        const res = await applyTerminateStore({
          storeId: this.requestStore.id,
          reason,
        });
        if (res && (res.success || res.code === 0)) {
          this.$msg.success("申请已提交，请等待平台审核");
          this.showTerminateDialog = false;
          this.terminateReason = "";
        } else {
          this.$msg.error((res && res.message) || "提交失败");
        }
      } catch (e) {
        if (!e || !e.response || !e.response.data || !e.response.data.message) {
          this.$msg.error("提交失败，请稍后重试");
        }
      } finally {
        this.submittingTerminate = false;
      }
    },
    // 资质信息
    getLicenseTypeName(type) {
      const item = this.licenseTypeList.find((t) => t.id == type);
      return item ? item.name : "未知";
    },
    getPermitTypeName(type) {
      const item = this.permitTypeList.find((t) => t.id == type);
      return item ? item.name : "未知";
    },
    getCertStatusName(status) {
      const map = {
        0: "待审核",
        1: "审核通过",
        2: "审核驳回",
      };
      return map[status] || "未知";
    },
    getCertStatusTag(status) {
      const map = {
        0: "warning",
        1: "success",
        2: "danger",
      };
      return map[status] || "info";
    },
    async loadCertInfo() {
      if (this.requestStore && this.requestStore.id) {
        try {
          const res = await detail({ storeId: this.requestStore.id });
          if (res.success && res.result) {
            this.applyCertResult(res.result);
          }
        } catch (e) {
          // 错误提示由请求拦截器统一处理
        }
      }
    },
    // 调控记录
    async loadRegulateRecords() {
      if (!this.requestStore || !this.requestStore.id) return;
      try {
        const res = await getStoreRegulateRecords({
          storeId: this.requestStore.id,
        });
        if (res && (res.success || res.code === 0)) {
          this.regulateRecords = res.result || [];
        }
      } catch (e) {
        // 错误提示由请求拦截器统一处理
      }
    },
    getRecordTypeName(type) {
      const map = {
        1: "营业时间调整",
        2: "门店状态变更",
        3: "资质审核",
        4: "合作解除",
        5: "其他",
      };
      return map[type] || "未知";
    },
    addNormalServingTimeList() {
      this.form.normalServingTimeList.push({
        weeks: [],
        buinessHours: [{ startTime: "", endTime: "" }],
      });
    },
    addBuinessHours(index) {
      this.form.normalServingTimeList[index].buinessHours.push({
        startTime: "",
        endTime: "",
      });
    },
    removeBuinessHours(index, hIndex) {
      this.form.normalServingTimeList[index].buinessHours.splice(hIndex, 1);
    },
    editBusinessTime() {
      this.isEditBusinessTime = true;
    },
    async queryShopServingTime() {
      try {
        const response = await queryShopServingTime({ storeId: this.requestStore.id });
        const result = (response && response.result) || {};
        const normalList = result.normalServingTimeList || [];
        this.flexibleServingTimeStrList = result.flexibleServingTimeStrList || [];
        this.form.normalServingTimeList = normalList.length
          ? normalList
          : [{ weeks: [], buinessHours: [{ startTime: "", endTime: "" }] }];
      } catch (e) {
        // 错误提示由请求拦截器统一处理
      }
      this.isEditBusinessTime = false;
    },
    saveNormalServingTime(form) {
      this.$refs[form].validate((valid) => {
        if (valid) {
          updateShopServingTime(this.form)
            .then((response) => {
              this.$msg.success("提交成功");
              this.isEditBusinessTime = false;
              this.queryShopServingTime();
            })
            .catch((error) => {
              this.$msg.error("操作失败，原因！" + error.msg);
            });
        }
      });
    },
  },
};
</script>
<style rel="stylesheet/scss" lang="scss">
.el-tabs {
  background: transparent !important;
  .el-tabs__content {
    background: rgb(255, 255, 255);
    border-radius: 8px;
    height: 76vh;
    overflow-y: auto;
  }
  .el-tabs__item {
    font-size: 16px !important;
    font-weight: 500 !important;
  }
  .el-tabs__active-bar {
    color: #1971ff !important;
  }
  .el-tabs__header {
    background: rgb(255, 255, 255);
    border-radius: 8px;
    height: 60px;
    line-height: 60px;
    padding: 0 16px;
    .el-tabs__item.is-active {
      color: #1989fa !important;
    }
    .el-tabs__nav-wrap::after {
      background: transparent !important;
      height: 3px !important;
    }
  }
}
.storeInfo {
  .storeWapper:first-child {
    border: none;
  }
  .storeWapper {
    display: flex;
    flex-wrap: nowrap;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
    padding: 30px 0;
    border-top: 1px solid #eee;
    &-Item {
      display: flex;
      align-items: center;
    }
    .text {
      width: 100px;
      padding-left: 15px;
    }
    .describe {
      color: #6e6f70;
      line-height: 24px;
      flex: 1;
      padding: 0 10px;
    }
    .hours-bg {
      background: rgb(245, 247, 252);
      border-radius: 4px;
      margin-bottom: 12px;
      padding: 12px;
      position: relative;
      .el-checkbox.is-bordered.el-checkbox--mini {
        margin-right: 0px !important;
      }
    }
    .photo-preview {
      display: flex;
      flex-wrap: wrap;
    }
    .qr-code {
      display: flex;
      align-items: center;
    }
  }
  .operation {
    width: 100px;
    color: #1989fa;
    cursor: pointer;
    text-align: center;
  }
  .operation.danger {
    color: #ff4d4f;
  }
  .operation-group {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-shrink: 0;
    gap: 16px;
    padding: 0 4px;
    .el-link {
      margin-right: 0;
      font-size: 14px !important;
    }
    .cancel-link.el-link {
      color: #606266 !important;
      &:hover {
        color: #409eff !important;
      }
    }
    .el-button + .el-button {
      margin-left: 0;
    }
  }
  .operation.confirm {
    color: #1989fa;
  }
  .operation.cancel {
    color: #909399;
  }
  .operation:hover {
    opacity: 0.8;
  }
  .text-edit-row {
    .storeWapper-Item {
      flex: 1;
      min-width: 0;
    }
  }
  .text-edit-row.is-editing {
    align-items: flex-start;
    .storeWapper-Item {
      align-items: flex-start;
      width: 100%;
      .text {
        line-height: 32px;
        flex-shrink: 0;
      }
      .describe {
        flex: 1;
        width: auto;
        min-width: 0;
        padding: 4px 16px 0 10px;
      }
    }
    .operation-group {
      flex-shrink: 0;
      padding-top: 8px;
    }
  }
  .pre-wrap-text {
    white-space: pre-wrap;
    word-break: break-word;
  }
  .business-time-summary {
    line-height: 1.8;
    color: #333;
  }
  .edit-input {
    width: 360px;
    max-width: 100%;
  }
  .store-desc-textarea {
    display: block;
    width: 100%;
    max-width: none;
    min-height: 0;
    padding: 0;
    margin: 0;
    border: none;
    background: transparent;
    box-sizing: border-box;
    .el-textarea__inner {
      display: block;
      width: 100%;
      font-size: 14px;
      line-height: 1.6;
      padding: 10px 12px 26px 12px;
      border: 1px solid #dcdfe6;
      border-radius: 4px;
      box-shadow: none;
      outline: none;
    }
    .el-textarea__inner:focus {
      border-color: #409eff;
    }
  }
  .cert-section {
    margin-bottom: 30px;
    padding-bottom: 20px;
    border-bottom: 1px solid #eee;
    h3 {
      font-size: 16px;
      font-weight: 600;
      margin-bottom: 15px;
      color: #303133;
    }
  }
  .cert-card {
    background: #f5f7fc;
    border-radius: 8px;
    padding: 20px;
  }
  .cert-item {
    display: flex;
    margin-bottom: 12px;
    .label {
      width: 120px;
      color: #909399;
    }
    .value {
      color: #606266;
    }
  }
  .status-card {
    background: #f5f7fc;
    border-radius: 8px;
    padding: 20px;
  }
  .status-item {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    .label {
      width: 120px;
      color: #909399;
    }
    .value {
      color: #606266;
    }
  }
  .record-list {
    padding: 10px;
  }
  .record-item {
    background: #f5f7fc;
    border-radius: 8px;
    padding: 15px;
    margin-bottom: 15px;
  }
  .record-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }
  .record-type {
    padding: 4px 12px;
    border-radius: 4px;
    font-size: 12px;
    &.type-1 {
      background: #e6f7ff;
      color: #1890ff;
    }
    &.type-2 {
      background: #f6ffed;
      color: #52c41a;
    }
    &.type-3 {
      background: #fff7e6;
      color: #fa8c16;
    }
    &.type-4 {
      background: #fff1f0;
      color: #ff4d4f;
    }
    &.type-5 {
      background: #f9f9f9;
      color: #666;
    }
  }
  .record-time {
    font-size: 12px;
    color: #909399;
  }
  .record-content {
    margin-bottom: 8px;
    p {
      margin: 0;
      color: #606266;
    }
  }
  .record-operator {
    font-size: 12px;
    color: #909399;
  }
  .empty-tip {
    text-align: center;
    color: #909399;
    padding: 40px;
  }
}
.album-category {
  padding: 14px 0;
  border-bottom: 1px solid #f0f0f0;
  &:last-of-type {
    border-bottom: none;
  }
  &-head {
    display: flex;
    align-items: baseline;
    margin-bottom: 10px;
  }
  &-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-right: 10px;
  }
  &-tip {
    font-size: 12px;
    color: #909399;
  }
}
</style>