<template>
  <UiConversationThread
    v-bind="$attrs"
    :thread="thread"
    :report="report"
    :project="project"
    :commentary="commentary"
    :set-status="setStatus"
    :current-member="currentMember"
    :media-buttons="mediaButtons"
    :heading-buttons="headingButtons"
    :auth="auth"
    :show-developer-id="flags.developerMode"
    sign-in-link="/auth/sign-in"
    :format-relative-time="formatRelativeTime"
    :on-send-reply="handleSendReply"
    :on-delete-message="handleDeleteMessage"
    :on-upload-image="handleUploadImage"
    :on-close-report="handleCloseReport"
    :on-reopen-report="handleReopenReport"
    :on-refresh-thread="handleRefreshThread"
    @update-thread="(newThread) => emit('update-thread', newThread)"
  />
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { ConversationThread as UiConversationThread } from "@icmods/ui";
import { useImageUpload } from "~/composables/image-upload.ts";

const { formatMessage } = useVIntl();
const errorMessages = defineMessages({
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
    default: null,
  },
  project: {
    type: Object,
    default: null,
  },
  commentary: {
    type: Boolean,
    default: false,
  },
  setStatus: {
    type: Function,
    default: () => {},
  },
  currentMember: {
    type: Object,
    default: null,
  },
  mediaButtons: {
    type: Boolean,
    default: true,
  },
  headingButtons: {
    type: Boolean,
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
const formatRelativeTime = useRelativeTime();

async function handleRefreshThread() {
  let threadId = null;
  if (props.commentary && props.project) {
    threadId = props.project.comment_thread_id;
  } else if (props.project) {
    threadId = props.project.thread_id;
  } else if (props.report) {
    threadId = props.report.thread_id;
  }
  if (!threadId) return null;
  return await useBaseFetch(`thread/${threadId}`);
}

async function handleUploadImage(file) {
  return await useImageUpload(file, { context: "thread_message" });
}

async function handleSendReply(payload) {
  try {
    await useBaseFetch(`thread/${props.thread.id}`, {
      method: "POST",
      body: payload,
    });
    return true;
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(errorMessages.errorSending),
      text: err.data ? err.data.description : err,
      type: "error",
    });
    return false;
  }
}

async function handleDeleteMessage(messageId) {
  await useBaseFetch(`message/${messageId}`, {
    method: "DELETE",
  });
}

async function handleCloseReport() {
  try {
    await useBaseFetch(`report/${props.report.id}`, {
      method: "PATCH",
      body: { closed: true },
    });
    return true;
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(errorMessages.errorClosing),
      text: err.data ? err.data.description : err,
      type: "error",
    });
    return false;
  }
}

async function handleReopenReport() {
  try {
    await useBaseFetch(`report/${props.report.id}`, {
      method: "PATCH",
      body: { closed: false },
    });
    return true;
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(errorMessages.errorReopening),
      text: err.data ? err.data.description : err,
      type: "error",
    });
    return false;
  }
}
</script>
