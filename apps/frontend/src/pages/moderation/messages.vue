<template>
  <section class="universal-card">
    <h2>{{ formatMessage(messages.title) }}</h2>
    <ModerationMessagesList :limit="20" show-controls paginated />
  </section>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ModerationMessagesList from "~/components/ui/moderation/ModerationMessagesList.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  pageTitle: { id: "moderation.messages.page-title", defaultMessage: "Recent messages — Inner Core Mods" },
  title: { id: "moderation.overview.recent-messages", defaultMessage: "Recent messages" },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});
</script>
