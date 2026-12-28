import { getDemoEventsByProjectId } from './events';
import { DEMO_PROJECT_ID, DEMO_SECOND_PROJECT_ID } from './workspaces';

/**
 * Preview scenarios, not an impact algorithm: one score per event group
 */
const scores = new Map<string, number>();

for (const project of [DEMO_PROJECT_ID, DEMO_SECOND_PROJECT_ID]) {
  const groups = getDemoEventsByProjectId(project);

  groups.forEach((group, i) => scores.set(group.originalEventId, [0.52, 0.28, 0.68, 0.08, 0.86, 0.43][i % 6]));
  if (groups.length) {
    const oldest = groups.reduce((first, second) => first.timestamp < second.timestamp ? first : second);

    scores.set(oldest.originalEventId, 1);
  }
}

/**
 * Impact score of an event group in the demo workspace
 * @param originalEventId - id of the original event
 * @returns Impact score as the API returns it, null for a group without a score
 */
export function demoImpactScore(originalEventId: string): number | null {
  const score = scores.get(originalEventId);

  return score === undefined ? null : score;
}
