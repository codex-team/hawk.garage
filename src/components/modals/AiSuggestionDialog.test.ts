import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, type App, type Component } from 'vue';
import type { AiSuggestionStreamOptions } from '@/api/ai';
import type * as Markdown from '@/utils/markdown';
import Dialog from './AiSuggestionDialog.vue';

const { stream, followUp, loadView, loadLexer } = vi.hoisted(() => ({ stream: vi.fn(),
  followUp: vi.fn(),
  loadView: vi.fn(),
  loadLexer: vi.fn() }));

vi.mock('@/api/ai', () => ({ streamEventAiSuggestion: stream,
  streamEventAiFollowUp: followUp }));
vi.mock('@/utils/loadAsyncComponent', async (importOriginal) => {
  const original = await importOriginal<{ loadAsyncComponent: <T extends Component>(loader: () => Promise<{ default: T }>) => () => Promise<{ default: T }> }>();

  return {
    ...original,
    loadAsyncComponent: (loader: () => Promise<{ default: Component }>) => original.loadAsyncComponent(async () => {
      await loadView();

      return loader();
    }),
  };
});
vi.mock('@/utils/markdown', async (importOriginal) => {
  const original = await importOriginal<typeof Markdown>();

  return {
    ...original,
    createIncrementalLexer: async () => {
      await loadLexer();

      return original.createIncrementalLexer();
    },
  };
});
let app: App;
let options: AiSuggestionStreamOptions | undefined;
let resolveStream: () => void;
let rejectStream: (error: Error) => void;

/**
 * Open the dialog and wait until it starts reading the stream.
 * @returns dialog host
 */
async function mount(): Promise<HTMLElement> {
  await import('../utils/markdown/View.vue');

  const host = document.createElement('div');

  app = createApp({ render: () => h(Dialog, { projectId: 'p',
    eventId: 'e',
    originalEventId: 'o' }) });
  app.config.globalProperties.$t = (key: string) => key;
  app.mount(host);
  await vi.waitFor(() => expect(options).toBeDefined());
  await vi.waitFor(() => expect(host.querySelector('.popup-dialog-animation-enter-active')).toBeNull());
  vi.useFakeTimers();

  return host;
}

beforeEach(() => {
  options = undefined;
  loadView.mockResolvedValue(undefined);
  loadLexer.mockResolvedValue(undefined);
  followUp.mockReset();
  stream.mockImplementation((_project, _event, _original, callbacks) => {
    options = callbacks;

    return new Promise<void>((resolve, reject) => {
      resolveStream = resolve;
      rejectStream = reject;
    });
  });
});

describe('AiSuggestionDialog follow-up', () => {
  it('sends the initial answer and question, then shows the streamed reply', async () => {
    const host = await mount();

    options!.onTextDelta('Initial answer.');
    resolveStream();
    await vi.runAllTimersAsync();
    await nextTick();
    const input = host.querySelector('textarea')!;

    input.value = 'Why?';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    followUp.mockImplementation((_project, _event, _original, _messages, callbacks: AiSuggestionStreamOptions) => {
      callbacks.onTextDelta('Because of the event.');

      return Promise.resolve();
    });
    host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true,
      cancelable: true }));
    await vi.waitFor(() => expect(host.textContent).toContain('Because of the event.'));

    expect(followUp.mock.calls[0][3]).toEqual([
      { role: 'assistant',
        content: 'Initial answer.' },
      { role: 'user',
        content: 'Why?' },
    ]);
  });

  it('keeps the first answer when a follow-up is refused', async () => {
    const host = await mount();

    options!.onTextDelta('Initial answer.');
    resolveStream();
    await vi.runAllTimersAsync();
    await nextTick();
    const input = host.querySelector('textarea')!;

    input.value = 'Why?';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    followUp.mockImplementation((_project, _event, _original, _messages, callbacks: AiSuggestionStreamOptions) => {
      callbacks.onTextDelta('Withdrawn text');
      callbacks.onError('Answer refused');

      return Promise.resolve();
    });
    host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true,
      cancelable: true }));
    await vi.waitFor(() => expect(host.textContent).toContain('Answer refused'));

    expect(host.textContent).toContain('Initial answer.');
    expect(host.textContent).not.toContain('Withdrawn text');
  });
});

