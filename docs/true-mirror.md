# TRUE MIRROR V0.3 算法与校准

## 三个独立操作

水平镜像仅翻转左右。镜头畸变依赖光学模型和采集管线。手动透视通过全图中心投影重采样调整视觉收敛，近距离造成的深度比例变化无法从单幅二维照片唯一反解。改变拍摄距离和构图可在拍摄阶段减少这一差异。

浏览器按解码器应用照片方向。应用在本机读取可获取的 JPEG、HEIF 及其他支持容器的 EXIF 白名单，显示机型、镜头、焦距、等效焦距、数字变焦、软件、方向等实际字段。常规 EXIF 不提供通用、可验证的 Apple 镜头校正完成标记。对于不明状态的图片，光学校正默认停用。手动标记系统已校正会停用并移除当前档案，且撤销可回退标记。

## 径向重采样

设 `(u,v)` 为已定向照片归一化坐标，`(cx,cy)` 为同一坐标系的畸变中心。`W`、`H` 为源像素尺寸，`D = hypot(W,H)`。

```text
q = ((u - cx) * W / D)² + ((v - cy) * H / D)²
factor = 1 + strength * (k1*q + k2*q²)
source = (cx + (u - cx)*factor, cy + (v - cy)*factor)
```

WebGL 将透视、旋转与裁剪映射到照片坐标，再按目标像素至输入像素方向计算 Brown 径向采样。双线性采样读取源图。强度在 0 到 1；越界透明，JPEG 以白色合成。校验匹配尺寸、参数有限、中心在图内，并检查可见最大半径内的 `1 + 3*k1*q + 5*k2*q² > 0`，防止映射折叠。该检查不能证明参数适用于其他照片或镜头。

## 导入单张校准

V0.1 文件格式继续有效，含 `schema: 1`、`projection: "brown-radial"`、`state: "uncorrected"`、`width`、`height`、`k1`、`k2`、`cx`、`cy`。如附 `camera`，已填的 `make`、`model`、`lens`、`focal`、`orientation` 必须与照片一致。请先独立确认该图的未校正状态和对应采集管线，再在镜像页导入并确认。V0.1 已应用的档案会按原草稿恢复。

## 本地校准库

在设置的「高级校准设置」中导入校准库，外层结构为 `{ "schema": 1, "profiles": […] }`。每个档案沿用单张校准字段，另需：

| 字段 | 约束 |
| --- | --- |
| `camera` | `make`、`model`、`lens` 为实际 EXIF 文本，`focal` 为 EXIF 实际毫米焦距数值，`orientation` 为源 EXIF 方向整数 1–8。 |
| `evidence` | `source` 标明可追溯标定出处，`capturePipeline` 标明采集、镜头、变焦、焦距、裁切、图片方向、系统校正配置。 |
| `evidence.holdoutCount`、`beforeRmsPx`、`afterRmsPx` | 独立验收样本至少 2 份，误差单位为像素，校正后记录值须低于校正前。应用检查结构与基本一致性，实验真实性由提供者负责。 |
| `uncorrectedSHA256` | 已独立确认未经校正的原片完整文件 SHA-256，小写十六进制。每份档案最多 256 个，库内不能有重复指纹。可用 `shasum -a 256 原片.jpg` 生成原片指纹。 |

自动匹配依次核对尺寸、机型和镜头文本、实际焦距、EXIF 方向与完整原片指纹。文本仅统一大小写、空白与 Unicode 形式。匹配成功时显示「一键光学校正」，由用户确认应用。光学校正前后对比只切换这一个处理步骤。匹配失败、多个档案冲突或原片已标记系统校正时，应用保留原片。普通相册照片没有可靠的未校正证据时不会自动套用该档案。当前发行没有内置经实机验证的 iPhone 畸变档案。校准库可另在 `camera` 中精确约束 `format`、`aperture`、`equivalent`、`digitalZoom`、`scene` 与 `customRendered`。旧 V0.2 校准库继续有效。测试中的系数、证据描述和 EXIF 均从合成图构造，仅用于回归。

## Apple 相机研究

