<template>
  <div class="moderation-projects experimental-styles-within">
    <div class="flex flex-wrap items-center gap-2 mb-3">
      <DropdownSelect
        v-slot="{ selected }"
        v-model="sort"
        class="!w-auto"
        :name="formatMessage(messages.sortName)"
        :options="sortOptions"
        :display-name="(opt) => sortOptions.find((s) => s.value === opt?.value)?.label ?? opt?.label"
      >
        <span class="font-semibold text-primary">{{ formatMessage(messages.sortLabel) }} </span>
        <span class="font-semibold text-secondary">{{ selected }}</span>
      </DropdownSelect>
      <DropdownSelect
        v-slot="{ selected }"
        v-model="projectType"
        class="!w-auto"
        :name="formatMessage(messages.typeName)"
        :options="typeOptions"
        :display-name="(opt) => typeOptions.find((t) => t.value === opt?.value)?.label ?? opt?.label"
      >
        <span class="font-semibold text-primary">{{ formatMessage(messages.typeLabel) }} </span>
        <span class="font-semibold text-secondary">{{ selected }}</span>
      </DropdownSelect>
      <ButtonStyled circular>
        <button
          type="button"
          v-tooltip="formatMessage(commonMessages[`${viewMode}InputView`])"
          :aria-label="formatMessage(commonMessages[`${viewMode}InputView`])"
          @click="toggleViewMode"
        >
          <GridIcon v-if="viewMode === 'grid'" aria-hidden="true" />
          <ListIcon v-else aria-hidden="true" />
        </button>
      </ButtonStyled>
      <Pagination
        v-if="paginated && pageCount > 1"
        :page="currentPage"
        :count="pageCount"
        class="mx-auto sm:ml-auto sm:mr-0"
        @switch-page="setPage"
      />
    </div>

    <div v-if="pending" class="flex justify-center py-8">
      <LogoAnimated />
    </div>
    <MascotMessage
      v-else-if="hits.length === 0"
      mood="clueless"
      :message="formatMessage(messages.empty)"
    />
    <div v-else :class="`project-list display-mode--${viewMode}`">
      <ProjectCard
        v-for="project in hits"
        :id="project.slug || project.id"
        :key="project.id"
        :name="project.name"
        :display="viewMode"
        :featured-image="getFeaturedImage(project)"
        :description="project.summary"
        :created-at="project.published"
        :updated-at="project.updated"
        :downloads="String(project.downloads ?? 0)"
        :follows="String(project.followers ?? 0)"
        :icon-url="project.icon_url"
        :categories="project.categories ?? []"
        :client-side="project.client_side"
        :server-side="project.server_side"
        :status="project.status"
        :type="inferProjectType(project)"
        :color="project.color"
        :show-updated-date="sort === 'updated'"
        :show-created-date="sort !== 'updated'"
      />
    </div>

    <div v-if="paginated && pageCount > 1" class="mt-4 flex justify-end">
      <Pagination :page="currentPage" :count="pageCount" @switch-page="setPage" />
    </div>
    <div v-else-if="viewAllLink && total > limit" class="mt-4 flex justify-end">
      <NuxtLink :to="viewAllLink" class="btn">
        {{ formatMessage(messages.viewAll, { total }) }}
      </NuxtLink>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { GridIcon, ListIcon } from "@icmods/assets";
import {
  ButtonStyled,
  DropdownSelect,
  MascotMessage,
  Pagination,
  commonMessages,
} from "@icmods/ui";
import ProjectCard from "~/components/ui/ProjectCard.vue";
import LogoAnimated from "~/components/brand/LogoAnimated.vue";

const props = defineProps({
  limit: {
    type: Number,
    default: 10,
  },
  paginated: {
    type: Boolean,
    default: false,
  },
  viewAllLink: {
    type: String,
    default: null,
  },
});

