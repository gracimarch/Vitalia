# Vitalia Shader Design Guidelines

This document defines how to use Vitalia’s organic GLSL shaders consistently across product, marketing, and editorial surfaces.

**Scope (4 presets):**
1. `organic-bloom`
2. `flowing-folds`
3. `living-waves`
4. `liquid-ribbons`

**Source of truth (implementation):**
- Component: `components/ui/VitaliaShader.tsx`
- Presets/palettes: `components/ui/vitalia-shaders/index.ts`
- Shared GLSL utilities: `components/ui/vitalia-shaders/common.glsl.ts`
- Shader fragments: `components/ui/vitalia-shaders/*.glsl.ts`
- Preview/playground: `app/shaders/client.tsx` (`/shaders`)

> Do not treat this document as a place to redesign shaders. It documents the current approved system and how to use it.

---

## 1) Visual identity (brand intent)

Vitalia shaders are **organic, luminous, and calm**. They should feel:
- **Botanical / fluid** (petals, folds, waves, ribbons), not geometric-tech.
- **Warm + hopeful** with controlled contrast.
- **Tactile** (visible color-coherent stipple/pointillist texture), not plastic-flat.
- **Alive but gentle** (slow, noticeable motion; never frantic).

Use shaders as **atmosphere and emotional framing**, not as the primary content carrier.

---

## 2) Shared system overview

### Rendering model
- WebGL fragment shaders rendered with **OGL** in a fullscreen quad.
- Domain-warped fBm noise creates organic motion and soft structure.
- A shared finishing pass adds saturation/bloom control and **animated, hue-aware stipple**.

### Color system
- Shaders support selectable palettes (`palette` prop) with 5 semantic stops:
  1. **Deep / shadow**
  2. **Cool / primary**
  3. **Accent / mid**
  4. **Warm / highlight**
  5. **Light / cream**
- Palette remap/stipple is designed to stay **color-coherent** (no random confetti noise across contrasting regions).

### Motion behavior
- Animation is time-based (`speed` prop).
- Motion respects reduced-motion users (`prefers-reduced-motion: reduce`) by rendering a static frame.
- Rendering pauses when offscreen/hidden (performance-friendly).

---

## 3) Palette catalog (approved)

Use these palette IDs in code (`palette` prop):

| Palette ID | Name | Role / feel | Recommended use |
|---|---|---|---|
| `full-multicolor` | Full Multicolor | Signature Vitalia energy (aqua/violet/magenta/coral) | Hero moments, brand-forward sections |
| `monochrome-violet` | Monochrome Violet | Calm, reflective, premium | Mindfulness, focus, reflective flows |
| `warm-cool-duo` | Warm & Cool Duo | Emotional contrast, expressive | Campaigns, transformation stories |
| `glacial-duo` | Glacial Duo | Fresh, clean, cooling | Breath/calm, hydration/clarity surfaces |
| `monochrome-coral` | Monochrome Coral | Warm, human, energetic | Motivation, nutrition/warmth moments |
| `dreamy-pastel-neon` | Dreamy Pastel Neon | Soft playful optimism | Onboarding, playful highlights |
| `violet-orange-aqua` | Violet Orange Aqua | Vitalia trio (violet + orange + verde agua) | Brand-system storytelling, balanced hero backgrounds |

**Palette source:** `components/ui/vitalia-shaders/index.ts`.

---

## 4) Approved design-token colors (UI pairing)

When placing UI over shaders, use Vitalia tokens (`styles/tokens.css`) for consistency.

### Core brand tokens (preferred)
- `--purple` `#7B46B8` (primary brand)
- `--purple-dark` `#693A87`
- `--purple-ink` `#3A2654` (headings on light surfaces)
- `--turquoise` `#58AFBD` (brand accent)
- `--teal` `#2BC4BC`
- `--orange` / `--soft-orange` `#DA7B64`
- `--orange-soft` `#F4A261`
- `--white` `#FAFAFA`, `--surface-white` `#FFFFFF`
- `--bg-main` `#FCFBFD`

### Text/surface tokens (for UI legibility)
- Text: `--text-color`, `--text-muted`, `--text-primary`, `--text-secondary`
- Surfaces/borders: `--surface`, `--surface-tint`, `--border-subtle`, `--border-default`
- Focus: `--focus-ring`

### Usage rule
- **Shader = background art.** UI text/icons should use solid/tokenized UI colors (not sampled shader colors).
- Prefer dark ink/purple text on light mist areas, or white text on a darkened overlay.

---

## 5) Shader-by-shader guidelines

## 5.1 Organic Bloom (`organic-bloom`)

### Visual identity
- Radial, petal-like bloom with luminous center and soft botanical depth.
- Feels nurturing, “opening”, and emblematic.

### Purpose
- Signature brand atmosphere.
- Represents growth, wholeness, and Vitalia’s organic identity.

### Recommended use cases
- Home/landing hero background (behind headline + CTA).
- Section intros (wellness overview, brand manifesto).
- Profile/welcome cards with soft emotional tone.

