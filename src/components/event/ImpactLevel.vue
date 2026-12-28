<template>
  <component
    :is="showLevel ? EventStatusLabel : 'span'"
    class="impact-level"
    :class="{ 'impact-level--labelled': showLevel }"
    :data-level="level"
    :role="showLevel ? undefined : 'img'"
    :aria-label="showLevel ? undefined : $t('projects.impactLevel.hint', { level: $t(levelKey) })"
    :title="$t('projects.impactLevel.hint', { level: $t(levelKey) })"
  >
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      <path :d="paths[level]" />
    </svg>
    <span v-if="showLevel">{{ $t(levelKey) }}</span>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import EventStatusLabel from './EventStatusLabel.vue';

const props = defineProps<{
  /** Stored impact score of the event group, from 0 to 1 */
  score: number;
  /** Show the level text in the event header */
  showLevel?: boolean;
}>();

/** Levels of the display scale; the lower bound of each level is inclusive */
const levelsByMinimumScore = [
  [0, 'Lowest'],
  [0.2, 'Low'],
  [0.4, 'Medium'],
  [0.6, 'High'],
  [0.8, 'Highest'],
] as const;

const level = computed(() => levelsByMinimumScore.findLast(([minimum]) => props.score >= minimum)?.[1] ?? 'Lowest');
const levelKey = computed(() => `projects.impactLevel.levels.${level.value}`);
const paths = {
  Lowest: 'M3 4l5 4 5-4 M3 9l5 4 5-4',
  Low: 'M3 6l5 4 5-4',
  Medium: 'M3 6h10 M3 10h10',
  High: 'M3 10l5-4 5 4',
  Highest: 'M3 7l5-4 5 4 M3 12l5-4 5 4',
};
</script>

<style scoped>
.impact-level {
  align-items: center;
  justify-content: center;

  &:not(.impact-level--labelled) {
    display: inline-flex;
    flex: 0 0 16px;
    width: 16px;
    height: 20px;
  }

  &.impact-level--labelled {
    display: inline-flex;
    gap: 4px;
    padding-inline: 7px;
    background-color: color-mix(in srgb, currentColor 12%, transparent);
    border-color: color-mix(in srgb, currentColor 45%, transparent);

    svg {
      width: 12px;
      height: 12px;
    }
  }

  svg {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &[data-level="Lowest"] { color: #8caadb; }
  &[data-level="Low"] { color: #73baf5; }
  &[data-level="Medium"] { color: #e7c275; }
  &[data-level="High"] { color: #ffa376; }
  &[data-level="Highest"] { color: #ff7978; }
}
</style>
