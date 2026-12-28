<template>
  <EventStatusLabel
    v-if="status"
    class="event-release-status"
    :class="`event-release-status--${status}`"
    :title="tooltip"
  >
    {{ $t(`event.releaseStatus.${status}`) }}
  </EventStatusLabel>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import type { HawkEvent } from '@/types/events';
import { isMeaningfulRelease } from '@/utils';
import EventStatusLabel from './EventStatusLabel.vue';

type EventReleaseState = Pick<HawkEvent, 'firstSeenInRelease' | 'resolvedInRelease' | 'regressionInRelease' | 'isNew'>;

export default defineComponent({
  name: 'EventReleaseStatus',
  components: { EventStatusLabel },
  props: {
    event: {
      type: Object as PropType<EventReleaseState>,
      required: true,
    },
  },
  computed: {
    /**
     * A regression supersedes the previous resolution; release names are opaque.
     */
    status(): 'firstSeen' | 'resolved' | 'regression' | null {
      if (isMeaningfulRelease(this.event.regressionInRelease)) {
        return 'regression';
      }

      if (isMeaningfulRelease(this.event.resolvedInRelease)) {
        return 'resolved';
      }

      if (this.event.isNew === true && isMeaningfulRelease(this.event.firstSeenInRelease)) {
        return 'firstSeen';
      }

      return null;
    },
    /**
     * Explain the status and its release without expanding the visible badge.
     */
    tooltip(): string {
      switch (this.status) {
        case 'firstSeen':
          return this.$t('event.releaseStatusTooltip.firstSeen', { release: this.event.firstSeenInRelease });
        case 'resolved':
          return this.$t('event.releaseStatusTooltip.resolved', { release: this.event.resolvedInRelease });
        case 'regression':
          return this.$t('event.releaseStatusTooltip.regression', { release: this.event.regressionInRelease });
        default:
          return '';
      }
    },
  },
});
</script>

<style scoped>
.event-release-status {
  &--firstSeen {
    color: var(--color-text-highlighted);
  }

  &--resolved {
    color: var(--color-indicator-positive);
  }

  &--regression {
    color: var(--color-indicator-warning);
  }
}
</style>
