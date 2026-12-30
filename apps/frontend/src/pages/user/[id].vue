<template>
  <div v-if="user" class="experimental-styles-within">
    <ModalCreation ref="modal_creation" />
    <CollectionCreateModal ref="modal_collection_creation" />
    <NewModal v-if="auth.user && isStaff(auth.user)" ref="userDetailsModal" :header="formatMessage(extraMessages.userDetailsHeader)">
      <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-1">
          <span class="text-lg font-bold text-primary">{{ formatMessage(extraMessages.email) }}</span>
          <div>
            <span
              v-tooltip="formatMessage(user.email_verified ? extraMessages.emailVerified : extraMessages.emailNotVerified)"
              class="flex w-fit items-center gap-1"
            >
              <span>{{ user.email }}</span>
              <CheckIcon v-if="user.email_verified" class="h-4 w-4 text-brand" />
              <XIcon v-else class="h-4 w-4 text-red" />
            </span>
          </div>
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-lg font-bold text-primary"> {{ formatMessage(extraMessages.authProviders) }} </span>
          <span>{{ user.auth_providers.join(", ") }}</span>
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-lg font-bold text-primary"> {{ formatMessage(extraMessages.paymentMethods) }}</span>
          <span>
            <template v-if="user.payout_data?.paypal_address">
              Paypal ({{ user.payout_data.paypal_address }} - {{ user.payout_data.paypal_country }})
            </template>
            <template v-if="user.payout_data?.paypal_address && user.payout_data?.venmo_address">
              ,
            </template>
            <template v-if="user.payout_data?.venmo_address">
              Venmo ({{ user.payout_data.venmo_address }})
            </template>
          </span>
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-lg font-bold text-primary"> {{ formatMessage(extraMessages.hasPassword) }} </span>
          <span>
            {{ formatMessage(user.has_password ? extraMessages.yes : extraMessages.no) }}
          </span>
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-lg font-bold text-primary"> {{ formatMessage(extraMessages.hasTotp) }} </span>
          <span>
            {{ formatMessage(user.has_totp ? extraMessages.yes : extraMessages.no) }}
          </span>
        </div>
      </div>
    </NewModal>
    <div class="new-page sidebar" :class="{ 'alt-layout': cosmetics.leftContentLayout }">
      <div class="normal-page__header py-4">
        <ContentPageHeader>
          <template #icon>
            <Avatar :src="user.avatar_url" :alt="user.username" size="96px" circle />
          </template>
          <template #title>
            {{ user.username }}
          </template>
          <template #summary>
            {{
              user.bio
                ? user.bio
                : projects.length === 0
                  ? formatMessage(extraMessages.defaultUserBio)
                  : formatMessage(extraMessages.defaultCreatorBio)
            }}
          </template>
          <template #stats>
            <div
              class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold"
            >
              <BoxIcon class="h-6 w-6 text-secondary" />
              {{ formatCompactNumber(projects?.length || 0) }}
              {{ formatMessage(extraMessages.projectsWord, { count: projects?.length || 0 }) }}
            </div>
            <div
              class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold"
            >
              <DownloadIcon class="h-6 w-6 text-secondary" />
              {{ formatCompactNumber(sumDownloads) }}
              {{ formatMessage(extraMessages.downloadsWord, { count: sumDownloads >= 1000 ? 5 : sumDownloads }) }}
            </div>
            <div
              v-tooltip="
                formatDateTime(user.created)
              "
              class="flex items-center gap-2 font-semibold"
            >
              <CalendarIcon class="h-6 w-6 text-secondary" />
              {{ formatMessage(extraMessages.joinedWord) }}
              {{ formatRelativeTime(user.created) }}
            </div>
          </template>
          <template #actions>
            <ButtonStyled size="large">
              <NuxtLink v-if="auth.user && auth.user.id === user.id" to="/settings/profile">
                <EditIcon aria-hidden="true" />
                {{ formatMessage(commonMessages.editButton) }}
              </NuxtLink>
            </ButtonStyled>
            <ButtonStyled size="large" circular type="transparent">
              <OverflowMenu
                :options="[
                  {
                    id: 'manage-projects',
                    action: () => navigateTo('/dashboard/projects'),
                    hoverOnly: true,
                    shown: auth.user && auth.user.id === user.id,
                  },
                  { divider: true, shown: auth.user && auth.user.id === user.id },
                  {
                    id: 'report',
                    action: () => (auth.user ? reportUser(user.id) : navigateTo('/auth/sign-in')),
                    color: 'red',
                    hoverOnly: true,
                    shown: auth.user?.id !== user.id,
                  },
                  { id: 'copy-id', action: () => copyId() },
                  {
                    id: 'open-billing',
                    action: () => navigateTo(`/admin/billing/${user.id}`),
                    shown: auth.user && isStaff(auth.user),
                  },
                  {
                    id: 'open-info',
                    action: () => $refs.userDetailsModal.show(),
                    shown: auth.user && isStaff(auth.user),
                  },
                ]"
                :aria-label="formatMessage(extraMessages.moreOptions)"
              >
                <MoreVerticalIcon aria-hidden="true" />
                <template #manage-projects>
                  <BoxIcon aria-hidden="true" />
                  {{ formatMessage(messages.profileManageProjectsButton) }}
                </template>
                <template #report>
                  <ReportIcon aria-hidden="true" />
                  {{ formatMessage(commonMessages.reportButton) }}
                </template>
                <template #copy-id>
                  <ClipboardCopyIcon aria-hidden="true" />
                  {{ formatMessage(commonMessages.copyIdButton) }}
                </template>
                <template #open-billing>
                  <CurrencyIcon aria-hidden="true" />
                  {{ formatMessage(messages.billingButton) }}
                </template>
                <template #open-info>
                  <InfoIcon aria-hidden="true" />
                  {{ formatMessage(messages.infoButton) }}
                </template>
              </OverflowMenu>
            </ButtonStyled>
          </template>
        </ContentPageHeader>
      </div>
      <div class="normal-page__content">
        <NavTabs
          v-if="navLinks.length >= 2 || (projects.length > 0 && isProjectsTab)"
          class="mb-4"
          :links="navLinks"
          :full-width="hasTabActions"
        >
          <template v-if="showViewToggle" #actions>
            <ViewModeToggle
              :mode="cosmetics.searchDisplayMode.user || 'list'"
              size="nav"
              @click="cycleSearchDisplayMode()"
            />
          </template>
        </NavTabs>
        <div v-if="projects.length > 0">
          <div
            v-if="isProjectsTab"
            :class="'project-list display-mode--' + cosmetics.searchDisplayMode.user"
          >
            <ProjectCard
              v-for="project in (route.params.projectType !== undefined
                ? projects.filter(
                    (x) =>
                      x.project_type ===
                      route.params.projectType.replace(/s$/, ''),
                  )
                : projects
              )
                .slice()
                .sort((a, b) => b.downloads - a.downloads)"
              :id="project.slug || project.id"
              :key="project.id"
              :name="project.title"
              :display="cosmetics.searchDisplayMode.user"
              :featured-image="project.gallery.find((element) => element.featured)?.url"
              :description="project.description"
              :created-at="project.published"
              :updated-at="project.updated"
              :downloads="project.downloads.toString()"
              :follows="project.followers.toString()"
              :icon-url="project.icon_url"
              :categories="project.categories"
              :client-side="project.client_side"
              :server-side="project.server_side"
              :status="
                project.status === 'low_quality' ||
                (auth.user && (auth.user.id === user.id || tags.staffRoles.includes(auth.user.role)))
                  ? project.status
                  : null
              "
              :type="project.project_type"
              :color="project.color"
            />
          </div>
        </div>
        <MascotMessage v-else-if="isProjectsTab" mood="clueless">
          <template #message>
            <IntlFormatted v-if="auth.user && auth.user.id === user.id" :message-id="messages.profileNoProjectsAuthLabel">
              <template #create-link="{ children }">
                <a class="link" @click.prevent="$refs.modal_creation.show()">
                  <component :is="() => children" />
                </a>
              </template>
            </IntlFormatted>
            <span v-else>{{ formatMessage(messages.profileNoProjectsLabel) }}</span>
          </template>
        </MascotMessage>
        <div
          v-if="isCollectionsTab && collections.length > 0"
          :class="'collections-list display-mode--' + (cosmetics.searchDisplayMode.user || 'list')"
        >
          <nuxt-link
            v-for="collection in collections"
            :key="collection.id"
            :to="`/collection/${collection.id}`"
            class="card collection-item"
          >
            <div class="collection">
              <Avatar :src="collection.icon_url" class="icon" />
              <div class="details">
                <h2 class="title">{{ collection.name }}</h2>
                <div class="stats">
                  <LibraryIcon aria-hidden="true" />
                  {{ formatMessage(extraMessages.collectionWord) }}
                </div>
              </div>
            </div>
            <div class="description">
              {{ collection.description }}
            </div>
            <div class="stat-bar">
              <div class="stats"><BoxIcon /> {{ collection.projects?.length || 0 }} {{ formatMessage(extraMessages.projectsWord, { count: collection.projects?.length || 0 }) }}</div>
              <div class="stats">
                <template v-if="collection.status === 'listed'">
                  <WorldIcon />
                  <span> {{ formatMessage(commonMessages.publicLabel) }} </span>
                </template>
                <template v-else-if="collection.status === 'unlisted'">
                  <LinkIcon />
                  <span> {{ formatMessage(commonMessages.unlistedLabel) }} </span>
                </template>
                <template v-else-if="collection.status === 'private'">
                  <LockIcon />
                  <span> {{ formatMessage(commonMessages.privateLabel) }} </span>
                </template>
                <template v-else-if="collection.status === 'rejected'">
                  <XIcon />
                  <span> {{ formatMessage(commonMessages.rejectedLabel) }} </span>
                </template>
              </div>
            </div>
          </nuxt-link>
        </div>
        <MascotMessage
          v-if="route.params.projectType === 'collections' && collections.length === 0"
          mood="clueless"
        >
          <template #message>
            <IntlFormatted v-if="auth.user && auth.user.id === user.id" :message-id="messages.profileNoCollectionsAuthLabel">
              <template #create-link="{ children }">
                <a
                  class="link"
                  @click.prevent="(event) => $refs.modal_collection_creation.show(event)"
                >
                  <component :is="() => children" />
                </a>
              </template>
            </IntlFormatted>
            <span v-else>{{ formatMessage(messages.profileNoCollectionsLabel) }}</span>
          </template>
        </MascotMessage>
        <section
          v-if="route.params.projectType === 'comments' && isModerator"
          class="universal-card"
        >
          <ModerationMessagesList :user-id="user.id" :limit="20" paginated />
        </section>
      </div>
      <div class="normal-page__sidebar">
        <div v-if="organizations.length > 0" class="card flex-card">
          <h2 class="text-lg text-contrast">{{ formatMessage(messages.profileOrganizations) }}</h2>
          <div class="flex flex-wrap gap-2">
            <nuxt-link
              v-for="org in organizations"
              :key="org.id"
              v-tooltip="org.name"
              class="organization"
              :to="`/organization/${org.slug}`"
            >
              <Avatar :src="org.icon_url" :alt="formatMessage(extraMessages.orgIconAlt, { name: org.name })" size="3rem" />
            </nuxt-link>
          </div>
        </div>
        <div v-if="visibleBadges.length > 0" class="card flex-card">
          <h2 class="text-lg text-contrast">{{ formatMessage(messages.profileBadges) }}</h2>
          <div class="flex flex-wrap gap-2">
            <div v-for="badge in visibleBadges" :key="badge">
              <DeveloperBadge v-if="badge === 'developer'" class="h-14 w-14" />
              <ModeratorBadge v-else-if="badge === 'moderator'" class="h-14 w-14" />
              <LegendaryMillionBadge v-else-if="badge === 'legendary-million'" class="h-14 w-14" />
              <AdopterBadge v-else-if="badge === 'adopter'" class="h-14 w-14" />
              <ModdingPioneerBadge v-else-if="badge === 'modding-pioneer'" class="h-14 w-14" />
              <MightyServantBadge v-else-if="badge === 'mighty-servant'" class="h-14 w-14" />
            </div>
          </div>
        </div>
        <!-- <AdPlaceholder
          v-if="!auth.user || !isPermission(auth.user.badges, 1 << 0) || flags.showAdsWithPlus"
        /> -->
      </div>
    </div>
  </div>
