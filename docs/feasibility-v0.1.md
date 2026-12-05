# 技术可行性与路线决策

| 验证项 | V0.1 结论 |
|---|---|
| 无付费服务器 | 本地处理、IndexedDB 草稿、导出和算法无需后端。电脑可用免费 localhost；iPhone PWA 首次安装及更新需要能访问同源 HTTPS 静态站点。 |
| 中国大陆免加速器 | 应用代码无国外运行时域名依赖。安装依赖站点及证书在目标网络可达，或原生签名时所需 Apple 服务可达。尚无大陆运营商真机测试。 |
| 免费多机 | PWA 可由多台设备分别访问同一个免费可达的 HTTPS 静态源。原生 Personal Team 可进行少量设备测试，每个平台最多 3 台，设备及 provisioning profile 7 天到期。免费原生签名目前适合短期测试。 |
| 光学校正 | 实现可复算的径向重采样及手动投影变换。合成图可验证像素方向及强度。真实未校正镜头、校准参数和图像必须匹配。 |
| 离线处理及高清导出 | 桌面 Chromium 已验证离线重载、恢复草稿及离线导出。单图 4000 × 3000 PNG 已验证，iPhone 真机的峰值分辨率和内存仍需验收。 |

## 路线比较

| 维度 | iOS 原生 | V0.1 PWA |
|---|---|---|
| 图像处理性能 | Core Image GPU 渲染，可按需要增加 Metal 或分块处理。可直接管理中间图与色彩空间。 | WebGL 运算，Canvas 编码。限制来自 GPU 纹理、Safari 画布和浏览器内存。 |
| 光学校正 | 兼容的 AVFoundation 拍摄组合可提供 AVCameraCalibrationData。需使用匹配的拍摄配置并验证 SDK 表方向、裁剪坐标及系统校正状态。已处理的系统相册原片通常不能安全推导逆校正。 | 实现有明确来源的 Brown 径向参数导入。当前无法从 iPhone 浏览器相机读取 AVFoundation 档案。 |
| 人脸关键点 | Vision 可在本机检测轮廓和关键点。关键点适合构建二维局部蒙版。 | iPhone Safari 需内置并验证离线模型及 WASM 等运行时。V0.1 尚未内置。 |
| 高清与元数据 | ImageIO、Core Image 可读写更多格式，保留或筛除选定元数据，支持设备可用的 HEIC 编码。 | JPEG / PNG 重新编码。仅 JPEG 读取和保留少量白名单 EXIF，浏览器决定可解码格式。 |
| 离线稳定性 | 原生 App 沙盒与本地文件，对 WebKit 缓存没有依赖。启动还受签名有效性和设备设置约束。 | Cache Storage 与 IndexedDB。清理、空间不足或更换站点源可能造成草稿及离线缓存丢失。 |
| 安装与多机 | 免费签名需 Mac/Xcode 辅助，并定期重新签名。Ad Hoc 可覆盖注册设备，需会员。 | Safari 从 HTTPS 添加到主屏幕，不需要开发者模式。每台设备独立缓存。初装与更新都需连接站点。 |
| 开发维护 | 原生框架减少运行时依赖，但需要 macOS/Xcode、签名、设备与系统版本验证。 | 现有 Linux 可开发及验证，应用零运行时依赖。需单独维护 Safari 兼容性和静态分发。 |

本次使用 PWA 作为可运行的 V0.1 测试路线。当前环境没有 macOS、Xcode 或 iPhone，原生签名和硬件能力无法在本次交付验证。以长期私人使用、Vision 自动人像、相机校准及高质量导出为目标时，iOS 原生路线仍优先。原生实现建议起步于 SwiftUI、PhotosUI、Core Image、ImageIO 与本地文档目录。之后进入 Vision、AVFoundation 和必须时才使用的 Metal。当前源代码为 PWA。

## 安装与费用边界

- 应用及本地开发服务零购买费用。计算、滤镜和素材无需购买。使用系统字体栈和内置应用图标。
- Xcode 及 Personal Team 免费。需具备兼容的 Mac、iPhone、网络及 Apple Account。已有设备之外的硬件成本由实际情况决定。
- Apple Developer Program 官方标价为每年 99 美元或可用的当地币种。Ad Hoc 与 TestFlight 需要该会员。TestFlight 的单个构建有效期为 90 天。任何付费开通均须事先取得同意。
- 静态 HTTPS 可使用已有可达的站点。外部托管、自定义域名、证书及网络运维可能产生费用，取决于提供方及配置。本版本没有绑定提供方。当前个人 Cloud 预览只用于本次试用，费用取决于用户现有平台安排。
- 未找到同时满足永久免费、长期有效、独立安装且可面向中国大陆普通 iPhone 稳定私发的官方原生签名方案。PWA 减少签名成本，仍受 HTTPS 与缓存条件约束。

## 依据

- [Apple Developer Account 与 Personal Team](https://developer.apple.com/help/account/basics/about-your-developer-account/)
- [Apple Developer Program 中国大陆注册说明](https://developer.apple.com/cn/help/account/membership/program-enrollment/)
- [Apple Ad Hoc 与注册设备](https://developer.apple.com/help/account/devices/devices-overview/)
- [Apple TestFlight 构建有效期](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers)
- [Apple AVCameraCalibrationData](https://developer.apple.com/documentation/avfoundation/avcameracalibrationdata)
- [Apple 镜头标定数据交付条件](https://developer.apple.com/documentation/avfoundation/avcapturephotooutput/iscameracalibrationdatadeliverysupported)
- [Apple Vision 面部关键点](https://developer.apple.com/documentation/vision/vndetectfacelandmarksrequest)
- [WebKit 主屏幕存储策略](https://webkit.org/blog/14403/updates-to-storage-policy/)
- [MDN Service Worker 安全上下文要求](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)
