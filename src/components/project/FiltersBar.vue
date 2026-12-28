<template>
  <div class="filters-bar">
    <div class="filters-bar__section">
      <div class="filters-bar__name">
        <Icon
          symbol="filter"
          class="filters-bar__filter-icon"
        />
      </div>
      <FlatButton
        v-for="(value, key) in filtersOptions"
        :key="key"
        :content="$t(`projects.filters.filtersOptions.${key}`)"
        :active="key === selectedFilter"
        small
        class="filters-bar__button"
        @click="selectFilter(key)"
      />
    </div>
    <div class="filters-bar__section">
      <button
        v-if="oppositeOrder"
        type="button"
        class="filters-bar__direction"
        :data-direction="direction"
        :title="directionHint"
        :aria-label="directionHint"
        @click="selectOrder(oppositeOrder)"
      >
        <Icon
          symbol="sort"
          class="filters-bar__sort-icon"
        />
      </button>
      <div
        v-else
        class="filters-bar__name"
      >
        <Icon
          symbol="sort"
          class="filters-bar__sort-icon"
        />
      </div>
      <FlatButton
        v-for="option in sortOptions"
        :key="option.label"
        :content="$t(`projects.filters.sortOptions.${option.label}`)"
        :active="option === sortOption"
        class="filters-bar__button"
        small
        @click="selectOrder(option.orders[0])"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import FlatButton from '../utils/FilterButton.vue';
import Icon from '../utils/Icon.vue';
import { EventsFilters, EventsSortOrder, EVENTS_SORT_OPTIONS, eventsSortOptionOf, type EventsSortOption } from '../../types/events';
import { SET_EVENTS_FILTERS, SET_EVENTS_ORDER } from '../../store/modules/events/actionTypes';

interface FiltersBarData {
  /**
   * Each property contains events filters combination to fit the condition
   */
  filtersOptions: {
    all: EventsFilters;
    starred: EventsFilters;
    resolved: EventsFilters;
    unresolved: EventsFilters;
    ignored: EventsFilters;
  };
  selectedOrder: EventsSortOrder;
  isLoading: boolean;
}

export default defineComponent({
  name: 'FiltersBar',
  components: {
    Icon,
    FlatButton,
  },
  data(): FiltersBarData {
    return {
      /**
       * Available filter options
       */
      filtersOptions: {
        all: {},
        starred: {
          starred: true,
        },
        resolved: {
          resolved: true,
        },
        unresolved: {
          resolved: false,
        },
        ignored: {
          ignored: true,
        },
      },
      selectedOrder: EventsSortOrder.ByDate,
      isLoading: false,
    };
  },
  computed: {
    /**
     * Get events filters from VueX store
     */
    filters(): EventsFilters {
      return this.$store.getters.getProjectFilters(this.projectId);
    },
    /**
     * Get events sorting order from VueX store
     */
    order(): EventsSortOrder {
      return this.$store.getters.getProjectOrder(this.projectId);
    },
    /**
     * Sort buttons of the event list
     */
    sortOptions(): readonly EventsSortOption[] {
      return EVENTS_SORT_OPTIONS;
    },
    /**
     * Sort option of the current order; undefined for a value that is not an order
     */
    sortOption(): EventsSortOption | undefined {
      return eventsSortOptionOf(this.order);
    },
    /**
     * The same sort in the opposite direction; absent when the sort has one direction only
     */
    oppositeOrder(): EventsSortOrder | undefined {
      return this.sortOption?.orders.find(order => order !== this.order);
    },
    /**
     * Direction of the current order: the highest value first or the lowest first
     */
    direction(): 'descending' | 'ascending' {
      return this.sortOption?.orders[0] === this.order ? 'descending' : 'ascending';
    },
    /**
     * Hint of the direction control
     */
    directionHint(): string {
      const key = this.direction === 'descending' ? 'switchToAscending' : 'switchToDescending';

      return this.$t(`projects.filters.sortDirection.${key}`);
    },
    /**
     * Get key for selected filters
     */
    selectedFilter(): keyof FiltersBarData['filtersOptions'] {
      let filter = 'all';

      Object.entries(this.filtersOptions).some(([key, filters]) => {
        const isLengthsEqual = Object.values(filters).length === Object.values(this.filters).length;

        const isEqual = isLengthsEqual && Object
          .entries(filters)
          .reduce((acc, [mark, value]) => {
            return acc && this.filters[mark] === value;
          }, true);

        if (isEqual) {
          filter = key;

          return true;
        }

        return false;
      });

      return filter as keyof FiltersBarData['filtersOptions'];
    },
    /**
     * Get project id from URL parameters
     */
    projectId(): string {
      return this.$route.params.projectId;
    },
  },
  methods: {
    /**
     * Set new events filters
     *
     * @param {string} key - filters key
     */
    selectFilter(key: string): void {
      if (key === this.selectedFilter) {
        return;
      }

      const filters = this.filtersOptions[key];

      this.handleFiltersChange(filters);

      this.$emit('state-changed');
    },

    /**
     * Set new events sorting order
     *
     * @param {EventsSortOrder} key - sorting order key
     */
    selectOrder(key: EventsSortOrder): void {
      if (key === this.order) {
        return;
      }

      this.handleSortOrderChange(key);

      this.$emit('state-changed');
    },
    /**
     * Handle sort order change
     *
     * @param {string} order - new sort order
     */
    async handleSortOrderChange(order) {
      this.isLoading = true;
      try {
        const search = this.$store.getters.getProjectSearch(this.projectId);

        await this.$store.dispatch(SET_EVENTS_ORDER, {
          projectId: this.projectId,
          order,
          search,
        });
      } finally {
        this.isLoading = false;
      }
    },

    /**
     * Handle filters change
     *
     * @param {EventsFilters} filters - new filters
     */
    async handleFiltersChange(filters) {
      this.isLoading = true;
      try {
        const search = this.$store.getters.getProjectSearch(this.projectId);

        await this.$store.dispatch(SET_EVENTS_FILTERS, {
          projectId: this.projectId,
          filters,
          search,
        });
      } finally {
        this.isLoading = false;
      }
    },
  },
});
</script>

<style>
  .filters-bar__direction {
    display: inline-grid;
    place-items: center;
    padding: 7px;
    background: transparent;
    border: 0;
    border-radius: 4px;
    cursor: pointer;
  }
  .filters-bar__direction:hover { background: var(--color-bg-third); }
  .filters-bar__direction .filters-bar__sort-icon { margin: 0; }
  .filters-bar__direction[data-direction="ascending"] svg { transform: scaleY(-1); }

  .filters-bar {
    display: flex;
    justify-content: space-between;
    width: 100%;
    margin-top: 25px;
    padding-inline: var(--layout-padding-inline);

    &__section {
      display: flex;
      align-items: center;
    }

    &__name {
      display: flex;
      align-items: center;
      font-weight: 600;

      font-size: 12px;
      letter-spacing: 0.15px;
      text-transform: uppercase;
    }

    &__filter-icon {
      width: 12px;
      height: 10px;
      margin-left: 11px;
      margin-right: 6px;
      color: var(--color-text-second);
    }

    &__sort-icon {
      width: 10px;
      height: 10px;
      margin-right: 7px;
      color: var(--color-text-second);
    }

    &__button {
      margin-left: 3px;

      &:first-of-type {
        margin-left: 10px;
      }
    }
  }
</style>