</template>
<script setup>
import {
  LibraryIcon,
  BoxIcon,
  MessageIcon,
  PackageOpenIcon,
  ServerIcon,
  LinkIcon,
  LockIcon,
  XIcon,
  CalendarIcon,
  DownloadIcon,
  ClipboardCopyIcon,
  MoreVerticalIcon,
  CurrencyIcon,
  InfoIcon,
  CheckIcon,
} from "@icmods/assets";
import {
  OverflowMenu,
  ButtonStyled,
  ContentPageHeader,
  MascotMessage,
  commonMessages,
  NewModal,
  useDateFormat,
} from "@icmods/ui";
import { isStaff } from "~/helpers/users.js";
import NavTabs from "~/components/ui/NavTabs.vue";
import ViewModeToggle from "~/components/ui/ViewModeToggle.vue";
import ProjectCard from "~/components/ui/ProjectCard.vue";
import ModerationMessagesList from "~/components/ui/moderation/ModerationMessagesList.vue";
import { reportUser } from "~/utils/report-helpers.ts";

import DeveloperBadge from "~/assets/images/badges/developer.svg?component";
import ModeratorBadge from "~/assets/images/badges/moderator.svg?component";
import LegendaryMillionBadge from "~/assets/images/badges/legendary-million.svg?component";
import AdopterBadge from "~/assets/images/badges/adopter.svg?component";
import ModdingPioneerBadge from "~/assets/images/badges/modding-pioneer.svg?component";
import MightyServantBadge from "~/assets/images/badges/mighty-servant.svg?component";

