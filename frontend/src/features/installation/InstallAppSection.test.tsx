import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { simulateScreenWidth } from '../../test/screenWidth';
import { InstallAppSection } from './InstallAppSection';
import { listenForInstallPrompt } from './installPrompt';

const SAFARI_HELP = /En Safari, pulsa Compartir/;

function offerInstallation() {
  const prompt = vi.fn(() => Promise.resolve());
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
  act(() => {
    window.dispatchEvent(event);
  });
  return { prompt, event };
}

function useDevice(userAgent: string, maxTouchPoints: number) {
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints });
}

beforeAll(() => {
  listenForInstallPrompt();
});

beforeEach(() => {
  simulateScreenWidth(390);
});

afterEach(() => {
  act(() => {
    window.dispatchEvent(new Event('appinstalled'));
  });
  vi.unstubAllGlobals();
});

describe('InstallAppSection', () => {
  it('installs the app once when the browser allows it', async () => {
    const { prompt, event } = offerInstallation();
    render(<InstallAppSection />);

    await userEvent.click(screen.getByRole('button', { name: 'Añadir a la pantalla de inicio' }));

    expect(event.defaultPrevented).toBe(true);
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole('heading', { name: 'Instalar la app' })).toBeNull();
  });

  it('disappears when the app is installed from the browser menu', () => {
    offerInstallation();
    render(<InstallAppSection />);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(screen.queryByRole('heading', { name: 'Instalar la app' })).toBeNull();
  });

  it.each([
    { device: 'iPhone', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)', touchPoints: 5 },
    { device: 'iPad', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', touchPoints: 5 },
  ])('explains how to do it on an $device', ({ userAgent, touchPoints }) => {
    useDevice(userAgent, touchPoints);
    render(<InstallAppSection />);

    expect(screen.getByText(SAFARI_HELP)).toBeInTheDocument();
  });

  it.each([
    { device: 'a Mac', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)' },
    { device: 'Firefox', userAgent: 'Mozilla/5.0 (Windows NT 10.0) Firefox/150.0' },
  ])('says nothing on $device', ({ userAgent }) => {
    useDevice(userAgent, 0);
    const { container } = render(<InstallAppSection />);

    expect(container).toBeEmptyDOMElement();
  });
});