const app = useNuxtApp();
const { formatMessage } = useVIntl();
const messages = defineMessages({
  sortName: { id: "moderation.projects.sort.name", defaultMessage: "Sort by" },
  sortLabel: { id: "moderation.projects.sort.label", defaultMessage: "Sort by:" },
  sortCreated: { id: "moderation.projects.sort.created", defaultMessage: "Created" },
  sortUpdated: { id: "moderation.projects.sort.updated", defaultMessage: "Updated" },
  sortLatestVersion: { id: "moderation.projects.sort.latest-version", defaultMessage: "Latest version" },
  typeName: { id: "moderation.projects.type.name", defaultMessage: "Type" },
  typeLabel: { id: "moderation.projects.type.label", defaultMessage: "Type:" },
  typeAll: { id: "moderation.review.type.all", defaultMessage: "All" },
  typeMod: { id: "moderation.review.type.mod", defaultMessage: "Mods" },
  typeModpack: { id: "moderation.review.type.modpack", defaultMessage: "Modpacks" },
  typeServer: { id: "moderation.review.type.server", defaultMessage: "Servers" },
  empty: { id: "moderation.projects.empty", defaultMessage: "No projects found." },
  viewAll: { id: "moderation.overview.view-all", defaultMessage: "View all ({total})" },
});

const sortOptions = computed(() => [
  { value: "created", label: formatMessage(messages.sortCreated) },
  { value: "updated", label: formatMessage(messages.sortUpdated) },
  { value: "latest_version", label: formatMessage(messages.sortLatestVersion) },
]);

const typeOptions = computed(() => [
  { value: "all", label: formatMessage(messages.typeAll) },
  { value: "mod", label: formatMessage(messages.typeMod) },
  { value: "modpack", label: formatMessage(messages.typeModpack) },
  { value: "server", label: formatMessage(messages.typeServer) },
]);

const sort = ref(sortOptions.value[0]);
const projectType = ref(typeOptions.value[0]);
const viewMode = ref("list");
const currentPage = ref(1);

const sortValue = computed(() => sort.value?.value ?? "created");
const typeValue = computed(() => projectType.value?.value ?? "all");
const offset = computed(() => (props.paginated ? (currentPage.value - 1) * props.limit : 0));

const { data, pending, refresh } = await useAsyncData(
  `moderation/recent_projects/${props.limit}/${props.paginated}`,
  () =>
    useBaseFetch(
      `moderation/recent_projects?sort=${encodeURIComponent(sortValue.value)}&project_type=${encodeURIComponent(typeValue.value)}&offset=${offset.value}&limit=${props.limit}`,
      { internal: true },
    ),
);

const hits = computed(() => data.value?.hits ?? []);
const total = computed(() => data.value?.total ?? 0);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / props.limit)));

watch([sortValue, typeValue], () => {
  currentPage.value = 1;
  refresh();
});

function setPage(page) {
  currentPage.value = page;
  refresh();
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function toggleViewMode() {
  viewMode.value = viewMode.value === "grid" ? "list" : "grid";
}

function inferProjectType(project) {
  const rawType = project.project_types?.[0] ?? project.project_type ?? "mod";
  return app.$getProjectTypeForUrl?.(rawType, project.loaders) ?? rawType;
}

function getFeaturedImage(project) {
  if (!Array.isArray(project.gallery) || project.gallery.length === 0) return null;
  return project.gallery.find((g) => g.featured)?.url ?? project.gallery[0]?.url ?? null;
}
</script>

<style scoped lang="scss">
:deep(.project-card) {
  background-color: var(--color-bg);
  box-shadow: none;

  .icon {
    img,
    svg {
      background-color: var(--color-raised-bg);
    }
  }
}

:deep(.display-mode--grid .project-card .icon) {
  img,
  svg {
    box-shadow:
      -2px -2px 0 2px var(--color-bg),
      2px -2px 0 2px var(--color-bg);
  }
}
</style>
