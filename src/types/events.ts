import type { User } from '@/types/user';
import type { ChartLine } from '@/types/chart';
import type { ReleaseCommit } from './release';
import type { EventAddons, AffectedUser, TaskManagerItem, Breadcrumb } from '@hawk.so/types';

/**
 * Event marks enum
 */
export enum EventMark {
  STARRED = 'STARRED',
  IGNORED = 'IGNORED',
  RESOLVED = 'RESOLVED'
}

/**
 * Available events sort orders
 */
export enum EventsSortOrder {
  /**
   * Sort by timestamp of the last event repetition
   */
  ByDate = 'BY_DATE',

  /**
   * Sort by events count
   */
  ByCount = 'BY_COUNT',

  /**
   * Sort by affected users count
   */
  ByAffectedUsers = 'BY_AFFECTED_USERS',

  /**
   * Sort by impact score, from the highest to the lowest
   */
  ByImpactScoreDesc = 'BY_IMPACT_SCORE_DESC',

  /**
   * Sort by impact score, from the lowest to the highest
   */
  ByImpactScoreAsc = 'BY_IMPACT_SCORE_ASC'
}

/**
 * Rows the event list shows
 */
export enum EventsListRows {
  /**
   * One row per day under its day heading
   */
  ByDay = 'byDay',

  /**
   * One row per event group across all days, without day headings
   */
  ByEventGroup = 'byEventGroup'
}

/**
 * One sort button of the event list
 */
export interface EventsSortOption {
  /**
   * Key of the button text under projects.filters.sortOptions
   */
  label: string;

  /**
   * Orders from the highest value to the lowest: the button selects the first one,
   * the direction control switches to the second one when it exists
   */
  orders: [EventsSortOrder] | [EventsSortOrder, EventsSortOrder];

  /**
   * Rows of the list in every order of the option
   */
  rows: EventsListRows;
}

/**
 * Sort options of the event list, in the order of the sort buttons
 */
export const EVENTS_SORT_OPTIONS: readonly EventsSortOption[] = [
  {
    label: 'byDate',
    orders: [EventsSortOrder.ByDate],
    rows: EventsListRows.ByDay,
  },
  {
    label: 'byCount',
    orders: [EventsSortOrder.ByCount],
    rows: EventsListRows.ByDay,
  },
  {
    label: 'byAffectedUsers',
    orders: [EventsSortOrder.ByAffectedUsers],
    rows: EventsListRows.ByDay,
  },
  {
    label: 'byImpactScore',
    orders: [EventsSortOrder.ByImpactScoreDesc, EventsSortOrder.ByImpactScoreAsc],
    rows: EventsListRows.ByEventGroup,
  },
];

/**
 * Sort option that serves an events sort order
 * @param order - events sorting order
 * @returns The option, or undefined for a value that is not an order
 */
export function eventsSortOptionOf(order: EventsSortOrder): EventsSortOption | undefined {
  return EVENTS_SORT_OPTIONS.find(({ orders }) => orders.includes(order));
}

/**
 * Possible events filters by event mark
 */
export interface EventsFilters {
  /**
   * Should events with resolved mark be included
   */
  resolved?: boolean;

  /**
   * Should events with starred mark be included
   */
  starred?: boolean;

  /**
   * Should events with ignored mark be included
   */
  ignored?: boolean;
}

/**
 * Interface representing Hawk Event format
 */
export interface HawkEvent {
  /**
   * Event id
   */
  id: string;

  /**
   * Impact score of the event group, from 0 to 1, or null until its first scoring
   */
  impactScore?: number | null;

  /**
   * Event catcher type
   */
  catcherType: string;

  /**
   * Event group hash
   */
  groupHash: string;

  /**
   * Event occurrence count
   */
  totalCount: number;

  /**
   * Users who visited this event
   */
  visitedBy: User[];

  /**
   * Event marks for current user
   */
  marks: {
    resolved: boolean;
    starred: boolean;
    ignored: boolean;
  };

  /**
   * Event payload
   */
  payload: HawkEventPayload;

  /**
   * Event repetitions
   */
  repetitions: HawkEvent[];

  /**
   * How many users catch this error
   */
  usersAffected: number;

  /**
   * Event assignee
   */
  assignee: User;

  /**
   * Unix timestamp of the event
   */
  timestamp: number;

  /**
   * Unix timestamp of the event first appearance
   */
  originalTimestamp: number;

  /**
   * Id of the original event
   */
  originalEventId: string;

  /**
   * Event chart data for a few days
   */
  chartData?: ChartLine[];

