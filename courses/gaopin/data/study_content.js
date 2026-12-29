/* 高频电子线路期末快速复习站 — 考纲精讲、纸质大题解析、三大计算母题与考前速记表
 * 内容严格对照文件夹内 01_考纲与复习重点、02_课件PPT(第1-5章)、05_纸质考题与电路图照片
 */

window.STUDY_CONTENT = {
  examInfo: {
    title: "信工高频电子线路 期末题型与分值",
    items: [
      { label: "单选题", detail: "15 小题 × 2 分", score: 30, note: "约 2 题不在题库；务必把字母填入答题表" },
      { label: "判断题", detail: "10 小题 × 1 分", score: 10, note: "核心概念与典型结论辨析" },
      { label: "问答与作图", detail: "6 小题 × 5 分", score: 30, note: "框图、交流通路/高频等效、波形频谱、失真分析" },
      { label: "计算题", detail: "3 小题 × 10 分", score: 30, note: "并联谐振、功放折线近似、乘法器框图综合" }
    ]
  },

  syllabus: [
    {
      id: 1,
      chapter: "ch2",
      chapterName: "第2章",
      title: "并联谐振回路的幅频和相频特性图",
      typeTag: "作图必背",
      keyFormula: "ω₀ = 1/√(LC)，Q₀ = ω₀L/r = 1/(ω₀Cr)，Rₚ = Q₀ω₀L = L/(Cr)，B₀.₇ = f₀/Q_L",
      points: [
        "幅频特性 |Z(f)| / Rₚ = 1 / √(1 + Q²(f/f₀ − f₀/f)²)：曲线左右略不对称，在 f = f₀ 处达到最大值 1（|Z|=Rₚ）；当 |Z| 下降到 0.707 Rₚ 时对应的两个频率点 f₁、f₂ 之间的宽度为通频带 B₀.₇ = f₀ / Q_L。",
        "相频特性 φ(f) = −arctan(Q(f/f₀ − f₀/f))：在 f = f₀ 处过零点（纯阻性，φ = 0°）；当 f < f₀ 时回路呈<strong>感性</strong>（电压超前电流，φ > 0°）；当 f > f₀ 时回路呈<strong>容性</strong>（电流超前电压，φ < 0°）。",
        "品质因数 Q 越大：幅频曲线越尖锐，选频性越好，但通频带 B₀.₇ 越窄；相频曲线在 f₀ 附近下降越陡。"
      ],
      tips: "作图三要素：① 坐标轴与归一化峰值 1、0.707 虚线及 f₁/f₀/f₂；② 相频曲线 +90° → 0° → −90° 单调递减；③ 务必标出感性区（f < f₀）与容性区（f > f₀）。",
      svg: `<svg viewBox="0 0 640 210" class="diagram-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="arr1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>
        <!-- Amplitude plot -->
        <g transform="translate(40,20)">
          <line x1="0" y1="150" x2="255" y2="150" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr1)"/>
          <line x1="15" y1="160" x2="15" y2="5" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr1)"/>
          <text x="242" y="168" font-size="12" fill="currentColor">f</text>
          <text x="22" y="14" font-size="11" fill="currentColor">|Z|/Rₚ</text>
          <text x="2" y="34" font-size="11" fill="currentColor">1</text>
          <text x="-14" y="72" font-size="10" fill="currentColor">0.707</text>
          <!-- Peak & 0.707 guides -->
          <line x1="15" y1="30" x2="130" y2="30" stroke="#94a3b8" stroke-dasharray="4,3" stroke-width="1"/>
          <line x1="15" y1="68" x2="180" y2="68" stroke="#94a3b8" stroke-dasharray="4,3" stroke-width="1"/>
          <line x1="130" y1="30" x2="130" y2="150" stroke="#2563eb" stroke-dasharray="4,3" stroke-width="1"/>
          <line x1="94" y1="68" x2="94" y2="150" stroke="#f59e0b" stroke-dasharray="3,3" stroke-width="1"/>
          <line x1="166" y1="68" x2="166" y2="150" stroke="#f59e0b" stroke-dasharray="3,3" stroke-width="1"/>
          <!-- Resonance curve -->
          <path d="M 22 146 Q 75 135 94 68 Q 112 30 130 30 Q 148 30 166 68 Q 190 132 242 146" fill="none" stroke="#2563eb" stroke-width="2.5"/>
          <line x1="94" y1="128" x2="166" y2="128" stroke="#f59e0b" stroke-width="1.5" marker-start="url(#arr1)" marker-end="url(#arr1)"/>
          <text x="117" y="123" font-size="10" fill="#d97706" font-weight="600">B₀.₇</text>
          <text x="87" y="165" font-size="11" fill="#d97706">f₁</text>
          <text x="124" y="165" font-size="11" fill="#2563eb" font-weight="700">f₀</text>
          <text x="160" y="165" font-size="11" fill="#d97706">f₂</text>
          <text x="72" y="183" font-size="12" fill="currentColor" font-weight="600">幅频特性曲线</text>
        </g>
        <!-- Phase plot -->
        <g transform="translate(345,20)">
          <line x1="0" y1="85" x2="255" y2="85" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr1)"/>
          <line x1="15" y1="160" x2="15" y2="5" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr1)"/>
          <text x="242" y="102" font-size="12" fill="currentColor">f</text>
          <text x="22" y="14" font-size="11" fill="currentColor">φ(f)</text>
          <text x="-16" y="34" font-size="10" fill="currentColor">+90°</text>
          <text x="-16" y="142" font-size="10" fill="currentColor">-90°</text>
          <line x1="15" y1="30" x2="245" y2="30" stroke="#94a3b8" stroke-dasharray="3,3" stroke-width="1"/>
          <line x1="15" y1="138" x2="245" y2="138" stroke="#94a3b8" stroke-dasharray="3,3" stroke-width="1"/>
          <path d="M 22 33 Q 75 35 100 50 Q 118 65 130 85 Q 142 105 160 120 Q 185 135 242 136" fill="none" stroke="#10b981" stroke-width="2.5"/>
          <circle cx="130" cy="85" r="3.5" fill="#10b981"/>
          <text x="124" y="76" font-size="11" fill="#059669" font-weight="700">f₀</text>
          <text x="48" y="68" font-size="11" fill="#059669">感性区(φ&gt;0)</text>
          <text x="160" y="68" font-size="11" fill="#ef4444">容性区(φ&lt;0)</text>
          <text x="72" y="183" font-size="12" fill="currentColor" font-weight="600">相频特性曲线</text>
        </g>
      </svg>`
    },
    {
      id: 2,
      chapter: "ch5",
      chapterName: "第5章",
      title: "框图（乘法器）能实现什么功能？已知输入频谱，画出输出频谱",
      typeTag: "频谱搬移",
      keyFormula: "u₀(t) = k·u₁(t)·u₂(t)；cosω₁t · cosω₂t = ½[cos(ω₁+ω₂)t + cos(ω₁−ω₂)t]",
      points: [
        "模拟乘法器的核心功能是<strong>频谱线性搬移</strong>：将输入信号频谱以 ±f_c（或 ±f_L）为中心整体搬移，不产生新的失真分量。",
        "典型应用三合一：① <strong>调制</strong>（低频基带 + 高频载波 → 搬移至高频，无直流偏置为 DSB，加直流偏置 U_Q 为 AM）；② <strong>混频/变频</strong>（高频已调波 × 本振 → 经中频 BPF 取出差频 f_I = f_L − f_s）；③ <strong>同步检波</strong>（已调波 × 同频同相载波 → 经 LPF 恢复低频调制信号）。",
        "画输出频谱步骤：把输入信号每根谱线（包括负频率部分）分别左移和右移参考频率 f_c，幅度乘以相应系数（通常 × ½·k·U_m）。"
      ],
      tips: "做题先看清后级滤波器：无滤波器输出和频+差频；接 BPF（中心 f_I）是混频；接 LPF 是同步检波；接带通边带滤波器是 SSB。",
      svg: `<svg viewBox="0 0 640 165" class="diagram-svg" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(20,25)">
          <line x1="0" y1="95" x2="170" y2="95" stroke="currentColor" stroke-width="1.5"/>
          <line x1="85" y1="100" x2="85" y2="15" stroke="currentColor" stroke-width="1.2"/>
          <polygon points="60,95 85,35 110,95" fill="rgba(37,99,235,0.22)" stroke="#2563eb" stroke-width="2"/>
          <text x="50" y="112" font-size="10" fill="currentColor">-F</text>
          <text x="82" y="112" font-size="10" fill="currentColor">0</text>
          <text x="108" y="112" font-size="10" fill="currentColor">+F</text>
          <text x="42" y="132" font-size="11" fill="currentColor" font-weight="600">输入基带频谱 UΩ(f)</text>
        </g>
        <g transform="translate(215,50)">
          <circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="2"/>
          <line x1="15" y1="15" x2="49" y2="49" stroke="currentColor" stroke-width="2"/>
          <line x1="49" y1="15" x2="15" y2="49" stroke="currentColor" stroke-width="2"/>
          <text x="8" y="-8" font-size="11" fill="currentColor">× cos(2πf_c t)</text>
          <line x1="-22" y1="32" x2="6" y2="32" stroke="currentColor" stroke-width="1.5"/>
          <line x1="58" y1="32" x2="90" y2="32" stroke="currentColor" stroke-width="1.5"/>
          <polygon points="88,27 98,32 88,37" fill="currentColor"/>
        </g>
        <g transform="translate(335,25)">
          <line x1="0" y1="95" x2="285" y2="95" stroke="currentColor" stroke-width="1.5"/>
          <line x1="142" y1="100" x2="142" y2="15" stroke="currentColor" stroke-width="1.2"/>
          <polygon points="38,95 65,55 92,95" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="2"/>
          <polygon points="192,95 219,55 246,95" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="2"/>
          <text x="54" y="112" font-size="10" fill="#059669">-f_c</text>
          <text x="139" y="112" font-size="10" fill="currentColor">0</text>
          <text x="208" y="112" font-size="10" fill="#059669">+f_c</text>
          <text x="174" y="112" font-size="9" fill="currentColor">f_c-F</text>
          <text x="240" y="112" font-size="9" fill="currentColor">f_c+F</text>
          <text x="72" y="132" font-size="11" fill="currentColor" font-weight="600">搬移后输出频谱 (DSB 例)</text>
          <text x="90" y="42" font-size="10" fill="#64748b">若为 AM，则在 ±f_c 处多出载波谱线</text>
        </g>
      </svg>`
    },
    {
      id: 3,
      chapter: "ch2",
      chapterName: "第2章",
      title: "画高频等效电路（放大器，先画交流通路）",
      typeTag: "作图高频",
      keyFormula: "y 参数等效：i₁ = yᵢₑu₁ + yᵣₑu₂，i₂ = y_{fe}u₁ + yₒₑu₂",
      points: [
        "<strong>第一步：画交流通路</strong>。将所有直流电源（+V_CC 等）视为交流接地；将耦合电容、旁路电容（C_b、C_e、C_c）视为<strong>交流短路</strong>；将高频扼流圈（RFC/L_c）视为<strong>交流开路</strong>；<strong>谐振电容绝不能短路</strong>！",
        "<strong>第二步：替换晶体管模型</strong>。高频小信号放大器常采用 y 参数四端等效电路（输入端 g_ie ∥ C_ie 与受控源 y_re·u₂；输出端受控源 y_fe·u₁ 与 g_oe ∥ C_oe）。",
        "<strong>第三步：接入部分接入折合</strong>。把信号源内阻 R_s、后级负载 R_L（或输入电阻）按接入系数 p₁、p₂ 折算到并联谐振回路两端。"
      ],
      tips: "写等效电路时别忘了标注 b、e、c 三个极点位置，以及输入端电压 u_be 与输出端受控电流源方向 y_fe·u_be。",
      svg: `<svg viewBox="0 0 640 165" class="diagram-svg" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(30,20)">
          <text x="0" y="12" font-size="11" fill="#2563eb" font-weight="600">输入回路(b-e)</text>
          <text x="200" y="12" font-size="11" fill="#10b981" font-weight="600">晶体管 y 参数模型</text>
          <text x="455" y="12" font-size="11" fill="#f59e0b" font-weight="600">并联谐振负载(c-e)</text>
          <!-- Input -->
          <line x1="10" y1="45" x2="120" y2="45" stroke="currentColor" stroke-width="1.6"/>
          <line x1="10" y1="115" x2="540" y2="115" stroke="currentColor" stroke-width="1.6"/>
          <circle cx="25" cy="80" r="14" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <line x1="25" y1="45" x2="25" y2="66" stroke="currentColor" stroke-width="1.5"/>
          <line x1="25" y1="94" x2="25" y2="115" stroke="currentColor" stroke-width="1.5"/>
          <text x="15" y="84" font-size="10" fill="currentColor">uᵢ</text>
          <rect x="65" y="62" width="18" height="36" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <line x1="74" y1="45" x2="74" y2="62" stroke="currentColor" stroke-width="1.5"/>
          <line x1="74" y1="98" x2="74" y2="115" stroke="currentColor" stroke-width="1.5"/>
          <text x="56" y="108" font-size="10" fill="currentColor">Rₛ</text>
          <!-- y box dashed -->
          <rect x="120" y="30" width="285" height="95" rx="6" fill="rgba(16,185,129,0.06)" stroke="#10b981" stroke-dasharray="5,3" stroke-width="1.5"/>
          <text x="112" y="42" font-size="11" fill="currentColor" font-weight="700">b</text>
          <text x="408" y="42" font-size="11" fill="currentColor" font-weight="700">c</text>
          <text x="258" y="135" font-size="11" fill="currentColor" font-weight="700">e (公共端)</text>
          <!-- gie + Cie -->
          <rect x="150" y="62" width="18" height="34" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <line x1="159" y1="45" x2="159" y2="62" stroke="currentColor" stroke-width="1.5"/>
          <line x1="159" y1="96" x2="159" y2="115" stroke="currentColor" stroke-width="1.5"/>
          <text x="132" y="82" font-size="10" fill="currentColor">gᵢₑ</text>
          <line x1="120" y1="45" x2="215" y2="45" stroke="currentColor" stroke-width="1.5"/>
          <circle cx="215" cy="79" r="14" fill="none" stroke="#10b981" stroke-width="1.5"/>
          <line x1="215" y1="45" x2="215" y2="65" stroke="#10b981" stroke-width="1.5"/>
          <line x1="215" y1="93" x2="215" y2="115" stroke="#10b981" stroke-width="1.5"/>
          <text x="192" y="109" font-size="10" fill="#059669">yᵣₑu₂</text>
          <!-- yfe source -->
          <line x1="295" y1="45" x2="540" y2="45" stroke="currentColor" stroke-width="1.6"/>
          <circle cx="305" cy="79" r="14" fill="none" stroke="#10b981" stroke-width="1.5"/>
          <line x1="305" y1="45" x2="305" y2="65" stroke="#10b981" stroke-width="1.5"/>
          <line x1="305" y1="93" x2="305" y2="115" stroke="#10b981" stroke-width="1.5"/>
          <text x="278" y="109" font-size="10" fill="#059669">y_{fe}u₁</text>
          <!-- goe -->
          <rect x="358" y="62" width="18" height="34" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <line x1="367" y1="45" x2="367" y2="62" stroke="currentColor" stroke-width="1.5"/>
          <line x1="367" y1="96" x2="367" y2="115" stroke="currentColor" stroke-width="1.5"/>
          <text x="380" y="82" font-size="10" fill="currentColor">yₒₑ</text>
          <!-- Load tank -->
          <line x1="455" y1="45" x2="455" y2="65" stroke="#f59e0b" stroke-width="1.6"/>
          <path d="M455,65 C462,65 462,73 455,73 C462,73 462,81 455,81 C462,81 462,89 455,89" fill="none" stroke="#f59e0b" stroke-width="1.6"/>
          <line x1="455" y1="89" x2="455" y2="115" stroke="#f59e0b" stroke-width="1.6"/>
          <text x="436" y="82" font-size="10" fill="#d97706">L</text>
          <line x1="495" y1="45" x2="495" y2="75" stroke="#f59e0b" stroke-width="1.6"/>
          <line x1="485" y1="75" x2="505" y2="75" stroke="#f59e0b" stroke-width="2"/>
          <line x1="485" y1="82" x2="505" y2="82" stroke="#f59e0b" stroke-width="2"/>
          <line x1="495" y1="82" x2="495" y2="115" stroke="#f59e0b" stroke-width="1.6"/>
          <text x="508" y="82" font-size="10" fill="#d97706">C</text>
          <rect x="530" y="62" width="16" height="34" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <line x1="538" y1="45" x2="538" y2="62" stroke="currentColor" stroke-width="1.5"/>
          <line x1="538" y1="96" x2="538" y2="115" stroke="currentColor" stroke-width="1.5"/>
          <text x="550" y="82" font-size="10" fill="currentColor">Rₗ</text>
        </g>
      </svg>`
    },
    {
      id: 4,
      chapter: "ch5",
      chapterName: "第5章",
      title: "已知调制信号和载波信号，画出不同调制度的 AM 及 DSB 波形图和频谱图",
      typeTag: "作图高频",
      keyFormula: "AM: U_cm(1 + m_a cosΩt)cosω_c t；DSB: k·U_Ωm·U_cm cosΩt cosω_c t",
      points: [
        "<strong>AM（m_a &lt; 1，正常调幅）</strong>：包络不交叉，U_max = U_cm(1 + m_a)，U_min = U_cm(1 − m_a)；频谱含 3 根谱线：f_c（高度 U_cm）、f_c ± F（高度 ½ m_a U_cm）。",
        "<strong>AM（m_a = 1，满调幅）</strong>：包络谷点刚好触及 0，U_max = 2U_cm，U_min = 0；边频高度为 ½ U_cm。",
        "<strong>AM（m_a &gt; 1，过调制）</strong>：包络出现交叉/反相，包络检波会产生严重失真；频谱仍只有 3 根线（注意：不是产生新谐波）。",
        "<strong>DSB（双边带，抑制载波）</strong>：包络形状是 |cosΩt|，<strong>在调制信号过零点处高频载波发生 180° 相位反转</strong>；频谱中<strong>没有载波 f_c 谱线</strong>，只有上下边频 f_c ± F。"
      ],
      tips: "考场画图加分点：AM 一定要先用虚线画上下包络线，再往里填高频正弦；DSB 务必用箭头标出过零点“反相”。",
      svg: `<svg viewBox="0 0 640 185" class="diagram-svg" xmlns="http://www.w3.org/2000/svg">
        <!-- AM waveform -->
        <g transform="translate(20,18)">
          <text x="20" y="10" font-size="11" fill="#2563eb" font-weight="600">AM 波形 (m_a &lt; 1)</text>
          <line x1="0" y1="60" x2="185" y2="60" stroke="#94a3b8" stroke-width="1"/>
          <path d="M0,32 Q45,12 90,32 Q135,52 180,32" fill="none" stroke="#f59e0b" stroke-dasharray="4,3" stroke-width="1.3"/>
          <path d="M0,88 Q45,108 90,88 Q135,68 180,88" fill="none" stroke="#f59e0b" stroke-dasharray="4,3" stroke-width="1.3"/>
          <path d="M0,60 L7,30 L14,90 L21,25 L28,95 L35,21 L42,99 L49,21 L56,99 L63,25 L70,95 L77,30 L84,90 L91,34 L98,86 L105,39 L112,81 L119,43 L126,77 L133,43 L140,77 L147,40 L154,80 L161,36 L168,84 L175,32 L182,88" fill="none" stroke="#2563eb" stroke-width="1.3"/>
          <text x="5" y="128" font-size="10" fill="currentColor">U_max = U_cm(1+m_a)</text>
          <text x="112" y="128" font-size="10" fill="currentColor">U_min</text>
          <!-- AM spectrum -->
          <line x1="15" y1="158" x2="175" y2="158" stroke="currentColor" stroke-width="1.2"/>
          <line x1="95" y1="158" x2="95" y2="136" stroke="#2563eb" stroke-width="2.5"/>
          <line x1="60" y1="158" x2="60" y2="147" stroke="#f59e0b" stroke-width="2"/>
          <line x1="130" y1="158" x2="130" y2="147" stroke="#f59e0b" stroke-width="2"/>
          <text x="48" y="168" font-size="9" fill="currentColor">f_c-F</text>
          <text x="90" y="168" font-size="9" fill="#2563eb">f_c</text>
          <text x="119" y="168" font-size="9" fill="currentColor">f_c+F</text>
        </g>
        <!-- AM overmod -->
        <g transform="translate(228,18)">
          <text x="18" y="10" font-size="11" fill="#ef4444" font-weight="600">AM 过调制 (m_a &gt; 1)</text>
          <line x1="0" y1="60" x2="185" y2="60" stroke="#94a3b8" stroke-width="1"/>
          <path d="M0,25 Q45,5 90,60 Q135,110 180,60" fill="none" stroke="#ef4444" stroke-dasharray="4,3" stroke-width="1.2"/>
          <path d="M0,95 Q45,115 90,60 Q135,10 180,60" fill="none" stroke="#ef4444" stroke-dasharray="4,3" stroke-width="1.2"/>
          <path d="M0,60 L10,20 L20,100 L30,14 L40,106 L50,15 L60,105 L70,30 L80,90 L90,60 L100,48 L110,72 L120,38 L130,82 L140,36 L150,84 L160,46 L170,74 L180,60" fill="none" stroke="#ef4444" stroke-width="1.3"/>
          <text x="10" y="128" font-size="10" fill="#ef4444">包络交叉，产生反相与失真</text>
          <!-- AM overmod spectrum -->
          <line x1="15" y1="158" x2="175" y2="158" stroke="currentColor" stroke-width="1.2"/>
          <line x1="95" y1="158" x2="95" y2="140" stroke="#ef4444" stroke-width="2.5"/>
          <line x1="60" y1="158" x2="60" y2="134" stroke="#ef4444" stroke-width="2"/>
          <line x1="130" y1="158" x2="130" y2="134" stroke="#ef4444" stroke-width="2"/>
          <text x="48" y="168" font-size="9" fill="currentColor">f_c-F</text>
          <text x="90" y="168" font-size="9" fill="#ef4444">f_c</text>
          <text x="119" y="168" font-size="9" fill="currentColor">f_c+F</text>
        </g>
        <!-- DSB waveform -->
        <g transform="translate(436,18)">
          <text x="20" y="10" font-size="11" fill="#10b981" font-weight="600">DSB 波形 (无载波)</text>
          <line x1="0" y1="60" x2="185" y2="60" stroke="#94a3b8" stroke-width="1"/>
          <path d="M0,60 Q45,5 90,60 Q135,5 180,60" fill="none" stroke="#10b981" stroke-dasharray="4,3" stroke-width="1.2"/>
          <path d="M0,60 Q45,115 90,60 Q135,115 180,60" fill="none" stroke="#10b981" stroke-dasharray="4,3" stroke-width="1.2"/>
          <path d="M0,60 L10,36 L20,86 L30,19 L40,101 L50,19 L60,101 L70,36 L80,86 L90,60 L100,86 L110,36 L120,101 L130,19 L140,101 L150,19 L160,86 L170,36 L180,60" fill="none" stroke="#10b981" stroke-width="1.3"/>
          <text x="28" y="128" font-size="10" fill="#059669">过零点处 180° 反相！</text>
          <!-- DSB spectrum -->
          <line x1="15" y1="158" x2="175" y2="158" stroke="currentColor" stroke-width="1.2"/>
          <line x1="60" y1="158" x2="60" y2="136" stroke="#10b981" stroke-width="2.2"/>
          <line x1="130" y1="158" x2="130" y2="136" stroke="#10b981" stroke-width="2.2"/>
          <text x="48" y="168" font-size="9" fill="currentColor">f_c-F</text>
          <text x="86" y="168" font-size="9" fill="#94a3b8">(无f_c)</text>
          <text x="119" y="168" font-size="9" fill="currentColor">f_c+F</text>
        </g>
      </svg>`
    },
    {
      id: 5,
      chapter: "ch1",
      chapterName: "第1章",
      title: "调幅广播发射机的主要电路有哪些？画出组成框图",
      typeTag: "框图必背",
      keyFormula: "振荡器 → 倍频/缓冲 → 振幅调制器 → 高频功率放大器 → 天线",
      points: [
        "<strong>高频通路</strong>：主振器（产生稳定高频载波）→ 缓冲放大器/倍频器（提高频率稳定度并把频率提高到所需工作频段）→ 振幅调制器（把低频基带信号调制到高频载波上）→ 高频功率放大器（丙类谐振功放，高效率放大到足够发射功率）→ 天线（辐射电磁波）。",
        "<strong>低频支路</strong>：话筒/声电换能器 → 低频（调制）放大器（放大微弱基带信号，提供足够调制功率）→ 振幅调制器。",
        "注：若为高电平调幅（集电极调幅），调制器位于末级功放处；若为低电平调幅，调制后必须经<strong>线性/乙类</strong>功放再送天线（详见纸质原图 2）。"
      ],
      tips: "务必记忆纸质考题图 2 中的空白方框就是「高频功率放大器」！",
      svg: `<svg viewBox="0 0 640 165" class="diagram-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>
        <g transform="translate(15,20)">
          <rect x="0" y="15" width="90" height="42" rx="6" fill="rgba(37,99,235,0.12)" stroke="#2563eb" stroke-width="1.6"/>
          <text x="19" y="40" font-size="12" fill="currentColor">振荡器</text>
          <line x1="90" y1="36" x2="122" y2="36" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr2)"/>
          <rect x="125" y="15" width="95" height="42" rx="6" fill="rgba(37,99,235,0.12)" stroke="#2563eb" stroke-width="1.6"/>
          <text x="137" y="40" font-size="12" fill="currentColor">缓冲/倍频器</text>
          <line x1="220" y1="36" x2="252" y2="36" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr2)"/>
          <rect x="255" y="15" width="102" height="42" rx="6" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="272" y="40" font-size="12" fill="currentColor" font-weight="600">振幅调制器</text>
          <line x1="357" y1="36" x2="390" y2="36" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr2)"/>
          <rect x="393" y="15" width="120" height="42" rx="6" fill="rgba(239,68,68,0.12)" stroke="#ef4444" stroke-width="1.8"/>
          <text x="405" y="40" font-size="12" fill="currentColor" font-weight="600">高频功率放大器</text>
          <line x1="513" y1="36" x2="555" y2="36" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr2)"/>
          <!-- Antenna -->
          <line x1="570" y1="36" x2="570" y2="5" stroke="currentColor" stroke-width="1.8"/>
          <line x1="555" y1="36" x2="570" y2="36" stroke="currentColor" stroke-width="1.8"/>
          <polygon points="558,5 582,5 570,22" fill="none" stroke="currentColor" stroke-width="1.6"/>
          <text x="530" y="54" font-size="10" fill="currentColor">已调波辐射</text>
          <!-- Low-freq branch -->
          <circle cx="172" cy="108" r="18" fill="none" stroke="currentColor" stroke-width="1.6"/>
          <line x1="190" y1="90" x2="190" y2="126" stroke="currentColor" stroke-width="2"/>
          <text x="115" y="112" font-size="12" fill="currentColor">话筒</text>
          <line x1="190" y1="108" x2="252" y2="108" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr2)"/>
          <rect x="255" y="88" width="102" height="40" rx="6" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.6"/>
          <text x="272" y="112" font-size="12" fill="currentColor">调制放大器</text>
          <line x1="306" y1="88" x2="306" y2="60" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr2)"/>
          <text x="313" y="77" font-size="10" fill="#059669">基带信号</text>
        </g>
      </svg>`
    },
    {
      id: 6,
      chapter: "ch1",
      chapterName: "第1章",
      title: "广播通信中接收设备的主要电路有哪些？画出组成框图",
      typeTag: "框图必背",
      keyFormula: "超外差式接收机：f_L − f_s = f_I（中频恒定，调幅广播 f_I = 465 kHz）",
      points: [
        "组成框图：天线 → 输入回路（初选频）→ <strong>高频小信号放大器</strong>（提高灵敏度、抑制镜像干扰）→ <strong>混频器</strong>（与<strong>本地振荡器</strong>配合完成下变频）→ <strong>中频放大器</strong>（固定 465 kHz，提供主要增益与选择性）→ <strong>检波器</strong>（解调恢复低频信号）→ 低频放大器（含功放）→ 扬声器。",
        "超外差式最大优点：不同电台的输入高频信号经混频后全部变换为<strong>同一固定中频 f_I</strong>，中放回路只需固定调谐，极大提高选择性与增益。",
        "本振频率通常高于输入信号频率一个固定中频（f_L = f_s + f_I），这就是“超外差”的含义。"
      ],
      tips: "常考附加点：中频信号仍是高频（465 kHz）；接收机主要增益与选择性来自中放；高放的作用是提高信噪比与抑制镜像干扰。",
      svg: `<svg viewBox="0 0 640 160" class="diagram-svg" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="arr3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>
        <g transform="translate(10,18)">
          <polygon points="10,8 30,8 20,25" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <line x1="20" y1="8" x2="20" y2="42" stroke="currentColor" stroke-width="1.5"/>
          <line x1="20" y1="42" x2="45" y2="42" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr3)"/>
          <rect x="48" y="22" width="76" height="40" rx="5" fill="rgba(37,99,235,0.12)" stroke="#2563eb" stroke-width="1.5"/>
          <text x="58" y="46" font-size="11" fill="currentColor">高频放大</text>
          <line x1="124" y1="42" x2="146" y2="42" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr3)"/>
          <rect x="149" y="22" width="72" height="40" rx="5" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" stroke-width="1.6"/>
          <text x="163" y="46" font-size="11" fill="currentColor" font-weight="600">混频器</text>
          <line x1="221" y1="42" x2="245" y2="42" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr3)"/>
          <rect x="248" y="22" width="84" height="40" rx="5" fill="rgba(37,99,235,0.12)" stroke="#2563eb" stroke-width="1.5"/>
          <text x="261" y="40" font-size="11" fill="currentColor">中频放大</text>
          <text x="264" y="54" font-size="9" fill="#2563eb">465 kHz</text>
          <line x1="332" y1="42" x2="355" y2="42" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr3)"/>
          <rect x="358" y="22" width="68" height="40" rx="5" fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="1.6"/>
          <text x="371" y="46" font-size="11" fill="currentColor" font-weight="600">检波器</text>
          <line x1="426" y1="42" x2="449" y2="42" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr3)"/>
          <rect x="452" y="22" width="82" height="40" rx="5" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.5"/>
          <text x="464" y="46" font-size="11" fill="currentColor">低频/功放</text>
          <line x1="534" y1="42" x2="558" y2="42" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr3)"/>
          <polygon points="562,32 574,32 586,20 586,64 574,52 562,52" fill="none" stroke="currentColor" stroke-width="1.6"/>
          <!-- Local oscillator -->
          <rect x="142" y="88" width="86" height="36" rx="5" fill="rgba(245,158,11,0.1)" stroke="#f59e0b" stroke-width="1.5"/>
          <text x="155" y="110" font-size="11" fill="currentColor">本地振荡器</text>
          <line x1="185" y1="88" x2="185" y2="65" stroke="currentColor" stroke-width="1.5" marker-end="url(#arr3)"/>
          <text x="192" y="79" font-size="10" fill="#d97706">f_L</text>
          <!-- AGC feedback -->
          <path d="M392,62 L392,106 L290,106 L290,65" fill="none" stroke="#64748b" stroke-dasharray="4,3" stroke-width="1.2" marker-end="url(#arr3)"/>
          <text x="322" y="121" font-size="9" fill="#64748b">AGC 自动增益控制</text>
        </g>
      </svg>`
    },
    {
      id: 7,
      chapter: "ch5",
      chapterName: "第5章",
      title: "已知波形图写出数学表达式，画出频谱图",
      typeTag: "必考转换",
      keyFormula: "U_cm = (U_max + U_min)/2，m_a = (U_max − U_min)/(U_max + U_min)",
      points: [
        "<strong>读 AM 波形四步</strong>：① 读上包络最大值 U_max 和最小值 U_min；② 算载波振幅 U_cm = (U_max + U_min)/2 与调制度 m_a = (U_max − U_min)/(U_max + U_min)；③ 读包络周期 T_Ω ⇒ F = 1/T_Ω，Ω = 2πF；④ 数一个包络周期内的载波周期个数 N ⇒ f_c = N·F。",
        "<strong>写出 AM 表达式</strong>：u_AM(t) = U_cm(1 + m_a cosΩt)cosω_c t（注意峰值包络是从 0 轴算起的单边振幅，别把峰峰值 2U_max 直接代入！）。",
        "<strong>画频谱图</strong>：中心 f_c 高度 U_cm，左右边频 f_c ± F 高度均为 ½ m_a U_cm；若为 DSB（过零反相），则无 f_c 谱线，边频高度 = ½ U_max。"
      ],
      tips: "高频陷阱：题图如果标注的是“总高度（峰峰值）”，计算 U_cm 与 U_max 前先除以 2！"
    },
    {
      id: 8,
      chapter: "ch5",
      chapterName: "第5章",
      title: "已知数学表达式，画出其波形图和频谱图",
      typeTag: "必考转换",
      keyFormula: "u_AM(t) = U_cm cosω_c t + ½m_a U_cm cos(ω_c+Ω)t + ½m_a U_cm cos(ω_c−Ω)t",
      points: [
        "<strong>第一步：判类型</strong>。有 “1 + m_a cosΩt” 形式是 <strong>AM</strong>；只有两余弦相乘 cosΩt·cosω_c t 是 <strong>DSB</strong>；只有单根边频 cos(ω_c+Ω)t 是 <strong>SSB</strong>。",
        "<strong>第二步：算关键数值</strong>。求出 U_cm、m_a、f_c、F、U_max = U_cm(1+m_a)、U_min = U_cm(1−m_a) 以及边频幅值 ½ m_a U_cm。",
        "<strong>第三步：规范作图</strong>。波形图标清纵轴 U_max、U_cm、U_min 与横轴周期 T_Ω、T_c；频谱图标清各频率点（kHz/MHz）和每根谱线的精确幅度值。"
      ],
      tips: "展开式中的系数必须使用积化和差：cosA·cosB = ½[cos(A+B) + cos(A−B)]，切忌漏掉 ½！"
    },
    {
      id: 9,
      chapter: "ch3",
      chapterName: "第3章",
      title: "已知功率放大器电路图，分析电路的馈电方式、基极偏置和滤波匹配网络",
      typeTag: "读图分析",
      keyFormula: "串馈：直流串联于回路；并馈：直流与回路并联（靠 L_c 隔交流、C_c 隔直流）",
      points: [
        "<strong>集电极馈电方式判别</strong>：① <strong>串联馈电</strong>：电源 V_CC、谐振回路（L、C）与晶体管集电极串联在同一支路中（回路位于管子与电源之间）；② <strong>并联馈电</strong>：电源经高频扼流圈 L_c 加到集电极，谐振回路经隔直电容 C_c 耦合并联于集电极与地之间（直流与交流并联分路）。",
        "<strong>基极偏置判别</strong>：① <strong>固定偏置</strong>：基极由独立直流电源（−V_BB 或分压电阻）提供反偏，保证 θ &lt; 90°（丙类）；② <strong>自给偏置</strong>：利用发射极 R_e ∥ C_e 或基极 R_b ∥ C_b，靠脉冲电流直流分量产生负偏压。",
        "<strong>滤波匹配网络</strong>：多为 L 型、π 型或 T 型 LC 网络（如 C₁、L、C₂），具备双重作用——① <strong>阻抗变换（匹配）</strong>，把实际负载 R_L 变换为功放管所需的最佳负载电阻 R_p；② <strong>低通/带通滤波</strong>，滤除集电极脉冲电流中的高次谐波。"
      ],
      tips: "常见改错要点：直流供电支路必须串入高频扼流圈 L_c（或接高电势冷端旁路），且所有交流接地端都要有足够大的旁路电容；串馈回路不能接隔直电容。"
    },
    {
      id: 10,
      chapter: "ch2",
      chapterName: "第2章",
      title: "已知并联谐振回路电路图和参数，求谐振频率和通频带",
      typeTag: "计算必考",
      keyFormula: "f₀ = 1/(2π√(LC))；g_Σ = G₀ + p₁²G_s + p₂²G_L；Q_L = 1/(ω₀L·g_Σ)；B₀.₇ = f₀/Q_L",
      points: [
        "<strong>第 1 步：算总电容 C 与总电感 L，求 f₀</strong>。如有接入电容分压 C₁、C₂（串联后与回路其他电容并联），需按 C_串 = C₁C₂/(C₁+C₂) 折算，再算 f₀ = 1/(2π√(LC))。",
        "<strong>第 2 步：求接入系数 p₁、p₂</strong>。电感分压 p = N₁₂/N₁₃（忽略漏感）；电容分压 p = C₁/(C₁+C₂)；互感耦合 p = M/L₁。",
        "<strong>第 3 步：电导折合求有载品质因数 Q_L 与通频带 B₀.₇</strong>。G₀ = 1/Rₚ = 1/(Q₀ω₀L)，把电源电导 G_s=1/R_s 和负载电导 G_L=1/R_L 分别乘 p₁²、p₂² 加到回路上得 g_Σ，则 Q_L = ω₀C/g_Σ = 1/(ω₀Lg_Σ)，B₀.₇ = f₀/Q_L。"
      ],
      tips: "若电感未给 Q₀ 而给了线圈损耗电阻 r，则先用 Q₀ = ω₀L/r。记住：接入系数越<strong>小</strong>，对回路的加载影响越<strong>小</strong>，Q_L 越高、B₀.₇ 越窄。"
    },
    {
      id: 11,
      chapter: "ch3",
      chapterName: "第3章",
      title: "已知功放电路的转移特性曲线和参数，求导通角、直流电流、一次谐波电流振幅",
      typeTag: "计算必考",
      keyFormula: "cosθ = (U_BZ − V_BB)/U_bm；i_cmax = g_c(U_bm + V_BB − U_BZ)；I_c0 = i_cmax·α₀(θ)；I_cm1 = i_cmax·α₁(θ)",
      points: [
        "<strong>第 1 步：读转移特性曲线</strong>。从折线图中读出导通门限电压 U_BZ（横轴截距，硅管常约 0.5–0.7 V）和转移电导斜率 g_c = Δi_c / Δu_BE。",
        "<strong>第 2 步：求导通角 θ</strong>。注意反偏时 V_BB 取<strong>负值</strong>！cosθ = (U_BZ − V_BB)/U_bm，用 arccos 算出半导通角 θ（单位：度）。丙类通常 θ &lt; 90°（最佳效率常取 60°~70°）。",
        "<strong>第 3 步：求峰值电流与谐波分量</strong>。i_cmax = g_c(U_bm + V_BB − U_BZ)，再查表（或用解析式）得 α₀(θ)、α₁(θ)，算 I_c0 = i_cmax·α₀(θ)、I_cm1 = i_cmax·α₁(θ)。若接着求功率/效率：P_o = ½ I_cm1·U_cm，P_D = V_CC·I_c0，η_c = P_o/P_D = ½ g₁(θ)·ξ。"
      ],
      tips: "务必注意：导通角 θ 定义为<strong>半</strong>导通角（cosθ=(U_BZ−V_BB)/U_bm），整个脉冲导通宽度是 2θ！可以用「大题与计算」Tab 里的交互验算器练手。"
    },
    {
      id: 12,
      chapter: "ch4",
      chapterName: "第4章",
      title: "画 LC 振荡器的交流通路，判断电路能正常工作时应该满足的频率条件",
      typeTag: "读图判断",
      keyFormula: "射同基反：X_be 与 X_ce 同性质，X_cb 与之异性质；且 X_be + X_ce + X_cb = 0",
      points: [
        "<strong>第一步：画出交流通路</strong>（直流电源接地，大电容 C_b/C_e/C_c 短路，扼流圈开路）。",
        "<strong>第二步：标出三端电抗</strong> X_be（b-e 间）、X_ce（c-e 间）、X_cb（c-b 间），忽略电极间电阻。",
        "<strong>第三步：应用“射同基反”准则</strong>：① 与<strong>发射极 e</strong> 相连的两个电抗（X_be 和 X_ce）必须是<strong>同性质</strong>（同为电感或同为电容）；② 与<strong>基极 b</strong> 无关的 X_cb（接在 c-b 之间）必须与前两者<strong>异性质</strong>。",
        "<strong>第四步：确定频率条件</strong>。若某个支路是 L、C 串联/并联复合网络（如克拉泼、西勒或双回路），必须求出使该支路等效为所需感性/容性的<strong>工作频率范围</strong>（例如串联回路在 f &gt; f_s 呈感性，在 f &lt; f_s 呈容性）。"
      ],
      tips: "如果是互感耦合型，则用瞬时极性法（闭环正反馈）判同名端，并满足 X_L+X_C=0。"
    },
    {
      id: 13,
      chapter: "ch4",
      chapterName: "第4章",
      title: "画 LC 振荡器的交流通路，说明电路功能",
      typeTag: "读图分析",
      keyFormula: "电感三点式(哈特莱) / 电容三点式(考毕兹) / 克拉泼 / 西勒 / 石英晶体振荡器",
      points: [
        "画出交流通路后，识别三端元件类型以说明电路名称与功能（无需外部交流输入信号，利用直流能源产生等幅高频正弦波）：",
        "<strong>电感三点式（哈特莱）</strong>：X_be、X_ce 为电感，X_cb 为电容。易起振、调频方便，但高频谐波反馈强，波形较差。",
        "<strong>电容三点式（考毕兹）</strong>：X_be、X_ce 为电容，X_cb 为电感。电容对高次谐波短路，<strong>输出波形好、频率稳定度较高</strong>。",
        "<strong>克拉泼 / 西勒（改进型电容三点式）</strong>：在电感支路串入小电容 C₃（克拉泼），或再给电感并小电容 C₄（西勒），降低晶体管结电容影响，频率稳定度大幅提高。"
      ],
      tips: "记住判断小窍门：看和发射极 e 相连的两个元件是 L 还是 C，就能秒认三点式类型！"
    },
    {
      id: 14,
      chapter: "ch5",
      chapterName: "第5章",
      title: "已知波形图，判断图中的失真是什么电路产生的，是什么失真",
      typeTag: "识图必背",
      keyFormula: "惰性失真：R_L C ≤ √(1−m_a²)/(m_a Ω)；负峰切割失真：R_L′/R_L ≥ m_a",
      points: [
        "<strong>惰性失真（对角线切割失真）</strong>：产生电路为<strong>二极管包络检波器</strong>；现象是波形下降沿变成缓慢直线（跟不上包络下降速度）；原因：放电时间常数 <strong>RC 过大</strong>；消除：减小 R 或 C。",
        "<strong>负峰切割失真（底部削波失真）</strong>：产生电路为<strong>带隔直耦合电容的包络检波器</strong>；现象是输出正弦波<strong>负半周底部被水平削平</strong>；原因：检波器直流负载 R_L 大于交流负载 R_L′（R_L′=R_L∥R_g），调制度 m_a &gt; R_L′/R_L 时二极管在负峰提前截止；消除：提高 R_L′/R_L（增大下级输入电阻 R_g）或减小 m_a。",
        "<strong>过调制失真</strong>：产生电路为<strong>AM 调幅器</strong>；现象是包络交叉、波形过零反相；原因：m_a &gt; 1。",
        "<strong>顶部凹陷失真</strong>：产生电路为<strong>高频谐振功率放大器</strong>；现象是集电极脉冲电流顶部中央向下凹陷；原因：工作在<strong>过压状态</strong>。"
      ],
      tips: "考试看图口诀：下坡变直 = 惰性失真（RC太大）；底部削平 = 负峰切割（m_a太大/R_L′太小）；中间凹下去 = 功放过压！"
    },
    {
      id: 15,
      chapter: "ch5",
      chapterName: "第5章",
      title: "已知电路框图，输入调幅波、输出某信号，分析 u、A 点表达式、B 电路名称及功能",
      typeTag: "综合压轴",
      keyFormula: "同步检波 = 乘法器 + LPF；混频 = 乘法器 + 中频 BPF",
      points: [
        "<strong>答题固定模板（按四问逐条写）</strong>：",
        "① <strong>判断输入 u 是什么信号</strong>：比较已知输入已调波的载频 ω_c 与输出频率；若输出为低频 Ω，则 u 是<strong>与载波同频同相的本地载波信号</strong> cosω_c t；若输出为中频 ω_I，则 u 是<strong>本地振荡信号</strong> cosω_L t。",
        "② <strong>定性写出 A 点（乘法器后）数学表达式</strong>：把输入已调波与 u 相乘，用积化和差展开，同时写出<strong>差频项（低频/中频）和倍频/和频项（2ω_c 等）</strong>。",
        "③ <strong>判断 B 的电路名称</strong>：若保留低频项 Ω、滤除 2ω_c，B 为<strong>低通滤波器（LPF）</strong>；若保留中频 ω_I，B 为<strong>带通滤波器（BPF）</strong>；若还要隔掉直流分量，则指出接有<strong>隔直电容</strong>。",
        "④ <strong>计算分析整个框图功能</strong>：用上述公式推出最终输出信号表达式，点明整机实现了<strong>同步检波 / 混频 / 频率搬移</strong>。"
      ],
      tips: "积化和差写清楚一步：½[cos(Ωt)+cos(2ω_c t+Ωt)] 等，通常步骤分就给满大半！"
    }
  ],

  paperProblems: [
    {
      id: "p1",
      title: "纸质原图 1：电感三点式（哈特莱）LC 正弦波振荡器",
      scoreTag: "原理/实际电路分析",
      img: "assets/paper_photos/paper_01_hartley_osc.jpg",
      badge: "第4章 · 振荡器",
      summary: "图中电感 L₁、L₂、L₃ 为带抽头自耦电感线圈，与电容 C 构成谐振回路。",
      analysis: [
        "<strong>1. 电路名称</strong>：变压器/自耦抽头<strong>电感三点式（哈特莱型）LC 正弦波振荡器</strong>（图中采用共发射极或按交流接地点分析：C_B 短路基极接地，C_E 耦合发射极到电感抽头，C_C 耦合下端接地，故交流通路为<strong>共基极接法</strong>——b 接地，c 接 L₁ 上端，e 接 L₂/L₃ 抽头，C 并联在 L₁+L₂+L₃ 两端）。",
        "<strong>2. 交流通路判别（射同基反）</strong>：发射极 e 与 b（地）之间接电感 L₃（感性），发射极 e 与 c 之间接电感 L₁+L₂（感性），c 与 b（地）之间接电容 C（容性）——完全满足“射同基反”相位平衡条件。",
        "<strong>3. 在广播通信中的用途</strong>：在无需外加交流输入信号的情况下，利用直流电源 +V_CC 能量产生等幅高频正弦载波或本振信号。",
        "<strong>4. 主要元件作用</strong>：R_B1、R_B2 为基极分压偏置电阻，提供静态工作点；R_E 为发射极负反馈电阻，稳定直流工作点；C_B 为基极高频旁路电容（使 b 交流接地）；C_E、C_C 为高频耦合/隔直电容；L₁、L₂、L₃ 与 C 构成选频谐振回路并决定振荡频率及反馈系数（L₃ 与 L₁+L₂ 之比）。",
        "<strong>5. 电路特点</strong>：优点是耦合紧密、<strong>容易起振</strong>、调电容 C 即可方便地改变频率；缺点是电感反馈支路对高次谐波阻抗大，反馈强，<strong>输出波形较差</strong>，频率稳定度低于电容三点式。"
      ]
    },
    {
      id: "p2",
      title: "纸质原图 2：调幅广播发射机组成框图",
      scoreTag: "一、(30分) 框图题",
      img: "assets/paper_photos/paper_02_am_tx_block.jpg",
      badge: "第1章 · 通信系统",
      summary: "注意图中空白方框为「高频功率放大器」。",
      analysis: [
        "<strong>1. 框图名称与空白框</strong>：<strong>调幅（AM）广播发射机组成框图</strong>；振幅调制器之后、天线之前的空白方框是<strong>高频功率放大器</strong>。",
        "<strong>2. 在广播通信中的用途</strong>：将低频声音（基带）信号通过振幅调制搬移到高频载波上，经高效率功率放大后由天线以电磁波形式有效辐射出去。",
        "<strong>3. 各部分功能</strong>：① <strong>振荡器</strong>：产生频率稳定的高频载波信号；② <strong>倍频器</strong>：提高载波频率至发射所需频段，并起到隔离作用、提高主振器频率稳定度；③ <strong>话筒</strong>：声电换能器，将声音变为微弱低频电信号；④ <strong>调制放大器</strong>：低频放大器，将基带信号放大到足够电平；⑤ <strong>振幅调制器</strong>：将低频基带信号调制到高频载波振幅上，产生已调波；⑥ <strong>高频功率放大器</strong>：将已调波放大到足够大的发射功率，送天线辐射。",
        "<strong>4. 电路特点</strong>：采用高频载波搬移频谱，使天线尺寸大幅减小且能实现频分多路复用；末级采用高效率谐振功放以降低能耗（低电平调幅后级需用线性放大以防失真）。"
      ]
    },
    {
      id: "p3",
      title: "纸质原图 3：克拉泼（改进型电容三点式）或考毕兹 LC 振荡器",
      scoreTag: "二/三 原理电路分析",
      img: "assets/paper_photos/paper_03_clapp_osc.jpg",
      badge: "第4章 · 振荡器",
      summary: "基极经 C_b 接地；c-e 间 C₁，e-地间 C₂，c-地间 L 与可变电容 C₃ 串联。",
      analysis: [
        "<strong>1. 电路名称</strong>：共基极<strong>改进型电容三点式（克拉泼，Clapp）LC 正弦波振荡器</strong>。",
        "<strong>2. 交流通路判别</strong>：电源 E_c 交流接地，基极旁路电容 C_b 短路使基极 b 交流接地。三端电抗：b-e 间为 <strong>C₂（容性）</strong>，c-e 间为 <strong>C₁（容性）</strong>，c-b 间为 <strong>L 与 C₃ 串联支路</strong>。只有当工作频率大于 L、C₃ 串联谐振频率（ω &gt; 1/√(LC₃)）时，c-b 支路呈<strong>感性</strong>，满足“射同基反”条件！",
        "<strong>3. 在广播通信中的用途</strong>：用于产生频率稳定度较高、波形较好的高频正弦波（如发射机主振、接收机本振）。",
        "<strong>4. 主要元件作用</strong>：R₁、R₂ 分压提供基极偏置；R_e 稳定静态工作点；R_c 为集电极直流负载电阻；C_b 基极高频旁路电容；C₁、C₂ 为反馈分压电容（反馈系数 F = C₁/C₂）；L 与可变电容 C₃ 决定振荡频率。",
        "<strong>5. 电路特点</strong>：相比基本考毕兹电路，因在电感支路串入小电容 C₃（满足 C₃ ≪ C₁、C₃ ≪ C₂），振荡频率主要取决于 L 和 C₃，<strong>大大减弱晶体管结电容变化对频率的影响，频率稳定度高、输出波形好</strong>；但波段调节范围窄，调节 C₃ 时反馈量会随频率有所波动。"
      ]
    },
    {
      id: "p4",
      title: "纸质原图 4：模拟乘法器（A_M XY）普通调幅（AM）电路",
      scoreTag: "一、(30分) 框图题",
      img: "assets/paper_photos/paper_04_multiplier_am.jpg",
      badge: "第5章 · 振幅调制",
      summary: "X 端输入载波 u_c(t)，Y 端输入调制信号 u_Ω(t) 与直流偏置 U_Q 之和。",
      analysis: [
        "<strong>1. 电路名称</strong>：基于模拟乘法器的<strong>普通调幅（AM）电路</strong>。",
        "<strong>2. 用途</strong>：在广播通信发送端，将低频调制信号 u_Ω(t) 装载到高频载波 u_c(t) 的振幅上，产生标准 AM 已调波。",
        "<strong>3. 数学分析与各部分功能</strong>：加法器输出 Y = U_Q + u_Ω(t) = U_Q + U_Ωm cosΩt；X 端输入载波 u_c(t) = U_cm cosω_c t。乘法器输出：<br><code>u₀(t) = A_M · X · Y = A_M U_cm (U_Q + U_Ωm cosΩt) cosω_c t = A_M U_Q U_cm (1 + m_a cosΩt) cosω_c t</code>，其中调制度 <strong>m_a = U_Ωm / U_Q</strong>。",
        "<strong>4. 直流偏置 U_Q 的作用</strong>：决定输出中是否含有载波分量。<strong>有 U_Q（且 U_Q ≥ U_Ωm）产生普通 AM 波</strong>（保证 m_a ≤ 1 避免过调制）；若去掉 U_Q（U_Q = 0），则电路变成产生双边带抑制载波 <strong>DSB</strong> 信号。",
        "<strong>5. 电路特点</strong>：实现频率线性搬移、频谱干净无额外谐波，易于集成化；但 AM 载波本身不携信息，功率利用率低（满调幅 m_a=1 时效率最高仅 33.3%）。"
      ]
    },
    {
      id: "p5",
      title: "纸质原图 5：间接调频（阿姆斯特朗法）电路框图",
      scoreTag: "一、(30分) 框图题",
      img: "assets/paper_photos/paper_05_indirect_fm.jpg",
      badge: "第5章 · 角度调制",
      summary: "晶体振荡器 → 调相电路 ← 积分电路 ← u_Ω(t) = U_Ωm cosΩt。",
      analysis: [
        "<strong>1. 电路名称</strong>：<strong>间接调频（先积分、后调相，阿姆斯特朗法）电路</strong>。",
        "<strong>2. 用途</strong>：用于调频广播发射机等需要<strong>极高中心频率稳定度</strong>的场合，产生调频（FM）信号。",
        "<strong>3. 工作原理与推导</strong>：① <strong>晶体振荡器</strong>：产生频率极其稳定的高频载波 u_c(t)；② <strong>积分电路</strong>：对调制信号 u_Ω(t) = U_Ωm cosΩt 求积分，得到 u′_Ω(t) = ∫u_Ω(t)dt；③ <strong>调相电路</strong>：用 u′_Ω(t) 对载波进行相位调制，使附加相移 Δφ(t) = k_p·∫u_Ω(t)dt。对相位求导得到瞬时角频偏 Δω(t) = d[Δφ(t)]/dt = k_p·u_Ω(t)，即<strong>频偏正比于原调制信号</strong>，等效实现了<strong>调频（FM）</strong>。",
        "<strong>4. 电路特点</strong>：优点是直接由<strong>石英晶体振荡器</strong>决定载波中心频率，频率稳定度极高；缺点是调相电路线性范围有限，直接获得的频偏较小（窄带调频），通常后级还需加倍频器扩展频偏。"
      ]
    }
  ],

  calcTemplates: [
    {
      id: "calc1",
      title: "母题 1：并联谐振回路计算（f₀、Rₚ、Q_L、B₀.₇｜含匝数比折合等效电路）",
      problem: "已知一并联谐振回路 L = 180 μH，C = 140 pF，线圈损耗内阻 r = 10 Ω（中心频率附近）。若电源内阻 R_s = 10 kΩ（接入系数 p₁ = n₁ = 0.5），负载 R_L = 5 kΩ（接入系数 p₂ = n₂ = 0.2），请：(1) 画出折合等效电路；(2) 求 f₀、Q₀、Rₚ、有载谐振电阻 R_e、有载品质因数 Q_e(Q_L) 及通频带 B₀.₇。",
      steps: [
        "1. 折合等效电路（电子考纲综合题 3 常考第 1 问）：将 R_s 折合为 R_s/p₁²、R_L 折合为 R_L/p₂²，与回路空载谐振电阻 Rₚ 并联在 L、C 两端。",
        "2. 谐振频率 f₀ = 1 / (2π√(LC)) = 1 / (2π√(180×10⁻⁶ × 140×10⁻¹²)) ≈ <strong>1.003 MHz</strong>（ω₀ ≈ 6.30×10⁶ rad/s）。",
        "3. 空载品质因数 Q₀ = ω₀L / r = (6.30×10⁶ × 180×10⁻⁶) / 10 ≈ <strong>113.4</strong>。",
        "4. 空载谐振阻抗 Rₚ = Q₀·ω₀L ≈ 113.4 × 1134 ≈ <strong>128.6 kΩ</strong>（电导 G₀ = 1/Rₚ ≈ 7.78 μS）。",
        "5. 折合总电导 g_Σ = G₀ + p₁²/R_s + p₂²/R_L = 7.78 + 0.25×100 + 0.04×200 ≈ <strong>40.78 μS</strong>，有载谐振电阻 R_e = 1/g_Σ ≈ <strong>24.5 kΩ</strong>。",
        "6. 有载品质因数 Q_e = 1 / (ω₀L·g_Σ) = 1 / (1134 × 40.78×10⁻⁶) ≈ <strong>21.6</strong>。",
        "7. 通频带 B₀.₇ = f₀ / Q_e ≈ 1003 kHz / 21.6 ≈ <strong>46.4 kHz</strong>。"
      ],
      calculator: "tank"
    },
    {
      id: "calc2",
      title: "母题 2：高频功放转移特性计算（θ、I_c0、I_cm1、P_o、η_c）",
      problem: "某丙类高频谐振功率放大器，由转移特性曲线得 U_BZ = 0.6 V，斜率 g_c = 0.4 A/V。已知基极偏压 V_BB = −1.4 V，输入基极信号振幅 U_bm = 4.0 V，集电极电源 V_CC = 12 V，电压利用系数 ξ = 0.9，求导通角 θ、峰值电流 i_cmax、直流电流 I_c0、一次谐波振幅 I_cm1、输出功率 P_o 及效率 η_c。",
      steps: [
        "1. 导通角 θ：cosθ = (U_BZ − V_BB) / U_bm = (0.6 − (−1.4)) / 4.0 = <strong>0.5</strong> ⇒ θ = <strong>60°</strong>（π/3 rad）。",
        "2. 最大集电极电流：i_cmax = g_c(U_bm + V_BB − U_BZ) = 0.4 × (4.0 − 1.4 − 0.6) = <strong>0.8 A</strong>。",
        "3. 余弦脉冲分解系数（θ=60°）：α₀(60°) = (sin60° − (π/3)cos60°) / (π(1−cos60°)) ≈ <strong>0.218</strong>；α₁(60°) = (π/3 − sin60°cos60°) / (π(1−cos60°)) ≈ <strong>0.391</strong>。",
        "4. 直流电流 I_c0 = i_cmax · α₀ = 0.8 × 0.218 ≈ <strong>0.174 A</strong>；一次谐波 I_cm1 = i_cmax · α₁ = 0.8 × 0.391 ≈ <strong>0.313 A</strong>。",
        "5. 波形系数 g₁(60°) = α₁/α₀ ≈ 1.794；效率 η_c = ½ · g₁ · ξ ≈ 0.5 × 1.794 × 0.9 ≈ <strong>80.7%</strong>。",
        "6. 输出功率 P_o = ½ I_cm1 · ξ V_CC ≈ 0.5 × 0.313 × 10.8 ≈ <strong>1.69 W</strong>；直流功率 P_D = V_CC · I_c0 ≈ 2.09 W。"
      ],
      calculator: "pa"
    },
    {
      id: "calc2b",
      title: "母题 2B（重修真卷 A 四-2 原题）：正偏压功放转移特性与变幅判断",
      problem: "谐振功率放大器的晶体管理想化转移特性斜率 g_c = 1 S，导通电压 U_BZ = 0.6 V，已知 V_BB = 0.3 V。cos71° ≈ 0.33，α₁(71°) = 0.439。(1) 当 u_im = 0.9 V 时，作 u_BE 和 i_c 波形，求导通角 θ₁ 和 i_c1m；(2) 当 u_im 减小到 0.6 V 时，说明导通角增加还是减小了？",
      steps: [
        "1. (1) 当 u_im = 0.9 V：cosθ₁ = (U_BZ − V_BB) / u_im = (0.6 − 0.3) / 0.9 ≈ <strong>0.333</strong> ⇒ <strong>θ₁ ≈ 71°</strong>。",
        "2. 峰值电流：i_cmax = g_c(V_BB + u_im − U_BZ) = 1 × (0.3 + 0.9 − 0.6) = <strong>0.6 A</strong>。",
        "3. 一次谐波电流振幅（<strong>⚠ 纠偏</strong>）：i_c1m = i_cmax · α₁(71°) = 0.6 × 0.439 ≈ <strong>0.263 A</strong>（卷面手写误算为 1.2 A，切勿照抄！）。",
        "4. (2) 当 u_im 减小到 0.6 V：cosθ₂ = (0.6 − 0.3) / 0.6 = <strong>0.5</strong> ⇒ <strong>θ₂ = 60°</strong> &lt; 71°，故<strong>导通角减小</strong>（i_cmax 降为 0.3 A）。",
        "5. 顺带提示：可点击上方母题 2 验算器中的「一键填入重修真卷四-2数据」直接核对！"
      ],
      calculator: null
    },
    {
      id: "calc3",
      title: "母题 3：AM 调幅波表达式 + 乘法器同步检波推导",
      problem: "已知一已调波 u_i(t) = 10(1 + 0.6 cos2π×3000t) cos(2π×500×10³t) V。(1) 求载频 f_c、调制频率 F、调制度 m_a、频带宽度 B_AM 及 U_max、U_min；(2) 若将 u_i(t) 送入乘法器与 u(t)=cos(2π×500×10³t) 相乘得到 A 点信号，再通过电路 B 输出 3 kHz 低频信号，分析 u、A 点表达式与 B 的名称。",
      steps: [
        "1. 读参数：f_c = <strong>500 kHz</strong>，F = <strong>3 kHz</strong>，m_a = <strong>0.6</strong>，U_cm = <strong>10 V</strong>。",
        "2. 带宽与包络极值：B_AM = 2F = <strong>6 kHz</strong>；U_max = 10×(1+0.6) = <strong>16 V</strong>，U_min = 10×(1−0.6) = <strong>4 V</strong>。",
        "3. 频谱三根谱线：497 kHz（3 V）、500 kHz（10 V）、503 kHz（3 V）。",
        "4. 乘法器框图：u(t) 为<strong>同频同相本地载波</strong>；A 点信号 <code>u_A(t) = k·u_i(t)·cosω_c t = ½k·10(1+0.6cosΩt)[1 + cos2ω_c t]</code>（含直流分量、3 kHz 低频分量及 1 MHz 附近的高频分量）。",
        "5. 电路 B 为<strong>低通滤波器（LPF）</strong>（若要进一步去除直流，再串隔直电容），滤除 2f_c 高频项后恢复 3 kHz 调制信号，整个框图实现<strong>同步检波</strong>。"
      ],
      calculator: null
    }
  ],

  cheatSheets: [
    {
      id: "cs1",
      chapter: "ch2",
      title: "第2章 高频小信号放大器 核心公式",
      type: "table",
      headers: ["物理量", "公式", "关键结论 / 考试陷阱"],
      rows: [
        ["谐振频率", "f₀ = 1/(2π√(LC))", "LC 增加 → f₀ 下降"],
        ["空载品质因数", "Q₀ = ω₀L/r = 1/(ω₀Cr) = Rₚ/(ω₀L)", "只增大串联电阻 r → Q₀ 下降"],
        ["通频带", "B₀.₇ = f₀ / Q_L", "Q_L 越高，选择性越好，通频带越窄"],
        ["多级单调谐带宽", "B_n = B₁ · √(2^(1/n) − 1)", "级数 n 越多，总通频带越窄"],
        ["接入系数", "电感 p=N₁₂/N₁₃；电容 p=C₁/(C₁+C₂)", "折合电导 g′ = p²·G；折合电阻 R′ = R/p²"],
        ["级联噪声系数", "NF = NF₁ + (NF₂−1)/G_p1 + ...", "第 1 级增益 G_p1 越大、NF₁ 越小，整机越好（必 ≥ 1）"]
      ]
    },
    {
      id: "cs2",
      chapter: "ch3",
      title: "第3章 谐振功放三种工作状态（欠压 / 临界 / 过压）对比",
      type: "table",
      headers: ["变化因素", "欠压状态", "临界状态", "过压状态"],
      rows: [
        ["脉冲电流波形", "尖顶余弦脉冲（未进饱和）", "刚好进入饱和区临界点", "顶部出现<strong>凹陷</strong>（深饱和）"],
        ["改变负载 R_p 增大", "欠压 → 临界 → 过压", "输出功率 P_o <strong>最大</strong>", "增大/减小 R_p，P_o 都减小"],
        ["固定 R_p 增大 V_CC", "P_o ↑, η_c ↓（过压向临界/欠压移动）", "—", "由过压转向临界、欠压"],
        ["功率与效率极值", "θ ≈ 120° 时 P_o 最大", "θ ≈ 70°（常用）", "θ 越小，η_c 越高（理想乙类78.5%）"],
        ["调制用途", "基极调幅用欠压", "最佳放大状态", "集电极调幅用过压（U_cm 随 V_CC 变）"]
      ]
    },
    {
      id: "cs3",
      chapter: "ch3",
      title: "常用导通角 θ 分解系数速查表（余弦脉冲）",
      type: "table",
      headers: ["半导通角 θ", "cosθ", "α₀(θ)", "α₁(θ)", "g₁(θ) = α₁/α₀", "典型状态"],
      rows: [
        ["60°", "0.500", "0.218", "0.391", "1.794", "丙类高效率"],
        ["70°", "0.342", "0.253", "0.436", "1.723", "工程常用丙类"],
        ["90°", "0.000", "0.318 (1/π)", "0.500 (1/2)", "1.571 (π/2)", "乙类（临界）"],
        ["120°", "−0.500", "0.409", "0.536", "1.311", "甲乙类（P_o最大）"],
        ["180°", "−1.000", "0.500", "0.500", "1.000", "甲类（η_c≤50%）"]
      ]
    },
    {
      id: "cs4",
      chapter: "ch4",
      title: "第4章 各类正弦波振荡器对比",
      type: "table",
      headers: ["电路类型", "判断特征（交流通路）", "输出波形", "频率稳定度", "起振与调节"],
      rows: [
        ["电感三点式（哈特莱）", "射极接两电感，c-b 接电容", "较差（谐波大）", "较低", "易起振，调频方便"],
        ["电容三点式（考毕兹）", "射极接两电容，c-b 接电感", "<strong>较好</strong>", "较高", "高频常用"],
        ["克拉泼（Clapp）", "考毕兹电感支路串小电容 C₃", "很好", "高", "频段窄，用于固定/微调"],
        ["西勒（Seiler）", "克拉泼电感两端再并小电容 C₄", "很好", "高", "波段覆盖比克拉泼宽"],
        ["石英晶体振荡器", "利用 f_s &lt; f &lt; f_p 间高 Q 感性", "极好", "<strong>最高</strong>", "固定频率标准源"]
      ]
    },
    {
      id: "cs5",
      chapter: "ch5",
      title: "第5章 振幅调制（AM / DSB / SSB）对比",
      type: "table",
      headers: ["制式", "频谱组成", "带宽", "功率利用率", "解调方式"],
      rows: [
        ["AM（普通调幅）", "载波 f_c + 上边频 + 下边频", "2F", "低（m_a=1 时最大 1/3）", "包络检波 / 同步检波"],
        ["DSB（双边带）", "仅上、下边频（无载波）", "2F", "100%（无载波浪费）", "只能<strong>同步检波</strong>"],
        ["SSB（单边带）", "仅上边频或仅下边频", "<strong>F（最省）</strong>", "100%", "只能<strong>同步检波</strong>"]
      ]
    },
    {
      id: "cs6",
      chapter: "ch5",
      title: "第5章 检波失真与混频干扰速记",
      type: "table",
      headers: ["名称", "产生原因", "典型现象 / 判据", "消除措施"],
      rows: [
        ["惰性失真（对角线切割）", "RC 时间常数过大", "下降沿变斜直线，跟不上包络", "减小 R_L 或 C"],
        ["负峰切割失真（底部削波）", "直流 R_L &gt; 交流 R_L′，m_a &gt; R_L′/R_L", "负半周底部被削平", "增大 R_g 使 R_L′≈R_L，或减小 m_a"],
        ["镜像频率干扰", "f_im = f_s + 2f_I（f_L = f_s + f_I）", "与 f_s 混频后也落在中频 f_I", "提高混频前预选器/高放选择性；提高 f_I"],
        ["中频干扰", "f_干扰 = f_I", "直接窜入中放", "加中频陷波器；提高前级选择性"],
        ["交调 / 互调干扰", "强干扰引起放大/混频非线性", "干扰调制转移到有用信号上", "提高前端线性度 / 加 AGC"]
      ]
    }
  ],

  retestExamA: {
    title: "河南科技学院 2026-2027 电子专业《高频电子线路》重修真卷 A（纠偏标准版）",
    warning: "同院真卷，客观题 15/15 单选与 15/15 判断均出自现有题库（仅打乱选项顺序），切忌背字母，务必记选项文字！原卷手写答案有多处错误，以下均为纠偏后标准答案。",
    pages: [
      { src: "assets/retest_exam/page_01.jpg", label: "第 1 页 · 卷首与单选 1–5" },
      { src: "assets/retest_exam/page_02.jpg", label: "第 2 页 · 单选 6–15" },
      { src: "assets/retest_exam/page_03.jpg", label: "第 3 页 · 判断 1–15 与问答 1–3" },
      { src: "assets/retest_exam/page_04.jpg", label: "第 4 页 · 问答 4–5" },
      { src: "assets/retest_exam/page_05.jpg", label: "第 5 页 · 综合题 1–2" },
      { src: "assets/retest_exam/page_06.jpg", label: "第 6 页 · 综合题 3（已转正）" }
    ],
    mcq: [
      { no: 1, stem: "超外差式接收机的结构特点是具有( )电路", ans: "D", text: "混频", note: "卷面答 D（对）" },
      { no: 2, stem: "下列电路是线性电路的是( )", ans: "D", text: "高频小信号放大器", note: "⚠ 卷面误选 B" },
      { no: 3, stem: "下列不属于高频振荡回路作用的是( )", ans: "A", text: "放大匹配", note: "卷面答 A（对）" },
      { no: 4, stem: "高频电路中，晶体管的输入导纳在电路可等效为( )", ans: "B", text: "电导和电容并联", note: "卷面答 B（对）" },
      { no: 5, stem: "二极管调幅器件具有( )功能", ans: "B", text: "相乘", note: "卷面答 B（对）" },
      { no: 6, stem: "为了降低整机噪声，对接收机最前端电路的要求是( )", ans: "C", text: "功率增益高", note: "⚠ 卷面误选 B" },
      { no: 7, stem: "功放电压利用系数相同时，导通角为( )°时输出效率最高", ans: "C", text: "70", note: "卷面答 C（对）" },
      { no: 8, stem: "功放动态特性的 B 点是( )", ans: "D", text: "放大区与截止区的交点", note: "⚠ 卷面误选 A" },
      { no: 9, stem: "增加负载电阻后，功放输出功率增加到最大值，功放原来工作于( )状态", ans: "A", text: "欠压", note: "⚠ 卷面误选 C" },
      { no: 10, stem: "集电极调幅功放工作于( )", ans: "A", text: "过压", note: "⚠ 卷面误选 B" },
      { no: 11, stem: "把功放的工作状态从临界调整为过压，正确的做法是( )", ans: "A", text: "减小 V_CC", note: "卷面答 A（对）" },
      { no: 12, stem: "图示互感耦合振荡器电路是( )", ans: "B", text: "互感耦合型振荡器，同名端应是 1", note: "对应题库 image12.png" },
      { no: 13, stem: "下面频率稳定度最高的电路是( )", ans: "B", text: "石英晶体振荡器", note: "卷面答 B（对）" },
      { no: 14, stem: "频谱的线性搬移是指( )和( )不变", ans: "C", text: "频谱的相对大小、位置", note: "⚠ 卷面误选 A" },
      { no: 15, stem: "单二极管调幅电路可以实现( )", ans: "D", text: "AM", note: "⚠ 卷面误选 C" }
    ],
    tf: [
      { no: 1, stem: "LC 并联谐振回路中，电容量增加，谐振频率下降，品质因数也下降。", ans: "对", note: "f₀∝1/√(LC)，Q₀=(1/r)√(L/C)" },
      { no: 2, stem: "小信号谐振放大器在广播系统中，主要用于接收机。", ans: "对", note: "用于高放与中放" },
      { no: 3, stem: "中和电路只能对一个频率点实现完全中和。", ans: "对", note: "窄带中和特点" },
      { no: 4, stem: "由于晶体管内部存在负反馈，引起放大器自激振荡。", ans: "错", note: "是内部正反馈引起" },
      { no: 5, stem: "用万用表测得功放晶体管 be 之间直流电压为零，该晶体管不能正常工作。", ans: "错", note: "乙类偏置就是 0 V" },
      { no: 6, stem: "高频功放的集电极电流分解中，谐波次数越高，电流幅值越大。", ans: "错", note: "谐波越高幅值越小" },
      { no: 7, stem: "功放的直流电源馈电电路中电感和电源并联。", ans: "错", note: "高频扼流圈与电源串联" },
      { no: 8, stem: "振荡器不需要输入交流信号。", ans: "对", note: "自激产生交流信号" },
      { no: 9, stem: "与放大器一样，振荡器是一种能量转换器。", ans: "对", note: "直流电能转交流电能" },
      { no: 10, stem: "石英晶体在振荡电路中可以作短路元件。", ans: "对", note: "串联型晶振 f=f_s 时低阻近短路" },
      { no: 11, stem: "低频信号频率 300–3400 Hz，用 AM 调制，可以分配信道带宽为 8 kHz。", ans: "对", note: "B_AM=2×3.4=6.8 kHz ≤ 8 kHz" },
      { no: 12, stem: "低频分量频率越小，相对于载波的位置越近。", ans: "对", note: "边频 f_c±F 距载波为 F" },
      { no: 13, stem: "单边带调幅波是由双边带滤掉一个边带后获得，滤波后会丢失一部分调制信号信息。", ans: "错", note: "上下边带信息完全对称" },
      { no: 14, stem: "乘法器调幅电路，只能产生 DSB 信号。", ans: "错", note: "加直流偏置 U_Q 可得 AM" },
      { no: 15, stem: "包络检波器检波调制度为 1 时的 AM 波，一定会产生负峰切割失真。", ans: "对", note: "实际 R_L′<R_L，故 m_a=1 必切割" }
    ],
    qa: [
      {
        no: 1,
        title: "无线通信系统中为什么要使用调制技术？",
        syllabusRef: "题库简答原题",
        answer: "① 减小天线尺寸、提高辐射效率（低频波长太长难以直接辐射）；② 实现频分多路复用，防止各路信号在空间混叠干扰，并改善传播特性。",
        pitfall: ""
      },
      {
        no: 2,
        title: "惰性失真是什么？如何避免产生这种失真？",
        syllabusRef: "信工考纲第 14 条",
        answer: "二极管包络检波器中，放电时间常数 R_L·C 过大，电容放电跟不上包络下降速度，输出下降沿变缓慢斜直线（对角线切割失真）。避免措施：减小 R_L 或 C，满足 R_L·C ≤ √(1−m_a²)/(m_a Ω_max)。",
        pitfall: ""
      },
      {
        no: 3,
        title: "如图 u_s 为双边带已调波，u_o 为低频信号，则 u_r 是什么信号？电路 A 是什么电路？",
        syllabusRef: "第 5 章 · DSB 解调辨析",
        answer: "u_r 是<strong>与载波同频同相的本地载波信号</strong>（满足 U_rm ≥ U_sm）；DSB <strong>加上</strong>本地载波后变成普通 AM 波，因此电路 A 是<strong>包络检波器</strong>。",
        pitfall: "⚠ 卷面重点纠偏：图中圆圈是「+」加法器，不是「×」乘法器！只有换成乘法器时，后级才是低通滤波器。"
      },
      {
        no: 4,
        title: "画出图示电路的交流通路，说明电路类型。",
        syllabusRef: "信工考纲第 12、13 条（与原纸质图 3 完全一致）",
        answer: "E_c 交流接地、C_b 短路使基极接地；c-e 间接 C₁，e-地间接 C₂，c-地间接 L 与可变电容 C₃ 串联。电路类型为<strong>共基极改进型电容三点式（克拉泼，Clapp）LC 振荡器</strong>，需 ω &gt; 1/√(LC₃) 使 L-C₃ 支路呈感性。",
        pitfall: ""
      },
      {
        no: 5,
        title: "已知调制信号和载波信号如图所示，分别画出调制度为 1 的 AM 和 DSB 的波形图。",
        syllabusRef: "信工考纲第 4 条",
        answer: "AM（m_a = 1）：包络在谷点刚好触及 0 轴（U_max = 2U_cm, U_min = 0），载波相位连续；DSB：包络呈 |cosΩt|，在调制信号过零点处高频载波发生 180° 相位反转。",
        pitfall: ""
      }
    ],
    comprehensive: [
      {
        no: 1,
        title: "输入 u_s 频谱为 9~11.7 kHz 与 12.3~15 kHz（DSB），经乘法器与 u_r 相乘后再经滤波器输出低频 u_o(t)",
        syllabusRef: "信工考纲第 2、15 条",
        steps: [
          "(1) 滤波器为<strong>低通滤波器（LPF）</strong>，整个电路实现<strong>同步检波（相干解调）</strong>。",
          "(2) u_r 为<strong>同频同相本地载波信号</strong>，频率为上下边带对称中心 <strong>f_c = 12 kHz</strong>。",
          "(3) u_o′(t) 的频谱（正频率部分）：包含搬移到基带的 <strong>0.3~3 kHz</strong>，以及二倍载频 24 kHz 附近的 <strong>21~23.7 kHz</strong> 与 <strong>24.3~27 kHz</strong>。"
        ],
        pitfall: "⚠ 卷面重点纠偏：原卷面第 (3) 问照搬了 9~15 kHz 的输入频谱，这是错的！相乘后必须向左/右搬移 ±12 kHz。"
      },
      {
        no: 2,
        title: "谐振功放转移特性计算（g_c=1 S, U_BZ=0.6 V, V_BB=0.3 V, u_im=0.9 V→0.6 V）",
        syllabusRef: "信工考纲第 11 条",
        steps: [
          "(1) cosθ₁ = (0.6 − 0.3) / 0.9 ≈ 0.333 ⇒ <strong>θ₁ ≈ 71°</strong>；i_cmax = 1 × (0.3 + 0.9 − 0.6) = <strong>0.6 A</strong>；一次谐波振幅 <strong>i_c1m = 0.6 × 0.439 ≈ 0.263 A</strong>。",
          "(2) u_im = 0.6 V 时，cosθ₂ = (0.6 − 0.3) / 0.6 = 0.5 ⇒ <strong>θ₂ = 60° &lt; 71°</strong>，<strong>导通角减小</strong>（i_cmax 降为 0.3 A）。"
        ],
        pitfall: "⚠ 卷面重点纠偏：原卷面第 (1) 问把 i_c1m 误算成了 1.2 A，正确结果应为 0.263 A！"
      },
      {
        no: 3,
        title: "变容二极管直接调频电路（原卷第 6 页，已倒图转正）",
        syllabusRef: "范围提示：信工第 1–5 章不含调频推导",
        steps: [
          "振荡部分交流通路：C₅、C₆ 短路，高频扼流圈 L_c1、L_c2 开路，构成变容二极管部分接入的克拉泼振荡电路。",
          "可直接借用的元件作用话术：R₄、R₅ 分压提供反向偏压；C₅ 隔直；R₂C₁ 与 R₃C₂ 分别为正、负电源去耦滤波器，防止公共电源引入干扰。"
        ],
        pitfall: "提示：第 6 章角度调制原理不在信工考纲内，只需借鉴画交流通路与元件作用的标准表述。"
      }
    ]
  },

  handwrittenNotes: [
    {
      id: "hn1",
      img: "assets/handwritten_notes/note_01.jpg",
      title: "1. 功放馈电方式、基极偏置与滤波匹配网络（计算 8）",
      syllabusRef: "信工考纲第 9 条（原话命中）",
      highlights: [
        "给出老师认可的满分话术：集电极串馈 vs 并馈、基极自给偏压（靠高频扼流圈直流电阻或 R_B 获得反偏）。",
        "输入/输出 L 形、π 形、T 形滤波匹配网络作用：将外接 50 Ω 负载变换为功放所需的匹配电阻并滤除高次谐波。"
      ]
    },
    {
      id: "hn2",
      img: "assets/handwritten_notes/note_02.jpg",
      title: "2. 并联谐振幅频/相频曲线 + 乘法器功能总表",
      syllabusRef: "信工考纲第 1、2、15 条",
      highlights: [
        "并联谐振幅频与相频特性曲线直观对比 Q=50 与 Q=200 的陡峭度差异。",
        "底部三行总表直接背诵：振幅调制（BPF 中心 ω_c）、同步检波（LPF）、混频（BPF 中心 ω_I）对应的输入与输出表达式。"
      ]
    },
    {
      id: "hn3",
      img: "assets/handwritten_notes/note_03.jpg",
      title: "3. 三点式振荡器基本结构与交流通路",
      syllabusRef: "信工考纲第 12、13 条",
      highlights: [
        "清晰展示三点式基本电抗模型 jX₁、jX₂、jX₃ 与电感三点式、电容三点式标准交流通路。",
        "配合“射同基反”准则，做题可直接照此模板画图。"
      ]
    },
    {
      id: "hn4",
      img: "assets/handwritten_notes/note_04.jpg",
      title: "4. 包络检波 AM 展开式和差化积化标准式",
      syllabusRef: "信工考纲第 7、8 条",
      highlights: [
        "演示如何从展开式 u_s(t) = 2cos(ω_c t) + 0.3cos(ω_c+Ω)t + 0.3cos(ω_c−Ω)t 提公因式还原为 AM 标准式。",
        "一眼读出载波振幅 U_cm = 2 V、f_c = 465 kHz、F = 4 kHz、调制度 m_a = 0.3。"
      ]
    },
    {
      id: "hn5",
      img: "assets/handwritten_notes/note_05.jpg",
      title: "5. 包络检波器 A / B / C 三点波形与表达式",
      syllabusRef: "信工考纲第 7、8 条 & 5.4 考点",
      highlights: [
        "A 点（已调波输入）：U_max = 2.6 V，U_min = 1.4 V。",
        "B 点（检波输出未隔直）：2 + 0.6cos(2π×4×10³t) V（含直流 2 V + 低频 0.6 V）。",
        "C 点（隔直后纯低频）：0.6cos(2π×4×10³t) V。"
      ]
    },
    {
      id: "hn6",
      img: "assets/handwritten_notes/note_06.jpg",
      title: "6. 信号源/负载对谐振回路影响 + 并联型石英晶体振荡器",
      syllabusRef: "信工考纲第 10、13 条 & 客观题",
      highlights: [
        "信号源/负载直接接入谐振回路的 3 大影响：Q 值下降、通频带变宽且选择性变差、可能偏移谐振频率。",
        "并联型晶振原理图与交流通路：石英晶体在回路中起<strong>电感</strong>作用，构成并联谐振回路决定振荡频率。"
      ]
    },
    {
      id: "hn7",
      img: "assets/handwritten_notes/note_07.jpg",
      title: "7. 串联型石英晶体振荡器 + 单频 DSB 波形与频谱",
      syllabusRef: "信工考纲第 4、8、13 条",
      highlights: [
        "串联型晶振交流通路：石英晶体串联在正反馈支路中，起<strong>选频开关（f=f_s 时近似短路）</strong>作用。",
        "单频调制 DSB 表达式、过零点反相波形与双谱线（无载波）标准画法。"
      ]
    },
    {
      id: "hn8",
      img: "assets/handwritten_notes/note_08.jpg",
      title: "8. 单频调制单边带（SSB）波形与频谱",
      syllabusRef: "信工考纲第 8 条",
      highlights: [
        "单频 SSB 表达式 u_SSB(t) = ½k_a U_rm cos(ω_c ± Ω)t。",
        "注意防误判：单频调制时 SSB 的时域波形是等幅单频余弦波，频谱只有 1 根谱线。"
      ]
    },
    {
      id: "hn9",
      img: "assets/handwritten_notes/note_09.jpg",
      title: "9. AM / DSB / SSB / FM 波形与频谱特征速记",
      syllabusRef: "信工考纲第 7、8 条",
      highlights: [
        "重点记前 3 条：AM（频谱 3 根）、DSB（波形对称过零反相、频谱 2 根）、SSB（频谱 1 根）。",
        "FM 仅记“包络等幅、疏密变化、多根边频谱线”用于客观题辨识即可。"
      ]
    }
  ]
};
