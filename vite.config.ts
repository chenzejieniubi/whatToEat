import { defineConfig } from "vite";
import uni from "@dcloudio/vite-plugin-uni";
import { resolve } from "path";
import fs from "fs";

// 自动复制 cloudfunctions 到编译输出目录
function copyCloudFunctions(): import("vite").Plugin {
  return {
    name: "copy-cloudfunctions",
    writeBundle() {
      const src = resolve(__dirname, "cloudfunctions");
      // 遍历 dist 目录找到输出路径
      const distBase = resolve(__dirname, "dist");
      for (const env of ["dev", "build"]) {
        const dst = resolve(distBase, env, "mp-weixin", "cloudfunctions");
        const targetDir = resolve(distBase, env, "mp-weixin");
        if (fs.existsSync(targetDir)) {
          copyDir(src, dst);
        }
      }
    },
  };
}

function copyDir(src: string, dst: string) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const item of fs.readdirSync(src)) {
    const s = resolve(src, item);
    const d = resolve(dst, item);
    if (fs.statSync(s).isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni(), copyCloudFunctions()],
});
 