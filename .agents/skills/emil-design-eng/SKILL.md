---
name: emil-design-eng
description: Master design engineering skill covering component-building principles, spring physics, interruptible transitions, origin-aware popovers, and meticulous UI polish derived from Emil Kowalski, Linear, and Vercel.
---

# Emil Design Engineering Guidelines

Taste is trained, not innate. In software where baseline functionality is table stakes, interface polish, fluidity, and micro-craft are the ultimate differentiators.

## Core Rules

### 1. Scale Animations: Never Animate From `scale(0)`
- **Rule**: Never scale an element from `scale(0)` or `scale(0.5)`. Objects in the real physical world never materialize out of a singular point of nothingness.
- **Fix**: Enter from a subtle pre-existing form:
  - Modals / Dialogs: `scale(0.95)` to `scale(1)` with opacity `0` to `1`.
  - Popovers / Menus: `scale(0.97)` to `scale(1)`.
  - Tooltips: `scale(0.98)` to `scale(1)`.

### 2. Popovers & Menus: Origin-Aware Entrances
- **Rule**: Popovers and dropdown menus must scale from their trigger anchor, not from screen center.
- **Fix**: Set dynamic `transform-origin` based on placement:
  - Dropdown below trigger: `transform-origin: top left` or `top center`.
  - Dropdown above trigger: `transform-origin: bottom center`.
  - Flyout to the right: `transform-origin: left center`.

### 3. Transitions vs. Keyframes: Prefer Interruptible Transitions
- **Rule**: Avoid rigid `@keyframes` for user-interactive states (clicks, toggles, hover). If a user rapidly taps or cancels, keyframes restart from frame 0 and stutter.
- **Fix**: Use CSS transitions or spring-backed physics (`transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), opacity 150ms ease`). Transitions smoothly catch and reverse from the live current value.

### 4. Interactive Feedback: Immediate Press States
- **Buttons & Toggles**:
  - `active:scale-[0.98]` on tap/press with a 100ms return.
  - Hover states should subtle-shift background lightness (`bg-obsidian-surface` → `bg-obsidian-elevated`), never shift layout geometry or border width.
- **Avoid Unbounded `transition: all`**:
  - Never write `transition: all`. Explicitly name animated properties (`transition: transform 150ms ease, background-color 150ms ease, border-color 150ms ease`).

### 5. Tabular Numerals & Anti-Jitter
- Any number that changes dynamically (steps, timers, minutes, counters) must use `font-feature-settings: 'tnum'` or `font-mono`.
- Proportional numbers have varying glyph widths, which cause surrounding layout elements to shake/vibrate during animations.

### 6. Modern CSS: `@starting-style` & View Transitions
- When available in modern browsers, use `@starting-style` for CSS-only mount and unmount transitions without requiring heavy JavaScript animation runtimes.