import ReportIcon from "~/assets/images/utils/report.svg?component";

import EditIcon from "~/assets/images/utils/edit.svg?component";
import WorldIcon from "~/assets/images/utils/world.svg?component";
import ModalCreation from "~/components/ui/ModalCreation.vue";
import Avatar from "~/components/ui/Avatar.vue";
import CollectionCreateModal from "~/components/ui/CollectionCreateModal.vue";
import AdPlaceholder from "~/components/ui/AdPlaceholder.vue";

const data = useNuxtApp();
const route = useNativeRoute();
const vintl = useVIntl();
const { formatMessage } = vintl;
const formatCompactNumber = useCompactNumber();
const formatRelativeTime = useRelativeTime();
const { formatDateTime } = useDateFormat();

const auth = await useAuth();
const cosmetics = useCosmetics();
const tags = useTags();
const flags = useFeatureFlags();

const extraMessages = defineMessages({
  userDetailsHeader: { id: "profile.details-modal.title", defaultMessage: "User details" },
  email: { id: "profile.details-modal.email", defaultMessage: "Email" },
  emailVerified: { id: "profile.details-modal.email-verified", defaultMessage: "Email verified" },
  emailNotVerified: { id: "profile.details-modal.email-not-verified", defaultMessage: "Email not verified" },
  authProviders: { id: "profile.details-modal.auth-providers", defaultMessage: "Auth providers" },
  paymentMethods: { id: "profile.details-modal.payment-methods", defaultMessage: "Payment methods" },
  hasPassword: { id: "profile.details-modal.has-password", defaultMessage: "Has password" },
  hasTotp: { id: "profile.details-modal.has-totp", defaultMessage: "Has TOTP" },
  yes: { id: "profile.common.yes", defaultMessage: "Yes" },
  no: { id: "profile.common.no", defaultMessage: "No" },
  defaultUserBio: { id: "profile.bio.default-user", defaultMessage: "User on Inner Core Mods." },
  defaultCreatorBio: { id: "profile.bio.default-creator", defaultMessage: "Creator on Inner Core Mods." },
  projectsWord: { id: "profile.stats.projects-word", defaultMessage: "{count, plural, one {project} other {projects}}" },
  downloadsWord: { id: "profile.stats.downloads-word", defaultMessage: "{count, plural, one {download} other {downloads}}" },
  joinedWord: { id: "profile.stats.joined-word", defaultMessage: "Joined" },
  moreOptions: { id: "profile.button.more-options", defaultMessage: "More options" },
  collectionWord: { id: "profile.label.collection", defaultMessage: "Collection" },
  orgIconAlt: { id: "profile.organization.icon-alt", defaultMessage: "Icon for {name}" },
  commentsTab: { id: "project.comments.title", defaultMessage: "Comments" },
});

