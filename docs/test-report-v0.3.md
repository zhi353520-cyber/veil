# VÉIL. V0.3.0 测试报告

环境为 Linux、Node.js 24、Chromium 156、Playwright 1.62.1 及 WebKit 26.5（Linux WPE）。浏览器验证使用移动视口与本机静态站。使用实际页面、浏览器 API 和渲染路径；照片与相机视频来源为合成测试文件及 NASA 公共领域测试图。

| 测试 | 结果 |
| --- | --- |
| EXIF 单元与浏览器测试 | 通过。包含 JPEG 字段读取、EXIF 光圈、场景及带镜像方向；浏览器检查合成照片的机型、实际与等效焦距。两款优先机型的前后置参考镜头识别以单元夹具验证。普通相册的真实 iPhone EXIF 和各代 HEIC 解码仍待实测。 |
| 自动校准门控 | 通过。已核验合成档案可按身份、尺寸、方向、拍摄模式和原片 SHA-256 匹配。错误镜头、尺寸或指纹、候选冲突、已标记系统校正及无档案时不自动应用。 |
| Brown 反向采样与画布 | 通过。单元测试检查离心点、强度零点、光心及正负径向方向；Chromium 回归用实际渲染像素对比合成梯度的预计抽样。Chromium 和 Linux WebKit 验证一键校正、前后画布像素不同、撤销与重做、标记「已校正」后回到原采样。实际 iPhone 镜头畸变量和残差没有测量。 |
| V0.2 至 V0.3 无损升级 | Chromium 和 Linux WebKit 通过。使用现有 GitHub 仓库 SHA-256 已核对的 V0.2 静态 ZIP，在同一个 `/veil/` 更新。逐项核对原资产 SHA-256、缩略图、草稿、编辑及撤销记录、设置。整个过程保留安装清单和站点数据。 |
| 等待编辑结束的更新 | Chromium 和 Linux WebKit 通过。用隔离的临时 V0.3.1 夹具验证：打开编辑器时新版等待，两窗口回到可刷新状态后显示新版；源站停止后旧草稿仍可打开并撤销该编辑。V0.3.1 夹具仅用于更新测试。 |
| V0.1 兼容路径 | Chromium 通过。原 V0.1 草稿经同源维护入口重新注册到 V0.3，保留原片、状态与历史。 |
| V0.2 功能回归和离线 | Chromium 全量回归通过，验证 4000 × 3000 PNG、JPEG、原图对比、旋转裁剪、拼贴和本地存储。两引擎扩展套件经实际关闭源站后验证新页面加载、首次离线读模型、草稿恢复、人像、滤镜、调色、拼贴及 JPEG、PNG 导出。Chromium 另用标准测试视频源验证相机授权、截帧及释放摄像头。WebKit 未执行测试视频源相机用例。 |
| GitHub Pages 准备 | 工作流 YAML 结构、main 发布保护、独立构建和原 `/veil/` 的 36 条本机文件响应预检通过。构建检查 27 个缓存 URL 及版本一致性。当前开发网络可读正式首页、清单与 JS；正式 V0.3 Actions 与生产 CDN 验证待发布授权。 |
| iPhone 主屏幕、Safari 与大陆直连 | 待真机及目标网络验收。Linux WebKit 结果只覆盖其可观察到的相同行为，系统照片提供器、相机配置、系统分享、实际飞行模式及长期保存仍需要 iPhone。 |

升级测试的校准数据是独立合成夹具。测试图在 `tests/`，不进入发布目录；静态包未写入有争议或未经证明的 iPhone 系数。

## 复现

- 单元与构建使用 `npm test`、`npm run build:pages`。构建输出到新的 `_site/`；可指定另一个新目录。
- 原浏览器回归使用 `npm start` 后在另一终端运行 `npm run test:browser`。也可通过 `VEIL_TEST_URL` 指定独立本机服务。
- 独立离线扩展使用 `npm run test:upgrade`；Linux WebKit 可加 `VEIL_TEST_ENGINE=webkit` 与 `VEIL_WEBKIT`。
- 取正式仓库内的 V0.2 ZIP 解压到本机，再用 `VEIL_V02_APP=/absolute/path/to/v02 npm run test:release` 验证兼容升级。加 `VEIL_TEST_ENGINE=webkit` 复验 WebKit。V0.1 兼容入口测试使用 `VEIL_V01_APP=/absolute/path/to/v01/app npm run test:migration`。
- GitHub 批准发布后，到 `https://zhi353520-cyber.github.io/veil/` 核对实际版本，或以 `node scripts/verify-static.mjs https://zhi353520-cyber.github.io/veil/` 核对文件。再在大陆 iPhone 关掉加速器，用至少一种蜂窝网络和 Wi‑Fi、原主屏幕入口及飞行模式确认实际使用。

[开发和发布评审](v0.3-development-report.md) · [V0.2 断网测试基线](test-report.md)
