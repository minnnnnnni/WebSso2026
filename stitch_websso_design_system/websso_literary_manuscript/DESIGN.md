---
name: WebSso Literary Manuscript
colors:
  surface: '#fcf8ff'
  surface-dim: '#dbd7ef'
  surface-bright: '#fcf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f2ff'
  surface-container: '#efebff'
  surface-container-high: '#e9e5fd'
  surface-container-highest: '#e4e0f7'
  on-surface: '#1b1a2a'
  on-surface-variant: '#494550'
  inverse-surface: '#302f40'
  inverse-on-surface: '#f3eeff'
  outline: '#7a7581'
  outline-variant: '#cbc4d1'
  surface-tint: '#67529b'
  primary: '#47327a'
  on-primary: '#ffffff'
  primary-container: '#5f4a93'
  on-primary-container: '#d6c4ff'
  inverse-primary: '#d0bcff'
  secondary: '#5e5d66'
  on-secondary: '#ffffff'
  secondary-container: '#e4e1ec'
  on-secondary-container: '#64636d'
  tertiary: '#7f0e2b'
  on-tertiary: '#ffffff'
  tertiary-container: '#a02940'
  on-tertiary-container: '#ffbbc0'
  error: '#a12a41'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e9ddff'
  primary-fixed-dim: '#d0bcff'
  on-primary-fixed: '#220754'
  on-primary-fixed-variant: '#4f3a82'
  secondary-fixed: '#e4e1ec'
  secondary-fixed-dim: '#c7c5d0'
  on-secondary-fixed: '#1b1b22'
  on-secondary-fixed-variant: '#46464e'
  tertiary-fixed: '#ffdadc'
  tertiary-fixed-dim: '#ffb2b9'
  on-tertiary-fixed: '#40000f'
  on-tertiary-fixed-variant: '#8a1731'
  background: '#fcf8ff'
  on-background: '#1b1a2a'
  surface-variant: '#e4e0f7'
  paper: '#ffffff'
  hairline: '#dfdde7'
  ink: '#242334'
  muted: '#625f72'
  accent: '#5f4a93'
  accent-soft: '#f0edf8'
  on-accent: '#ffffff'
  relay-badge-bg: '#f0edf8'
  relay-badge-ink: '#5f4a93'
typography:
  headline-lg:
    fontFamily: Pretendard
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Pretendard
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Pretendard
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.015em
  prompt-display:
    fontFamily: Pretendard
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: -0.01em
  prompt-question:
    fontFamily: Pretendard
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Pretendard
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 30px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Pretendard
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: -0.005em
  manuscript-serif:
    fontFamily: Noto Serif
    fontSize: 17px
    fontWeight: '400'
    lineHeight: 32px
    letterSpacing: -0.005em
  label-lg:
    fontFamily: Pretendard
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: 0em
  label-md:
    fontFamily: Pretendard
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.005em
  label-sm:
    fontFamily: Pretendard
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.01em
  counter-tabular:
    fontFamily: Pretendard
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.25rem
  gutter-compact: 0.75rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1.25rem
  space-xl: 2rem
---

## Brand & Style

The design system bridges timeless Korean literary manuscript aesthetics with the clarity of a contemporary web platform. Designed for short-form fiction writers, daily journaling enthusiasts, and serialized fiction authors, the interface evokes the tactile serenity of physical stationery—clean white paper, deliberate ink weights, and disciplined editorial pacing.

The visual direction blends **Editorial Minimalism** with **Modern Korean Grotesque Structure**:
- **Editorial Literary Focus:** High-contrast reading spaces honor the unhurried vertical rhythm of Hangul prose, while the workspace remains free of distracting social chat clutter.
- **Unified Modern Reading & Craft:** Primary UI elements, controls, prompts, and body typography use Pretendard to ensure seamless cross-device typographic rendering, while Noto Serif KR provides an optional manuscript accent for immersive prose previewing.
- **Restrained Emotional Accent:** Deep plum purple acts as the solitary mark of intention and creative focus, reserving intense visual weight for the daily prompt, primary writing actions, and progress feedback.

## Colors

The color system establishes a balanced environment optimized for sustained reading and writing comfort without visual fatigue.

