<div align="center">

<img src="docs/banner.png" width="100%" alt="MCCAG Avatar Studio · 晴空下的像素山谷">

# 🥰 MCCAG · Minecraft 可爱头像生成器

_Minecraft Cute Avatar Generator_<br>
一张皮肤，六种画风。给自己做个头像，或是给朋友做个会挥手的表情。

[![MCCAG V4.10](https://img.shields.io/badge/MCCAG-V4.10-5392ef)](https://mccag.cn/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-efbd4a?logo=javascript&logoColor=white)](studio/app.js)
[![Canvas](https://img.shields.io/badge/Canvas-2D-36aea6?logo=html5&logoColor=white)](studio/render.js)
[![License GPL v3](https://img.shields.io/badge/License-GPLv3-8871d7)](LICENSE)

**[✨ 在线制作](https://mccag.cn/)**　·　[六种模型](#gallery)　·　[3D 造型](#looks)　·　[分享参数](#sharing)　·　[本地开发](#development)　·　[HTTP API](https://github.com/MCCAG/MCCAG-v4-Api)

</div>

<a name="gallery"></a>

## 📖 项目简介

MCCAG 是一个在浏览器里制作 Minecraft 头像的工具。输入正版 ID 或上传皮肤，就能制作像素头像、动态表情和 3D 造型。还可以在[灵感社区](https://mccag.cn/?inspiration)找到喜欢的作品，换上自己的皮肤试一试。下面六张图都用了[同一张示例皮肤](Resources/Default.png)。

<div align="center">
  <img width="15%" src="docs/minimal.png" alt="不死图腾，全身像">
  <img width="15%" src="docs/vintage.png" alt="复古风，放射背景">
  <img width="15%" src="docs/side.png" alt="2D 侧身，半身像">
  <img width="15%" src="docs/sprite.png" alt="Q版 侧身，伸手">
  <img width="15%" src="docs/chibi.gif" alt="Q版 GIF，樱花下挥手">
  <img width="15%" src="docs/rig.png" alt="3D 自定义，坐姿与立体外层">
</div>

> [!TIP]
> 想试试樱花树下的挥手动图？复制 `MC1QmRy6ZTk6o`，打开 [mccag.cn](https://mccag.cn/)，点击 **分享参数 → 粘贴参数**。换一句文字，做成自己的问候表情。

| 模型 | 可以试试 | 图中造型的分享码 |
| --- | --- | --- |
| **不死图腾** | 选全身、半身或仅头像，转动头和四肢摆个姿势 | `MC118wsw` |
| **复古风** | 搭配像素描边、放射背景和暗角，调整头和手臂 | `MC12HLTM` |
| **2D 侧身** | 选择半身或头像、向左或向右，分别调整人物光影和脚下投影 | `MC1wE4ob0y` |
| **Q版 侧身** | 从 6 种姿势中选一个，改朝向、外层和描边 | `MC15riMN0x7VTFYj` |
| **Q版 GIF** | 选 39 种动画或 18 种静态姿势，让文字出现在上方或下方 | `MC1QmRy6ZTk6o` |
| **3D 自定义** | 从 24 个视角预设开始，换表情和服饰，再调关节、手持物与灯光 | `MC1WrC51M` |

<a name="looks"></a>

## V4.10 · 2027.01.02

- 在[灵感社区](https://mccag.cn/?inspiration)切换推荐、精选和榜单，卡片左右对齐。有说明时窗口向下延伸，切回后自动收起。平板横屏时，最后一排下方的多余空白也会收起。
- 点「发布作品」会在当前列表上方打开投稿窗口，关闭后可以从原来的位置继续浏览。
- 分享码和投稿提示之间留出了更多间距。电脑和手机上的广告图片短暂加载失败时会自动重试。

## V4.9 · 2026.12.31

- 新增[灵感社区](https://mccag.cn/?inspiration)。无需登录即可浏览推荐、精选、周榜和月榜，点开作品即可试用造型或复制分享码。
- 注册后可以投稿、点赞、收藏和举报。个人页可以查看作品状态，审核结果和下架原因会通过邮件告知。
- 手机上的社区弹窗会随作品宽度收窄。图片加载中断时会自动重试，打开大图后也会补回缺失的预览。
- 社区里的 GIF 和动态 PNG 会在进入视野后自动播放。手机主页精简了预览按钮，平板和电脑仍可全屏查看。
- 修正了部分皮肤的 3D 贴图方向。关于页面更新了六种语言的介绍和联系方式，反馈、合作、隐私与申诉请联系 [支持邮箱](mailto:support@mccag.cn)。
- 投稿优先使用已核验的皮肤，预览超时可以直接重试。官方作品会在图片右下角标注「官方」。社区规则分条编号，隐私政策和服务条款更简短。
- 点击皮肤 ID 可查看包括当前作品在内的全部公开作品。发布框更紧凑，投稿达到上限时会说明原因和恢复时间。

## V4.8 · 2026.12.30

- 在 **3D 自定义 → 描边设置** 里选择 0–50 px 的边线和颜色。默认 0 px、白色。线条沿人物和装备的外轮廓绘制，按 1024 px 画布计量，切换分辨率时保持相对粗细。
- 点击滑杆右侧的数值，按框上方的提示输入。回车或点别处确认，Esc 取消。输入无效时保留原值。
- **面部表情** 沿用 V4.7 的 23 种像素图案。眉毛、眼白和瞳孔默认根据皮肤自动取色。手动改色后，点「自动取色」即可恢复。原有名称、位置参数与分享码继续可用。
- 三叉戟改用独立的手持模型，剑、工具和钓鱼竿按各自的握法显示。手持物品只从物品栏选择，皮肤和背景仍支持上传。
- 修正下巴、掌心等底面贴图。手持物面板首次打开会自动加载，特色服饰可直接查看单件的立体效果。
- 放射背景最少可设 2 条。点击左上角图标或 MCCAG 刷新当前页，重置按钮会随参数改动亮起。

### 造型图鉴

在「3D 自定义」里试试「迷你 → 捧脸」，配上「眨眼」和「草莓奶油」。点下表中的链接，可以先用同一张示例皮肤对比效果。

| 造型图鉴 | 怎么用 |
| --- | --- |
| [24 个视角预设](docs/views.png) | 「经典」保留原来的 9 个视角，另有 6 个动作、6 个迷你姿势和 3 个半身特写。切换后仍可微调关节。 |
| [23 种像素表情](docs/expressions.png) | 在「面部表情」中拖动五官、调整大小。原皮肤的眼睛露出来时，开启「遮盖原五官」并调整遮盖色。选「原表情」即可还原。 |
| [12 套特色服饰](docs/outfits.png) | 「盔甲与服饰」现有 20 套主题服装和 7 种盔甲。可穿整套，也可单独搭配头盔、胸甲、护腿和靴子。 |
| [12 套节日限定预设](docs/holidays.png) | 活动期间，点击「选择模型」旁的「圣诞限定预设」「元旦限定预设」等按钮，即可套用造型，保留自己的皮肤和导出尺寸。 |

节日按钮随日夜主题变色，暗色模式下的模型来源提示也更清晰。保存时会洒下像素彩带，打开分享面板会飘出爱心。开启系统的「减少动态效果」后会跳过这两种动画，导出的图片始终不带这些装饰。

<details>
<summary><b>查看 V4.7 及更早版本的更新记录</b></summary>

## V4.7 · 2026.12.28

新增 12 套特色服饰、23 种表情和节日限定预设，扩充至 24 个视角，优化日夜主题和分享、保存反馈。

## V4.6 · 2026.12.27

分享和保存时会得到 8 位短码。六种语言的分享说明都将参数放在第一行，可复制短码或粘贴整段说明。相同参数复用短码，原 MC1 码可继续使用。持码人可以查看玩家 ID、皮肤站、文字与参数，本地图片不会随码上传。短码服务不可用时自动提供完整码。

3D 手持物可分别调整左右手的 X、Y、Z 角度。切换握法保留微调，重置仅影响当前手的角度。操作提示移到了顶栏下方。

3D 盔甲与服饰改用图标选择器，支持七种盔甲、八套主题服装和单独的头饰。移动端切换模型时，加载方块和预览底图分开显示。主站提供中、英、日、韩、法、德六种语言的制作指南。

## V4.5 · 2026.12.27

Q版 GIF 可选择文字上置或下置，设置 0–50 px 图文间距。文字输入使用系统字体，输出保留像素字体，人物按可用空间缩放。

分辨率等下拉菜单先按可用空间定位，再淡入显示。选项能完整显示时，展开过程不会闪现滚动条。

## V4.4 · 2026.12.26

- **实时预览**　打开网页即可编辑不死图腾。宽屏还会绘制当前提示的配图，其他示例按需绘制。留空 ID 也能用当前参数生成示例。
- **更换皮肤**　输入正版 ID、皮肤站角色名或上传皮肤后，六张模型卡片都会换成你的皮肤。2D 侧身的「旧版模型」与早期分享码兼容。
- **侧身细节**　2D 和 Q 版侧身分别处理头顶和帽檐，保留皮肤上的耳朵、刘海和半透明配饰。
- **查询提示**　区分找不到玩家、皮肤站网址有误、离线、上游异常和超时。支持从皮肤站分享码还原预览。
- **语言**　首次打开按网络所在国家或地区选择可用语言，没有匹配时使用英语。手动选择优先。关于我们、更新记录、隐私政策和服务条款统一显示中文。
- **缓存**　优先读本地配置，打开页面和每五分钟可见期间随停留上报检查版本。仅获取已变更的配置和所选语言。广告按排期切换。

## V4.2 · 2026.12.23

- **2D 侧身**　修复左臂遮住上衣的问题。打开「旧版模型」即可按原有方式绘制头像，保留朝向、阴影和构图选项。旧分享码仍可还原水平镜像。关闭后会恢复之前的头部和衣服外层设置。
- **不死图腾**　头部和衣服可以分别选「立体」「平面」或「关闭」，默认均为立体。新设置可通过分享码传递。
- **侧身细节**　2D 和 Q 版侧身分别处理头顶和帽檐，保留皮肤上的耳朵、刘海和半透明配饰。
- **查询提示**　查无皮肤、网络故障和无效皮肤会分别提示。生成头像、切换模型、上传和重置也有操作反馈。
- 换肤后使用当前皮肤生成六张模型横幅。
- 3D 操作说明移至预览下方，手机版总访问量独占页脚第三行，夜间群号去掉边框。

### V4.1 · 2026.12.23

- **日夜切换**　07:00 至 19:59 使用日间主题，其余时间自动切到夜间。点击右上角的月亮或太阳，颜色从按钮所在位置向外展开。
- **皮肤与动作**　不死图腾与复古风可以绕颈部转头。2D 侧身增加帽子、外套和袖子控制。Q版 GIF 关掉「像素化」后以另一套比例和逐帧节奏播放。
- **触屏编辑**　3D 自定义默认启用外层立体。单指长按拖动旋转，双指捏合缩放，双指拖动平移。
- **输入与分享**　修复下划线显示。玩家或皮肤查找失败会显示错误并恢复示例皮肤。复制分享码时附带使用步骤，继续兼容 V4.0 的分享码。

</details>

## 🚀 快速开始

1. **选模型。** 打开 [在线编辑器](https://mccag.cn/)，电脑上看左栏，手机上看顶部。换模型会沿用同一张皮肤，各模型的设置会在本次编辑中保留。
2. **换皮肤。** 输入正版 ID、填写皮肤站与角色名，或上传 PNG。电脑上也可以把皮肤拖进预览区。选好后点击 **生成**。
3. **调画面。** 在「编辑生成」里调姿势和大小。在「编辑背景」中选纯色、渐变、放射、12 种像素图案或上传图片。圆形会同时裁切人物和背景，圆外透明。
4. **保存。** 在预览下方选择分辨率，点击「保存图片」。浏览器没有开始下载时，在弹窗里点击蓝色的「点击此处」重试。

| 输入与输出 | 支持范围 |
| --- | --- |
| 皮肤 | PNG，64 × 64、64 × 32 或等比例高清皮肤。宽度是 64 的整数倍，最大 1024 px |
| 背景图片 | PNG、JPEG、WebP、GIF、BMP。上传文件每个最大 10 MiB |
| 导出尺寸 | 64、128、256、512、1024、2048 px |
| 文件格式 | 静态图用 PNG。Q版动画可导出 GIF 或 APNG |
| 界面语言 | 简体中文、English、日本語、한국어、Français、Deutsch |

<details>
<summary><b>🎨 想做圆形头像、透明表情或手持道具？</b></summary>

- **圆形头像**　选择圆形后，背景缩放最大为 100%。如果耳朵或手被裁掉，先把人物缩小，再调整位置。
- **透明表情**　选择透明背景后保存。做动画时可选 APNG 保留半透明边缘，或选 GIF 方便转发。
- **人物阴影**　两款侧身模型的「阴影渲染」控制人物明暗，「阴影深浅」控制脚下投影。把后者调到 0% 即可去掉投影。
- **立体外层**　3D 自定义默认开启「外层立体」，衣服和帽子的外层像素会向内延伸，与内层连接。
- **关节与姿势**　默认平滑连接肘部和膝盖。选择「整体」可调整图片缩放（30%–250%），头部、躯干和四肢可单独缩放（25%–200%）。原来的迷你挥手、趴姿和坐姿在「经典」里。切换预设会重设角度、位置和比例，保留表情、穿搭、物品与光照。
- **盔甲与服饰**　用「整套」统一穿戴或卸下，也可以分别设置头盔、胸甲、护腿和靴子。海龟壳和独立头饰只出现在头盔栏。圣诞帽、财神帽等可以单穿，也可以选择配套服装。仅显示头像时只提供头盔选项。
- **光照与场景**　环境光控制整体色调，阳光照亮朝向光源的部分。两者的强度和颜色可分别设置。
- **手持道具**　左右手可以分别选择内置物品，切换握法，微调角度和大小。选中三叉戟（#1153）会直接握住完整长戟。
- **参数化调节**　在 3D 面板底部导出或导入姿势 JSON。这里也能导入 3D 分享码，只替换参数，保留当前皮肤。

</details>

<a name="sharing"></a>

## 💌 分享参数

保存后点击 **复制分享码**，剪贴板里会有操作步骤和 8 位短码或完整 MC1 码。接收方可粘贴整段消息，编辑器会提取短码。

| 随码保存 | 需要重新提供 |
| --- | --- |
| 模型、姿势、表情、穿搭、光照、内置物品、背景参数、导出选项，以及使用的玩家 ID 和皮肤站域名（如有） | 本地上传的皮肤和背景图片。缺少上传素材时使用默认皮肤与背景 |

分享码可解码。发送前请确认愿意分享其中的玩家信息。官网在分享或保存时会记录参数码。访问统计包含来源域名和操作类型，详情见页脚「关于我们 → 隐私政策」。

> [!TIP]
> 机器人和插件可用 [MCCAG HTTP API V4.10.0](https://github.com/MCCAG/MCCAG-v4-Api#compatibility) 还原网页分享码，包括全部 24 个视角、像素表情与特色服饰。也可以给自己的皮肤套用 [12 套节日限定预设](https://github.com/MCCAG/MCCAG-v4-Api#holidays)。

<a name="development"></a>

## 🛠️ 本地开发与部署

**直接部署**　从[最新发行版](https://github.com/MCCAG/MCCAG-v4/releases/latest)下载 `MCCAG-v4-Website.zip`，将 `Website/` 内的文件放到站点根目录。压缩包已经构建，保留了延迟加载和静态资源版本。只想制作头像可以直接访问[在线编辑器](https://mccag.cn/)。

**自建站点**　使用自己的域名时，从源码修改 [serviceRoot](studio/environment.js)，在配套服务端允许新来源，再按下方步骤重新构建。官方服务有来源限制。灵感社区、登录和短码需要配套站点服务。独立的 [HTTP API](https://github.com/MCCAG/MCCAG-v4-Api) 用于程序出图，不能代替编辑器的站点服务。

### 本地预览

这是静态网站。浏览器直接加载 HTML、CSS 和 JavaScript 模块，Canvas 在本机绘制头像。准备好 Git 和 Python 3 即可预览。

```sh
git clone https://github.com/MCCAG/MCCAG-v4.git
cd MCCAG-v4
python -m http.server 8765 --bind 127.0.0.1
```

打开 [本地预览](http://127.0.0.1:8765/)，用示例皮肤或上传 PNG 开始制作。若系统使用 `python3` 命令，请把最后一行的 `python` 改为 `python3`。

### 检查与构建

在仓库根目录用 Node.js 22 或更高版本运行 `node tools/verify.mjs`。无需安装依赖，即可检查模型默认值、分享码与短码回退、静态页面、离线启动、缓存恢复、皮肤查询和导出时的参数快照。

**可选的生产构建**　将主站入口和渲染器打包，保留按需加载的模块。在仓库根目录安装构建依赖 `npm install --no-save --package-lock=false esbuild@0.25.12`，再执行 `node tools/build-fast.mjs ../MCCAG-v4-fast`。脚本只写入新的目录，已存在时会停止。先部署原项目，再把生成的文件按原路径覆盖。每次改动源码后应重新构建，脚本会更新缓存版本。线上无需安装 Node.js。

**单文件离线测试**　安装上面的 esbuild 后执行 `node tools/build-offline.mjs ../MCCAG-offline.html`。双击新生成的 HTML 即可用示例或本地 PNG 测试六种模型、保存图片和完整 MC1 参数。文件内嵌字体、语言和素材，不上报访问数据，不连接线上接口。正版 ID、皮肤站和服务器短码需在联网版测试。可在命令末尾追加本地广告目录，嵌入其中的 `Big.jpg` 和 `Small.jpg`。

### 更新多语言页面

[首页模板](tools/templates/home.html) 提供编辑器结构，[discovery.mjs](tools/discovery.mjs) 维护各语言的页面介绍与制作指南。编辑器的操作文案来自 [语言目录](Resources/Data/Languages)。改动后用 Node.js 22 或更高版本执行以下命令，再进行可选的生产构建。

```sh
node tools/pages.mjs
node tools/verify.mjs
```

根路径会自动选择语言。`/zh/`、`/en/`、`/ja/`、`/ko/`、`/fr/`、`/de/` 提供固定语言入口。中文指南在 `/guide/`，其他语言在对应目录的 `guide/` 下。检查脚本直接读取 HTML，核验规范地址、语言互链、结构化数据和站点地图。部署到其他域名时同步修改生成器、模板、检查脚本和服务端的域名。

[Nginx 示例](tools/nginx-site.inc) 适用于 MCCAG 主站。在 `server` 中优先设置 `index index.html Index.html;`，再把示例包含在通用资源规则前。预压缩文件需要 `gzip_static` 模块。先检查现有站点的 `location /` 和域名跳转，避免重复定义。部署时同时替换压缩文件和对应原文件。

### 更新示例图和装备

仓库已包含所需图片。改动示例皮肤或默认参数后，在本机安装 Playwright、Chromium 和 sharp，按需运行以下命令。

| 命令 | 更新内容 |
| --- | --- |
| `node tools/previews.mjs` | 电脑与手机各 6 张模型卡片、6 张编辑素材，以及 `studio/quick.js` 参数快照 |
| `node tools/previews.mjs --rig` | 只更新 3D 视角、服饰图集和参数快照 |
| `node tools/example-art.mjs` | 重绘制作指南中的示例图 |
| `node tools/check.mjs` | 检查模型默认值、视角预设与预览资源 |

装备图集由 `node tools/equipment.mjs <本地资源目录>/resource_pack/textures` 生成，需要 `@napi-rs/canvas` 与 `sharp`。只更新特色服饰时可在命令末尾加 `--keep-classic`，保留现有原版材质图标的像素和配色。请保留[素材来源说明](Resources/Equipment-NOTICE.txt)。在 [rig-options.js](studio/rig-options.js) 中追加表情和服饰时，保留已有编号，避免影响旧分享码。

节日按钮读取站点服务的 `siteinfo.recommendations` 和 `siteinfo.calendar`。按北京时间匹配日期，同一天有多条有效推荐时，列表中靠后的优先。更新[备用内容](Resources/Data/SiteFallback.json)时同步这两个字段，以便首次访问且服务暂时不可用时也能显示相应预设。

### 从第三代迁移

| 项目 | 第四代做法 |
| --- | --- |
| 启动和构建 | 无需 npm 构建步骤。直接发布 `index.html`、`studio/` 和 `Resources/`，保留大小写与相对路径 |
| 页面入口 | Linux 上检查默认首页顺序。如果旧的 `Index.html` 仍优先加载，请指向新入口并刷新首页缓存 |
| 站点服务 | [environment.js](studio/environment.js) 的 `serviceRoot` 指向站点服务根地址，末尾保留 `/`。自建服务需允许对应网页来源 |
| 内容与广告 | 页面打开时检查配置版本，复用未变化的内容。广告图片由站点服务提供。配套使用管理后台时，保留 [share-preview.html](share-preview.html) 供预览使用 |
| 访问统计 | 官网保留 Google Analytics。自部署前请检查 [index.html](index.html) 中的 `analytics` 区块，换成自己的配置 |
| 剪贴板 | 正式环境建议使用 HTTPS。拒绝剪贴板权限后仍可手动粘贴 |

站点服务提供皮肤代理、公告、广告排期、友链状态、语言目录和访问统计。从 V4.0 升级时需要同步更新站点服务，广告素材统一放在其 Ads/ 子目录。独立渲染 API 供外部应用调用，网页编辑器本身不依赖它。自部署时请按自己的服务配置和数据处理方式更新隐私说明。

<details>
<summary><b>🧩 技术架构与源码导航</b></summary>

| 模块 | 入口 |
| --- | --- |
| 页面、面板与下拉菜单 | [app.js](studio/app.js) · [editor.js](studio/editor.js) · [menus.js](studio/menus.js) · [studio.css](studio/studio.css) |
| 皮肤来源、像素与纹理 | [source.js](studio/source.js) · [资料解析](studio/skin-profile.js) · [skin.js](studio/skin.js) |
| 模型合成与背景 | [render.js](studio/render.js) · [patterns.js](studio/patterns.js) |
| 六款渲染器 | [前三款](studio/legacy.js) · [Q版侧身](studio/sprite.js) · [Q版动图](studio/chibi.js) · [3D](studio/rig.js) |
| 语言、模型卡片、手势与提示 | [locale.js](studio/locale.js) · [model-cards.js](studio/model-cards.js) · [gestures.js](studio/gestures.js) · [notices.js](studio/notices.js) |
| 换装和按需加载 | [equipment-picker.js](studio/equipment-picker.js) · [rig-assets.js](studio/rig-assets.js) · [armor.js](studio/armor.js) · [headwear.js](studio/headwear.js) |
| 视角、表情与特色服饰 | [pose-tiles.js](studio/pose-tiles.js) · [face-picker.js](studio/face-picker.js) · [expressions.js](studio/expressions.js) · [wardrobe.js](studio/wardrobe.js) · [wardrobe-hats.js](studio/wardrobe-hats.js) |
| 节日限定预设与动效 | [日期和配色](studio/season.js) · [试穿入口](studio/spotlight.js) · [彩带与爱心](studio/celebrate.js) |
| 物品与姿势 | [物品选择](studio/item-picker.js) · [物品渲染](studio/items.js) · [导入导出](studio/pose-controls.js) · [姿势格式](studio/rig-params.js) |
| 导出与分享 | [export.js](studio/export.js) · [formats.js](studio/formats.js) · [share.js](studio/share.js) · [share-panel.js](studio/share-panel.js) |
| 站点内容与本地化 | [站点缓存](studio/site.js) · [公告](studio/announcements.js) · [请求](studio/requests.js) · [备用内容](Resources/Data/SiteFallback.json) · [六种语言](Resources/Data/Languages) |

</details>

## 🙏 致谢与联系方式

感谢 [初代项目](https://github.com/Natsusomekeishi/MCCAG)、[第三代前端](https://github.com/MCCAG/MCCAG-v3) 的贡献者，以及提供创意、皮肤与反馈的玩家。

| 模型 | 灵感来源 |
| --- | --- |
| 不死图腾 · 复古风 · 2D 侧身 | [噪音回放](https://www.bilibili.com/video/BV1rB4y1F7dW/) · Minecraft Skin Avatar · [Henry Packs](https://www.youtube.com/watch?v=2_VWUkZH06g) |
| Q版 侧身 · Q版 GIF · 3D 自定义 | [SkinSprite Studio](https://sss.1m3.jp/) · [Dot Chibiko](https://dot-chibiko.chabo.tokyo/) · [MCSkins Avatar Maker](https://mcskins.top/avatar-maker) |

遇到问题？欢迎[提交 Issue](https://github.com/MCCAG/MCCAG-v4/issues)，附上模型、操作步骤、浏览器和截图。提交前请遮挡不想公开的玩家信息。

## 📄 许可证

项目代码沿用 [GNU GPL v3.0](LICENSE)。GIF 编码器 gifenc 采用 [MIT 许可](studio/gifenc.LICENSE.txt)。Minecraft 名称、物品图标及其他第三方素材归各自权利人所有。

---

<div align="center">

**喜欢 MCCAG？欢迎点亮一颗 ⭐ Star**

Made with ❤️ by [Keishi](https://github.com/Natsusomekeishi) & [LonelySail](https://github.com/Lonely-Sails/)

[项目主页](https://github.com/MCCAG/) · [QQ 交流群 597688340](https://qm.qq.com/q/apvmPE1Wes) · [爱发电](https://afdian.com/a/Keishi/)

</div>