Apple 在支持的 iPhone 上默认对前置及超广角照片开启 Lens Correction，同一机型和镜头可能经由不同的裁切、变焦及校正管线。Safari 的相机仅取得系统协调的视频流与部分轨道属性，无法读取 AVFoundation 的相机标定、应用系统校正开关，或稳定选定某颗物理后置镜头。相机内的构图网格和站位指导是拍摄辅助。 [Apple 相机设置](https://support.apple.com/en-ca/guide/iphone/iphb362b394e/ios)

原生候选路径为 AVFoundation 的兼容物理相机配置，读取内参、参考尺寸、畸变中心和对应查找表。交付能力取决于捕获模式、虚拟设备组成镜头、几何校正与内容感知校正的设置。两种查找表的方向需要用标定板实测。表值不可直接当作 Brown 系数。 [Apple 相机校准数据](https://developer.apple.com/documentation/avfoundation/avcameracalibrationdata) · [校准交付条件](https://developer.apple.com/documentation/avfoundation/avcapturephotooutput/iscameracalibrationdatadeliverysupported) · [反向查找表](https://developer.apple.com/documentation/avfoundation/avcameracalibrationdata/inverselensdistortionlookuptable)

按前置、后置主摄、超广角分别使用已确认未校正的管线，从不同角度、拍摄距离和焦段收集标定板。分离拟合样本和验收样本，分别记录中央、边缘和角落的直线残差、像素误差和有效视野。另拍已开启系统矫正的对照样本，验证应用不会再矫正一次。当前只有合成图软件验收。

V0.3 的机型识别查对 Apple 规格与 Adobe 公布的镜头标识。该识别只显示设备与镜头信息。 [Apple iPhone 18 Pro](https://www.apple.com/iphone-18-pro/specs/) · [Apple iPhone 15 Pro Max](https://support.apple.com/en-us/111828) · [Adobe 镜头支持表](https://helpx.adobe.com/camera-raw/desktop/dng-and-file-formats/supported-lenses.html)

## V0.4 校准来源复核

Apple 的 iPhone 18 Pro 与 iPhone 15 Pro Max 规格用于核对相机组合，Adobe 镜头列表用于核对设备标识。Apple AVFoundation 的数据针对实际相机及采集方式。公开规格与 Adobe 镜头名称表均未提供可直接用于本应用的标定系数。查询 Lensfun 公开支持列表时，未发现这两款设备的对应条目。V0.4 内置已核验的前置、后置主摄、超广角及长焦档案各为零。 [iPhone 18 Pro](https://www.apple.com/iphone-18-pro/specs/) · [iPhone 15 Pro Max](https://support.apple.com/en-us/111828) · [Lensfun](https://lensfun.github.io/lenslist/) · [Adobe 镜头支持表](https://helpx.adobe.com/camera-raw/desktop/dng-and-file-formats/supported-lenses.html) · [Apple AVFoundation](https://developer.apple.com/documentation/avfoundation/avcameracalibrationdata)

V0.4 保留 V0.3 的精确匹配及已校正保护。自动化图像测试使用合成 EXIF 和人工构造的参数，验证应用、对比、撤销和已校正保护，真实手机的校正精度仍待使用原片和标定板测量。

## 第二轮资料复核

Apple 将镜头校正查找表和重新施加几何畸变的反向查找表区分开。使用原生采集获得表时，应保留相机、输出配置、校正状态、参考尺寸、中心点及原始文件，使用标定板验证映射方向和误差。Lensfun 公共支持列表和 Adobe 镜头名称资料仍无法提供本轮所需的两款机型及拍摄管线的完整可核验档案。候选版继续保持无可信档案时保留原片。 [Apple 查找表文档](https://developer.apple.com/documentation/avfoundation/avcameracalibrationdata/lensdistortionlookuptable) · [Apple 反向查找表](https://developer.apple.com/documentation/avfoundation/avcameracalibrationdata/inverselensdistortionlookuptable) · [Lensfun 官方支持列表](https://lensfun.github.io/lenslist/) · [Adobe Camera Raw 镜头资料](https://helpx.adobe.com/camera-raw/desktop/dng-and-file-formats/supported-lenses.html)