const messages = defineMessages({
  profileProjectsStats: {
    id: "profile.stats.projects",
    defaultMessage:
      "{count, plural, one {<stat>{count}</stat> project} other {<stat>{count}</stat> projects}}",
  },
  profileDownloadsStats: {
    id: "profile.stats.downloads",
    defaultMessage:
      "{count, plural, one {<stat>{count}</stat> project download} other {<stat>{count}</stat> project downloads}}",
  },
  profileProjectsFollowersStats: {
    id: "profile.stats.projects-followers",
    defaultMessage:
      "{count, plural, one {<stat>{count}</stat> project follower} other {<stat>{count}</stat> project followers}}",
  },
  profileJoinedAt: {
    id: "profile.joined-at",
    defaultMessage: "Joined <date>{ago}</date>",
  },
  profileUserId: {
    id: "profile.user-id",
    defaultMessage: "User ID: {id}",
  },
  profileDetails: {
    id: "profile.label.details",
    defaultMessage: "Details",
  },
  profileOrganizations: {
    id: "profile.label.organizations",
    defaultMessage: "Organizations",
  },
  profileBadges: {
    id: "profile.label.badges",
    defaultMessage: "Badges",
  },
  profileManageProjectsButton: {
    id: "profile.button.manage-projects",
    defaultMessage: "Manage projects",
  },
  profileMetaDescription: {
    id: "profile.meta.description",
    defaultMessage: "Download {username}'s projects on Inner Core Mods",
  },
  profileMetaDescriptionWithBio: {
    id: "profile.meta.description-with-bio",
    defaultMessage: "{bio} - Download {username}'s projects on Inner Core Mods",
  },
  profileNoProjectsLabel: {
    id: "profile.label.no-projects",
    defaultMessage: "This user has no projects!",
  },
  profileNoProjectsAuthLabel: {
    id: "profile.label.no-projects-auth",
    defaultMessage:
      "You don't have any projects.\nWould you like to <create-link>create one</create-link>?",
  },
  profileNoCollectionsLabel: {
    id: "profile.label.no-collections",
    defaultMessage: "This user has no collections!",
  },
  profileNoCollectionsAuthLabel: {
    id: "profile.label.no-collections-auth",
    defaultMessage:
      "You don't have any collections.\nWould you like to <create-link>create one</create-link>?",
  },
  billingButton: {
    id: "profile.button.billing",
    defaultMessage: "Manage user billing",
  },
  infoButton: {
    id: "profile.button.info",
    defaultMessage: "View user details",
  },
  userNotFoundError: {
    id: "profile.error.not-found",
    defaultMessage: "User not found",
  },
});

