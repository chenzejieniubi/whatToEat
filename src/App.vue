<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";

onLaunch(() => {
  // #ifdef MP-WEIXIN
  // 初始化微信云开发
  wx.cloud.init({
    env: "cloudbase-d5gqx48oa3901eafe", // 云开发环境ID
    traceUser: true,
  });
  console.log("云开发初始化完成");
  // #endif
  console.log("App Launch");
});

onShow(() => {
  console.log("App Show");
});

onHide(() => {
  console.log("App Hide");
});
</script>
<style></style>
