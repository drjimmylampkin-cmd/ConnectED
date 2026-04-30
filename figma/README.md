# ConnectED — Figma Design System

Two files in this folder let you create the full ConnectED component library in Figma.

---

## Option A — Figma Plugin (auto-builds everything)

Builds 4 pages with all tokens, components, and layout wireframes in ~10 seconds.

1. Open **Figma Desktop**
2. Create a new empty file
3. Go to **Plugins → Development → New Plugin**
4. Choose **"Run once"**
5. Replace the generated `code.js` content with the contents of `figma-plugin.js`
6. Click **Run**

### What gets built

| Page | Contents |
|---|---|
| 🎨 Design Tokens | Color swatches (brand/neutral/semantic × light+dark), type scale, spacing scale |
| 🧩 Components | Badge (7 variants), Card, ProgressBar (4 variants), KPI Card (4 variants), Sidebar, Input, Buttons (5 variants) |
| 📐 Page Layouts | Wireframe layouts for Dashboard, Classroom, SpeedGrader, Messages, Calendar, Integrity Center |
| 🌓 Theme Previews | Side-by-side previews of all 6 theme variants (Classic/Neon/Glass × Light/Dark) |

---

## Option B — Tokens Studio import (variables only)

Imports all design tokens as Figma Variables/Styles.

1. Install the **Tokens Studio for Figma** plugin (free, Figma Community)
2. Open the plugin → **Load from file** → select `design-tokens.json`
3. Apply the token set order shown in `$metadata.tokenSetOrder`
4. Sync to Figma Variables

### Token sets included

| Set | Description |
|---|---|
| `global` | Raw values — all colors, type scale, spacing, shadows, border radii |
| `semantic` | Semantic aliases (success/warning/danger/purple/info) for light and dark |
| `theme/classic-light` | Classic CPS branding, light mode |
| `theme/classic-dark` | Classic CPS branding, dark mode |
| `theme/neon-light` | Gaming/neon aesthetic, light mode |
| `theme/neon-dark` | Gaming/neon aesthetic, dark mode |
| `theme/glass-light` | iOS glassmorphism, light mode |
| `theme/glass-dark` | iOS glassmorphism, dark mode |

---

## Design System Overview

### Brand Colors
| Token | Hex | Usage |
|---|---|---|
| `cps-blue` | `#003087` | Primary accent, sidebar background, buttons |
| `cps-blue-dark` | `#001f5c` | Hover states |
| `cps-red` | `#C8102E` | Destructive actions |
| `cps-gold` | `#F5A800` | Achievements, highlights |
| `cps-green` | `#1a7a4a` | Success states |

### Typography
System font stack: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`

| Style | Size | Weight | Usage |
|---|---|---|---|
| Heading 2XL | 24px | 700 | Page titles |
| Heading XL | 20px | 700 | Section headers |
| Heading LG | 18px | 600 | Card headers |
| Body MD | 16px | 400 | Default body |
| Body SM | 14px | 400 | Secondary text |
| Label SM | 14px | 500 | Form labels, nav items |
| Caption XS | 12px | 400 | Metadata, timestamps |

### Component Anatomy

**Card**
- Background: `--t-surface`
- Border: `1px solid --t-border`
- Shadow: `--t-card-shadow`
- Radius: `--t-card-radius` (12px classic/16px neon+glass)
- Header padding: `20px 16px`
- Content padding: `20px`

**Badge**
- 7 semantic variants: default / primary / success / warning / danger / purple / info
- Shape: pill (`border-radius: 9999px`)
- Padding: `2px 8px`
- Font: 12px / 500

**KPI Card**
- Size: flexible width, ~100px tall
- Icon container: 32×32px, `accent + 12% opacity` background, 8px radius
- Value: 24px / 700
- Title: 12px / 500 / `--t-text-secondary`
- Trend badge: 11px / 500, colored by direction

**ProgressBar**
- Track height: 8px, `--t-progress-bg`, full radius
- Fill: `--accent` by default, overridable per instance
- Neon theme adds glow effect

### Spacing System
4px base unit. Scale: 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96

### Shadows
| Name | Value |
|---|---|
| `sm` | `0 1px 2px rgba(0,0,0,0.04)` |
| `md` | `0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)` |
| `lg` | `0 4px 16px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)` |
| `neon-glow` | `0 0 20px rgba(0,48,135,0.4)` |

---

## Accessibility Notes
- All themes pass WCAG AA contrast for text on background
- High-contrast override mode available (`--high-contrast` class)
- Font scaling: sm (14px base) / md (16px) / lg (18px) / xl (20px)
- All interactive elements include `aria-label` and `role` attributes
