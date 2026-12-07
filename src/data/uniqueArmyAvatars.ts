const STUDIO_BACKGROUNDS: Array<[string, string]> = [
  ['#DDE7DF', '#B8CBBF'],
  ['#E5E2D7', '#C8C1AD'],
  ['#DCE5EE', '#B7C7D8'],
  ['#E7DFD7', '#CBB9AA'],
  ['#DCE9E6', '#B2CCC6'],
  ['#E3E4EC', '#BFC2D4'],
  ['#EAE4D3', '#CFC4A6'],
  ['#D8E2DC', '#AEC3B7'],
  ['#E2DED9', '#BFB7AE'],
  ['#D7E3EA', '#AFC4D1'],
  ['#E6DDD8', '#C6B4AA'],
  ['#DEE6D9', '#B8C8AE'],
  ['#DAE1E8', '#B1BECC'],
  ['#E7E5DB', '#C8C4B0'],
  ['#DCE6E2', '#B3C8BF'],
  ['#E4DFEA', '#C2B8D1'],
];

const UNIFORM_STYLES: Array<{ main: string; lapel: string; tie: string; camo?: string }> = [
  { main: '#3D4E35', lapel: '#2D3A27', tie: '#1F2A1B', camo: '#526546' },
  { main: '#2E4337', lapel: '#203027', tie: '#16211B' },
  { main: '#6E5F42', lapel: '#544831', tie: '#3B3222', camo: '#847454' },
  { main: '#2C3B4B', lapel: '#1E2A36', tie: '#141D26' },
  { main: '#3A434C', lapel: '#293037', tie: '#1B2025' },
  { main: '#1F4A3B', lapel: '#153429', tie: '#0E241C' },
  { main: '#534536', lapel: '#3D3227', tie: '#29211A', camo: '#695846' },
  { main: '#2B4A4E', lapel: '#1E3538', tie: '#142427' },
  { main: '#464F33', lapel: '#333A25', tie: '#232819', camo: '#5A6542' },
  { main: '#36463B', lapel: '#253129', tie: '#18211B' },
];

const SKIN_TONES: Array<{ face: string; shade: string }> = [
  { face: '#E0AC8B', shade: '#C98E6B' },
  { face: '#D49A74', shade: '#BA7E58' },
  { face: '#C88963', shade: '#AE6E48' },
  { face: '#E6B99A', shade: '#CE9B7A' },
  { face: '#BD7E58', shade: '#A1633E' },
  { face: '#D9A27E', shade: '#BE8460' },
];

const HAIR_COLORS = ['#18181B', '#231F20', '#2E2520', '#383A40', '#1B1D24'];

const BERET_COLORS = ['#7F1D1D', '#14532D', '#1E3A8A', '#1F2937', '#3F4E35', '#78350F'];

