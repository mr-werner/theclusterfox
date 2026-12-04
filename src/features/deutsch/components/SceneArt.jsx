// The drawn backgrounds for the tap-the-picture scenes, on an 800 × 500
// canvas. Spots in data/scenes.js point at things drawn here.

const INK = "#2b2a33";
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" };

function Room({ wall = "#f3e6cf", floor = "#c99a6b", horizon = 420 }) {
  return (
    <g>
      <rect width="800" height={horizon} fill={wall} />
      <rect y={horizon} width="800" height={500 - horizon} fill={floor} />
      <line x1="0" y1={horizon} x2="800" y2={horizon} stroke="#00000022" strokeWidth="4" />
    </g>
  );
}

function Window({ x, y, w, h }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="6" fill="#bfe3ff" {...line} />
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} {...line} />
      <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} {...line} />
    </g>
  );
}

const ARTS = {
  day: () => (
    <g>
      <defs>
        <linearGradient id="sc-day" x1="0" x2="1">
          <stop offset="0" stopColor="#ffb47a" />
          <stop offset="0.3" stopColor="#8fd0ff" />
          <stop offset="0.6" stopColor="#ff9a6b" />
          <stop offset="0.8" stopColor="#2b2f63" />
          <stop offset="1" stopColor="#141633" />
        </linearGradient>
      </defs>
      <rect width="800" height="360" fill="url(#sc-day)" />
      <rect y="360" width="800" height="140" fill="#f4ecdf" />
      <line x1="40" y1="300" x2="760" y2="300" stroke="#ffffffcc" strokeWidth="5" strokeLinecap="round" />
      {[6, 9, 12, 15, 18, 21, 24].map((h, i) => (
        <g key={h}>
          <line x1={60 + i * 113} y1="290" x2={60 + i * 113} y2="310" stroke="#fff" strokeWidth="4" />
          <text x={60 + i * 113} y="335" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">
            {String(h % 24).padStart(2, "0")}:00
          </text>
        </g>
      ))}
    </g>
  ),
  week: () => (
    <g>
      <rect width="800" height="500" fill="#f6f1e7" />
      <rect x="64" y="100" width="664" height="360" rx="12" fill="#fff" {...line} />
      <rect x="64" y="100" width="664" height="80" rx="12" fill="#ff6f61" {...line} />
      {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d, i) => (
        <g key={d}>
          {i > 0 && <line x1={70 + i * 94} y1="100" x2={70 + i * 94} y2="460" stroke={INK} strokeWidth="2" />}
          <text x={117 + i * 94} y="128" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff">
            {d}
          </text>
          {[0, 1, 2].map(w => (
            <text key={w} x={84 + i * 94} y={215 + w * 80} fontSize="20" fill={i >= 5 ? "#e14b3f" : INK} fontWeight="700">
              {w * 7 + i + 1}
            </text>
          ))}
        </g>
      ))}
      <circle cx="399" cy="290" r="30" fill="none" stroke="#e14b3f" strokeWidth="4" />
      <text x="399" y="298" textAnchor="middle" fontSize="22">🎉</text>
      <path d="M 82 400 h 432" stroke="#4a8fe0" strokeWidth="8" strokeLinecap="round" />
      <path d="M 552 400 h 162" stroke="#3ec28a" strokeWidth="8" strokeLinecap="round" />
      <text x="70" y="70" fontSize="30" fontWeight="800" fill={INK}>
        KW 12
      </text>
    </g>
  ),
  year: () => (
    <g>
      <rect width="800" height="500" fill="#f6f1e7" />
      <circle cx="400" cy="250" r="235" fill="#fff" {...line} />
      {[
        ["#bfe3ff", 0],
        ["#c8f0b0", 1],
        ["#ffe08a", 2],
        ["#ffc199", 3],
      ].map(([c, q]) => {
        const a0 = (q / 4) * Math.PI * 2 - Math.PI / 2 - Math.PI / 12 - Math.PI / 6 + Math.PI / 6;
        const a1 = a0 + Math.PI / 2;
        const p = (a, r) => `${400 + Math.cos(a) * r} ${250 + Math.sin(a) * r}`;
        return <path key={q} d={`M ${p(a0, 110)} L ${p(a0, 232)} A 232 232 0 0 1 ${p(a1, 232)} L ${p(a1, 110)} A 110 110 0 0 0 ${p(a0, 110)} Z`} fill={c} transform="rotate(-90 400 250)" />;
      })}
      <circle cx="400" cy="250" r="110" fill="#fff" {...line} />
    </g>
  ),
  seasons: () => (
    <g>
      <rect width="400" height="250" fill="#c8f0b0" />
      <rect x="400" width="400" height="250" fill="#ffe08a" />
      <rect y="250" width="400" height="250" fill="#ffc199" />
      <rect x="400" y="250" width="400" height="250" fill="#d7ecff" />
      <line x1="400" y1="0" x2="400" y2="500" stroke="#fff" strokeWidth="6" />
      <line x1="0" y1="250" x2="800" y2="250" stroke="#fff" strokeWidth="6" />
    </g>
  ),
  kitchen: () => (
    <g>
      <Room wall="#f7ead2" floor="#b9b2a6" />
      {/* tiles */}
      {Array.from({ length: 10 }, (_, i) => (
        <line key={i} x1={160 + i * 62} y1="160" x2={160 + i * 62} y2="270" stroke="#e3d3b5" strokeWidth="2" />
      ))}
      {/* upper cabinets (Schrank) */}
      <rect x="170" y="40" width="390" height="110" rx="6" fill="#7fb7a4" {...line} />
      <line x1="300" y1="40" x2="300" y2="150" {...line} />
      <rect x="436" y="46" width="118" height="98" rx="3" fill="#f3efe6" {...line} strokeWidth="2" />
      <line x1="436" y1="95" x2="554" y2="95" stroke="#9b6b43" strokeWidth="4" />
      {/* utensils rail */}
      <line x1="170" y1="172" x2="280" y2="172" {...line} />
      {/* microwave */}
      <rect x="590" y="70" width="150" height="90" rx="8" fill="#d9dde3" {...line} />
      <rect x="602" y="82" width="92" height="66" rx="4" fill="#3a4150" />
      <circle cx="718" cy="100" r="7" fill={INK} />
      <rect x="708" y="120" width="20" height="8" fill={INK} />
      {/* fridge */}
      <rect x="25" y="95" width="125" height="325" rx="12" fill="#e8eef4" {...line} />
      <line x1="25" y1="215" x2="150" y2="215" {...line} />
      <line x1="135" y1="130" x2="135" y2="185" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <line x1="135" y1="240" x2="135" y2="300" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      {/* counter */}
      <rect x="160" y="262" width="620" height="16" fill="#d9c6a5" {...line} />
      <rect x="160" y="278" width="620" height="142" fill="#7fb7a4" {...line} />
      {/* sink + tap */}
      <rect x="205" y="262" width="110" height="10" fill="#9aa5b1" />
      <path d="M 260 262 v -32 h 26 v 10" fill="none" stroke="#7d8793" strokeWidth="7" strokeLinecap="round" />
      {/* dishwasher */}
      <rect x="172" y="290" width="128" height="122" rx="4" fill="#cfd6de" {...line} />
      <rect x="182" y="298" width="108" height="10" fill="#8a949f" />
      {/* drawers */}
      <rect x="312" y="290" width="96" height="28" rx="3" fill="#94c7b5" {...line} />
      <line x1="344" y1="304" x2="376" y2="304" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <rect x="312" y="326" width="96" height="86" rx="3" fill="#94c7b5" {...line} />
      {/* stove + oven */}
      <rect x="420" y="256" width="140" height="10" fill="#3a3a44" />
      <rect x="425" y="290" width="130" height="122" rx="4" fill="#3d3f48" {...line} />
      <rect x="440" y="320" width="100" height="70" rx="6" fill="#ffb15e" opacity="0.65" />
      <line x1="440" y1="305" x2="540" y2="305" stroke="#ccc" strokeWidth="5" strokeLinecap="round" />
      {/* coffee machine */}
      <rect x="590" y="185" width="60" height="77" rx="6" fill="#3a3a44" {...line} transform="translate(0 0)" />
      <rect x="603" y="228" width="34" height="24" fill="#9aa5b1" />
      {/* toaster */}
      <rect x="690" y="225" width="72" height="37" rx="12" fill="#e5e9ee" {...line} />
      <line x1="706" y1="232" x2="726" y2="232" {...line} />
      <line x1="734" y1="232" x2="754" y2="232" {...line} />
    </g>
  ),
  living: () => (
    <g>
      <Room wall="#e9e4f5" floor="#b98b5f" />
      <Window x={90} y={70} w={130} h={150} />
      <path d="M 40 50 h 30 v 240 h -30 z" fill="#c75b6a" {...line} />
      <path d="M 240 50 h 30 v 240 h -30 z" fill="#c75b6a" {...line} />
      <line x1="30" y1="50" x2="280" y2="50" {...line} />
      {/* picture frame drawn by emoji; shelf */}
      <rect x="670" y="60" width="120" height="360" fill="#a77447" {...line} />
      {[140, 220, 300].map(y => (
        <line key={y} x1="670" y1={y} x2="790" y2={y} {...line} />
      ))}
      {[0, 1, 2, 3].map(i => (
        <rect key={i} x={680 + i * 24} y="160" width="18" height="58" fill={["#ff6f61", "#4a8fe0", "#ffcc33", "#3ec28a"][i]} {...line} strokeWidth="2" />
      ))}
      {/* floor lamp */}
      <line x1="560" y1="200" x2="560" y2="415" {...line} strokeWidth="5" />
      <path d="M 525 200 L 540 150 L 580 150 L 595 200 Z" fill="#ffe08a" {...line} />
      <ellipse cx="560" cy="417" rx="26" ry="6" fill={INK} />
      {/* rug */}
      <ellipse cx="430" cy="458" rx="230" ry="32" fill="#d8a24a" {...line} />
      {/* sofa */}
      <rect x="290" y="300" width="250" height="70" rx="18" fill="#5b7fd0" {...line} />
      <rect x="270" y="330" width="290" height="60" rx="16" fill="#4a6ec0" {...line} />
      <rect x="310" y="302" width="40" height="32" rx="8" fill="#ffcc33" {...line} />
      {/* coffee table */}
      <rect x="350" y="412" width="140" height="12" rx="4" fill="#8a5a33" {...line} />
      <rect x="440" y="404" width="30" height="9" rx="3" fill={INK} />
      {/* armchair */}
      <rect x="610" y="320" width="100" height="80" rx="18" fill="#3ec28a" {...line} />
      <rect x="600" y="350" width="120" height="50" rx="14" fill="#2fae78" {...line} />
      {/* TV stand */}
      <rect x="60" y="410" width="120" height="14" fill="#8a5a33" {...line} />
      {/* fireplace? (low table for plant) */}
    </g>
  ),
  bedroom: () => (
    <g>
      <Room wall="#dbeee6" floor="#9f7d5c" />
      <rect width="800" height="26" fill="#f6f6f6" />
      <line x1="0" y1="26" x2="800" y2="26" stroke="#0002" strokeWidth="3" />
      <Window x={335} y={70} w={130} h={110} />
      <path d="M 290 55 h 40 v 150 h -40 z" fill="#f0b4c4" {...line} />
      <path d="M 470 55 h 40 v 150 h -40 z" fill="#f0b4c4" {...line} />
      {/* bed */}
      <rect x="175" y="250" width="30" height="190" rx="6" fill="#8a5a33" {...line} />
      <rect x="190" y="360" width="320" height="30" rx="4" fill="#f3f3f3" {...line} />
      <rect x="190" y="390" width="320" height="40" fill="#8a5a33" {...line} />
      <rect x="205" y="285" width="60" height="40" rx="12" fill="#fff" {...line} />
      <path d="M 280 320 Q 300 300 510 312 L 510 362 L 280 362 Z" fill="#5b7fd0" {...line} />
      {/* bedside table + lamp */}
      <rect x="45" y="340" width="100" height="80" rx="4" fill="#b98b5f" {...line} />
      <line x1="60" y1="370" x2="130" y2="370" {...line} />
      <line x1="120" y1="340" x2="120" y2="300" {...line} />
      <path d="M 100 300 L 108 270 L 132 270 L 140 300 Z" fill="#ffe08a" {...line} />
      {/* chest of drawers + mirror */}
      <rect x="510" y="200" width="120" height="110" rx="50" fill="#d8eefc" {...line} />
      <rect x="510" y="340" width="120" height="80" rx="4" fill="#c99a6b" {...line} />
      <line x1="510" y1="380" x2="630" y2="380" {...line} />
      {/* wardrobe */}
      <rect x="640" y="80" width="140" height="340" rx="6" fill="#a77447" {...line} />
      <line x1="710" y1="80" x2="710" y2="420" {...line} />
      <path d="M 690 105 q 0 -12 12 -12 M 702 105 l -30 22 h 60 l -30 -22" fill="none" {...line} />
    </g>
  ),
  bathroom: () => (
    <g>
      <Room wall="#e2f1f8" floor="#7c8ea0" />
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1={i * 60} y1="220" x2={i * 60} y2="420" stroke="#c9e2ee" strokeWidth="2" />
      ))}
      <line x1="0" y1="220" x2="800" y2="220" stroke="#c9e2ee" strokeWidth="2" />
      {/* shower pipe */}
      <path d="M 60 340 V 150 H 105" fill="none" stroke="#9aa5b1" strokeWidth="8" strokeLinecap="round" />
      {/* bathtub */}
      <path d="M 30 360 H 320 V 380 Q 320 430 270 430 H 80 Q 30 430 30 380 Z" fill="#fff" {...line} />
      <rect x="30" y="350" width="290" height="14" rx="6" fill="#f0f0f0" {...line} />
      {/* mirror */}
      <rect x="350" y="110" width="140" height="110" rx="12" fill="#cfe9f7" {...line} />
      <line x1="370" y1="190" x2="400" y2="130" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      {/* basin + tap */}
      <path d="M 345 300 H 495 Q 495 360 420 360 Q 345 360 345 300 Z" fill="#fff" {...line} />
      <rect x="405" y="360" width="30" height="60" fill="#fff" {...line} />
      <path d="M 410 300 v -20 h 22 v 8" fill="none" stroke="#7d8793" strokeWidth="7" strokeLinecap="round" />
      {/* shelf with comb */}
      <rect x="440" y="244" width="70" height="6" fill="#9aa5b1" />
      <path d="M 450 236 h 40" stroke={INK} strokeWidth="5" />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <line key={i} x1={452 + i * 7} y1="236" x2={452 + i * 7} y2="243" stroke={INK} strokeWidth="2" />
      ))}
      {/* toothpaste tube */}
      <path d="M 505 310 l 22 -14 l 8 8 l -22 14 z" fill="#ff6f61" {...line} strokeWidth="2" />
      {/* hair dryer on hook */}
      <path d="M 540 190 h 40 a 12 12 0 0 1 0 24 h -40 z" fill="#ff9ab0" {...line} />
      <rect x="548" y="212" width="12" height="26" rx="4" fill="#ff9ab0" {...line} />
      {/* towel rail */}
      <line x1="560" y1="260" x2="640" y2="260" stroke="#9aa5b1" strokeWidth="6" strokeLinecap="round" />
      <rect x="568" y="260" width="64" height="90" rx="6" fill="#ffcc33" {...line} />
      <line x1="568" y1="330" x2="632" y2="330" stroke="#e0a800" strokeWidth="4" />
    </g>
  ),
  house: () => (
    <g>
      <rect width="800" height="500" fill="#bfe3ff" />
      <rect y="420" width="800" height="80" fill="#7ccf73" />
      {/* chimney + roof */}
      <rect x="395" y="30" width="34" height="70" fill="#b5523b" {...line} />
      <path d="M 120 160 L 300 40 L 480 160 Z" fill="#c4553e" {...line} />
      {/* walls */}
      <rect x="140" y="160" width="320" height="260" fill="#f7e3b5" {...line} />
      <line x1="140" y1="290" x2="460" y2="290" stroke="#e0c58e" strokeWidth="3" />
      {/* windows */}
      <Window x={185} y={180} w={70} h={70} />
      <Window x={345} y={180} w={70} h={50} />
      <Window x={185} y={310} w={70} h={70} />
      {/* balcony */}
      <rect x="325" y="232" width="110" height="10" fill="#8a5a33" {...line} />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <line key={i} x1={333 + i * 19} y1="242" x2={333 + i * 19} y2="268" {...line} strokeWidth="2.5" />
      ))}
      <line x1="325" y1="268" x2="435" y2="268" {...line} />
      {/* door + bell */}
      <rect x="275" y="320" width="55" height="100" rx="4" fill="#8a5a33" {...line} />
      <circle cx="318" cy="372" r="4" fill="#ffcc33" />
      <circle cx="352" cy="345" r="7" fill="#ffcc33" {...line} strokeWidth="2" />
      {/* steps */}
      <rect x="262" y="420" width="80" height="12" fill="#c8c8c8" {...line} strokeWidth="2" />
      <rect x="252" y="432" width="100" height="12" fill="#c8c8c8" {...line} strokeWidth="2" />
      {/* basement window */}
      <rect x="175" y="428" width="50" height="22" fill="#5a6270" {...line} strokeWidth="2" />
      {/* mailbox post */}
      <line x1="115" y1="420" x2="115" y2="460" {...line} strokeWidth="5" />
      {/* garage */}
      <rect x="500" y="280" width="190" height="140" fill="#f0d9a8" {...line} />
      <path d="M 490 285 L 595 230 L 700 285 Z" fill="#c4553e" {...line} />
      <rect x="525" y="320" width="140" height="100" fill="#e6e6e6" {...line} />
      {[340, 360, 380, 400].map(y => (
        <line key={y} x1="525" y1={y} x2="665" y2={y} stroke="#b9b9b9" strokeWidth="3" />
      ))}
      {/* fence */}
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M ${640 + i * 26} 430 v -40 l 8 -10 l 8 10 v 40 z`} fill="#fff" {...line} strokeWidth="2" />
      ))}
      <line x1="636" y1="402" x2="800" y2="402" {...line} strokeWidth="2" />
      {/* garden flowers */}
      {[690, 720, 760].map(x => (
        <text key={x} x={x} y="478" fontSize="26" textAnchor="middle">🌷</text>
      ))}
    </g>
  ),
  face: () => (
    <g>
      <rect width="800" height="500" fill="#f6efe6" />
      {/* neck */}
      <rect x="350" y="390" width="100" height="110" fill="#f2c7a5" {...line} />
      {/* ears */}
      <ellipse cx="240" cy="225" rx="26" ry="45" fill="#f2c7a5" {...line} />
      <ellipse cx="560" cy="225" rx="26" ry="45" fill="#f2c7a5" {...line} />
      {/* face */}
      <ellipse cx="400" cy="230" rx="160" ry="185" fill="#f6d2b4" {...line} />
      {/* hair */}
      <path d="M 240 190 Q 230 40 400 40 Q 570 40 560 190 Q 520 90 400 100 Q 300 95 240 190 Z" fill="#6b4226" {...line} />
      {/* stubble/beard */}
      <path d="M 280 300 Q 400 450 520 300 Q 500 380 400 412 Q 300 380 280 300 Z" fill="#6b422633" />
      {/* brows */}
      <path d="M 300 172 Q 335 155 370 168" fill="none" stroke="#6b4226" strokeWidth="9" strokeLinecap="round" />
      <path d="M 430 168 Q 465 155 500 172" fill="none" stroke="#6b4226" strokeWidth="9" strokeLinecap="round" />
      {/* eyes */}
      {[335, 465].map(x => (
        <g key={x}>
          <ellipse cx={x} cy="205" rx="30" ry="18" fill="#fff" {...line} />
          <circle cx={x} cy="205" r="11" fill="#3d7bd9" />
          <circle cx={x} cy="205" r="5" fill={INK} />
        </g>
      ))}
      {/* nose */}
      <path d="M 400 210 Q 385 260 380 270 Q 400 282 420 270" fill="none" {...line} />
      {/* cheeks */}
      <circle cx="300" cy="275" r="24" fill="#ff9a9a55" />
      <circle cx="500" cy="275" r="24" fill="#ff9a9a55" />
      {/* mouth */}
      <path d="M 340 312 Q 400 360 460 312 Q 400 330 340 312 Z" fill="#c8474f" {...line} />
      <path d="M 352 318 Q 400 332 448 318 L 446 326 Q 400 338 354 326 Z" fill="#fff" />
    </g>
  ),
  figure: () => {
    const skin = "#f2c7a5";
    return (
      <g>
        <rect width="800" height="500" fill="#eef3f7" />
        <line x1="470" y1="20" x2="470" y2="480" stroke="#cfd8e0" strokeWidth="3" strokeDasharray="8 8" />
        {/* front figure */}
        <g>
          <circle cx="300" cy="60" r="40" fill={skin} {...line} />
          <rect x="285" y="98" width="30" height="22" fill={skin} {...line} />
          <path d="M 245 125 Q 300 112 355 125 L 360 270 L 240 270 Z" fill="#5b9bd5" {...line} />
          {/* arms */}
          <path d="M 245 128 L 218 225 L 200 290" fill="none" stroke={skin} strokeWidth="26" strokeLinecap="round" />
          <path d="M 355 128 L 382 225 L 400 290" fill="none" stroke={skin} strokeWidth="26" strokeLinecap="round" />
          <path d="M 245 128 L 218 225 L 200 290" fill="none" stroke={INK} strokeWidth="2" opacity="0.25" />
          <circle cx="196" cy="306" r="18" fill={skin} {...line} />
          <circle cx="404" cy="306" r="18" fill={skin} {...line} />
          {/* shorts + legs */}
          <path d="M 240 270 L 360 270 L 362 315 L 305 315 L 300 290 L 295 315 L 238 315 Z" fill="#2f3b52" {...line} />
          <path d="M 268 315 L 272 365 L 266 455" fill="none" stroke={skin} strokeWidth="30" strokeLinecap="round" />
          <path d="M 332 315 L 328 365 L 334 455" fill="none" stroke={skin} strokeWidth="30" strokeLinecap="round" />
          <ellipse cx="256" cy="470" rx="30" ry="12" fill={skin} {...line} />
          <ellipse cx="344" cy="470" rx="30" ry="12" fill={skin} {...line} />
          <circle cx="272" cy="365" r="5" fill="#0002" />
          <circle cx="328" cy="365" r="5" fill="#0002" />
        </g>
        {/* back view */}
        <g>
          <circle cx="600" cy="80" r="34" fill="#6b4226" {...line} />
          <path d="M 555 135 Q 600 122 645 135 L 650 270 L 550 270 Z" fill="#5b9bd5" {...line} />
          <path d="M 600 140 V 260" stroke="#3d7bbf" strokeWidth="3" />
          <path d="M 555 138 L 535 260" stroke={skin} strokeWidth="22" strokeLinecap="round" />
          <path d="M 645 138 L 665 260" stroke={skin} strokeWidth="22" strokeLinecap="round" />
          <path d="M 550 270 L 650 270 L 652 310 L 548 310 Z" fill="#2f3b52" {...line} />
          <path d="M 575 310 L 575 450" stroke={skin} strokeWidth="26" strokeLinecap="round" />
          <path d="M 625 310 L 625 450" stroke={skin} strokeWidth="26" strokeLinecap="round" />
        </g>
      </g>
    );
  },
  inside: () => (
    <g>
      <rect width="800" height="500" fill="#1f2433" />
      {/* body silhouette */}
      <circle cx="400" cy="65" r="48" fill="#ffffff14" stroke="#8fb3ff" strokeWidth="3" />
      <path d="M 340 125 Q 400 110 460 125 L 470 330 L 330 330 Z" fill="#ffffff14" stroke="#8fb3ff" strokeWidth="3" />
      <path d="M 340 128 L 300 230 L 285 320" fill="none" stroke="#8fb3ff" strokeWidth="24" strokeLinecap="round" opacity="0.35" />
      <path d="M 460 128 L 500 230 L 520 310" fill="none" stroke="#8fb3ff" strokeWidth="24" strokeLinecap="round" opacity="0.35" />
      <path d="M 370 330 L 360 480 M 430 330 L 440 480" stroke="#8fb3ff" strokeWidth="28" strokeLinecap="round" opacity="0.35" />
      {/* bone in the leg */}
      <path d="M 440 360 L 445 450" stroke="#f4f0e6" strokeWidth="9" strokeLinecap="round" />
      <circle cx="437" cy="358" r="8" fill="#f4f0e6" />
      <circle cx="447" cy="452" r="8" fill="#f4f0e6" />
      {/* lungs */}
      <path d="M 390 140 Q 350 140 345 200 Q 345 215 385 205 Z" fill="#ff9ab0" stroke="#fff" strokeWidth="2" />
      <path d="M 410 140 Q 450 140 455 200 Q 455 215 415 205 Z" fill="#ff9ab0" stroke="#fff" strokeWidth="2" opacity="0.7" />
      {/* liver, stomach */}
      <path d="M 345 225 Q 360 215 405 222 Q 400 250 350 250 Z" fill="#9b3b3b" stroke="#fff" strokeWidth="2" />
      <path d="M 415 225 Q 455 220 450 250 Q 440 265 420 255 Q 425 240 412 236 Z" fill="#ffb15e" stroke="#fff" strokeWidth="2" />
      {/* kidneys */}
      <ellipse cx="355" cy="275" rx="9" ry="14" fill="#c0504d" stroke="#fff" strokeWidth="2" />
      <ellipse cx="455" cy="275" rx="9" ry="14" fill="#c0504d" stroke="#fff" strokeWidth="2" />
      {/* intestines */}
      <path d="M 370 280 q 15 -12 30 0 t 30 0 M 372 295 q 15 12 28 0 t 28 0 M 372 312 q 15 -10 28 0 t 28 0" fill="none" stroke="#ffcf9e" strokeWidth="7" strokeLinecap="round" />
      {/* muscle on arm */}
      <ellipse cx="305" cy="205" rx="14" ry="26" fill="#d9534f" opacity="0.8" transform="rotate(20 305 205)" />
      {/* blood drop */}
      <path d="M 535 280 Q 520 305 535 315 Q 550 305 535 280 Z" fill="#d7263d" />
    </g>
  ),
  doctor: () => (
    <g>
      <Room wall="#e6f4f1" floor="#bcd3cf" horizon={350} />
      <Window x={560} y={40} w={220} h={140} />
      <rect x="40" y="60" width="100" height="100" rx="8" fill="#fff" {...line} />
      <rect x="260" y="360" width="500" height="20" rx="6" fill="#fff" {...line} />
    </g>
  ),
  classroom: () => (
    <g>
      <Room wall="#f4ecd8" floor="#b48a5a" horizon={300} />
      {/* blackboard */}
      <rect x="100" y="30" width="440" height="160" rx="6" fill="#2f5d46" stroke="#8a5a33" strokeWidth="10" />
      <text x="130" y="85" fontSize="30" fill="#f4f4f4" fontFamily="cursive">der · die · das</text>
      <text x="130" y="135" fontSize="26" fill="#f4f4f4" fontFamily="cursive">2 + 2 = 4</text>
      <rect x="100" y="195" width="440" height="10" fill="#8a5a33" />
      <rect x="228" y="190" width="26" height="7" rx="3" fill="#fff" />
      {/* desk */}
      <rect x="190" y="365" width="440" height="20" rx="4" fill="#c99a6b" {...line} />
      <rect x="205" y="385" width="18" height="100" fill="#8a5a33" />
      <rect x="597" y="385" width="18" height="100" fill="#8a5a33" />
      {/* eraser, sharpener, glue */}
      <rect x="238" y="376" width="34" height="18" rx="4" fill="#ff8fa3" {...line} strokeWidth="2" />
      <rect x="300" y="378" width="22" height="18" rx="3" fill="#4a8fe0" {...line} strokeWidth="2" />
      <rect x="350" y="360" width="20" height="36" rx="5" fill="#ffcc33" {...line} strokeWidth="2" transform="rotate(90 360 378)" />
    </g>
  ),
  office: () => (
    <g>
      <Room wall="#e8edf3" floor="#8f99a6" horizon={400} />
      <rect x="120" y="140" width="160" height="10" fill="#9b6b43" {...line} />
      {/* desk */}
      <rect x="130" y="320" width="540" height="22" rx="4" fill="#c99a6b" {...line} />
      <rect x="150" y="342" width="18" height="120" fill="#8a5a33" />
      <rect x="632" y="342" width="18" height="120" fill="#8a5a33" />
      {/* hole punch */}
      <rect x="150" y="295" width="44" height="25" rx="6" fill="#4f5664" {...line} strokeWidth="2" />
      <rect x="145" y="312" width="54" height="8" rx="3" fill="#9aa5b1" />
      {/* desk lamp */}
      <path d="M 100 320 L 105 255 L 135 215" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M 118 205 L 155 200 L 150 235 Z" fill="#ffcc33" {...line} />
      {/* chair */}
      <rect x="350" y="395" width="100" height="22" rx="8" fill="#3a4150" {...line} />
      <line x1="400" y1="417" x2="400" y2="470" {...line} strokeWidth="6" />
      <line x1="360" y1="478" x2="440" y2="478" {...line} strokeWidth="6" />
      {/* side table + coffee machine */}
      <rect x="640" y="270" width="100" height="10" fill="#8a5a33" />
      <rect x="660" y="195" width="60" height="75" rx="6" fill="#3a3a44" {...line} />
      <rect x="673" y="236" width="34" height="24" fill="#9aa5b1" />
    </g>
  ),
  workshop: () => (
    <g>
      <rect width="800" height="500" fill="#e9d9bf" />
      {/* pegboard */}
      <rect x="60" y="50" width="600" height="200" rx="6" fill="#c9a77a" {...line} />
      {Array.from({ length: 11 }, (_, i) =>
        Array.from({ length: 4 }, (_, j) => <circle key={`${i}-${j}`} cx={85 + i * 55} cy={70 + j * 50} r="3" fill="#8a6a43" />),
      )}
      {/* pliers */}
      <path d="M 440 90 L 455 125 L 445 150 M 460 90 L 445 125 L 455 150" fill="none" stroke="#d14b3f" strokeWidth="8" strokeLinecap="round" />
      {/* file */}
      <rect x="508" y="80" width="12" height="70" rx="3" fill="#8f99a6" {...line} strokeWidth="2" />
      <rect x="506" y="140" width="16" height="22" rx="4" fill="#8a5a33" />
      {/* tape measure */}
      <rect x="565" y="92" width="50" height="46" rx="10" fill="#ffcc33" {...line} />
      <circle cx="590" cy="115" r="9" fill="#3a3a44" />
      {/* spirit level */}
      <rect x="545" y="186" width="110" height="18" rx="4" fill="#3ec28a" {...line} />
      <rect x="592" y="190" width="18" height="10" rx="4" fill="#d2ff7a" stroke={INK} strokeWidth="1.5" />
      {/* drill */}
      <path d="M 225 190 h 75 a 14 14 0 0 1 0 28 h -50 l -10 40 h -18 l 6 -40 z" fill="#2f6fd1" {...line} />
      <rect x="300" y="198" width="26" height="10" fill="#9aa5b1" />
      {/* bench */}
      <rect x="40" y="340" width="640" height="24" fill="#8a5a33" {...line} />
      <rect x="60" y="364" width="20" height="120" fill="#6b4226" />
      <rect x="640" y="364" width="20" height="120" fill="#6b4226" />
      {/* vise */}
      <rect x="105" y="300" width="90" height="40" rx="4" fill="#5b6572" {...line} />
      <line x1="150" y1="300" x2="150" y2="270" stroke={INK} strokeWidth="6" />
      <line x1="125" y1="270" x2="175" y2="270" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      {/* nut and nail */}
      <polygon points="480,312 490,318 490,330 480,336 470,330 470,318" fill="#b9c0c9" {...line} strokeWidth="2" />
      <circle cx="480" cy="324" r="4" fill="#5b6572" />
      <path d="M 506 312 h 18 M 515 312 v 26" stroke="#7d8793" strokeWidth="4" strokeLinecap="round" />
      {/* ladder */}
      <path d="M 700 470 L 740 130 M 760 470 L 790 130" stroke="#d8a24a" strokeWidth="8" strokeLinecap="round" />
      {[170, 230, 290, 350, 410].map(y => (
        <line key={y} x1={700 + (470 - y) * 0.118} y1={y} x2={760 + (470 - y) * 0.088} y2={y} stroke="#d8a24a" strokeWidth="6" />
      ))}
      {/* cable */}
      <path d="M 600 470 q 30 -40 60 -20 t 60 0 t 40 -10" fill="none" stroke="#222" strokeWidth="6" strokeLinecap="round" />
    </g>
  ),
  machine: () => {
    const gear = (cx, cy, r, teeth, fill) => {
      const pts = [];
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rr = i % 2 ? r : r + 9;
        pts.push(`${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`);
      }
      return (
        <g>
          <polygon points={pts.join(" ")} fill={fill} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx={cx} cy={cy} r={r * 0.3} fill="#e8eef4" stroke={INK} strokeWidth="2" />
        </g>
      );
    };
    return (
      <g>
        <rect width="800" height="500" fill="#eaf0f6" />
        {Array.from({ length: 17 }, (_, i) => (
          <line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2="500" stroke="#d6e1ec" strokeWidth="1.5" />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 50} x2="800" y2={i * 50} stroke="#d6e1ec" strokeWidth="1.5" />
        ))}
        {/* motor */}
        <rect x="50" y="175" width="140" height="90" rx="12" fill="#3a6fbf" {...line} />
        {[75, 100, 125, 150].map(x => (
          <line key={x} x1={x} y1="182" x2={x} y2="258" stroke="#ffffff55" strokeWidth="4" />
        ))}
        <rect x="100" y="140" width="40" height="22" rx="4" fill="#ffcc33" {...line} strokeWidth="2" />
        {/* input shaft */}
        <rect x="190" y="232" width="220" height="16" fill="#9aa5b1" {...line} strokeWidth="2" />
        {/* gearbox housing */}
        <rect x="310" y="140" width="260" height="190" rx="14" fill="#ffffffaa" stroke={INK} strokeWidth="3" strokeDasharray="10 6" />
        {/* bearings */}
        <circle cx="320" cy="240" r="16" fill="#c9cfd6" stroke={INK} strokeWidth="2.5" />
        <circle cx="320" cy="240" r="7" fill="#fff" stroke={INK} strokeWidth="2" />
        {/* seal */}
        <rect x="294" y="226" width="10" height="28" rx="3" fill="#222" />
        {gear(390, 240, 42, 14, "#ffb15e")}
        {gear(475, 300 - 60 + 60, 30, 10, "#3ec28a")}
        {/* output axle */}
        <rect x="475" y="292" width="140" height="16" fill="#9aa5b1" {...line} strokeWidth="2" />
        {/* sensor */}
        <rect x="455" y="335" width="30" height="20" rx="4" fill="#5b6572" {...line} strokeWidth="2" />
        <path d="M 492 340 q 8 5 0 10 M 500 336 q 12 9 0 18" fill="none" stroke="#3a6fbf" strokeWidth="2.5" strokeLinecap="round" />
        {/* pump with piston */}
        <rect x="630" y="255" width="100" height="90" rx="8" fill="#9aa5b1" {...line} />
        <rect x="660" y="345" width="40" height="90" fill="#e8eef4" {...line} />
        <rect x="664" y="380" width="32" height="20" fill="#5b6572" />
        <line x1="680" y1="400" x2="680" y2="440" stroke={INK} strokeWidth="5" />
        {/* pipe + valve + spring */}
        <rect x="672" y="120" width="16" height="135" fill="#b0b8c2" {...line} strokeWidth="2" />
        <path d="M 660 92 L 700 118 L 700 92 L 660 118 Z" fill="#d14b3f" {...line} strokeWidth="2" />
        <path d="M 680 92 v -10 M 645 82 l 10 -6 l -10 -6 l 10 -6 l -10 -6 l 10 -6" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <line x1="645" y1="82" x2="680" y2="82" stroke={INK} strokeWidth="3" />
      </g>
    );
  },
  materials: () => {
    const tiles = [
      ["#9aa3ad", "steel"],
      ["#5a4a42", "iron"],
      ["#d7dde3", "alu"],
      ["#d2793b", "copper"],
      ["#c48a52", "wood"],
      ["#ff6f91", "plastic"],
      ["#26262b", "rubber"],
      ["#bfe3ffcc", "glass"],
      ["#a9a9a4", "concrete"],
      ["#8d8f94", "stone"],
      ["#fbfaf5", "paper"],
      ["#b7bfc8", "metal"],
    ];
    return (
      <g>
        <rect width="800" height="500" fill="#efe9de" />
        {tiles.map(([c, kind], i) => {
          const x = 120 + (i % 4) * 190;
          const y = 120 + Math.floor(i / 4) * 150;
          return (
            <g key={kind}>
              <rect x={x - 75} y={y - 55} width="150" height="110" rx="12" fill={c} {...line} />
              {kind === "wood" && [0, 1, 2, 3].map(k => <path key={k} d={`M ${x - 70} ${y - 35 + k * 22} q 70 -14 140 0`} fill="none" stroke="#8a5a33" strokeWidth="3" />)}
              {kind === "steel" && [0, 1, 2, 3, 4].map(k => <line key={k} x1={x - 70} y1={y - 40 + k * 20} x2={x + 70} y2={y - 40 + k * 20} stroke="#ffffff66" strokeWidth="2" />)}
              {kind === "iron" && <circle cx={x + 30} cy={y + 20} r="18" fill="#a0522d88" />}
              {kind === "glass" && <line x1={x - 40} y1={y + 30} x2={x + 10} y2={y - 35} stroke="#fff" strokeWidth="6" strokeLinecap="round" />}
              {kind === "concrete" && [0, 1, 2, 3, 4, 5, 6].map(k => <circle key={k} cx={x - 55 + ((k * 37) % 110)} cy={y - 35 + ((k * 23) % 70)} r="4" fill="#7a7a76" />)}
              {kind === "stone" && <path d={`M ${x - 60} ${y + 30} L ${x - 30} ${y - 40} L ${x + 50} ${y - 30} L ${x + 60} ${y + 35} Z`} fill="#6f7277" />}
              {kind === "paper" && [0, 1, 2].map(k => <line key={k} x1={x - 50} y1={y - 20 + k * 20} x2={x + 50} y2={y - 20 + k * 20} stroke="#9ec5ff" strokeWidth="2" />)}
              {kind === "metal" && <path d={`M ${x - 60} ${y + 35} L ${x - 20} ${y - 40} L ${x + 60} ${y - 40} L ${x + 20} ${y + 35} Z`} fill="#dfe4e9" />}
              {kind === "copper" && <path d={`M ${x - 70} ${y} q 35 -30 70 0 t 70 0`} fill="none" stroke="#f3a46b" strokeWidth="6" />}
              {kind === "rubber" && <circle cx={x} cy={y} r="30" fill="none" stroke="#555" strokeWidth="10" />}
              {kind === "plastic" && <rect x={x - 30} y={y - 30} width="60" height="60" rx="16" fill="#ffd1dc" />}
            </g>
          );
        })}
      </g>
    );
  },
  plane: () => (
    <g>
      <rect width="800" height="500" fill="#cfe8ff" />
      <path d="M 0 420 Q 200 380 400 430 T 800 410 V 500 H 0 Z" fill="#a8d99c" opacity="0.6" />
      {/* wings */}
      <path d="M 60 170 H 740 Q 750 175 740 230 H 60 Q 50 200 60 170 Z" fill="#f4f6f9" {...line} />
      {/* ailerons (outboard) and flaps (inboard) */}
      <rect x="62" y="214" width="120" height="16" fill="#ffb15e" {...line} strokeWidth="2" />
      <rect x="618" y="214" width="120" height="16" fill="#ffb15e" {...line} strokeWidth="2" />
      <rect x="230" y="214" width="140" height="16" fill="#9ad0ff" {...line} strokeWidth="2" />
      <rect x="430" y="214" width="140" height="16" fill="#9ad0ff" {...line} strokeWidth="2" />
      {/* fuel tank caps */}
      <circle cx="200" cy="185" r="7" fill="#d14b3f" />
      <circle cx="600" cy="185" r="7" fill="#d14b3f" />
      {/* fuselage */}
      <path d="M 370 80 Q 400 60 430 80 L 425 400 Q 400 412 375 400 Z" fill="#ffffff" {...line} />
      <path d="M 370 80 Q 400 60 430 80 L 430 100 L 370 100 Z" fill="#e14b3f" {...line} />
      {/* cockpit glass */}
      <path d="M 378 120 Q 400 106 422 120 L 420 170 L 380 170 Z" fill="#3a6fbf" {...line} />
      {/* tail plane + elevator */}
      <path d="M 290 400 H 510 L 505 430 H 295 Z" fill="#f4f6f9" {...line} />
      <rect x="298" y="430" width="204" height="18" fill="#3ec28a" {...line} strokeWidth="2" />
      {/* fin + rudder seen from above */}
      <rect x="393" y="360" width="14" height="95" fill="#e14b3f" {...line} strokeWidth="2" />
      <rect x="393" y="455" width="14" height="28" fill="#c084fc" {...line} strokeWidth="2" />
      {/* propeller */}
      <ellipse cx="400" cy="45" rx="70" ry="8" fill="#3a3a44" />
      <circle cx="400" cy="58" r="12" fill="#e14b3f" {...line} strokeWidth="2" />
    </g>
  ),
  cockpit: () => {
    const dial = (cx, cy, kind) => (
      <g key={kind}>
        <circle cx={cx} cy={cy} r="52" fill="#111318" stroke="#5b6572" strokeWidth="6" />
        {kind === "horizon" ? (
          <>
            <clipPath id="sc-hz">
              <circle cx={cx} cy={cy} r="48" />
            </clipPath>
            <g clipPath="url(#sc-hz)" transform={`rotate(-12 ${cx} ${cy})`}>
              <rect x={cx - 60} y={cy - 60} width="120" height="60" fill="#3a8be0" />
              <rect x={cx - 60} y={cy} width="120" height="60" fill="#a0642d" />
              <line x1={cx - 60} y1={cy} x2={cx + 60} y2={cy} stroke="#fff" strokeWidth="2" />
            </g>
            <path d={`M ${cx - 30} ${cy} h 18 l 6 8 l 6 -8 h 18`} fill="none" stroke="#ffcc33" strokeWidth="4" />
          </>
        ) : (
          <>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <line key={i} x1={cx + Math.cos(a) * 40} y1={cy + Math.sin(a) * 40} x2={cx + Math.cos(a) * 47} y2={cy + Math.sin(a) * 47} stroke="#fff" strokeWidth="2.5" />;
            })}
            {kind === "compass" && (
              <text x={cx} y={cy - 18} textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">
                N
              </text>
            )}
            {kind === "speed" && <path d={`M ${cx + 34} ${cy - 30} A 45 45 0 0 1 ${cx + 44} ${cy + 10}`} fill="none" stroke="#3ec28a" strokeWidth="6" />}
            <line x1={cx} y1={cy} x2={cx + (kind === "alt" ? 0 : 26)} y2={cy - (kind === "alt" ? 36 : 22)} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            {kind === "vsi" && <line x1={cx} y1={cy} x2={cx - 36} y2={cy} stroke="#ffcc33" strokeWidth="3" />}
            {kind === "clock" && <line x1={cx} y1={cy} x2={cx - 18} y2={cy + 18} stroke="#fff" strokeWidth="3" />}
            <circle cx={cx} cy={cy} r="5" fill="#fff" />
          </>
        )}
      </g>
    );
    return (
      <g>
        <rect width="800" height="500" fill="#7fb8e8" />
        <path d="M 0 0 H 800 V 60 Q 400 20 0 60 Z" fill="#2b2f38" />
        <rect y="70" width="800" height="300" rx="20" fill="#2b2f38" />
        {dial(155, 155, "speed")}
        {dial(285, 155, "horizon")}
        {dial(415, 155, "alt")}
        {dial(155, 285, "clock")}
        {dial(285, 285, "compass")}
        {dial(415, 285, "vsi")}
        {/* radio stack */}
        <rect x="520" y="105" width="160" height="70" rx="6" fill="#111318" stroke="#5b6572" strokeWidth="3" />
        <text x="535" y="150" fontSize="24" fill="#3ee0a0" fontFamily="monospace">
          123.450
        </text>
        {/* switches */}
        {[0, 1, 2, 3, 4].map(i => (
          <g key={i}>
            <rect x={530 + i * 30} y="225" width="16" height="40" rx="4" fill="#111318" stroke="#5b6572" strokeWidth="2" />
            <rect x={533 + i * 30} y={i % 2 ? 245 : 229} width="10" height="16" rx="2" fill="#e8eef4" />
          </g>
        ))}
        {/* yoke */}
        <rect x="270" y="370" width="30" height="80" fill="#3a3a44" />
        <path d="M 190 380 Q 190 350 220 350 H 350 Q 380 350 380 380 V 420 H 345 V 390 H 225 V 420 H 190 Z" fill="#202228" stroke="#5b6572" strokeWidth="3" />
        {/* throttle */}
        <rect x="540" y="330" width="40" height="60" rx="6" fill="#202228" />
        <line x1="560" y1="390" x2="560" y2="420" stroke="#9aa5b1" strokeWidth="8" />
        <circle cx="560" cy="380" r="16" fill="#111" stroke="#5b6572" strokeWidth="3" />
        {/* floor + pedals */}
        <rect y="440" width="800" height="60" fill="#1a1c22" />
        <rect x="110" y="455" width="60" height="30" rx="6" fill="#5b6572" />
        <rect x="400" y="455" width="60" height="30" rx="6" fill="#5b6572" />
        {/* seat belt */}
        <path d="M 730 440 L 800 380" stroke="#e14b3f" strokeWidth="14" />
        <rect x="745" y="455" width="30" height="24" rx="4" fill="#9aa5b1" />
      </g>
    );
  },
  airport: () => (
    <g>
      <rect width="800" height="320" fill="#bfe3ff" />
      <rect y="300" width="800" height="200" fill="#8fcf7f" />
      {/* runway */}
      <path d="M 0 420 H 800 V 475 H 0 Z" fill="#4d525c" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={20 + i * 82} y="444" width="46" height="7" fill="#fff" />
      ))}
      {/* taxiway */}
      <path d="M 560 420 L 620 330 H 800 V 350 H 640 L 590 420 Z" fill="#666b75" />
      <path d="M 575 420 L 630 340 H 800" fill="none" stroke="#ffcc33" strokeWidth="3" />
      {/* tower */}
      <rect x="80" y="130" width="30" height="190" fill="#e8eef4" {...line} />
      <path d="M 55 85 H 135 L 125 130 H 65 Z" fill="#3a6fbf" {...line} />
      <rect x="60" y="75" width="70" height="12" fill="#e8eef4" {...line} />
      {/* hangar */}
      <path d="M 200 300 V 220 Q 290 140 380 220 V 300 Z" fill="#c9cfd6" {...line} />
      <rect x="240" y="240" width="100" height="60" fill="#5b6572" />
      {/* terminal with gate */}
      <rect x="600" y="180" width="200" height="120" fill="#e8eef4" {...line} />
      <rect x="610" y="190" width="180" height="20" fill="#3a6fbf" opacity="0.5" />
      <rect x="660" y="140" width="60" height="50" fill="#ffcc33" {...line} />
      <text x="690" y="173" textAnchor="middle" fontSize="20" fontWeight="800" fill={INK}>
        B12
      </text>
      {/* windsock */}
      <line x1="510" y1="140" x2="510" y2="310" {...line} strokeWidth="4" />
      <path d="M 512 145 L 570 150 L 570 168 L 512 175 Z" fill="#ff8a3d" {...line} strokeWidth="2" />
      <line x1="530" y1="146" x2="530" y2="173" stroke="#fff" strokeWidth="5" />
      <line x1="550" y1="148" x2="550" y2="170" stroke="#fff" strokeWidth="5" />
      {/* plane on the runway, side view */}
      <path d="M 60 390 Q 70 370 110 368 H 300 L 340 330 H 360 L 350 372 Q 360 380 350 392 H 80 Q 60 392 60 390 Z" fill="#fff" {...line} />
      <path d="M 120 376 h 120" stroke="#3a6fbf" strokeWidth="8" strokeDasharray="10 6" />
      <path d="M 170 385 L 260 405 L 280 392 Z" fill="#e8eef4" {...line} strokeWidth="2" />
      <line x1="205" y1="392" x2="205" y2="410" stroke={INK} strokeWidth="5" />
      <circle cx="205" cy="414" r="8" fill={INK} />
      <line x1="95" y1="392" x2="95" y2="410" stroke={INK} strokeWidth="4" />
      <circle cx="95" cy="414" r="7" fill={INK} />
    </g>
  ),
  landscape: () => (
    <g>
      <rect width="800" height="500" fill="#a9dcff" />
      {/* mountains + cave */}
      <path d="M 40 260 L 230 60 L 360 220 L 430 140 L 520 260 Z" fill="#8a8f99" {...line} />
      <path d="M 200 92 L 230 60 L 262 98 L 245 92 L 230 105 Z" fill="#fff" />
      <path d="M 285 210 q 15 -25 30 0 z" fill="#2b2a33" />
      {/* waterfall */}
      <path d="M 400 160 Q 395 200 410 255" stroke="#e8f6ff" strokeWidth="14" fill="none" strokeLinecap="round" />
      {/* hills */}
      <path d="M 430 260 Q 560 150 690 260 Z" fill="#7cc46b" {...line} />
      {/* valley floor, meadow, forest */}
      <rect y="250" width="800" height="250" fill="#9ad67f" />
      {[60, 95, 130, 165, 80, 115, 150].map((x, i) => (
        <path key={i} d={`M ${x} ${i < 4 ? 270 : 235} l 20 -50 l 20 50 z`} fill="#2f7d4a" {...line} strokeWidth="2" transform={`translate(${i < 4 ? 0 : 0} 0)`} />
      ))}
      {/* field */}
      <path d="M 520 270 H 680 L 700 330 H 500 Z" fill="#f2d16b" {...line} strokeWidth="2" />
      {[540, 570, 600, 630, 660].map(x => (
        <line key={x} x1={x} y1="272" x2={x - 10} y2="328" stroke="#d9b34b" strokeWidth="3" />
      ))}
      {/* lake */}
      <ellipse cx="690" cy="245" rx="70" ry="22" fill="#4aa3e8" {...line} strokeWidth="2" />
      {/* stream and river */}
      <path d="M 410 255 Q 430 280 400 300 Q 360 330 380 360 Q 400 400 460 420" fill="none" stroke="#4aa3e8" strokeWidth="22" strokeLinecap="round" />
      <path d="M 410 255 Q 430 280 400 300" fill="none" stroke="#6ab8f0" strokeWidth="9" strokeLinecap="round" />
      {/* bridge */}
      <path d="M 300 365 Q 335 335 370 365" fill="none" stroke="#8a5a33" strokeWidth="9" />
      {/* path */}
      <path d="M 90 500 Q 180 420 260 380 Q 300 365 300 365" fill="none" stroke="#e5c896" strokeWidth="16" strokeLinecap="round" />
      {/* coast, beach, sea, island */}
      <path d="M 420 500 Q 470 420 560 400 Q 680 380 800 390 V 500 Z" fill="#f2dba0" />
      <path d="M 520 500 Q 560 440 640 430 Q 720 420 800 425 V 500 Z" fill="#2f84d6" />
      <ellipse cx="730" cy="410" rx="40" ry="12" fill="#f2dba0" {...line} strokeWidth="2" />
      <text x="730" y="406" fontSize="30" textAnchor="middle">🌴</text>
      <text x="120" y="70" fontSize="40">☁️</text>
    </g>
  ),
  farm: () => (
    <g>
      <rect width="800" height="500" fill="#bfe3ff" />
      <rect y="200" width="800" height="300" fill="#9ad67f" />
      <path d="M 60 280 V 160 L 170 90 L 280 160 V 280 Z" fill="#c4453e" {...line} />
      <path d="M 130 280 V 200 H 210 V 280" fill="#8a2f2a" {...line} />
      <path d="M 130 200 L 210 280 M 210 200 L 130 280" stroke="#fff" strokeWidth="4" />
      <text x="140" y="70" fontSize="44" textAnchor="middle">🚜</text>
      {[300, 360, 420, 480, 540, 600, 660, 720].map(x => (
        <line key={x} x1={x} y1="300" x2={x} y2="340" stroke="#8a5a33" strokeWidth="6" />
      ))}
      <line x1="290" y1="310" x2="740" y2="310" stroke="#8a5a33" strokeWidth="5" />
      <line x1="290" y1="330" x2="740" y2="330" stroke="#8a5a33" strokeWidth="5" />
    </g>
  ),
  meadow: () => (
    <g>
      <rect width="800" height="500" fill="#d9f2c4" />
      {Array.from({ length: 60 }, (_, i) => (
        <path key={i} d={`M ${(i * 53) % 800} 500 q ${(i % 5) * 4 - 8} -60 ${(i % 3) * 6 - 6} -${80 + (i % 7) * 18}`} stroke="#7cc46b" strokeWidth="4" fill="none" />
      ))}
    </g>
  ),
};


// Prepositions: a 3 × 3 grid of little panels.
const PANEL_W = 800 / 3;
const PANEL_H = 500 / 3;
const panelCenter = i => [Math.round(PANEL_W * (i % 3) + PANEL_W / 2), Math.round(PANEL_H * Math.floor(i / 3) + PANEL_H / 2)];

function Panels({ children }) {
  return (
    <g>
      <rect width="800" height="500" fill="#f6f1e7" />
      {Array.from({ length: 9 }, (_, i) => {
        const [cx, cy] = panelCenter(i);
        return <rect key={i} x={cx - PANEL_W / 2 + 6} y={cy - PANEL_H / 2 + 6} width={PANEL_W - 12} height={PANEL_H - 12} rx="14" fill={i % 2 ? "#eef6ff" : "#fff8ea"} stroke="#e3d8c4" strokeWidth="2" />;
      })}
      {children}
    </g>
  );
}

const Box = ({ x, y, w = 70, h = 52 }) => (
  <g>
    <rect x={x - w / 2} y={y} width={w} height={h} rx="4" fill="#c48a52" {...line} />
    <line x1={x - w / 2} y1={y + 12} x2={x + w / 2} y2={y + 12} stroke="#8a5a33" strokeWidth="3" />
  </g>
);
const Emo = ({ x, y, size = 40, children }) => (
  <text x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central">
    {children}
  </text>
);
const Ground = ({ cx, cy }) => <line x1={cx - 110} y1={cy + 50} x2={cx + 110} y2={cy + 50} stroke="#cdbf9f" strokeWidth="4" strokeLinecap="round" />;
const Arrow = ({ d }) => <path d={d} fill="none" stroke="#e14b3f" strokeWidth="5" strokeDasharray="10 7" strokeLinecap="round" markerEnd="url(#sc-arrow)" />;

ARTS.wo = () => {
  const c = panelCenter;
  return (
    <Panels>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => (
        <Ground key={i} cx={c(i)[0]} cy={c(i)[1]} />
      ))}
      {/* auf */}
      <Box x={c(0)[0]} y={c(0)[1] - 2} />
      <Emo x={c(0)[0]} y={c(0)[1] - 26}>🐈</Emo>
      {/* unter: a table */}
      <rect x={c(1)[0] - 60} y={c(1)[1] - 12} width="120" height="10" rx="3" fill="#8a5a33" {...line} />
      <line x1={c(1)[0] - 50} y1={c(1)[1] - 2} x2={c(1)[0] - 50} y2={c(1)[1] + 50} {...line} strokeWidth="5" />
      <line x1={c(1)[0] + 50} y1={c(1)[1] - 2} x2={c(1)[0] + 50} y2={c(1)[1] + 50} {...line} strokeWidth="5" />
      <Emo x={c(1)[0]} y={c(1)[1] + 28}>🐈</Emo>
      {/* über: bird above the box */}
      <Box x={c(2)[0]} y={c(2)[1] - 2} />
      <Emo x={c(2)[0]} y={c(2)[1] - 50} size={34}>🐦</Emo>
      {/* neben */}
      <Box x={c(3)[0] - 30} y={c(3)[1] - 2} />
      <Emo x={c(3)[0] + 45} y={c(3)[1] + 28}>🐈</Emo>
      {/* hinter: cat drawn first, the box hides it */}
      <Emo x={c(4)[0] + 12} y={c(4)[1] - 8} size={44}>🐈</Emo>
      <Box x={c(4)[0]} y={c(4)[1] - 2} w={84} />
      {/* vor */}
      <Box x={c(5)[0]} y={c(5)[1] - 20} />
      <Emo x={c(5)[0] + 10} y={c(5)[1] + 32} size={44}>🐈</Emo>
      {/* in: cat inside an open box */}
      <rect x={c(6)[0] - 35} y={c(6)[1] - 2} width="70" height="52" fill="#8a5a33" {...line} />
      <Emo x={c(6)[0]} y={c(6)[1] + 4}>🐈</Emo>
      <rect x={c(6)[0] - 38} y={c(6)[1] + 16} width="76" height="34" rx="3" fill="#c48a52" {...line} />
      <path d={`M ${c(6)[0] - 38} ${c(6)[1] - 2} l -16 -16 M ${c(6)[0] + 38} ${c(6)[1] - 2} l 16 -16`} {...line} />
      {/* zwischen */}
      <Box x={c(7)[0] - 62} y={c(7)[1] - 2} w={56} />
      <Box x={c(7)[0] + 62} y={c(7)[1] - 2} w={56} />
      <Emo x={c(7)[0]} y={c(7)[1] + 28}>🐈</Emo>
      {/* an: a picture on the wall */}
      <rect x={c(8)[0] - 105} y={c(8)[1] - 70} width="130" height="120" fill="#e9dcc3" {...line} />
      <Emo x={c(8)[0] - 40} y={c(8)[1] - 15} size={46}>🖼️</Emo>
    </Panels>
  );
};

ARTS.wohin = () => {
  const c = panelCenter;
  return (
    <Panels>
      <defs>
        <marker id="sc-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#e14b3f" />
        </marker>
      </defs>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => (
        <Ground key={i} cx={c(i)[0]} cy={c(i)[1]} />
      ))}
      {/* in (+Akk): into the house */}
      <Emo x={c(0)[0] + 55} y={c(0)[1] + 10} size={70}>🏠</Emo>
      <Emo x={c(0)[0] - 85} y={c(0)[1] + 25} size={36}>🚶</Emo>
      <Arrow d={`M ${c(0)[0] - 62} ${c(0)[1] + 30} H ${c(0)[0] + 40}`} />
      {/* aus: out of the house */}
      <Emo x={c(1)[0] - 55} y={c(1)[1] + 10} size={70}>🏠</Emo>
      <Arrow d={`M ${c(1)[0] - 40} ${c(1)[1] + 30} H ${c(1)[0] + 60}`} />
      <Emo x={c(1)[0] + 88} y={c(1)[1] + 25} size={36}>🚶</Emo>
      {/* durch: through a tunnel */}
      <path d={`M ${c(2)[0] - 70} ${c(2)[1] + 50} Q ${c(2)[0]} ${c(2)[1] - 90} ${c(2)[0] + 70} ${c(2)[1] + 50} Z`} fill="#8a8f99" {...line} />
      <path d={`M ${c(2)[0] - 28} ${c(2)[1] + 50} Q ${c(2)[0]} ${c(2)[1] + 5} ${c(2)[0] + 28} ${c(2)[1] + 50} Z`} fill="#2b2a33" />
      <Arrow d={`M ${c(2)[0] - 105} ${c(2)[1] + 38} H ${c(2)[0] + 100}`} />
      {/* um … herum: around the lake */}
      <ellipse cx={c(3)[0]} cy={c(3)[1] + 10} rx="55" ry="22" fill="#4aa3e8" {...line} strokeWidth="2" />
      <Arrow d={`M ${c(3)[0] - 80} ${c(3)[1] + 15} A 80 42 0 1 1 ${c(3)[0] - 20} ${c(3)[1] + 50}`} />
      {/* über (+Akk): over the fence */}
      {[-30, -10, 10, 30].map(dx => (
        <path key={dx} d={`M ${c(4)[0] + dx - 8} ${c(4)[1] + 50} v -40 l 8 -10 l 8 10 v 40 z`} fill="#fff" {...line} strokeWidth="2" />
      ))}
      <Emo x={c(4)[0] - 90} y={c(4)[1] + 32} size={34}>🐈</Emo>
      <Arrow d={`M ${c(4)[0] - 75} ${c(4)[1] + 15} Q ${c(4)[0]} ${c(4)[1] - 80} ${c(4)[0] + 80} ${c(4)[1] + 30}`} />
      {/* zu: to the doctor */}
      <Emo x={c(5)[0] - 85} y={c(5)[1] + 22} size={38}>🚶</Emo>
      <Arrow d={`M ${c(5)[0] - 60} ${c(5)[1] + 30} H ${c(5)[0] + 45}`} />
      <Emo x={c(5)[0] + 80} y={c(5)[1] + 15} size={54}>🧑‍⚕️</Emo>
      {/* von: from the station */}
      <Emo x={c(6)[0] - 75} y={c(6)[1] + 10} size={60}>🚉</Emo>
      <Arrow d={`M ${c(6)[0] - 40} ${c(6)[1] + 30} H ${c(6)[0] + 55}`} />
      <Emo x={c(6)[0] + 88} y={c(6)[1] + 25} size={36}>🚶</Emo>
      {/* entlang: along the river */}
      <path d={`M ${c(7)[0] - 120} ${c(7)[1] + 35} Q ${c(7)[0]} ${c(7)[1] + 15} ${c(7)[0] + 120} ${c(7)[1] + 35}`} stroke="#4aa3e8" strokeWidth="22" fill="none" />
      <Arrow d={`M ${c(7)[0] - 95} ${c(7)[1] - 5} Q ${c(7)[0]} ${c(7)[1] - 25} ${c(7)[0] + 95} ${c(7)[1] - 5}`} />
      {/* gegen: into the wall */}
      <rect x={c(8)[0] + 50} y={c(8)[1] - 60} width="26" height="110" fill="#b5523b" {...line} />
      <Arrow d={`M ${c(8)[0] - 90} ${c(8)[1]} H ${c(8)[0] + 35}`} />
      <Emo x={c(8)[0] - 100} y={c(8)[1] - 22} size={34}>⚽</Emo>
      <Emo x={c(8)[0] + 40} y={c(8)[1] - 30} size={34}>💥</Emo>
    </Panels>
  );
};

const BACKDROPS = {
  plain: () => <rect width="800" height="500" fill="#f6f1e7" />,
  desk: () => (
    <g>
      <rect width="800" height="500" fill="#e8edf3" />
    </g>
  ),
  sky: () => (
    <g>
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd0ff" />
          <stop offset="1" stopColor="#e8f6ff" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#sc-sky)" />
    </g>
  ),
  garden: () => (
    <g>
      <rect width="800" height="500" fill="#e5f6d8" />
    </g>
  ),
  savanna: () => (
    <g>
      <rect width="800" height="500" fill="#ffe7b3" />
    </g>
  ),
  shelves: () => <rect width="800" height="500" fill="#f3e6cf" />,
  table: () => <rect width="800" height="500" fill="#f5e3c8" />,
  city: () => <rect width="800" height="500" fill="#e3ecf5" />,
};

/** Row lines under `auto` layouts, so the pictures sit on shelves. */
export function AutoShelves({ spots, backdrop }) {
  if (!spots.length) return null;
  const { rows, rh } = spots[0];
  const color = { shelves: "#b98b5f", table: "#d9b98f", city: "#9aa5b1", savanna: "#e0c27a", garden: "#9ad67f", sky: "#ffffff88", desk: "#c9d3de", plain: "#e5dccb" }[backdrop] ?? "#0001";
  return (
    <g>
      {Array.from({ length: rows }, (_, r) => (
        <rect key={r} x="30" y={rh * r + rh * 0.46 + rh * 0.3} width="740" height="8" rx="4" fill={color} />
      ))}
    </g>
  );
}

export function SceneArt({ id, scene }) {
  const Art = ARTS[id] ?? BACKDROPS[scene?.backdrop] ?? BACKDROPS.plain;
  return <Art />;
}
