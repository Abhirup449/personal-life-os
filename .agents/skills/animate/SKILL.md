---
name: animate
description: Guides building web animations from scratch with intentional spring curves, duration heuristics, performance best practices, and accessible reduced motion.
---

# Web Animation & Motion Standards

Motion in software should clarify spatial relationships, provide physical feedback, and reduce cognitive load—never serve as gratuitous decoration that slows the user down.

## Duration & Curve Reference Table

| Interaction Type | Recommended Duration | Easing / Curve | Spring Spec (`stiffness`, `damping`) |
| :--- | :--- | :--- | :--- |
| **Micro-interaction (Button press, Checkbox, Toggle)** | `100ms - 150ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `stiffness: 400, damping: 30` |
| **Small Component (Popover, Tooltip, Dropdown)** | `150ms - 220ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `stiffness: 300, damping: 28` |
| **Medium Surface (Modal Dialog, Alert)** | `200ms - 300ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `stiffness: 260, damping: 25` |
| **Large View Transition (Page Navigation, Full Sheet)** | `300ms - 400ms` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | `stiffness: 220, damping: 26` |

## Core Rules

1. **Never Animate Layout Properties**:
   - Only animate composite properties: `transform` and `opacity`.
   - Never animate `height`, `width`, `top`, `left`, `margin`, or `padding` directly (causes browser reflow and frame drops).
2. **Spring Physics Over Easing Curves**:
   - Spring physics feel alive because they allow inertia and overshoot without the robotic rigidity of linear or standard quadratic easing.
3. **Respect Reduced Motion**:
   - Always wrap motion in `@media (prefers-reduced-motion: reduce)`:
     ```css
     @media (prefers-reduced-motion: reduce) {
       *, ::before, ::after {
         animation-duration: 0.01ms !important;
         animation-iteration-count: 1 !important;
         transition-duration: 0.01ms !important;
       }
     }
     ```
4. **Number Transitions**:
   - Use `NumberFlow` for rolling odometer numbers to avoid manual transition intervals and CLS (Cumulative Layout Shift).
