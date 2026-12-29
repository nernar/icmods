<template>
  <div
    v-if="organization"
    class="experimental-styles-within new-page sidebar"
    :class="{ 'alt-layout': cosmetics.leftContentLayout || routeHasSettings }"
  >
    <ModalCreation ref="modal_creation" :organization-id="organization.id" />
    <template v-if="routeHasSettings">
      <div class="normal-page__sidebar">
        <div class="universal-card">
          <Breadcrumbs
            :current-title="formatMessage(messages.settings)"
            :link-stack="[
              { href: `/dashboard/organizations`, label: formatMessage(messages.organizations) },
              {
                href: `/organization/${organization.slug}`,
                label: organization.name,
                allowTrimming: true,
              },
            ]"
          />
          <div class="page-header__settings">
            <Avatar size="sm" :src="organization.icon_url" />
            <div class="title-section">
              <h2 class="settings-title">
                <nuxt-link :to="`/organization/${organization.slug}/settings`">
                  {{ organization.name }}
                </nuxt-link>
              </h2>
              <span>
                {{ formatMessage(messages.membersCount, { count: acceptedMembers?.length || 0 }) }}

              </span>
            </div>
          </div>

          <h2>{{ formatMessage(messages.orgSettings) }}</h2>

          <NavStack>
            <NavStackItem :link="`/organization/${organization.slug}/settings`" :label="formatMessage(messages.overview)">
              <SettingsIcon />
            </NavStackItem>
            <NavStackItem
              :link="`/organization/${organization.slug}/settings/members`"
              :label="formatMessage(messages.members)"
            >
              <UsersIcon />
            </NavStackItem>
            <NavStackItem
              :link="`/organization/${organization.slug}/settings/projects`"
              :label="formatMessage(messages.projects)"
            >
              <BoxIcon />
            </NavStackItem>
            <NavStackItem
              :link="`/organization/${organization.slug}/settings/analytics`"
              :label="formatMessage(messages.analytics)"
            >
              <ChartIcon />
            </NavStackItem>
          </NavStack>
        </div>
      </div>
      <div class="normal-page__content">
        <NuxtPage />
      </div>
    </template>
    <template v-else>
      <div class="normal-page__header py-4">
        <ContentPageHeader>
          <template #icon>
            <Avatar :src="organization.icon_url" :alt="organization.name" size="96px" />
          </template>
          <template #title>
            {{ organization.name }}
          </template>
          <template #title-suffix>
            <div class="ml-1 flex items-center gap-2 font-semibold">
              <OrganizationIcon /> {{ formatMessage(messages.organization) }}
            </div>
          </template>
          <template #summary>
            {{ organization.description }}
          </template>
          <template #stats>
            <div
              class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold"
            >
              <UsersIcon class="h-6 w-6 text-secondary" />
              {{ formatCompactNumber(acceptedMembers?.length || 0) }}
              {{ formatMessage(messages.membersWord, { count: acceptedMembers?.length || 0 }) }}
            </div>
            <div
              class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold"
            >
              <BoxIcon class="h-6 w-6 text-secondary" />
              {{ formatCompactNumber(projects?.length || 0) }}
              {{ formatMessage(messages.projectsWord, { count: projects?.length || 0 }) }}
            </div>
            <div class="flex items-center gap-2 font-semibold">
              <DownloadIcon class="h-6 w-6 text-secondary" />
              {{ formatCompactNumber(sumDownloads) }}
              {{ formatMessage(messages.downloadsWord, { count: sumDownloads >= 1000 ? 5 : sumDownloads }) }}
            </div>
          </template>
          <template #actions>
            <ButtonStyled v-if="auth.user && currentMember" size="large">
              <NuxtLink :to="`/organization/${organization.slug}/settings`">
                <SettingsIcon aria-hidden="true" />
                {{ formatMessage(messages.manage) }}
              </NuxtLink>
            </ButtonStyled>
            <ButtonStyled size="large" circular type="transparent">
              <OverflowMenu
                :options="[
                  {
                    id: 'manage-projects',
                    action: () =>
                      navigateTo('/organization/' + organization.slug + '/settings/projects'),
                    hoverOnly: true,
                    shown: auth.user && currentMember,
                  },
                  { divider: true, shown: auth.user && currentMember },
                  { id: 'copy-id', action: () => copyId() },
                ]"
                :aria-label="formatMessage(messages.moreOptions)"
              >
                <MoreVerticalIcon aria-hidden="true" />
                <template #manage-projects>
                  <BoxIcon aria-hidden="true" />
                  {{ formatMessage(messages.manageProjects) }}
                </template>
                <template #copy-id>
                  <ClipboardCopyIcon aria-hidden="true" />
                  {{ formatMessage(commonMessages.copyIdButton) }}
                </template>
              </OverflowMenu>
            </ButtonStyled>
          </template>
        </ContentPageHeader>
      </div>
      <div class="normal-page__sidebar">
        <!-- <AdPlaceholder
          v-if="!auth.user || !isPermission(auth.user.badges, 1 << 0) || flags.showAdsWithPlus"
        />

        -->
        <div class="card flex-card">
          <h2>{{ formatMessage(messages.members) }}</h2>
          <div class="details-list">
            <template v-for="member in acceptedMembers" :key="member.user.id">
              <nuxt-link
                class="details-list__item details-list__item--type-large"
                :to="`/user/${member.user.username}`"
              >
                <Avatar :src="member.user.avatar_url" circle />
                <div class="rows">
                  <span class="flex items-center gap-1">
                    {{ member.user.username }}
                    <CrownIcon
                      v-if="member.is_owner"
                      v-tooltip="formatMessage(messages.orgOwner)"
                      class="text-brand-orange"
                    />
                  </span>
                  <span class="details-list__item__text--style-secondary">
                    {{ member.role ? member.role : formatMessage(messages.memberDefaultRole) }}
                  </span>
                </div>
              </nuxt-link>
            </template>
          </div>
        </div>
      </div>
      <div class="normal-page__content">
        <div v-if="isInvited" class="universal-card information invited">
          <h2>{{ formatMessage(messages.inviteTitle, { name: organization.name }) }}</h2>
          <p>{{ formatMessage(messages.inviteDescription, { name: organization.name }) }}</p>
          <div class="input-group">
            <button class="iconified-button brand-button" @click="onAcceptInvite">
              <CheckIcon />{{ formatMessage(messages.accept) }}
            </button>
            <button class="iconified-button danger-button" @click="onDeclineInvite">
              <XIcon />{{ formatMessage(messages.decline) }}
            </button>
          </div>
        </div>
        <NavTabs
          v-if="navLinks.length >= 2 || projects?.length > 0"
          class="mb-4"
          :links="navLinks"
        >
          <template v-if="projects?.length > 0" #actions>
            <button
              v-tooltip="
                formatMessage(
                  commonMessages[`${cosmetics.searchDisplayMode.user || 'list'}InputView`],
                )
              "
              :aria-label="
                formatMessage(
                  commonMessages[`${cosmetics.searchDisplayMode.user || 'list'}InputView`],
                )
              "
              class="square-button !rounded-xl"
              @click="cycleSearchDisplayMode()"
            >
              <GridIcon v-if="cosmetics.searchDisplayMode.user === 'grid'" />
              <ListIcon v-else />
            </button>
          </template>
        </NavTabs>
        <template v-if="projects?.length > 0">
          <div :class="'project-list display-mode--' + (cosmetics.searchDisplayMode.user || 'list')">
            <ProjectCard
              v-for="project in (route.params.projectType !== undefined
                ? projects.filter((x) =>
                    x.project_types.includes(
                      route.params.projectType.replace(/s$/, ''),
                    ),
                  )
                : projects
              )
                .slice()
                .sort((a, b) => b.downloads - a.downloads)"
              :id="project.slug || project.id"
              :key="project.id"
              :name="project.name"
              :display="cosmetics.searchDisplayMode.user"
              :featured-image="project.gallery.find((element) => element.featured)?.url"
              project-type-url="project"
              :description="project.summary"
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
              :type="project.project_types[0] ?? 'project'"
              :color="project.color"
            />
          </div>
        </template>

        <MascotMessage v-else mood="clueless">
          <template #message>
            {{ formatMessage(messages.noProjects) }}
            <template v-if="isPermission(currentMember?.organization_permissions, 1 << 4)">
              {{ formatMessage(messages.wouldYouLikeTo) }}
              <a class="link" @click="$refs.modal_creation.show()">{{ formatMessage(messages.createOne) }}</a>?
            </template>
          </template>
        </MascotMessage>
      </div>
    </template>
  </div>
