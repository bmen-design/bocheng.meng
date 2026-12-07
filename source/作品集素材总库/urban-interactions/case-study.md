# Urban Interactions, UABB｜用城市的声音，画出一场建筑展的视觉系统
**Drawing an architecture biennale out of the sounds of the city**

<!-- 首屏用白天站台的双海报情境，再接室内横幅及动态双站牌；首图、影片全宽。 -->
[![阳光下的站台双联海报：由城市声谱生成的黑白声形主视觉](images/platform-poster-pair.png)](images/platform-poster-pair.png)

[![室内站点展示效果图：超大中英双语展名与高密度黑色声形穿行于人流之中](images/station-display.png)](images/station-display.png)

<video controls playsinline preload="metadata" src="images/04-posters-in-motion.mp4"></video>

*从街头静态站牌到动态屏幕：让看不见的城市声景，成为整场双年展最鲜明的图形语言。 / From sunlit transit shelters to motion displays: turning invisible urban soundscapes into the biennale's visual signature.*

| 维度 / Field | 说明 / Details |
| --- | --- |
| **时间与背景 / Context** | 2021 年 2–5 月 · 2019 深港城市／建筑双城双年展「城市交互」个人展览视觉概念 / Feb–May 2021 · Personal exhibition concept for UABB *Urban Interactions* |
| **角色与范围 / Role & Scope** | 孟播成（独立设计）/ Bocheng Meng (Sole Designer) · 概念策略、生成视觉系统（p5.js）、空间导视、宣传动态与声音档案 App |
| **指导教师 / Instructors** | Shawn Hasto、Anthony Scerri |

## 项目概览 / Overview

如果一场建筑展的全部视觉素材，不来自建筑图纸，而来自城市里的声音，海报上会长出什么？

What happens when an architecture biennale builds its identity not from blueprints, but from the sounds of the street?

以 2019 年深港城市／建筑双城双年展「城市交互」为题，我建立了一套**双向转译的声形系统**。在街头，一段环境录音被放大为铺满广告牌的黑白声形，隔着马路也能一眼分辨；在手机里，这套关系彻底反转——观众凭形状挑中一个符号，再听回它背后的城市现场。

Taking the 2019 UABB *Urban Interactions* theme as my brief, I built a **two-way sound-to-shape system**. On the street, recordings become bold black-and-white silhouettes that carry across traffic. On a phone, the sequence reverses: visitors browse by shape first, then listen back to the place it came from.

---

## 01 · 声音研究 · Sound Research：波形记录物理信号，手绘补上人的听觉联想

起点源于一次切身的听觉冲击——北京与纽约在耳朵里听起来截然不同。我录下四段不同城市地点的声音放给志愿者，请他们**不看波形，直接画出听到的感觉**。波形只忠实记录声压起伏，而人的手绘暴露出更丰富的质感：有的声音是一团缠绕的线，有的是细碎的散点，有的则是几乎停滞的平直横线。这些主观听感直接沉淀为整套黑白声形的密度、方向与轮廓词典。

The project began with a simple contrast: Beijing and New York sound like two different worlds. I recorded four urban sounds and asked volunteers to draw what they heard blind. While waveforms only track signal amplitude, human sketches revealed texture—tangled knots, scattered grain, or flat hovering lines. Those drawings became the morphological grammar for every graphic that followed.

<!-- 两张研究原板。先是主题起点，再是四段采音、志愿者听感手绘及设计整理。可放大看箭头和手迹。 -->
[![声音研究起点：比较北京与纽约的城市听觉肌理差异](images/city-listening-research.png)](images/city-listening-research.png)

[![四段城市录音波形、志愿者听感手绘与黑白声形系统化提炼](images/voices-to-drawings.png)](images/voices-to-drawings.png)

*从听觉到图形词典：用志愿者的直觉手绘校正机械波形，提炼出疏密与质感各异的声形母体。 / From listening to form: pairing raw waveforms with volunteer sketches to build a richer graphic vocabulary.*

---

## 02 · 生成图形系统 · Graphic System：用麦克风和 p5.js 直接画图

为了把声音实时转化为可延展的海报图形，我编写了两份 **p5.js 生成草图**，实时读取麦克风频谱并驱动纵向堆叠的细长椭圆宽度——一版错开左端生成不规则切面，另一版沿中轴对称展开形成饱满轮廓。这套算法延展为海报上的密集圆环、断裂竖列与波动带状结构。

