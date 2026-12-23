---
name: pick-ui-library
description: Selects the optimal, battle-tested modern frontend library or primitive (Sonner, Vaul, cmdk, NumberFlow, Base UI, Radix, Magic UI, Aceternity, 21st.dev) for any UI requirement without hand-rolling buggy custom components.
---

# Pick UI Library & Modern Design Engineering Matrix

A curated decision matrix and design-engineering standard derived from Emil Kowalski, Paco Coursey, and the modern craft community.

## Core Principle: Stop Hand-Rolling Primitives

AI models frequently fail by attempting to hand-roll complex interactive components from scratch (like buggy custom toasts, brittle drag drawers, uncalibrated spring physics, or naive counter intervals). 

Always select the single gold-standard, battle-tested primitive:

| UI Need | Recommended Library | Author / Source | Key Why |
| :--- | :--- | :--- | :--- |
| **Toasts / Notifications** | **Sonner** | Emil Kowalski (`sonner.emilkowal.ski`) | Gesture dismiss, stackable springs, unstyled mode, zero DOM bleed |
| **Mobile / Tablet Drawers** | **Vaul** | Emil Kowalski (`vaul.emilkowal.ski`) | 1:1 physical finger tracking, velocity handoff, background scale |
| **Command Palette (⌘K)** | **cmdk** | Paco Coursey (`cmdk.paco.me`) | Fuzzy search, accessible keyboard navigation, zero latency |
| **Animated Numbers / Tickers** | **NumberFlow** | Barvian (`number-flow.barvian.me`) | Continuous rolling digit transitions, layout-safe formatting |
| **Unstyled Headless UI** | **Radix UI** / **Base UI** | WorkOS / MUI (`radix-ui.com`, `base-ui.com`) | Uncompromising WCAG AAA accessibility, focus traps, positioning |
| **Accessible Components** | **shadcn/ui** | shadcn (`ui.shadcn.com`) | Codebase-owned copy-paste architecture styled with Tailwind |
| **Micro-Animations & Visuals** | **Magic UI** & **Aceternity UI** | dillionverma / manu.nitro (`magicui.design`, `ui.aceternity.com`) | Animated borders, glowing gradients, bento grids, meteors |
| **Design Engineering Inspo** | **21st.dev**, **Beautiful UI**, **RareUI** | Community (`21st.dev`, `beautifului.dev`, `rareui.in`) | Production-ready, peer-reviewed interaction recipes |

---

## Decision Matrix & Workflow

### 1. Notifications & Feedback → Use `sonner`
- **Never** build a custom `fixed bottom-4 right-4` toast with `setTimeout`.
- **Why**: Handles stacking, keyboard dismissal (Esc), gesture swipe-to-dismiss, and dark-mode themes out of the box.
```tsx
import { toast } from 'sonner';

// Trigger anywhere with clean physics
toast.success('Screen Time Synced', {
  description: '4h 25m recorded across 6 active applications.',
});
```

### 2. Drawers, Bottom Sheets & Mobile Modals → Use `vaul`
- **Never** hand-roll a CSS translate modal for touch screens.
- **Why**: Vaul implements 1:1 direct finger tracking with interruptible spring release. Essential for mobile phones and tablets (e.g. Samsung Tab, iPad).
```tsx
import { Drawer } from 'vaul';

<Drawer.Root>
  <Drawer.Trigger>Quick Entry</Drawer.Trigger>
  <Drawer.Portal>
    <Drawer.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
    <Drawer.Content className="fixed bottom-0 left-0 right-0 max-h-[85vh] rounded-t-3xl bg-obsidian-surface border-t border-obsidian-border p-6">
      <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-obsidian-border mb-4" />
      {/* Content */}
    </Drawer.Content>
  </Drawer.Portal>
</Drawer.Root>
```

### 3. Command Palettes (⌘K) & Search → Use `cmdk`
- **Never** implement custom arrow key indexing and input filtering.
- **Why**: Accessible grouping, fuzzy filtering, zero-re-render indexing, and sub-millisecond execution.
```tsx
import { Command } from 'cmdk';

<Command.Dialog open={open} onOpenChange={setOpen}>
  <Command.Input placeholder="Type a command or search..." />
  <Command.List>
    <Command.Empty>No results found.</Command.Empty>
    <Command.Group heading="Actions">
      <Command.Item onSelect={() => logSleep()}>Log Sleep</Command.Item>
      <Command.Item onSelect={() => syncScreenTime()}>Sync Screen Time</Command.Item>
    </Command.Group>
  </Command.List>
</Command.Dialog>
```

### 4. Counters, Metrics & Timers → Use `NumberFlow`
- **Never** use `setInterval` state loops that jump numbers abruptly or trigger layout shifts.
- **Why**: Mechanical rolling odometer transition with localized tabular numerals and zero jitter.
```tsx
import NumberFlow from '@number-flow/react';

<NumberFlow
  value={steps}
  format={{ notation: 'standard' }}
  className="font-mono text-2xl font-bold text-telemetry-mint"
/>
```

### 5. Dialogs, Popovers, Tooltips & Dropdowns → Use `Radix UI` or `Base UI`
- **Never** build a custom dropdown with `isOpen && <div className="absolute">`.
- **Why**: Floating UI collision detection, scroll locking, portal rendering, ARIA attributes, and automatic focus return.

---

## Visual Design Engineering Guidelines (Emil Kowalski Style)

1. **Origin-Aware Entrances**: Popovers and menus must scale from the trigger origin (e.g., `transform-origin: top center` or dynamic alignment), never popping in from `scale(0)` or center of the screen.
2. **Spring Physics over Keyframes**: Use damped springs (`damping: 24, stiffness: 260`) for interactive elements. Keyframe animations feel robotic and cannot be interrupted.
3. **Tabular Numerals for Dynamic Data**: Always enforce `font-feature-settings: 'tnum'` (`font-mono` or `tabular-nums`) on rapidly updating metrics to prevent width oscillation.
4. **Haptic & Tactile Contrast**: Pair subtle borders (`border border-white/10`) with dark glass surfaces (`backdrop-blur-md`) rather than heavy drop shadows.
