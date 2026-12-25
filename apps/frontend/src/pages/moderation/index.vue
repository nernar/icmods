<template>
  <div>
    <section class="universal-card">
      <h2>{{ formatMessage(messages.statistics) }}</h2>
      <div class="grid-display">
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.projects) }}</div>
          <div class="value">
            {{ formatNumber(stats.projects, false) }}
          </div>
        </div>
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.versions) }}</div>
          <div class="value">
            {{ formatNumber(stats.versions, false) }}
          </div>
        </div>
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.files) }}</div>
          <div class="value">
            {{ formatNumber(stats.files, false) }}
          </div>
        </div>
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.authors) }}</div>
          <div class="value">
            {{ formatNumber(stats.authors, false) }}
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { formatNumber } from "~/plugins/shorthands.js";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  pageTitle: { id: "moderation.overview.page-title", defaultMessage: "Staff overview — Inner Core Mods" },
  statistics: { id: "moderation.overview.statistics", defaultMessage: "Statistics" },
  projects: { id: "moderation.overview.projects", defaultMessage: "Projects" },
  versions: { id: "moderation.overview.versions", defaultMessage: "Versions" },
  files: { id: "moderation.overview.files", defaultMessage: "Files" },
  authors: { id: "moderation.overview.authors", defaultMessage: "Authors" },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});

const { data: stats } = await useAsyncData("statistics", () => useBaseFetch("statistics"));
</script>
