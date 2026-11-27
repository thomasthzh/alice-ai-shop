# 天童爱丽丝AI的小店 · ArchiveDesign 旗舰独立站前端 (`alice-ai-shop`)

本项目深度借鉴 `https://idea.thomasthzh.top`（「08 成熟网站设计案例」、「07 UI与动效学习」及 `ArchiveDesign` 视觉工程规范），为 **天童爱丽丝AI的小店 (`https://wzyp.cn/shop/JIAJMX2L`)** 打造的零依赖旗舰级数字商品导览与收银门户。

## 核心设计亮点
1. **ArchiveDesign 纸墨双主题体系**：内置温润宣纸浅色（`#f4f3ef` + 4px 建筑网格线）与暗夜光环墨色（`#15171a`）12 阶语义对比度色板，切换过程开启 `is-theme-switching` 零闪烁保护。
2. **双视图自由切换（Bento 展柜 + 密集索引）**：既支持适合浏览的 4 列建筑感 Bento 卡片，也支持适合老客/代理急速横向比价的等宽数字密集索引表（`font-variant-numeric: tabular-nums`）。
3. **主从式右侧常驻收银试算抽屉（Gumroad / Polar.sh 范式）**：点击任意商品无需跳转丢失滚动位置，自动计算最优店铺满减券（满80减3 / 满500减15 / 满1000减30）与 3% 通道费，一键直达链动官方收银台自动提卡。
4. **动效克制与键盘无障碍**：遵循 `180ms` 平滑减速曲线，支持 `/` 或 `Ctrl+K` 瞬时聚焦搜索及 `prefers-reduced-motion` 降级保护。

## 本地预览与一行命令部署至 Cloudflare Pages
- **本地启动**：
  ```powershell
  python -m http.server 8788 --directory C:\Users\thoma\.gemini\antigravity\scratch\alice-ai-shop
  ```
- **部署至自定义域名（如 `shop.thomasthzh.top`）**：
  直接将本文件夹上传至 Cloudflare Pages（静态纯前端，无需构建命令，输出目录填 `/`），随后可在链动小铺后台 `店铺设置 -> 自定义链接` 绑定你的独立域名。
