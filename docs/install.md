# VÉIL. V0.2 私人部署和 iPhone 安装

## 发布者操作

### 已有可用的 HTTPS 静态站

1. 下载并解压 `VEIL-V0.2-static.zip`；包根目录应直接出现 `index.html`、`sw.js`、`manifest.webmanifest`、`assets/` 和 `vendor/`。完整源码 ZIP 另作留档。
2. 在有权限的站点建立固定的 `/veil/` 目录，把静态包根目录的全部文件一同上传到该目录。也可将整个包部署到独立子域名的根目录。采用同一个正式入口，便于后续更新和草稿隔离。
3. 将首页配置为 `index.html`，启用可信 HTTPS 证书。保持 JS 模块 MIME 为 `text/javascript` 或 `application/javascript`，Service Worker 直接返回 200。不要将 `sw.js` 或模型路径重定向至托管登录、验证码或统一的 HTML 回退。全部模型和字体沿用 ZIP 中的位置。
4. 用未登录托管平台的浏览器打开正式网址。若有解压后的源码和 Node.js，可再运行 `node scripts/verify-static.mjs https://你的域名/veil/`。它核对实际下载的内容和 VÉIL. 静态文件字节、JS MIME、Service Worker 路径以及免鉴权访问。它只能验证运行检查时所在网络的可达性。

### 腾讯 EdgeOne Makers 免费版

仅在发布者和域名已获授权、费用条件已确认时进行。具体规则见 [托管评估](private-deployment.md)。

1. 由符合条件的管理者登录腾讯云中国站的 Makers / Pages 控制台，创建项目后选「直接上传」。将静态 ZIP 上传。无需 Git 仓库、命令行插件、构建步骤、函数或数据库。
2. 域名已备案且适用大陆接入时，选包含中国大陆的加速区域。已有自定义域名若使用中国大陆境外区域，按该区域规则设置，并对实际大陆网络单独验收。
3. 在「域名管理」添加有权使用的正式域名，按控制台提示设置 DNS（通常是它给出的 CNAME 记录）并启用平台免费证书。若无法完成域名、备案、实名或费用确认，在此暂停。等域名和 HTTPS 证书变为可用后，用该域名做正式验收。平台默认测试链接有期限及访问规则。 [腾讯直接上传](https://pages.edgeone.ai/zh/document/direct-upload) · [腾讯自定义域名](https://pages.edgeone.ai/zh/document/custom-domain)

这条路线只分发静态文件。发布成功后，朋友使用软件无需托管账号或发布者的电脑在线。普通静态网址可以被转发，收到它的人能获取应用静态文件；不会因此取得他人的照片或草稿。

### 无域名的免费候选试用

如果已获授权使用合规的 GitHub 账号和公开仓库，可以把静态包解压出的文件放到发布分支根目录，放一个空的 `.nojekyll` 文件禁用构建。在仓库 Settings → Pages 选择 “Deploy from a branch” 和对应分支的根目录，启用 HTTPS。使用平台给出的 `github.io` 项目地址验收。仅在目标大陆运营商和目标 iPhone 实际通过后，才考虑采用该地址。此操作会公开发布静态文件，启动发布需用户确认。 [GitHub 发布配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [GitHub HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)

## iPhone 用户操作

1. 第一次保持联网，在 iPhone 的 **Safari** 地址栏打开发布者给出的正式 HTTPS 网址。若从聊天应用内置网页打开，用菜单转到 Safari。发布者在大陆验收时，请关掉加速器，分别用目标蜂窝网络和常用 Wi-Fi 测试。
2. 打开 Safari 的分享菜单。若当前界面把分享放在「更多」菜单，先打开「更多」。选择「添加到主屏幕」，保留「作为网页 App 打开」（系统提供时），点「添加」。
3. 回到主屏幕，点 VÉIL. 图标。打开「设置」，等到显示「离线缓存已就绪」。首次照片测试使用已经在这部手机上的图片；仅存在 iCloud 的原片要先下载到手机。
4. 开启飞行模式，确认 Wi-Fi 也已关闭。从应用切换器关闭 VÉIL.，再点主屏幕图标启动。从「导入照片」选一张本地照片，验证打开编辑、使用滤镜或人像、保存草稿以及导出 JPG 或 PNG。通过首页「最近编辑」再次打开草稿。
5. 在系统分享中选择可用的「存储图像」或「存储到文件」。通过文件下载的照片可稍后在本机打开保存。测试完成后可恢复网络，把同一正式网址发给朋友，让他们在各自设备重复安装和验收。 [Apple 主屏幕安装](https://support.apple.com/zh-cn/guide/iphone/iphea86e5236/ios)

用正式地址首次安装、更新以及清理缓存后的恢复需要联网。保持同一站点源可继续读本地草稿。如果曾在不同域名做测试，建议先从旧设备及旧址导出要保留的作品。站点存储由 Safari 管理，重要作品应额外保存；系统存储回收、清除网站数据、卸载或换手机时，草稿和缓存可能丢失。 [WebKit 存储策略](https://webkit.org/blog/14403/updates-to-storage-policy/)

## 更新和维护

1. 留存上一版完整源码和静态包，核对新包校验和。版号更新时维护 Service Worker 的缓存标识与清单，用新静态包整体发布到原来入口。
2. 更新后让 HTML、Service Worker 及同名改动资源及时重新验证，按主机提供的机制刷新旧边缘缓存。用免登录浏览器或预检脚本核对正式返回的文件与新包一致。
3. 使用者联网打开一次，保存草稿，关闭所有旧的应用窗口及相关 Safari 页面，再从主屏幕重新打开。若页面仍显示旧版本，先保存工作，然后联网打开正式站点同目录下的 `update.html`，选择「重新准备离线资源」，关闭打开的页面后再从原入口打开。这个维护入口只解除 Service Worker 注册，应用的 IndexedDB 草稿保持在现有站点源。
4. 每次发布后在正式域名重复一次大陆网络直连和 iPhone 飞行模式测试。保留原地址以免切换到新的站点存储。回滚时完整发布旧版资产，并确保缓存标识与数据格式兼容。

[费用、年龄与备案条件](private-deployment.md) · [测试范围](test-report.md)
