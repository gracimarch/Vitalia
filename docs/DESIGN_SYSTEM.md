# VITALIA — DESIGN SYSTEM (UNSLOP pass)

Source of truth for tokens lives in `styles/tokens.css`. This document records
the audit findings that drove the refactor and the rules new UI must follow.
Visual references that were **not** redesigned: Hero (`app/landing.css`),
Mi espacio (`app/mi-espacio/espacio.css`), Blog (`app/blog/`).

## Audit summary (priority scope)

| Area | Finding | Action |
| --- | --- | --- |
| Shared hub (`components/ui/ContentHub.*`, used by `/dietas`, `/rutinas`, `/meditaciones`, `/blog` shell) | Hero grid always reserved a 2nd column; without a Blog-style featured aside it rendered as empty space. Card border/shadow referenced `--card-accent-rgb`, which nothing sets, so every card tinted purple. Fixed 200px thumbs cropped unpredictably. Saturated solid badges; accent link colors `#E1947F` / `#B571DE` / `#80CACD` fail contrast on white. No `:focus-visible` on card links. | `hub-hero-inner--single` collapses the empty column; optional `toolbar` slot (real result counts, Blog pattern). Neutral hairline border + `--elevation-1/2`; hover lift −3px like Blog featured card. Thumbs `aspect-ratio: 16/9`. Badge = solid white pill, accent ink text. Deep AA accents (`--accent-*`). Focus rings added. |
| Diet / meal plan (`app/dietas/[slug]/dieta.css`) | Worst glass offender: 18 `backdrop-filter` uses, `rgba(255,255,255,0.78–0.96)` surfaces, warm off-white `#fefbf3` chrome, rainbow gradient meal chips, gradient calendar selection, teal accents at ~2:1 contrast. | All surfaces opaque (`--surface`, `--surface-sunken`); modal/menu solid white. One accent (purple) for tabs/pills/calendar/arrows; meal chips = flat tints with dark ink. iOS range pattern in calendar (solid endpoints, flat mid tint). Focus-visible on every interactive row/control; reduced-motion block. Photo hero scrim kept (functional). |
| Exercise routines — first view (`app/rutinas/client.tsx`, `app/rutinas/[slug]/rutina.css` overview) | List shared the hub problems above. Overview start CTA was a coral→teal radial gradient with a colored glow shadow; badges were blurred glass; notes card translucent. | List fixed via ContentHub + real count. Overview: solid `--purple` CTA (shared primary), solid dark scrim badges over photo (no blur), opaque cards/notes on tokens. Warmup/rest/finish washes flattened to `--bg-main`. Player controls over video intentionally keep scrims. |
| All resources / galleries (`/meditaciones`, avatars gallery inherits hub) | Meditations reused `hub-card` but set a pale `#80CACD` accent and a scale-lift active state inconsistent with card hover. | Accent deepened to `--accent-calm`; active state = hairline accent ring at the standard −3px lift. Audio focus ring. |
| Profile settings (`app/perfil/profile.css`, `ProfileHero.tsx`) | Hero: 4-stop purple→teal gradient + SVG noise overlay + two blur glow blobs + glass badges/completion card. Panel/savebar carried heavy colored shadows and blurred translucency. Two tint-gradient summary cards. | Solid `--purple-ink` hero with one quiet radial lift; noise/glow markup removed. Badges/completion keep translucent-white tint on the solid field but no blur. Panel/stats/savebar on `--border-*` + `--elevation-*`; savebar opaque. Summary cards = flat `--surface-sunken`. Page wash matched to Mi espacio (two tints). |

## Token rules

- **Surfaces:** `--surface` (cards/panels/menus), `--surface-sunken` (thumbs, inputs wells, tint rows), `--surface-tint` (hover/selection wash). Never `rgba(255,255,255,0.x)` + blur for content surfaces.
- **Borders:** `--border-subtle` resting, `--border-default` on interactive/hover, `--border-strong` emphasized. Accent-tinted borders only for the active/selected state.
- **Elevation:** `--elevation-1` resting cards, `--elevation-2` hover/CTAs, `--elevation-overlay` modals/menus/floating bars. Shadows are neutral ink, never the accent color.
- **Accent color** is for text, icons, badges and selected states only — never shadows, glows or large fills, except the primary CTA (`--purple`) and the profile hero field (`--purple-ink`). Deep text-safe accents: `--accent-routine` `#7b46b8`, `--accent-nutrition` `#b84c32`, `--accent-calm` `#27858c`, `--accent-teal-text` `#177e78`. Pale brand hues (`--turquoise`, `--orange-soft`, `--teal`) are decorative fills on dark/photo only.
- **Radius:** `--radius-lg` (20px) cards/rows, `--radius-xl` (28px) large panels, `--radius-pill` chips/tabs; always pair with `corner-shape: squircle`.
- **Type:** Zilla Slab (`--font-secondary`) for titles, Inter for UI (reference pattern). Eyebrows only where they carry information.
- **Motion:** hover lift ≤3px, row shift ≤2px; `--ease-spring` / token transitions; honor `prefers-reduced-motion` (disable animation *and* hover transforms).

## Allowed exceptions (intentional, not slop)

- Scrims/gradients **over photography** (diet/routine heroes, blog media) for legibility.
- Fullscreen routine player controls over video.
- Reference surfaces (Hero, Mi espacio, Blog) — untouched by this pass; new work should match their restraint rather than restyle them.

## Pass 2 addendum (reference-led redesign)

Directed redesign of the four priority sections using the supplied references
(soft pastel "Sense" dashboard; editorial photography-led library). Content,
copy, data and logic unchanged — presentation only.

- **Organic wash** (`--wash-organic`, `--wash-hero-light`): layered pastel
  radial fields behind opaque content on library and profile pages. Washes
  are page/hero fields only, never text-bearing card fills.
- **Photography-led exercise cards** (`.hub-grid--photo`): borderless
  portrait (4/5) imagery, frosted duration/level chip on the photo
  (`--glass-chip-bg` + blur — sanctioned glass over photography), Inter
  titles, circular arrow CTA (text label retained via `aria-label`).
- **Meal-plan lead card** (`.hub-card--lead`): first plan spans two columns
  as a horizontal editorial feature; the rest keep the standard card.
- **Progress** (`.me-progress*` in `app/mi-espacio/espacio.css`): editorial
  bento — serif numerals, circular icon wells, quiet iOS month calendar.
  Only this section of Mi espacio changed; the rest is untouched.
- **Profile**: light pastel hero (`--wash-hero-light`, ink text, white
  completion inset), sunken segmented tabs, larger panel/section rhythm,
  and one sanctioned glass surface — the floating save-bar pill
  (`--glass-bar-bg`), which scrolls over content.
- Glass rule refined: blur/translucency is allowed **over photography or
  floating chrome** (photo chips, save bar); content surfaces stay opaque.

## Component inventory (shared)

- `ContentHubShell` — hub hero + grid wrap; `heroAside` (Blog featured) optional, collapses cleanly; `toolbar` for honest counts/filters.
- `ContentCard` — image card; accent via `--card-accent` (deep token passed by the page).
- `ContentEmptyState` — empty collections.
- Profile: `ProfileSection`, `SaveBar`, `ProfileBanner/Toast` (`app/perfil/components/controls.tsx`) — unchanged behavior, tokenized surfaces.
