/**
 * 云数据库初始化 & 数据迁移脚本
 * 
 * 使用方法：
 * 1. 在微信开发者工具中打开项目
 * 2. 打开云开发控制台
 * 3. 创建以下集合：recipes, users, user_stats
 * 4. 在云开发控制台的"数据库"标签页中手动添加以下初始数据
 * 
 * 或者在云函数中运行此脚本（将此文件内容粘贴到临时云函数中执行）
 */

// ============ 集合权限配置 ============
// 在云开发控制台中，对每个集合设置权限：
// recipes: 所有用户可读，仅创建者可读写
// users: 仅创建者可读写
// user_stats: 仅创建者可读写

// ============ 初始食谱数据（可选） ============
// 以下数据可在云开发控制台手动添加，或通过云函数批量导入

const initialRecipes = [
  {
    title: "玉米排骨汤",
    category: "汤羹",
    image: "/static/recipes/hero-bowl.svg",
    desc: "清爽不油腻，适合一锅端上桌的家常晚餐。",
    ingredients: ["排骨", "玉米", "胡萝卜", "姜", "葱", "盐", "料酒"],
    steps: [
      "排骨焯水去血沫",
      "玉米切段，胡萝卜切块",
      "锅中加水，放入排骨、姜片、料酒",
      "大火烧开后转小火炖40分钟",
      "加入玉米和胡萝卜，继续炖20分钟",
      "加盐调味，撒葱花出锅"
    ],
    cookTime: "60分钟",
    difficulty: "简单",
    servings: 4,
    isPublic: true,
    collectCount: 0,
    favoriteCount: 0,
  },
  {
    title: "番茄炒蛋",
    category: "家常菜",
    image: "/static/recipes/tomato-egg.svg",
    desc: "经典家常菜，酸甜可口，老少皆宜。",
    ingredients: ["番茄", "鸡蛋", "葱", "盐", "糖", "油"],
    steps: [
      "番茄切块，鸡蛋打散",
      "锅中加油，倒入蛋液炒熟盛出",
      "锅中加油，放入番茄翻炒出汁",
      "加入炒好的鸡蛋，加盐和少许糖调味",
      "翻炒均匀，撒葱花出锅"
    ],
    cookTime: "15分钟",
    difficulty: "简单",
    servings: 2,
    isPublic: true,
    collectCount: 0,
    favoriteCount: 0,
  },
  {
    title: "红烧肉",
    category: "家常菜",
    image: "/static/recipes/hongshaorou.svg",
    desc: "肥而不腻，入口即化的经典红烧肉。",
    ingredients: ["五花肉", "冰糖", "生抽", "老抽", "料酒", "姜", "八角", "桂皮"],
    steps: [
      "五花肉切块，焯水去血沫",
      "锅中少油，放入冰糖小火炒糖色",
      "放入五花肉翻炒上色",
      "加入生抽、老抽、料酒、姜片、八角、桂皮",
      "加入热水没过肉，大火烧开转小火炖1小时",
      "大火收汁即可"
    ],
    cookTime: "80分钟",
    difficulty: "中等",
    servings: 4,
    isPublic: true,
    collectCount: 0,
    favoriteCount: 0,
  },
];

// ============ 数据库集合结构说明 ============
/*
recipes 集合字段：
{
  _id: string (自动生成)
  _openid: string (自动添加)
  title: string
  category: string
  image: string
  desc: string
  ingredients: string[]
  steps: string[]
  cookTime: string
  difficulty: string
  servings: number
  isPublic: boolean
  collectCount: number
  favoriteCount: number
  createdAt: date
}

users 集合字段：
{
  _id: string (自动生成)
  _openid: string (自动添加)
  nickname: string
  avatar: string
  createdAt: date
  lastLoginAt: date
}

user_stats 集合字段：
{
  _id: string (自动生成)
  _openid: string (自动添加)
  recipeCount: number
  favoriteCount: number
  viewCount: number
  daysCount: number
  lastCheckinDate: string
}
*/

module.exports = { initialRecipes };