To turn live audio into scalable posters, I wrote two **p5.js sketches** that map microphone spectrum data onto stacked thin ellipses—one offsetting left edges for jagged drift, the other expanding symmetrically from a centre axis. Extending that logic produced the dense rings, broken columns, and shifting bands across the poster family.

**在变动中锁死阅读锚点：** 声形越密集、越动态，展讯就越不能跟着漂移。我将中英展名锚定在左上角，把场馆与策展人信息落在浅色条块之上——无论背后的黑白声纹如何剧烈变化，观众查找展览信息的视线落点始终不变。

**Fixed anchors over moving forms:** The denser and more kinetic the sound graphic becomes, the steadier the typography must stay. Anchoring the bilingual title top-left and setting venue details on crisp light strips carves out a reliable reading layer over shifting black noise.

<!-- 系列先全宽，随后两份代码草图保持可放大的原图；桌面可并列，移动端顺读。 -->
[![主视觉海报家族：一张核心构图与六款声形变体](images/01-poster-family.png)](images/01-poster-family.png)

[![p5.js 生成草图 1：麦克风频谱驱动左端错位排布](images/02-sound-sketch-offset.png)](images/02-sound-sketch-offset.png)

[![p5.js 生成草图 2：麦克风频谱驱动沿中轴对称生长](images/03-sound-sketch-centred.png)](images/03-sound-sketch-centred.png)

*用代码承接声音变量：两套 p5.js 频谱生成规则，为海报家族提供无穷且同源的轮廓变化。 / Generative rules in p5.js: two spectrum-mapping algorithms producing endless yet unmistakably related silhouettes.*

<!-- 两套三联海报可并排，竖版原始 GIF 独立窄幅居中播放。保留原始循环，不放大裁掉站牌边缘。 -->
[![横线声形三联海报：测试展讯条块在流动线条中的可读性](images/poster-set-lines.png)](images/poster-set-lines.png)

[![点阵与圆形声形三联海报：测试高密度图形下的排版秩序](images/poster-set-dots.png)](images/poster-set-dots.png)

[![公交站牌动态海报局部循环效果](images/single-shelter-motion.gif)](images/single-shelter-motion.gif)

*动态海报信息测试：不论图形聚散或律动，展名、UABB 徽标与二维码始终落在固定坐标。 / Motion typography tests: keeping titles, the UABB mark, and QR entry fixed while the sound field breathes behind them.*

---

## 03 · 空间与周边应用 · Exhibition Identity：图形随载体伸缩，信息按场景反转主次

从高悬街头的灯箱、窄长路灯柱，到观众手里的帆布袋与入场腕带，声形的尺度与方向完全顺应物理媒介的proportions——夜间灯箱竖排点阵借暗处留白，窄立柱顺柱身旋转文字与圆点，两条腕带则用同样的狭长条幅演化出截然不同的节奏；真正把整套系统拧成一股绳的，是始终如一的双语展名与方形 UABB 徽标。

Across street lightboxes, narrow poles, totes, and wristbands, each sound mark adapts its density and direction to the object's proportions—while the bilingual title and compact UABB square hold the family together.

<!-- 两张街头应用连续呈现，再将布袋和两款腕带作为一组；原图不裁边。 -->
[![城市街头双联道旗：声形在天空与树影背景下保持高辨识度](images/street-banners.png)](images/street-banners.png)

[![混凝土墙面四联竖版海报阵列](images/four-poster-wall.png)](images/four-poster-wall.png)

[![城市街头巨幅竖向展览广告牌](images/city-billboard.png)](images/city-billboard.png)

[![夜间街头灯箱应用：借环境暗部衬托纵向点阵声形](images/street-lightbox.png)](images/street-lightbox.png)

[![窄幅街头立柱导视：文字与圆点顺柱体纵向延展](images/street-pole.png)](images/street-pole.png)

[![展览折页印刷品：封面以高密度圆形声纹居中定调](images/printed-programme.png)](images/printed-programme.png)

[![展览帆布袋应用：细密圆形声形铺满布面](images/sound-tote.png)](images/sound-tote.png)

[![两款入场腕带：同一狭长比例下的密点与节奏圆点变体](images/exhibition-wristbands.png)](images/exhibition-wristbands.png)

