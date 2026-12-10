# `ToggleSelection`

Reusable segmented toggle and navigation bar component in `components/ui/ToggleSelection.tsx`.

It unifies horizontal icon + label selection bars across the app—supporting both Next.js route links (e.g. the main navbar: **Inicio**, **Blog**, **Mi espacio**) and interactive tab buttons (e.g. **Mi espacio** sections: **Hoy**, **Mi plan**, **Progreso**)—while handling `@animateicons/react` hover bridging automatically.

---

## Props

### `ToggleSelectionProps<T>`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ToggleSelectionItem<T>[]` | — | Ordered list of toggleable items. |
| `ariaLabel` | `string` | — | Accessible label for the `<nav>` container. |
| `role` | `'tablist' \| 'navigation'` | `undefined` | Optional ARIA role. Use `'tablist'` for tab panels. |
| `className` | `string` | `undefined` | CSS class for the `<nav>` container (e.g. `'header-nav'`, `'me-tabs'`). |
| `itemClassName` | `string` | `''` | Base CSS class applied to every item (e.g. `'header-nav-link'`, `'me-tab'`). |
| `activeClassName` | `string` | `'active'` | CSS class appended when `item.active` is `true` (e.g. `'active'`, `'is-active'`). |
| `rubber` | `RubberSegmentOptions` | `{ enabled: true, squash: 3, glide: 75, speed: 1, draggable: true }` | Configures the React Bits `RubberSegment` sliding/stretching thumb. |

### `RubberSegmentOptions`

| Property | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Enable the rubber-stretching sliding thumb. |
| `squash` | `number` | `3` | Pixels the trailing edge overshoots past the target slot before relaxing. |
| `glide` | `number` | `75` | Velocity multiplier for drag-flick slot projection (`0` = nearest slot). |
| `speed` | `number` | `1` | Animation speed multiplier. |
| `draggable` | `boolean` | `true` | Allow grabbing and dragging/flicking the active thumb across slots. |
| `thumbClassName` | `string` | `undefined` | Optional extra CSS class for the sliding thumb element. |

### `ToggleSelectionItem<T>`

| Property | Type | Description |
| --- | --- | --- |
| `id` | `T` | Unique key/identifier for the item. |
| `label` | `string` | Visible label text. |
| `icon` | `ReactNode \| ((ref) => ReactNode)` | Optional icon. Pass a render function `(ref) => <Icon ref={ref} ... />` to animate the icon when hovering anywhere on the item. |
| `active` | `boolean` | Marks the item as currently selected. |
| `href` | `string` | When provided, renders a Next.js `<Link>` instead of a `<button>`. |
| `domId` | `string` | Optional DOM `id` attribute (e.g. `'tab-btn-hoy'` for `aria-labelledby`). |
| `className` | `string` | Optional extra CSS class(es) for this specific item. |
| `onClick` | `(event) => void` | Optional click handler. |

---

## Accessibility

- **Links (`href` set):** Renders `<Link>` with `aria-current="page"` when `active` is `true`.
- **Tab buttons (`role="tablist"`):** Renders `<button type="button" role="tab">` with `aria-selected={Boolean(item.active)}`.
- **Toggle buttons (no `role="tablist"`):** Renders `<button type="button">` with `aria-pressed={Boolean(item.active)}`.

---

## Usage Examples

### 1. Navbar links (`Header.tsx`)

```tsx
<ToggleSelection
  className="header-nav"
  ariaLabel="Navegación principal"
  itemClassName="header-nav-link"
  activeClassName="active"
  items={[
    {
      id: 'inicio',
      label: 'Inicio',
      href: '/',
      active: isActive('/'),
      icon: (ref) => <HouseIcon ref={ref} size={18} aria-hidden />,
    },
    {
      id: 'blog',
      label: 'Blog',
      href: '/blog',
      active: isActive('/blog'),
      icon: (ref) => <PanelLeftIcon ref={ref} size={18} aria-hidden />,
    },
    {
      id: 'mi-espacio',
      label: 'Mi espacio',
      href: '/mi-espacio',
      active: isActive('/mi-espacio'),
      className: `header-nav-link--espacio${!user ? ' is-guest' : ''}`,
      onClick: handleEspacioClick,
      icon: (ref) => <LayoutGridIcon ref={ref} size={18} aria-hidden className="espacio-icon" />,
    },
  ]}
/>
```

### 2. Section tabs (`app/mi-espacio/client.tsx`)

```tsx
<ToggleSelection
  className="me-tabs"
  role="tablist"
  ariaLabel="Secciones de Mi espacio"
  itemClassName="me-tab"
  activeClassName="is-active"
  items={[
    {
      id: 'hoy',
      domId: 'tab-btn-hoy',
      label: 'Hoy',
      active: activeTab === 'hoy',
      onClick: () => setActiveTab('hoy'),
      icon: (ref) => <LayoutGridIcon ref={ref} size={16} aria-hidden />,
    },
    {
      id: 'plan',
      domId: 'tab-btn-plan',
      label: 'Mi plan',
      active: activeTab === 'plan',
      onClick: () => setActiveTab('plan'),
      icon: (ref) => <CompassIcon ref={ref} size={16} aria-hidden />,
    },
    {
      id: 'progreso',
      domId: 'tab-btn-progreso',
      label: 'Progreso',
      active: activeTab === 'progreso',
      onClick: () => setActiveTab('progreso'),
      icon: (ref) => <ChartColumnIcon ref={ref} size={16} aria-hidden />,
    },
  ]}
/>
```
