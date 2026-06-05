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

/** 创建食谱 */
export function createRecipe(data: Record<string, any>) {
  return callCloud('createRecipe', data);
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
