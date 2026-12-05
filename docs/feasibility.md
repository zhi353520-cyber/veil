# V0.2 可行性、费用和技术限制

V0.2 继续交付 PWA。纯静态文件可部署于可达 HTTPS，设备本地完成编辑、识别、拼贴和导出。朋友安装后无需 ChatGPT、MacBook、额外插件、外部图像 API 或 App Store。真正免加速器的路径取决于最终选用的 HTTPS 源与目标地区网络。

| 项目 | 现状与限制 |
| --- | --- |
| 开发和应用运行 | 应用资源及开源模型全部随包，应用无购买费用。 |
| 独立 HTTPS 站 | 已有合适站点或符合条件的免费方案可免购服务器。域名、备案流程、提供方套餐和用量限制因选择而异。未开通任何第三方服务。 |
| 多台 iPhone | PWA 可分别安装，草稿与离线缓存由各自保存。首次加载、清理后的恢复和更新依赖同源 HTTPS，存储回收规则与系统环境影响长期离线。详见独立安装文档。 |
| 相机与 TRUE MIRROR | 网页相机使用 `getUserMedia`，只保存浏览器协商的视频帧，不具备 iOS 原生相机的标定、系统校正控制、物理镜头和分辨率能力。真实 iPhone 标定与性能数据未提供。 |
| 性能 | 预览按可见尺寸绘制，每帧合并多个参数变动，拼贴和滤镜预览使用较小输入或缓存，导出从原片重采样。4000 万像素为应用请求上限，实际受设备 Canvas、WebGL 纹理、系统内存及图片色彩空间影响。 |
| HEIC、色彩与 HDR | Canvas 编码请求必须返回所选 MIME，未提供 HEIC 导出。iPhone 浏览器可否解码特定 HEIC 由系统版本、浏览器与容器决定。原生可研究 ImageIO 或 UIKit HEIC，校验透明度、色彩空间和 HDR。PWA V0.2 输出标准 JPEG、PNG，未承诺保留原始广色域或 HDR。 [Apple Image I/O](https://developer.apple.com/documentation/imageio) · [Apple HEIC 编码](https://developer.apple.com/documentation/uikit/uiimage/heicdata(_:)) |
| 苹果原生 | 摄像头、内存、色彩空间和本地文件更可控。免费签名适合短期开发验收，长期私发的官方路径牵涉会员及签名续期。设备和 Mac 若已有，可用于试验，其他成本按硬件与账号条件核算。 |

详见 [原 V0.1 路线研究](feasibility-v0.1.md) 及 [V0.2 独立托管与费用评估](private-deployment.md)。
