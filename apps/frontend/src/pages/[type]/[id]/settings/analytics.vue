<template>
  <div>
    <div class="universal-card">
      <h2>{{ formatMessage(messages.title) }}</h2>

      <p>
        {{ formatMessage(messages.description, { title: project.title }) }}
      </p>
    </div>

    <ChartDisplay :projects="[props.project]" />
  </div>
</template>

<script setup>
import { useVIntl, defineMessages } from "@vintl/vintl";
import ChartDisplay from "~/components/ui/charts/ChartDisplay.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  title: {
    id: "project.settings.analytics.title",
    defaultMessage: "Analytics",
  },
  description: {
    id: "project.settings.analytics.description",
    defaultMessage:
      "This page shows you the analytics for your project, {title}. You can see the number of downloads, page views and revenue earned for your project, as well as the total downloads and page views for {title} by country.",
  },
});

const props = defineProps({
  project: {
    type: Object,
    default() {
      return {};
    },
  },
});
</script>

<style scoped lang="scss">
.markdown-body {
  margin-bottom: var(--gap-md);
}
</style>
