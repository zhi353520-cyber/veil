# veil
VÉIL. Private Photo Studio

## V0.4.2 CREATIVE STUDIO 验收候选

Beauty in subtlety. 美，藏于细微之处。

VÉIL. 是以 iPhone 为优先的离线影像工作室。导入原片、编辑、拼贴、识别人像和导出均在浏览器内完成。正式静态站点可直接访问，应用无需注册登录、后端、CDN 资源、广告或统计 SDK。

## 本地运行

在解压后的 `veil` 目录使用 Python 3 和 Node.js：

```sh
npm start
```

在同一台电脑访问 `http://localhost:3000/`。也可直接使用 `python3 -m http.server 3000 --bind 127.0.0.1 --directory app`，应用无需 npm 安装或构建。iPhone 首次安装需要其能访问的 HTTPS 静态站。独立部署时将 `app/` 内的全部文件部署在同一站点与路径下。

- [使用说明及功能清单](docs/usage.md)
- [V0.4.2 CREATIVE STUDIO 验收报告](docs/v0.4.2-studio-review.md)
- [V0.4 第二轮专项优化报告](docs/v0.4-round2.md)
- [V0.4 第一轮验收报告与发布方案](docs/v0.4-acceptance.md)
- [V0.4 本地主体分割验证](docs/v0.4-segmentation-evaluation.md)
- [V0.3 开发与发布评审](docs/v0.3-development-report.md)
- [V0.3 测试报告](docs/test-report-v0.3.md)
- [V0.2 测试基线](docs/test-report.md)
- [TRUE MIRROR 算法、校准文件和采集要求](docs/true-mirror.md)
- [独立静态托管评估与费用、年龄、备案条件](docs/private-deployment.md)
- [部署、iPhone 安装与更新教程](docs/install.md)
- [费用、可行性和技术限制](docs/feasibility.md)
- [本地模型、EXIF 库、字体及许可证](docs/third-party.md)
- [V0.1 原测试报告](docs/test-report-v0.1.md)

`app/` 是部署目录。`tests/` 包含回归、浏览器和 V0.1 原草稿迁移测试。只有测试需要 Playwright。目标站点、型号及 iOS 版本的验收步骤见测试报告。

`npm run build:pages` 在新目录 `_site/` 生成静态发布产物。正式发布流程由现有 GitHub Pages 工作流执行。