let user, projects, organizations, collections;
try {
  [{ data: user }, { data: projects }, { data: organizations }, { data: collections }] =
    await Promise.all([
      useAsyncData(`user/${route.params.id}`, () => useBaseFetch(`user/${route.params.id}`)),
      useAsyncData(
        `user/${route.params.id}/projects`,
        () => useBaseFetch(`user/${route.params.id}/projects`),
        {
          transform: (projects) => {
            for (const project of projects) {
              project.categories = project.categories.concat(project.loaders);
              project.project_type = data.$getProjectTypeForUrl(
                project.project_type,
                project.categories,
                tags.value,
              );
            }

            return projects;
          },
        },
      ),
      useAsyncData(`user/${route.params.id}/organizations`, () =>
        useBaseFetch(`user/${route.params.id}/organizations`, {
          apiVersion: 3,
        }),
      ),
      useAsyncData(`user/${route.params.id}/collections`, () =>
        useBaseFetch(`user/${route.params.id}/collections`, { apiVersion: 3 }),
      ),
    ]);
} catch {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(messages.userNotFoundError),
  });
}

if (!user.value) {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(messages.userNotFoundError),
  });
}

if (user.value.username !== route.params.id) {
  await navigateTo(`/user/${user.value.username}`, { redirectCode: 301 });
}

