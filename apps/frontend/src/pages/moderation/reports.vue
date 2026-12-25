<template>
  <div>
    <section class="universal-card">
      <h2>{{ formatMessage(messages.title) }}</h2>
      <ReportsList :auth="auth" moderation />
    </section>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ReportsList from "~/components/ui/report/ReportsList.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  pageTitle: { id: "moderation.reports.page-title", defaultMessage: "Reports — Inner Core Mods" },
  title: { id: "moderation.reports.title", defaultMessage: "Reports" },
});

const auth = await useAuth();
useHead({
  title: () => formatMessage(messages.pageTitle),
});
</script>
