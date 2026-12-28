import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, reactive, type App } from 'vue';
import { createStore } from 'vuex';
import { createI18n } from 'vue-i18n';
import en from '../../i18n/messages/en.json';
import type { HawkEvent } from '@/types/events';
import EventItem from './EventItem.vue';

vi.mock('./EventMark', () => ({ default: { render: () => h('span') } }));
vi.mock('../utils/EntityImage', () => ({ default: { render: () => h('span') } }));
vi.mock('./EventBadge.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../event/EventReleaseStatus.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../utils/UiButton.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../forms/UiCheckbox.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('@/utils/filters', () => ({ prettyTime: (timestamp: number) => String(timestamp) }));
vi.mock('@/components/utils/events/subscriptionExpiry', () => ({ isEventAfterSubscriptionExpiry: () => false }));

const store = createStore({
  state: {
    user: { data: { id: 'user-1' } },
  },
  getters: {
    getProjectById: () => () => ({ id: 'project-1' }),
    getWorkspaceByProjectId: () => () => ({ id: 'workspace-1',
      isBlocked: false,
      lastChargeDate: null }),
  },
});

let app: App | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  app?.unmount();
  host?.remove();
});

function groupEvent(impactScore?: number): HawkEvent {
  return {
    id: 'event-1',
    originalEventId: 'event-1',
    catcherType: 'errors',
    groupHash: 'group-1',
    totalCount: 1,
    visitedBy: [],
    marks: {},
    timestamp: 0,
    payload: { title: 'Title' },
    usersAffected: 1,
    ...(impactScore === undefined ? {} : { impactScore }),
  } as HawkEvent;
}

/**
 * Mount an event row of the group.
 * @param event - event shown by the row
 * @returns The row root
 */
function mount(event: HawkEvent): HTMLElement {
  host = document.createElement('div');
  document.body.append(host);
  app = createApp({
    render: () => h(EventItem, {
      event,
      lastOccurrenceTimestamp: 0,
      count: 1,
      affectedUsersCount: 1,
    }),
  });
  app.use(store);
  app.use(createI18n({ legacy: false,
    locale: 'en',
    messages: { en } }));
  app.config.globalProperties.$route = reactive({ params: { projectId: 'project-1' } });
  app.mount(host);

  return host;
}

describe('EventItem', () => {
  /* eslint-disable @typescript-eslint/no-magic-numbers -- 0 is a stored score that must still show its level. */
  it.each([0, 0.42])('shows the impact level for a group with the score %s', (score) => {
    expect(mount(groupEvent(score)).querySelector('.impact-level')).not.toBeNull();
  });
  /* eslint-enable @typescript-eslint/no-magic-numbers */

  it('shows no impact level for a group without a score', () => {
    expect(mount(groupEvent()).querySelector('.impact-level')).toBeNull();
  });
});
