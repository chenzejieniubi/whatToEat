# 菜谱图片服务配置

## Cloudflare Workers AI

在微信云开发的 `api` 云函数环境变量中配置：

```text
RECIPE_AI_IMAGE_PROVIDER=cloudflare
CLOUDFLARE_ACCOUNT_ID=你的 Cloudflare 账号 ID
CLOUDFLARE_API_TOKEN=你的 Workers AI API Token
```

在 [Cloudflare 控制台](https://dash.cloudflare.com/)的 Workers AI 页面选择 Use REST API，复制账号 ID 并创建 Workers AI API Token，之后部署 `api` 云函数。自定义 Token 需要 Workers AI Read 和 Edit 权限。请将密钥保存在云函数环境变量，不要提交到代码仓库。

固定使用 `@cf/black-forest-labs/flux-1-schnell`。Workers AI 免费套餐每天提供共享的免费额度，超额后请求失败；付费套餐超额可能产生费用，详情见[定价](https://developers.cloudflare.com/workers-ai/platform/pricing/)。实际网络连通性、出图质量、中文文字及步骤排版效果需在部署后验证。

拍照生成菜谱功能使用相同的账号 ID 和 Token，调用 `@cf/qwen/qwen3.8-27b` 图片理解模型，共享 Workers AI 免费额度。照片会发送到 Cloudflare，识别内容是推测，保存前应由用户核对。云函数需要足够的超时时间，并需在部署后验证网络及模型访问权限。

## 硅基流动

在微信云开发的 `api` 云函数环境变量中配置，然后重新部署云函数。使用硅基流动的 Kolors 模型：

```text
RECIPE_AI_IMAGE_PROVIDER=siliconflow
SILICONFLOW_API_KEY=你的硅基流动 API Key
```

在[硅基流动控制台](https://cloud.siliconflow.cn/)注册账号、完成所需认证并创建 API Key。密钥保存在云函数环境变量中，不要提交到代码仓库。模型固定为 `Kwai-Kolors/Kolors`，不自动切换其他模型或服务商。

硅基流动[价格页](https://www.siliconflow.cn/pricing)当前将该模型标为免费，实际可用性、认证要求、限速和价格以平台为准。模型生成的图片默认带 AI 水印；画幅为 1024×1024，复杂步骤排版和中文字效果可能与豆包不同。平台图片链接有效期为一小时，云函数会下载并保存到云存储。

不设置 `RECIPE_AI_IMAGE_PROVIDER` 或设为 `doubao` 时，继续使用原有豆包配置。配置切换后不会自动回退到另一家，避免意外产生调用费用。
