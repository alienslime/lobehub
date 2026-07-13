import { toast } from '@lobehub/ui/base-ui';
import { t } from 'i18next';
import { type StateCreator } from 'zustand';

import { aiAgentService } from '@/services/aiAgent';
import { useChatStore } from '@/store/chat';

import { type State } from '../../initialState';

export interface InputAction {
  /**
   * Cleanup input state
   */
  cleanupInput: () => void;

  /**
   * Commit the armed scheduled send: persist the composer's turn as a `scheduled`
   * topic that the backend cron fires at {@link State.scheduledSendAt}.
   *
   * Called from the send handler instead of `sendMessage` — nothing runs now, so
   * this deliberately does not go through the agent runtime. `files` must be the
   * list captured before the send handler cleared the upload store.
   */
  commitScheduledSend: (message: string, files?: { id: string }[]) => Promise<void>;

  /**
   * Report the floating overlay height (TodoProgress + QueueTray) so the
   * ChatList scroll container can reserve matching bottom padding.
   */
  setChatInputOverlayHeight: (height: number) => void;

  /**
   * Set the editor instance
   */
  setEditor: (editor: any) => void;

  /** Arm (or, with `undefined`, disarm) a deferred send. */
  setScheduledSendAt: (runAt?: string) => void;

  /**
   * Update the input message
   */
  updateInputMessage: (message: string) => void;
}

export const inputSlice: StateCreator<State & InputAction, [], [], InputAction> = (set, get) => ({
  cleanupInput: () => {
    set({
      chatInputOverlayHeight: 0,
      editor: null,
      inputMessage: '',
      scheduledSendAt: undefined,
    });
    // Also clear ChatStore's mainInputEditor
    useChatStore.setState({ mainInputEditor: null });
  },

  commitScheduledSend: async (message, files) => {
    const { context, scheduledSendAt } = get();
    const agentId = context.agentId;
    if (!scheduledSendAt || !agentId || !message.trim()) return;

    const fileIds = (files ?? []).map((file) => file.id);

    // Disarm up front: the composer is already cleared by the send handler, so
    // leaving the chip up would suggest the NEXT message is also scheduled.
    set({ scheduledSendAt: undefined });

    try {
      await aiAgentService.scheduleAgentRun({
        agentId,
        fileIds: fileIds.length > 0 ? fileIds : undefined,
        prompt: message,
        runAt: scheduledSendAt,
      });

      // Surface the new topic in the sidebar, where it renders with a clock.
      await useChatStore.getState().refreshTopic();
      toast.success(
        t('input.schedule.scheduled', {
          ns: 'chat',
          time: new Date(scheduledSendAt).toLocaleString(undefined, {
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            month: '2-digit',
          }),
        }),
      );
    } catch (error) {
      console.error('[commitScheduledSend] failed:', error);
      toast.error(t('input.schedule.failed', { ns: 'chat' }));
    }
  },

  setChatInputOverlayHeight: (height) => {
    if (get().chatInputOverlayHeight === height) return;
    set({ chatInputOverlayHeight: height });
  },

  setEditor: (editor) => {
    set({ editor });
    // Sync to ChatStore's mainInputEditor for error recovery in sendMessage
    useChatStore.setState({ mainInputEditor: editor });
  },

  setScheduledSendAt: (runAt) => {
    set({ scheduledSendAt: runAt });
  },

  updateInputMessage: (message) => {
    set({ inputMessage: message });
  },
});
