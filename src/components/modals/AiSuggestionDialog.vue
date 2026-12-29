<template>
  <PopupDialog
    class="ai-suggestion-dialog__overlay"
    @close="$emit('close')"
  >
    <div class="ai-suggestion-dialog">
      <div class="ai-suggestion-dialog__header">
        <Icon
          class="ai-suggestion-dialog__header-icon"
          symbol="ai"
        />
        {{ $t('event.ai.titlePrefix') }}:&nbsp;{{ title }}
      </div>
      <div
        ref="content"
        class="ai-suggestion-dialog__content"
      >
        <AiSuggestionSkeleton v-if="loading" />
        <template v-else>
          <MarkdownView
            v-if="blocks.length"
            class="ai-suggestion-dialog__suggestion"
            :blocks="blocks"
          />
          <div
            v-if="error"
            class="ai-suggestion-dialog__error"
          >
            {{ error }}
          </div>
          <div
            v-for="(turn, index) in followUps"
            :key="index"
            class="ai-suggestion-dialog__turn"
          >
            <div class="ai-suggestion-dialog__question">
              {{ turn.question }}
            </div>
            <MarkdownView
              v-if="turn.blocks.length"
              class="ai-suggestion-dialog__answer"
              :blocks="turn.blocks"
            />
            <div
              v-if="turn.error"
              class="ai-suggestion-dialog__error"
            >
              {{ turn.error }}
            </div>
          </div>
        </template>
      </div>
      <form
        v-if="initialComplete && !error && initialAnswer && followUps.filter(turn => !turn.error).length < 5"
        class="ai-suggestion-dialog__form"
        @submit.prevent="sendFollowUp"
      >
        <div class="ai-suggestion-dialog__composer">
          <textarea
            v-model="question"
            class="ai-suggestion-dialog__input"
            :placeholder="$t('event.ai.questionPlaceholder')"
            :aria-label="$t('event.ai.questionPlaceholder')"
            :disabled="followUpLoading"
            maxlength="8000"
            rows="1"
            @keydown.enter.exact.prevent="sendFollowUp"
          />
          <CdxButton
            class="ai-suggestion-dialog__send"
            type="submit"
            :aria-label="$t('event.ai.send')"
            :aria-disabled="followUpLoading || !question.trim()"
            :disabled="followUpLoading || !question.trim()"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-up preview-icon" aria-hidden="true">
              <path d="m5 12 7-7 7 7" />
              <path d="M12 19V5" />
            </svg>
          </CdxButton>
        </div>
      </form>
    </div>
  </PopupDialog>
</template>

<script lang="ts">
import PopupDialog from '../utils/PopupDialog.vue';
import AiSuggestionSkeleton from './AiSuggestionSkeleton.vue';
import Icon from '../utils/Icon.vue';
import { Button as CdxButton } from '@codexteam/ui/vue';
import * as aiApi from '@/api/ai';
import type { AiConversationMessage } from '@/api/ai';
import { isAbortError } from '@/utils/errors';
import { loadAsyncComponent } from '@/utils/loadAsyncComponent';
import { createIncrementalLexer, type IncrementalLexer } from '@/utils/markdown';
import { createStreamPacer, type StreamPacer } from '@/utils/streamPacer';
import { defineAsyncComponent, defineComponent, markRaw } from 'vue';
import type { Token } from 'marked';

const loadMarkdownView = loadAsyncComponent(() => import('../utils/markdown/View.vue'));

/**
 * Distance from the end of the answer that still counts as reading it.
 */
const FOLLOW_DISTANCE = 32;

