# VÉIL. V0.2 用 iPhone 部署到 GitHub Pages

**技术可行。** GitHub Pages 提供免费 GitHub 子域名与 HTTPS，适合试用这份静态 PWA。发布者需要一个符合 GitHub 条款的账号，使用者打开网址无需 GitHub、ChatGPT 或 VÉIL. 账号。正式项目尚未发布，目标大陆网络、iPhone Safari 主屏幕及完整飞行模式流程待实测。 [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [GitHub 账号条款](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)

## 大小、HTTPS 和离线

| 检查项 | 结果 |
| --- | --- |
| 上传包 | `VEIL-V0.2-static.zip` 为 742,685 字节，约 **725 KiB**。含 33 个文件，解压后约 **1.85 MiB**。 |
| 本地识别权重 | TinyFaceDetector 和 68 点关键点模型的两个权重文件及两个清单合计 278,570 字节，约 **272 KiB**。包含 Face API 推理引擎后约 **1.54 MiB**。推理引擎是包内最大文件，约 **1.27 MiB**。 |
| PWA 缓存 | Service Worker 首次安装预缓存 **25 个 URL**，其中首页目录和 `index.html` 是两个缓存条目。按原始响应字节约 **1.82 MiB**，浏览器元数据和草稿另计。模型随同缓存，照片和草稿存于本机。 |
| HTTPS | 推荐用 GitHub 分配的 `https://你的用户名.github.io/veil/`。此地址无需自购域名或证书。实际在 GitHub Pages 的公开示例 HTTPS 路径检查了 `.mjs` 响应，返回 `text/javascript`。发布后仍应核对 VÉIL. 自己的地址。 |
| 子路径 | PWA 的脚本、字体、模型、图标、启动路径和 Service Worker 范围均以应用目录为准。独立静态站已经在 `/veil/` 运行并通过 Linux WebKit 与 Chromium 断开源站的编辑、读模型、草稿恢复和 JPEG／PNG 导出测试。 |
| 免费范围 | GitHub Free 的公开仓库可用 Pages。网页单文件上传上限 **25 MiB**，每次最多 **100 个文件**。发布站点上限 **1 GB**，流量软上限 **100 GB/月**，部署超时 **10 分钟**。Pages 的每小时 10 次软构建限制对自定义 Actions 工作流不适用。这里使用标准 Linux runner，公开仓库的标准 Actions 运行免费。 |

[Pages 限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) · [网页上传限制](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository) · [GitHub Actions 费用](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [Pages HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https) · [VÉIL. 测试报告](test-report.md)

## 会公开什么

免费方案用公开仓库。仓库公开你提交的静态 ZIP 和工作流，网站公开 ZIP 解出的 HTML、CSS、JavaScript、字体、图标及人像模型等发布文件。前端脚本即使在浏览器里也可以查看或下载。完整源码备份中的项目文档、测试和其他工程文件可以继续单独保存。照片、草稿和导出图留在手机，发布仓库里只放部署用的文件。GitHub 网址可转发，知道网址的人可以打开。 [GitHub Pages 可用性](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 仅用 iPhone 发布

开始前先确认愿意公开静态发布文件，并准备好自己已有的 GitHub 账号。以下步骤使用 Safari、iPhone 自带「文件」和 GitHub 网页。GitHub 条款要求用户至少 13 岁，并遵照居住地区更高的最低年龄要求。 [GitHub 账号资格](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#b-account-terms)

1. **保存 ZIP。** 下载 `VEIL-V0.2-static.zip` 到「文件」App 的「下载项」或「我的 iPhone」。保留文件名，不用解压。如果浏览器另加了编号，用「文件」长按后重命名为 `VEIL-V0.2-static.zip`。工作流会在 GitHub 上解压，省去手机逐个上传嵌套文件夹。
2. **在 Safari 打开 GitHub。** 登录自己的账号。若移动版找不到某个按钮，在 Safari 的页面菜单或「更多」里选择「请求桌面网站」。在 GitHub 打开 `github.com/new`。把仓库命名为 `veil`，选择 **Public**，勾选添加 README 以创建默认分支，核对后点 **Create repository**。 [创建 GitHub 仓库](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository)
3. **上传一个 ZIP。** 在仓库的 **Code** 页，选 **Add file → Upload files**。点选择文件，选「浏览」，找到刚下载的静态 ZIP。确认文件名及仓库的公开状态后，点 **Commit changes**，提交到默认分支。 [网页上传文件](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
4. **选择发布方式。** 打开仓库 **Settings → Pages**，在 **Build and deployment → Source** 选择 **GitHub Actions**。如果网页出现推荐模板，可以回到 **Code** 进行下一步。 [Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
5. **创建工作流。** 回到 **Code → Add file → Create new file**。文件名输入 `.github/workflows/pages.yml`，两个 `/` 会用于建立目录。在内容区粘贴下方代码块中的完整内容，点 **Commit changes**，直接提交到默认分支。 [在网页创建文件及目录](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)

```yaml
name: Publish VEIL
on:
  workflow_dispatch:

concurrency:
  group: github-pages
  cancel-in-progress: false

jobs:
  package:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v6
        with:
          persist-credentials: false
      - name: Extract and check the static release
        shell: bash
        run: |
          unzip -q VEIL-V0.2-static.zip -d _site
          test -s _site/index.html
          test -s _site/sw.js
          test -s _site/manifest.webmanifest
      - uses: actions/upload-pages-artifact@v4
        with:
          path: _site

  deploy:
    needs: package
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.publish.outputs.page_url }}
    steps:
      - id: publish
        uses: actions/deploy-pages@v5
```

6. **手动发布。** 在仓库 **Actions** 页选 **Publish VEIL → Run workflow**，从下拉框选默认分支，再点确认运行的绿色按钮。等 **package** 和 **deploy** 两个步骤变绿。工作流需要你主动运行，后续仅上传文件不会自动发版。 [手动运行工作流](https://docs.github.com/en/actions/managing-workflow-runs/manually-running-a-workflow) · [GitHub Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
7. **复制正式入口。** 回到 **Settings → Pages**，点 **Visit site** 或复制网站地址。通常是 `https://你的用户名.github.io/veil/`，以 GitHub 显示为准。保留结尾 `/veil/`，在可用时勾选 **Enforce HTTPS**。分享这个项目网址。 [Pages HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)

如果第 6 步看不到 **Run workflow**，检查工作流是否确实提交到仓库的默认分支，文件路径是否为 `.github/workflows/pages.yml`。若部署动作提示 Pages 未开启，回到 **Settings → Pages** 检查来源是否选择了 **GitHub Actions**。若页面成功但应用报错，先检查网址末尾的项目路径，再用 **Actions** 中的失败日志定位环节。

## 大陆连通和飞行模式验收

1. 关闭加速器。在大陆手机上分别用蜂窝网络与 Wi-Fi，通过 Safari 看正式地址能否初次加载。测试第二种网络时可使用新的无痕页面，避免把已经缓存的首页误认为直连成功。如有需要，可直接加载同目录的 `sw.js?probe=wifi` 作为额外联网检查。
2. 在普通 Safari 标签页打开正式地址，点分享菜单中的「添加到主屏幕」。如有「作为网页 App 打开」，保持开启。回到主屏幕点 VÉIL.，在应用的「设置」等到显示「离线缓存已就绪」。 [Apple 主屏幕网页 App](https://support.apple.com/zh-cn/guide/iphone/iphea86e5236/ios)
3. 选好一张已下载到手机的照片。开启飞行模式并确认 Wi-Fi 关闭，在应用切换器退出 VÉIL. 后从主屏幕重开。完成导入、滤镜或人像、保存草稿、重新打开草稿以及 JPEG／PNG 导出。在「文件」或系统相册检查实际导出的图片。
4. 记录运营商、网络类型、iOS 版本和失败步骤。正式链接未通过大陆直连验收时，再根据 [托管评估](private-deployment.md) 比较腾讯或阿里方案。

## 更新

保留 README、工作流及原仓库名。用新版本的静态部署包替换仓库中同名的 `VEIL-V0.2-static.zip`，再手动运行 **Publish VEIL**。用新 ZIP 前核对该版本已更新 Service Worker 缓存标识。安装者联网打开一次，关闭旧窗口，再从主屏幕重开。原草稿存于原站点源。迁到新的域名时，要保留的作品可先从旧地址导出。 [独立安装及更新说明](install.md)
