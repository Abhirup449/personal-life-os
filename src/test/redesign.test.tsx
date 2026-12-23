/**
 * @vitest-environment jsdom
 */
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within, cleanup } from '@testing-library/react';
import React from 'react';
import App from '../App';
import { StorageService } from '../lib/storage/storage';

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  (globalThis as any).ResizeObserver = ResizeObserverMock;
  window.scrollTo = vi.fn();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  window.location.hash = '#/overview';
  StorageService.resetToSample();
});

describe('Kinetic Tactile Redesign UI & Navigation Suite', () => {
  it('renders the redesigned Personal Life OS shell and Overview Executive Telemetry hero', () => {
    render(<App />);
    expect(screen.getByText('Personal Life OS')).toBeInTheDocument();
    expect(screen.getByText('Executive Telemetry')).toBeInTheDocument();
    expect(screen.getByText('SYSTEM NOMINAL')).toBeInTheDocument();
    expect(screen.getByText('NDT Study Progress')).toBeInTheDocument();
  });

  it('switches modules cleanly via sidebar navigation across core sections', () => {
    render(<App />);
    const nav = screen.getByLabelText('Primary module navigation');

    fireEvent.click(within(nav).getByRole('button', { name: /Study Tracker/i }));
    expect(screen.getByText(/NDT Certification & Study/i)).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: /Fitness/i }));
    expect(screen.getByText(/Fitness & Performance/i)).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: /Reading Library/i }));
    expect(screen.getByText(/Intellectual Diet/i)).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: /Settings & Backup/i }));
    expect(screen.getByText(/Settings & Local Vault/i)).toBeInTheDocument();
  });

  it('opens Command Palette with Cmd+K and finds study topics', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    const searchInput = screen.getByPlaceholderText(/Search knowledge, NDT topics/i);
    expect(searchInput).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'CP 189' } });
    expect(screen.getByText(/\[A\] CP 189/i)).toBeInTheDocument();
  });

  it('toggles surface polarity between Dark Precision and Swiss Light in Settings', async () => {
    render(<App />);
    const nav = screen.getByLabelText('Primary module navigation');
    fireEvent.click(within(nav).getByRole('button', { name: /Settings & Backup/i }));

    fireEvent.click(screen.getByRole('button', { name: /Swiss Light/i }));
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    fireEvent.click(screen.getByRole('button', { name: /Dark Precision/i }));
    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });
  });

  it('respects prefers-reduced-motion cleanly during tab navigation', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const startVtMock = vi.fn();
    (document as any).startViewTransition = startVtMock;

    render(<App />);
    const nav = screen.getByLabelText('Primary module navigation');
    fireEvent.click(within(nav).getByRole('button', { name: /^Analytics$/i }));
    expect(screen.getByText(/Systems Analytics/i)).toBeInTheDocument();
    expect(startVtMock).not.toHaveBeenCalled();
  });
});