export default defineComponent({
  name: 'AiSuggestionDialog',
  components: {
    PopupDialog,
    AiSuggestionSkeleton,
    Icon,
    CdxButton,

    /**
     * Loaded with the answer: the renderer and its table of character references are needed nowhere else.
     */
    MarkdownView: defineAsyncComponent({
      loader: loadMarkdownView,
      loadingComponent: AiSuggestionSkeleton,
    }),
  },
  props: {
    projectId: {
      type: String,
      required: true,
    },
    eventId: {
      type: String,
      required: true,
    },
    originalEventId: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      default: '',
    },
  },
  data() {
    return {
      loading: true,
      error: '',
      /**
       * Blocks of AI answer to render. Kept raw: tokens are only read, never changed.
       */
      blocks: [] as Token[],
      initialAnswer: '',
      initialComplete: false,
      question: '',
      followUps: [] as { question: string;
        answer: string;
        blocks: Token[];
        error: string; }[],
      followUpLoading: false,
      followUpAbortController: null as AbortController | null,
      streamAbortController: new AbortController(),
    };
  },
  watch: {
    blocks: {
      /**
       * Keep the end of the suggestion in sight while reader is there.
       */
      handler(): void {
        const content = this.$refs.content as HTMLElement;
        const readAt = content.scrollTop;

        if (content.scrollHeight - readAt - content.clientHeight > FOLLOW_DISTANCE) {
          return;
        }

        void this.$nextTick(() => {
          if (content.scrollTop === readAt) {
            content.scrollTop = content.scrollHeight;
          }
        });
      },
      flush: 'pre',
    },
  },
  async created() {
    let lexer: IncrementalLexer | undefined;
    let pacer: StreamPacer | undefined;
    let pendingText = '';
    let viewReady = false;
    const stopPacer = (): void => pacer?.stop();

    this.streamAbortController.signal.addEventListener('abort', stopPacer, { once: true });

    try {
      const rendererReady = loadMarkdownView().then(() => {
        viewReady = true;

        if (!this.streamAbortController.signal.aborted && (this.blocks.length || this.error)) {
          this.loading = false;
        }
      });
      const lexerReady = createIncrementalLexer().then((activeLexer) => {
        if (this.streamAbortController.signal.aborted || this.error) {
          return;
        }

        lexer = activeLexer;
        pacer = createStreamPacer({
          onText: (text) => {
            this.blocks = markRaw(activeLexer.append(text));
            this.loading = !viewReady;
          },
        });
        pacer.push(pendingText);
        pendingText = '';
      });

      await Promise.all([rendererReady, lexerReady, aiApi.streamEventAiSuggestion(this.projectId, this.eventId, this.originalEventId, {
        signal: this.streamAbortController.signal,
        onTextDelta: (delta) => {
          this.initialAnswer += delta;
          if (pacer) {
            pacer.push(delta);
          } else {
            pendingText += delta;
          }
        },
        onError: (message) => {
          /**
           * Drop the part of the answer the API withdrew.
           */
          pacer?.stop();
          pendingText = '';
          this.initialAnswer = '';
          this.blocks = markRaw([]);
          this.error = message;
          this.loading = !viewReady;
        },
      })]);

      await pacer?.drain();

      if (lexer && !this.error) {
        this.blocks = markRaw(lexer.reparse());
      }

      if (!this.blocks.length && !this.error) {
        this.error = this.$t('event.ai.empty') as string;
      }
    } catch (error) {
      pacer?.stop();

      if (!isAbortError(error)) {
        if (lexer && !this.error) {
          this.blocks = markRaw(lexer.reparse());
        }

        this.error = this.$t('event.ai.error') as string;
        this.streamAbortController.abort();
        this.loading = false;
        console.error(error);
      }
    } finally {
      this.streamAbortController.signal.removeEventListener('abort', stopPacer);

      if (!this.streamAbortController.signal.aborted) {
        this.loading = false;
        this.initialComplete = true;
      }
    }
  },
  beforeUnmount() {
    this.streamAbortController.abort();
    this.followUpAbortController?.abort();
  },
  methods: {
    async sendFollowUp(): Promise<void> {
      const question = this.question.trim();

      if (!question || this.followUpLoading || !this.initialAnswer) {
        return;
      }

      const messages: AiConversationMessage[] = [
        { role: 'assistant',
          content: this.initialAnswer },
      ];

      for (const turn of this.followUps) {
        if (turn.error) {
          continue;
        }

        messages.push({ role: 'user',
          content: turn.question });
        messages.push({ role: 'assistant',
          content: turn.answer });
      }

      messages.push({ role: 'user',
        content: question });
      this.followUps.push({ question,
        answer: '',
        blocks: [],
        error: '' });
      const turn = this.followUps[this.followUps.length - 1];

      void this.$nextTick(() => {
        const content = this.$refs.content as HTMLElement;

        content.scrollTop = content.scrollHeight;
      });

      this.question = '';
      this.followUpLoading = true;
      const controller = new AbortController();
      let pacer: StreamPacer | undefined;
      const stopPacer = (): void => pacer?.stop();

      this.followUpAbortController = controller;
      controller.signal.addEventListener('abort', stopPacer, { once: true });

      try {
        const lexer = await createIncrementalLexer();

        pacer = createStreamPacer({
          onText: (text) => {
            const content = this.$refs.content as HTMLElement;
            const readAt = content.scrollTop;
            const shouldFollow = content.scrollHeight - readAt - content.clientHeight <= FOLLOW_DISTANCE;

            turn.blocks = markRaw(lexer.append(text));

            if (shouldFollow) {
              void this.$nextTick(() => {
                if (content.scrollTop === readAt) {
                  content.scrollTop = content.scrollHeight;
                }
              });
            }
          },
        });

        await aiApi.streamEventAiFollowUp(this.projectId, this.eventId, this.originalEventId, messages, {
          signal: controller.signal,
          onTextDelta: (delta) => {
            turn.answer += delta;
            pacer?.push(delta);
          },
          onError: (message) => {
            pacer?.stop();
            turn.answer = '';
            turn.blocks = markRaw([]);
            turn.error = message;
          },
        });

        await pacer.drain();

        if (!turn.error) {
          turn.blocks = markRaw(lexer.reparse());
        }

        if (!turn.answer && !turn.error) {
          turn.error = this.$t('event.ai.empty') as string;
        }
      } catch (error) {
        pacer?.stop();

        if (!isAbortError(error)) {
          turn.error = this.$t('event.ai.error') as string;
          console.error(error);
        }
      } finally {
        controller.signal.removeEventListener('abort', stopPacer);
        this.followUpLoading = false;
        this.followUpAbortController = null;
      }
    },
  },
});
</script>