</template>

<script setup>
import {
  BoxIcon,
  GridIcon,
  ListIcon,
  PackageOpenIcon,
  ServerIcon,
  MoreVerticalIcon,
  UsersIcon,
  SettingsIcon,
  ChartIcon,
  CheckIcon,
  XIcon,
  ClipboardCopyIcon,
} from "@icmods/assets";
import {
  Avatar,
  ButtonStyled,
  Breadcrumbs,
  ContentPageHeader,
  MascotMessage,
  OverflowMenu,
  commonMessages,
} from "@icmods/ui";
import NavStack from "~/components/ui/NavStack.vue";
import NavStackItem from "~/components/ui/NavStackItem.vue";
import ModalCreation from "~/components/ui/ModalCreation.vue";

import ProjectCard from "~/components/ui/ProjectCard.vue";
import AdPlaceholder from "~/components/ui/AdPlaceholder.vue";

import OrganizationIcon from "~/assets/images/utils/organization.svg?component";
import DownloadIcon from "~/assets/images/utils/download.svg?component";
import CrownIcon from "~/assets/images/utils/crown.svg?component";
import { acceptTeamInvite, removeTeamMember } from "~/helpers/teams.js";
import NavTabs from "~/components/ui/NavTabs.vue";

const vintl = useVIntl();
const { formatMessage } = vintl;

