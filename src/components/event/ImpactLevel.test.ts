import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, type App } from 'vue';
import { createI18n } from 'vue-i18n';
import en from '../../i18n/messages/en.json';
import ImpactLevel from './ImpactLevel.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  app?.unmount();
  host?.remove();
});

/**
 * Mount the impact level label with the real translations.
 * @param score - stored score of the event group
 * @param showLevel - whether the event header displays the level text
 * @returns the rendered label
 */
function mount(score: number, showLevel = false): HTMLElement | null {
  host = document.createElement('div');
  document.body.append(host);
  app = createApp({ render: () => h(ImpactLevel, {
    score,
    showLevel,
  }) });
  app.use(createI18n({ legacy: false,
    locale: 'en',
    messages: { en } }));
  app.mount(host);

  return host.querySelector('.impact-level');
}

describe('ImpactLevel', () => {
  /* eslint-disable @typescript-eslint/no-magic-numbers -- These values are the display thresholds under test. */
  it.each([
    [0, 'Lowest'],
    [0.19, 'Lowest'],
    [0.2, 'Low'],
    [0.39, 'Low'],
    [0.4, 'Medium'],
    [0.59, 'Medium'],
    [0.6, 'High'],
    [0.79, 'High'],
    [0.8, 'Highest'],
    [1, 'Highest'],
  /* eslint-enable @typescript-eslint/no-magic-numbers */
  ])('shows %s as %s impact level', (score, level) => {
    const label = mount(score, true);

    expect(label?.textContent?.trim()).toBe(level);
    expect(label?.getAttribute('data-level')).toBe(level);
    expect(label?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(label?.getAttribute('title')).toBe(`${level} impact level`);
  });

  it('keeps the icon-only indicator in lists', () => {
    const indicator = mount(0);

    expect(indicator?.getAttribute('aria-label')).toBe('Lowest impact level');
    expect(indicator?.querySelector('svg')).not.toBeNull();
    expect(indicator?.textContent?.trim()).toBe('');
  });
});