afterEach(() => {
  app?.unmount();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('AiSuggestionDialog pacing', () => {
  it('should discard buffered words when the API withdraws the answer', async () => {
    const host = await mount();

    options!.onTextDelta('withdrawn words ');
    options!.onError('Answer refused');
    await vi.runAllTimersAsync();
    await nextTick();

    expect(host.querySelector('.ai-suggestion-dialog__error')?.textContent).toBe('Answer refused');
    expect(host.textContent).not.toContain('withdrawn words');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('should keep the streamed text when the connection drops', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const host = await mount();

    options!.onTextDelta('Partial ');
    options!.onTextDelta('answer ');
    await vi.runAllTimersAsync();
    await nextTick();

    rejectStream(new Error('Offline'));
    await vi.waitFor(() => expect(host.querySelector('.ai-suggestion-dialog__error')?.textContent).toBe('event.ai.error'));

    expect(host.querySelector('.markdown-view p')?.textContent).toContain('Partial answer');
  });

  it('should stop releasing buffered words after a transport failure', async () => {
    const host = await mount();

    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    options!.onTextDelta('buffered words ');
    rejectStream(new Error('Connection lost'));
    await nextTick();
    await nextTick();

    expect(vi.getTimerCount()).toBe(0);
    await vi.runAllTimersAsync();
    expect(host.querySelector('.ai-suggestion-dialog__error')?.textContent).toBe('event.ai.error');
  });

  it('should abort the stream and stop pending releases when the dialog closes', async () => {
    await mount();
    options!.onTextDelta('buffered words ');

    app.unmount();

    expect(options!.signal.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    rejectStream(new DOMException('Closed', 'AbortError'));
    await nextTick();
  });
});

describe('AiSuggestionDialog loading', () => {
  it('should start the stream while the renderer loads and keep the skeleton visible', async () => {
    let finishLoading!: () => void;

    loadView.mockReturnValue(new Promise<void>((resolve) => {
      finishLoading = resolve;
    }));
    const host = await mount();

    expect(stream).toHaveBeenCalled();
    options!.onTextDelta('Answer.');
    resolveStream();
    await vi.advanceTimersByTimeAsync(0);
    expect(host.querySelector('.ai-suggestion-skeleton')).not.toBeNull();

    finishLoading();
    await vi.waitFor(() => expect(host.querySelector('.markdown-view p')?.textContent).toBe('Answer.'));
  });

  it('should show an error and abort the stream if the renderer fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    loadView.mockRejectedValue(new Error('Renderer unavailable'));
    const host = await mount();

    await vi.waitFor(() => expect(host.querySelector('.ai-suggestion-dialog__error')?.textContent).toBe('event.ai.error'));
    expect(options!.signal.aborted).toBe(true);
  });

  it('should show an error if the API request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const host = await mount();

    rejectStream(new Error('Offline'));
    await vi.waitFor(() => expect(host.querySelector('.ai-suggestion-dialog__error')?.textContent).toBe('event.ai.error'));
  });
});

describe('AiSuggestionDialog lexer loading', () => {
  it('should preserve deltas received before the lexer is ready', async () => {
    let finishLoading!: () => void;

    loadLexer.mockReturnValue(new Promise<void>((resolve) => {
      finishLoading = resolve;
    }));
    const host = await mount();

    options!.onTextDelta('Early answer.');
    resolveStream();
    await vi.advanceTimersByTimeAsync(0);
    expect(host.querySelector('.ai-suggestion-skeleton')).not.toBeNull();

    finishLoading();
    await vi.waitFor(() => expect(host.querySelector('.markdown-view p')?.textContent).toBe('Early answer.'));
  });

  it('should discard early deltas if the API refuses the answer before the lexer is ready', async () => {
    let finishLoading!: () => void;

    loadLexer.mockReturnValue(new Promise<void>((resolve) => {
      finishLoading = resolve;
    }));
    const host = await mount();

    options!.onTextDelta('Withdrawn answer.');
    options!.onError('Answer refused');
    resolveStream();
    finishLoading();
    await vi.runAllTimersAsync();
    await nextTick();

    expect(host.querySelector('.ai-suggestion-dialog__error')?.textContent).toBe('Answer refused');
    expect(host.textContent).not.toContain('Withdrawn answer.');
    expect(vi.getTimerCount()).toBe(0);
  });
});
