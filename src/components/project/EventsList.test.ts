import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, nextTick, reactive, type App, type PropType } from 'vue';
import { createStore } from 'vuex';
import { createI18n } from 'vue-i18n';
import en from '../../i18n/messages/en.json';
import { EventsListRows, EventsSortOrder, type HawkEvent } from '@/types/events';
import { FETCH_PROJECT_OVERVIEW } from '../../store/modules/events/actionTypes';
import EventsList from './EventsList.vue';

vi.mock('./EventItem', async () => {
  const { defineComponent, h } = await import('vue');

  return {
    default: defineComponent({
      name: 'EventItem',
      props: {
        event: { type: Object as PropType<HawkEvent>,
          required: true },
        count: { type: Number,
          default: 0 },
        affectedUsersCount: { type: Number,
          default: 0 },
      },
      setup: props => () => h('div', {
        class: 'event-item-stub',
        'data-event-id': props.event.id,
        'data-count': props.count,
        'data-affected': props.affectedUsersCount,
      }),
    }),
  };
});
vi.mock('./EventItemSkeleton', async () => ({ default: (await import('vue')).defineComponent({ setup: () => () => h('div', { class: 'skeleton-stub' }) }) }));
vi.mock('./bulk/BulkActionsBar.vue', async () => ({ default: (await import('vue')).defineComponent({ setup: () => () => h('div') }) }));
vi.mock('../forms/SearchField', async () => {
  const { defineComponent, h } = await import('vue');

  return {
    default: defineComponent({
      props: ['modelValue'],
      emits: ['update:modelValue'],
      setup: () => () => h('div'),
    }),
  };
});
vi.mock('../utils/UiSelect.vue', async () => {
  const { defineComponent, h } = await import('vue');

  return {
    default: defineComponent({
      props: ['modelValue'],
      emits: ['update:modelValue'],
      setup: () => () => h('div'),
    }),
  };
});
vi.mock('../utils/EmptyState.vue', async () => ({ default: (await import('vue')).defineComponent({ setup: () => () => h('div') }) }));
vi.mock('../event/AssigneesList', async () => ({ default: (await import('vue')).defineComponent({ setup: () => () => h('div') }) }));
vi.mock('@/utils', async importOriginal => ({
  ...await importOriginal<Record<string, unknown>>(),
  debounce: (fn: () => void) => fn,
}));
vi.mock('@/utils/filters', () => ({ prettyDate: (day: number) => `day ${day}` }));

type Row = { eventId: string;
  count: number;
  affectedUsers: number;
  groupingTimestamp: number;
  event?: HawkEvent; };

const SECONDS_IN_DAY = 86400;

type Portion = { dailyEventsWithEventsLinked: Row[];
  nextCursor: string | null; };

const state = reactive({ order: EventsSortOrder.ByImpactScoreDesc,
  events: {} as Record<string, HawkEvent> });
const dispatch = vi.fn<(payload: Record<string, unknown>) => Promise<Portion>>();

const store = createStore({
  state,
  getters: {
    getProjectOrder: (s: typeof state) => () => s.order,
    getProjectFilters: () => () => ({}),
    getProjectSearch: () => () => '',
    getProjectEventById: (s: typeof state) => (_projectId: string, eventId: string) => s.events[eventId],
    getWorkspaceByProjectId: () => () => null,
  },
  actions: {
    [FETCH_PROJECT_OVERVIEW](_context: unknown, payload: Record<string, unknown>) {
      return dispatch(payload);
    },
  },
  mutations: { SET_PROJECT_SEARCH() {} },
});

let app: App | undefined;
let host: HTMLDivElement | undefined;
let list: {
  reloadDailyEvents: () => void;
  loadMoreEvents: (overwrite: boolean) => Promise<void>;
  isLoading: boolean;
} | null = null;

afterEach(() => {
  app?.unmount();
  host?.remove();
  dispatch.mockReset();
  state.events = {};
  state.order = EventsSortOrder.ByImpactScoreDesc;
});

function rows(ids: string[], nextCursor: string | null, day = SECONDS_IN_DAY): Portion {
  return {
    nextCursor,
    dailyEventsWithEventsLinked: ids.map((id, index) => {
      state.events[id] = { id,
        originalEventId: `original-${id}` } as HawkEvent;

      return {
        eventId: id,
        count: ids.length + index,
        affectedUsers: index + 1,
        groupingTimestamp: day + index * SECONDS_IN_DAY,
      };
    }),
  };
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise,
    resolve,
    reject };
}

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
};

async function flush(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 0));
  await nextTick();
}

