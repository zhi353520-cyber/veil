# 随应用提供的离线资源

| 组件 | 固定版本及用途 |
| --- | --- |
| exifr | 7.1.3，浏览器 EXIF 读取。取自 npm 完整 ESM 发布文件。 |
| @vladmandic/face-api | 1.7.15，浏览器 ESM、TinyFaceDetector 与简版 68 点模型。只使用人脸区域检测和关键点，WebGL 优先，CPU 回退。运行时从本站缓存加载模型权重。 |
| TensorFlow.js | 4.22 系列，随 face-api 的浏览器包提供 WebGL 和 CPU 运行时，许可证单独随附。 |
| Inter、Cormorant Garamond、IBM Plex Mono | Fontsource 5.2.5 的拉丁 WOFF2，含标语斜体。中文及超出字体覆盖的文字使用设备内置字体回退。 |
| 材质和应用图标 | 拼贴材质在 Canvas 静态生成，VÉIL. 图标沿用 V0.1。 |

许可证位于 `app/vendor/licenses/`。原始上游可在开源仓库查看和复现。 [exifr](https://github.com/MikeKovarik/exifr) · [face-api](https://github.com/vladmandic/face-api) · [TensorFlow.js](https://github.com/tensorflow/tfjs) · [Fontsource](https://github.com/fontsource/font-files)

`tests/fixtures/nasa-astronaut.jpg` 是 NASA 公共领域的 Eileen Collins 照片，从 scikit-image 数据夹转换为 JPEG，仅供真实模型回归测试，未部署到应用目录。 [scikit-image fixture](https://github.com/scikit-image/scikit-image/blob/v0.25.2/skimage/data/astronaut.png)

## V0.4 新增素材及字体

| 资源 | 来源、范围及许可 |
| --- | --- |
| 66 项内置素材、28 套创意模板、7 种播放器 | VÉIL. 项目原创代码绘制的装饰与布局。无第三方图片、截图、品牌商标或音乐文件。素材图形源在 `app/artwork.mjs`。播放器为可导出的平面设计。 |
| Caveat | Google Fonts v23 拉丁 WOFF2，SIL OFL 1.1，许可文件为 `app/vendor/licenses/caveat.txt`。中文回退至设备字体。 |
| UnifrakturMaguntia | Google Fonts v22 拉丁 WOFF2，SIL OFL 1.1，许可文件为 `app/vendor/licenses/unifrakturmaguntia.txt`。中文回退至设备字体。 |

[Caveat 上游](https://github.com/google/fonts/tree/main/ofl/caveat) · [UnifrakturMaguntia 上游](https://github.com/google/fonts/tree/main/ofl/unifrakturmaguntia) · [SIL OFL 1.1](https://openfontlicense.org/)

## V0.4 第二轮新增视觉资源

| 内容 | 来源与分发 |
| --- | --- |
| 第二轮 28 套版式、7 种静态播放器图形 | VÉIL. 原创代码绘制。参考图片提炼了构图、材质和排版原则。参考图、人物、账号、标志、歌曲及原作品截图均未纳入发行包。 |
| 75 项内置素材 | VÉIL. 原创程序图形，源文件为 `app/artwork.mjs`。第二轮新增 9 项主材质，包括银铸坠件、珍珠别针、雕花十字、刺绣、压花玻璃、纸张、胶带和光盘盒，已有链条及羽毛加绘反光与纹路。 |
| 四张成品预览 WebP | 以生成式图像工具独立制作的样片，主题为楼梯时装、百合静物、银色耳机和雨夜。随应用缓存，用于首页与模板和播放器的示例成品。源素材不是用户上传的参考图，也不会写入用户草稿、替换原片或自动进入导出。 |
| 字体 | 继续分发前述 Inter、Cormorant Garamond、IBM Plex Mono、Caveat、UnifrakturMaguntia，分别随附上游许可。中文版式仍使用系统字体回退。 |

字体许可放在 `app/vendor/licenses/`，会随 GitHub Pages 静态包分发。模型实验使用的 MediaPipe 权重与运行时未随候选包分发。

## V0.4.2 CREATIVE STUDIO

- app/assets/objects 中 27 件透明 WebP 是为 VÉIL. 独立制作的生成式静物与纹理素材，按主题单独处理、裁切并保留 alpha。源图由三张物件接触表生成。app/assets/studio 中四张 sense-* 照片为同一项目制作的原创演示图，不使用用户照片及参考图的原始人物、平台界面、品牌标志或水印。
- SENSE、INS、八套新增音乐组件、朋友圈构图和照片效果均由原创代码绘制。引用的 Glassy、Canva、Apple 网站只作设计研究，发行包未包含页面图、平台图标、歌曲、专辑封面或第三方素材包。
- 字体继续使用离线的 Inter、Cormorant Garamond、IBM Plex Mono、Caveat、UnifrakturMaguntia。许可文件和上游归属随安装包。中文使用设备字体回退。
- 现有人像检测模型与 EXIF 依赖维持原本许可证。MagicTouch 等主体分割只在独立试验中评估，本轮未随应用部署。
