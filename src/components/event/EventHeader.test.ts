import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, h, reactive, type App } from 'vue';
import { createStore } from 'vuex';
import { createI18n } from 'vue-i18n';
import en from '../../i18n/messages/en.json';
import type { HawkEvent } from '@/types/events';
import EventHeader from './EventHeader.vue';

vi.mock('../utils/TabBar.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../utils/ViewedBy.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../utils/UiButton.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../utils/Filepath.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../utils/AssigneeBar.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../utils/EntityImage.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../project/ProjectBadge.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('./EventActionsMenu.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('../modals/AiSuggestionDialog.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('./EventReleaseStatus.vue', () => ({ default: { render: () => h('span') } }));
vi.mock('@codexteam/ui/vue', () => ({
  Button: { render: () => h('button') },
  usePopover: () => ({ showPopover: vi.fn(),
    hide: vi.fn() }),
}));
vi.mock('../../mixins/projectBadges', () => ({ projectBadges: {} }));
vi.mock('@/utils/filters', () => ({ prettyFullDate: () => '',
  trimString: (value: string) => value }));

const store = createStore({
  state: {},
  getters: {
    getProjectById: () => () => ({ id: 'project-1' }),
    getWorkspaceByProjectId: () => () => null,
    isCurrentUserAdmin: () => () => false,
  },
});

const RouterLink = defineComponent({
  name: 'RouterLink',
  props: {
    to: { type: String,
      default: '' },
  },
  setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()),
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
    marks: {},
    visitedBy: [],
    timestamp: 0,
    payload: { title: 'Title',
      type: 'TypeError' },
    ...(impactScore === undefined ? {} : { impactScore }),
  } as HawkEvent;
}

/**
 * Mount the header of the occurrence page.
 * @param event - occurrence shown by the page
 * @returns The header root
 */
function mount(event: HawkEvent): HTMLElement {
  host = document.createElement('div');
  document.body.append(host);
  app = createApp({ render: () => h(EventHeader, { event }) });
  app.component('RouterLink', RouterLink);
  app.use(store);
  app.use(createI18n({ legacy: false,
    locale: 'en',
    messages: { en } }));
  app.config.globalProperties.$route = reactive({ name: 'event-overview',
    params: { projectId: 'project-1',
      eventId: 'event-1' } });
  app.mount(host);

  return host;
}

describe('EventHeader', () => {
  /* eslint-disable @typescript-eslint/no-magic-numbers -- 0 is a stored score that must still show its level. */
  it.each([0, 0.42])('shows the impact level for a group with the score %s', (score) => {
    expect(mount(groupEvent(score)).querySelector('.impact-level')).not.toBeNull();
  });
  /* eslint-enable @typescript-eslint/no-magic-numbers */

  it('shows no impact level for a group without a score', () => {
    expect(mount(groupEvent()).querySelector('.impact-level')).toBeNull();
  });
});
