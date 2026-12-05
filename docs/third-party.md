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
