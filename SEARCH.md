# 搜索收录与访问统计

[网站](https://galileointhesky.github.io/scene-atlas/) · [修改配置](https://github.com/galileointhesky/scene-atlas/edit/main/config/site.json) · [发布进度](https://github.com/galileointhesky/scene-atlas/actions/workflows/publish.yml)

四个字段都可以单独设置，暂时不用的保留空字符串。只填网站公开的编号和验证值，切勿提交密码、API 密钥或访问令牌。保存到 main 后等工作流完成，再回到对应平台验证。

## 查看网站访客和来源

1. 在 [Google Analytics](https://analytics.google.com/) 新建 GA4 媒体资源，创建网站数据流，地址填 `https://galileointhesky.github.io/scene-atlas/`。
2. 将数据流中以 `G-` 开头的衡量 ID 填入 `ga4MeasurementId` 并保存。发布完成后，在允许统计的浏览器中打开网站并选择「允许」，到「报告 → 实时」检查访问。
3. 在「流量获取」看来源和媒介，在「网页和屏幕」看浏览量和热门页面。查看 `scene_open` 事件了解图鉴弹窗打开情况，`resource_click` 记录场景专页的原项目、演示与下载入口点击。点击不代表下载完成。
4. 访客可以在页脚修改统计选择。此配置只统计同意并成功加载统计脚本的访问，拒绝、启用勿跟踪或离线访问均不计入。启用前的数据无法补录。

[GitHub Insights → Traffic](https://github.com/galileointhesky/scene-atlas/graphs/traffic) 展示仓库访问和克隆。请单独在 GA4 查看 GitHub Pages 站点的访问量。

## 查看搜索曝光、关键词和点击

在 [Google Search Console](https://search.google.com/search-console/) 添加「网址前缀」资源，使用包含结尾斜杠的 `https://galileointhesky.github.io/scene-atlas/`。选择 HTML 标记验证，将 meta 标签中 content 双引号内的值填入 `googleSiteVerification`。发布后点击「验证」，在「站点地图」提交 [sitemap.xml](https://galileointhesky.github.io/scene-atlas/sitemap.xml)，再用网址检查工具查看场景专页。在「效果」中查看展示、点击、搜索词和点击率。

[Bing 网站管理员](https://www.bing.com/webmasters/) 和 [百度搜索资源平台](https://ziyuan.baidu.com/) 对应 `bingSiteVerification` 和 `baiduSiteVerification`。使用各自平台提供的 HTML 验证值。部分平台可能要求域名控制权或不支持项目子目录。

## 发布机制

构建会导出在线版到 dist，主分支根目录的 index.html 保留单文件离线版。公开的场景与分类使用独立路径。每次发布更新站点地图和 [llms.txt](https://galileointhesky.github.io/scene-atlas/llms.txt)。工作流通过 IndexNow 通知支持该协议的搜索引擎哪些网页发生了变化。通知成功不保证收录、排名或 AI 引用。搜索引擎从域名根目录读取 robots.txt，项目子目录无法替整个 github.io 域名进行设置。

分享时优先使用场景专页，比如 [大连理工大学凌水校区](https://galileointhesky.github.io/scene-atlas/scenes/dut/)。如需确认 AI 工具带来的访问，可查看 GA4 流量获取中的来源域名。部分工具不发送来源，直接访问量不能用于推算引用次数。