### When to use
- Use when you need a **heroic but calm** focal background.
- Use when content is centered or radially composed.

### Avoid when
- The layout is very dense with small text over the center.
- You need a directional flow (use Folds/Ribbons instead).

### Suggested settings (starting points)
- Hero: `speed={0.8}` `intensity={1.0}` `grain={1.0}` `palette="full-multicolor"`
- Calm/supporting: `speed={0.5}` `intensity={0.85}` `grain={0.8}`

---

## 5.2 Flowing Folds (`flowing-folds`)

### Visual identity
- Sculptural silk-like folds with directional movement and depth.
- Feels elegant, tactile, and premium.

### Purpose
- Bring motion and sophistication without noisy detail.
- Great for transitional/section backgrounds.

### Recommended use cases
- Feature section backgrounds.
- Editorial banners.
- Cards/panels where a diagonal flow supports layout.

### When to use
- Use when you need **direction** (left-to-right / diagonal visual flow).
- Use behind medium-density content with a scrim/solid card.

### Avoid when
- You need a centered symbolic focal point (use Organic Bloom).
- You need very low visual texture.

### Suggested settings (starting points)
- Default: `speed={0.8}` `intensity={1.0}` `grain={1.0}`
- Softer: `speed={0.6}` `intensity={0.8}` `grain={0.7}`
- Extra depth (supported): adjust `depth` / `thickness` conservatively

---

## 5.3 Living Waves (`living-waves`)

### Visual identity
- Layered chalice/petal waves with a warm glowing center and rolling hills.
- Feels meditative, fluid, and emotionally warm.

### Purpose
- Support reflective, breathing, and wellbeing moments.
- Add gentle rhythm and “alive” motion.

### Recommended use cases
- Mindfulness/breathing/calm modules.
- Emotional check-in or progress reflections.
- Hero/section backgrounds where warmth + calm are needed.

### When to use
- Use when the experience should feel **soothing and human**.
- Use when a central glow can support the message.

### Avoid when
- The UI needs strict neutrality.
- You need strong directional structure for dense data.

### Suggested settings (starting points)
- Calm: `speed={0.7}` `intensity={0.95}` `shape={0.55}` `spread={0.55}` `waveAmp={0.45}`
- More playful (still slow): `speed={0.9}` `waveAmp={0.7}` (keep under 1.0 for calm surfaces)

---

## 5.4 Liquid Ribbons (`liquid-ribbons`)

### Visual identity
- Symmetrical fanning ribbon arcs (rainbow-like structure) with progressive rotation.
- Feels dynamic, expressive, and crafted.

### Purpose
- Add a distinctive, joyful visual signature.
- Create movement and optimism while preserving order.

### Recommended use cases
- Campaign/feature hero.
- Creative sections, onboarding accents, celebratory moments.
- Visual separators with strong personality.

### When to use
- Use when you want **playful energy + structure**.
- Use when a fan/rainbow composition complements the layout.

### Avoid when
- The page already has many competing decorative elements.
- Small containers where ribbon spacing/detail gets cramped.

### Suggested settings (starting points)
- Default: `speed={0.8}` `intensity={1.0}` `shape={0.55}` `spread={0.55}` `waveAmp={0.55}` `grain={1.0}`
- More open: increase `spread` slightly (e.g. `0.65`)
- More motion (still calm): `waveAmp={0.7}`, `speed={0.9}`

---

## 6) Implementation guidelines (developers)

### Component API (current)
`VitaliaShader` supports:
- `variant`: `'organic-bloom' | 'flowing-folds' | 'living-waves' | 'liquid-ribbons'`
- `palette`: one of the palette IDs in section 3
- `speed` (default `1`)
- `intensity` (default `1`)
- `zoom` (default `1`)
- `offsetX`, `offsetY` (default `0`)
- `colorShift` (default `0`, range `-1..1` recommended)
- `shape` (default `0.5`)
- `spread` (default `0.5`)
- `waveAmp` (default `0.5`)
- `thickness` (default `1.0`, used by supported shaders)
- `depth` (default `1.0`, used by supported shaders)
- `grain` (default `1.0`)
- `maxDpr` (default `2`)
- standard `div` props (`className`, `style`, `aria-*`, etc.)

### Recommended defaults (product)
- Start with: `speed={0.8}` `intensity={1.0}` `grain={1.0}`
- Keep motion slow. Use `waveAmp` to increase playfulness before increasing `speed`.
- Use `maxDpr={2}` (default) unless you have a measured performance issue.

### Performance rules
- Prefer one shader per viewport/section (avoid multiple large shaders above the fold).
- Keep containers reasonably sized; avoid full-page stacked shader layers.
- Let the component handle pause/offscreen/reduced-motion behavior (do not override with custom loops).
- For busy pages, reduce `maxDpr` to `1.5` or `1`.

### Accessibility rules
- `VitaliaShader` renders a decorative `div` with `role="img"` and an aria label by default.
- For purely decorative backgrounds, set `aria-hidden="true"` and remove semantic labeling at the container level if appropriate.
- Do **not** place long-form text directly on raw shader pixels without a scrim/overlay.
- Maintain text contrast (WCAG AA). Use solid overlays/tokens.
- Respect reduced motion: keep default behavior; do not force animation when users prefer reduced motion.

