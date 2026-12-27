<template>
  <UiThreadMessage
    v-bind="$attrs"
    :message="message"
    :report="report"
    :members="members"
    :force-compact="forceCompact"
    :no-links="noLinks"
    :raised="raised"
    :auth="auth"
    :on-delete="handleDelete"
    :format-relative-time="formatRelativeTime"
    @update-thread="emit('update-thread')"
  />
</template>

<script setup>
import { ThreadMessage as UiThreadMessage } from "@icmods/ui";

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
  report: {
    type: Object,
    default: null,
  },
  members: {
    type: Object,
    default: () => ({}),
  },
  forceCompact: {
    type: Boolean,
    default: false,
  },
  noLinks: {
    type: Boolean,
    default: false,
  },
  raised: {
    type: Boolean,
    default: false,
  },
  auth: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["update-thread"]);
const formatRelativeTime = useRelativeTime();

async function handleDelete(messageId) {
  await useBaseFetch(`message/${messageId}`, {
    method: "DELETE",
  });
}
</script>
