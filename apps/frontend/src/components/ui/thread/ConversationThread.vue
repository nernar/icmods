<template>
  <div>
    <Modal
      ref="modalSubmit"
      :header="
        isRejected(project)
          ? formatMessage(messages.resubmitHeader)
          : formatMessage(messages.submitHeader)
      "
    >
      <div class="modal-submit universal-body">
        <span>
          {{ formatMessage(messages.submittingIntro, { title: project.title }) }}
        </span>
        <span>
          {{ formatMessage(messages.makeSureAddressed) }}
          <span class="known-errors">
            {{ formatMessage(messages.repeatedSubmissionsWarning) }}
          </span>
        </span>
        <Checkbox
          v-model="submissionConfirmation"
          :description="formatMessage(messages.confirmAddressedDesc)"
        >
          {{ formatMessage(messages.confirmAddressed) }}
        </Checkbox>
        <div class="input-group push-right">
          <button
            class="iconified-button moderation-button"
            :disabled="!submissionConfirmation"
            @click="resubmit()"
          >
            <ModerationIcon aria-hidden="true" /> {{ formatMessage(messages.resubmitHeader) }}
          </button>
        </div>
      </div>
    </Modal>
    <div v-if="flags.developerMode" class="thread-id">
      {{ formatMessage(messages.threadIdLabel) }} <CopyCode :text="thread.id" />
    </div>
    <div v-if="sortedMessages.length > 0" class="messages universal-card recessed">
      <ThreadMessage
        v-for="message in sortedMessages"
        :key="'message-' + message.id"
        :thread="thread"
        :message="message"
        :members="members"
        :report="report"
        :auth="auth"
        raised
        @update-thread="() => updateThreadLocal()"
      />
    </div>
    <template v-if="report && report.closed">
      <p>{{ formatMessage(messages.threadClosed) }}</p>
      <button v-if="isStaff(auth.user)" class="iconified-button" @click="reopenReport()">
        <CloseIcon aria-hidden="true" /> {{ formatMessage(messages.reopenThread) }}
      </button>
    </template>
    <template v-else-if="auth.user && (!report || !report.closed)">
      <div class="markdown-editor-spacing">
        <MarkdownEditor
          v-model="replyBody"
          :media-buttons="props.mediaButtons"
          :heading-buttons="props.headingButtons"
          :placeholder="
            commentary
              ? formatMessage(messages.placeholderComment)
              : sortedMessages.length > 0
                ? formatMessage(messages.placeholderReply)
                : formatMessage(messages.placeholderSend)
          "
          :on-image-upload="onUploadImage"
        />
      </div>
      <div class="input-group">
        <button
          v-if="commentary"
          class="btn btn-primary"
          :disabled="!replyBody"
          @click="sendReply()"
        >
          <PublishIcon aria-hidden="true" /> {{ formatMessage(messages.publish) }}
        </button>
        <button
          v-else-if="sortedMessages.length > 0"
          class="btn btn-primary"
          :disabled="!replyBody"
          @click="sendReply()"
        >
          <ReplyIcon aria-hidden="true" /> {{ formatMessage(messages.reply) }}
        </button>
        <button v-else class="btn btn-primary" :disabled="!replyBody" @click="sendReply()">
          <SendIcon aria-hidden="true" /> {{ formatMessage(messages.send) }}
        </button>
        <button
          v-if="isStaff(auth.user)"
          class="btn"
          :disabled="!replyBody"
          @click="sendReply(null, true)"
        >
          <ModerationIcon aria-hidden="true" /> {{ formatMessage(messages.addPrivateNote) }}
        </button>
        <template v-if="currentMember && !isStaff(auth.user)">
          <template v-if="isRejected(project)">
            <button
              v-if="replyBody"
              class="iconified-button moderation-button"
              @click="openResubmitModal(true)"
            >
              <ModerationIcon aria-hidden="true" /> {{ formatMessage(messages.resubmitWithReply) }}
            </button>
            <button
              v-else
              class="iconified-button moderation-button"
              @click="openResubmitModal(false)"
            >
              <ModerationIcon aria-hidden="true" /> {{ formatMessage(messages.resubmitHeader) }}
            </button>
          </template>
        </template>
        <div class="spacer"></div>
        <div class="input-group extra-options">
          <template v-if="report">
            <template v-if="isStaff(auth.user)">
              <button
                v-if="replyBody"
                class="iconified-button danger-button"
                @click="closeReport(true)"
              >
                <CloseIcon aria-hidden="true" /> {{ formatMessage(messages.closeWithReply) }}
              </button>
              <button v-else class="iconified-button danger-button" @click="closeReport()">
                <CloseIcon aria-hidden="true" /> {{ formatMessage(messages.closeThread) }}
              </button>
            </template>
          </template>
          <template v-if="project && !commentary">
            <template v-if="isStaff(auth.user)">
              <button
                v-if="replyBody"
                class="btn btn-green"
                :disabled="isApproved(project)"
                @click="sendReply(requestedStatus)"
              >
                <CheckIcon aria-hidden="true" /> {{ formatMessage(messages.approveWithReply) }}
              </button>
              <button
                v-else
                class="btn btn-green"
                :disabled="isApproved(project)"
                @click="setStatus(requestedStatus)"
              >
                <CheckIcon aria-hidden="true" /> {{ formatMessage(messages.approve) }}
              </button>
              <div class="joined-buttons">
                <button
                  v-if="replyBody"
                  class="btn btn-danger"
                  :disabled="project.status === 'rejected'"
                  @click="sendReply('rejected')"
                >
                  <CrossIcon aria-hidden="true" /> {{ formatMessage(messages.rejectWithReply) }}
                </button>
                <button
                  v-else
                  class="btn btn-danger"
                  :disabled="project.status === 'rejected'"
                  @click="setStatus('rejected')"
                >
                  <CrossIcon aria-hidden="true" /> {{ formatMessage(messages.reject) }}
                </button>
                <OverflowMenu
                  class="btn btn-danger btn-dropdown-animation icon-only"
                  :options="
                    replyBody
                      ? [
                          {
                            id: 'withhold-reply',
                            color: 'danger',
                            action: () => {
                              sendReply('withheld');
                            },
                            hoverFilled: true,
                            disabled: project.status === 'withheld',
                          },
                        ]
                      : [
                          {
                            id: 'withhold',
                            color: 'danger',
                            action: () => {
                              setStatus('withheld');
                            },
                            hoverFilled: true,
                            disabled: project.status === 'withheld',
                          },
                        ]
                  "
                >
                  <DropdownIcon style="rotate: 180deg" aria-hidden="true" />
                  <template #withhold-reply>
                    <EyeOffIcon aria-hidden="true" /> {{ formatMessage(messages.withholdWithReply) }}
                  </template>
                  <template #withhold>
                    <EyeOffIcon aria-hidden="true" /> {{ formatMessage(messages.withhold) }}
                  </template>
                </OverflowMenu>
              </div>
            </template>
          </template>
        </div>
      </div>
    </template>
    <div v-else class="suggestion-blurb">
      <div class="suggestion-blurb">
        <SuggestionIcon />
        <span>
          {{ formatMessage(messages.signInPrompt) }}
          <nuxt-link class="text-link" to="/auth/sign-in">{{
            formatMessage(messages.signInLink)
          }}</nuxt-link>
          {{ formatMessage(messages.signInSuffix) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useVIntl, defineMessages } from "@vintl/vintl";
import { OverflowMenu, MarkdownEditor } from "@icmods/ui";
import { DropdownIcon } from "@icmods/assets";
import { useImageUpload } from "~/composables/image-upload.ts";
import CopyCode from "~/components/ui/CopyCode.vue";
import ReplyIcon from "~/assets/images/utils/reply.svg?component";
import SendIcon from "~/assets/images/utils/send.svg?component";
import PublishIcon from "~/assets/images/utils/mic.svg?component";
import CloseIcon from "~/assets/images/utils/check-circle.svg?component";
import CrossIcon from "~/assets/images/utils/x.svg?component";
import EyeOffIcon from "~/assets/images/utils/eye-off.svg?component";
import CheckIcon from "~/assets/images/utils/check.svg?component";
import ModerationIcon from "~/assets/images/sidebar/admin.svg?component";
import SuggestionIcon from "~/assets/images/utils/lightbulb.svg?component";
import ThreadMessage from "~/components/ui/thread/ThreadMessage.vue";
import { isStaff } from "~/helpers/users.js";
import { isApproved, isRejected } from "~/helpers/projects.js";
import Modal from "~/components/ui/Modal.vue";
import Checkbox from "~/components/ui/Checkbox.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  resubmitHeader: {
    id: "thread.conversation.resubmit-header",
    defaultMessage: "Resubmit for review",
  },
  submitHeader: {
    id: "thread.conversation.submit-header",
    defaultMessage: "Submit for review",
  },
  submittingIntro: {
    id: "thread.conversation.submitting-intro",
    defaultMessage: "You're submitting {title} to be reviewed again by the moderators.",
  },
  makeSureAddressed: {
    id: "thread.conversation.make-sure-addressed",
    defaultMessage: "Make sure you have addressed the comments from the moderation team.",
  },
  repeatedSubmissionsWarning: {
    id: "thread.conversation.repeated-warning",
    defaultMessage:
      "Repeated submissions without addressing the moderators' comments may result in an account suspension.",
  },
  confirmAddressedDesc: {
    id: "thread.conversation.confirm-addressed-desc",
    defaultMessage: "Confirm I have addressed the messages from the moderators",
  },
  confirmAddressed: {
    id: "thread.conversation.confirm-addressed",
    defaultMessage: "I confirm that I have properly addressed the moderators' comments.",
  },
  threadIdLabel: {
    id: "thread.conversation.thread-id",
    defaultMessage: "Thread ID:",
  },
  threadClosed: {
    id: "thread.conversation.closed",
    defaultMessage: "This thread is closed and new messages cannot be sent to it.",
  },
  reopenThread: {
    id: "thread.conversation.reopen",
    defaultMessage: "Reopen thread",
  },
  placeholderComment: {
    id: "thread.conversation.placeholder-comment",
    defaultMessage: "Publish a comment...",
  },
  placeholderReply: {
    id: "thread.conversation.placeholder-reply",
    defaultMessage: "Reply to thread...",
  },
  placeholderSend: {
    id: "thread.conversation.placeholder-send",
    defaultMessage: "Send a message...",
  },
  publish: {
    id: "thread.conversation.publish",
    defaultMessage: "Publish",
  },
  reply: {
    id: "thread.conversation.reply",
    defaultMessage: "Reply",
  },
  send: {
    id: "thread.conversation.send",
    defaultMessage: "Send",
  },
  addPrivateNote: {
    id: "thread.conversation.add-private-note",
    defaultMessage: "Add private note",
  },
  resubmitWithReply: {
    id: "thread.conversation.resubmit-with-reply",
    defaultMessage: "Resubmit for review with reply",
  },
  closeWithReply: {
    id: "thread.conversation.close-with-reply",
    defaultMessage: "Close with reply",
  },
  closeThread: {
    id: "thread.conversation.close-thread",
    defaultMessage: "Close thread",
  },
  approveWithReply: {
    id: "thread.conversation.approve-with-reply",
    defaultMessage: "Approve with reply",
  },
  approve: {
    id: "thread.conversation.approve",
    defaultMessage: "Approve",
  },
  rejectWithReply: {
    id: "thread.conversation.reject-with-reply",
    defaultMessage: "Reject with reply",
  },
  reject: {
    id: "thread.conversation.reject",
    defaultMessage: "Reject",
  },
  withholdWithReply: {
    id: "thread.conversation.withhold-with-reply",
    defaultMessage: "Withhold with reply",
  },
  withhold: {
    id: "thread.conversation.withhold",
    defaultMessage: "Withhold",
  },
  signInPrompt: {
    id: "thread.conversation.sign-in-prompt",
    defaultMessage: "Would you like to share your impressions or support developer?",
  },
  signInLink: {
    id: "thread.conversation.sign-in-link",
    defaultMessage: "Sign in",
  },
  signInSuffix: {
    id: "thread.conversation.sign-in-suffix",
    defaultMessage: "to leave a comment.",
  },
  errorSending: {
    id: "thread.conversation.error-sending",
    defaultMessage: "Error sending message",
  },
  errorClosing: {
    id: "thread.conversation.error-closing",
    defaultMessage: "Error closing report",
  },
  errorReopening: {
    id: "thread.conversation.error-reopening",
    defaultMessage: "Error reopening report",
  },
});

