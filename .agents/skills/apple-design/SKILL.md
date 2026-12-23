---
name: apple-design
description: Translates Apple Human Interface and fluid physical motion guidelines (Designing Fluid Interfaces) into actionable rules, CSS code, and UI interaction standards.
---

# Apple Fluid Interface & Physical Motion Guidelines

Derived from Apple Human Interface Guidelines and the landmark WWDC *Designing Fluid Interfaces* principles: software should behave like physical matter governed by real-world inertia, springs, and immediate direct manipulation.

## Core Tenets

### 1. Immediate Response (Zero Perceived Latency)
- **Principle**: The interface must acknowledge touch or click on `pointerdown`, not `pointerup` or after a 300ms delay.
- **Application**:
  - Depress states (scale to 0.97, surface dim) must trigger instantaneously on press.
  - Never gate user intent behind artificial spinners or synthetic transition delays.

### 2. Direct Manipulation (1:1 Tracking)
- **Principle**: When a user drags a drawer, slider, card, or canvas, the element must adhere 1:1 to their pointer or finger position.
- **Application**:
  - No lag, no easing while the pointer is held down. The finger *is* the anchor.
  - Rubber-banding: When pulled beyond bounds (e.g. over-scrolling or dragging past limits), apply progressive resistance ($f(x) = \frac{x}{1 + \frac{x}{d}}$), never hard-stopping abruptly.

### 3. Complete Interruptibility
- **Principle**: Any animation must be catchable and redirectable at any moment in time.
- **Application**:
  - If a modal or sheet is expanding and the user swipes down, it must smoothly capture the current translation and velocity without snapping back to 0 or restarting.
  - Avoid CSS keyframe sequences for gesture-driven components; use physics-based spring models (Framer Motion / Vaul / native pointer tracking).

### 4. Velocity Handoff & Momentum Projection
- **Principle**: When the finger or mouse releases an object, its exit trajectory must inherit the release velocity vector.
- **Application**:
  - A fast flick downward must dismiss a modal even if it has only travelled 15% of the screen height.
  - A slow drag must check resting position thresholds ($\ge 50\%$) to decide whether to complete or snap back.

### 5. Translucent Materials & Dark Depth
- **Principle**: Dark mode is not flat pitch black `#000000`. Use translucent materials (`backdrop-blur-md`, `rgba(16, 19, 25, 0.85)`), layered elevations, and hair-line borders (`border border-white/10`) to establish spatial hierarchy.
- **Application**:
  - Midnight Obsidian surface architecture: Canvas `#090B0E`, Surface `#101319`, Elevated `#161B22`, Border `#1F242D`.
  - Contrast must strictly satisfy WCAG AA $\ge 4.5:1$ against translucent backgrounds.
