<template>
  <section class="universal-card">
    <h2>{{ formatMessage(messages.title) }}</h2>
    <ModerationUsersList :limit="20" show-controls paginated />
  </section>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ModerationUsersList from "~/components/ui/moderation/ModerationUsersList.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  pageTitle: { id: "moderation.users.page-title", defaultMessage: "New users — Inner Core Mods" },
  title: { id: "moderation.overview.new-users", defaultMessage: "New users" },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});
</script>
