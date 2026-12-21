<template>
  <div class="normal-page__content">
    <div class="universal-card">
      <h2>{{ formatMessage(messages.title) }}</h2>

      <p>{{ formatMessage(messages.description) }}</p>
    </div>

    <ChartDisplay :projects="projects.map((x) => ({ title: x.name, ...x }))" />
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ChartDisplay from "~/components/ui/charts/ChartDisplay.vue";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  title: {
    id: "organization.settings.analytics.title",
    defaultMessage: "Analytics",
  },
  description: {
    id: "organization.settings.analytics.description",
    defaultMessage:
      "This page shows you the analytics for your organization's projects. You can see the number of downloads, page views and revenue earned for all of your projects, as well as the total downloads and page views for each project by country.",
  },
});

const { projects } = inject("organizationContext");
</script>

<style scoped lang="scss">
.markdown-body {
  margin-bottom: var(--gap-md);
}
</style>
