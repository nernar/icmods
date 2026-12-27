<template>
  <UiThreadSummary
    v-bind="$attrs"
    :thread="thread"
    :report="report"
    :raised="raised"
    :link="link"
    :messages="messages"
    :auth="auth"
    :format-relative-time="formatRelativeTime"
  />
</template>

<script setup>
import { ThreadSummary as UiThreadSummary } from "@icmods/ui";

defineProps({
  thread: {
    type: Object,
    required: true,
  },
  report: {
    type: Object,
    default: null,
  },
  raised: {
    type: Boolean,
    default: false,
  },
  link: {
    type: String,
    required: true,
  },
  messages: {
    type: Array,
    default: () => [],
  },
  auth: {
    type: Object,
    required: true,
  },
});

const formatRelativeTime = useRelativeTime();
</script>
