import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive, type App } from 'vue';
import { createStore } from 'vuex';
import { createI18n } from 'vue-i18n';
import en from '../../i18n/messages/en.json';
import { EventsSortOrder } from '@/types/events';
import { SET_EVENTS_FILTERS, SET_EVENTS_ORDER } from '../../store/modules/events/actionTypes';
import FiltersBar from './FiltersBar.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;
const dispatch = vi.fn<(type: string, payload: Record<string, unknown>) => Promise<void>>();
const state = reactive({ order: EventsSortOrder.ByImpactScoreAsc });
const store = createStore({
  state,
  getters: {
    getProjectFilters: () => () => ({}),
    getProjectOrder: () => () => state.order,
    getProjectSearch: () => () => '',
  },
  actions: {
    [SET_EVENTS_ORDER](_context: unknown, payload: Record<string, unknown>) {
      return dispatch(SET_EVENTS_ORDER, payload);
    },
    [SET_EVENTS_FILTERS]() {},
  },
});

afterEach(() => {
  app?.unmount();
  host?.remove();
  dispatch.mockReset();
});

/**
 * Mount the filters bar with the real translations and the order from the store.
 * @returns The filters bar root
 */
function mount(): HTMLElement {
  host = document.createElement('div');
  document.body.append(host);
  app = createApp({ render: () => h(FiltersBar) });
  app.use(store);
  app.use(createI18n({ legacy: false,
    locale: 'en',
    messages: { en } }));
  app.config.globalProperties.$route = reactive({ params: { projectId: 'project-1' } });
  app.mount(host);

  return host;
}

function activeSortButtons(): string[] {
  const sortSection = host!.querySelectorAll('.filters-bar__section')[1];

  return [...sortSection.querySelectorAll('.filter-button--active')].map(button => button.textContent?.trim() ?? '');
}

describe('FiltersBar', () => {
  it('keeps the sort button of the order active in both directions', () => {
    state.order = EventsSortOrder.ByImpactScoreAsc;
    mount();
    expect(activeSortButtons()).toEqual(['By impact score']);

    app?.unmount();
    state.order = EventsSortOrder.ByImpactScoreDesc;
    mount();
    expect(activeSortButtons()).toEqual(['By impact score']);
  });

  it('switches to the opposite order from the direction control', async () => {
    state.order = EventsSortOrder.ByImpactScoreAsc;
    mount();
    const control = host!.querySelector<HTMLButtonElement>('.filters-bar__direction');

    expect(control?.dataset.direction).toBe('ascending');
    control?.click();
    await nextTick();
    expect(dispatch).toHaveBeenLastCalledWith(SET_EVENTS_ORDER, {
      projectId: 'project-1',
      order: EventsSortOrder.ByImpactScoreDesc,
      search: '',
    });
  });

  it('shows no direction control for a sort with one direction', () => {
    state.order = EventsSortOrder.ByDate;
    mount();

    expect(host!.querySelector('.filters-bar__direction')).toBeNull();
    expect(activeSortButtons()).toEqual(['By time']);
  });
});