- **Primary Accent (`#5F4A93`):** The signature plum-purple hue. Applied to prominent callouts including '오늘의 글감' highlights, the primary '이 글감으로 쓰기' CTA, active feed segment indicators, and relay authoring prompts.
- **Accent Soft (`#F0EDF8`):** A gentle lavender tint serving as the low-contrast background for dialogue bubbles, selected feed tab states, relay badge chips, and highlighted list rows.
- **Surface (`#FCF8FF`):** A soft, pale lavender-tinted background that grounds the outer frame, feed wrapper, and utility toolbars.
- **Paper (`#FFFFFF`):** Pure white canvas reserved for the manuscript sheet, modal cards, and readable card containers.
- **Hairline (`#DFDDE7`):** Precision 1px structural borders dividing columns, pinned headers, card boundaries, and progress tracks.
- **Ink (`#242334`):** Rich charcoal delivering deep typographic contrast for all titles, prose, and dialogue entries.
- **Muted (`#625F72`):** Medium slate tone dedicated to metadata, timestamps, character counts, question prompts, and non-active tab labels.
- **Tertiary / Warning (`#A12A41`):** Crimson rose reserved for moderation reports, deletion confirmations, and character limit overflows (3,001+ characters).

## Typography

The typography is built around **Pretendard** as the foundational typeface across the UI shell, menus, prompts, inputs, and standard reading blocks. It delivers optical Hangul balance, variable legibility, and crisp letterforms across screen densities.

- **Primary Reading & Interface (Pretendard):** Handles navigation headers, prompt banners, feed tabs, post previews, speaker dialogue badges, and drafting fields.
- **Manuscript Reading Option (`Noto Serif` / Noto Serif KR):** Available for the dedicated reader mode, reading previews, or reader preference toggles. The 17px scale with 32px line-height (roughly 1.8x–1.9x ratio) mimics physical novel typesetting.
- **Tabular Figures:** All counter instances (character count `3,000자`, likes count, date indexes) strictly enforce `font-variant-numeric: tabular-nums` to prevent visual jitter during typing or list updates.

## Layout & Spacing

The layout is built upon an 8pt base grid with a 4pt sub-cadence, centered around a focused single-column reading and writing flow.

### Structural Flow
- **Header & Navigation Bar:** Pinned 56px height. Holds platform branding, the daily prompt indicator, draft status indicator, and profile action items.
- **Today's Prompt Banner (`#FCF8FF` / `#F0EDF8`):** Full-bleed or container-bounded hero card featuring the prompt text, accompanying reflective question, and the prominent '이 글감으로 쓰기' CTA.
- **Feed Container:** Max line length constrained to `680px` for reading and writing views, scaling up to `960px` for two-column browse/archive layouts on wider screens.
- **Left Margin Alignment:** Speech bubbles and narration maintain a unified left textual baseline; speech bubble padding counters indentation so characters and prose align identically.

### Responsive Breakpoints
- **Desktop (≥ 1024px):** Fixed or centered manuscript container (max `680px` prose measure) flanked by persistent navigation and contextual prompt metadata.
- **Tablet (768px – 1023px):** Fluid margin layout with 24px margins; secondary auxiliary panels collapse into sliding drawers.
- **Mobile (< 768px):** 100% viewport width with 16px margins (`margin-mobile`). Navigation adapts to sticky bottom tabs or simplified compact top bars. Tap targets maintain a minimum 44×44px hit footprint.

## Elevation & Depth

Visual hierarchy is maintained through planar surface tonal separation and hairline division rather than heavy drop shadows:

- **Level 0 (Flat Surface & Canvas):** The `#FCF8FF` background and `#FFFFFF` manuscript sheet rely on pure planar contrast with 0px drop shadow.
- **Level 1 (Structural Hairlines):** Header bars, feed segment switchers, card perimeters, and divider lines employ a crisp `1px solid #DFDDE7` boundary.
- **Level 2 (Cards & Feed Items):** Feed post cards and prompt archive cards sit on `#FFFFFF` with a `1px solid #DFDDE7` perimeter border and an ultra-subtle ambient shadow: `0 2px 6px rgba(36, 35, 52, 0.04)`.
- **Level 3 (Modals, Overlays & Popovers):** Speaker assignment dropdowns, reporting dialogs, and floating character pickers utilize a diffused elevation: `0 8px 24px rgba(36, 35, 52, 0.10)` bounded by a `1px solid #DFDDE7` hairline.

## Shapes

The shape system blends structured editorial geometry with approachable modern curves:

