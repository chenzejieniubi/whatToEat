/**
 * 云函数调用封装
 * 替代 uni.request，统一调用云函数 api
 */

interface CloudResult {
  code: number;
  data?: any;
  msg?: string;
}

/** 调用云函数 */
export async function callCloud(action: string, params: Record<string, any> = {}): Promise<CloudResult> {
  return new Promise((resolve, reject) => {
    uni.showLoading({ title: '加载中...', mask: true });

    wx.cloud.callFunction({
      name: 'api',
      data: { action, ...params },
      success: (res: any) => {
        uni.hideLoading();
        const result = res.result as CloudResult;
        console.log('czj返回的食谱数据是', result);
        if (result.code === 0) {
          resolve(result);
        } else {
          console.error(`云函数 ${action} 失败:`, result.msg);
          resolve(result);
        }
      },
      fail: (err: any) => {
        uni.hideLoading();
        console.error(`云函数 ${action} 调用错误:`, err);
        uni.showToast({ title: '网络错误', icon: 'none' });
        reject(err);
      },
    });
  });
}

/** 获取食谱列表 */
export function getRecipes(params?: { source?: string; category?: string; keyword?: string }) {
  return callCloud('getRecipes', params || {});
}

/** 获取食谱详情 */
export function getRecipeDetail(id: string) {
  return callCloud('getRecipeDetail', { id });
}

/** 获取公区菜谱评论 */
export function getRecipeComments(recipeId: string) {
  return callCloud('getRecipeComments', { recipeId });
}

/** 发布公区菜谱评论 */
export function addRecipeComment(recipeId: string, content: string, image = '') {
  return callCloud('addRecipeComment', { recipeId, content, image });
}

/** 根据菜谱步骤生成 AI 菜谱图 */
export function generateRecipeImage(recipeId: string, userPrompt = '') {
  return callCloud('generateRecipeImage', { recipeId, userPrompt });
}

/** 创建食谱 */
export function createRecipe(data: Record<string, any>) {
  console.log('czj准备创建食谱，数据是', data);
  return callCloud('createRecipe', data);
}

/** 更新食谱 */
export function updateRecipe(data: Record<string, any>) {
  return callCloud('updateRecipe', data);
}

/** 分享自己的食谱到推荐审核 */
export function shareRecipeToRecommend(recipeId: string) {
  return callCloud('shareRecipeToRecommend', { recipeId });
}

/** 删除食谱 */
export function deleteRecipe(recipeId: string) {
  return callCloud('deleteRecipe', { recipeId });
}

/** 登录 */
export function cloudLogin(params?: { nickname?: string; avatar?: string }) {
  return callCloud('login', params || {});
}

/** 获取用户资料 */
export function getUserProfile() {
  return callCloud('getUserProfile');
}

/** 签到 */
export function checkin() {
  return callCloud('checkin');
}

/** 检查是否管理员 */
export function checkAdmin() {
  return callCloud('checkAdmin');
}

/** 获取用户列表（管理员） */
export function getUsers() {
  return callCloud('getUsers');
}

/** 设置用户角色（管理员） */
export function setUserRole(userId: string, newRole: string) {
  return callCloud('setUserRole', { userId, newRole });
}

/** 获取待审核食谱列表 */
export function getPendingRecipes() {
  return callCloud('getPendingRecipes');
}

/** 审核通过食谱 */
export function approveRecipe(recipeId: string) {
  return callCloud('approveRecipe', { recipeId });
}

/** 拒绝食谱推荐 */
export function rejectRecipe(recipeId: string) {
  return callCloud('rejectRecipe', { recipeId });
}