const title = computed(() => `${user.value.username} — Inner Core Mods`);
const description = computed(() =>
  user.value.bio
    ? formatMessage(messages.profileMetaDescriptionWithBio, {
        bio: user.value.bio,
        username: user.value.username,
      })
    : formatMessage(messages.profileMetaDescription, { username: user.value.username }),
);

useSeoMeta({
  title: () => title.value,
  description: () => description.value,
  ogTitle: () => title.value,
  ogDescription: () => description.value,
  ogImage: () => user.value.avatar_url ?? "https://cdn.inner-core.org/artwork/placeholder.png",
});

const projectTypes = computed(() => {
  const obj = {};

  if (collections.value.length > 0) {
    obj.collection = true;
  }

  for (const project of projects.value) {
    obj[project.project_type] = true;
  }

  delete obj.project;

  return Object.keys(obj);
});
const sumDownloads = computed(() => {
  let sum = 0;

  for (const project of projects.value) {
    sum += project.downloads;
  }

  return sum;
});

const joinDate = computed(() => new Date(user.value.created));
const MIGRATION_TO_NETHER_UPDATE_DATE = new Date("2021-02-03T15:04:00.000Z");
const MIGRATION_TO_HORIZON_DATE = new Date("2020-04-18T15:13:00.000Z");

const badges = computed(() => {
  const badges = [];

  if (user.value.role === "admin") {
    badges.push("developer");
  }

  if (user.value.role === "moderator") {
    badges.push("moderator");
  }

  if (isPermission(user.value.badges, 1 << 1)) {
    badges.push("adopter");
  }

  if (sumDownloads.value > 1000000) {
    badges.push("legendary-million");
  }

  if (isPermission(user.value.badges, 1 << 2) || joinDate.value < MIGRATION_TO_HORIZON_DATE) {
    badges.push("modding-pioneer");
  } else if (
    isPermission(user.value.badges, 1 << 3) ||
    joinDate.value < MIGRATION_TO_NETHER_UPDATE_DATE
  ) {
    badges.push("horizoneer");
  }

  if (isPermission(user.value.badges, 1 << 4)) {
    badges.push("mighty-servant");
  }

  return badges;
});

const RENDERABLE_BADGES = new Set([
  "developer",
  "moderator",
  "legendary-million",
  "adopter",
  "modding-pioneer",
  "mighty-servant",
]);

const visibleBadges = computed(() => badges.value.filter((badge) => RENDERABLE_BADGES.has(badge)));

async function copyId() {
  await navigator.clipboard.writeText(user.value.id);
}

function cycleSearchDisplayMode() {
  cosmetics.value.searchDisplayMode.user =
    cosmetics.value.searchDisplayMode.user === "grid" ? "list" : "grid";
}

