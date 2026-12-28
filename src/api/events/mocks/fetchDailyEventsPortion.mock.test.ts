import { describe, expect, it } from 'vitest';
import { DEMO_PROJECT_ID } from '@/api/mock-db/workspaces';
import { EventsSortOrder } from '@/types/events';
import mockFetchDailyEventsPortion from './fetchDailyEventsPortion.mock';

/**
 * Impact scores of the demo groups in the order the demo list shows them
 * @param sort - impact score order
 */
function listedScores(sort: EventsSortOrder): number[] {
  return mockFetchDailyEventsPortion(DEMO_PROJECT_ID, null, sort)
    .dailyEvents
    .map(({ event }) => event.impactScore)
    .filter((score): score is number => score != null);
}

describe('demo impact score order', () => {
  it('lists the groups from the highest impact score first', () => {
    const scores = listedScores(EventsSortOrder.ByImpactScoreDesc);

    expect(scores.length).toBeGreaterThan(1);
    expect(scores).toEqual([...scores].sort((first, second) => second - first));
  });

  it('lists the groups from the lowest impact score first', () => {
    const scores = listedScores(EventsSortOrder.ByImpactScoreAsc);

    expect(scores).toEqual([...scores].sort((first, second) => first - second));
  });
});
