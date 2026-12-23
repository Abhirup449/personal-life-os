/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { AnimatedNumber } from '../components/common/AnimatedNumber';

describe('AnimatedNumber component (animate skill)', () => {
  it('renders initial formatted value with tabular numbers', () => {
    render(<AnimatedNumber value={9450} />);
    const el = screen.getByText('9,450');
    expect(el).not.toBeNull();
    expect(el.className).toContain('tabular-nums');
    expect(el.className).toContain('font-mono');
  });

  it('applies custom formatter if provided', () => {
    render(
      <AnimatedNumber
        value={135}
        formatter={(n) => `${Math.round(n)} mins`}
      />
    );
    expect(screen.getByText('135 mins')).not.toBeNull();
  });

  it('respects prefers-reduced-motion', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    render(<AnimatedNumber value={480} />);
    expect(screen.getByText('480')).not.toBeNull();
  });
});
