# VITALIA — UI/UX UNSLOP & DESIGN SYSTEM AUDIT

Act as senior product designer, UX auditor and frontend architect. Perform deep visual and technical audit of Vitalia, then refactor priority interfaces into cohesive, reusable, production-quality UI.

## 1. VISUAL DIRECTION

Establish a professional mindfulness aesthetic with premium iOS-level refinement and editorial minimalism.

Prioritize:
- Calm, intentional layouts and generous whitespace.
- Clear typography, hierarchy and visual rhythm.
- Consistent spacing, radii, surfaces, borders and elevation.
- Restrained color usage and accessible contrast.
- Refined, purposeful micro-interactions.
- Clean, functional components without unnecessary decoration.

Avoid AI-generated aesthetics, excessive glassmorphism, translucent surfaces, generic gradients, repetitive rounded cards, excessive shadows, decorative labels and unnecessary UI elements.

Preserve Vitalia's existing brand identity.

## 2. REFERENCE INTERFACES

Treat existing Hero section as primary visual reference. Use Mi espacio and Blog as additional consistency references.

Do not redesign these established interfaces. Study their typography, colors, spacing, surfaces, component styling and visual hierarchy. Extract reusable design principles from them.

## 3. PRIORITY AUDIT SCOPE

Focus exclusively on:

1. Diet / meal plan tab.
2. Exercise routines tab, especially first routines view.
3. View all resources screen, including resource collections and gallery views.
4. Profile settings and preferences.

Identify visual inconsistencies, poor hierarchy, unnecessary transparency, duplicated patterns, excessive UI density, awkward spacing and inconsistent interaction states.

Audit both visual quality and actual usability.

## 4. DESIGN SYSTEM & COMPONENT ARCHITECTURE

Inspect existing components, styles, tokens and dependencies before creating anything.

Create or improve a centralized design system covering:
- Color and semantic surface tokens.
- Typography scale and hierarchy.
- Spacing, sizing and layout rules.
- Border radius and elevation.
- Buttons, inputs, tabs and navigation.
- Cards with meaningful semantic variants.
- Resource previews and collection layouts.
- Forms, selectors and preference controls.
- Empty, loading, error and success states.
- Motion and interaction patterns.

Build reusable components based on genuinely shared behavior and structure. Prefer composition and explicit variants over duplicated markup, excessive boolean props or giant components.

Avoid abstracting unrelated interfaces into one generic component. Keep components modular, maintainable and easy to extend.

## 5. UX PRINCIPLES

Prioritize usability over decoration.

Reduce cognitive load, clarify navigation, improve content discoverability and establish consistent interaction patterns.

Preserve meaningful content, existing personalization logic, Firebase integration, user preferences, recommendation engines and application behavior.

Do not introduce mock data, placeholder functionality or disconnected controls.

## 6. IMPLEMENTATION PROCESS

First inspect project structure, existing routes, components, design tokens and dependencies.

Produce an audit identifying:
- Existing strengths worth preserving.
- Visual and UX inconsistencies.
- Duplicated or poorly structured components.
- Opportunities for component reuse.
- Recommended design system and refactoring priorities.

Then implement improvements progressively, starting with shared foundations and priority interfaces.

Use existing dependencies whenever possible. Add new libraries only when clearly justified.

Review screenshots before and after when available. Validate desktop and mobile layouts, interaction states, accessibility, reduced-motion preferences and responsive behavior.

Run relevant tests, linting and production build after implementation.

## 7. QUALITY STANDARD

Every interface should feel like part of one carefully art-directed product, not collection of independently generated screens.

Prioritize consistency without making every screen identical. Each component must have clear purpose, visual hierarchy and coherent behavior.

Preserve what already works. Remove what adds noise. Improve what lacks intention.

Deliver cohesive design system, reusable component architecture and polished priority interfaces without breaking existing functionality.