const messages = defineMessages({
  settings: { id: "organization.settings", defaultMessage: "Settings" },
  organizations: { id: "organization.breadcrumb.organizations", defaultMessage: "Organizations" },
  membersCount: { id: "organization.members.count", defaultMessage: "{count, plural, one {{count} member} other {{count} members}}" },
  orgSettings: { id: "organization.settings.title", defaultMessage: "Organization settings" },
  overview: { id: "organization.nav.overview", defaultMessage: "Overview" },
  members: { id: "organization.nav.members", defaultMessage: "Members" },
  projects: { id: "organization.nav.projects", defaultMessage: "Projects" },
  analytics: { id: "organization.nav.analytics", defaultMessage: "Analytics" },
  organization: { id: "organization.label", defaultMessage: "Organization" },
  membersWord: { id: "organization.stats.members-word", defaultMessage: "{count, plural, one {member} other {members}}" },
  projectsWord: { id: "organization.stats.projects-word", defaultMessage: "{count, plural, one {project} other {projects}}" },
  downloadsWord: { id: "organization.stats.downloads-word", defaultMessage: "{count, plural, one {download} other {downloads}}" },
  manage: { id: "organization.button.manage", defaultMessage: "Manage" },
  moreOptions: { id: "organization.button.more-options", defaultMessage: "More options" },
  manageProjects: { id: "organization.button.manage-projects", defaultMessage: "Manage projects" },
  orgOwner: { id: "organization.member.owner-tooltip", defaultMessage: "Organization owner" },
  memberDefaultRole: { id: "organization.member.default-role", defaultMessage: "Member" },
  inviteTitle: { id: "organization.invite.title", defaultMessage: "Invitation to join {name}" },
  inviteDescription: { id: "organization.invite.description", defaultMessage: "You have been invited to join {name}." },
  accept: { id: "organization.invite.accept", defaultMessage: "Accept" },
  decline: { id: "organization.invite.decline", defaultMessage: "Decline" },
  noProjects: { id: "organization.empty.no-projects", defaultMessage: "This organization doesn't have any projects yet." },
  wouldYouLikeTo: { id: "organization.empty.would-you-like", defaultMessage: "Would you like to" },
  createOne: { id: "organization.empty.create-one", defaultMessage: "create one" },
  notFound: { id: "organization.error.not-found", defaultMessage: "Organization not found" },
  seoTitle: { id: "organization.seo.title", defaultMessage: "{name} - Organization" },
  seoDescription: { id: "organization.seo.description", defaultMessage: "{description} - View the organization {name} on Inner Core Mods" },
});

const formatCompactNumber = useCompactNumber();

const auth = await useAuth();
const user = await useUser();
const cosmetics = useCosmetics();
const route = useNativeRoute();
const tags = useTags();
const flags = useFeatureFlags();

let orgId = useRouteId();

// hacky way to show the edit button on the corner of the card.
const routeHasSettings = computed(() => route.path.includes("settings"));