export function createUniqueArmyAvatarSvg(seed: number, badgeTag?: string): string {
  const bg = STUDIO_BACKGROUNDS[seed % STUDIO_BACKGROUNDS.length];
  const uniform = UNIFORM_STYLES[(seed * 3 + 1) % UNIFORM_STYLES.length];
  const skin = SKIN_TONES[(seed * 5 + 2) % SKIN_TONES.length];
  const hair = HAIR_COLORS[(seed * 7 + 1) % HAIR_COLORS.length];
  const headgearKind = seed % 5; // 0: peaked officer cap, 1: beret, 2: helmet, 3: side cap, 4: neat hair
  const beretColor = BERET_COLORS[(seed * 2 + 3) % BERET_COLORS.length];
  const eyewearKind = (seed * 3) % 5; // 0,1: none, 2: tactical shades, 3: rimmed glasses, 4: aviator shades
  const facialHair = (seed * 7) % 4; // 0,1: clean, 2: mustache, 3: neat beard
  const pipCount = (seed % 3) + 1;
  const uid = badgeTag || `army-${seed}`;

  const camoLayer = uniform.camo
    ? `<ellipse cx="38" cy="108" rx="14" ry="7" fill="${uniform.camo}" opacity="0.55" />
       <ellipse cx="88" cy="102" rx="12" ry="6" fill="${uniform.camo}" opacity="0.55" />
       <ellipse cx="64" cy="115" rx="16" ry="6" fill="${uniform.camo}" opacity="0.45" />`
    : '';

  const pips = Array.from({ length: pipCount })
    .map(
      (_, pIdx) =>
        `<circle cx="${24 + pIdx * 5}" cy="90" r="1.6" fill="#FACC15" />
         <circle cx="${104 - pIdx * 5}" cy="90" r="1.6" fill="#FACC15" />`
    )
    .join('');

  let headgearSvg = '';
  if (headgearKind === 0) {
    // Officer Peaked Cap
    headgearSvg = `
      <path d="M35 45 C37 25, 91 25, 93 45 Z" fill="${uniform.main}" />
      <rect x="37" y="42" width="54" height="7" rx="2" fill="#18181B" />
      <path d="M36 47 Q64 53 92 47 L90 50 Q64 55 38 50 Z" fill="#09090B" />
      <circle cx="64" cy="36" r="4.2" fill="#EAB308" />
      <circle cx="64" cy="36" r="2" fill="#FEF08A" />
    `;
  } else if (headgearKind === 1) {
    // Military Beret
    headgearSvg = `
      <path d="M34 45 C32 24, 96 20, 95 43 C80 41, 48 41, 34 45 Z" fill="${beretColor}" />
      <rect x="36" y="42" width="55" height="4.5" rx="2" fill="#111827" />
      <circle cx="52" cy="35" r="3.4" fill="#FACC15" />
    `;
  } else if (headgearKind === 2) {
    // Tactical Helmet
    headgearSvg = `
      <path d="M35 49 C35 23, 93 23, 93 49 L89 52 L39 52 Z" fill="${uniform.lapel}" />
      <path d="M40 46 Q64 41 88 46" stroke="#1F2937" stroke-width="2.4" fill="none" />
      <rect x="59" y="29" width="10" height="6" rx="1.5" fill="#94A3B8" opacity="0.6" />
    `;
  } else if (headgearKind === 3) {
    // Field Cap
    headgearSvg = `
      <path d="M37 46 C38 28, 90 28, 91 46 Z" fill="${uniform.main}" />
      <path d="M37 45 Q64 51 91 45 L88 49 Q64 54 40 49 Z" fill="${uniform.lapel}" />
      <rect x="61" y="34" width="6" height="4" rx="1" fill="#FACC15" />
    `;
  } else {
    // Clean Military Haircut
    headgearSvg = `
      <path d="M39 50 C39 27, 89 27, 89 50 C83 41, 45 41, 39 50 Z" fill="${hair}" />
      <path d="M44 37 Q64 31 84 37" stroke="#ffffff" stroke-opacity="0.12" stroke-width="2" fill="none" />
    `;
  }

  let eyewearSvg = '';
  if (eyewearKind === 2 || eyewearKind === 4) {
    eyewearSvg = `
      <rect x="44" y="53" width="17" height="10" rx="3" fill="#111827" stroke="#374151" stroke-width="1.3" />
      <rect x="67" y="53" width="17" height="10" rx="3" fill="#111827" stroke="#374151" stroke-width="1.3" />
      <line x1="61" y1="56" x2="67" y2="56" stroke="#374151" stroke-width="1.6" />
    `;
  } else if (eyewearKind === 3) {
    eyewearSvg = `
      <rect x="45" y="53.5" width="15" height="9.5" rx="2.5" fill="none" stroke="#1F2937" stroke-width="1.5" />
      <rect x="68" y="53.5" width="15" height="9.5" rx="2.5" fill="none" stroke="#1F2937" stroke-width="1.5" />
      <line x1="60" y1="57" x2="68" y2="57" stroke="#1F2937" stroke-width="1.4" />
    `;
  }

  let facialHairSvg = '';
  if (facialHair === 2) {
    facialHairSvg = `<path d="M55 68 Q64 65.5 73 68 Q64 70.5 55 68 Z" fill="${hair}" />`;
  } else if (facialHair === 3) {
    facialHairSvg = `
      <path d="M44 65 C45 78, 55 83, 64 83 C73 83, 83 78, 84 65 C81 73, 73 77, 64 77 C55 77, 47 73, 44 65 Z" fill="${hair}" opacity="0.88" />
      <path d="M56 68 Q64 66 72 68" stroke="${hair}" stroke-width="2" stroke-linecap="round" fill="none" />
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" id="${uid}">
    <defs>
      <linearGradient id="g-${seed}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg[0]}" />
        <stop offset="100%" stop-color="${bg[1]}" />
      </linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#g-${seed})" />
    <circle cx="64" cy="64" r="58" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5" />

    <!-- Uniform Shoulders & Torso -->
    <path d="M12 128 C14 98, 34 86, 64 86 C94 86, 114 98, 116 128 Z" fill="${uniform.main}" />
    ${camoLayer}
    <!-- Shoulder Epaulettes -->
    <rect x="20" y="86" width="20" height="7" rx="2.5" fill="${uniform.lapel}" />
    <rect x="88" y="86" width="20" height="7" rx="2.5" fill="${uniform.lapel}" />
    ${pips}

    <!-- Shirt Collar & Tie -->
    <polygon points="52,86 76,86 64,114" fill="#ECEAE2" />
    <polygon points="61,88 67,88 66,114 64,117 62,114" fill="${uniform.tie}" />
    <polygon points="48,86 57,86 62,102 45,98" fill="${uniform.lapel}" />
    <polygon points="80,86 71,86 66,102 83,98" fill="${uniform.lapel}" />

    <!-- Neck -->
    <rect x="55" y="71" width="18" height="18" rx="6" fill="${skin.shade}" />

    <!-- Ears -->
    <circle cx="40" cy="59" r="5" fill="${skin.shade}" />
    <circle cx="88" cy="59" r="5" fill="${skin.shade}" />

    <!-- Head / Face -->
    <path d="M41 48 C41 34, 87 34, 87 48 L86 62 C86 75, 75 82, 64 82 C53 82, 42 75, 42 62 Z" fill="${skin.face}" />

    <!-- Eyes & Brows -->
    <path d="M47 52 Q53 50 58 52" stroke="${hair}" stroke-width="2" stroke-linecap="round" fill="none" />
    <path d="M70 52 Q75 50 81 52" stroke="${hair}" stroke-width="2" stroke-linecap="round" fill="none" />
    <circle cx="52.5" cy="57.5" r="2.2" fill="#18181B" />
    <circle cx="75.5" cy="57.5" r="2.2" fill="#18181B" />

    <!-- Nose & Mouth -->
    <path d="M64 56 L62.5 64 L65.5 64.5" stroke="${skin.shade}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    <path d="M58 71 Q64 73.5 70 71" stroke="#8C4E3C" stroke-width="1.7" stroke-linecap="round" fill="none" />

    ${facialHairSvg}
    ${eyewearSvg}
    ${headgearSvg}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createUniqueDeviceAvatarSvg(deviceId: string): string {
  let hash = 0;
  for (let i = 0; i < deviceId.length; i++) {
    hash = (hash * 31 + deviceId.charCodeAt(i)) >>> 0;
  }
  return createUniqueArmyAvatarSvg(500 + (hash % 10000), `dev-${deviceId}`);
}
