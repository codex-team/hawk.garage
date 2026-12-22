import { describe, expect, it } from 'vitest';
import { EVENT_FRAGMENT } from '../fragments';
import { QUERY_EVENT, QUERY_PROJECT_DAILY_EVENTS } from './queries';
import { QUERY_ALL_WORKSPACES_WITH_PROJECTS } from '../workspaces/queries';

const impactScoreSelection = /fragment EventImpactScore on Event \{\s*impactScore\s*}/;

describe('impact score selection', () => {
  it('event list and occurrence details read the impact score of the group', () => {
    for (const query of [QUERY_PROJECT_DAILY_EVENTS, QUERY_EVENT]) {
      expect(query).toContain('...EventImpactScore');
      expect(query).toMatch(impactScoreSelection);
    }
  });

  it('workspace bootstrap keeps its selection without the impact score', () => {
    expect(QUERY_ALL_WORKSPACES_WITH_PROJECTS).toContain('...Event');
    expect(QUERY_ALL_WORKSPACES_WITH_PROJECTS).not.toContain('impactScore');
    expect(EVENT_FRAGMENT).not.toMatch(impactScoreSelection);
  });
});