### Theming rules
- Prefer approved palettes over ad-hoc colors.
- Use `violet-orange-aqua` when the composition must explicitly express Vitalia’s trio (violet/orange/verde agua).
- Keep stipple visible but coherent (`grain` around `0.8–1.2`); avoid `0` unless a flat look is required.

---

## 7) Compatible UI components / patterns

### Good pairings
- **Glass/solid hero content cards** (white/surface backgrounds, token borders)
- **Primary CTA buttons** using brand tokens (`--purple` / `--turquoise` / `--orange-soft` depending on context)
- **Section headers** (`--purple-ink` / `--text-color`)
- **Pills/badges** with solid fills or subtle tints (`--surface-tint`)
- **Photo + shader split layouts** (shader as atmosphere, photo as content)

### Layout patterns
- Shader as full-bleed section background + centered content card
- Shader in a framed card/media block (16:9 or 4:3)
- Shader behind a short hero headline (not dense dashboards)

### Avoid pairing with
- Highly textured UI layers on top of shader texture (visual noise)
- Thin low-contrast text directly over bright highlights
- Multiple competing animated backgrounds in the same view

---

## 8) Do’s & Don’ts

### Do
- Do use shaders to create mood and brand recognition.
- Do keep copy in solid, legible containers.
- Do use slow motion (`speed <= 1`) for product UI.
- Do choose palettes by intent (calm/warm/fresh/brand trio).
- Do test on mobile and low-power devices.

### Don’t
- Don’t use shaders behind dense tables/forms.
- Don’t stack multiple shaders in one viewport.
- Don’t crank speed + wave amplitude together for core product flows.
- Don’t rely on shader colors for text color.
- Don’t introduce unapproved palette colors in code/docs.

---

## 9) Step-by-step: Designer workflow

1. **Choose the intent**
   - Calm/reflective → `living-waves` or `monochrome-violet`
   - Brand hero/growth → `organic-bloom`
   - Elegant directional section → `flowing-folds`
   - Playful expressive moment → `liquid-ribbons`
2. **Pick a palette**
   - Start with `full-multicolor` (brand) or `violet-orange-aqua` (trio brief).
3. **Set motion mood**
   - Default calm: low speed, moderate wave.
   - Playful: increase `waveAmp` slightly before speed.
4. **Design for legibility**
   - Place text in a solid/scrim card.
   - Check contrast in lightest and darkest shader areas.
5. **Validate accessibility**
   - Confirm reduced-motion fallback.
   - Confirm focus states and text contrast.
6. **Handoff**
   - Provide variant + palette + prop values + container size/aspect ratio.

### Designer handoff template
- Variant: `living-waves`
- Palette: `violet-orange-aqua`
- Props: `speed=0.8, intensity=1.0, grain=1.0, shape=0.55, spread=0.55, waveAmp=0.5`
- Container: `16:9`, full-width section
- Content overlay: white card (`--surface`) with `--purple-ink` heading

---

## 10) Step-by-step: Developer workflow

1. **Import the component**
   ```tsx
   import VitaliaShader from '@/components/ui/VitaliaShader';
   ```
2. **Render in a sized container** (shader fills its parent)
   ```tsx
   <section className="hero">
     <div className="hero__bg">
       <VitaliaShader
         variant="organic-bloom"
         palette="full-multicolor"
         speed={0.8}
         intensity={1}
         grain={1}
         aria-hidden="true"
       />
     </div>
     <div className="hero__content">...</div>
   </section>
   ```
3. **Style the container**
   ```css
   .hero { position: relative; overflow: hidden; }
   .hero__bg { position: absolute; inset: 0; z-index: 0; }
   .hero__content { position: relative; z-index: 1; }
   ```
4. **Add legibility protection**
   - Use a solid card (`--surface`) or a subtle overlay gradient.
5. **Tune with props (not by editing GLSL)**
   - Use `/shaders` playground to test palette/motion values.
6. **QA checklist**
   - Mobile + desktop
   - Reduced motion enabled
   - Text contrast over brightest area
   - No layout shift (container has fixed aspect/height)

---

## 11) QA checklist (ship-ready)

- [ ] Correct variant for the content intent
- [ ] Approved palette selected
- [ ] `speed <= 1` in product UI (unless explicitly justified)
- [ ] Text contrast passes on top of shader
- [ ] Decorative shader is hidden from assistive tech when appropriate
- [ ] Looks good in light/dark-adjacent brand surfaces (if used)
- [ ] No extra shader instances causing jank
- [ ] `prefers-reduced-motion` behavior verified

---

## 12) Reference

- Preview page: `app/shaders/page.tsx` + `app/shaders/client.tsx`
- Component: `components/ui/VitaliaShader.tsx`
- Presets/palettes: `components/ui/vitalia-shaders/index.ts`
- Shared GLSL: `components/ui/vitalia-shaders/common.glsl.ts`
- Tokens: `styles/tokens.css`
