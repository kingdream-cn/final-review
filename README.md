# 期末五科复习总站（final-review）

在线访问地址：<https://kingdream-cn.github.io/final-review/>

## 包含课程

| 课程 | 路径 | 当前说明 |
| :--- | :--- | :--- |
| 通信原理 | `./courses/tongxin/index.html` | 507 题 · 10 章重点笔记 · 计算与设计大题 |
| 高频电子线路 | `./courses/gaopin/index.html` | 325 客观题 · 42 简答 · 考纲与电路图解 |
| 计算机网络 | `./courses/jiwang/study.html` / `quiz.html` | 图解复习室 + 独立 389 题刷题页 |
| 习概 | `./courses/xigai/index.html` | 18 章 · 227 客观题 + 6 论述 + 模拟卷 |
| 毛概 | `./courses/maogai/index.html` | 2023 版 · 440 道单选/多选/判断 |

## 后续优化任意单科网页后的 3 种更新方式

不管你在哪个课程里优化了网页（改题库、调样式、加图片/JS），都可以用下面任一方式同步到总站线上网址：

### 方式 1：一行命令手动更新（最推荐）

```bash
cd review-hub && ./deploy.sh
```

### 方式 2：边改边自动同步推送

优化网页前另开一个终端挂着监听脚本，保存后自动防抖并推送（按 `Ctrl+C` 停止）：

```bash
python3 review-hub/watch.py
```

### 方式 3：回到对话让我帮你同步

直接说「同步一下总站」，我会帮你执行同步并推送上线。

脚本会自动：
1. 调用 `sync.py` 完整同步五科最新纯静态前端资源（自动忽略 PDF/PPT/Word/ZIP/Python/Shell 等非前端文件）；
2. 在各科副本页面中非侵入注入「🏠 总站」悬浮返回按钮；
3. 更新 `courses/status.js`；
4. 提交并推送到 `main` 分支，约 30~60 秒后线上刷新。

## 跨设备迁移进度

由于站点为纯静态零后端架构，刷题进度保存在当前浏览器的 `localStorage`。在总站首页顶部点击 **「导出进度」** 生成 JSON 文件，到另一台设备（如手机 / 平板）打开总站后点击 **「导入进度」** 即可一键迁移全部五科记录。
