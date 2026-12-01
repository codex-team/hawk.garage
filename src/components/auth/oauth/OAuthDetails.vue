<template>
  <section class="oauth-details" :aria-label="$t('authPages.oauth.details.title')">
    <h2 class="oauth-details__title">
      {{ $t('authPages.oauth.details.title') }}
    </h2>

    <dl class="oauth-details__list">
      <div v-if="details.clientType" class="oauth-details__row">
        <dt>{{ $t('authPages.oauth.details.type') }}</dt>
        <dd>{{ details.clientType }}</dd>
      </div>
      <div class="oauth-details__row">
        <dt>{{ $t('authPages.oauth.details.access') }}</dt>
        <dd>{{ details.scopes }}</dd>
      </div>
      <div class="oauth-details__row">
        <dt>{{ $t('authPages.oauth.details.redirectUri') }}</dt>
        <dd class="oauth-details__uri">{{ details.redirectUri }}</dd>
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
