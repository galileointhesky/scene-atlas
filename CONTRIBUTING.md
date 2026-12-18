# SceneAtlas V4 维护指南

## 推荐场景

1. 打开[网站投稿表单](https://galileointhesky.github.io/scene-atlas/#add)或 [GitHub 投稿模板](https://github.com/galileointhesky/scene-atlas/issues/new?template=scene.yml)。填好原项目、地点、作者、分类、许可、软件和简介。
2. 提交需要登录 GitHub。网站按钮会打开预填好的页面，点击 **Create** 后才会生成公开 Issue。不要填写密码、私密链接或临时签名。保留各个三级标题，选填项可留空。
3. 在「封面图片」下方可以粘贴一张有权展示的 JPG、PNG 或 WebP 图片，或使用公开的 GitHub 附件链接、raw.githubusercontent.com 图片直链。单张不超过 5 MB 和 2500 万像素，无图使用图鉴封面。模型文件留在作者的项目页。

## 审核与发布

仓库所有者在[待处理列表](https://github.com/galileointhesky/scene-atlas/issues)核对项目真实性、作者、许可和所有链接。确认无误后，给打开的 Issue 添加 **approved** 标签。在 [Actions](https://github.com/galileointhesky/scene-atlas/actions/workflows/publish.yml) 查看校验和上线结果。通过后可以手动关闭投稿。

- 只导入由仓库所有者加标签时审核的正文。重复项目地址、无效链接、被修改的待处理投稿或无效图片会中止导入。未发布的投稿修改好后，由所有者移除再加回标签即可重审。
- 已发布的条目按 Issue 编号去重。后续编辑 Issue、关闭 Issue 或移除标签都不会改变已发布内容。需要更正或下架时，在 main 修改 data/scenes.json 及相关图片，对应的预览卡片需要重新生成。
- 工作流在 main 保存数据、README、预览图和单文件 index.html，更新 gh-pages 并校验线上文件。两个分支采用非强制原子推送。若同时有提交导致分支冲突，请在 Actions 重跑失败的任务。手动 Run workflow 会从 main 重建并重新发布已入库数据，不会导入未经审核的 Issue。

## 本地维护

需要 Node.js 22.13 或更新版本。生成中文卡片时请安装 Noto Sans CJK 字体。

```sh
npm ci
npm run build
npm test
```

- 数据源是 data/scenes.json，原始预览图在 public/images。生成的 index.html 可直接离线打开。重新下载文件才能获取后续更新。
- scripts/readme.js 只更新 README 的 gallery 标记区。每类只显示前 6 张，排序字段为 galleryRank，值小的在前。新投稿优先，网站显示全部。完整来源见 assets/readme/sources.txt。
- 页面只在构建时读取数据。GitHub 写权限限于 Actions，网页本身不持有令牌。

[搜索收录与访问统计配置](./SEARCH.md)
