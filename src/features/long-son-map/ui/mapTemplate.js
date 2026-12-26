// t: hàm dịch của bản đồ (config/mapI18n.js). Mặc định trả về chính khoá để không vỡ nếu gọi thiếu.
export function createMapMarkup(t = (key) => key) {
  return `
  <div class="boot-curtain" id="bootCurtain">
    <div class="boot-frame-border" aria-hidden="true"></div>
    <div class="boot-cloud-canopy" aria-hidden="true"></div>
    <div class="boot-speed-lines" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="bootStreakInk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#5c5143" stop-opacity="0"/>
            <stop offset="28%" stop-color="#5c5143" stop-opacity="0.44"/>
            <stop offset="72%" stop-color="#5c5143" stop-opacity="0.44"/>
            <stop offset="100%" stop-color="#5c5143" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="bootStreakLight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="30%" stop-color="#ffffff" stop-opacity="0.86"/>
            <stop offset="70%" stop-color="#ffffff" stop-opacity="0.86"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <g class="boot-speed-far">
          <path d="M 62 40 Q 64.2 260 62 480 Q 59.8 260 62 40 Z" fill="url(#bootStreakInk)"/>
          <path d="M 118 220 Q 120.0 460 118 700 Q 116.0 460 118 220 Z" fill="url(#bootStreakLight)"/>
          <path d="M 188 80 Q 190.4 300 188 520 Q 185.6 300 188 80 Z" fill="url(#bootStreakInk)" opacity="0.85"/>
          <path d="M 264 310 Q 266.2 540 264 770 Q 261.8 540 264 310 Z" fill="url(#bootStreakLight)" opacity="0.9"/>
          <path d="M 346 40 Q 347.8 230 346 420 Q 344.2 230 346 40 Z" fill="url(#bootStreakInk)" opacity="0.62"/>
          <path d="M 458 460 Q 459.6 640 458 820 Q 456.4 640 458 460 Z" fill="url(#bootStreakLight)" opacity="0.65"/>
          <path d="M 612 60 Q 613.5 230 612 400 Q 610.5 230 612 60 Z" fill="url(#bootStreakLight)" opacity="0.5"/>
          <path d="M 828 500 Q 829.5 670 828 840 Q 826.5 670 828 500 Z" fill="url(#bootStreakLight)" opacity="0.5"/>
          <path d="M 982 70 Q 983.6 250 982 430 Q 980.4 250 982 70 Z" fill="url(#bootStreakLight)" opacity="0.65"/>
          <path d="M 1094 420 Q 1095.8 610 1094 800 Q 1092.2 610 1094 420 Z" fill="url(#bootStreakInk)" opacity="0.62"/>
          <path d="M 1176 260 Q 1178.2 490 1176 720 Q 1173.8 490 1176 260 Z" fill="url(#bootStreakLight)" opacity="0.9"/>
          <path d="M 1252 60 Q 1254.4 280 1252 500 Q 1249.6 280 1252 60 Z" fill="url(#bootStreakInk)" opacity="0.85"/>
          <path d="M 1322 200 Q 1324.0 440 1322 680 Q 1320.0 440 1322 200 Z" fill="url(#bootStreakLight)"/>
          <path d="M 1378 50 Q 1380.2 270 1378 490 Q 1375.8 270 1378 50 Z" fill="url(#bootStreakInk)"/>
        </g>
        <g class="boot-speed-near">
          <path d="M 28 120 Q 30.8 390 28 660 Q 25.2 390 28 120 Z" fill="url(#bootStreakLight)"/>
          <path d="M 48 360 Q 50.4 610 48 860 Q 45.6 610 48 360 Z" fill="url(#bootStreakInk)"/>
          <path d="M 88 40 Q 90.6 310 88 580 Q 85.4 310 88 40 Z" fill="url(#bootStreakInk)" opacity="0.92"/>
          <path d="M 142 180 Q 144.8 470 142 760 Q 139.2 470 142 180 Z" fill="url(#bootStreakLight)"/>
          <path d="M 176 320 Q 178.2 570 176 820 Q 173.8 570 176 320 Z" fill="url(#bootStreakInk)" opacity="0.88"/>
          <path d="M 224 60 Q 226.4 320 224 580 Q 221.6 320 224 60 Z" fill="url(#bootStreakLight)" opacity="0.92"/>
          <path d="M 296 280 Q 298.0 520 296 760 Q 294.0 520 296 280 Z" fill="url(#bootStreakInk)" opacity="0.72"/>
          <path d="M 1144 260 Q 1146.0 500 1144 740 Q 1142.0 500 1144 260 Z" fill="url(#bootStreakInk)" opacity="0.72"/>
          <path d="M 1216 80 Q 1218.4 340 1216 600 Q 1213.6 340 1216 80 Z" fill="url(#bootStreakLight)" opacity="0.92"/>
          <path d="M 1264 300 Q 1266.2 550 1264 800 Q 1261.8 550 1264 300 Z" fill="url(#bootStreakInk)" opacity="0.88"/>
          <path d="M 1298 160 Q 1300.8 450 1298 740 Q 1295.2 450 1298 160 Z" fill="url(#bootStreakLight)"/>
          <path d="M 1352 50 Q 1354.6 320 1352 590 Q 1349.4 320 1352 50 Z" fill="url(#bootStreakInk)" opacity="0.92"/>
          <path d="M 1392 340 Q 1394.4 590 1392 840 Q 1389.6 590 1392 340 Z" fill="url(#bootStreakInk)"/>
          <path d="M 1412 100 Q 1414.8 370 1412 640 Q 1409.2 370 1412 100 Z" fill="url(#bootStreakLight)"/>
        </g>
      </svg>
    </div>
    <div class="boot-mark">
      <div class="boot-title-wrap">
        <span>${t('bootKicker')}</span>
        <h2>LONG SƠN</h2>
      </div>
      <svg class="boot-scene" viewBox="0 0 760 230" aria-hidden="true">
        <defs>
          <radialGradient id="bootSunGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fad28c" stop-opacity="0.95"/>
            <stop offset="24%" stop-color="#f0a860" stop-opacity="0.58"/>
            <stop offset="52%" stop-color="#e89858" stop-opacity="0.22"/>
            <stop offset="78%" stop-color="#f4dec0" stop-opacity="0.05"/>
            <stop offset="100%" stop-color="#f8f5ec" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="bootSunDisc" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fce09c"/>
            <stop offset="100%" stop-color="#de8142"/>
          </linearGradient>
          <radialGradient id="bootMoonGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#f6f3e8" stop-opacity="0.85"/>
            <stop offset="45%" stop-color="#cfd9df" stop-opacity="0.26"/>
            <stop offset="80%" stop-color="#cfd9df" stop-opacity="0.05"/>
            <stop offset="100%" stop-color="#cfd9df" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="bootWaterGlow" cx="50%" cy="0%" r="70%">
            <stop offset="0%" stop-color="#f2aa63" stop-opacity="0.45"/>
            <stop offset="55%" stop-color="#e8b478" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#f8f5ec" stop-opacity="0"/>
          </radialGradient>
          <clipPath id="bootSkyClip">
            <rect x="-400" y="-400" width="1560" height="552"/>
          </clipPath>
        </defs>
        <g clip-path="url(#bootSkyClip)">
          <g class="boot-celestial-lines" fill="none">
            <path d="M 64 150 A 340 225 0 0 1 696 150" stroke="currentColor" stroke-width="0.75" stroke-dasharray="2 6" opacity="0.34"/>
            <path d="M 118 150 A 280 185 0 0 1 642 150" stroke="currentColor" stroke-width="0.55" opacity="0.16"/>
            <g transform="translate(380, 26)" stroke="currentColor" opacity="0.38">
              <circle cx="0" cy="0" r="6.5" stroke-width="0.6"/>
              <circle cx="0" cy="0" r="1.5" fill="currentColor" stroke="none"/>
              <path d="M0 -12 V12 M-12 0 H12 M-5 -5 L5 5 M-5 5 L5 -5" stroke-width="0.6"/>
            </g>
          </g>
          <g class="boot-stars" fill="#f4efe0">
            <circle cx="88" cy="48" r="1.0"/>
            <circle cx="156" cy="28" r="1.2"/>
            <circle cx="246" cy="42" r="0.9"/>
            <circle cx="322" cy="22" r="1.1"/>
            <circle cx="446" cy="30" r="1.2"/>
            <circle cx="526" cy="20" r="1.0"/>
            <circle cx="648" cy="40" r="1.1"/>
            <circle cx="684" cy="68" r="0.9"/>
            <path d="M204 20 L205.1 23.4 L208.5 24.5 L205.1 25.6 L204 29 L202.9 25.6 L199.5 24.5 L202.9 23.4 Z" opacity="0.85"/>
            <path d="M486 36 L486.9 38.8 L489.7 39.7 L486.9 40.6 L486 43.4 L485.1 40.6 L482.3 39.7 L485.1 38.8 Z" opacity="0.9"/>
            <path d="M622 24 L622.8 26.5 L625.3 27.3 L622.8 28.1 L622 30.6 L621.2 28.1 L618.7 27.3 L621.2 26.5 Z" opacity="0.8"/>
          </g>
          <g class="boot-sun">
            <circle cx="186" cy="148" r="122" fill="url(#bootSunGrad)"/>
            <g stroke="#e69a56" stroke-width="0.7" stroke-linecap="round" opacity="0.48">
              <line x1="186" y1="117" x2="186" y2="104"/>
              <line x1="170" y1="120" x2="163" y2="109"/>
              <line x1="202" y1="120" x2="209" y2="109"/>
              <line x1="157" y1="131" x2="145" y2="124"/>
              <line x1="215" y1="131" x2="227" y2="124"/>
              <line x1="152" y1="145" x2="138" y2="143"/>
              <line x1="220" y1="145" x2="234" y2="143"/>
              <line x1="178" y1="118" x2="175" y2="111"/>
              <line x1="194" y1="118" x2="197" y2="111"/>
              <line x1="163" y1="125" x2="157" y2="119"/>
              <line x1="209" y1="125" x2="215" y2="119"/>
            </g>
            <circle cx="186" cy="148" r="24.5" fill="none" stroke="#eab06e" stroke-width="0.65" stroke-dasharray="3 3" opacity="0.55"/>
            <circle cx="186" cy="148" r="21" fill="url(#bootSunDisc)"/>
          </g>
          <g class="boot-moon">
            <circle cx="590" cy="56" r="50" fill="url(#bootMoonGrad)"/>
            <circle cx="590" cy="56" r="15.5" fill="none" stroke="#efeadd" stroke-width="0.55" opacity="0.22"/>
            <path d="M585 40.8 A15.8 15.8 0 1 0 604.2 67.2 A12.8 12.8 0 1 1 585 40.8 Z" fill="#f7f4e9"/>
          </g>
        </g>
        <g class="boot-upper-atmo">
          <g class="boot-cloud-l2" opacity="0.72">
            <path d="M196 56 C202 56 205 51 212 51 C217 45 227 45 233 50 C239 48 246 51 249 55 C254 55 258 57 262 58 L188 58 C191 57 193 56 196 56 Z" fill="#faf6ec" stroke="#6c6355" stroke-width="0.75" stroke-linejoin="round"/>
            <line x1="202" y1="56" x2="246" y2="56" stroke="#8c8170" stroke-width="0.5"/>
          </g>
          <g class="boot-cloud-l">
            <path d="M44 76 C52 75 56 69 65 69 C70 60 83 58 92 64 C99 54 116 53 126 62 C134 59 145 62 149 69 C156 69 163 72 169 76 Z" fill="#fbf8f0" stroke="#5b5347" stroke-width="0.9" stroke-linejoin="round"/>
            <g stroke="#8a7f6d" stroke-width="0.55" stroke-linecap="round">
              <line x1="62" y1="73.5" x2="152" y2="73.5"/>
              <line x1="76" y1="71" x2="136" y2="71"/>
              <line x1="94" y1="68.5" x2="122" y2="68.5"/>
            </g>
          </g>
          <g class="boot-cloud-r2" opacity="0.72">
            <path d="M482 52 C488 51 492 47 499 47 C505 40 516 40 523 46 C529 44 537 47 541 51 C545 51 550 52 554 53 L474 53 Z" fill="#faf6ec" stroke="#6c6355" stroke-width="0.75" stroke-linejoin="round"/>
            <line x1="488" y1="51" x2="538" y2="51" stroke="#8c8170" stroke-width="0.5"/>
          </g>
          <g class="boot-cloud-r">
            <path d="M566 72 C574 71 579 65 588 65 C595 56 609 55 618 61 C627 52 644 52 653 61 C661 59 671 62 676 68 C682 68 688 70 694 72 Z" fill="#fbf8f0" stroke="#5b5347" stroke-width="0.9" stroke-linejoin="round"/>
            <g stroke="#8a7f6d" stroke-width="0.55" stroke-linecap="round">
              <line x1="582" y1="69.5" x2="678" y2="69.5"/>
              <line x1="598" y1="67" x2="660" y2="67"/>
              <line x1="616" y1="64.5" x2="646" y2="64.5"/>
            </g>
          </g>
          <g class="boot-birds" fill="none" stroke="#4a443b" stroke-width="1.05" stroke-linecap="round">
            <path d="M276 62 Q280.5 57.5 285 61.5 Q289.5 57.5 294 62"/>
            <path d="M299 54 Q302.5 50.5 306 53.5 Q309.5 50.5 313 54"/>
            <path d="M318 65 Q321 62 324 64.5 Q327 62 330 65" stroke-width="0.9"/>
            <path d="M432 58 Q436 54 440 57.5 Q444 54 448 58" stroke-width="0.95"/>
            <path d="M454 51 Q457 48 460 50.5 Q463 48 466 51" stroke-width="0.85"/>
          </g>
        </g>
        <g class="boot-horizon-world">
          <path d="M 8 152 L 36 141 Q 58 130 78 133 Q 104 118 128 121 Q 152 124 176 115 Q 202 117 232 131 Q 266 143 306 152 Z"
                fill="#e7e0ce" stroke="#7d7464" stroke-width="0.7" opacity="0.58"/>
          <path d="M 416 152 Q 448 137 476 125 Q 502 116 526 122 Q 558 103 586 108 Q 618 116 654 132 Q 692 144 742 152 Z"
                fill="#e5ddca" stroke="#7d7464" stroke-width="0.7" opacity="0.52"/>
          <g class="boot-island-left">
            <path d="M 22 152 Q 52 138 82 126 Q 104 117 122 121 Q 146 126 168 121 Q 188 117 212 127 Q 246 140 292 152 Z"
                  fill="#ebe3cf" stroke="#4f483e" stroke-width="1.0" stroke-linejoin="round"/>
            <path d="M 114 120 Q 128 131 146 138 Q 168 146 196 152 L 292 152 Q 246 140 212 127 Q 188 117 168 121 Q 146 126 122 121 Z"
                  fill="#d8ceba" opacity="0.72"/>
            <g stroke="#6e6556" stroke-width="0.6" stroke-linecap="round" opacity="0.65">
              <path d="M 98 124 Q 108 133 120 142"/>
              <path d="M 112 123 Q 124 134 139 145"/>
              <path d="M 176 122 Q 192 132 212 143"/>
              <path d="M 192 124 Q 210 135 234 146"/>
              <path d="M 62 139 Q 78 137 94 141"/>
            </g>
            <path d="M 248 152 Q 251 147 255 149 Q 259 145 264 149 Q 268 147 272 152 Z" fill="#c7ccb4" stroke="#565949" stroke-width="0.7"/>
            <path d="M 44 152 Q 48 147 53 149 Q 57 146 62 150 L 65 152 Z" fill="#c7ccb4" stroke="#565949" stroke-width="0.7"/>
          </g>
          <g class="boot-island-right">
            <path d="M 424 152 Q 456 138 484 119 Q 512 96 534 83 Q 548 75 562 84 Q 584 99 602 97 Q 620 92 636 101 Q 668 120 704 138 L 738 152 Z"
                  fill="#eae1cc" stroke="#463f36" stroke-width="1.1" stroke-linejoin="round"/>
            <path d="M 548 79 Q 556 96 568 112 Q 584 131 612 152 L 738 152 L 704 138 Q 668 120 636 101 Q 620 92 602 97 Q 584 99 562 84 Z"
                  fill="#cfc3ab" opacity="0.78"/>
            <path d="M 622 95 Q 632 112 648 128 Q 666 142 690 152 L 738 152 L 704 138 Q 668 120 636 101 Z"
                  fill="#c3b69c" opacity="0.65"/>
            <g fill="none" stroke="#5e5548" stroke-width="0.65" stroke-linecap="round" opacity="0.72">
              <path d="M 548 79 Q 557 98 572 117"/>
              <path d="M 556 85 Q 568 104 586 124"/>
              <path d="M 566 93 Q 580 112 600 132"/>
              <path d="M 622 95 Q 634 112 652 129"/>
              <path d="M 632 102 Q 648 119 668 136"/>
              <path d="M 526 91 Q 512 104 496 117"/>
              <path d="M 534 98 Q 520 113 504 126"/>
              <path d="M 488 128 Q 474 136 458 143"/>
            </g>
            <path d="M 504 152 Q 509 145 516 147 Q 522 142 530 146 Q 537 143 544 148 Q 550 145 556 152 Z"
                  fill="#c3c9af" stroke="#4f5343" stroke-width="0.75"/>
            <path d="M 642 152 Q 647 146 653 148 Q 659 144 666 148 Q 672 146 678 152 Z"
                  fill="#c3c9af" stroke="#4f5343" stroke-width="0.7"/>
            <g transform="translate(464, 138)" stroke="#463f36" stroke-linejoin="round">
              <rect x="3" y="8" width="24" height="6" fill="#efe9da" stroke-width="0.7"/>
              <path d="M 0 8.5 Q 8 5 15 3 Q 22 5 30 8.5 Z" fill="#b86b52" stroke-width="0.8"/>
              <path d="M 4 5.5 Q 15 1 26 5.5 Z" fill="#a85c44" stroke-width="0.75"/>
              <path d="M 26 10 Q 33 7.2 40 10 Z" fill="#b86b52" stroke-width="0.75"/>
              <rect x="28" y="10" width="10" height="4" fill="#ebe3d1" stroke-width="0.65"/>
            </g>
          </g>
          <g class="boot-rafts" stroke="#4b4339" stroke-linecap="round" stroke-linejoin="round">
            <line x1="306" y1="152" x2="386" y2="152" stroke-width="1.1"/>
            <path d="M312 152 V146 M320 152 V147 M330 152 V146 M344 152 V147 M358 152 V146 M370 152 V147 M380 152 V145" stroke-width="0.75"/>
            <rect x="322" y="145" width="14" height="6.5" fill="#e8dfc9" stroke-width="0.75"/>
            <path d="M319.5 145.5 L329 139.5 L338.5 145.5 Z" fill="#c7ad88" stroke-width="0.85"/>
            <rect x="352" y="146.5" width="10" height="5" fill="#e8dfc9" stroke-width="0.7"/>
            <path d="M350 147 L357 142.5 L364 147 Z" fill="#cbb38f" stroke-width="0.8"/>
            <line x1="308" y1="148.5" x2="320" y2="148.5" stroke-width="0.65"/>
            <line x1="364" y1="149" x2="383" y2="149" stroke-width="0.65"/>
          </g>
          <ellipse cx="186" cy="172" rx="115" ry="22" fill="url(#bootWaterGlow)" class="boot-water-shimmer"/>
          <line x1="8" y1="152" x2="752" y2="152" stroke="#5d7178" stroke-width="1.05"/>
          <g stroke="#7a8f96" fill="none" stroke-linecap="round">
            <line x1="18" y1="154.8" x2="296" y2="154.8" stroke-width="0.65" opacity="0.68"/>
            <line x1="34" y1="157.5" x2="278" y2="157.5" stroke-width="0.5" stroke-dasharray="18 6 10 5" opacity="0.48"/>
            <line x1="420" y1="154.8" x2="742" y2="154.8" stroke-width="0.65" opacity="0.68"/>
            <line x1="436" y1="157.5" x2="724" y2="157.5" stroke-width="0.5" stroke-dasharray="22 7 12 6" opacity="0.48"/>
            <path d="M312 154.5 H380 M320 156.8 H368" stroke-width="0.55" stroke-dasharray="4 4" opacity="0.5"/>
          </g>
          <g class="boot-water-shimmer" stroke="#df9553" stroke-linecap="round" fill="none">
            <line x1="138" y1="158" x2="234" y2="158" stroke-width="1.15" stroke-dasharray="10 6 16 7" opacity="0.65"/>
            <line x1="150" y1="164" x2="222" y2="164" stroke-width="1.0" stroke-dasharray="8 7 12 6" opacity="0.55"/>
            <line x1="162" y1="171" x2="212" y2="171" stroke-width="0.85" stroke-dasharray="6 6 9 6" opacity="0.45"/>
            <line x1="172" y1="178" x2="202" y2="178" stroke-width="0.7" stroke-dasharray="4 6" opacity="0.35"/>
          </g>
          <g stroke="#7c9097" fill="none" stroke-linecap="round">
            <path d="M 82 168 Q 88 165.8 94 168 T 106 168 T 118 168" stroke-width="0.75" opacity="0.58"/>
            <path d="M 274 163 Q 280 161 286 163 T 298 163" stroke-width="0.7" opacity="0.52"/>
            <path d="M 388 166 Q 395 163.8 402 166 T 416 166 T 430 166" stroke-width="0.75" opacity="0.56"/>
            <path d="M 556 164 Q 562 161.8 568 164 T 580 164" stroke-width="0.75" opacity="0.55"/>
            <path d="M 638 172 Q 644 169.8 650 172 T 662 172" stroke-width="0.7" opacity="0.48"/>
            <path d="M 218 184 Q 225 181.8 232 184 T 246 184" stroke-width="0.7" opacity="0.44"/>
            <path d="M 476 186 Q 483 183.8 490 186 T 504 186" stroke-width="0.7" opacity="0.44"/>
            <line x1="116" y1="194" x2="644" y2="194" stroke-width="0.6" stroke-dasharray="22 18 10 16" opacity="0.35"/>
          </g>
          <g class="boot-distant-boat" opacity="0.78">
            <path d="M-8 0 L8 0 L5.5 2.6 L-5.5 2.6 Z" fill="#8b7358" stroke="#463d32" stroke-width="0.7"/>
            <path d="M0.5 0 L0.5 -9.5 L6.5 -1 Z" fill="#efe8d8" stroke="#463d32" stroke-width="0.65"/>
            <line x1="-10" y1="3.4" x2="8" y2="3.4" stroke="#7a8f96" stroke-width="0.55" stroke-dasharray="4 3"/>
          </g>
          <g class="boot-fg-boat">
            <g class="boot-boat-pos">
              <g class="boot-boat-rock">
                <g opacity="0.22" fill="#6b5d4d">
                  <path d="M-22 9.5 L22 9.5 L15 14 L-15 14 Z"/>
                  <path d="M-2 14 L12 14 L6 23 L0 21 Z"/>
                </g>
                <g stroke="#5c5143" stroke-width="0.55" opacity="0.7">
                  <line x1="3" y1="-34" x2="-24" y2="0"/>
                  <line x1="3" y1="-34" x2="27" y2="-3"/>
                  <line x1="15" y1="-22" x2="28" y2="-3.5"/>
                </g>
                <path d="M-17 0.5 Q-11 -6.5 -4 0.5 Z" fill="#cbb089" stroke="#433a2f" stroke-width="0.95"/>
                <path d="M-14.5 0.2 Q-11 -3.8 -6.5 0.2" fill="none" stroke="#6d5b45" stroke-width="0.55"/>
                <path d="M 3 -1.5 L 3 -33.5 Q 14 -26 19 -4 Z" fill="#fbf7ed" stroke="#433a2f" stroke-width="1.05" stroke-linejoin="round"/>
                <g stroke="#8c7d68" stroke-width="0.55">
                  <line x1="3.3" y1="-25.5" x2="11.2" y2="-23.2"/>
                  <line x1="3.3" y1="-19" x2="14.4" y2="-16.8"/>
                  <line x1="3.3" y1="-12.5" x2="16.8" y2="-10.5"/>
                  <line x1="3.3" y1="-6.2" x2="18.3" y2="-5.2"/>
                </g>
                <path d="M 15 -2 L 15 -22.5 Q 23 -16.5 26.5 -4.2 Z" fill="#f3ebd9" stroke="#433a2f" stroke-width="0.95" stroke-linejoin="round"/>
                <g stroke="#8c7d68" stroke-width="0.5">
                  <line x1="15.3" y1="-16.2" x2="21.2" y2="-14.6"/>
                  <line x1="15.3" y1="-10.8" x2="23.8" y2="-9.4"/>
                  <line x1="15.3" y1="-5.6" x2="25.6" y2="-4.8"/>
                </g>
                <line x1="3" y1="1" x2="3" y2="-35.5" stroke="#3c3329" stroke-width="1.2" stroke-linecap="round"/>
                <line x1="15" y1="0.5" x2="15" y2="-23.5" stroke="#3c3329" stroke-width="0.95" stroke-linecap="round"/>
                <path d="M 3 -35.2 Q -2 -36.5 -6.5 -34.2 Q -2.5 -33.2 3 -33.6 Z" fill="#9e3a26"/>
                <path d="M-27 -1.5 L-29.5 3.5 L-25 2.5" fill="none" stroke="#433a2f" stroke-width="0.95" stroke-linecap="round"/>
                <path d="M-25 -0.8 Q-6 1.2 14 0 Q23 -0.8 29 -3.8 L22.5 5.8 Q4 7.5 -18.5 6.2 Z"
                      fill="#b5946b" stroke="#3c3329" stroke-width="1.15" stroke-linejoin="round"/>
                <path d="M-23 1.8 Q0 3.2 25.2 -0.5" fill="none" stroke="#6e563b" stroke-width="0.7"/>
                <path d="M 19 6.6 Q 26 5.6 32.5 7.4" fill="none" stroke="#5d7178" stroke-width="0.95" stroke-linecap="round"/>
                <line x1="-38" y1="7.6" x2="17" y2="7.6" stroke="#6e8288" stroke-width="0.85" stroke-dasharray="9 5 14 6" opacity="0.75"/>
                <line x1="-28" y1="10.2" x2="10" y2="10.2" stroke="#85989e" stroke-width="0.65" stroke-dasharray="6 6" opacity="0.55"/>
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  </div>

  <div class="editorial-hairline"></div>

  <header class="floating-header" id="floatingHeader">
    <div class="floating-kicker" id="floatingKicker">${t('floatingKicker')}</div>
    <h1 class="floating-title">${t('floatingTitleHtml')}</h1>
    <div class="category-bar" id="categoryBar"></div>
  </header>

  <div class="hud-left-cluster">
    <button class="explorer-btn is-hidden" id="btnExplorer" title="${t('explorerTitle')}">
      <span class="explorer-ring">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
          <circle cx="8" cy="8" r="1.8" fill="currentColor"/>
        </svg>
      </span>
      <span class="explorer-label">${t('explorerLabel')}</span>
    </button>
    <button class="tour-btn" id="btnTour" type="button" title="${t('tourTitle')}">
      <span class="explorer-ring">
        <svg class="tour-icon-play" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path d="M5.5 3.6 L12.4 8 L5.5 12.4 Z" fill="currentColor"/>
        </svg>
        <svg class="tour-icon-pause" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <rect x="4.5" y="3.8" width="2.4" height="8.4" fill="currentColor"/>
          <rect x="9.1" y="3.8" width="2.4" height="8.4" fill="currentColor"/>
        </svg>
      </span>
      <span class="explorer-label" id="tourBtnLabel">${t('tourLabel')}</span>
    </button>
    <button class="audio-btn" id="btnAudio" type="button" title="${t('audioTitleHtml')}" aria-pressed="false">
      <span class="explorer-ring">
        <svg class="audio-ico-off" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path d="M2.5 6.2 H5.2 L8.8 3.2 V12.8 L5.2 9.8 H2.5 Z M11.2 5.6 L14.2 10.4 M14.2 5.6 L11.2 10.4" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <svg class="audio-ico-on" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path d="M2.5 6.2 H5.2 L8.8 3.2 V12.8 L5.2 9.8 H2.5 Z" fill="currentColor"/>
          <path d="M11.2 5.6 Q12.8 8 11.2 10.4 M13.0 4.0 Q15.4 8 13.0 12.0" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
        </svg>
      </span>
      <span class="explorer-label">${t('audioLabel')}</span>
    </button>
    <div class="sky-time-control" id="skyTimeControl">
      <button class="sky-time-btn" id="btnSkyTime" type="button" title="${t('timeTitle')}" aria-expanded="false">
        <span class="explorer-ring">
          <svg class="sky-ico-sun" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.25"/>
            <path d="M8 2.2 V3.6 M8 12.4 V13.8 M2.2 8 H3.6 M12.4 8 H13.8 M3.9 3.9 L4.9 4.9 M11.1 11.1 L12.1 12.1 M12.1 3.9 L11.1 4.9 M4.9 11.1 L3.9 12.1" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/>
          </svg>
          <svg class="sky-ico-moon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <path d="M11.6 10.6 A4.6 4.6 0 1 1 6.2 3.4 A3.7 3.7 0 0 0 11.6 10.6 Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
          </svg>
        </span>
        <span class="explorer-label" id="skyTimeBtnLabel">${t('timeLabel')}</span>
      </button>
      <div class="sky-time-drawer" id="skyTimeDrawer" aria-hidden="true">
        <div class="sky-time-meta">
          <span class="sky-time-clock" id="skyTimeClock">12:00</span>
          <span class="sky-time-sep" aria-hidden="true">·</span>
          <span class="sky-time-period" id="skyTimePeriod">${t('timeAuto')}</span>
          <button class="sky-time-auto" id="btnSkyTimeAuto" type="button">${t('timeAuto')}</button>
        </div>
        <div class="sky-time-ruler">
          <span class="sky-time-line" aria-hidden="true"></span>
          <span class="sky-time-ticks" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i>
          </span>
          <input class="sky-time-slider" id="skyTimeSlider" type="range" min="0" max="1435" step="5" value="720" aria-label="${t('timeTitle')}" />
        </div>
      </div>
    </div>
    <div class="zoom-badge" id="zoomBadge">1.00× · 0° · ${t('dirs')[0]}</div>
  </div>

  <!-- Left Borderless Mist Annotation (concise editorial note on map) -->
  <aside class="map-story-card" id="mapStoryCard" aria-hidden="true">
    <div class="story-eyebrow-row">
      <span class="story-meta" id="storyMeta">01 · Check-in</span>
      <span class="story-tour-tag" id="storyTourTag">01/11</span>
      <button class="story-close-btn" id="btnStoryClose" type="button" title="${t('storyHide')}" aria-label="${t('storyHide')}">
        <svg viewBox="0 0 14 14" width="11" height="11" aria-hidden="true">
          <path d="M3 3 L11 11 M11 3 L3 11" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
    <h2 class="story-title" id="storyTitle"></h2>
    <p class="story-desc" id="storyDesc"></p>
    <div class="story-tip" id="storyTip"></div>
    <div class="story-actions">
      <button class="story-btn-read" id="btnStoryRead" type="button" title="${t('storyReadTitleHtml')}">
        <span class="story-read-orb" aria-hidden="true">
          <svg class="story-read-star" viewBox="0 0 24 24" width="16" height="16">
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="0.95" stroke-dasharray="2 2.4" opacity="0.65"/>
            <path d="M12 4.5 L13.4 10.6 L19.5 12 L13.4 13.4 L12 19.5 L10.6 13.4 L4.5 12 L10.6 10.6 Z" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/>
            <circle cx="12" cy="12" r="1.2" fill="currentColor"/>
          </svg>
        </span>
        <span class="story-read-label">${t('storyRead')}</span>
      </button>
      <button class="story-next-orb" id="btnStoryNext" type="button" title="${t('storyNextTitle')}" aria-label="${t('storyNextLabel')}">
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path d="M6 3.8 L10.4 8 L6 12.2" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>
    <div class="story-tour-track" aria-hidden="true">
      <div class="story-tour-fill" id="storyTourFill"></div>
    </div>
  </aside>

  <div class="map-controls" id="mapControls">
    <button class="compass-btn" id="btnCompass" title="${t('compassTitle')}">
      <svg class="compass-dial" id="compassDial" viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="11.5" fill="none" stroke="rgba(53,50,45,0.28)" stroke-width="0.8"/>
        <path d="M14 3 L16.2 14 L14 12.2 L11.8 14 Z" fill="#9e3a26"/>
        <path d="M14 25 L16.2 14 L14 15.8 L11.8 14 Z" fill="rgba(53,50,45,0.38)"/>
        <path d="M3 14 L14 12.2 L12.5 14 L14 15.8 Z" fill="rgba(53,50,45,0.22)"/>
        <path d="M25 14 L14 12.2 L15.5 14 L14 15.8 Z" fill="rgba(53,50,45,0.22)"/>
        <circle cx="14" cy="14" r="1.3" fill="#f6f1e6" stroke="#35322d" stroke-width="0.8"/>
      </svg>
    </button>
    <button class="ctrl-btn ctrl-menu-btn" id="btnMapMenu" type="button" title="${t('menuTitleHtml')}" aria-expanded="false" aria-label="${t('menuLabel')}">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M2.5 4.5 H13.5 M2.5 8 H13.5 M2.5 11.5 H13.5" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
      </svg>
    </button>
    <button class="ctrl-btn ctrl-orbit-btn" id="btnTouchOrbit" type="button" title="${t('orbitTitle')}" aria-pressed="false" aria-label="${t('orbitLabel')}">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <ellipse cx="8" cy="8.2" rx="5.8" ry="2.6" fill="none" stroke="currentColor" stroke-width="1.2"/>
        <path d="M8 2.2 V13.8 M5.9 4.1 L8 2 L10.1 4.1 M11.4 9.7 L13.6 8.3 L11.7 6.8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
    <div class="ctrl-stack" id="ctrlStack">
      <div class="ctrl-btn-row">
        <button class="ctrl-btn" id="btnRotateLeft" title="${t('rotateLeft')}">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 5.5 A5 5 0 1 1 3.5 10.5 M4.5 2.8 V5.8 H7.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <button class="ctrl-btn" id="btnRotateRight" title="${t('rotateRight')}">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M11.5 5.5 A5 5 0 1 0 12.5 10.5 M11.5 2.8 V5.8 H8.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <button class="ctrl-btn" id="btnZoomIn" title="${t('zoomIn')}">
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M8 3.5 V12.5 M3.5 8 H12.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
        </button>
        <button class="ctrl-btn" id="btnZoomOut" title="${t('zoomOut')}">
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.5 8 H12.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="ctrl-mobile-cats" id="mobileCategoryBar"></div>
    </div>
  </div>

  <div class="map-frame" id="mapFrame">
    <canvas id="glCanvas"></canvas>
    <canvas id="atmoCanvas"></canvas>
    <div class="screen-markers" id="screenMarkers"></div>
    <div class="tilt-shift-band" aria-hidden="true"></div>
  </div>

  <div class="onboarding-hint" id="onboardingHint">
    ${t('hintDesktop')}
  </div>

  <div class="mist-ring" id="mistRing"></div>

  <!-- Outro invitation shown softly when guided tour finishes and zooms out to overview -->
  <div class="tour-outro-banner" id="tourOutroBanner" aria-hidden="true">
    <span class="tour-outro-kicker">${t('outroKicker')}</span>
    <h2 class="tour-outro-title">${t('outroTitle')}</h2>
    <p class="tour-outro-sub">${t('outroSub')}</p>
  </div>

  <section class="chronicle-overlay" id="chronicleOverlay" aria-hidden="true">
    <div class="chronicle-media">
      <div class="chronicle-print-frame">
        <div class="photo-stack-underlay" aria-hidden="true"></div>
        <div class="chronicle-stage" id="chronicleStage" title="${t('stageTitle')}">
          <img id="cBackImg" class="stage-back-img" src="" alt="" />
          <img id="cMainImg" class="active" src="" alt="" />
          <button class="stage-nav stage-prev" id="btnStagePrev" type="button" aria-label="${t('prevPhoto')}">‹</button>
          <button class="stage-nav stage-next" id="btnStageNext" type="button" aria-label="${t('nextPhoto')}">›</button>
          <span class="stage-zoom-pill">${t('zoomPill')}</span>
        </div>
      </div>
      <div class="chronicle-caption-row">
        <div class="chronicle-fig-cap" id="cPhotoCaption">${t('photoCaption')}</div>
        <div class="chronicle-pager" id="cThumbs"></div>
      </div>
      <div class="chronicle-atlas-row">
        <div class="atlas-meta">
          <div class="atlas-coord" id="cAtlasCoord"></div>
          <span class="atlas-sep" aria-hidden="true">·</span>
          <a class="gmaps-btn" id="cGmapsLink" href="#" target="_blank" rel="noopener noreferrer">${t('gmaps')}</a>
        </div>
      </div>
    </div>

    <div class="chronicle-body">
      <div class="c-read-progress" id="cReadProgress" aria-hidden="true"></div>
      <div class="chronicle-topbar">
        <button class="chronicle-back" id="btnCloseChronicle">${t('backToMap')}</button>
        <div class="chronicle-topbar-right">
          <span class="c-page-badge" id="cChapterBadge">01 / 11</span>
        </div>
      </div>

      <div class="chronicle-scroll" id="chronicleScroll">
        <div class="c-hero-head">
          <span class="c-watermark" id="cWatermark" aria-hidden="true">01</span>
          <div class="c-eyebrow" id="cEyebrow">${t('places')}</div>
          <h2 class="c-title" id="cTitle"></h2>
        </div>
        <p class="c-lead" id="cLead"></p>
        <div class="c-blocks" id="cBlocks"></div>
      </div>

      <div class="chronicle-footer">
        <button class="c-footer-link is-prev" id="btnChroniclePrev" type="button">
          <span class="c-footer-arrow" aria-hidden="true">‹</span>
          <span class="c-footer-name" id="cPrevName">${t('prev')}</span>
        </button>
        <button class="c-footer-link is-next" id="btnChronicleNext" type="button">
          <span class="c-footer-name" id="cNextName">${t('next')}</span>
          <span class="c-footer-arrow" aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  </section>

  <div class="c-hero-ghost" id="cHeroGhost" aria-hidden="true">
    <img id="cHeroGhostImg" src="" alt="" />
  </div>

  <div class="c-lightbox" id="cLightbox" aria-hidden="true">
    <button class="c-lb-close" id="btnLbClose" type="button" aria-label="${t('close')}">✕</button>
    <button class="c-lb-nav c-lb-prev" id="btnLbPrev" type="button" aria-label="${t('prevPhoto')}">‹</button>
    <figure class="c-lb-figure">
      <img id="cLbImg" src="" alt="" />
      <figcaption id="cLbCap"></figcaption>
    </figure>
    <button class="c-lb-nav c-lb-next" id="btnLbNext" type="button" aria-label="${t('nextPhoto')}">›</button>
  </div>

  <nav class="timeline-dock" id="timelineDock">
    <button class="dock-toggle" id="dockToggle" type="button" title="${t('dockTitle')}">
      <svg class="dock-chevron" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
        <path d="M2.5 7.5 L6 4 L9.5 7.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span class="dock-toggle-label" id="dockToggleLabel">${t('places')}</span>
    </button>
    <button class="dock-arrow" id="btnPrevWp" title="${t('prevWp')}">
      <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true"><path d="M8.8 3 L4.8 7 L8.8 11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
    <div class="waypoint-ribbon" id="waypointBar"></div>
    <button class="dock-arrow" id="btnNextWp" title="${t('nextWp')}">
      <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true"><path d="M5.2 3 L9.2 7 L5.2 11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
    <div class="dock-keys">← → · ESC</div>
  </nav>
  `;
}
