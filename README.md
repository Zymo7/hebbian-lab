# Hebbian Lab · 赫布学习研究档案

用于分享赫布学习研究中的仿真视频、实验观察和研究日志。纯 HTML、CSS、JavaScript，无需安装依赖、数据库或服务器。

## 阅读与本地预览

公开网址以 GitHub Pages 设置页显示的地址为准。仓库：<https://github.com/Zymo7/hebbian-lab>。

本地预览请运行 `node scripts/serve.mjs`，在浏览器访问 `http://127.0.0.1:4173`。按 Ctrl+C 停止服务。

## 更新网站

日常可在首页点击「上传视频」，或打开 `admin.html`，直接选择本地视频并填写标题、分类、简介、标签和详细说明。

首次使用需要创建 GitHub Fine-grained personal access token：Resource owner 选择 Zymo7，仅授权 `hebbian-lab` 仓库，Repository permissions 的 Contents 设置为 Read and write。管理页提供创建入口和逐步说明。令牌仅在当前页面内存中使用，不写入仓库、浏览器持久存储或视频信息。离开或刷新后需重新连接。

点击发布后，视频、自动封面和目录信息会一起提交到 `main`。网页统一读取 `data/videos.json`。请在最新线上目录的基础上更新，保留从网页发布的记录。遇到并发更新时，页面会提示重试。

上传页目前支持 MP4 / WebM，每段最多 50 MiB，推荐 H.264 MP4。文件会公开发布。上传完成表示已保存到仓库，GitHub Pages 通常需要几分钟更新网页。更大视频可使用视频平台外链方式维护。

也可手动编辑 `data/videos.json`，提交到 GitHub 的 `main` 分支后自动发布。

### 删除已发布的视频

打开视频详情的「删除此视频…」，或在管理页选择「管理视频」。连接同一个 GitHub 令牌后，点击目标视频的「删除」并确认。条目和它单独使用的仓库文件从当前版本移除，第三方平台文件保存在原平台。删除在 Git 提交历史中可恢复，公开网页通常几分钟内更新。

### 添加仿真视频

1. 将视频放到 `videos/` 文件夹，例如 `videos/experiment-01.mp4`。推荐兼容性好的 H.264 编码 MP4。文件名使用英文、数字和短横线。
2. 在 `data/videos.json` 数组中加入下面的对象。
3. 根据实验填写标题、日期、说明、参数；没有的字段可删去。`id` 在所有视频中须唯一。

```json
[
  {
    "id": "experiment-01",
    "title": "填写你的实验标题",
    "date": "2026-11-16",
    "src": "./videos/experiment-01.mp4",
    "poster": "./assets/video-posters/experiment-01.jpg",
    "duration": "00:30",
    "tags": ["赫布学习", "仿真"],
    "description": "填写本次仿真的研究问题和简要观察。",
    "parameters": [
      { "label": "学习率", "value": "填写实际值" },
      { "label": "仿真时长", "value": "填写实际值" }
    ],
    "paragraphs": ["实验设置与观察的详细说明。"],
    "resources": [
      { "label": "实验代码", "url": "https://github.com/你的账号/你的代码仓库" }
    ]
  }
]
```

视频也可以托管在 B 站或其他平台：将 `src` 改为 `url: "https://www.bilibili.com/video/实际视频编号/"`。网站会提供跳转观看按钮，不会假装站内播放。在线 MP4 直链可以直接填写到 `src`。

GitHub 会阻止超过 100 MiB 的单个普通 Git 文件，网页上传上限为 25 MiB。大视频建议放在视频平台，然后添加 `url`；不建议把 Git LFS 当作 Pages 视频托管方案。GitHub Pages 站点发布大小上限为 1 GB。

### 添加研究日志

在首页「研究进行时」点击「新建研究记录」，用与视频上传相同的 GitHub 令牌连接档案，再填写标题、研究日期、分类、摘要和正文。发布后，条目写入 `data/notes.json`，并按研究日期显示在首页日志中。发布完成后可复制条目的独立链接。

也可以手动编辑 `content.js`。请保留线上 `data/notes.json`，其中包含通过网页创建的研究记录。

在 `notes` 数组开头添加：

```js
{
  id: "note-02",
  title: "填写日志标题",
  date: "2026-11-17",
  category: "实验观察",
  summary: "列表里显示的一句话摘要。",
  paragraphs: [
    "第一段正文。",
    "第二段正文。"
  ],
  resources: [
    { label: "相关资料", url: "https://example.com" }
  ]
}
```

视频与日志均按日期从新到旧自动排序。日志和视频可通过详情页地址栏的 `#note/某个id`、`#video/某个id` 链接分享。内容使用纯文本，不需要写 HTML。补充内容时也请修改顶部 `updated` 日期。

## GitHub Pages 发布

本项目使用最简单的分支发布方式：仓库 **Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save**。

`.nojekyll` 表示直接发布静态文件，无需构建。网站路径均为相对路径，兼容 `https://用户名.github.io/仓库名/`。

本网站是公开阅读档案。管理页通过 GitHub API 将视频及目录写入仓库，发布权限由 GitHub 校验；访客可以阅读，只有持有仓库写入权限的用户能上传。本站没有独立账号服务器。

## 文件说明

- `index.html`：页面结构。
- `styles.css`：响应式样式。
- `data/videos.json`：公开视频目录。
- `content.js`：基础日志和简介。
- `app.js`：视频筛选、详情阅读与播放。
- `assets/`：概念插图、站点图标与后续封面。
- `videos/`：短视频文件。
- `scripts/check.mjs`：内容和本地引用检查，运行 `node scripts/check.mjs`。
- `scripts/serve.mjs`：本地预览。

## 官方参考

- [GitHub Pages 发布设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [GitHub 大文件说明](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)
- [GitHub Pages 限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