const [
  { data: organization, refresh: refreshOrganization },
  { data: projects, refresh: refreshProjects },
] = await Promise.all([
  useAsyncData(`organization/${orgId}`, () =>
    useBaseFetch(`organization/${orgId}`, { apiVersion: 3 }),
  ),
  useAsyncData(
    `organization/${orgId}/projects`,
    () => useBaseFetch(`organization/${orgId}/projects`, { apiVersion: 3 }),
    {
      transform: (projects) => {
        for (const project of projects) {
          project.categories = project.categories.concat(project.loaders);

          if (project.mrpack_loaders) {
            project.categories = project.categories.concat(project.mrpack_loaders);
          }

          const singleplayer = project.singleplayer && project.singleplayer[0];
          const clientAndServer = project.client_and_server && project.client_and_server[0];
          const clientOnly = project.client_only && project.client_only[0];
          const serverOnly = project.server_only && project.server_only[0];

          // quick and dirty hack to show envs as legacy
          if (singleplayer && clientAndServer && !clientOnly && !serverOnly) {
            project.client_side = "required";
            project.server_side = "required";
          } else if (singleplayer && clientAndServer && clientOnly && !serverOnly) {
            project.client_side = "required";
            project.server_side = "unsupported";
          } else if (singleplayer && clientAndServer && !clientOnly && serverOnly) {
            project.client_side = "unsupported";
            project.server_side = "required";
          } else if (singleplayer && clientAndServer && clientOnly && serverOnly) {
            project.client_side = "optional";
            project.server_side = "optional";
          }
        }

        return projects;
      },
    },
  ),
]);

const refresh = async () => {
  await Promise.all([refreshOrganization(), refreshProjects()]);
};

if (!organization.value) {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(messages.notFound),
  });
}

// Filter accepted, sort by role, then by name and Owner role always goes first
const acceptedMembers = computed(() => {
  const acceptedMembers = organization.value.members?.filter((x) => x.accepted);
  const owner = acceptedMembers.find((x) => x.is_owner);
  const rest = acceptedMembers.filter((x) => !x.is_owner) || [];

  rest.sort((a, b) => {
    if (a.role === b.role) {
      return a.user.username.localeCompare(b.user.username);
    } else {
      return a.role.localeCompare(b.role);
    }
  });

  return owner ? [owner, ...rest] : rest;
});

const currentMember = computed(() => {
  if (auth.value.user && organization.value) {
    const member = organization.value.members.find((x) => x.user.id === auth.value.user.id);

    if (member) {
      return member;
    }

    if (tags.value.staffRoles.includes(auth.value.user.role)) {
      return {
        user: auth.value.user,
        role: auth.value.user.role,
        permissions: auth.value.user.role === "admin" ? 1023 : 12,
        accepted: true,
        payouts_split: 0,
        avatar_url: auth.value.user.avatar_url,
        name: auth.value.user.username,
      };
    }
  }

  return null;
});

const hasPermission = computed(() => {
  const EDIT_DETAILS = 1 << 2;
  return currentMember.value && (currentMember.value.permissions & EDIT_DETAILS) === EDIT_DETAILS;
});

const isInvited = computed(() => {
  return currentMember.value?.accepted === false;
});