<style>
.ai-suggestion-dialog {
  display: flex;
  flex-direction: column;
  width: min(720px, calc(100vw - var(--popup-dialog-gutter) * 2));
  height: min(600px, calc(100vh - var(--popup-dialog-gutter) * 2));

  &__header {
    display: flex;
    align-items: center;
    gap: var(--spacing-s);
    padding: var(--spacing-l) var(--spacing-xl);
    color: var(--base--text-secondary);
    font-weight: 600;
    font-size: 1rem;
    background-color: var(--base--bg-secondary-hover);
  }

  &__header-icon {
    width: 17px;
    height: 17px;
    color: var(--color-indicator-ai);
  }

  &__content {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    align-items: center;
    min-width: 0;
    min-height: 0;
    padding: var(--spacing-l) var(--spacing-xl);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  &__suggestion {
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  &__suggestion + &__error {
    margin-block-start: var(--spacing-ml);
  }

  &__error {
    color: var(--color-indicator-critical);
  }

  &__turn {
    width: 100%;
    margin-block-start: var(--spacing-l);
  }

  &__question {
    width: fit-content;
    max-width: min(85%, 520px);
    margin-inline-start: auto;
    padding: var(--spacing-s) var(--spacing-m);
    font-weight: 600;
    background: var(--base--bg-secondary-hover);
    border-radius: 16px 16px 4px 16px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  &__answer {
    margin-block-start: var(--spacing-m);
    overflow-wrap: anywhere;
  }

  &__form {
    padding: var(--spacing-m) var(--spacing-xl);
    background: var(--base--bg-primary);
  }

  &__composer {
    display: flex;
    align-items: center;
    gap: var(--spacing-s);
    padding-block: 5px;
    padding-inline: 16px;
    background-color: var(--color-bg-sidebar);
    border-radius: var(--border-radius);

    &:has(textarea:focus) {
      outline: 1px solid color-mix(in srgb, var(--color-indicator-medium) 90%, var(--color-bg-sidebar));
      outline-offset: -1px;
    }
  }

  &__input {
    flex-grow: 1;
    min-width: 0;
    max-height: 160px;
    padding: 5px 8px;
    color: var(--base--text);
    font: inherit;
    line-height: 1.4;
    background: transparent;
    border: 0;
    resize: none;

    &:focus {
      outline: none;
    }
  }

  &__send {
    flex-shrink: 0;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: var(--border-radius);
    font-size: 18px;
    line-height: 1;

    svg {
      fill: none;
    }
  }

  @media (max-width: 600px) {
    &__overlay {
      --popup-dialog-gutter: 12px;
    }

    &__overlay .popup-dialog__close-button {
      top: 8px;
      right: 8px;
      z-index: 1;
    }

    &__header {
      padding-inline-end: 48px;
    }

    &__content,
    &__form {
      padding-inline: var(--spacing-m);
    }
  }
}
</style>
