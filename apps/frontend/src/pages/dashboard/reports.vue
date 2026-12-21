<template>
  <div>
    <section class="universal-card">
      <h2 class="text-2xl">{{ formatMessage(messages.title) }}</h2>
      <ReportsList :auth="auth" />
    </section>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ReportsList from "~/components/ui/report/ReportsList.vue";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  title: {
    id: "dashboard.reports.title",
    defaultMessage: "Reports",
  },
  pageTitle: {
    id: "dashboard.reports.page-title",
    defaultMessage: "Active reports — Inner Core Mods",
  },
});

const auth = await useAuth();
useHead({
  title: () => formatMessage(messages.pageTitle),
});
</script>