const props = defineProps({
  thread: {
    type: Object,
    required: true,
  },
  report: {
    type: Object,
    required: false,
    default: null,
  },
  project: {
    type: Object,
    required: false,
    default: null,
  },
  commentary: {
    type: Boolean,
    required: false,
    default: false,
  },
  setStatus: {
    type: Function,
    required: false,
    default: () => {},
  },
  currentMember: {
    type: Object,
    default() {
      return null;
    },
  },
  mediaButtons: {
    type: Boolean,
    required: false,
    default: true,
  },
  headingButtons: {
    type: Boolean,
    required: false,
    default: true,
  },
  auth: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["update-thread"]);

const app = useNuxtApp();
const flags = useFeatureFlags();

const members = computed(() => {
  const members = {};
  for (const member of props.thread.members) {
    members[member.id] = member;
  }
  return members;
});

const replyBody = ref("");

const sortedMessages = computed(() => {
  if (props.thread !== null) {
    return props.thread.messages
      .slice()
      .sort((a, b) => app.$dayjs(a.created) - app.$dayjs(b.created));
  }
  return [];
});

const modalSubmit = ref(null);

async function updateThreadLocal() {
  let threadId = null;
  if (props.commentary && props.project) {
    threadId = props.project.comment_thread_id;
  } else if (props.project) {
    threadId = props.project.thread_id;
  } else if (props.report) {
    threadId = props.report.thread_id;
  }
  let thread = null;
  if (threadId) {
    thread = await useBaseFetch(`thread/${threadId}`);
  }
  emit("update-thread", thread);
}

const imageIDs = ref([]);

async function onUploadImage(file) {
  const response = await useImageUpload(file, { context: "thread_message" });

  imageIDs.value.push(response.id);
  // Keep the last 10 entries of image IDs
  imageIDs.value = imageIDs.value.slice(-10);

  return response.url;
}

async function sendReply(status = null, privateMessage = false) {
  try {
    const body = {
      body: {
        type: "text",
        body: replyBody.value,
        private: privateMessage,
      },
    };

    if (imageIDs.value.length > 0) {
      body.body = {
        ...body.body,
        uploaded_images: imageIDs.value,
      };
    }

    await useBaseFetch(`thread/${props.thread.id}`, {
      method: "POST",
      body,
    });

    replyBody.value = "";

    await updateThreadLocal();
    if (status !== null) {
      props.setStatus(status);
    }
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(messages.errorSending),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
}

async function closeReport(reply) {
  if (reply) {
    await sendReply();
  }

  try {
    await useBaseFetch(`report/${props.report.id}`, {
      method: "PATCH",
      body: {
        closed: true,
      },
    });
    await updateThreadLocal();
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(messages.errorClosing),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
}

async function reopenReport() {
  try {
    await useBaseFetch(`report/${props.report.id}`, {
      method: "PATCH",
      body: {
        closed: false,
      },
    });
    await updateThreadLocal();
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(messages.errorReopening),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
}

const replyWithSubmission = ref(false);
const submissionConfirmation = ref(false);

function openResubmitModal(reply) {
  submissionConfirmation.value = false;
  replyWithSubmission.value = reply;
  modalSubmit.value.show();
}

async function resubmit() {
  if (replyWithSubmission.value) {
    await sendReply("processing");
  } else {
    await props.setStatus("processing");
  }
  modalSubmit.value.hide();
}

const requestedStatus = computed(() => props.project.requested_status ?? "approved");
</script>

<style lang="scss" scoped>
.markdown-editor-spacing {
  margin-bottom: var(--gap-md);
}

.messages {
  display: flex;
  flex-direction: column;
  padding: var(--spacing-card-md);
}

.resizable-textarea-wrapper {
  margin-bottom: var(--spacing-card-sm);

  textarea {
    padding: var(--spacing-card-bg);
    width: 100%;
  }

  .chips {
    margin-bottom: var(--spacing-card-md);
  }

  .preview {
    overflow-y: auto;
  }
}

.thread-id {
  margin-bottom: var(--spacing-card-md);
  font-weight: bold;
  color: var(--color-heading);
}

.input-group {
  .spacer {
    flex-grow: 1;
    flex-shrink: 1;
  }

  .extra-options {
    flex-basis: fit-content;
  }
}

.suggestion-blurb {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--gap-xs);
}

.modal-submit {
  padding: var(--spacing-card-bg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-lg);

  .project-title {
    font-weight: bold;
  }
}
</style>
