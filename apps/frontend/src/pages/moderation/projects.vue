<template>
  <section class="universal-card">
    <h2>{{ formatMessage(messages.title) }}</h2>
    <ModerationProjectsList :limit="20" paginated />
  </section>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ModerationProjectsList from "~/components/ui/moderation/ModerationProjectsList.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  pageTitle: { id: "moderation.projects.page-title", defaultMessage: "New projects — Inner Core Mods" },
  title: { id: "moderation.overview.new-projects", defaultMessage: "New projects" },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});
</script>
