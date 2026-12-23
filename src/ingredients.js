(function (global) {
  const ns = (global.HotpotGame = global.HotpotGame || {});

  function wrapSvg(inner) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 100 100">${inner}</svg>`;
  }

  const UI_ASSETS = {
    potSpicy: "assets/pot_spicy.png",
    potBone: "assets/pot_bone.png",
    potLockedSpicy: "assets/pot_locked_spicy.png",
    potLockedBone: "assets/pot_locked_bone.png",
    propSynthesize: "assets/prop_synthesize.png",
    propRemove: "assets/prop_remove.png",
    propShuffle: "assets/prop_shuffle.png",
    badgeWok: "assets/badge_wok.png",
    stoveLit: "assets/stove_lit.png",
    plate: "assets/plate.png",
    thumbsUp: "assets/thumbs_up.png",
    shiba: "assets/shiba.png",
  };

  // 前 4 种为手绘厚涂 PNG 精灵（第 1 关全展示手绘 PNG，第 2 关起全部 4 种 PNG 均在食材池内）
  // 其余 8 种升级为多层厚涂渐变 + 高光质感 SVG，画风和谐统一
  const INGREDIENTS = [
    {
      id: "beefroll",
      name: "肥牛卷",
      imgSrc: "assets/food_beefroll.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-roll" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f26b70"/>
            <stop offset="55%" stop-color="#c92e3b"/>
            <stop offset="100%" stop-color="#8c1623"/>
          </linearGradient>
        </defs>
        <g transform="rotate(-24 50 50)">
          <rect x="18" y="31" width="52" height="38" rx="14" fill="url(#g-roll)" stroke="#4a2511" stroke-width="3.5"/>
          <path d="M24 38h38M22 48h40M26 58h36" fill="none" stroke="#ffdede" stroke-width="4.2" stroke-linecap="round" opacity="0.9"/>
          <ellipse cx="70" cy="50" rx="13" ry="19" fill="#ffd8d8" stroke="#4a2511" stroke-width="3.5"/>
          <path d="M70 36c6 0 9 7 9 14s-4 13-9 13-8-5-8-12 3-10 8-10 5 4 5 8-2 6-5 6" fill="none" stroke="#c92e3b" stroke-width="3.4" stroke-linecap="round"/>
        </g>
      `),
    },
    {
      id: "dumpling",
      name: "香煎饺",
      imgSrc: "assets/food_dumpling.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-dump" x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stop-color="#fff4d6"/>
            <stop offset="55%" stop-color="#f2cb82"/>
            <stop offset="100%" stop-color="#c97d28"/>
          </linearGradient>
        </defs>
        <g transform="rotate(-18 50 54)">
          <path d="M14 58c6-25 22-34 36-34s30 9 36 34c-6 14-20 19-36 19s-30-5-36-19z" fill="url(#g-dump)" stroke="#4a2511" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M22 61c10 10 46 10 56 0" fill="none" stroke="#9e4d12" stroke-width="4" stroke-linecap="round"/>
        </g>
      `),
    },
    {
      id: "broccoli",
      name: "西兰花",
      imgSrc: "assets/food_broccoli.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-broc" cx="40%" cy="35%" r="60%">
            <stop offset="0%" stop-color="#7cd94a"/>
            <stop offset="65%" stop-color="#398c24"/>
            <stop offset="100%" stop-color="#225e14"/>
          </radialGradient>
        </defs>
        <path d="M41 56h18l3 24c0 5-5 8-12 8s-12-3-12-8l3-24z" fill="#a8d16d" stroke="#4a2511" stroke-width="3.2"/>
        <circle cx="50" cy="40" r="24" fill="url(#g-broc)" stroke="#244a16" stroke-width="3.2"/>
      `),
    },
    {
      id: "wonton",
      name: "金丝蛋饺",
      imgSrc: "assets/food_wonton.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-eggj" x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stop-color="#ffe985"/>
            <stop offset="65%" stop-color="#f2b83a"/>
            <stop offset="100%" stop-color="#c98018"/>
          </linearGradient>
        </defs>
        <path d="M16 40c8-18 22-24 34-24s26 6 34 24c-2 25-18 40-34 40S18 65 16 40z" fill="url(#g-eggj)" stroke="#5c2f0c" stroke-width="3.6"/>
      `),
    },
    {
      id: "beef",
      name: "雪花肥牛",
      imgSrc: "assets/food_beef.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-beef-main" cx="40%" cy="34%" r="65%">
            <stop offset="0%" stop-color="#ff7d7a"/>
            <stop offset="48%" stop-color="#dc3842"/>
            <stop offset="86%" stop-color="#ad1e29"/>
            <stop offset="100%" stop-color="#7c121b"/>
          </radialGradient>
          <linearGradient id="g-beef-rim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff0e8"/>
            <stop offset="100%" stop-color="#f2b4b0"/>
          </linearGradient>
          <filter id="f-soft-b"><feDropShadow dx="0" dy="2" stdDeviation="1.2" flood-color="#5e160d" flood-opacity="0.3"/></filter>
        </defs>
        <g filter="url(#f-soft-b)">
          <path d="M13 48c-2-20 15-35 38-34 24 1 38 17 36 37-2 21-18 35-39 34-20-1-33-17-35-37z" fill="url(#g-beef-rim)" stroke="#4a2511" stroke-width="3.4" stroke-linejoin="round"/>
          <path d="M19 48c-1-16 12-28 32-27 20 1 31 13 30 29-2 17-14 29-33 28-17-1-28-14-29-30z" fill="url(#g-beef-main)" stroke="#7a1b20" stroke-width="1.4"/>
          <path d="M27 37c7-11 22-16 35-11 9 4 14 14 12 26-2 13-14 21-29 20-12-1-20-11-18-35z" fill="none" stroke="#ffdedb" stroke-width="3.4" opacity="0.92" stroke-linecap="round"/>
          <path d="M24 49c9-5 20-6 31-2 7 3 13 2 18-3M30 61c8-5 19-4 28 1 6 3 12 1 16-3M32 33c10 2 19-1 27-8M48 22c-3 12-1 26 4 40M39 26c-4 12-2 25 2 37M60 28c-1 10-3 21-1 31" fill="none" stroke="#fff3f0" stroke-width="2.4" stroke-linecap="round" opacity="0.88"/>
          <path d="M27 29c8-7 21-10 34-8" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" opacity="0.55"/>
        </g>
      `),
    },
    {
      id: "sausage",
      name: "脆皮烤肠",
      imgSrc: "assets/food_sausage.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-saus-body" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stop-color="#ffb85c"/>
            <stop offset="32%" stop-color="#ec7626"/>
            <stop offset="72%" stop-color="#c44412"/>
            <stop offset="100%" stop-color="#7d2208"/>
          </linearGradient>
          <linearGradient id="g-saus-score" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffd59c"/>
            <stop offset="55%" stop-color="#e3792b"/>
            <stop offset="100%" stop-color="#6e2107"/>
          </linearGradient>
        </defs>
        <g transform="rotate(-36 50 50)">
          <rect x="12" y="31" width="76" height="38" rx="19" fill="url(#g-saus-body)" stroke="#4a2511" stroke-width="3.6"/>
          <path d="M16 53c12 10 56 10 68 0" fill="none" stroke="#661906" stroke-width="5" opacity="0.35" stroke-linecap="round"/>
          <path d="M28 32c-4 12 2 22 9 28M44 31c-4 13 2 24 9 30M60 32c-4 12 2 22 9 28" fill="none" stroke="#5c1a06" stroke-width="4.4" stroke-linecap="round"/>
          <path d="M31 33c-3 10 1 19 7 24M47 32c-3 11 1 21 7 26M63 33c-3 10 1 19 7 24" fill="none" stroke="url(#g-saus-score)" stroke-width="2.6" stroke-linecap="round"/>
          <ellipse cx="38" cy="40" rx="14" ry="4.5" fill="#fff0c9" opacity="0.62"/>
          <ellipse cx="64" cy="40" rx="10" ry="3.6" fill="#fff0c9" opacity="0.48"/>
          <circle cx="24" cy="46" r="2.2" fill="#8c2b0a" opacity="0.5"/>
          <circle cx="53" cy="49" r="1.8" fill="#8c2b0a" opacity="0.45"/>
          <circle cx="74" cy="46" r="2.2" fill="#8c2b0a" opacity="0.5"/>
        </g>
      `),
    },
    {
      id: "bokchoy",
      name: "嫩青菜",
      imgSrc: "assets/food_bokchoy.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-bk-leaf1" cx="42%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#a8f062"/>
            <stop offset="48%" stop-color="#52b532"/>
            <stop offset="88%" stop-color="#2c7519"/>
            <stop offset="100%" stop-color="#1b4d0e"/>
          </radialGradient>
          <linearGradient id="g-bk-leaf2" x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stop-color="#7cd446"/>
            <stop offset="100%" stop-color="#246315"/>
          </linearGradient>
          <linearGradient id="g-bk-stem" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stop-color="#f7ffe0"/>
            <stop offset="55%" stop-color="#cde691"/>
            <stop offset="100%" stop-color="#87b552"/>
          </linearGradient>
        </defs>
        <path d="M24 56c-14-14-12-38 5-44 13-4 24 4 27 16 7-12 22-16 29-4 8 13-3 34-21 42-12 6-30 2-40-10z" fill="url(#g-bk-leaf2)" stroke="#2c4f13" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M32 54c-10-12-9-30 4-36 10-4 20 2 24 12 6-8 16-9 21 0 5 10-4 24-18 30-10 4-23 3-31-6z" fill="url(#g-bk-leaf1)" stroke="#2e5914" stroke-width="2"/>
        <path d="M34 55c-8 11-7 25 2 30 11 7 26 4 33-6 6-9 2-21-7-27-8-5-20-6-28 3z" fill="url(#g-bk-stem)" stroke="#4a2511" stroke-width="3" stroke-linejoin="round"/>
        <path d="M46 80c-1-19-7-36-18-50M53 80c1-19 8-37 18-47M49.5 81V22" fill="none" stroke="#e9fad0" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M33 36c5-8 11-12 18-11M62 29c5-4 10-4 14-1" fill="none" stroke="#d4ff9c" stroke-width="2.6" stroke-linecap="round" opacity="0.82"/>
        <ellipse cx="44" cy="70" rx="6" ry="11" fill="#ffffff" opacity="0.35" transform="rotate(-10 44 70)"/>
      `),
    },
    {
      id: "eggplant",
      name: "紫茄子",
      imgSrc: "assets/food_eggplant.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-egg-p" cx="35%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#c47be0"/>
            <stop offset="35%" stop-color="#8b34b0"/>
            <stop offset="76%" stop-color="#531775"/>
            <stop offset="100%" stop-color="#310a4a"/>
          </radialGradient>
          <linearGradient id="g-egg-cap" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#8ce04f"/>
            <stop offset="60%" stop-color="#489124"/>
            <stop offset="100%" stop-color="#275410"/>
          </linearGradient>
        </defs>
        <g transform="rotate(-32 50 52)">
          <path d="M18 49c0-16 18-24 39-24 18 0 28 11 28 24 0 14-12 25-31 25-20 0-36-10-36-25z" fill="url(#g-egg-p)" stroke="#321142" stroke-width="3.6"/>
          <path d="M27 42c10-10 28-12 43-7" fill="none" stroke="#f0c9ff" stroke-width="5.2" stroke-linecap="round" opacity="0.72"/>
          <ellipse cx="38" cy="40" rx="10" ry="3.5" fill="#ffffff" opacity="0.58" transform="rotate(-10 38 40)"/>
          <path d="M72 32c8 2 14 8 13 17-5-1-9-2-11 4-5-5-9-5-11-1 0-6-4-10-7-12 6-5 11-9 16-8z" fill="url(#g-egg-cap)" stroke="#294c12" stroke-width="3" stroke-linejoin="round"/>
          <path d="M81 38c6-5 10-6 14-3" fill="none" stroke="#366914" stroke-width="4.5" stroke-linecap="round"/>
        </g>
      `),
    },
    {
      id: "ribs",
      name: "鲜排骨",
      imgSrc: "assets/food_ribs.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-rib-m" x1="15%" y1="12%" x2="85%" y2="88%">
            <stop offset="0%" stop-color="#ff8c8c"/>
            <stop offset="45%" stop-color="#d94246"/>
            <stop offset="85%" stop-color="#a32227"/>
            <stop offset="100%" stop-color="#701318"/>
          </linearGradient>
          <radialGradient id="g-bone" cx="40%" cy="35%" r="60%">
            <stop offset="0%" stop-color="#fffdf7"/>
            <stop offset="70%" stop-color="#f0dcc0"/>
            <stop offset="100%" stop-color="#c9a585"/>
          </radialGradient>
        </defs>
        <g transform="rotate(-16 50 50)">
          <rect x="16" y="29" width="68" height="42" rx="14" fill="url(#g-rib-m)" stroke="#4a2511" stroke-width="3.6"/>
          <path d="M22 36c14-4 38-4 54 0" fill="none" stroke="#ffd8d4" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
          <ellipse cx="30" cy="50" rx="10.5" ry="13.5" fill="url(#g-bone)" stroke="#4a2511" stroke-width="3"/>
          <ellipse cx="30" cy="50" rx="4.5" ry="6.5" fill="#d98c7c"/>
          <ellipse cx="68" cy="50" rx="10.5" ry="13.5" fill="url(#g-bone)" stroke="#4a2511" stroke-width="3"/>
          <ellipse cx="68" cy="50" rx="4.5" ry="6.5" fill="#d98c7c"/>
          <path d="M46 37c2 9 2 18 0 27M54 39c-1 8 0 16 2 23" fill="none" stroke="#ffe5e5" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>
        </g>
      `),
    },
    {
      id: "ham",
      name: "蜜汁火腿",
      imgSrc: "assets/food_ham.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-ham-crust" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#ffb069"/>
            <stop offset="50%" stop-color="#d46222"/>
            <stop offset="100%" stop-color="#87300b"/>
          </radialGradient>
          <radialGradient id="g-ham-face" cx="42%" cy="36%" r="65%">
            <stop offset="0%" stop-color="#ffd0ce"/>
            <stop offset="48%" stop-color="#f09096"/>
            <stop offset="100%" stop-color="#c95b66"/>
          </radialGradient>
        </defs>
        <ellipse cx="42" cy="50" rx="28" ry="30" fill="url(#g-ham-crust)" stroke="#4a2511" stroke-width="3.6"/>
        <path d="M21 36l22 28M33 24l24 28M20 50l30-24M25 63l29-24" fill="none" stroke="#612006" stroke-width="2.4" opacity="0.58"/>
        <ellipse cx="32" cy="34" rx="8" ry="4" fill="#ffe6bf" opacity="0.52" transform="rotate(-24 32 34)"/>
        <ellipse cx="64" cy="52" rx="22" ry="26" fill="#ffd9d4" stroke="#4a2511" stroke-width="3.5"/>
        <ellipse cx="64" cy="52" rx="18" ry="21" fill="url(#g-ham-face)"/>
        <path d="M55 40c6-5 15-3 19 5M54 58c6 6 15 6 19-1" fill="none" stroke="#ffeaea" stroke-width="2.6" stroke-linecap="round" opacity="0.82"/>
      `),
    },
    {
      id: "drumstick",
      name: "香酥鸡腿",
      imgSrc: "assets/food_drumstick.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-drum-skin" cx="36%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#ffd96e"/>
            <stop offset="42%" stop-color="#f28c24"/>
            <stop offset="82%" stop-color="#bf510e"/>
            <stop offset="100%" stop-color="#853006"/>
          </radialGradient>
          <linearGradient id="g-drum-bone" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#fffdf5"/>
            <stop offset="100%" stop-color="#e3cca8"/>
          </linearGradient>
        </defs>
        <g transform="rotate(28 50 50)">
          <path d="M46 57v21c0 6-5 10 0 11 5 2 9-2 10-7 2 4 8 5 10 1 2-4-2-7-6-8V57z" fill="url(#g-drum-bone)" stroke="#4a2511" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M22 39c0-18 14-30 31-30s30 13 28 32c-2 17-12 28-27 28-17 0-32-11-32-30z" fill="url(#g-drum-skin)" stroke="#4a2511" stroke-width="3.6"/>
          <path d="M33 26c7-11 20-13 31-8" fill="none" stroke="#fff2b3" stroke-width="4.5" stroke-linecap="round" opacity="0.8"/>
          <ellipse cx="42" cy="24" rx="7" ry="3.5" fill="#fff9d6" opacity="0.58" transform="rotate(-18 42 24)"/>
          <path d="M34 45c7 5 16 6 24 2M38 55c6 3 13 3 18 0" fill="none" stroke="#9e3f07" stroke-width="2.6" stroke-linecap="round" opacity="0.62"/>
        </g>
      `),
    },
    {
      id: "shrimp",
      name: "鲜大虾",
      imgSrc: "assets/food_shrimp.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-shr-body" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#ffd0a6"/>
            <stop offset="38%" stop-color="#ff7840"/>
            <stop offset="78%" stop-color="#d93b1a"/>
            <stop offset="100%" stop-color="#8f1c0b"/>
          </radialGradient>
        </defs>
        <path d="M75 27c-12-15-37-13-51 5-13 17-10 40 7 49 11 6 25 6 35-2-11 1-20-4-23-13-4-11 2-24 14-27 8-2 15 1 19 5 4-6 4-13-1-17z" fill="url(#g-shr-body)" stroke="#4a2511" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M32 30c10 3 17 9 19 18M23 46c11 1 20 4 25 11M26 64c9-2 17-1 23 3" fill="none" stroke="#ffe7d6" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M40 24c10-4 21-2 29 5" fill="none" stroke="#fff4e6" stroke-width="3" stroke-linecap="round" opacity="0.68"/>
        <path d="M62 76l17 10-7-14 11-4-15-3z" fill="#e64322" stroke="#4a2511" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="66" cy="30" r="3.4" fill="#261006"/>
        <circle cx="67.2" cy="28.8" r="1.1" fill="#fff"/>
      `),
    },
    {
      id: "lotus",
      name: "脆莲藕",
      imgSrc: "assets/food_lotus.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-lotus-face" cx="42%" cy="38%" r="62%">
            <stop offset="0%" stop-color="#fffdf4"/>
            <stop offset="68%" stop-color="#f5e3c6"/>
            <stop offset="100%" stop-color="#d4ad7d"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="52" r="35" fill="#b88450" stroke="#4a2511" stroke-width="3.6"/>
        <circle cx="50" cy="49" r="34" fill="url(#g-lotus-face)" stroke="#6e421e" stroke-width="2.8"/>
        <circle cx="50" cy="49" r="29" fill="none" stroke="#fff9eb" stroke-width="2" opacity="0.8"/>
        <!-- 莲藕孔 -->
        <circle cx="50" cy="49" r="4.8" fill="#704322" stroke="#4a2511" stroke-width="1.6"/>
        <ellipse cx="50" cy="29" rx="5.6" ry="7.2" fill="#704322" stroke="#4a2511" stroke-width="1.6"/>
        <ellipse cx="50" cy="69" rx="5.6" ry="7.2" fill="#704322" stroke="#4a2511" stroke-width="1.6"/>
        <ellipse cx="32" cy="38" rx="6.8" ry="5.2" fill="#704322" stroke="#4a2511" stroke-width="1.6" transform="rotate(-32 32 38)"/>
        <ellipse cx="68" cy="38" rx="6.8" ry="5.2" fill="#704322" stroke="#4a2511" stroke-width="1.6" transform="rotate(32 68 38)"/>
        <ellipse cx="32" cy="60" rx="6.8" ry="5.2" fill="#704322" stroke="#4a2511" stroke-width="1.6" transform="rotate(32 32 60)"/>
        <ellipse cx="68" cy="60" rx="6.8" ry="5.2" fill="#704322" stroke="#4a2511" stroke-width="1.6" transform="rotate(-32 68 60)"/>
        <path d="M27 29c8-8 20-12 31-10" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
      `),
    },
    {
      id: "shiitake",
      name: "鲜花菇",
      imgSrc: "assets/food_shiitake.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-shii-cap" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#c47c45"/>
            <stop offset="52%" stop-color="#874820"/>
            <stop offset="100%" stop-color="#4d240b"/>
          </radialGradient>
          <linearGradient id="g-shii-stem" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#fff4de"/>
            <stop offset="65%" stop-color="#e3c89e"/>
            <stop offset="100%" stop-color="#b58d5e"/>
          </linearGradient>
        </defs>
        <path d="M40 58h20l4 24c0 6-6 9-14 9s-14-3-14-9l4-24z" fill="url(#g-shii-stem)" stroke="#4a2511" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M12 52c0-24 17-37 38-37s38 13 38 37c0 12-16 17-38 17S12 64 12 52z" fill="url(#g-shii-cap)" stroke="#3d1b07" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M22 57c14 6 42 6 56 0" fill="none" stroke="#d9ae7e" stroke-width="3" opacity="0.5" stroke-linecap="round"/>
        <!-- 十字花刀 -->
        <path d="M50 22l5 15 15 5-15 5-5 15-5-15-15-5 15-5z" fill="#fff5de" stroke="#5c2e10" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M25 34c5-7 13-11 20-12" fill="none" stroke="#f0be8c" stroke-width="2.8" stroke-linecap="round" opacity="0.58"/>
      `),
    },
    {
      id: "fishball",
      name: "手打鱼丸",
      imgSrc: "assets/food_fishball.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-fb-a" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#fffef9"/>
            <stop offset="52%" stop-color="#ffe8db"/>
            <stop offset="88%" stop-color="#e8b8a2"/>
            <stop offset="100%" stop-color="#c48a72"/>
          </radialGradient>
          <radialGradient id="g-fb-b" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#fffaf0"/>
            <stop offset="55%" stop-color="#ffd9c4"/>
            <stop offset="100%" stop-color="#cc8d72"/>
          </radialGradient>
        </defs>
        <circle cx="64" cy="40" r="24" fill="url(#g-fb-b)" stroke="#4a2511" stroke-width="3.4"/>
        <ellipse cx="56" cy="29" rx="7" ry="4" fill="#ffffff" opacity="0.82" transform="rotate(-22 56 29)"/>
        <circle cx="38" cy="60" r="26" fill="url(#g-fb-a)" stroke="#4a2511" stroke-width="3.6"/>
        <ellipse cx="29" cy="48" rx="8.5" ry="4.5" fill="#ffffff" opacity="0.86" transform="rotate(-25 29 48)"/>
        <circle cx="46" cy="70" r="2" fill="#d9a189" opacity="0.6"/>
        <circle cx="72" cy="46" r="1.8" fill="#d49880" opacity="0.6"/>
      `),
    },
    {
      id: "tofu",
      name: "油炸豆腐",
      imgSrc: "assets/food_tofu.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-tofu-top" x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stop-color="#ffe699"/>
            <stop offset="65%" stop-color="#f5b845"/>
            <stop offset="100%" stop-color="#cc7f18"/>
          </linearGradient>
          <linearGradient id="g-tofu-side" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#e39a2b"/>
            <stop offset="100%" stop-color="#a85e0e"/>
          </linearGradient>
        </defs>
        <polygon points="18,36 50,18 82,36 50,54" fill="url(#g-tofu-top)" stroke="#4a2511" stroke-width="3.4" stroke-linejoin="round"/>
        <polygon points="18,36 50,54 50,84 18,66" fill="#d98c24" stroke="#4a2511" stroke-width="3.4" stroke-linejoin="round"/>
        <polygon points="82,36 50,54 50,84 82,66" fill="url(#g-tofu-side)" stroke="#4a2511" stroke-width="3.4" stroke-linejoin="round"/>
        <!-- 蜂窝气孔 -->
        <circle cx="42" cy="34" r="3" fill="#c97d18" opacity="0.65"/>
        <circle cx="57" cy="38" r="2.4" fill="#c97d18" opacity="0.65"/>
        <circle cx="49" cy="27" r="2" fill="#c97d18" opacity="0.55"/>
        <circle cx="30" cy="56" r="2.6" fill="#8f4a07" opacity="0.6"/>
        <circle cx="40" cy="67" r="2.2" fill="#8f4a07" opacity="0.55"/>
        <circle cx="62" cy="62" r="2.8" fill="#6e3604" opacity="0.55"/>
        <circle cx="72" cy="54" r="2.1" fill="#6e3604" opacity="0.55"/>
        <path d="M27 36l22-12" fill="none" stroke="#fff7cc" stroke-width="3" stroke-linecap="round" opacity="0.72"/>
      `),
    },
    {
      id: "corn",
      name: "甜玉米",
      imgSrc: "assets/food_corn.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-corn-body" x1="10%" y1="10%" x2="90%" y2="90%">
            <stop offset="0%" stop-color="#fff280"/>
            <stop offset="48%" stop-color="#ffd026"/>
            <stop offset="88%" stop-color="#e3960d"/>
            <stop offset="100%" stop-color="#b56c04"/>
          </linearGradient>
          <radialGradient id="g-corn-core" cx="45%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#fff8d6"/>
            <stop offset="100%" stop-color="#e8c87e"/>
          </radialGradient>
        </defs>
        <g transform="rotate(-24 50 50)">
          <rect x="20" y="25" width="54" height="50" rx="10" fill="url(#g-corn-body)" stroke="#4a2511" stroke-width="3.6"/>
          <!-- 玉米粒网格 -->
          <path d="M32 26v48M44 26v48M56 26v48M20 37h52M20 50h52M20 63h52" stroke="#c47806" stroke-width="2" opacity="0.72"/>
          <ellipse cx="26" cy="31" rx="3.2" ry="2.2" fill="#fffbe0" opacity="0.85"/>
          <ellipse cx="38" cy="31" rx="3.2" ry="2.2" fill="#fffbe0" opacity="0.85"/>
          <ellipse cx="50" cy="31" rx="3.2" ry="2.2" fill="#fffbe0" opacity="0.78"/>
          <ellipse cx="38" cy="43" rx="3.4" ry="2.2" fill="#fffbe0" opacity="0.72"/>
          <ellipse cx="50" cy="43" rx="3.4" ry="2.2" fill="#fffbe0" opacity="0.7"/>
          <ellipse cx="26" cy="43" rx="3.2" ry="2.2" fill="#fffbe0" opacity="0.75"/>
          <!-- 截面芯 -->
          <ellipse cx="72" cy="50" rx="12" ry="24" fill="url(#g-corn-core)" stroke="#4a2511" stroke-width="3.4"/>
          <ellipse cx="72" cy="50" rx="6.5" ry="13" fill="#ebd291" stroke="#b89242" stroke-width="1.6"/>
        </g>
      `),
    },
    {
      id: "kelp",
      name: "海带结",
      imgSrc: "assets/food_kelp.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-kelp" x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stop-color="#3fa37a"/>
            <stop offset="52%" stop-color="#1d6b52"/>
            <stop offset="100%" stop-color="#0d3d2f"/>
          </linearGradient>
        </defs>
        <!-- 左翼 -->
        <path d="M46 46L14 26c-5-3-7 8-3 17 4 9 18 14 35 12z" fill="url(#g-kelp)" stroke="#0d2b20" stroke-width="3.4" stroke-linejoin="round"/>
        <!-- 右翼 -->
        <path d="M54 46l32-20c5-3 7 8 3 17-4 9-18 14-35 12z" fill="url(#g-kelp)" stroke="#0d2b20" stroke-width="3.4" stroke-linejoin="round"/>
        <!-- 下垂尾 -->
        <path d="M44 56l-16 26c6 4 14 2 20-8l4-16z" fill="#185c45" stroke="#0d2b20" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M56 56l16 26c-6 4-14 2-20-8l-4-16z" fill="#185c45" stroke="#0d2b20" stroke-width="3.2" stroke-linejoin="round"/>
        <!-- 中间蝴蝶结环 -->
        <rect x="38" y="34" width="24" height="30" rx="10" fill="url(#g-kelp)" stroke="#0d2b20" stroke-width="3.6"/>
        <path d="M44 42c4-3 8-3 12 0" fill="none" stroke="#85e0b8" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
        <path d="M22 36c6 4 11 6 16 7M78 36c-6 4-11 6-16 7" fill="none" stroke="#75cfa8" stroke-width="2.4" stroke-linecap="round" opacity="0.62"/>
      `),
    },
    {
      id: "quail",
      name: "卤鹌鹑蛋",
      imgSrc: "assets/food_quail.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-egg-w" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#fffef7"/>
            <stop offset="72%" stop-color="#f2e4cc"/>
            <stop offset="100%" stop-color="#d4b38c"/>
          </radialGradient>
          <radialGradient id="g-egg-y" cx="38%" cy="34%" r="62%">
            <stop offset="0%" stop-color="#ffea66"/>
            <stop offset="52%" stop-color="#f5a21d"/>
            <stop offset="100%" stop-color="#c95e06"/>
          </radialGradient>
        </defs>
        <g transform="rotate(-18 50 50)">
          <ellipse cx="50" cy="52" rx="29" ry="37" fill="#c9935b" stroke="#4a2511" stroke-width="3.6"/>
          <ellipse cx="50" cy="49" rx="26" ry="34" fill="url(#g-egg-w)" stroke="#7a4c24" stroke-width="2"/>
          <circle cx="50" cy="56" r="16.5" fill="url(#g-egg-y)" stroke="#9e4d08" stroke-width="2.2"/>
          <ellipse cx="44" cy="49" rx="5.5" ry="3.2" fill="#fff9c9" opacity="0.82" transform="rotate(-24 44 49)"/>
          <path d="M32 34c4-9 11-14 19-14" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
        </g>
      `),
    },
    {
      id: "crabstick",
      name: "蟹柳棒",
      imgSrc: "assets/food_crabstick.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-crab-red" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ff7a6e"/>
            <stop offset="55%" stop-color="#e63e30"/>
            <stop offset="100%" stop-color="#ab1d16"/>
          </linearGradient>
        </defs>
        <g transform="rotate(-38 50 50)">
          <rect x="11" y="34" width="78" height="32" rx="8" fill="#fff8f0" stroke="#4a2511" stroke-width="3.6"/>
          <!-- 斜条纹 -->
          <polygon points="18,34 32,34 22,66 11,66 11,50" fill="url(#g-crab-red)"/>
          <polygon points="42,34 56,34 46,66 32,66" fill="url(#g-crab-red)"/>
          <polygon points="66,34 80,34 70,66 56,66" fill="url(#g-crab-red)"/>
          <rect x="11" y="34" width="78" height="32" rx="8" fill="none" stroke="#4a2511" stroke-width="3.6"/>
          <path d="M22 41h56" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.68"/>
          <path d="M18 59h64" fill="none" stroke="#7d2219" stroke-width="2.2" stroke-linecap="round" opacity="0.32"/>
        </g>
      `),
    },
    {
      id: "enoki",
      name: "金针菇",
      imgSrc: "assets/food_enoki.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-enoki-s" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#fffef9"/>
            <stop offset="70%" stop-color="#efe3c9"/>
            <stop offset="100%" stop-color="#ccb895"/>
          </linearGradient>
        </defs>
        <!-- 束根 -->
        <path d="M36 74h28c2 8-4 15-14 15s-16-7-14-15z" fill="#e6cfad" stroke="#4a2511" stroke-width="3.2" stroke-linejoin="round"/>
        <!-- 细长菌柄 -->
        <path d="M40 76c-4-18-10-32-18-46M45 76c-3-20-6-35-10-51M50 76V22M55 76c3-20 6-35 10-51M60 76c4-18 10-32 18-46" fill="none" stroke="url(#g-enoki-s)" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M40 76c-4-18-10-32-18-46M45 76c-3-20-6-35-10-51M50 76V22M55 76c3-20 6-35 10-51M60 76c4-18 10-32 18-46" fill="none" stroke="#5c3918" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
        <!-- 菌盖 -->
        <ellipse cx="22" cy="28" rx="6.5" ry="5" fill="#f7e7c6" stroke="#4a2511" stroke-width="2.6"/>
        <ellipse cx="35" cy="23" rx="6.5" ry="5" fill="#fff2d4" stroke="#4a2511" stroke-width="2.6"/>
        <ellipse cx="50" cy="20" rx="7" ry="5.5" fill="#fff6de" stroke="#4a2511" stroke-width="2.6"/>
        <ellipse cx="65" cy="23" rx="6.5" ry="5" fill="#fff2d4" stroke="#4a2511" stroke-width="2.6"/>
        <ellipse cx="78" cy="28" rx="6.5" ry="5" fill="#f7e7c6" stroke="#4a2511" stroke-width="2.6"/>
        <!-- 绑带装饰 -->
        <rect x="35" y="67" width="30" height="8" rx="3" fill="#d94f38" stroke="#4a2511" stroke-width="2.2"/>
      `),
    },
    {
      id: "tripe",
      name: "脆毛肚",
      imgSrc: "assets/food_tripe.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-tripe" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#87786a"/>
            <stop offset="55%" stop-color="#52463d"/>
            <stop offset="100%" stop-color="#2b231d"/>
          </radialGradient>
        </defs>
        <path d="M16 56c-4-18 10-36 30-38 22-3 40 12 38 30-2 17-12 24-22 29-9 4-16 1-22 5-8 5-21-8-24-26z" fill="url(#g-tripe)" stroke="#241a13" stroke-width="3.6" stroke-linejoin="round"/>
        <!-- 褶皱与颗粒 -->
        <path d="M24 38c14-10 34-10 48 0M22 52c16-8 36-8 52 2M28 66c12-6 26-5 38 2" fill="none" stroke="#9e8e7e" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
        <circle cx="32" cy="33" r="2" fill="#b8a898"/>
        <circle cx="48" cy="29" r="2.2" fill="#b8a898"/>
        <circle cx="62" cy="35" r="2" fill="#b8a898"/>
        <circle cx="36" cy="48" r="2.2" fill="#b8a898"/>
        <circle cx="52" cy="46" r="2.4" fill="#b8a898"/>
        <circle cx="66" cy="52" r="2" fill="#b8a898"/>
        <circle cx="42" cy="62" r="2" fill="#b8a898"/>
        <path d="M26 28c10-6 24-7 36-3" fill="none" stroke="#d9cdc0" stroke-width="2.4" stroke-linecap="round" opacity="0.45"/>
      `),
    },
    {
      id: "duckblood",
      name: "嫩鸭血",
      imgSrc: "assets/food_duckblood.png",
      svg: wrapSvg(`
        <defs>
          <linearGradient id="g-db-top" x1="15%" y1="15%" x2="85%" y2="85%">
            <stop offset="0%" stop-color="#b8303b"/>
            <stop offset="55%" stop-color="#871924"/>
            <stop offset="100%" stop-color="#5c0c15"/>
          </linearGradient>
          <linearGradient id="g-db-left" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#6e111a"/>
            <stop offset="100%" stop-color="#42060c"/>
          </linearGradient>
        </defs>
        <polygon points="16,38 50,18 84,38 50,58" fill="url(#g-db-top)" stroke="#33070b" stroke-width="3.4" stroke-linejoin="round"/>
        <polygon points="16,38 50,58 50,82 16,62" fill="#630f18" stroke="#33070b" stroke-width="3.4" stroke-linejoin="round"/>
        <polygon points="84,38 50,58 50,82 84,62" fill="url(#g-db-left)" stroke="#33070b" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M27 38l22-13" fill="none" stroke="#ff9ea8" stroke-width="3.5" stroke-linecap="round" opacity="0.72"/>
        <ellipse cx="42" cy="40" rx="8" ry="3.2" fill="#ffd6dc" opacity="0.35" transform="rotate(-18 42 40)"/>
      `),
    },
    {
      id: "taro",
      name: "粉糯芋头",
      imgSrc: "assets/food_taro.png",
      svg: wrapSvg(`
        <defs>
          <radialGradient id="g-taro" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#fcf7ff"/>
            <stop offset="58%" stop-color="#e3d6eb"/>
            <stop offset="100%" stop-color="#b59ec4"/>
          </radialGradient>
        </defs>
        <path d="M18 58c-2-20 12-38 32-40 19-2 33 12 34 31 1 18-10 34-30 35-21 1-34-8-36-26z" fill="url(#g-taro)" stroke="#4a2511" stroke-width="3.6" stroke-linejoin="round"/>
        <!-- 芋头紫纹 -->
        <path d="M32 34c3 8-2 15 4 21M48 28c-2 10 5 16 1 26M64 38c-4 7 2 14-3 22M28 56c6-3 10 2 16-2M52 60c6-4 10 0 15-4" fill="none" stroke="#8552a3" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>
        <circle cx="38" cy="44" r="1.8" fill="#703d8f"/>
        <circle cx="58" cy="48" r="1.8" fill="#703d8f"/>
        <circle cx="46" cy="68" r="1.6" fill="#703d8f"/>
        <path d="M26 32c8-8 20-11 31-9" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.72"/>
      `),
    },
    {
      id: "luncheon",
      name: "午餐肉",
      imgSrc: "assets/food_luncheon.png",
      svg: wrapSvg(`<rect x="16" y="28" width="68" height="44" rx="8" fill="#e67f78" stroke="#4a2511" stroke-width="3.6"/>`),
    },
    {
      id: "potato",
      name: "脆土豆片",
      imgSrc: "assets/food_potato.png",
      svg: wrapSvg(`<circle cx="42" cy="50" r="24" fill="#f5de8c" stroke="#4a2511" stroke-width="3.4"/><circle cx="62" cy="54" r="22" fill="#edd074" stroke="#4a2511" stroke-width="3.4"/>`),
    },
    {
      id: "radish",
      name: "白萝卜片",
      imgSrc: "assets/food_radish.png",
      svg: wrapSvg(`<circle cx="50" cy="50" r="32" fill="#f5f7ea" stroke="#7c9c5e" stroke-width="4"/>`),
    },
    {
      id: "tofuskin",
      name: "响铃卷",
      imgSrc: "assets/food_tofuskin.png",
      svg: wrapSvg(`<rect x="14" y="32" width="72" height="36" rx="14" fill="#ebb559" stroke="#4a2511" stroke-width="3.6"/>`),
    },
    {
      id: "squid",
      name: "鱿鱼花",
      imgSrc: "assets/food_squid.png",
      svg: wrapSvg(`<ellipse cx="50" cy="50" rx="30" ry="22" fill="#f7dfd8" stroke="#6e3a32" stroke-width="3.4"/>`),
    },
    {
      id: "mussel",
      name: "青口贝",
      imgSrc: "assets/food_mussel.png",
      svg: wrapSvg(`<ellipse cx="50" cy="54" rx="32" ry="20" fill="#2e3b4e" stroke="#18202c" stroke-width="3.4"/><ellipse cx="50" cy="54" rx="18" ry="10" fill="#f5a65b"/>`),
    },
    {
      id: "bamboo",
      name: "嫩笋片",
      imgSrc: "assets/food_bamboo.png",
      svg: wrapSvg(`<polygon points="50,14 78,80 22,80" fill="#f2e0a2" stroke="#6e5024" stroke-width="3.4" stroke-linejoin="round"/>`),
    },
    {
      id: "woodear",
      name: "黑木耳",
      imgSrc: "assets/food_woodear.png",
      svg: wrapSvg(`<circle cx="50" cy="50" r="28" fill="#4f3322" stroke="#24150c" stroke-width="3.6"/>`),
    },
    {
      id: "ricecake",
      name: "年糕条",
      imgSrc: "assets/food_ricecake.png",
      svg: wrapSvg(`<rect x="16" y="30" width="68" height="18" rx="9" fill="#faf7ee" stroke="#7d6c56" stroke-width="3"/><rect x="16" y="54" width="68" height="18" rx="9" fill="#f5f0e2" stroke="#7d6c56" stroke-width="3"/>`),
    },
    {
      id: "vermicelli",
      name: "宽粉团",
      imgSrc: "assets/food_vermicelli.png",
      svg: wrapSvg(`<ellipse cx="50" cy="50" rx="34" ry="20" fill="#ebe7dd" stroke="#6e6659" stroke-width="3.2"/>`),
    },
    {
      id: "tomato",
      name: "番茄块",
      imgSrc: "assets/food_tomato.png",
      svg: wrapSvg(`<path d="M18 62c12-30 52-30 64 0-12 18-52 18-64 0z" fill="#e84333" stroke="#5e140d" stroke-width="3.4"/>`),
    },
    {
      id: "oyster",
      name: "杏鲍菇片",
      imgSrc: "assets/food_oyster.png",
      svg: wrapSvg(`<rect x="30" y="24" width="40" height="58" rx="14" fill="#f2e6cf" stroke="#6e5032" stroke-width="3.4"/>`),
    },
    {
      id: "duckintestine",
      name: "脆鸭肠",
      imgSrc: "assets/food_duckintestine.png",
      svg: wrapSvg(`<path d="M26 52c0-18 48-18 48 0s-48 18-48 0z" fill="#f7c8c8" stroke="#6e3636" stroke-width="3.4"/>`),
    },
    {
      id: "beefball",
      name: "爆汁牛丸",
      imgSrc: "assets/food_beefball.png",
      svg: wrapSvg(`<circle cx="38" cy="52" r="20" fill="#7a4230" stroke="#3c1d12" stroke-width="3.2"/><circle cx="62" cy="48" r="20" fill="#874b36" stroke="#3c1d12" stroke-width="3.2"/>`),
    },
    {
      id: "napa",
      name: "娃娃菜",
      imgSrc: "assets/food_napa.png",
      svg: wrapSvg(`<path d="M24 58c-6-26 14-40 26-40s32 14 26 40c-6 18-46 18-52 0z" fill="#e8f29e" stroke="#456b20" stroke-width="3.4"/>`),
    },
    {
      id: "frieddough",
      name: "酥油条",
      imgSrc: "assets/food_frieddough.png",
      svg: wrapSvg(`<rect x="20" y="28" width="60" height="20" rx="10" fill="#e8a43a" stroke="#6b3e0d" stroke-width="3.2"/><rect x="20" y="52" width="60" height="20" rx="10" fill="#dfa036" stroke="#6b3e0d" stroke-width="3.2"/>`),
    },
    {
      id: "scallop",
      name: "鲜扇贝",
      imgSrc: "assets/food_scallop.png",
      svg: wrapSvg(`<path d="M18 58c4-28 60-28 64 0-12 20-52 20-64 0z" fill="#d97b59" stroke="#5e2a17" stroke-width="3.4"/><circle cx="50" cy="52" r="14" fill="#fff5df" stroke="#8c5a38" stroke-width="2.4"/>`),
    },
    {
      id: "shrimppaste",
      name: "手打虾滑",
      imgSrc: "assets/food_shrimppaste.png",
      svg: wrapSvg(`<ellipse cx="50" cy="52" rx="30" ry="24" fill="#f79f92" stroke="#7d362b" stroke-width="3.4"/>`),
    },
    {
      id: "beancurd",
      name: "千张结",
      imgSrc: "assets/food_beancurd.png",
      svg: wrapSvg(`<rect x="18" y="34" width="64" height="32" rx="12" fill="#f5dfb3" stroke="#7d5c2b" stroke-width="3.4"/>`),
    },
    {
      id: "chrysanthemum",
      name: "嫩茼蒿",
      imgSrc: "assets/food_chrysanthemum.png",
      svg: wrapSvg(`<path d="M24 60c-4-28 16-42 26-42s30 14 26 42c-8 16-44 16-52 0z" fill="#46a844" stroke="#1e541c" stroke-width="3.4"/>`),
    },
    {
      id: "lambroll",
      name: "羔羊肉卷",
      imgSrc: "assets/food_lambroll.png",
      svg: wrapSvg(`<rect x="18" y="30" width="64" height="40" rx="16" fill="#e89496" stroke="#5c2123" stroke-width="3.4"/>`),
    },
    {
      id: "wintermelon",
      name: "冬瓜片",
      imgSrc: "assets/food_wintermelon.png",
      svg: wrapSvg(`<path d="M20 58c8-30 52-30 60 0-12 18-48 18-60 0z" fill="#e8f5ec" stroke="#2d6e46" stroke-width="3.8"/>`),
    },
    {
      id: "pumpkin",
      name: "贝贝南瓜",
      imgSrc: "assets/food_pumpkin.png",
      svg: wrapSvg(`<path d="M18 60c10-32 54-32 64 0-10 18-54 18-64 0z" fill="#f28c28" stroke="#3c5e1f" stroke-width="4"/>`),
    },
    {
      id: "huanghou",
      name: "脆黄喉",
      imgSrc: "assets/food_huanghou.png",
      svg: wrapSvg(`<path d="M22 46c8-20 48-20 56 0 4 12-4 24-18 24H40c-14 0-22-12-18-24z" fill="#f7f0e0" stroke="#785936" stroke-width="3.4"/>`),
    },
  ];

  const INGREDIENT_MAP = Object.create(null);
  INGREDIENTS.forEach((it) => {
    INGREDIENT_MAP[it.id] = it;
  });

  function getIngredientSvg(id) {
    return (INGREDIENT_MAP[id] && INGREDIENT_MAP[id].svg) || "";
  }

  function getIngredientHtml(id, extraClass = "") {
    const it = INGREDIENT_MAP[id];
    if (!it) return "";
    if (it.imgSrc) {
      return `<img src="${it.imgSrc}" alt="${it.name}" class="sprite-img ${extraClass}" draggable="false" />`;
    }
    return it.svg;
  }

  function getUiImgHtml(key, alt = "", extraClass = "") {
    const src = UI_ASSETS[key];
    if (!src) return "";
    return `<img src="${src}" alt="${alt}" class="sprite-img ${extraClass}" draggable="false" />`;
  }

  function preloadIngredientImages() {
    const imgMap = Object.create(null);
    INGREDIENTS.forEach((it) => {
      const img = new Image();
      if (it.imgSrc) {
        img.onerror = () => {
          img.onerror = null;
          img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(it.svg);
        };
        img.src = it.imgSrc;
      } else {
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(it.svg);
      }
      imgMap[it.id] = img;
    });
    if (UI_ASSETS.plate) {
      const plateImg = new Image();
      plateImg.src = UI_ASSETS.plate;
      imgMap.__plate = plateImg;
    }
    return imgMap;
  }

  // 更可爱的厚涂质感柴犬大厨
  const SHIBA_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 120">
      <defs>
        <radialGradient id="sh-fur" cx="42%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#ffc26e"/>
          <stop offset="55%" stop-color="#ec963d"/>
          <stop offset="100%" stop-color="#b85d1a"/>
        </radialGradient>
        <linearGradient id="sh-scarf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f25744"/>
          <stop offset="60%" stop-color="#c92c1e"/>
          <stop offset="100%" stop-color="#8c150c"/>
        </linearGradient>
        <radialGradient id="sh-cream" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#fffdf5"/>
          <stop offset="100%" stop-color="#f5dfbe"/>
        </radialGradient>
      </defs>
      <!-- 身体 -->
      <path d="M29 82c-2 17 6 31 26 31s28-14 26-31z" fill="url(#sh-fur)" stroke="#57290c" stroke-width="3.4"/>
      <ellipse cx="55" cy="97" rx="14" ry="14" fill="url(#sh-cream)"/>
      <!-- 围巾 -->
      <path d="M26 71c13 11 45 11 58 0 2 9-4 15-15 16-16 2-32 1-43-6z" fill="url(#sh-scarf)" stroke="#57290c" stroke-width="3" stroke-linejoin="round"/>
      <path d="M37 82l-6 19 12-2 5-15z" fill="#b82418" stroke="#57290c" stroke-width="2.8" stroke-linejoin="round"/>
      <!-- 耳朵 -->
      <path d="M25 38l-4-25 23 14z" fill="url(#sh-fur)" stroke="#57290c" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M27 34l-2-13 12 7z" fill="#f7c2b0"/>
      <path d="M85 38l4-25-23 14z" fill="url(#sh-fur)" stroke="#57290c" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M83 34l2-13-12 7z" fill="#f7c2b0"/>
      <!-- 脸 -->
      <ellipse cx="55" cy="52" rx="35" ry="30" fill="url(#sh-fur)" stroke="#57290c" stroke-width="3.6"/>
      <path d="M27 56c0-10 10-18 21-12 3 2 5 4 7 4s4-2 7-4c11-6 21 2 21 12 0 15-13 23-28 23S27 71 27 56z" fill="url(#sh-cream)"/>
      <!-- 高光 -->
      <ellipse cx="44" cy="30" rx="12" ry="5" fill="#ffe7b0" opacity="0.5"/>
      <!-- 眉毛与眼睛 -->
      <ellipse cx="42" cy="40" rx="4.5" ry="3.2" fill="#fff5de"/>
      <ellipse cx="68" cy="40" rx="4.5" ry="3.2" fill="#fff5de"/>
      <circle cx="42" cy="50" r="4.3" fill="#331708"/>
      <circle cx="43.6" cy="48.3" r="1.6" fill="#fff"/>
      <circle cx="68" cy="50" r="4.3" fill="#331708"/>
      <circle cx="69.6" cy="48.3" r="1.6" fill="#fff"/>
      <!-- 腮红 -->
      <ellipse cx="32" cy="57" rx="6" ry="3.5" fill="#ff907c" opacity="0.72"/>
      <ellipse cx="78" cy="57" rx="6" ry="3.5" fill="#ff907c" opacity="0.72"/>
      <!-- 鼻子嘴巴 -->
      <ellipse cx="55" cy="56" rx="4.8" ry="3.4" fill="#331708"/>
      <ellipse cx="53.8" cy="55" rx="1.6" ry="1" fill="#fff" opacity="0.7"/>
      <path d="M47 61c3 6 6 8 8 8s5-2 8-8" fill="#ed5f55" stroke="#4a2511" stroke-width="2.4" stroke-linecap="round"/>
      <!-- 小爪子 -->
      <ellipse cx="21" cy="70" rx="9.5" ry="7.2" fill="url(#sh-cream)" stroke="#57290c" stroke-width="2.8" transform="rotate(-22 21 70)"/>
    </svg>
  `;

  function getStoveLitSvg() {
    return `
      <svg viewBox="0 0 100 84" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="st-fire" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stop-color="#fff8c4"/>
            <stop offset="45%" stop-color="#ffd038"/>
            <stop offset="80%" stop-color="#f56416"/>
            <stop offset="100%" stop-color="#b5280a" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <polygon points="10,72 22,26 78,26 90,72" fill="#545a62" stroke="#282c32" stroke-width="3.2" stroke-linejoin="round"/>
        <polygon points="16,66 26,31 74,31 84,66" fill="#31353b"/>
        <ellipse cx="50" cy="48" rx="28" ry="17" fill="#1e2126" stroke="#6c737c" stroke-width="2"/>
        <ellipse cx="50" cy="48" rx="23" ry="14" fill="url(#st-fire)"/>
        <ellipse cx="50" cy="48" rx="11" ry="6.5" fill="#2b2f35" stroke="#525861" stroke-width="2"/>
        <path d="M22 48h16M62 48h16M50 28v13M50 55v13" stroke="#6f7680" stroke-width="4" stroke-linecap="round"/>
      </svg>
    `;
  }

  function getThumbsUpSvg() {
    return `
      <svg viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="tu-skin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffe5cc"/>
            <stop offset="65%" stop-color="#f5be95"/>
            <stop offset="100%" stop-color="#d48e61"/>
          </linearGradient>
          <linearGradient id="tu-cuff" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#5ca8f5"/>
            <stop offset="100%" stop-color="#2262b0"/>
          </linearGradient>
        </defs>
        <rect x="10" y="34" width="12" height="27" rx="4" fill="url(#tu-cuff)" stroke="#1b3c6e" stroke-width="3"/>
        <path d="M22 36c6-6 9-14 11-23 1-5 8-5 9 1 1 6-1 12-3 16h16c5 0 8 4 6 9l-3 14c-1 5-5 8-11 8H22z" fill="url(#tu-skin)" stroke="#5c2f14" stroke-width="3" stroke-linejoin="round"/>
        <path d="M16 12l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="#ffe659" stroke="#b37400" stroke-width="1"/>
        <path d="M56 8l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#ffe659" stroke="#b37400" stroke-width="1"/>
        <path d="M58 28c-2-3-6-2-6 1.5 0 3 6 6.5 6 6.5s6-3.5 6-6.5c0-3.5-4-4.5-6-1.5z" fill="#ff5e5e" stroke="#8c1919" stroke-width="1.2"/>
      </svg>
    `;
  }

  ns.UI_ASSETS = UI_ASSETS;
  ns.INGREDIENTS = INGREDIENTS;
  ns.INGREDIENT_MAP = INGREDIENT_MAP;
  ns.getIngredientSvg = getIngredientSvg;
  ns.getIngredientHtml = getIngredientHtml;
  ns.getUiImgHtml = getUiImgHtml;
  ns.preloadIngredientImages = preloadIngredientImages;
  ns.SHIBA_SVG = SHIBA_SVG;
  ns.getStoveLitSvg = getStoveLitSvg;
  ns.getThumbsUpSvg = getThumbsUpSvg;
})(window);
