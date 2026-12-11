# Vitalia — Nutritional Plans & Exercise Modules Audit and Restoration

Perform a comprehensive UX/UI, functionality, and architecture audit of Vitalia's Nutritional Plans and Exercise Routine views.

## Main objective

The application was migrated from its legacy implementation to TypeScript, but the new version lost several design decisions, interaction patterns, and usability qualities that made the original experience better.

I want to restore the legacy experience as closely as possible, while retaining valuable improvements from the current TypeScript implementation and introducing thoughtful enhancements where they genuinely improve the product.

This is not a redesign from scratch. It is a legacy-first restoration and improvement process.

## 1. Inspect both implementations

Thoroughly inspect the legacy and current implementations of:

- Nutritional Plans / Meal Plans view
- Exercise / Workout Plans view
- Their related components, cards, detail views, navigation, filters, interactions, and supporting UI.

Do not limit the audit to the main page components. Trace the complete user experience and identify the underlying data structures, business logic, and component relationships.

## 2. Comparative UX/UI audit

Compare both implementations and evaluate:

- What works well in the current version?
- What worked better in the legacy version?
- Which legacy design decisions, visual patterns, or interactions are worth recovering?
- What feels unnecessary, generic, confusing, or poorly prioritized?
- What creates friction, cognitive overload, or unnecessary interaction steps?
- Which information is missing, duplicated, or difficult to discover?
- Are the visual hierarchy, content density, spacing, and navigation effective?
- Do the nutritional and exercise experiences feel cohesive as part of the same product?

Pay particular attention to information architecture, content presentation, interaction patterns, visual identity, and the overall user journey.

## 3. Legacy restoration strategy

Use the legacy implementation as the primary reference for the restoration.

Identify and classify every relevant element into the following categories:

- PRESERVE: Legacy elements that work well and should be restored.
- IMPROVE: Legacy elements that have potential but need refinement.
- RECOVER: Valuable legacy functionality or interactions missing from the current version.
- RETAIN: Current TypeScript improvements that genuinely add value.
- REMOVE: Unnecessary complexity, redundant UI, generic patterns, or regressions.
- ADD: New improvements that address actual usability problems.

Do not automatically prefer the current implementation simply because it uses newer technologies.

## 4. Design and experience improvements

Restore the original visual identity and improve the overall experience without introducing an unrelated design direction.

Prioritize:

- Clear information hierarchy.
- Intuitive navigation and discoverability.
- Meaningful content organization.
- Consistent visual language across both modules.
- Appropriate information density without overwhelming users.
- Useful interactions with minimal friction.
- Responsive behavior.
- Accessible controls and readable content.
- Meaningful visual differentiation between nutritional and exercise information.

Avoid generic dashboard patterns, unnecessary decorative elements, excessive cards, redundant labels, and interactions that add complexity without improving usability.

## 5. Implementation principles

After completing the audit, implement the improvements.

- Preserve the legacy experience as closely as reasonably possible.
- Reuse existing legacy styles, assets, layouts, and interaction patterns wherever possible.
- Retain useful functionality and improvements from the current TypeScript implementation.
- Maintain TypeScript, existing application architecture, and established coding conventions.
- Do not blindly copy legacy code if it conflicts with the current architecture.
- Adapt legacy components and behavior to the current implementation instead.
- Preserve existing API contracts, data structures, identifiers, and business rules.
- Do not introduce mock data or remove existing functionality to simplify implementation.
- Avoid unnecessary dependencies, abstractions, and complete rewrites.
- Keep both modules visually cohesive while respecting their different functional needs.

## 6. Validation

After implementation:

- Compare the restored views against the original legacy experience.
- Verify that all relevant legacy functionality has been recovered.
- Check that valuable current functionality remains intact.
- Test navigation, interactions, filters, detail views, and responsive layouts.
- Verify that nutritional and exercise data is displayed correctly.
- Check for regressions and unnecessary complexity.

## 7. Final report

Provide a concise report covering:

1. What made the legacy implementation better.
2. Which legacy design decisions and interactions were recovered.
3. Which current implementation improvements were retained.
4. What was redesigned, simplified, removed, or added.
5. Any remaining usability issues or technical limitations.

IMPORTANT: Audit first, understand the differences, and then implement. Do not make assumptions based solely on component names or screenshots. Inspect the actual implementations and their behavior.

The desired result should feel like a refined evolution of Vitalia's original experience, not a generic replacement built on top of a newer technology stack.
