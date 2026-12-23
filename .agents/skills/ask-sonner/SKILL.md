---
name: ask-sonner
description: Best practices, configuration recipes, headless patterns, and styling guidelines for Sonner toast notifications.
---

# Sonner Toast Implementation Guide

Created by Emil Kowalski, Sonner is the gold standard for toast notifications in modern web applications.

## Key Features & Architectural Advantages
- **Stackable Springs**: New toasts smoothly push older toasts down or collapse into a micro-deck.
- **Gesture Dismissal**: Native drag/swipe-to-dismiss with velocity calculation.
- **Theme Awareness**: Built-in support for light, dark, and custom design tokens (like Midnight Obsidian).
- **Unstyled Mode**: Full headless control using Tailwind classes.

## Quick Setup

```tsx
import { Toaster, toast } from 'sonner';

// 1. Mount Toaster once in App root:
export function App() {
  return (
    <>
      <MainContent />
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          className: 'bento-surface border border-obsidian-border bg-obsidian-surface text-content-high font-sans shadow-2xl rounded-2xl p-4',
        }}
      />
    </>
  );
}

// 2. Trigger rich toasts anywhere:
toast.success('Protocol Logged', {
  description: 'Deep Work session recorded: 120 minutes.',
  duration: 3500,
  action: {
    label: 'View Trends',
    onClick: () => navigateTo('analytics'),
  },
});
```

## Anti-Patterns to Avoid
1. **Never mount multiple `<Toaster />` components**: One single instance at the root application shell is sufficient.
2. **Never override pointer events**: Ensure the toaster container has `pointer-events: none` on its background wrapper and `pointer-events: auto` only on active toast cards.
3. **Keep messages concise**: A toast is an ambient status confirmation, not a data report. Limit text to a 1-line title and optional 1-line description.