  /**
   * Event release
   */
  release?: HawkEventRelease;

  /**
   * Release of the original event, not the selected repetition.
   */
  firstSeenInRelease?: string | null;

  /**
   * Server-calculated flag for events first seen in the latest registered release.
   */
  isNew?: boolean;

  /**
   * Release in which the event stopped occurring.
   */
  resolvedInRelease?: string | null;

  /**
   * Release in which the resolved event occurred again.
   */
  regressionInRelease?: string | null;

  /**
   * Task Manager item linked to this event (e.g., GitHub Issue)
   */
  taskManagerItem?: TaskManagerItem;
}

/**
 * Events along with information about each for specific days
 */
export interface EventsWithDailyInfo {
  events: HawkEvent[];
  dailyInfo: HawkEventDailyInfo[];
}

/**
 * Interface representing Hawk daily event properties with event information
 */
export interface DailyEvent {
  id: string;
  groupingTimestamp: number;
  count: number;
  affectedUsers: number;
  event: HawkEvent;
}

/**
 * Interface that represents daily events with pointer to the event stored in the state
 */
export type DailyEventWithEventLinked = Omit<DailyEvent, 'event'> & {
  eventId: string;
};

/**
 * Interface representing a portion of daily events
 */
export interface DailyEventsPortion {

  /**
   * Pointer to the next portion of daily events, null if there are no more events
   */
  nextCursor: string | null;
  /**
   * List of daily events
   * Each event contains information about the event and its occurrence on a specific day
   */
  dailyEvents: DailyEvent[];
}

/**
 * Information about Event for specific day
 */
export interface HawkEventDailyInfo {
  /**
   * Event hash for grouping
   */
  readonly groupHash: string;

  /**
   * Event occurrence count
   */
  readonly count: number;

  /**
   * Event occurrence date midnight (used for grouping)
   */
  readonly groupingTimestamp: number;

  /**
   * Id of the event that would represent all events with same groupHash in this day
   */
  readonly event: HawkEvent;

  /**
   * Event affected users count, null for old events, when affected users count was not calculated
   */
  readonly affectedUsers: number | null;
}

/**
 * Hawk Event payload format
 */
export interface HawkEventPayload {
  /**
   * Event title
   */
  title: string;

  /**
   * Event stack array from the latest call to the earliest
   */
  backtrace: HawkEventBacktraceFrame[];

  /**
   * Additional data about GET request
   */
  get: Record<string, unknown>;

  /**
   * Additional data about POST request
   */
  post: Record<string, unknown>;

  /**
   * HTTP headers
   */
  headers: Record<string, unknown>;

  /**
   * Source code version identifier
   */
  release: string;

  /**
   * Current authenticated user
   */
  user: AffectedUser;

  /**
   * Any additional data of Event
   */
  context: Record<string, unknown>;

  /**
   * Custom data provided by project users
   */
  addons: EventAddons;

  /**
   * Event type: TypeError, ReferenceError etc.
   */
  type?: string;

  /**
   * Breadcrumbs - chronological trail of events before the error
   */
  breadcrumbs?: Breadcrumb[];
}

export interface HawkEventBacktraceFrame {
  /**
   * Source filepath
   */
  file: string;

  /**
   * Called line
   */
  line: number;

  /**
   * Called column
   */
  column: number;

  /**
   * Part of source code file near the called line
   */
  sourceCode: BacktraceSourceCode[] | null;

  /**
   * Function name extracted from current stack frame
   */
  function: string;

  /**
   * Function arguments extracted from current stack frame
   */
  arguments: string[];
}

export interface BacktraceSourceCode {
  /**
   * line's number
   */
  line: number;

  /**
   * line's content
   */
  content: string;
}

/**
 * Hawk Event release format
 */
export interface HawkEventRelease {
  /**
   * Release Name
   */
  releaseName: string;

  /**
   * Release Commits
   */
  commits: ReleaseCommit[];
}

/**
 * Daily evetns pagination cursor
 * It points to the first event of the next portion by current sort order
 */
export interface DailyEventsCursor {
  /**
   * Grouping timestamp of the daily event - it represents the day of the event
   */
  groupingTimestampBoundary: number;

  /**
   * Sort key boundary of the daily events portion - it depends on the current sort order
   * It could be timestamp, events count or affected users count
   */
  sortValueBoundary: number;

  /**
   * Stringified ObjectId of the daily event - it is used for dailyEvent timestamp ordering
   * Because ObjectId is based on the timestamp
   */
  idBoundary: string;
}