const projectTypes = computed(() => {
  const obj = {};

  for (const project of projects.value) {
    obj[project.project_types[0] ?? "project"] = true;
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

const patchIcon = async (icon) => {
  const ext = icon.name.split(".").pop();
  await useBaseFetch(`organization/${organization.value.id}/icon`, {
    method: "PATCH",
    body: icon,
    query: { ext },
    apiVersion: 3,
  });
};

const deleteIcon = async () => {
  await useBaseFetch(`organization/${organization.value.id}/icon`, {
    method: "DELETE",
    apiVersion: 3,
  });
};

const patchOrganization = async (id, newData) => {
  await useBaseFetch(`organization/${id}`, {
    method: "PATCH",
    body: newData,
    apiVersion: 3,
  });

  if (newData.slug) {
    orgId = newData.slug;
  }
};

const onAcceptInvite = useClientTry(async () => {
  await acceptTeamInvite(organization.value.team_id);
  await refreshOrganization();
});

const onDeclineInvite = useClientTry(async () => {
  await removeTeamMember(organization.value.team_id, auth.value?.user.id);
  await refreshOrganization();
});

provide("organizationContext", {
  organization,
  projects,
  refresh,
  currentMember,
  hasPermission,
  patchIcon,
  deleteIcon,
  patchOrganization,
});

const title = computed(() => formatMessage(messages.seoTitle, { name: organization.value.name }));
const description = computed(() => formatMessage(messages.seoDescription, { description: organization.value.description, name: organization.value.name }));

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: organization.value.description,
  ogImage: organization.value.icon_url ?? "https://cdn.inner-core.org/artwork/placeholder.png",
});

function cycleSearchDisplayMode() {
  cosmetics.value.searchDisplayMode.user =
    cosmetics.value.searchDisplayMode.user === "grid" ? "list" : "grid";
}

const PROJECT_TYPE_ICONS = {
  mod: markRaw(BoxIcon),
  modpack: markRaw(PackageOpenIcon),
  server: markRaw(ServerIcon),
};

const navLinks = computed(() => [
  {
    label: formatMessage(commonMessages.allProjectType),
    href: `/organization/${organization.value.slug}`,
  },
  ...projectTypes.value
    .map((x) => {
      return {
        label: formatMessage(getProjectTypeMessage(x, true)),
        href: `/organization/${organization.value.slug}/${x}s`,
        icon: PROJECT_TYPE_ICONS[x],
      };
    })
    .slice()
    .sort((a, b) => a.label.localeCompare(b.label)),
]);

async function copyId() {
  await navigator.clipboard.writeText(organization.value.id);
}
</script>

<style scoped lang="scss">
.page-header__settings {
  display: flex;
  flex-direction: row;
  gap: var(--gap-md);
  margin-bottom: var(--gap-md);

  .title-section {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--gap-xs);
  }

  .settings-title {
    margin: 0 !important;
    font-size: var(--font-size-md);
  }
}

.page-header__icon {
  margin-block: 0 !important;
}

.universal-card {
  h1 {
    margin-bottom: var(--gap-md);
  }
}

.creator-list {
  display: flex;
  flex-direction: column;
  padding: var(--gap-xl);
  h3 {
    margin: 0 0 var(--gap-sm);
  }
  .creator {
    display: grid;
    gap: var(--gap-xs);
    background-color: var(--color-raised-bg);
    padding: var(--gap-sm);
    margin-left: -0.5rem;
    border-radius: var(--radius-lg);
    grid-template:
      "avatar name" auto
      "avatar role" auto
      / auto 1fr;
    p {
      margin: 0;
    }
    .name {
      grid-area: name;
      align-self: flex-end;
      margin-left: var(--gap-xs);
      font-weight: bold;

      display: flex;
      align-items: center;
      gap: 0.25rem;

      svg {
        color: var(--color-orange);
      }
    }

    .role {
      grid-area: role;
      align-self: flex-start;
      margin-left: var(--gap-xs);
    }

    .avatar {
      grid-area: avatar;
    }
  }
}

.secondary-stat {
  align-items: center;
  display: flex;
  margin-bottom: 0.8rem;
}

.secondary-stat__icon {
  height: 1rem;
  width: 1rem;
}

.secondary-stat__text {
  margin-left: 0.4rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.title {
  margin: var(--gap-md) 0 var(--spacing-card-xs) 0;
  font-size: var(--font-size-xl);
  color: var(--color-text-dark);
}

.organization-label {
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.organization-description {
  margin-top: var(--spacing-card-sm);
  margin-bottom: 0;
}

.title-and-link {
  display: flex;
  justify-content: space-between;
  align-items: center;
  h3 {
    margin: 0;
  }
  a {
    display: flex;
    align-items: center;
    gap: var(--gap-xs);
    color: var(--color-blue);
  }
}
.project-overview {
  gap: var(--gap-md);
  padding: var(--gap-xl);
  .project-card {
    padding: 0;
    border-radius: 0;
    background-color: transparent;
    box-shadow: none;
    :deep(.title) {
      font-size: var(--font-size-nm) !important;
    }
  }
}
.popout-heading {
  padding: var(--gap-sm) var(--gap-md);
  margin: 0;
  font-size: var(--font-size-md);
  color: var(--color-text);
}
.popout-checkbox {
  padding: var(--gap-sm) var(--gap-md);
}
</style>
