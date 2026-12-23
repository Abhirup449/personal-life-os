---
name: review-animations
description: Strictly reviews animation and motion code against design engineering standards, identifying anti-patterns, frame drops, and layout instability.
---

# Animation & Motion Code Review Framework

Use this skill when auditing any component, page, or interaction for design-engineering quality.

## Audit Checklist

| Item | Critical Flaw | Pass Standard |
| :--- | :--- | :--- |
| **Scale Origin** | Scales from `scale(0)` or screen center | Enters from `scale(0.95)` to `scale(1)` with origin at trigger |
| **Animated Properties** | Animating `height`, `width`, `top`, `margin` | Animating exclusively `transform` and `opacity` |
| **CSS Transitions** | Using wildcard `transition: all` | Explicitly declared: `transition: transform 150ms, opacity 150ms` |
| **Numbers & Data** | Jumping integer digits with layout shift | Tabular numerals (`font-mono`, `tnum`) or `NumberFlow` |
| **Touch Gestures** | Lagging touch tracking or abrupt snapping | 1:1 active tracking + release velocity handoff |
| **Accessibility** | Motion cannot be disabled | Wrapped in `@media (prefers-reduced-motion: reduce)` |
| **Color Palettes** | Inconsistent neon colors or unapproved hues | Strictly bound to theme tokens (e.g. Midnight Obsidian: mint/cyan/rose) |
