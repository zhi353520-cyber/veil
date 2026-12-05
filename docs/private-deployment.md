# VÉIL. V0.2 独立部署评估

核对日期为 2026 年 12 月 5 日。评估针对不提供登录的静态 PWA。部署者需要管理托管账号和域名，朋友访问应用时只需要 Safari 和网址。当前没有发布第三方站点，也没有实际从中国大陆目标网络验证对外网址。

## 选择顺序

1. **已经有获授权的大陆可达 HTTPS 静态站**。沿用现有站点或子域名，把独立静态包解压到固定的 `/veil/` 目录。这条路线最简单，有空间和流量余量时可做到新增费用为零。请站点管理者核对发布权限、适用的备案和接入规则。
2. **已经有可用的自定义域名，尚无托管**。优先考虑腾讯云 EdgeOne Makers 免费版。若已有符合要求的备案域名，可选包含中国大陆的加速区域；若选择不含中国大陆的区域，官方对该区域的自定义域名不要求 ICP，但大陆访问仍需在实际网络验收。域名所有者可分配现有域名下的子域名，一般无需重新购买一个域名。能否加速和对外上线取决于控制台审核与接入要求。 [腾讯域名与区域](https://pages.edgeone.ai/zh/document/custom-domain)
3. **没有现成域名或部署者账号**。腾讯、阿里两家自带的测试地址都有访问限制。GitHub Pages 可用免费域名做候选，须先验收最终项目地址在大陆网络的表现。当前没有确认一条同时满足长期零新增费用、无需自定义域名、无需办理任何身份或备案、并且大陆稳定直连的正式方案。

## 平台对照

| 平台 | 1. 大陆接入 | 2. 费用和额度 | 3–4. HTTPS 和地址 | 5–6. 实名、年龄和备案 |
| --- | --- | --- | --- | --- |
| 腾讯云 EdgeOne Makers | 自定义域名可选大陆或全球含大陆节点。项目及部署域名在含大陆区域需使用约 3 小时的预览链接；区域不含大陆时，平台默认域名对大陆流量返回 HTTP 401。正式自定义域名仍须在当地实测。 | 官方免费表目前列安全加速请求与流量不限量，无服务等级保障。有资源限额的功能触顶时受限，免费版不会自动转为后付费。自有域名续费等另计。 | 平台提供项目域名与免费 TLS 证书。长期分发使用自定义 HTTPS 域名。 | 中国站按腾讯云账号体系办理，个人实名认证需年满 18 岁。自定义域名接入包含大陆的区域须提交已有 ICP 备案信息；新备案前核对可用的接入和备案资源。 |
| 阿里云 ESA Pages | 需将正式站点的自定义域名绑定到 Pages。中国内地节点视站点区域及接入条件，发布后仍须实测。 | ESA 站点有免费档。函数和 Pages 的免费订阅目前为每月 0 元、100 Credits，另有资源配额。耗尽后停止相关服务，下周期恢复。静态方案不加函数或 KV；上线前在控制台核对可用区域、计费版本和续期。 | 平台测试域名需有时限的 token，默认约 60 分钟。正式自定义域名可配置 HTTPS 免费证书。 | 中国站账户协议要求具备完全民事行为能力，并写明未成年人不具备约定的注册资格。中国内地接入时核对 ICP。阿里云实名文档说明不支持 14 周岁以下认证；域名个人实名认证文档要求域名持有者年满 18 岁。 |
| 阿里云 OSS 静态网站 | 选中国内地 Bucket 和已备案的自定义访问域名后，按目标网络验收。 | 对象存储、下行流量和请求有计费项。资源包或活动不构成长久在线零费用承诺。 | Bucket 自带域名可用于对象操作，静态网页正常浏览按官方说明绑定自定义域名，并为该域名配置 HTTPS。 | 阿里云中国站账号条件同上；中国内地 Bucket 的网站域名需要 ICP。OSS 本身不能作为阿里云备案所需资源。 |
| GitHub Pages 免费公开仓库 | 未查到该免费方案对中国大陆直连的官方保障。作为候选，使用最终网址在目标网络实测后再决定是否分享。 | GitHub Free 提供公开仓库 Pages；官方软带宽限制目前是每月 100 GB，并有站点大小等限制。免费仓库和站点内容为公开。 | 提供 `github.io` 地址和 HTTPS，可强制 HTTPS；无需购买域名。 | GitHub 账户条款最低 13 岁，并适用所在地区更高的最低年龄要求。平台默认地址的常规部署步骤不要求提交 ICP；此方式不提供中国内地节点接入。 |

腾讯官方依据 [默认域名访问规则](https://pages.edgeone.ai/zh/document/error-codes) · [免费套餐与资源](https://pages.edgeone.ai/zh/document/billing-plan-comparison) · [直接上传](https://pages.edgeone.ai/zh/document/direct-upload) · [实名认证年龄](https://cloud.tencent.com/document/product/378/10495) · [备案资源](https://cloud.tencent.com/document/product/243/18908/)

阿里官方依据 [ESA 测试地址](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/functions-and-pages-quick-start/) · [正式绑定域名](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/domain-binding) · [ESA 站点免费版](https://help.aliyun.com/zh/edge-security-acceleration/esa/product-overview/free-plan) · [函数与 Pages 计费](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/functions-and-pages-billing) · [ESA 证书](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/configure-edge-certificates/) · [账号协议](https://terms.aliyun.com/legal-agreement/terms/suit_bu1_ali_cloud/suit_bu1_ali_cloud201712130944_39600.html) · [个人实名](https://help.aliyun.com/zh/account/verify-your-identity-individual-account) · [域名实名](https://help.aliyun.com/zh/dws/user-guide/how-to-complete-domain-name-authentication) · [OSS 网站托管](https://help.aliyun.com/zh/oss/user-guide/hosting-static-websites) · [OSS 计费](https://help.aliyun.com/zh/oss/product-overview/billing-overview) · [备案流程](https://help.aliyun.com/zh/icp-filing/basic-icp-service/getting-started/quick-start-for-icp-filing-for-personal-websites)

GitHub 官方依据 [Pages 与默认地址](https://docs.github.com/zh/pages/getting-started-with-github-pages/what-is-github-pages) · [HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https) · [用量限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) · [账户条款](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)

### 7–10. PWA、草稿、离线及更新

这四项由同一份静态包和设备浏览器负责。腾讯、阿里和 GitHub 的托管形态都能分发静态文件。PWA 能否安装取决于发布后的具体域名与文件响应，须按下表验收。

| 项目 | 发布要求与当前证据 |
| --- | --- |
| 7. Service Worker | 可信 HTTPS，同一个域名和路径下直接访问 `index.html`、`sw.js`、`manifest.webmanifest` 及资源。JS 响应类型须正确，不能把资源重写为登录页或 SPA 回退页。独立本机静态测试已在 `/veil/` 子目录成功注册和离线启动。 |
| 8. 草稿持久化 | IndexedDB 在设备本地按站点源隔离。保留同一协议、域名、端口及安装入口更新。更换到正式域名后，原测试域名的草稿留在原地址，不会同步；正式域名上的每台设备也各自保存。Safari 和主屏幕容器的存储行为、系统回收及长期稳定性需真机验证。 |
| 9. 离线处理及导出 | WebKit 和 Chromium 的本地测试在静态源站断开后测试新开应用、导入人像、首次读取模型权重、保存与恢复草稿、拼贴和导出。未验证 iPhone 实际飞行模式或系统相册交互。 |
| 10. 更新 | 用完整静态包覆盖同一站点的同一路径，清除托管 CDN 的旧 HTML、SW 和重复缓存。发布新版本时递增 Service Worker 的缓存标识。联网打开一次再关闭所有旧窗口后重开，检查离线状态和旧草稿。如果旧版仍被显示，可使用同源 `update.html` 重新注册离线资源。 |

[WebKit 存储策略](https://webkit.org/blog/14403/updates-to-storage-policy/) · [Service Worker 安全上下文](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register) · [实际测试报告](test-report.md)

## 确认前需要知道的开通条件

- **腾讯实名**。发布负责人使用自己符合条件的腾讯云中国站账号，在官方控制台完成个人或机构认证。若需要监护人或机构作为发布方，由符合条件且自愿管理站点的人担任账号与发布主体。朋友使用 VÉIL. 时无需认证。 [腾讯实名方式](https://cloud.tencent.com/document/product/378/10495)
- **域名与 ICP**。已有域名时先取得持有者和站点管理者同意，核对域名实名、备案主体、站点内容和现接入商要求。新域名有注册、实名和续费安排；是否可用已有域名、子域名或备案资源要先确认。若正式方案需要新备案，由合规主体按所在省的管局规则在服务商控制台提交主体身份、域名、网站和接入信息，按页面要求核验，经服务商和管局审核后再上线。免费 Pages 的开通不能视为已获得备案资格。 [腾讯备案流程](https://cloud.tencent.com/document/faq/243/19628) · [腾讯备案域名条件](https://cloud.tencent.com/document/faq/243/19627) · [阿里地区规则](https://help.aliyun.com/zh/icp-filing/basic-icp-service/user-guide/understand-the-icp-filing-rules-of-each-regional-authority)
- 采用现成站点或免费方案之前，先确认部署主体、网址是否允许对外共享以及当前费用。需要办理实名、备案、购买域名或计费资源时，等用户明确确认后再推进。本次没有创建账号、开通服务或对外发布。

## 运行依赖与本地数据

静态包内有渲染和服务工作线程、EXIF 解析、Face API 及两套本地权重、四个 WOFF2 字体文件、PWA 图标与清单，外加维护更新入口和许可证。中文回退字体使用设备字体，图层素材由 Canvas 绘制。应用只加载当前站点的静态资源。包内没有 OpenAI 或 ChatGPT 服务、外链 CDN 字体或必须联网的模型，应用本身没有后台、登录、统计或上传端点。第三方库文本中的说明链接和元数据命名空间不参与运行请求。网络检查观察到同源 GET；源站断开时测试实际验证了没有网络可用的编辑路径。 [依赖与许可](third-party.md)
