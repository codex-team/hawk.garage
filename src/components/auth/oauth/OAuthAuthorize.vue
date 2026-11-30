<template>
  <div class="auth-page">
    <main class="oauth-form">
      <header class="oauth-form__title">
        <div class="oauth-form__title-icons" aria-hidden="true">
          <div class="oauth-form__title-client-logo">PA</div>
          <Icon
            class="oauth-form__title-icon"
            symbol="arrow-transfer"
          />
          <div class="oauth-form__title-logo" />
        </div>
        <h1 class="oauth-form__caption">
          {{ $t('authPages.oauth.caption', { client: $t('authPages.oauth.client') }) }}
        </h1>
      </header>

      <section class="oauth-form__container" :aria-label="$t('authPages.oauth.authorizeHeading')">
        <div class="oauth-form__user-account">
          <div class="oauth-form__user-account-info">
            <span class="oauth-form__user-email">{{ email }}</span>
            <span class="oauth-form__user-label">{{ $t('authPages.oauth.currentAccount') }}</span>
          </div>
          <UiButton
            class="oauth-form__user-account-logout"
            :aria-label="$t('authPages.oauth.switchAccount')"
            :title="$t('authPages.oauth.switchAccount')"
            icon="logout"
            @click="logout"
          />
        </div>

        <p class="oauth-form__warning">
          {{ $t('authPages.oauth.warning') }}
        </p>

        <OAuthDetails :details="details" />
      </section>

      <div class="oauth-form__actions">
        <UiButton
          class="oauth-form__cancel"
          :content="$t('authPages.oauth.cancel')"
          @click="cancel"
        />
        <UiButton
          class="oauth-form__allow"
          :content="$t('authPages.oauth.allow')"
          submit
          @click="$emit('authorize', authorizationRequest)"
        />
      </div>

      <p class="oauth-form__footnote">
        {{ $t('authPages.oauth.revokeNote') }}
        <strong>{{ $t('authPages.oauth.profileSettings') }}</strong>
        {{ $t('authPages.oauth.profileSettingsSuffix') }}
      </p>
    </main>
  </div>
</template>

<script>
import { RESET_STORE } from '@/store/methodsTypes.js';
import Icon from '../../utils/Icon.vue';
import UiButton from '../../utils/UiButton.vue';
import OAuthDetails from './OAuthDetails.vue';

export default {
  name: 'OAuthAuthorize',
  components: {
    Icon,
    UiButton,
    OAuthDetails,
  },
  props: {
    state: {
      type: String,
      default: '',
    },
    redirect_uri: {
      type: String,
      default: '',
    },
    scopes: {
      type: String,
      default: '',
    },
    code_challange: {
      type: String,
      default: '',
    },
  },
  emits: ['authorize'],
  computed: {
    email() {
      return this.$store.state.user.data.email || '';
    },
    details() {
      return {
        clientType: this.$t('authPages.oauth.details.clientType'),
        access: [
          this.$t('authPages.oauth.details.read'),
          this.$t('authPages.oauth.details.write'),
        ],
        redirectUri: 'https://pulseagent.dev/oauth/callback',
      };
    },
    authorizationRequest() {
      return {
        state: this.state,
        redirect_uri: this.redirect_uri,
        scopes: this.scopes,
        code_challange: this.code_challange,
      };
    },
  },
  methods: {
    async logout() {
      await this.$store.dispatch(RESET_STORE);
      await this.$router.push({ name: 'login' });
    },
    cancel() {
      if (!this.redirect_uri) {
        this.$router.back();
        return;
      }

      try {
        const redirectUrl = new URL(this.redirect_uri);
        redirectUrl.searchParams.set('error', 'access_denied');
        if (this.state) {
          redirectUrl.searchParams.set('state', this.state);
        }
        window.location.assign(redirectUrl.toString());
      } catch {
        this.$router.back();
      }
    },
  },
};
</script>

<style src="../../../styles/auth-page.css"></style>

<style scoped>
.oauth-form {
  width: calc(100% - 30px);
  max-width: 480px;
  margin: 0 auto;
  padding: 48px 0;

  &__title {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
  }

  &__title-icons {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
  }

  &__title-client-logo,
  &__title-logo {
    display: grid;
    place-items: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
  }

  &__title-client-logo {
    color: #fff;
    background-color: #6632b8;
    font-size: 23px;
    font-weight: 600;
  }

  &__title-logo {
    background-image: url('../../../assets/hawk-logo.png');
    background-position: center;
    background-size: cover;
  }

  &__title-icon {
    width: 20px;
    height: 20px;
    color: var(--color-text-second);
  }

  &__caption {
    max-width: 420px;
    margin: 0;
    color: var(--color-text-main);
    font-size: 24px;
    font-weight: 600;
    line-height: 1.35;
    text-align: center;
  }

  &__container {
    margin-top: 32px;
    padding: 24px;
    border: 1px solid var(--color-border);
    border-radius: 16px;
    background-color: var(--color-bg-second);
  }

  &__user-account {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 64px;
    padding: 12px 16px;
    border-radius: 8px;
    background-color: var(--color-bg-third);
  }

  &__user-account-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  &__user-email {
    overflow-wrap: anywhere;
    color: var(--color-text-main);
    font-weight: 500;
  }

  &__user-label,
  &__footnote {
    color: var(--color-text-second);
  }

  &__user-account-logout {
    flex: 0 0 auto;
    padding: 8px;
    border: 0;
  }

  &__warning {
    margin: 24px 0 0;
    color: var(--color-text-main);
    line-height: 1.55;
  }

  &__actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    margin-top: 28px;
  }

  &__actions :deep(.ui-button) {
    min-height: 48px;
    padding: 12px 24px;
    border-radius: 10px;
  }

  &__cancel {
    border-color: transparent;
  }

  &__allow {
    min-width: 180px;
    justify-content: center;
  }

  &__footnote {
    margin: 28px 0 0;
    text-align: center;
    line-height: 1.5;
  }

  &__footnote strong {
    font-weight: 600;
  }

  @media (--media-mobile) {
    padding: 24px 0;

    &__container {
      padding: 16px;
    }

    &__caption {
      font-size: 21px;
    }

    &__actions {
      gap: 8px;
    }

    &__actions :deep(.ui-button) {
      padding: 10px 14px;
    }
  }
}
</style>
