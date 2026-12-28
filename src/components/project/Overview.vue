<template>
  <div class="project-overview">
    <div
      v-if="project"
      v-infinite-scroll="() => loadMoreEvents(false)"
      :infinite-scroll-disabled="false"
      infinite-scroll-distance="500"
      class="project-overview__content"
    >
      <ProjectChart
        :project-id="projectId"
      />
      <FiltersBar
        @state-changed="reloadDailyEvents"
      />
      <!-- TODO: Add placeholder if there is no filtered events -->
      <div class="project-overview__events">
        <BlockedWorkspaceBanner
          v-if="isWorkspaceBlocked"
          :workspace-name="workspace.name"
          :workspace-id="workspace.id"
        />
        <EventsList
          ref="eventsList"
          :rows="rows"
        />
      </div>
    </div>
    <router-view />
  </div>
</template>

<script>
import EventsList from './EventsList.vue';
import FiltersBar from './FiltersBar';
import BlockedWorkspaceBanner from '../utils/BlockedWorkspaceBanner.vue';
import { EventsListRows, eventsSortOptionOf } from '@/types/events';
import ProjectChart from './ProjectChart.vue';

export default {
  name: 'ProjectOverview',
  components: {
    FiltersBar,
    EventsList,
    ProjectChart,
    BlockedWorkspaceBanner,
  },
  data() {
    return {
    };
  },
  computed: {
    /**
     * Rows of the event list in the current sort order
     *
     * @returns {EventsListRows}
     */
    rows() {
      return eventsSortOptionOf(this.$store.getters.getProjectOrder(this.projectId))?.rows || EventsListRows.ByDay;
    },

    /**
     * Returns project id from the route
     *
     * @returns {string}
     */
    projectId() {
      return this.$route.params.projectId;
    },

    /**
     * Current viewed project
     *
     * @returns {Project}
     */
    project() {
      const project = this.$store.getters.getProjectById(this.projectId);

      return project;
    },

    /**
     * Current workspace
     */
    workspace() {
      if (!this.project) {
        return null;
      }

      return this.$store.getters.getWorkspaceById(this.project.workspaceId);
    },

    /**
     * Check if workspace is blocked
     */
    isWorkspaceBlocked() {
      return this.workspace?.isBlocked;
    },
  },
  watch: {
    /**
     * Refresh list when route gets a new reload token
     *
     * @param newValue
     * @param oldValue
     */
    '$route.query.reload'(newValue, oldValue) {
      if (newValue && newValue !== oldValue) {
        this.reloadDailyEvents();
      }
    },
  },

  /**
   * Vue created hook
   * Used to fetch events on component creation
   */
  async created() {
    /**
     * @todo handle 404 error
     */
    // try {

    // } catch (error) {
    //   if (error instanceof NotFoundError) {
    //     notifier.show({
    //       message: this.$t('projects.notFound'),
    //       style: 'error',
    //       time: 5000,
    //     });

    //     /**
    //      * @todo Make 404 page and Redirect to it
    //      */
    //     this.$router.push('/');

    //     return;
    //   }

    //   /**
    //    * In case of not-404 error, throw it down
    //    */
    //   throw error;
    // }
  },

  /**
   * Clear search query when component is unmounted
   */
  unmounted() {
    this.$store.commit('SET_PROJECT_SEARCH', {
      projectId: this.projectId,
      search: '',
    });
  },

  methods: {
    /**
     * Load older events to the list
     *
     * @param overwrite - determine whenever we need to overwrite this.dailyEvents
     */
    async loadMoreEvents(overwrite) {
      if (this.$refs.eventsList && this.$refs.eventsList.loadMoreEvents) {
        this.$refs.eventsList.loadMoreEvents(overwrite);
      }
    },

    async reloadDailyEvents() {
      if (this.$refs.eventsList && this.$refs.eventsList.reloadDailyEvents) {
        this.$refs.eventsList.reloadDailyEvents();
      }
    },
  },
};
</script>

<style>
  @import '../../styles/custom-properties.css';

.project-overview {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;

  &__content {
    align-self: stretch;
    overflow-y: auto;
    @mixin hide-scrollbar;
  }

  &__events {
    display: flex;
    flex-direction: column;
    padding: 0 var(--layout-padding-inline) 15px;
  }

  &__events-by-date {
    margin-top: 25px;
  }

  &__date {
    margin-bottom: 20px;
    margin-left: 11px;
    color: var(--color-text-second);
    font-size: 14px;
  }

  &__event {
    cursor: pointer;
  }

  &__load-more {
    height: 46px;
    margin-top: 50px;
    padding: 13px 11px 13px 15px;
    font-weight: 500;
    line-height: 20px;
    background-color: var(--color-bg-main);
    border-radius: 9px;
    cursor: pointer;
  }

  &__no-events-placeholder {
    color: var(--color-text-second);
    font-size: 14px;
    letter-spacing: 0;
  }

  &__divider {
    width: 68px;
    height: 3px;
    margin: 40px 0 20px;
    background: var(--color-text-second);
    border-radius: 2px;
  }
}

</style>