- **Container Surfaces & Cards:** Standard cards, prompt containers, and editor sheets use `0.5rem` (8px) border radius for refined modern packaging.
- **Buttons & Form Fields:** Interactive controls, input fields, and prompt action triggers adopt `0.5rem` (8px) radius.
- **Chips, Badges & Filter Tabs:** Feed category tabs ('전체', '창작', '오늘의 기록'), relay indicators, and sort options use fully rounded pill shapes (`9999px`) or `0.375rem` (6px) rounded segments.
- **Dialogue Bubbles:** Character speech bubbles utilize a balanced `0.75rem` (12px) radius to maintain distinction from square prose blocks.
- **Avatar Portraits:** Author and character avatars use full circular clipping (`9999px`).

## Components

### 1. Today's Prompt Banner ('오늘의 글감')
- **Container:** Background `#FCF8FF` bordered with `1px solid #DFDDE7`, padding `20px` (desktop: `24px`), `8px` radius.
- **Prompt Badge:** Small pill tag in `#F0EDF8` with text `#5F4A93` ('오늘의 글감 · YYYY.MM.DD').
- **Prompt Title:** Pretendard 20px Bold in `#242334`.
- **Inspirational Sub-Question:** Pretendard 15px Regular in `#625F72`, prompting personal daily reflection or narrative sparks.
- **Primary CTA ('이 글감으로 쓰기'):** Filled `#5F4A93`, text `#FFFFFF`, 8px radius, height 44px, padding 0 20px, font weight 600. Direct entry into the writing editor.
- **Secondary Action ('글감 보관함'):** Text button with subtle arrow icon, color `#625F72`.

### 2. Feed Navigation & Filter Tabs
- **Segmented Tags:** Category pill group featuring:
  - `전체` (All, default)
  - `창작` (Fiction)
  - `오늘의 기록` (Daily Life)
- **Active State:** Filled with `#5F4A93`, text `#FFFFFF`.
- **Inactive State:** Background `#FFFFFF`, border `1px solid #DFDDE7`, text `#625F72`.
- **Sorting Controls:** Inline segment or dropdown supporting `최신순` (Latest, default) and `좋아요순` (Likes count). Uses Pretendard 13px with clean divider dots (`·`).

### 3. Relay Writing Badges ('이어서 쓴 이야기')
- **Relay Badge:** Small pill badge rendered in `#F0EDF8` fill with `#5F4A93` text and icon.
- **Relay Action Button ('이어서 쓰기'):** Visible only on posts with the `창작` tag where relay writing is explicitly enabled by the original author. Displays `#5F4A93` border, white background, and `#5F4A93` text.
- **Unavailable Original Post State:** If the parent post is deleted or set to private, subsequent relay posts render a restrained fallback callout: `'원작을 볼 수 없음'` in `#625F72` against `#F5F5F8` background.

### 4. Feed & Archive Cards
- **Feed Card:** `#FFFFFF` background, `1px solid #DFDDE7` hairline, `8px` radius, padding 16px to 20px. Includes author avatar, name, publication timestamp, prompt tag, post excerpt, like button with counter, and relay branch counter if applicable.
- **Prompt Archive Card:** Shows calendar date, prompt phrase, participant count, and quick CTA to revisit and write for past prompts.

### 5. Editor Blocks & Counter
- **Drafting Surface:** Crisp `#FFFFFF` canvas. Text input runs seamlessly with Pretendard (or toggleable Noto Serif) at 17px with 1.8 line height.
- **Character Counter & Status:** Positioned in the editor top/bottom bar with tabular numbers: `1,240 / 3,000자`.
  - Normal state: `#625F72`.
  - Overflow state (> 3,000 chars): `#A12A41` accompanied by clear warning text.
  - Auto-save indicator: `저장 중...` / `저장 완료` in 13px `#625F72`.
- **Speaker Switching (P2):**
  - `Enter`: Creates a new line/block.
  - `Shift+Enter`: Inserts a soft break within the current block.
  - `Tab / Shift+Tab` on an empty block: Cycles between prose narration and registered character dialogue bubbles without breaking keyboard focus.
  - Dialogue Bubble: `#F0EDF8` background with 12px radius, aligned with narration margin.

### 6. Interactive Controls & Buttons
- **Like Button (`좋아요`):** Heart icon paired with tabular like count. Unselected: `#625F72` outline. Selected: `#5F4A93` solid fill with active heart icon.
- **Report Action (`신고`):** Discretely nested under post overflow menu. Opens a modal with 8 standard moderation categories.