// =====================================================================
//  RS 200 Bike-Riding Gadgets Catalog & Crisp Motorsport SVG Icons
//  Every page/tab click reveals its matching riding gadget!
// =====================================================================
window.RS200_GADGETS = {
  home: {
    id: 'home',
    gear: 'N',
    rpmPeak: 6800,
    speed: 0,
    gadgetName: 'Twin-Projector DRL & Smart Key',
    category: 'Ignition System',
    spec: '55W Bi-Projector • Anti-Theft Key',
    desc: 'Start the RS 200 cockpit! Choose Frontend, Backend, or Projects to gear up and run all 105 programs live inside this single page.',
    accent: '#ff2436',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 52C18 28 40 16 60 16C80 16 102 28 108 52L94 64H26L12 52Z" fill="#171b24" stroke="#ff2436" stroke-width="2.5"/>
      <circle cx="40" cy="44" r="11" fill="#0d1118" stroke="#00e5ff" stroke-width="2.5"/>
      <circle cx="40" cy="44" r="5" fill="#e6fcff"/>
      <circle cx="80" cy="44" r="11" fill="#0d1118" stroke="#00e5ff" stroke-width="2.5"/>
      <circle cx="80" cy="44" r="5" fill="#e6fcff"/>
      <path d="M26 30L46 34M94 30L74 34" stroke="#ff2436" stroke-width="3" stroke-linecap="round"/>
      <path d="M52 24H68L64 34H56L52 24Z" fill="#ffb300" opacity="0.9"/>
    </svg>`
  },
  frontend: {
    id: 'frontend',
    gear: '1',
    rpmPeak: 8200,
    speed: 48,
    gadgetName: 'Carbon Full-Face Racing Helmet',
    category: 'Aero Headgear',
    spec: 'DOT / ECE 22.06 • Pinlock Visor',
    desc: 'Frontend Cockpit engaged! Every UI layer — HTML, CSS, Bootstrap, Tailwind, JS, React & SQL — runs live in-page.',
    accent: '#00e5ff',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M28 52C26 28 42 12 64 14C86 16 98 32 95 52C92 64 76 68 56 68C40 68 30 62 28 52Z" fill="#181c26" stroke="#00e5ff" stroke-width="2.5"/>
      <path d="M58 28L94 33C95 40 93 48 86 52L58 49C53 45 53 33 58 28Z" fill="#00e5ff" fill-opacity="0.28" stroke="#7ef4ff" stroke-width="2"/>
      <path d="M35 28L52 24M32 42L46 40" stroke="#ff2436" stroke-width="3" stroke-linecap="round"/>
      <path d="M18 38L30 34L28 44L18 42Z" fill="#ff2436"/>
    </svg>`
  },
  html: {
    id: 'html',
    gear: '1',
    rpmPeak: 7800,
    speed: 36,
    gadgetName: 'Perimeter Frame & Clip-On Bars',
    category: 'Chassis Structure',
    spec: 'Pressed Steel • Racing Ergonomics',
    desc: 'Like the RS 200 perimeter chassis frame, HTML gives every website its rock-solid skeleton & structure.',
    accent: '#ff6d2b',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="44" y="18" width="32" height="18" rx="4" fill="#171c26" stroke="#ff6d2b" stroke-width="2.5"/>
      <circle cx="60" cy="27" r="4" fill="#ff6d2b"/>
      <path d="M44 27L16 42M76 27L104 42" stroke="#dce4f2" stroke-width="7" stroke-linecap="round"/>
      <path d="M14 42L30 34M90 34L106 42" stroke="#ff2436" stroke-width="8" stroke-linecap="round"/>
      <path d="M52 36L40 62H80L68 36" stroke="#8a96ad" stroke-width="3" stroke-linejoin="round"/>
    </svg>`
  },
  css: {
    id: 'css',
    gear: '2',
    rpmPeak: 8500,
    speed: 64,
    gadgetName: 'Aero Racing Fairing & Livery Kit',
    category: 'Visual Styling',
    spec: 'Carbon Weave • Gloss Red Decals',
    desc: 'Aggressive fairing curves, colors, shadows & layouts — CSS transforms bare structure into showroom styling.',
    accent: '#3b9eff',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 54L38 22H88L104 38L84 62H30L16 54Z" fill="#161d2b" stroke="#3b9eff" stroke-width="2.5"/>
      <path d="M28 50L52 26H72L48 58H30Z" fill="#ff2436" fill-opacity="0.85"/>
      <path d="M62 58L82 32H94L76 58H62Z" fill="#00e5ff" fill-opacity="0.7"/>
      <circle cx="72" cy="40" r="3" fill="#ffffff"/>
    </svg>`
  },
  bootstrap: {
    id: 'bootstrap',
    gear: '2',
    rpmPeak: 8400,
    speed: 72,
    gadgetName: 'Rear Paddock Stand & Frame Sliders',
    category: 'Responsive Grid Support',
    spec: 'CNC Alloy • 12-Col Balance',
    desc: 'Rock-solid stability and reusable support components — just like Bootstrap grids holding every screen size steady.',
    accent: '#a26bff',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="78" cy="44" r="20" fill="#11161f" stroke="#5b667a" stroke-width="7"/>
      <circle cx="78" cy="44" r="7" fill="#a26bff"/>
      <path d="M16 64H82L78 44" stroke="#a26bff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="28" cy="64" r="6" fill="#ff2436" stroke="#fff" stroke-width="2"/>
      <circle cx="48" cy="64" r="6" fill="#ff2436" stroke="#fff" stroke-width="2"/>
    </svg>`
  },
  tailwind: {
    id: 'tailwind',
    gear: '3',
    rpmPeak: 8900,
    speed: 88,
    gadgetName: 'LED Crystal Tail Lamp & Indicators',
    category: 'Utility Illumination',
    spec: 'High-Lumen LED • Instant Flash',
    desc: 'Sharp, lightweight, modular LED strips — Tailwind CSS lets you wire clean modern UIs at highway speed.',
    accent: '#06e0cf',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M36 22L48 58M84 22L72 58" stroke="#ff2436" stroke-width="9" stroke-linecap="round"/>
      <path d="M36 22L48 58M84 22L72 58" stroke="#ffd1d6" stroke-width="3" stroke-linecap="round"/>
      <path d="M12 40H28L32 34V46L28 40" fill="#ffb300"/>
      <path d="M108 40H92L88 34V46L92 40" fill="#ffb300"/>
      <path d="M46 20H74" stroke="#06e0cf" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 4"/>
    </svg>`
  },
  javascript: {
    id: 'javascript',
    gear: '4',
    rpmPeak: 9800,
    speed: 112,
    gadgetName: 'Quick-Shifter & Throttle Grip',
    category: 'Interactive Control',
    spec: 'Clutchless Shift • Live ECU Signal',
    desc: 'Twist the throttle and see instant output! All Frontend JS console logs, DOM apps & localStorage tasks run live.',
    accent: '#ffcf24',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="20" y="31" width="54" height="18" rx="7" fill="#1b202b" stroke="#ffcf24" stroke-width="2.5"/>
      <path d="M32 31V49M42 31V49M52 31V49M62 31V49" stroke="#3c465a" stroke-width="2"/>
      <path d="M74 40H94L102 22" stroke="#dce4f2" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M74 22C84 12 96 14 102 20" stroke="#ffcf24" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 4"/>
      <path d="M52 60L70 60L62 54" stroke="#ff2436" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`
  },
  react: {
    id: 'react',
    gear: '5',
    rpmPeak: 10500,
    speed: 131,
    gadgetName: 'Bluetooth TFT Nav & Dash Pod',
    category: 'Component Console',
    spec: '60Hz Live UI • Pre-Built React 19',
    desc: 'Every single React day app is pre-built and mounts directly inside this cockpit stage with zero setup delay.',
    accent: '#4ad4ff',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="18" y="14" width="84" height="52" rx="10" fill="#101520" stroke="#4ad4ff" stroke-width="2.5"/>
      <path d="M30 48A22 22 0 0 1 70 36" stroke="#ff2436" stroke-width="4" stroke-linecap="round"/>
      <path d="M30 48A18 18 0 0 1 56 32" stroke="#4ad4ff" stroke-width="4" stroke-linecap="round"/>
      <circle cx="84" cy="40" r="10" stroke="#00e5ff" stroke-width="2"/>
      <path d="M84 34L89 45L84 42L79 45L84 34Z" fill="#00e5ff"/>
      <rect x="30" y="54" width="32" height="5" rx="2.5" fill="#2a354b"/>
    </svg>`
  },
  sql: {
    id: 'sql',
    gear: '4',
    rpmPeak: 9300,
    speed: 104,
    gadgetName: 'OBD-II Telemetry Data Logger',
    category: 'Database Storage',
    spec: 'Tables & Relations • Live Query',
    desc: 'Inspect schemas, PK/FK constraints & run SQL queries right inside the page directly from your .sql files.',
    accent: '#34d399',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="26" y="18" width="68" height="44" rx="8" fill="#141a24" stroke="#34d399" stroke-width="2.5"/>
      <path d="M38 30H82M38 40H68M38 50H76" stroke="#34d399" stroke-width="3" stroke-linecap="round"/>
      <circle cx="82" cy="40" r="4" fill="#ff2436"/>
      <path d="M16 32H26M16 48H26M94 32H104M94 48H104" stroke="#8594ae" stroke-width="3" stroke-linecap="round"/>
    </svg>`
  },
  weekend: {
    id: 'weekend',
    gear: '3',
    rpmPeak: 9100,
    speed: 96,
    gadgetName: '4K Action Cam & Helmet Intercom',
    category: 'Weekend Ride Gear',
    spec: '60fps Stabilized • Mesh Audio',
    desc: 'Capture every weekend build! Diwali React project, Node.js even filter, login form & prize table.',
    accent: '#f472b6',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="28" y="22" width="64" height="40" rx="8" fill="#191e2a" stroke="#f472b6" stroke-width="2.5"/>
      <circle cx="64" cy="42" r="13" fill="#0d1017" stroke="#00e5ff" stroke-width="3"/>
      <circle cx="64" cy="42" r="5" fill="#70f0ff"/>
      <circle cx="40" cy="32" r="3.5" fill="#ff2436"/>
      <rect x="74" y="14" width="12" height="8" rx="2" fill="#f472b6"/>
    </svg>`
  },
  backend: {
    id: 'backend',
    gear: '5',
    rpmPeak: 10800,
    speed: 138,
    gadgetName: '199.5cc DTS-i Triple-Spark Engine',
    category: 'Powertrain Core',
    spec: '24.5 PS @ 9750 RPM • Liquid Cooled',
    desc: 'Backend Powertrain online! All Backend JavaScript console tasks & Backend React apps fire up right here.',
    accent: '#ff3b30',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M28 24H82L92 38L84 62H32L24 44L28 24Z" fill="#1b1c24" stroke="#ff3b30" stroke-width="2.5"/>
      <rect x="40" y="14" width="28" height="14" rx="3" fill="#2c3342" stroke="#ffb300" stroke-width="2"/>
      <path d="M84 44C102 44 106 58 96 64" stroke="#ff6d2b" stroke-width="6" stroke-linecap="round"/>
      <circle cx="54" cy="45" r="9" fill="#0e1118" stroke="#ff3b30" stroke-width="2.5"/>
      <circle cx="54" cy="45" r="3" fill="#ffb300"/>
    </svg>`
  },
  'be-js': {
    id: 'be-js',
    gear: '5',
    rpmPeak: 10400,
    speed: 129,
    gadgetName: 'Fuel Injection (FI) ECU Brain',
    category: 'Backend Logic Unit',
    spec: 'Closed-Loop Map • Live Telemetry',
    desc: 'Closures, scope, arrays & JS logic execute directly inside the RS 200 live terminal with instant console output.',
    accent: '#ff9500',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="30" y="18" width="60" height="44" rx="8" fill="#181c24" stroke="#ff9500" stroke-width="2.5"/>
      <rect x="44" y="30" width="32" height="20" rx="4" fill="#0f131a" stroke="#00e5ff" stroke-width="2"/>
      <path d="M40 10V18M52 10V18M64 10V18M76 10V18M40 62V70M52 62V70M64 62V70M76 62V70" stroke="#ffb300" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="40" r="3" fill="#ff2436"/>
    </svg>`
  },
  'be-react': {
    id: 'be-react',
    gear: '6',
    rpmPeak: 11200,
    speed: 146,
    gadgetName: 'Dual-Channel ABS Braking Module',
    category: 'Safety & Control UI',
    spec: '300mm Front Disc • Zero Lockup',
    desc: 'All 17 Backend Track React tasks — state, handlers, routers & arrays of objects — run live right inside this page.',
    accent: '#ff2436',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="40" r="28" fill="#141821" stroke="#c7d2e6" stroke-width="4"/>
      <circle cx="60" cy="40" r="19" fill="none" stroke="#ff2436" stroke-width="2.5" stroke-dasharray="5 5"/>
      <circle cx="60" cy="40" r="8" fill="#0d1118" stroke="#00e5ff" stroke-width="2.5"/>
      <path d="M80 18L94 28L86 48L72 40Z" fill="#ffb300" stroke="#181c24" stroke-width="2"/>
    </svg>`
  },
  projects: {
    id: 'projects',
    gear: '6',
    rpmPeak: 11800,
    speed: 152,
    gadgetName: 'Pro Armored Riding Suit & Gloves',
    category: 'Full-Stack Mission Kit',
    spec: 'CE Level-2 Armor • Track Ready',
    desc: 'Full flagship builds — launch Police360 LocalStorage, Police360 API Edition & inspect the Express backend server.',
    accent: '#00e5ff',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M36 20L60 14L84 20L98 34L86 44L78 36V64H42V36L34 44L22 34L36 20Z" fill="#1a1f2b" stroke="#00e5ff" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M60 14V64" stroke="#ff2436" stroke-width="3"/>
      <path d="M44 30L56 34M76 30L64 34" stroke="#ff2436" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="44" r="5" fill="#ffb300"/>
    </svg>`
  }
};
