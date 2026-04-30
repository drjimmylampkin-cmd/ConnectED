/**
 * ConnectED LMS — Figma Plugin
 * ─────────────────────────────────────────────────────────────────────────────
 * HOW TO USE:
 *   1. Open Figma Desktop
 *   2. Plugins → Development → New Plugin → "Run once" → paste this file
 *   3. Click "Run" — the full component library will be built on the canvas
 *
 * What gets created:
 *   Page 1: 🎨 Design Tokens   — color swatches, typography, spacing, shadows
 *   Page 2: 🧩 Components      — Badge, Card, ProgressBar, KPICard, ProfileCard, Sidebar
 *   Page 3: 📐 Page Layouts    — Dashboard, Messages, Calendar, Attendance, SpeedGrader
 *   Page 4: 🌓 Theme Previews  — Classic / Neon / Glass × Light / Dark
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─── Tokens ──────────────────────────────────────────────────────────────────
const TOKENS = {
  color: {
    brand: {
      'CPS Blue':      '#003087',
      'CPS Blue Dark': '#001f5c',
      'CPS Red':       '#C8102E',
      'CPS Gold':      '#F5A800',
      'CPS Green':     '#1a7a4a',
    },
    neutral: {
      'White':   '#ffffff', 'Gray 50': '#f9fafb', 'Gray 100': '#f3f4f6',
      'Gray 200':'#e5e7eb', 'Gray 400':'#9ca3af', 'Gray 500': '#6b7280',
      'Gray 700':'#374151', 'Gray 900':'#111827', 'Black':    '#000000',
    },
    semantic: {
      'Success BG': '#f0fdf4', 'Success FG': '#15803d',
      'Warning BG': '#fefce8', 'Warning FG': '#a16207',
      'Danger BG':  '#fef2f2', 'Danger FG':  '#b91c1c',
      'Purple BG':  '#faf5ff', 'Purple FG':  '#7e22ce',
      'Info BG':    '#ecfeff', 'Info FG':    '#0e7490',
    },
    'Semantic Dark': {
      'Success BG': '#1c3327', 'Success FG': '#4ade80',
      'Warning BG': '#2d2a0f', 'Warning FG': '#facc15',
      'Danger BG':  '#2d1515', 'Danger FG':  '#f87171',
      'Purple BG':  '#2a1847', 'Purple FG':  '#c084fc',
      'Info BG':    '#0d2d33', 'Info FG':    '#22d3ee',
    },
  },
  themes: {
    'Classic Light':  { bg: '#f5f6fa', surface: '#ffffff',           border: '#e5e7eb', text: '#111827', textSec: '#6b7280', sidebar: '#003087', accent: '#003087' },
    'Classic Dark':   { bg: '#0f172a', surface: '#1e293b',           border: '#334155', text: '#f1f5f9', textSec: '#94a3b8', sidebar: '#0f172a', accent: '#003087' },
    'Neon Light':     { bg: '#eeedf5', surface: 'rgba(255,255,255,0.85)', border: 'rgba(100,80,200,0.15)', text: '#1a1a2e', textSec: '#4a4a6a', sidebar: '#1a1a3e', accent: '#5050c8' },
    'Neon Dark':      { bg: '#0a0a1a', surface: 'rgba(20,20,40,0.8)',     border: 'rgba(100,100,255,0.15)', text: '#e0e0ff', textSec: '#8888bb', sidebar: 'rgba(10,10,30,0.95)', accent: '#6464ff' },
    'Glass Light':    { bg: '#f0f2f5', surface: 'rgba(255,255,255,0.72)', border: 'rgba(0,0,0,0.06)', text: '#1c1c1e', textSec: '#636366', sidebar: 'rgba(255,255,255,0.7)', accent: '#003087' },
    'Glass Dark':     { bg: '#1a1a2e', surface: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.1)', text: '#f0f0f0', textSec: '#a0a0b0', sidebar: 'rgba(0,0,0,0.4)', accent: '#003087' },
  },
  typography: [
    { name: 'Heading / 2XL', size: 24, weight: 700, lineHeight: 1.25 },
    { name: 'Heading / XL',  size: 20, weight: 700, lineHeight: 1.25 },
    { name: 'Heading / LG',  size: 18, weight: 600, lineHeight: 1.375 },
    { name: 'Body / MD',     size: 16, weight: 400, lineHeight: 1.5 },
    { name: 'Body / SM',     size: 14, weight: 400, lineHeight: 1.5 },
    { name: 'Label / SM',    size: 14, weight: 500, lineHeight: 1.5 },
    { name: 'Caption / XS',  size: 12, weight: 400, lineHeight: 1.5 },
    { name: 'Caption / XS Bold', size: 12, weight: 600, lineHeight: 1.5 },
  ],
  spacing: [2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function hexToRgb(hex) {
  if (hex.startsWith('rgba') || hex.startsWith('rgb')) {
    const m = hex.match(/[\d.]+/g);
    if (!m) return { r: 0, g: 0, b: 0, a: 1 };
    return { r: +m[0]/255, g: +m[1]/255, b: +m[2]/255, a: m[3] !== undefined ? +m[3] : 1 };
  }
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c+c).join('') : h;
  const n = parseInt(full, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 };
}

function rgb(hex) { return hexToRgb(hex); }

async function loadFont(weight = 400) {
  const family = 'Inter';
  const style = weight >= 700 ? 'Bold' : weight >= 600 ? 'Semi Bold' : weight >= 500 ? 'Medium' : 'Regular';
  try {
    await figma.loadFontAsync({ family, style });
    return { family, style };
  } catch {
    await figma.loadFontAsync({ family: 'Roboto', style: 'Regular' });
    return { family: 'Roboto', style: 'Regular' };
  }
}

function addText(parent, content, { x = 0, y = 0, size = 14, weight = 400, color = '#111827', width } = {}) {
  const t = figma.createText();
  t.fontName = { family: 'Inter', style: weight >= 700 ? 'Bold' : weight >= 600 ? 'Semi Bold' : weight >= 500 ? 'Medium' : 'Regular' };
  t.characters = String(content);
  t.fontSize = size;
  t.fills = [{ type: 'SOLID', color: rgb(color), opacity: rgb(color).a }];
  if (width) { t.textAutoResize = 'HEIGHT'; t.resize(width, t.height); }
  t.x = x; t.y = y;
  parent.appendChild(t);
  return t;
}

function addRect(parent, { x = 0, y = 0, w, h, fill = '#ffffff', cornerRadius = 0, stroke, strokeWeight = 1, opacity = 1 } = {}) {
  const r = figma.createRectangle();
  r.resize(w, h); r.x = x; r.y = y;
  r.cornerRadius = cornerRadius;
  r.opacity = opacity;
  const c = rgb(fill);
  r.fills = [{ type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: c.a }];
  if (stroke) {
    const sc = rgb(stroke);
    r.strokes = [{ type: 'SOLID', color: { r: sc.r, g: sc.g, b: sc.b } }];
    r.strokeWeight = strokeWeight;
  }
  parent.appendChild(r);
  return r;
}

function makeFrame(name, { x = 0, y = 0, w = 100, h = 100, fill = 'transparent', cornerRadius = 0 } = {}) {
  const f = figma.createFrame();
  f.name = name; f.resize(w, h); f.x = x; f.y = y;
  f.cornerRadius = cornerRadius;
  if (fill === 'transparent') { f.fills = []; }
  else { const c = rgb(fill); f.fills = [{ type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: c.a }]; }
  return f;
}

function setAutoLayout(frame, { direction = 'VERTICAL', padding = 0, gap = 8, hAlign = 'MIN', vAlign = 'MIN' } = {}) {
  frame.layoutMode = direction;
  if (typeof padding === 'object') {
    frame.paddingTop = padding.top ?? 0; frame.paddingBottom = padding.bottom ?? 0;
    frame.paddingLeft = padding.left ?? 0; frame.paddingRight = padding.right ?? 0;
  } else {
    frame.paddingTop = frame.paddingBottom = frame.paddingLeft = frame.paddingRight = padding;
  }
  frame.itemSpacing = gap;
  frame.primaryAxisAlignItems = vAlign;
  frame.counterAxisAlignItems = hAlign;
}

// ─── Page builder: Design Tokens ─────────────────────────────────────────────
async function buildTokensPage(page) {
  page.name = '🎨 Design Tokens';
  let cursorX = 48, cursorY = 48;

  // --- Colors ---
  const colorsTitle = addText(page, 'Color Tokens', { x: cursorX, y: cursorY, size: 22, weight: 700, color: '#111827' });
  cursorY += 48;

  for (const [groupName, colors] of Object.entries(TOKENS.color)) {
    addText(page, groupName, { x: cursorX, y: cursorY, size: 13, weight: 600, color: '#6b7280' });
    cursorY += 24;
    let swatchX = cursorX;
    for (const [name, hex] of Object.entries(colors)) {
      const swatch = makeFrame(`swatch/${name}`, { x: swatchX, y: cursorY, w: 80, h: 80, fill: hex.startsWith('rgba') || hex.startsWith('#') ? hex : '#cccccc', cornerRadius: 10 });
      page.appendChild(swatch);
      addText(page, name, { x: swatchX, y: cursorY + 86, size: 10, weight: 500, color: '#111827', width: 80 });
      addText(page, hex.slice(0, 12), { x: swatchX, y: cursorY + 100, size: 9, weight: 400, color: '#6b7280', width: 80 });
      swatchX += 96;
      if (swatchX > 1400) { swatchX = cursorX; cursorY += 130; }
    }
    cursorY += 140;
  }

  // --- Typography ---
  cursorY += 32;
  addText(page, 'Typography Scale', { x: cursorX, y: cursorY, size: 22, weight: 700, color: '#111827' });
  cursorY += 48;

  for (const spec of TOKENS.typography) {
    await loadFont(spec.weight);
    addText(page, spec.name, { x: cursorX, y: cursorY, size: 11, weight: 500, color: '#6b7280' });
    addText(page, `Aa — ${spec.name} (${spec.size}px / ${spec.weight})`, {
      x: cursorX + 160, y: cursorY, size: spec.size, weight: spec.weight, color: '#111827',
    });
    cursorY += spec.size + 20;
  }

  // --- Spacing ---
  cursorY += 32;
  addText(page, 'Spacing Scale', { x: cursorX, y: cursorY, size: 22, weight: 700, color: '#111827' });
  cursorY += 48;
  let spacingX = cursorX;
  for (const s of TOKENS.spacing) {
    const box = makeFrame(`spacing-${s}`, { x: spacingX, y: cursorY, w: s, h: s, fill: '#003087' });
    box.cornerRadius = 2;
    page.appendChild(box);
    addText(page, `${s}px`, { x: spacingX, y: cursorY + s + 6, size: 10, color: '#6b7280' });
    spacingX += s + 20;
    if (spacingX > 1400) { spacingX = cursorX; cursorY += 80; }
  }
}

// ─── Page builder: Components ────────────────────────────────────────────────
async function buildComponentsPage(page) {
  page.name = '🧩 Components';
  const CLASSIC = TOKENS.themes['Classic Light'];
  let Y = 48;

  // ── Badge ──
  addText(page, 'Badge', { x: 48, y: Y, size: 18, weight: 700, color: '#111827' });
  Y += 36;
  const badgeVariants = [
    { label: 'Default',  bg: '#f3f4f6', fg: '#6b7280' },
    { label: 'Primary',  bg: '#e0e7ff', fg: '#003087' },
    { label: 'Success',  bg: '#f0fdf4', fg: '#15803d' },
    { label: 'Warning',  bg: '#fefce8', fg: '#a16207' },
    { label: 'Danger',   bg: '#fef2f2', fg: '#b91c1c' },
    { label: 'Purple',   bg: '#faf5ff', fg: '#7e22ce' },
    { label: 'Info',     bg: '#ecfeff', fg: '#0e7490' },
  ];
  let bX = 48;
  for (const v of badgeVariants) {
    await loadFont(500);
    const f = makeFrame(`Badge/${v.label}`, { x: bX, y: Y, w: 0, h: 24, fill: v.bg, cornerRadius: 9999 });
    f.layoutMode = 'HORIZONTAL';
    f.paddingLeft = 8; f.paddingRight = 8; f.paddingTop = 2; f.paddingBottom = 2;
    f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'AUTO';
    const t = figma.createText();
    t.fontName = { family: 'Inter', style: 'Medium' };
    t.characters = v.label;
    t.fontSize = 12;
    t.fills = [{ type: 'SOLID', color: rgb(v.fg) }];
    f.appendChild(t);
    page.appendChild(f);
    bX += f.width + 12;
  }
  Y += 60;

  // ── Card ──
  addText(page, 'Card', { x: 48, y: Y, size: 18, weight: 700, color: '#111827' });
  Y += 36;
  const card = makeFrame('Card/Default', { x: 48, y: Y, w: 320, h: 120, fill: '#ffffff', cornerRadius: 12 });
  card.strokes = [{ type: 'SOLID', color: rgb('#e5e7eb') }]; card.strokeWeight = 1;
  addText(card, 'Card Header', { x: 20, y: 16, size: 14, weight: 600, color: '#111827' });
  addRect(card, { x: 0, y: 48, w: 320, h: 1, fill: '#e5e7eb' });
  addText(card, 'Card content goes here. Cards use themed-card class\nfor consistent styling across all 3 themes.', { x: 20, y: 60, size: 13, color: '#6b7280', width: 280 });
  page.appendChild(card);
  Y += 160;

  // ── ProgressBar ──
  addText(page, 'ProgressBar', { x: 48, y: Y, size: 18, weight: 700, color: '#111827' });
  Y += 36;
  const pbVariants = [
    { label: 'Success (85%)', value: 85, color: '#15803d' },
    { label: 'Warning (60%)', value: 60, color: '#a16207' },
    { label: 'Danger  (30%)', value: 30, color: '#b91c1c' },
    { label: 'Accent  (72%)', value: 72, color: '#003087' },
  ];
  for (const pb of pbVariants) {
    addText(page, pb.label, { x: 48, y: Y, size: 12, weight: 500, color: '#6b7280' });
    const track = makeFrame(`ProgressBar/${pb.label}`, { x: 200, y: Y + 2, w: 280, h: 8, fill: '#e5e7eb', cornerRadius: 9999 });
    const fill = makeFrame('fill', { x: 0, y: 0, w: Math.round(280 * pb.value / 100), h: 8, fill: pb.color, cornerRadius: 9999 });
    track.appendChild(fill);
    page.appendChild(track);
    Y += 28;
  }
  Y += 32;

  // ── KPI Card ──
  addText(page, 'KPI Card', { x: 48, y: Y, size: 18, weight: 700, color: '#111827' });
  Y += 36;
  const kpiVariants = [
    { title: 'Total Students', value: '1,284', sub: '+48 this week',   color: '#003087', trend: '+3.8%' },
    { title: 'Attendance',     value: '94.2%', sub: 'School avg',      color: '#15803d', trend: '+1.2%' },
    { title: 'AI Flags',       value: '12',    sub: 'Needs review',    color: '#a16207', trend: '-2' },
    { title: 'Avg GPA',        value: '3.24',  sub: 'Semester avg',    color: '#b91c1c', trend: '-0.1' },
  ];
  let kX = 48;
  for (const k of kpiVariants) {
    const kf = makeFrame(`KPICard/${k.title}`, { x: kX, y: Y, w: 200, h: 100, fill: '#ffffff', cornerRadius: 12 });
    kf.strokes = [{ type: 'SOLID', color: rgb('#e5e7eb') }]; kf.strokeWeight = 1;
    addText(kf, k.title, { x: 16, y: 14, size: 12, weight: 500, color: '#6b7280', width: 140 });
    const iconBg = makeFrame('iconbg', { x: 160, y: 10, w: 28, h: 28, fill: k.color + '20', cornerRadius: 8 });
    kf.appendChild(iconBg);
    addText(kf, k.value, { x: 16, y: 38, size: 24, weight: 700, color: '#111827' });
    addText(kf, k.sub, { x: 16, y: 68, size: 11, color: '#9ca3af' });
    addText(kf, k.trend, { x: 140, y: 70, size: 11, weight: 500, color: k.color });
    page.appendChild(kf);
    kX += 216;
  }
  Y += 140;

  // ── Sidebar ──
  addText(page, 'Sidebar — Classic Theme', { x: 48, y: Y, size: 18, weight: 700, color: '#111827' });
  Y += 36;
  const sidebarItems = [
    'Dashboard', 'Classroom', 'Courses', 'Gradebook', 'AI Tutor',
    'Discussions', 'Live Video', 'Library', 'Writing Center',
    'Messages', 'Notifications', 'Calendar', 'Attendance',
    'SpeedGrader', 'Progress Reports', 'Integrity', 'Admin',
  ];
  const sidebar = makeFrame('Sidebar/Classic', { x: 48, y: Y, w: 220, h: sidebarItems.length * 40 + 64, fill: '#003087', cornerRadius: 12 });
  addText(sidebar, 'ConnectED', { x: 16, y: 16, size: 16, weight: 700, color: '#ffffff' });
  sidebarItems.forEach((item, i) => {
    const isActive = i === 0;
    if (isActive) {
      const activeBg = makeFrame('active-bg', { x: 8, y: 52 + i * 40, w: 204, h: 36, fill: 'rgba(255,255,255,0.2)', cornerRadius: 8 });
      sidebar.appendChild(activeBg);
    }
    addText(sidebar, item, { x: 20, y: 60 + i * 40, size: 13, weight: isActive ? 600 : 400, color: isActive ? '#ffffff' : 'rgba(255,255,255,0.7)' });
  });
  page.appendChild(sidebar);
  Y += sidebarItems.length * 40 + 100;

  // ── Input ──
  addText(page, 'Input / Search Field', { x: 48, y: Y, size: 18, weight: 700, color: '#111827' });
  Y += 36;
  const input = makeFrame('Input/Default', { x: 48, y: Y, w: 320, h: 40, fill: '#ffffff', cornerRadius: 8 });
  input.strokes = [{ type: 'SOLID', color: rgb('#e5e7eb') }]; input.strokeWeight = 1;
  addText(input, 'Search…', { x: 12, y: 10, size: 14, color: '#9ca3af' });
  page.appendChild(input);

  const inputFocused = makeFrame('Input/Focused', { x: 384, y: Y, w: 320, h: 40, fill: '#ffffff', cornerRadius: 8 });
  inputFocused.strokes = [{ type: 'SOLID', color: rgb('#003087') }]; inputFocused.strokeWeight = 2;
  addText(inputFocused, 'Jordan Williams', { x: 12, y: 10, size: 14, color: '#111827' });
  page.appendChild(inputFocused);
  Y += 80;

  // ── Button ──
  addText(page, 'Buttons', { x: 48, y: Y, size: 18, weight: 700, color: '#111827' });
  Y += 36;
  const buttons = [
    { label: 'Primary',   bg: '#003087', fg: '#ffffff', stroke: null },
    { label: 'Secondary', bg: '#ffffff', fg: '#003087', stroke: '#003087' },
    { label: 'Danger',    bg: '#b91c1c', fg: '#ffffff', stroke: null },
    { label: 'Ghost',     bg: 'transparent', fg: '#6b7280', stroke: '#e5e7eb' },
    { label: 'Disabled',  bg: '#f3f4f6', fg: '#9ca3af', stroke: null },
  ];
  let btnX = 48;
  for (const btn of buttons) {
    await loadFont(500);
    const bf = makeFrame(`Button/${btn.label}`, { x: btnX, y: Y, w: 0, h: 36, fill: btn.bg, cornerRadius: 8 });
    bf.layoutMode = 'HORIZONTAL';
    bf.paddingLeft = 16; bf.paddingRight = 16; bf.paddingTop = 8; bf.paddingBottom = 8;
    bf.primaryAxisSizingMode = 'AUTO'; bf.counterAxisSizingMode = 'AUTO';
    if (btn.stroke) { bf.strokes = [{ type: 'SOLID', color: rgb(btn.stroke) }]; bf.strokeWeight = 1; }
    const bt = figma.createText();
    bt.fontName = { family: 'Inter', style: 'Medium' };
    bt.characters = btn.label;
    bt.fontSize = 14;
    bt.fills = [{ type: 'SOLID', color: rgb(btn.fg) }];
    bf.appendChild(bt);
    page.appendChild(bf);
    btnX += bf.width + 12;
  }
}

// ─── Page builder: Page Layouts ──────────────────────────────────────────────
async function buildLayoutsPage(page) {
  page.name = '📐 Page Layouts';
  const CLASSIC = TOKENS.themes['Classic Light'];
  let layoutX = 48;

  const layouts = [
    {
      name: 'Student Dashboard',
      sections: [
        { label: 'Welcome + KPI Row', h: 120, color: '#e0e7ff' },
        { label: 'Tabs: Overview / Courses / Assignments', h: 44, color: '#f3f4f6' },
        { label: 'Course Cards Grid (3-col)', h: 220, color: '#f9fafb' },
        { label: 'Assignment List', h: 180, color: '#ffffff' },
        { label: 'At-Risk Students / AI Risk Score', h: 160, color: '#fef2f2' },
      ],
    },
    {
      name: 'Teacher Classroom',
      sections: [
        { label: 'Header + Course Select', h: 80, color: '#e0e7ff' },
        { label: 'Tabs: Classes / Students / Assignments / Grades', h: 44, color: '#f3f4f6' },
        { label: 'Grade Distribution Chart', h: 200, color: '#f9fafb' },
        { label: 'Student Table with AI Risk Indicators', h: 220, color: '#ffffff' },
        { label: 'Activity Feed', h: 140, color: '#f9fafb' },
      ],
    },
    {
      name: 'SpeedGrader',
      sections: [
        { label: 'Header + Course/Filter Controls', h: 80, color: '#e0e7ff' },
        { label: 'Grade Grid (students × assignments)', h: 400, color: '#ffffff' },
        { label: 'Grade Entry Panel (right rail)', h: 400, color: '#f9fafb' },
      ],
    },
    {
      name: 'Message Center',
      sections: [
        { label: 'Header + New Message Button', h: 72, color: '#e0e7ff' },
        { label: 'Search Bar', h: 48, color: '#f9fafb' },
        { label: 'Thread List (left pane)', h: 400, color: '#ffffff' },
        { label: 'Message Thread (right pane)', h: 400, color: '#f9fafb' },
        { label: 'Reply Composer', h: 80, color: '#f3f4f6' },
      ],
    },
    {
      name: 'Calendar',
      sections: [
        { label: 'Header + Month/Week Toggle', h: 64, color: '#e0e7ff' },
        { label: 'Month Grid (7-col)', h: 420, color: '#ffffff' },
        { label: 'Day Detail Panel (right rail)', h: 420, color: '#f9fafb' },
        { label: 'Legend', h: 80, color: '#f3f4f6' },
      ],
    },
    {
      name: 'Integrity Center',
      sections: [
        { label: 'Probabilistic Disclaimer Banner', h: 48, color: '#fefce8' },
        { label: 'Tabs: AI Detection / Plagiarism', h: 44, color: '#f3f4f6' },
        { label: 'Report Cards with Signal Bars', h: 300, color: '#ffffff' },
        { label: 'Teacher Review Panel', h: 160, color: '#f9fafb' },
      ],
    },
  ];

  for (const layout of layouts) {
    const totalH = layout.sections.reduce((s, sec) => s + sec.h, 0) + 48 + 16;
    const frame = makeFrame(`Layout/${layout.name}`, { x: layoutX, y: 48, w: 375, h: totalH, fill: '#f5f6fa', cornerRadius: 16 });
    frame.clipsContent = true;

    addText(frame, layout.name, { x: 16, y: 16, size: 14, weight: 700, color: '#111827' });

    let sY = 48;
    for (const sec of layout.sections) {
      const sf = makeFrame(sec.label, { x: 0, y: sY, w: 375, h: sec.h, fill: sec.color });
      addText(sf, sec.label, { x: 16, y: Math.max(sec.h / 2 - 8, 8), size: 11, weight: 500, color: '#374151', width: 343 });
      frame.appendChild(sf);
      sY += sec.h;
    }

    page.appendChild(frame);
    layoutX += 399;
    if (layoutX > 2400) { layoutX = 48; }
  }
}

// ─── Page builder: Theme Previews ────────────────────────────────────────────
async function buildThemesPage(page) {
  page.name = '🌓 Theme Previews';
  let tX = 48, tY = 48;

  for (const [themeName, t] of Object.entries(TOKENS.themes)) {
    addText(page, themeName, { x: tX, y: tY, size: 16, weight: 700, color: '#111827' });
    const preview = makeFrame(`Theme/${themeName}`, { x: tX, y: tY + 28, w: 320, h: 360, fill: t.bg, cornerRadius: 16 });

    // Sidebar strip
    const sidebar = makeFrame('sidebar', { x: 0, y: 0, w: 64, h: 360, fill: t.sidebar, cornerRadius: 0 });
    ['D', 'C', 'G', 'V', 'M', 'N', 'I'].forEach((l, i) => {
      const active = i === 0;
      if (active) {
        const aBg = makeFrame('abg', { x: 8, y: 8 + i * 44, w: 48, h: 36, fill: 'rgba(255,255,255,0.2)', cornerRadius: 8 });
        sidebar.appendChild(aBg);
      }
      addText(sidebar, l, { x: 22, y: 18 + i * 44, size: 16, weight: active ? 700 : 400, color: 'rgba(255,255,255,0.8)' });
    });
    preview.appendChild(sidebar);

    // Main area
    // Header
    const header = makeFrame('header', { x: 64, y: 0, w: 256, h: 44, fill: t.surface, cornerRadius: 0 });
    addText(header, 'Dashboard', { x: 12, y: 12, size: 14, weight: 700, color: t.text });
    preview.appendChild(header);

    // KPI cards row
    [t.accent, '#15803d', '#a16207'].forEach((c, i) => {
      const kf = makeFrame('kpi', { x: 64 + i * 84, y: 52, w: 80, h: 70, fill: t.surface, cornerRadius: 10 });
      addText(kf, ['1,284', '94%', '12'][i],  { x: 8, y: 8,  size: 18, weight: 700, color: t.text });
      addText(kf, ['Students','Attend.','Flags'][i], { x: 8, y: 34, size: 9,  weight: 500, color: t.textSec });
      const iconBg = makeFrame('ib', { x: 50, y: 8, w: 24, h: 24, fill: c + '30', cornerRadius: 6 });
      kf.appendChild(iconBg);
      preview.appendChild(kf);
    });

    // Card
    const card = makeFrame('card', { x: 64, y: 132, w: 256, h: 80, fill: t.surface, cornerRadius: 12 });
    addText(card, 'Course Performance', { x: 12, y: 10, size: 11, weight: 600, color: t.text });
    [70, 88, 45, 62].forEach((w, i) => {
      const track = makeFrame('track', { x: 12, y: 28 + i * 12, w: 232, h: 6, fill: 'rgba(0,0,0,0.08)', cornerRadius: 9999 });
      const bar = makeFrame('bar', { x: 0, y: 0, w: Math.round(232 * w / 100), h: 6, fill: t.accent, cornerRadius: 9999 });
      track.appendChild(bar);
      card.appendChild(track);
    });
    preview.appendChild(card);

    // Table rows
    for (let i = 0; i < 3; i++) {
      const row = makeFrame('row', { x: 64, y: 224 + i * 36, w: 256, h: 32, fill: i % 2 === 0 ? t.surface : 'rgba(0,0,0,0.02)', cornerRadius: 0 });
      addText(row, ['Jordan Williams', 'Alex Chen', 'Maya Patel'][i], { x: 12, y: 8, size: 11, color: t.text });
      addText(row, ['A', 'B+', 'A−'][i], { x: 210, y: 8, size: 11, weight: 600, color: ['#15803d','#003087','#15803d'][i] });
      preview.appendChild(row);
    }

    // Bottom nav strip (mobile)
    const nav = makeFrame('bottom-nav', { x: 64, y: 316, w: 256, h: 44, fill: t.surface, cornerRadius: 0 });
    addText(nav, '[ Home  Courses  Grades  Messages  Profile ]', { x: 8, y: 14, size: 8, color: t.textSec });
    preview.appendChild(nav);

    page.appendChild(preview);
    tX += 356;
    if (tX > 2200) { tX = 48; tY += 440; }
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────
(async function main() {
  figma.showUI(__html__, { visible: false });

  // Pre-load fonts
  await Promise.all([
    figma.loadFontAsync({ family: 'Inter', style: 'Regular' }),
    figma.loadFontAsync({ family: 'Inter', style: 'Medium' }),
    figma.loadFontAsync({ family: 'Inter', style: 'Semi Bold' }),
    figma.loadFontAsync({ family: 'Inter', style: 'Bold' }),
  ]).catch(async () => {
    await figma.loadFontAsync({ family: 'Roboto', style: 'Regular' });
  });

  // Create pages
  const [existingPage] = figma.root.children;

  const pages = {
    tokens:     figma.createPage(),
    components: figma.createPage(),
    layouts:    figma.createPage(),
    themes:     figma.createPage(),
  };

  // Remove default blank page after adding new ones
  if (existingPage && existingPage.children.length === 0) {
    figma.root.insertChild(0, pages.tokens);
    figma.root.insertChild(1, pages.components);
    figma.root.insertChild(2, pages.layouts);
    figma.root.insertChild(3, pages.themes);
    existingPage.remove();
  } else {
    figma.root.appendChild(pages.tokens);
    figma.root.appendChild(pages.components);
    figma.root.appendChild(pages.layouts);
    figma.root.appendChild(pages.themes);
  }

  await buildTokensPage(pages.tokens);
  await buildComponentsPage(pages.components);
  await buildLayoutsPage(pages.layouts);
  await buildThemesPage(pages.themes);

  figma.currentPage = pages.tokens;
  figma.viewport.scrollAndZoomIntoView(pages.tokens.children);

  figma.notify('✅ ConnectED design system built! 4 pages created.', { timeout: 4000 });
  figma.closePlugin();
})();
