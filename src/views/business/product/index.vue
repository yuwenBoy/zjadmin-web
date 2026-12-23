<template>
  <div class="app-container">
      <!-- 产品批量修改分组 -->
      <my-dialog append-to-body :close-on-click-modal="false" :visible.sync="batchEditDialog" @close="batchEditDialog=false" :title="title" :width="editDialogWidth" custom-class="xin-dialog">
            <template #content>
                <el-form ref="batchForm" :model="batchForm" :rules="batchRules" size="medium" label-width="85px">
                    <el-row :gutter="24">
                         <!-- 批量改分组 -->
                        <el-col :span="24" v-if="batchEditType==1">
                            <el-form-item label="移动到:" prop="groupId">
                               <el-select v-model="batchForm.groupId" placeholder="请选择" clearable style="width: 100%;">
                                   <el-option v-for="item in productGroupList" :key="item.id" :label="item.name" :value="item.id"/>
                               </el-select>
                           </el-form-item>
                        </el-col>
                         <!-- 批量改商品描述 -->
                        <el-col :span="24" v-if="batchEditType==2">
                            <el-form-item label="商品描述:">
                                <el-input v-model="batchForm.description" minlength="5" maxlength="450" show-word-limit clearable placeholder="限5-450字" rows="4" type="textarea"></el-input>
                           </el-form-item>
                        </el-col>
                        <!-- 批量改打包费 -->
                        <el-col :span="24" v-if="batchEditType==3">
                            <el-form-item label="打包费:" prop="packingPrice">
                                <el-input v-model="batchForm.packingPrice">
                                    <template slot="append">元</template>
                                </el-input>
                           </el-form-item>
                        </el-col>
                        <el-col :span="24" v-if="batchEditType==3">
                           <el-form-item label="每:" prop="unitInfo.number">
                                <el-input v-model="batchForm.unitInfo.number">
                                    <template slot="append">份</template>
                                </el-input>
                           </el-form-item>
                        </el-col>
                    </el-row>
                       <el-row :gutter="24" style="margin-bottom:20px;"><el-alert v-if="batchEditType==4 || batchEditType==5" type="warning" show-icon>
                           <div style="font-size:14px;color:#333;">保存后，原商品信息将被替换，请谨慎操作</div>
                       </el-alert></el-row>
                       <!-- 份量规格组件 -->
                       <product-spec :form="batchForm" v-if="batchEditType==4" @addSpec="addSpec" @deleteSpec="deleteSpec"></product-spec>
                       <!-- 属性规格组件 -->
                       <product-properties :form="batchForm" v-if="batchEditType==5" @addProperties="addProperties" @deleteProperties="deleteProperties" @addPropertiesOption="addPropertiesOption" @deletePropertiesOption="deletePropertiesOption" @autoAddProperties="autoAddProperties"></product-properties>
                </el-form>
            </template>
            <!-- 底部操作按钮 -->
            <template #footer>
                <slot name="footer">
                  <el-button type="default" @click="resetForm('batchForm')">取消</el-button>
                  <el-button :loading="!batchEditDialog" type="primary" @click="batchSubmit('batchForm')">确定</el-button>
                </slot>
            </template>
    </my-dialog> 
    <addGroupMenu />
    <el-row :gutter="24">
      <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
        <div class="head-container">
          <div class="content-box box-shadow">
            <div class="text item">
              <el-row :gutter="24">
                <el-col :span="24">
                  <el-row :gutter="24">
                    <el-col :span="24" class="product-search-col">
                      <div class="product-active">
                        <div class="flex">
                            <div class="product-active-item" v-for="(item,index) in searchStatusList" :key="index" :class="['product-active-item', { checked:isActiveIndex == item.isActive }]"  @click="itemInActiveClick(item,index)">
                                {{ item.name }} <span class="count-num">{{ item.count }}</span>
                            </div>
                        </div>
                      </div>  
                      <el-form label-width="0px" style="display:inline-block">
                        <el-form-item>
                          <el-input style="width:300px;"
                            v-model="crud.query.name"
                            clearable
                            size="small"
                            suffix-icon="el-icon-search"
                            placeholder="搜商品/份量/属性/加料/主料"
                            class="filter-item"
                            @keyup.enter.native="searchProducts"
                            @clear="searchProducts"
                          />
                        </el-form-item>
                      </el-form>
                      <div class="platform-filter" v-if="isPlatform">
                        <el-select
                          v-model="filter.businessId"
                          size="small"
                          clearable
                          filterable
                          remote
                          reserve-keyword
                          :remote-method="searchBusinessList"
                          :loading="businessLoading"
                          placeholder="搜商家"
                          style="width:220px;margin-right:12px;"
                          @change="onBusinessChange"
                          @clear="onBusinessChange"
                        >
                          <el-option v-for="item in businessList" :key="item.id" :label="item.title" :value="item.id" />
                        </el-select>
                        <el-select
                          v-model="filter.storeId"
                          size="small"
                          clearable
                          placeholder="选择门店"
                          :disabled="!filter.businessId"
                          :loading="storeLoading"
                          style="width:220px;margin-right:12px;"
                          @change="onStoreChange"
                        >
                          <el-option v-for="item in storeList" :key="item.id" :label="item.storeName" :value="item.id" />
                        </el-select>
                        <span class="platform-filter-tip" v-if="!canOperate">选定门店后可按商家端方式管理商品</span>
                      </div>
                    </el-col>
                  </el-row>
                </el-col>
              </el-row>
              <el-row :gutter="24" v-if="isActiveIndex==2">
                <div class="productTipInfo">
                        已下架商品表示已暂停售卖，用户选购时不可见
                    </div>
              </el-row>
              <el-row :gutter="24" v-if="isActiveIndex==3">
                    <div class="productTipInfo">
                        已售罄表示该商品库存为0，用户可以看到但无法购买
                    </div>
              </el-row>
              <el-row :gutter="24">
                <el-col :span="24" class="product-options">
                        <div class="group-list" v-if="canOperate">
                                <div class="add-product" v-show="isActiveIndex==-1 && canOperate">
                                    <el-link :underline="false" type="primary" icon="el-icon-plus"  @click="crud.toAdd">新建分组</el-link>
                                </div>
                                <div :class="['group-item', { checked: groupSelectedIndex === index }]"  v-for="(item,index) in crud.data" :key="item.id" @click="groupItemClick(index,item)">
                                        <span class="group-name">{{item.name}}</span>
                                        <span class="group-count">{{item.product_count}}</span>
                                        <el-badge :value="selectProductList.length" class="item" v-show="groupSelectedIndex === index && selectProductList.length>0"></el-badge>
                                        <i class="el-icon-edit" style="display:none;" @click.stop="crud.toEdit(item)"></i>
                                </div>   
                        </div>
                        <div class="table">
                            <div class="batchAll" v-if="isActiveIndex==-1">
                                <div class="batchAll-top" v-if="canOperate">
                                    <div class="batchItem">
                                        <span class="batch-item-home">批量:</span>
                                        <span class="batch-selected" v-show="selectProductList.length>0">已选 <b>{{selectProductList.length}}</b> 个 <el-link :underline="false" style="margin-left:8px;color:#1a71ff;font-size:13px;" @click="crud.selectAllChange([])">取消选择</el-link></span>
                                        <span class="batch-item-list inActived" @click="updateIsActive(selectProductList,1)">上架</span>
                                        <span class="batch-item-list downActived" @click="updateIsActive(selectProductList,2)">下架</span>
                                        <span class="batch-item-list delActived">删除</span>
                                        <span class="batch-item-list inActived" @click="batchEditProduct('1',selectProductList)">改分组</span>
                                        <span class="batch-item-list inActived">改库存</span>
                                        <el-dropdown trigger="click" class="batch-item-list"  @command="handleMenuCommand">
                                            <span class="el-dropdown-link">
                                                更多<i class="el-icon-arrow-down el-icon--right"></i>
                                            </span>
                                            <el-dropdown-menu slot="dropdown">
                                                <el-dropdown-item command="3">改打包费</el-dropdown-item>
                                                <el-dropdown-item command="4">改份量规格</el-dropdown-item>
                                                <el-dropdown-item command="5">改属性规格</el-dropdown-item>
                                                <el-dropdown-item>改加料规格</el-dropdown-item>
                                                <el-dropdown-item command="2">改描述</el-dropdown-item>
                                            </el-dropdown-menu>
                                        </el-dropdown>
                                    </div>
                                </div>
                                <div class="batchAll-bottom">
                                    <div class="create-product" v-if="canOperate">
                                        <el-dropdown class="custom-dropdown" split-button type="primary" size="small" @command="createProductCommand">
                                            <span class="el-dropdown-link" style="vertical-align:bottom">快速录菜</span>
                                            <el-dropdown-menu slot="dropdown">
                                                <el-dropdown-item command="1">
                                                    手动录菜
                                                    <div><small class="grey-text">定制特色商品，突出商品卖点</small></div>
                                                </el-dropdown-item>
                                                <el-dropdown-item command="2">
                                                    新建套餐
                                                    <div><small class="grey-text">搭配单品为套餐，顾客可快速下单</small></div>
                                                </el-dropdown-item>
                                                <el-dropdown-item command="3">
                                                    复制新建
                                                    <div><small class="grey-text">复制店内商品，稍加修改即可发布</small></div>
                                                </el-dropdown-item>
                                            </el-dropdown-menu>
                                        </el-dropdown>
                                    </div>
                                    <div class="view-mode">
                                        <el-radio-group v-model="viewMode" size="small">
                                            <el-radio-button label="table">表格</el-radio-button>
                                            <el-radio-button label="card">卡片</el-radio-button>
                                        </el-radio-group>
                                    </div>
                                </div>
                            </div>
                            <!-- 表格展示方式：可操作模式与商家端完全一致（无表头，同淘宝闪购） -->
                            <el-table key="operate-table" ref="table" v-if="viewMode === 'table' && productList.length>0 && canOperate" :data="productList" highlight-current-row :show-header="false" @selection-change="changeTable">
                                <el-table-column v-if="isActiveIndex==-1" type="selection" align="center" width="45" />
                                <el-table-column>
                                    <template slot-scope="scope">
                                        <div class="product-cell">
                                                <div class="product-thumb">
                                                    <el-image class="product-img" fit="cover" referrerpolicy="no-referrer" :src="firstImage(scope.row)" :preview-src-list="imageList(scope.row)">
                                                        <div slot="placeholder" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                        <div slot="error" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                    </el-image>
                                                    <span v-show="scope.row.isActive==2" class="off-shelf-tag">已下架</span>
                                                </div>
                                                <div class="product-meta">
                                                    <span class="product-title">{{ scope.row.productName }}</span>
                                                    <span v-if="scope.row.status==0" class="audit-tag audit-pending">审核中</span>
                                                    <span v-if="scope.row.status==2" class="audit-tag audit-rejected">审核驳回</span>
                                                    <span class="product-sub">月售：0</span>
                                                </div>
                                        </div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="价格" width="180">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">¥{{ priceText(scope.row.specs) }}</div>
                                        <div style="color:#999;font-size:12px;">打包费¥{{ packingText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="库存" width="120">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">库存{{ stockText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                                <!--   编辑与删除 -->
                                <el-table-column label="操作" width="150" align="left">
                                    <template slot-scope="scope">
                                        <el-button size="mini" :type="scope.row.isActive==1 ? 'default' : 'primary'" :plain="scope.row.isActive==2" v-if="scope.row.isActive==1" @click="updateIsActive([...scope.row],2)">下架</el-button>
                                        <el-button size="mini" type="primary" plain v-if="scope.row.isActive==2" @click="updateIsActive([...scope.row],1)">上架</el-button>
                                        <br />
                                        <el-link :underline="false" type="primary" class="row-action" @click="editProduct(scope.row)">编辑</el-link>
                                        <el-link :underline="false" type="danger" class="row-action" @click="remove(scope.row)">删除</el-link>
                                    </template>
                                </el-table-column>
                            </el-table>
                            <!-- 表格展示方式：跨门店只读总览 -->
                            <el-table key="overview-table" v-else-if="viewMode === 'table' && productList.length>0" :data="productList" highlight-current-row>
                                <el-table-column label="商家/门店" width="200">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">{{ scope.row.businessName || '—' }}</div>
                                        <div style="color:#999;font-size:12px;">{{ scope.row.storeName || '—' }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="分组" width="140">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">{{ scope.row.groupNames || '未分组' }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="商品">
                                    <template slot-scope="scope">
                                        <div class="product-cell">
                                                <div class="product-thumb">
                                                    <el-image class="product-img" fit="cover" referrerpolicy="no-referrer" :src="firstImage(scope.row)" :preview-src-list="imageList(scope.row)">
                                                        <div slot="placeholder" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                        <div slot="error" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                    </el-image>
                                                    <span v-show="scope.row.isActive==2" class="off-shelf-tag">已下架</span>
                                                </div>
                                                <div class="product-meta">
                                                    <span class="product-title">{{ scope.row.productName }}</span>
                                                    <span v-if="scope.row.status==0" class="audit-tag audit-pending">审核中</span>
                                                    <span v-if="scope.row.status==2" class="audit-tag audit-rejected">审核驳回</span>
                                                    <span class="product-sub">月售：0</span>
                                                </div>
                                        </div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="价格" width="180">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">¥{{ priceText(scope.row.specs) }}</div>
                                        <div style="color:#999;font-size:12px;">打包费¥{{ packingText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="库存" width="120">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">库存{{ stockText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                            </el-table>
                            
                            <!-- 卡片展示方式 -->
                            <div class="product-card-container" v-if="viewMode === 'card' && productList.length>0">
                                <div class="product-card" v-for="(product, index) in productList" :key="product.id">
                                    <div class="product-card-header">
                                        <div class="product-checkbox" v-if="isActiveIndex==-1 && canOperate">
                                            <el-checkbox v-model="product.checked" @change="handleProductCheck(product)"></el-checkbox>
                                        </div>
                                        <div class="product-status" v-if="product.isActive==2">
                                            已下架
                                        </div>
                                        <div class="product-status sold-out" v-else-if="stockText(product.specs)<=0">
                                            已售罄
                                        </div>
                                    </div>
                                    <div class="product-image">
                                        <el-image 
                                            fit="cover" 
                                            referrerpolicy="no-referrer" 
                                            :src="firstImage(product)" 
                                            :preview-src-list="imageList(product)"
                                        >
                                            <div slot="placeholder" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                            <div slot="error" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                        </el-image>
                                    </div>
                                    <div class="product-info">
                                        <div class="product-name">{{ product.productName }}</div>
                                        <div class="product-sales" v-if="showScopeColumns">{{ product.businessName || '—' }} / {{ product.storeName || '—' }}</div>
                                        <div class="product-sales" v-if="showGroupColumn">分组：{{ product.groupNames || '未分组' }}</div>
                                        <div class="product-sales" v-if="canOperate">月售：0</div>
                                        <div class="product-price">
                                            ¥{{ priceText(product.specs) }}
                                        </div>
                                        <div class="product-packing">
                                            打包费¥{{ packingText(product.specs) }}
                                        </div>
                                        <div class="product-stock">
                                            库存{{ stockText(product.specs) }}
                                        </div>
                                    </div>
                                    <div class="product-actions" v-if="canOperate">
                                        <el-button 
                                            size="small" 
                                            :type="product.isActive==1?'default':'primary'" 
                                            :plain="product.isActive==2"
                                            @click="updateIsActive([product], product.isActive==1?2:1)"
                                        >
                                            {{ product.isActive==1?'下架':'上架' }}
                                        </el-button>
                                        <el-button size="small" type="info" @click="editProduct(product)">
                                            编辑
                                        </el-button>
                                        <el-button size="small" type="danger" @click="remove(product)">
                                            删除
                                        </el-button>
                                    </div>
                                </div>
                            </div>
                            <div v-else-if="productList.length==0" class="no-product">
                                <div class="empty">
                                </div>
                                <div class="text">
                                    <p>{{ canOperate ? '改分组下无商品' : '没有符合条件的商品' }}</p>
                                </div>
                            </div>
                            <div class="product-pagination" v-if="productPage.total > 0">
                                <el-pagination
                                    background
                                    small
                                    layout="total, sizes, prev, pager, next, jumper"
                                    :current-page="productPage.page"
                                    :page-size="productPage.size"
                                    :page-sizes="[10, 20, 50, 100]"
                                    :total="productPage.total"
                                    @size-change="handleSizeChange"
                                    @current-change="handlePageChange"
                                />
                            </div>
                    </div>
                   </el-col>
              </el-row>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>
<script>
import CRUD, { presenter, form } from "@crud/crud";
import {productListPager} from "@/api/business/product";
import { getStatistics,updateProductStatus,batchUpdateInfo } from '@/api/business/product'
import OPTOperation from "@crud/OPT.operation";
import MyDialog from '@/components/my-dialog';
import ProductSpec from '@/views/business/components/productSpec.vue';
import productProperties from '@/views/business/components/productProperties.vue';
import  crudCategory  from "@/api/business";
import { getBusinessList, getStoreList } from "@/api/business/store";
import addGroupMenu from "../business/addGroupMenu";
const defaultForm = {
    id: null,
    name: "",
    sort: 99,
    description: "",
  };
export default {
  components: { OPTOperation,addGroupMenu,MyDialog,ProductSpec,productProperties },
  cruds() {
    return CRUD({
      title: "分组",
      url: "product_group/productGroupAll",
      crudMethod: { ...crudCategory },
    });
  },
  mixins: [presenter(), form(defaultForm)],
  data() {
    return {
      isActiveIndex:-1,  // 商品状态查询默认选中全部
      groupSelectedIndex:0, // 分组菜单默认选中第一个
      searchStatusList:[{isActive:-1,name:'全部'},{isActive:2,name:'已下架'},{isActive:3,name:'已售罄'}],
      productGroupList:[], // 获取分组数据
      groupItem:{},
      productCountObject:{},
      productList:[],
      productPage: { page: 1, size: 10, total: 0 }, // 商品分页
      filter: { businessId: "", storeId: "" }, // 平台端商家/门店筛选
      businessList: [],
      storeList: [],
      businessLoading: false,
      storeLoading: false,
      selectProductList:[],
      viewMode: 'table', // 展示方式：table（表格）、card（卡片）
      batchEditDialog:false, // 批量改分组
      batchEditType:"1",// 默认1 批量改分组
      title:'批量改分组', // 批量改分组
      editDialogWidth:'30%',
      batchForm:{
        groupId:'', // 分组ID
        description:'',
        packingPrice:"",
        unitInfo:{
            number:1,
            name:'克',
            values:["1","101"]
        },
        product_spea:[{weight:"",name:"",price:'',unitInfo:{number:1,values:['1','101'],name:'克'}}], // 批量改份量规格
        properties:[], // 产品售卖属性设置
      },
      batchRules: {
          groupId: [{ required: true, message: '请选择要移动到的分类。已经在当前分类下啦，不需要移动哦', trigger: "blur" }],
          packingPrice: [{ required: true, message: '不得为空，请输入', trigger: "blur" }],
          'unitInfo.number':   [{ required: true, message: '不得为空，请输入', trigger: "blur" }],
        },
    };
  },
  computed: {
    isPlatform() {
      const user = this.$store.getters.user;
      return !!user && Number(user.userType) === 1;
    },
    // 分组是门店维度的数据，平台端必须先锁定门店才能复用商家端的分组栏和操作
    canOperate() {
      return !this.isPlatform || !!this.filter.storeId;
    },
    // 跨门店总览才需要商家/门店归属列
    showScopeColumns() {
      return this.isPlatform && !this.filter.storeId;
    },
    // 选定门店后左侧分组栏已说明归属，分组列只在跨门店总览时展示
    showGroupColumn() {
      return this.isPlatform && !this.groupItem;
    },
  },
  mounted() {
        if (this.isPlatform) {
            this.searchBusinessList("");
        }
  },
  methods: {
      priceText(specs) {
        const list = specs || [];
        if (list.length === 0) {
          return "—";
        }
        const prices = list.map((t) => Number(t.price) || 0);
        if (list.length > 1 && prices.some((p) => p !== prices[0])) {
          return Math.min(...prices) + "~" + Math.max(...prices);
        }
        return prices[0];
      },
      packingText(specs) {
        const list = specs || [];
        if (list.length === 0) {
          return "—";
        }
        const prices = list.map((t) => Number(t.packingPrice) || 0);
        if (list.length > 1 && prices.some((p) => p !== prices[0])) {
          return Math.min(...prices) + "~" + Math.max(...prices);
        }
        return prices[0];
      },
      stockText(specs) {
        const list = specs || [];
        if (list.length === 0) {
          return 0;
        }
        return Math.max(...list.map((t) => Number(t.stock) || 0));
      },
      firstImage(row) {
        return ((row && row.imageUrl) || "").split(",")[0];
      },
      imageList(row) {
        return ((row && row.imageUrl) || "").split(",").filter(Boolean);
      },
      // 平台端商家远程搜索
      async searchBusinessList(keyword) {
        if (!this.isPlatform) {
          return;
        }
        this.businessLoading = true;
        try {
          const res = await getBusinessList({ page: 1, size: 20, title: keyword || "" });
          this.businessList = (res.result && res.result.content) || [];
        } finally {
          this.businessLoading = false;
        }
      },
      async onBusinessChange() {
        this.filter.storeId = "";
        this.storeList = [];
        if (this.filter.businessId) {
          this.storeLoading = true;
          try {
            const res = await getStoreList({ businessId: this.filter.businessId });
            this.storeList = res.result || [];
          } finally {
            this.storeLoading = false;
          }
        }
        this.refreshPlatformProducts();
      },
      onStoreChange() {
        this.refreshPlatformProducts();
      },
      refreshPlatformProducts() {
        this.groupSelectedIndex = 0;
        this.productPage.page = 1;
        // 分组是门店维度的数据，平台端要把选中的门店带给分组接口
        this.crud.query.storeId = this.filter.storeId || "";
        this.crud.query.groupId = "";
        // 走一次 crud 查询，分组接口回来后由 afterRefresh 串联商品列表
        this.crud.toQuery();
      },
      searchProducts() {
        this.productPage.page = 1;
        this.loadProducts();
      },
      handlePageChange(page) {
        this.productPage.page = page;
        this.loadProducts();
      },
      handleSizeChange(size) {
        this.productPage.size = size;
        this.productPage.page = 1;
        this.loadProducts();
      },
      // 两端统一按左侧选中的分组查询；平台端未选门店时分组列表为空，即查全平台商品
      loadProducts() {
        this.productListByGroupId(this.groupItem, this.crud.query.isActive);
      },
      // 表格刷新之后
      [CRUD.HOOK.afterRefresh](crud, form) {
        this.productGroupList = crud.data || [];
        this.groupItem = this.productGroupList[this.groupSelectedIndex];
        this.loadProducts();
        this.productCountList();
     },
     // 平台端没有默认门店，分组要挂到当前选中的门店上
     [CRUD.HOOK.beforeSubmit](crud) {
       if (this.isPlatform && this.filter.storeId) {
         crud.form.storeId = this.filter.storeId;
       }
     },
     // 保存分组之后
     [CRUD.HOOK.afterToAdd](crud, form) {
         this.groupSelectedIndex = crud.data.length;
     },
    async productListByGroupId(params,isActive){
        let pager = {
            order: "desc",
            page: this.productPage.page,
            size: this.productPage.size,
            sort: "id",
            productName: (this.crud.query.name || "").trim()
        }
        if(params){
            pager.groupId = params.id;
        }
        if(this.isPlatform){
            pager.businessId = this.filter.businessId || "";
            pager.storeId = this.filter.storeId || "";
        }
        let response = await productListPager({isActive, ...pager});
        const result = (response && response.result) || {};
        this.productList = result.content || [];
        this.productPage.total = result.totalElements || 0;
        // 左侧分组栏出现/消失会改变表格容器宽度，重新布局避免列宽错位
        this.$nextTick(() => {
            const table = this.$refs.table;
            table && table.doLayout && table.doLayout();
        });
    },
    async productCountList(){
        const query = {};
        if(this.isPlatform){
            if(this.filter.businessId){
                query.businessId = this.filter.businessId;
            }
            if(this.filter.storeId){
                query.storeId = this.filter.storeId;
            }
        }
        let data = await getStatistics(query);
        const result = (data && data.result) || {};
        this.productCountObject  = result;
        // 整合数据（添加count属性）
        this.searchStatusList.forEach((item, index) => {
            switch(index) {
                case 0:
                this.$set(item, 'count', result.productCount || 0);
                break
                case 1:
                this.$set(item, 'count', result.downActiveCount || 0);
                break
                case 2:
                this.$set(item, 'count', result.soldOutCount || 0);
                break
            }
        })
    },
    itemInActiveClick(item,index){
        this.isActiveIndex = item.isActive;
        this.groupSelectedIndex = 0;
        this.crud.query.isActive = item.isActive;
        this.crud.toQuery();
    },
    groupItemClick(index,dataItem){
        this.groupSelectedIndex = index;
        this.groupItem = dataItem;
        this.crud.query.groupId = this.groupItem.id;
        this.crud.refresh();
    },

    /***
     * 批量上下架
     */
    async updateProductStatus(params){
        const res = await updateProductStatus(params);
        if(res.result.success){
            this.$msg.alert(res.result.message,'success');
        }else{
            this.$msg.alert(res.result.message,'error');
        }
      
        this.crud.refresh();
        setTimeout(()=>{
            this.productCountList();
        },300)
    },

    /**
     * 
     * @param rows 批量更新产品信息
     */
    updateIsActive(row,isActive){
       if(row.length===0){
          this.$msg.alert('请选择商品','error');
          return false;
       }else{
        this.updateProductStatus(JSON.stringify({ids:row.map(t=>t.id),isActive}));
       }
    },

    /***
     * 勾选产品
     */
    changeTable(row){
      this.selectProductList=row;
    },
    /**
     * 处理商品选择
     */
    handleProductCheck(product){
      if(product.checked){
        this.selectProductList.push(product);
      }else{
        this.selectProductList = this.selectProductList.filter(item => item.id !== product.id);
      }
    },

    /**
     * 新建商品
     * @param command 
     */
    createProductCommand(command){
         if(command==1){
            this.$router.push({name:'productEdit',query:this.withStoreScope({groupId:this.groupItem && this.groupItem.id,mode:'create'})})
         }
    },
    /**
     * 平台端没有默认门店，商品编辑页的门店上下文靠路由参数传递
     */
    withStoreScope(query){
        if(this.isPlatform){
            return {...query, storeId: this.filter.storeId}
        }
        return query
    },
     /**
     * 编辑商品
     * @param command 
     */
    editProduct(row){
        if(row.id>0){
            this.$router.push({name:'productEdit',query:this.withStoreScope({id:row.id, groupId:this.groupItem && this.groupItem.id,mode: 'edit' })})
        }
    },
    toDelete(datas) {
      this.$msg.confirm(`确认删除选中的${datas.length}条数据?`, {
        ok: () => {
          this.crud.delAllLoading = true;
          this.crud.doDelete(datas);
        },
        cancel: () => {},
      });
    },
    remove(row) {
      this.$msg.confirm(`确认删除此条数据吗，删除后不可恢复`, {
        ok: () => {
          this.crud.delAllLoading = true;
          this.crud.doDelete(row);
        },
        cancel: () => {},
      });
    },

    /**
     * 批量修改分组
     */
    batchEditProduct(type,row){
        if(row.length===0){
          this.$msg.alert('请选择商品','error');
          return false;
       }
       switch(type)
          {
              case "1": // 批量改分组
                    this.editDialogWidth = '30%';
                    this.batchEditDialog = true;
                    this.batchEditType = "1";
                    this.title = '批量改分组';
              break;
              case "2": // 批量改描述
                    this.editDialogWidth = '30%';
                    this.batchForm.description = '';
                    this.batchEditDialog = true;
                    this.batchEditType = "2";
                    this.title = '批量改商品描述';
              break;
              case "3": // 改打包费
                    this.editDialogWidth = '30%';
                    this.batchForm.packingPrice = '';
                    this.batchEditDialog = true;
                    this.batchEditType = "3";
                    this.title = '批量改打包费';
                break;
                case "4": //批量改份量规格
                    this.editDialogWidth = '45%';
                    this.batchForm.product_spea = [{weight:"",name:"",price:'',unitInfo:{number:1,values:['1','101'],name:'克'}}];
                    this.batchEditDialog = true;
                    this.batchEditType = "4";
                    this.title = '批量改份量规格';
                break;   
                case "5": //批量改属性规格
                    this.editDialogWidth = '45%';
                    this.batchForm.properties = [{name:'',id:null,details:[{id:null,name:'',saleStatus:1}]}];
                    this.batchEditDialog = true;
                    this.batchEditType = "5";
                    this.title = '批量改属性规格';
                break;    
        }
    },

    /**
     * 批量改打包费、份量规格、属性规格、改加料规格、改描述
     * @param type 
     */
    handleMenuCommand(type){
        switch(type){
            case "2":
                // 批量改备注
               this.batchEditProduct("2",this.selectProductList);
            break;
            case "3":
                // 批量改打包费
               this.batchEditProduct("3",this.selectProductList);
            break;
            case "4":
                // 批量改份量规格
               this.batchEditProduct("4",this.selectProductList);               
            break;
            case "5":
                // 批量改属性规格
               this.batchEditProduct("5",this.selectProductList);               
            break;
        }
    },
    // 添加规格信息
    addSpec(){
       this.batchForm.product_spea.push({weight:"",name:"",price:'',unitInfo:{number:1,values:["1","101"],name:'克'},stock:10000})
    },
    /**
     * 
     * @param index 删除份量规格
     */
    deleteSpec(index){
        this.batchForm.product_spea.splice(index,1)
    },

    // 新增规格属性组
    addProperties(){
        this.batchForm.properties.push({name:'',id:null,details:[{id:null,name:'',saleStatus:1}]})
    },
   // 删除规格属性组
    deleteProperties(index){
       this.batchForm.properties.splice(index,1)
    },

    /**
     * 添加属性组选项
     * @param index 属性组索引
     */
    addPropertiesOption(index){
        this.batchForm.properties[index].details.push({id:null,name:'',saleStatus:1})
    },
    /**
     * 删除属性组选项
     * @param index 属性组索引
     * @param cIndex 属性组选项索引
     */
     deletePropertiesOption(index,cIndex){
        this.batchForm.properties[index].details.splice(cIndex, 1)
    },
    /**
     * 自动填充属性组信息
     * @param item 
     */
    autoAddProperties(item){
       this.batchForm.properties.push({
            id:item.id,
            name: item.name,
            details: item.details.map(detail => ({
                id:detail.id,    
                name: detail.name,
                saleStatus: detail.saleStatus
            }))
        });
    },
    /**
     * 批量改分组、描述
     */
    batchSubmit(batchForm){
        this.$refs[batchForm].validate((valid) =>   {
          if (valid) {
            let mergeObj = {...this.batchForm,type:this.batchEditType,productIds:this.selectProductList.map(t=>t.id)}
             batchUpdateInfo(JSON.stringify(mergeObj)).then(response => {
                 this.$msg.alert(response.message);
                 this.batchEditDialog = false;
                 this.crud.query.groupId = this.groupItem && this.groupItem.id;  
                 this.$refs.table && this.$refs.table.clearSelection();
                 this.crud.refresh();
              }).catch(error => {
                // 错误已在上层处理
            });
          } 
        });
    },
    /**
     * 取消批量设置
     * @param form 
     */
    resetForm(batchForm) {
        this.batchEditDialog = false;
    },
  },
};
</script>
<style class="less">
.el-form-item__label {
  text-align: right;
  vertical-align: middle;
  float: left;
  font-size: 14px;
  color: #606266;
  line-height: 40px;
  padding: 0 12px 0 0;
  box-sizing: border-box;
  font-weight: 500;
}

.product-search-col{display: flex;justify-content: space-between;align-items: center;flex-wrap: wrap;min-height: 36px;}

.platform-filter{display: flex;align-items: center;}

.platform-filter-tip{color: #909399;font-size: 12px;}

.product-pagination{display: flex;justify-content: flex-end;padding: 14px 16px;border-top: 1px solid #f2f3f5;}

.product-active{
    display: inline-block;
}
.product-active-item {
    padding: 6px 18px;
    position: relative;
    cursor: pointer;
    color: #606266;
    font-size: 14px;
    transition: color 0.2s;
}

.product-active-item:hover {
    color: #1a71ff;
}

.product-active-item .count-num {
    margin-left: 4px;
    padding: 0 7px;
    font-size: 12px;
    color: #909399;
    background: #f2f3f5;
    border-radius: 9px;
    line-height: 18px;
    display: inline-block;
}

.product-active-item.checked .count-num {
    color: #1a71ff;
    background: #eef4ff;
}

.product-active-item::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -5px;
  width: 24px;
  height: 2px;
  border-radius: 2px;
  background-color: #1a71ff;
  transform: translateX(-50%);
  opacity: 0;
  transition: opacity 0.2s;
}

/* 如果需要修改触发按钮的文字大小 */
.custom-dropdown .el-dropdown-link {
  font-size: 14px; /* 修改为你需要的大小 */
}
.custom-dropdown button:first-child{
    vertical-align: bottom;
}

/* 快速录菜按钮沿用淘宝闪购的橙色 */
.custom-dropdown .el-button--primary {
  background-color: #ff5000;
  border-color: #ff5000;
}
.custom-dropdown .el-button--primary:hover,
.custom-dropdown .el-button--primary:focus {
  background-color: #ff6a1f;
  border-color: #ff6a1f;
}

.product-active-item.checked::after {
  opacity: 1;
}
.product-active-item.checked{
  font-weight: 600;
  color: #1a71ff;
}
.el-icon-arrow-down {
    font-size: 14px;
}
 

.product-options {
    display: flex;
    align-items: flex-start;
    gap: 16px;
}

/* 左侧分组栏 */
.product-options .group-list {
    flex: 0 0 200px;
    min-width: 200px;
    padding: 8px;
    background-color: #fff;
    border: 1px solid #ebeef5;
    border-radius: 10px;
    cursor: default;
}

.product-options .group-list .add-product {
    padding: 6px 8px 10px;
    margin-bottom: 6px;
    border-bottom: 1px solid #f2f3f5;
}

.product-options .group-list .group-item {
    padding: 10px;
    margin-bottom: 2px;
    border-radius: 6px;
    position: relative;
    color: #606266;
    font-size: 13px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    transition: background-color 0.15s, color 0.15s;
}

.product-options .group-list .group-item:hover {
    background-color: #f5f7fa;
    color: #1a71ff;
}

.product-options .group-list .group-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding-right: 8px;
}

.product-options .group-list .group-count {
    color: #909399;
    font-size: 12px;
}

.group-list .group-item .el-icon-edit {
    display: none;
}

.group-list .group-item:hover .el-icon-edit {
    display: inline-block !important;
    color: #1a71ff !important;
    cursor: pointer;
    font-size: 13px;
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
}

.group-list .group-item:hover .group-count {
    visibility: hidden;
}

.product-options .group-list .el-badge.item {
    position: absolute;
    right: 28px;
    top: 50%;
    transform: translateY(-50%);
}

.product-options .group-list .group-item.checked {
    background-color: #eef4ff;
    color: #1a71ff;
    font-weight: 600;
}

/* 右侧表格面板 */
.product-options .table {
    flex: 1;
    min-width: 0;
    background: #fff;
    border: 1px solid #ebeef5;
    border-radius: 10px;
    overflow: hidden;
}

.product-options .table .el-table th {
    background-color: #fafafa !important;
    color: #909399;
    font-weight: 500;
    font-size: 13px;
    height: 44px;
    padding: 0;
}

.product-options .table .el-table th.is-leaf {
    border-bottom: 1px solid #f2f3f5;
}

.product-options .table .el-table td {
    padding: 14px 0;
    border-bottom: 1px solid #f2f3f5;
}

.product-options .table .el-table tr:last-child td {
    border-bottom: none;
}

.product-options .table .el-table::before {
    display: none;
}

.productTipInfo{
    margin: 0 12px 12px;
    padding: 10px 14px;
    border-radius: 8px;
    background-color: #f4f6f9;
    color: #606266;
    font-size: 13px;
}

/* 批量操作条 */
.product-options .table .batchAll {
    background-color: #fff;
    padding: 12px 16px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    border-bottom: 1px solid #f2f3f5;
}

.product-options .table .batchAll .batchAll-top,
.product-options .table .batchAll .batchAll-bottom {
    display: contents;
}

.product-options .table .batchAll .batchItem {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-wrap: wrap;
    margin-right: auto;
}

.product-options .table .batchAll .batch-item-home {
    color: #909399;
    font-size: 13px;
    margin-right: 6px;
}

.product-options .table .batchAll .batch-item-list {
    padding: 5px 10px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    color: #606266;
    transition: background-color 0.15s, color 0.15s;
}

.product-options .table .batchAll .batch-item-list:hover {
    color: #1a71ff;
    background: #f5f7fa;
}

.product-options .table .batchAll .batch-item-list.delActived:hover {
    color: #f56c6c;
    background: #fef0f0;
}

.batch-selected {
    color: #606266;
    font-size: 13px;
    margin: 0 6px;
}

.batch-selected b {
    color: #1a71ff;
    font-weight: 600;
}

.view-mode {
    margin-left: 12px;
    display: flex;
    align-items: center;
}

/* 商品单元格 */
.product-cell {
    display: flex;
    align-items: center;
}

.product-thumb {
    position: relative;
    flex: 0 0 auto;
}

.product-img {
    width: 56px;
    height: 56px;
    border-radius: 8px;
    display: block;
}

.thumb-empty {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    background: #fafafa;
    border: 1px dashed #dcdfe6;
    border-radius: 8px;
    color: #c0c4cc;
    font-size: 11px;
    box-sizing: border-box;
}

.thumb-empty i {
    font-size: 16px;
}

.off-shelf-tag {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 20px;
    line-height: 20px;
    text-align: center;
    font-size: 12px;
    color: #fff;
    background: rgba(0, 0, 0, 0.5);
    border-radius: 0 0 8px 8px;
}

.audit-tag {
    display: inline-block;
    align-self: flex-start;
    margin-top: 2px;
    padding: 0 6px;
    height: 18px;
    line-height: 18px;
    font-size: 12px;
    border-radius: 2px;
}

.audit-pending {
    color: #e6a23c;
    background: #fdf6ec;
}

.audit-rejected {
    color: #f56c6c;
    background: #fef0f0;
}

.product-meta {
    padding-left: 16px;
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.product-title {
    color: #303133;
    font-size: 14px;
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.product-sub {
    color: #909399;
    font-size: 12px;
    margin-top: 4px;
}

.row-action {
    margin-right: 16px;
    margin-top: 8px;
    font-size: 13px;
}

.product-options .table .no-product{
    display: flex;
    align-items: center;
    flex-direction: column;
    justify-content: center;
    position: relative;
}
.product-options .table .no-product .empty{
    background: url('~@/assets/images/noData.png') no-repeat center center;
    width:360px;
    height: 360px;
    background-size: 40%
}
.product-options .table .no-product .text{
    position:absolute;
    bottom: 80px;
    color:#333;
    text-align:center;
    font-size:14px;
}
.el-alert__icon.is-big{font-size: 16px;}
.el-alert.is-light .el-alert__closebtn{display: none;}

/* 商品卡片样式 */
.product-card-container {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    padding: 16px;
}

.product-card {
    width: 260px;
    background-color: #ffffff;
    border: 1px solid #ebeef5;
    border-radius: 12px;
    padding: 12px;
    position: relative;
    transition: box-shadow 0.2s ease;
}

.product-card:hover {
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.product-card-header {
    position: relative;
    margin-bottom: 10px;
}

.product-checkbox {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 10;
}

.product-status {
    position: absolute;
    top: 10px;
    right: 10px;
    background-color: rgba(0, 0, 0, 0.6);
    color: #ffffff;
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 10px;
}

.product-status.sold-out {
    background-color: #ff4d4f;
}

.product-image {
    width: 100%;
    height: 160px;
    margin-bottom: 12px;
    border-radius: 8px;
    overflow: hidden;
}

.product-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.product-image .el-image {
    display: block;
    width: 100%;
    height: 100%;
}

.product-image .thumb-empty {
    font-size: 13px;
}

.product-image .thumb-empty i {
    font-size: 28px;
}

.product-info {
    margin-bottom: 12px;
}

.product-name {
    font-size: 14px;
    font-weight: 500;
    color: #303133;
    margin-bottom: 6px;
    line-height: 20px;
    height: 40px;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

.product-sales {
    font-size: 12px;
    color: #909399;
    margin-bottom: 6px;
}

.product-price {
    font-size: 18px;
    font-weight: 600;
    color: #ff5000;
    margin-bottom: 4px;
}

.product-packing {
    font-size: 12px;
    color: #909399;
    margin-bottom: 4px;
}

.product-stock {
    font-size: 12px;
    color: #909399;
}

.product-actions {
    display: flex;
    gap: 8px;
    justify-content: space-between;
}

.product-actions .el-button {
    flex: 1;
}

/* 响应式调整 */
@media screen and (max-width: 1200px) {
    .product-card {
        width: calc(33.333% - 14px);
    }
}

@media screen and (max-width: 992px) {
    .product-card {
        width: calc(50% - 10px);
    }
}

@media screen and (max-width: 768px) {
    .product-card {
        width: 100%;
    }
}
</style>

  