<template>
  <section class="oauth-details" :aria-label="$t('authPages.oauth.details.title')">
    <h2 class="oauth-details__title">
      {{ $t('authPages.oauth.details.title') }}
    </h2>

    <dl class="oauth-details__list">
      <div
        v-for="detail in detailRows"
        :key="detail.key"
        class="oauth-details__row"
      >
        <dt>{{ detail.label }}</dt>
        <dd :class="{ 'oauth-details__uri': detail.key === 'redirectUri' }">
          {{ detail.value }}
        </dd>
      </div>
    </dl>

    <p class="oauth-details__note">
      {{ $t('authPages.oauth.details.unknownRedirect') }}
    </p>
  </section>
</template>

<script>
export default {
  name: 'OAuthDetails',
  props: {
    details: {
      type: Object,
      required: true,
    },
  },
  computed: {
    detailRows() {
      const rows = [
        {
          key: 'clientType',
          label: this.$t('authPages.oauth.details.type'),
          value: this.details.clientType,
        },
        {
          key: 'redirectUri',
          label: this.$t('authPages.oauth.details.redirectUri'),
          value: this.details.redirectUri,
        },
      ];

      return rows;
    },
  },
};
</script>

<style scoped>
.oauth-details {
  margin-top: 32px;

  &__title {
    margin: 0 0 12px;
    color: var(--color-text-main);
    font-size: 16px;
    font-weight: 600;
  }

  &__list {
    margin: 0;
  }

  &__row {
    display: grid;
    grid-template-columns: minmax(110px, 1fr) minmax(0, 2fr);
    gap: 16px;
    padding: 12px 0;
    border-bottom: 1px solid var(--color-delimiter-line);

    &:last-child {
      border-bottom: 0;
    }

    dt {
      color: var(--color-text-second);
    }

    dd {
      min-width: 0;
      margin: 0;
      color: var(--color-text-main);
    }
  }

  &__uri {
    overflow-wrap: anywhere;
  }

  &__note {
    margin: 16px 0 0;
    color: var(--color-text-second);
    font-size: 13px;
    line-height: 1.5;
  }
}
</style>
