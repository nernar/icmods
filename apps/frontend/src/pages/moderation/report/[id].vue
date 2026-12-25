<template>
  <ReportView
    :auth="auth"
    :report-id="route.params.id"
    :breadcrumbs-stack="[{ href: '/moderation/reports', label: formatMessage(messages.reports) }]"
  />
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ReportView from "~/components/ui/report/ReportView.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  reports: { id: "moderation.reports.title", defaultMessage: "Reports" },
  pageTitle: { id: "moderation.report.page-title", defaultMessage: "Report {id} — Inner Core Mods" },
});

const auth = await useAuth();
const route = useNativeRoute();

useHead({
  title: () => formatMessage(messages.pageTitle, { id: route.params.id }),
});
</script>
