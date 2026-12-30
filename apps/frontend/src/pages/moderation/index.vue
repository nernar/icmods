<template>
  <div>
    <section class="universal-card">
      <h2>{{ formatMessage(messages.statistics) }}</h2>
      <div class="grid-display">
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.projects) }}</div>
          <div class="value">
            {{ formatNumber(stats?.projects ?? 0, false) }}
          </div>
        </div>
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.versions) }}</div>
          <div class="value">
            {{ formatNumber(stats?.versions ?? 0, false) }}
          </div>
        </div>
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.files) }}</div>
          <div class="value">
            {{ formatNumber(stats?.files ?? 0, false) }}
          </div>
        </div>
        <div class="grid-display__item">
          <div class="label">{{ formatMessage(messages.authors) }}</div>
          <div class="value">
            {{ formatNumber(stats?.authors ?? 0, false) }}
          </div>
        </div>
      </div>
    </section>

    <section class="universal-card">
      <div class="section-head">
        <h2>{{ formatMessage(messages.newProjects) }}</h2>
        <NuxtLink to="/moderation/projects" class="btn">
          {{ formatMessage(messages.openAll) }}<template v-if="projectsTotal !== null"> ({{ formatNumber(projectsTotal, false) }})</template>
          <RightArrowIcon aria-hidden="true" />
        </NuxtLink>
      </div>
      <ModerationProjectsList :limit="4" :show-controls="false" @update:total="projectsTotal = $event" />
    </section>

    <section class="universal-card">
      <div class="section-head">
        <h2>{{ formatMessage(messages.newUsers) }}</h2>
        <NuxtLink to="/moderation/users" class="btn">
          {{ formatMessage(messages.openAll) }}<template v-if="usersTotal !== null"> ({{ formatNumber(usersTotal, false) }})</template>
          <RightArrowIcon aria-hidden="true" />
        </NuxtLink>
      </div>
      <ModerationUsersList :limit="4" view-mode="grid" @update:total="usersTotal = $event" />
    </section>

    <section class="universal-card">
      <div class="section-head">
        <h2>{{ formatMessage(messages.recentMessages) }}</h2>
        <NuxtLink to="/moderation/messages" class="btn">
          {{ formatMessage(messages.openAll) }}<template v-if="messagesTotal !== null"> ({{ formatNumber(messagesTotal, false) }})</template>
          <RightArrowIcon aria-hidden="true" />
        </NuxtLink>
      </div>
      <ModerationMessagesList :limit="4" view-mode="grid" @update:total="messagesTotal = $event" />
    </section>
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { RightArrowIcon } from "@icmods/assets";
import { formatNumber } from "~/plugins/shorthands.js";
import ModerationProjectsList from "~/components/ui/moderation/ModerationProjectsList.vue";
import ModerationUsersList from "~/components/ui/moderation/ModerationUsersList.vue";
import ModerationMessagesList from "~/components/ui/moderation/ModerationMessagesList.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  pageTitle: { id: "moderation.overview.page-title", defaultMessage: "Staff overview — Inner Core Mods" },
  statistics: { id: "moderation.overview.statistics", defaultMessage: "Statistics" },
  projects: { id: "moderation.overview.projects", defaultMessage: "Projects" },
  versions: { id: "moderation.overview.versions", defaultMessage: "Versions" },
  files: { id: "moderation.overview.files", defaultMessage: "Files" },
  authors: { id: "moderation.overview.authors", defaultMessage: "Authors" },
  newProjects: { id: "moderation.overview.new-projects", defaultMessage: "New projects" },
  newUsers: { id: "moderation.overview.new-users", defaultMessage: "New users" },
  recentMessages: { id: "moderation.overview.recent-messages", defaultMessage: "Recent messages" },
  openAll: { id: "moderation.overview.open-all", defaultMessage: "View all" },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});

const { data: stats } = await useAsyncData("statistics", () => useBaseFetch("statistics"));
const projectsTotal = ref(null);
const usersTotal = ref(null);
const messagesTotal = ref(null);
</script>

<style scoped lang="scss">
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-card-sm);
  margin-bottom: var(--spacing-card-md);

  h2 {
    margin: 0;
  }

  .btn {
    text-decoration: none;
  }
}
</style>
