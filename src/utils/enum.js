
// 公告审核状态
const noticeStatus = {
  '0': '未提交',
  '1': '待审核',
  '2': '审核不通过',
  '3': '已发布' //  已发布、已审核
}

// 公告类型
const noticeTypeList = [
  { id: 1, name: '公司制度' },
  { id: 2, name: '公司新规定' },
  { id: 3, name: '员工奖惩' }
]


/***
 * 门店状态（对应后端 StoreStatusEnum：0-6）
 */
const storeStatus = {
    0: '已下线',
    1: '审核中',
    2: '审核通过',
    3: '营业中',
    4: '暂停营业',
    5: '永久封禁',
    6: '审核驳回'
}

/***
 * 员工状态
 */
const employeeStatus = {
    1:'正常',
    2:'禁用',
}

/***
 * 角色类型
 */
const roleTypeEnum = {
    0:'系统角色',
    1:'商家角色',
    2:'员工角色',
}

/**
 * 角色类型颜色
 */
const roleTypeEnumColor = {
    0:'#E6A23C',
    1:'#F56C6C',
    2:'#409EFF',
}


/***
 * 动态属性类型
 */
const attributeTypeEnum = {
    1:'文本',
    2:'级联',
    3:'下拉',
    4:'多选',
}

/**
 * 动态属性类型颜色
 */
const attributeTypeColor = {
    1:'',
    2:'success',
    3:'danger',
    4:'warning',
}


/***
 * 模块表：菜单类型
 */
const moduleMenuTypeEnum={
    1:'按钮',
    2:'菜单',
    3:'目录',
    4:'接口'
}

/***
 * 模块表：菜单类型 颜色
 */
const moduleMenuTypeEnumColor={
    1:'#E6A23C',
    2:'#F56C6C',
    3:'#409EFF',
    4:'#909399',
}
export default {
  noticeStatus,
  noticeTypeList,
  storeStatus,
  employeeStatus,
  roleTypeEnum,
  roleTypeEnumColor,
  moduleMenuTypeEnum,
  moduleMenuTypeEnumColor,
  attributeTypeEnum,
  attributeTypeColor,
}
