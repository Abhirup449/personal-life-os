---
name: gestures
description: Rules and patterns for building physical 1:1 finger-tracking interactions, draggable sheets, drawers, swipe-to-dismiss actions, and momentum handoffs.
---

# Gesture & Touch Interaction Guidelines

Governs tactile touch and pointer interactions on web, tablets (Samsung Galaxy Tab, iPad), and mobile screens.

## The Two Phases of Any Physical Gesture

Every tactile gesture must be architected into two distinct phases:

### Phase 1: Tracking (Active Touch)
- During tracking (`pointermove`), the UI element is glued 1:1 to the pointer delta.
- **Rules**:
  - `transition: none` must be active while tracking so motion is immediate with 0ms lag.
  - Track pointer timestamps and positions across the last 3-5 frames to compute release velocity ($v = \frac{\Delta x}{\Delta t}$).
  - Implement progressive dampening (rubber-banding) if dragging beyond dismiss or scroll bounds.

### Phase 2: Release (Velocity Handoff)
- On `pointerup` or `pointercancel`, the tracking phase terminates and spring physics takes over.
- **Rules**:
  - Feed the release velocity directly into the spring solver.
  - If velocity exceeds the flick threshold ($|v| > 0.5\text{px/ms}$), complete the action in the direction of the flick regardless of displacement.
  - If velocity is low, snap based on positional threshold (e.g., $>35\%$ displacement = dismiss, $<35\%$ = snap back).

## Best Practices
1. **Use Vaul for Drawers**: Rather than building custom touch listeners, use `vaul` (`Drawer.Root`), which handles nesting, scroll lock, nested scrollable containers, and safe area insets.
2. **Touch-Action CSS**: Apply `touch-action: pan-y` or `touch-action: none` to draggable regions to prevent default browser page scrolling from fighting the gesture.
3. **Hardware Acceleration**: Always animate `transform: translate3d(...)` or `transform: translateY(...)`, never top/bottom/height styles.