**身份牌与织物的主次反转：** 在展览现场，工作人员首先辨认的是身份而非展名。因此证件卡将 `MEDIA`、`ARTIST`、`VOLUNTEER` 放大至主导层级，仅在顶部保留轻量展览图形；回到织物周边，视觉主次再次反转——两只布袋以等大尺度展示不同声形，袖口布标则将一整段声音极简提炼为五道黑色笔画。

**Reversing hierarchy by function:** On event passes, role beats branding—*MEDIA*, *ARTIST*, and *VOLUNTEER* take over the card while the exhibition mark retreats to the top. On textiles, the balance flips back: paired totes showcase contrasting full-scale sound marks, while a sleeve patch distils an entire recording down to five black strokes.

<!-- 三件物件连续呈现：身份牌、两只袋子的正面对照、缝在袖口的布标。 -->
[![媒体、艺术家与志愿者身份牌：放大职能识别，克制处理展览图形](images/role-passes.png)](images/role-passes.png)

[![双款展览帆布袋：同一尺度下对照截然不同的城市声形](images/paired-totes.png)](images/paired-totes.png)

[![袖口极简布标：将一段声形极限提炼为五道黑色笔画](images/cuff-patch.png)](images/cuff-patch.png)

---

## 04 · 声音档案应用 · Sound Archive App：边走边录，再把声音变成带得走的礼物

「突然听见值得录下的声音」和「几天后回来找一段录音」是两种完全不同的使用状态。前者发生在行进间，容不得层层菜单——因此我将录音键锁在屏幕底部正中单手可及的位置，录制态只保留时长、暂停与取消。回访时则提供两条记忆通道：**记得地点，就从地图（Gallery）回溯；记得形态，就从声形列表（Sound graphics）直接点播**。

Catching a fleeting sound while walking demands zero menu friction; returning days later requires memory hooks. I pinned the record button at thumb-reach bottom centre with only elapsed time, pause, and cancel during capture. For playback, visitors follow whichever memory stuck first: **where they were (map)** or **what the sound looked like (shape archive)**.

体验的闭环落在**实体带走**：听完一段录音，观众可以把它生成的声形放到空白靠垫上自由缩放与旋转，最后生成核销二维码领取定制周边——原本铺满城市广告牌的宏大声形，最终变成观众亲手排版、带回客厅的一件日常之物。

The experience closes in the physical world: after listening, visitors place their chosen sound shape onto a blank cushion, scale or rotate it to taste, and generate a QR code for pickup—shrinking a billboard-scale city sound into a personal object they composed themselves.

<!-- 手持情境、流程图、录制界面、归档与定制连排。两张四屏板纵向阅读，各保留全尺寸入口。 -->
[![户外单手录音手持情境：一键开始与极简计时界面](images/05-handheld-recorder.png)](images/05-handheld-recorder.png)

[![完整交互流程：从现场采音、回溯播放到礼品定制与二维码核销](images/06-recording-to-playback-flow.png)](images/06-recording-to-playback-flow.png)

[![应用核心界面：启动页、声形主页、导航菜单与实时录制态](images/07-recording-screens.png)](images/07-recording-screens.png)

[![档案与礼品定制界面：缩略图索引、单条回放、周边选品与声形排版](images/08-archive-and-object-customisation.png)](images/08-archive-and-object-customisation.png)

<!-- 此组补足实际画出的操作状态：存录音、在地图按位置回听、改礼品大小，再回到手持预览。四屏原板允许点开。 -->
[![录音收尾状态：即时生成声形并提供保存或删除确认](images/record-save-or-delete.png)](images/record-save-or-delete.png)

[![双入口回听界面：声形网格、带声形图钉的地图视图与单条播放器](images/archive-map-playback.png)](images/archive-map-playback.png)

[![靠垫礼品缩放定制：同一声形可在铺满与偏置留白之间自由切换](images/gift-resizing.png)](images/gift-resizing.png)

[![礼品排版调整的手持真实预览](images/gift-preview-in-hand.png)](images/gift-preview-in-hand.png)

*闭环体验：采集城市声音 → 按地点或形态回溯 → 亲手排版成可带走的实体纪念品。 / Closing the loop: record the city, rediscover by map or silhouette, and turn a fleeting sound into a custom object.*