const PROJECT_TYPE_ICONS = {
  mod: markRaw(BoxIcon),
  modpack: markRaw(PackageOpenIcon),
  server: markRaw(ServerIcon),
  collection: markRaw(LibraryIcon),
};

const isModerator = computed(() => Boolean(auth.value?.user && isStaff(auth.value.user)));
const isCollectionsTab = computed(() => route.params.projectType === "collections");
const isProjectsTab = computed(() => !["collections", "comments"].includes(route.params.projectType));
const hasTabActions = computed(() => projects.value.length > 0 || collections.value.length > 0);
const showViewToggle = computed(
  () =>
    (isProjectsTab.value && projects.value.length > 0) ||
    (isCollectionsTab.value && collections.value.length > 0),
);

const navLinks = computed(() => {
  const links = [
    {
      label: formatMessage(commonMessages.allProjectType),
      href: `/user/${user.value.username}`,
    },
    ...projectTypes.value
      .map((x) => {
        return {
          label: formatMessage(getProjectTypeMessage(x, true)),
          href: `/user/${user.value.username}/${x}s`,
          icon: PROJECT_TYPE_ICONS[x],
        };
      })
      .slice()
      .sort((a, b) => a.label.localeCompare(b.label)),
  ];
  if (isModerator.value) {
    links.push({
      label: formatMessage(extraMessages.commentsTab),
      href: `/user/${user.value.username}/comments`,
      icon: markRaw(MessageIcon),
    });
  }
  return links;
});
</script>
<script>
export default defineNuxtComponent({
  methods: {},
});
</script>

<style lang="scss" scoped>
.collections-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);

  @media screen and (max-width: 800px) {
    grid-template-columns: repeat(1, 1fr);
  }

  gap: var(--gap-lg);

  .collection-item {
    display: flex;
    flex-direction: column;
    gap: var(--gap-md);
  }

  .description {
    // Grow to take up remaining space
    flex-grow: 1;

    color: var(--color-text);
    font-size: 16px;
  }

  .stat-bar {
    display: flex;
    align-items: center;
    gap: var(--gap-md);
    margin-top: auto;
  }

  .stats {
    display: flex;
    align-items: center;
    gap: var(--gap-xs);

    svg {
      color: var(--color-secondary);
    }
  }

  .collection {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--gap-md);

    .icon {
      width: 100% !important;
      height: 6rem !important;
      max-width: unset !important;
      max-height: unset !important;
      aspect-ratio: 1 / 1;
      object-fit: cover;
    }

    .details {
      display: flex;
      flex-direction: column;
      gap: var(--gap-sm);

      .title {
        color: var(--color-contrast);
        font-weight: 600;
        font-size: var(--font-size-lg);
        margin: 0;
      }
    }
  }
}


.collections-list.display-mode--list {
    grid-template-columns: 1fr;
    gap: var(--gap-md);

    .collection-item {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-rows: auto auto;
      column-gap: var(--gap-md);
      row-gap: var(--gap-xs);
      align-items: start;
    }

    .collection {
      display: contents;

      .icon {
        grid-column: 1;
        grid-row: 1 / 3;
        width: 4.5rem !important;
        height: 4.5rem !important;
      }

      .details {
        grid-column: 2;
        grid-row: 1;
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--gap-sm);
      }
    }

    .description {
      grid-column: 2;
      grid-row: 2;
      flex-grow: 0;
      color: var(--color-base);
      font-size: 15px;
    }

    .stat-bar {
      grid-column: 3;
      grid-row: 1 / 3;
      flex-direction: column;
      align-items: flex-end;
      justify-content: center;
      gap: var(--gap-xs);
      margin-top: 0;
      white-space: nowrap;
    }

    @media screen and (max-width: 640px) {
      .collection-item {
        grid-template-columns: auto minmax(0, 1fr);
      }

      .stat-bar {
        grid-column: 1 / -1;
        grid-row: 3;
        flex-direction: row;
        align-items: center;
        justify-content: flex-start;
        gap: var(--gap-md);
      }
    }
  }
</style>
