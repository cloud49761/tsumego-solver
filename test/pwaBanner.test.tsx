import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { shouldReplacePwaBanner } from '../src/utils/pwa';

describe('PwaInstallBanner', () => {
  it('keeps update-ready banners ahead of generic install prompts', () => {
    expect(shouldReplacePwaBanner(null, 'install')).toBe(true);
    expect(shouldReplacePwaBanner('offline-ready', 'install')).toBe(true);
    expect(shouldReplacePwaBanner('update-ready', 'install')).toBe(false);
    expect(shouldReplacePwaBanner('update-ready', 'offline-ready')).toBe(false);
    expect(shouldReplacePwaBanner('install', 'update-ready')).toBe(true);
  });

  it('never shows the offline-ready notice', () => {
    // Finishing the precache still happens (and offline still works); the
    // banner just does not announce it. The card sat at the foot of the
    // board reserving board height until dismissed.
    const source = readFileSync('src/components/PwaInstallBanner.tsx', 'utf8');

    expect(source).not.toContain('PWA_OFFLINE_READY_EVENT');
    expect(source).not.toContain("{ type: 'offline-ready' }");
    expect(source).not.toContain('Offline ready');
  });
});