async function mount(listRows: EventsListRows = EventsListRows.ByDay): Promise<void> {
  host = document.createElement('div');
  document.body.append(host);
  app = createApp({ render: () => h(EventsList, {
    ref: (instance) => {
      list = instance as typeof list;
    },
    rows: listRows,
  }) });
  app.use(store);
  app.use(createI18n({ legacy: false,
    locale: 'en',
    messages: { en } }));
  app.config.globalProperties.$route = reactive({ params: { projectId: 'project-1' },
    query: {} });
  app.directive('click-outside', {});
  app.mount(host);
  await flush();
}

function renderedIds(): (string | undefined)[] {
  return [...host!.querySelectorAll<HTMLElement>('.event-item-stub')].map(item => item.dataset.eventId);
}

describe('EventsList', () => {
  it('shows one row per event group with group totals', async () => {
    const page = deferred<Portion>();

    dispatch.mockReturnValueOnce(page.promise);
    await mount(EventsListRows.ByEventGroup);
    page.resolve(rows(['a', 'b'], 'next'));

    await flush();

    const items = host!.querySelectorAll<HTMLElement>('.event-item-stub');

    expect(host!.querySelectorAll('.events-list__date')).toHaveLength(0);
    expect(renderedIds()).toEqual(['a', 'b']);
    expect(items[1]?.dataset).toMatchObject({ count: '3',
      affected: '2' });
  });

  it('shows one row per day under its day heading', async () => {
    dispatch.mockReturnValueOnce(Promise.resolve(rows(['a', 'b'], null)));
    await mount();

    expect(host!.querySelectorAll('.events-list__date')).toHaveLength(2);
    expect(renderedIds()).toEqual(['a', 'b']);
  });

  it('starts the new order from a null cursor and drops the superseded response', async () => {
    const high = deferred<Portion>();
    const low = deferred<Portion>();

    dispatch.mockReturnValueOnce(high.promise).mockReturnValueOnce(low.promise);
    await mount(EventsListRows.ByEventGroup);
    expect(dispatch.mock.calls[0][0]).toMatchObject({ projectId: 'project-1',
      nextCursor: null });

    state.order = EventsSortOrder.ByImpactScoreAsc;
    list!.reloadDailyEvents();
    expect(dispatch).toHaveBeenCalledTimes(2);
    expect(dispatch.mock.calls[1][0]).toMatchObject({ projectId: 'project-1',
      nextCursor: null });

    low.resolve(rows(['low-1', 'low-2'], 'cursor-low'));
    await flush();
    expect(renderedIds()).toEqual(['low-1', 'low-2']);

    high.resolve(rows(['high-1', 'high-2', 'high-3'], 'cursor-high'));
    await flush();
    expect(renderedIds()).toEqual(['low-1', 'low-2']);

    dispatch.mockReturnValueOnce(Promise.resolve(rows(['low-3'], null)));
    void list!.loadMoreEvents(false);
    await flush();
    expect(dispatch.mock.calls[2][0]).toMatchObject({ nextCursor: 'cursor-low' });
    expect(renderedIds()).toEqual(['low-1', 'low-2', 'low-3']);
  });

  it('drops the failure of a superseded request', async () => {
    const first = deferred<Portion>();
    const supersededRequest = deferred<Portion>();
    const current = deferred<Portion>();

    dispatch.mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(supersededRequest.promise)
      .mockReturnValueOnce(current.promise);
    await mount();
    const superseded = list!.loadMoreEvents(true);

    list!.reloadDailyEvents();

    supersededRequest.reject(new Error('request aborted'));
    await expect(superseded).resolves.toBeUndefined();

    current.resolve(rows(['current-1'], null));
    await flush();

    expect(renderedIds()).toEqual(['current-1']);
  });

  it('keeps loading when a superseded response arrives before the current one', async () => {
    const stale = deferred<Portion>();
    const current = deferred<Portion>();

    dispatch.mockReturnValueOnce(stale.promise).mockReturnValueOnce(current.promise);
    await mount();
    void list!.loadMoreEvents(true);

    stale.resolve(rows(['stale-1'], 'cursor-stale'));
    await flush();
    expect(renderedIds()).toEqual([]);
    expect(list!.isLoading).toBe(true);
    void list!.loadMoreEvents(false);
    expect(dispatch).toHaveBeenCalledTimes(2);

    current.resolve(rows(['current-1'], null));
    await flush();
    expect(renderedIds()).toEqual(['current-1']);
    expect(list!.isLoading).toBe(false);
  });

  it('does not request a next page while one is pending', async () => {
    const first = deferred<Portion>();

    dispatch.mockReturnValueOnce(first.promise);
    await mount();
    void list!.loadMoreEvents(false);
    void list!.loadMoreEvents(false);

    expect(dispatch).toHaveBeenCalledTimes(1);

    first.resolve(rows(['a'], 'next'));
    await flush();
    expect(renderedIds()).toEqual(['a']);
  });
});
