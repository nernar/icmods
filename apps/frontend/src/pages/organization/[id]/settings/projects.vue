<template>
  <div class="normal-page__content">
    <Modal ref="editLinksModal" :header="formatMessage(messages.editLinks)">
      <div class="universal-modal links-modal">
        <p>{{ formatMessage(messages.editLinksDescription) }}</p>
        <section class="links">
          <label
            for="issue-tracker-input"
            :title="formatMessage(messages.issueTrackerTitle)"
          >
            <span class="label__title">{{ formatMessage(messages.issueTracker) }}</span>
          </label>
          <div class="input-group shrink-first">
            <input
              id="issue-tracker-input"
              v-model="editLinks.issues.val"
              :disabled="editLinks.issues.clear"
              type="url"
              :placeholder="
                editLinks.issues.clear
                  ? formatMessage(messages.placeholderClearLink)
                  : formatMessage(messages.placeholderValidUrl)
              "
              maxlength="2048"
            />
            <Button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              class="square-button label-button"
              :data-active="editLinks.issues.clear"
              icon-only
              @click="editLinks.issues.clear = !editLinks.issues.clear"
            >
              <TrashIcon />
            </Button>
          </div>
          <label
            for="source-code-input"
            :title="formatMessage(messages.sourceCodeTitle)"
          >
            <span class="label__title">{{ formatMessage(messages.sourceCode) }}</span>
          </label>
          <div class="input-group shrink-first">
            <input
              id="source-code-input"
              v-model="editLinks.source.val"
              :disabled="editLinks.source.clear"
              type="url"
              maxlength="2048"
              :placeholder="
                editLinks.source.clear
                  ? formatMessage(messages.placeholderClearLink)
                  : formatMessage(messages.placeholderValidUrl)
              "
            />
            <Button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              :data-active="editLinks.source.clear"
              icon-only
              @click="editLinks.source.clear = !editLinks.source.clear"
            >
              <TrashIcon />
            </Button>
          </div>
          <label
            for="wiki-page-input"
            :title="formatMessage(messages.wikiPageTitle)"
          >
            <span class="label__title">{{ formatMessage(messages.wikiPage) }}</span>
          </label>
          <div class="input-group shrink-first">
            <input
              id="wiki-page-input"
              v-model="editLinks.wiki.val"
              :disabled="editLinks.wiki.clear"
              type="url"
              maxlength="2048"
              :placeholder="
                editLinks.wiki.clear
                  ? formatMessage(messages.placeholderClearLink)
                  : formatMessage(messages.placeholderValidUrl)
              "
            />
            <Button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              :data-active="editLinks.wiki.clear"
              icon-only
              @click="editLinks.wiki.clear = !editLinks.wiki.clear"
            >
              <TrashIcon />
            </Button>
          </div>
          <label
            for="discord-invite-input"
            :title="formatMessage(messages.discordInviteTitle)"
          >
            <span class="label__title">{{ formatMessage(messages.discordInvite) }}</span>
          </label>
          <div class="input-group shrink-first">
            <input
              id="discord-invite-input"
              v-model="editLinks.discord.val"
              :disabled="editLinks.discord.clear"
              type="url"
              maxlength="2048"
              :placeholder="
                editLinks.discord.clear
                  ? formatMessage(messages.placeholderClearLink)
                  : formatMessage(messages.placeholderValidDiscordUrl)
              "
            />
            <Button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              :data-active="editLinks.discord.clear"
              icon-only
              @click="editLinks.discord.clear = !editLinks.discord.clear"
            >
              <TrashIcon />
            </Button>
          </div>
        </section>
        <p>{{ formatMessage(messages.changesAppliedTo, { count: selectedProjects.length }) }}</p>
        <ul>
          <li
            v-for="project in selectedProjects.slice(
              0,
              editLinks.showAffected ? selectedProjects.length : 3,
            )"
            :key="project.id"
          >
            {{ project.name }}
          </li>
          <li v-if="!editLinks.showAffected && selectedProjects.length > 3">
            <strong>{{ formatMessage(messages.andMore, { count: selectedProjects.length - 3 }) }}</strong>
          </li>
        </ul>
        <Checkbox
          v-if="selectedProjects.length > 3"
          v-model="editLinks.showAffected"
          :label="editLinks.showAffected ? formatMessage(messages.less) : formatMessage(messages.more)"
          :description="formatMessage(messages.showAllLoaders)"
          :border="false"
          :collapsing-toggle-style="true"
        />
        <div class="push-right input-group">
          <Button @click="$refs.editLinksModal.hide()">
            <XIcon />
            {{ formatMessage(messages.cancel) }}
          </Button>
          <Button color="primary" @click="onBulkEditLinks">
            <SaveIcon />
            {{ formatMessage(messages.saveChanges) }}
          </Button>
        </div>
      </div>
    </Modal>
    <ModalCreation ref="modal_creation" :organization-id="organization.id" />
    <div class="universal-card">
      <h2>{{ formatMessage(messages.title) }}</h2>
      <div class="input-group">
        <Button color="primary" @click="$refs.modal_creation.show()">
          <PlusIcon />
          {{ formatMessage(commonMessages.createAProjectButton) }}
        </Button>
        <OrganizationProjectTransferModal
          :projects="usersOwnedProjects || []"
          @submit="onProjectTransferSubmit"
        />
      </div>
      <p v-if="sortedProjects.length < 1">
        {{ formatMessage(messages.emptyState) }}
      </p>
      <template v-else>
        <p>{{ formatMessage(messages.bulkEditHint) }}</p>
        <div class="input-group">
          <Button :disabled="selectedProjects.length === 0" @click="$refs.editLinksModal.show()">
            <EditIcon />
            {{ formatMessage(messages.editLinks) }}
          </Button>
          <div class="push-right">
            <div class="labeled-control-row">
              {{ formatMessage(messages.sortBy) }}
              <Multiselect
                v-model="sortBy"
                :searchable="false"
                class="small-select"
                :options="['Name', 'Status', 'Type']"
                :custom-label="getSortLabel"
                :close-on-select="true"
                :show-labels="false"
                :allow-empty="false"
                @update:model-value="
                  sortedProjects = updateSort(sortedProjects, sortBy, descending)
                "
              />
              <Button
                v-tooltip="
                  descending ? formatMessage(messages.descending) : formatMessage(messages.ascending)
                "
                class="square-button"
                icon-only
                @click="updateDescending()"
              >
                <SortDescendingIcon v-if="descending" />
                <SortAscendingIcon v-else />
              </Button>
            </div>
          </div>
        </div>
        <div class="table">
          <div class="table-head table-row">
            <div class="check-cell table-cell">
              <Checkbox
                :model-value="selectedProjects === sortedProjects"
                @update:model-value="
                  selectedProjects === sortedProjects
                    ? (selectedProjects = [])
                    : (selectedProjects = sortedProjects)
                "
              />
            </div>
            <div class="table-cell">{{ formatMessage(messages.columnIcon) }}</div>
            <div class="table-cell">{{ formatMessage(messages.columnName) }}</div>
            <div class="table-cell">{{ formatMessage(messages.columnId) }}</div>
            <div class="table-cell">{{ formatMessage(messages.columnType) }}</div>
            <div class="table-cell">{{ formatMessage(messages.columnStatus) }}</div>
            <div class="table-cell" />
          </div>
          <div v-for="project in sortedProjects" :key="`project-${project.id}`" class="table-row">
            <div class="check-cell table-cell">
              <Checkbox
                :disabled="(project.permissions & EDIT_DETAILS) === EDIT_DETAILS"
                :model-value="selectedProjects.includes(project)"
                @update:model-value="
                  selectedProjects.includes(project)
                    ? (selectedProjects = selectedProjects.filter((it) => it !== project))
                    : selectedProjects.push(project)
                "
              />
            </div>
            <div class="table-cell">
              <nuxt-link tabindex="-1" :to="`/project/${project.slug ? project.slug : project.id}`">
                <Avatar
                  :src="project.icon_url"
                  aria-hidden="true"
                  :alt="formatMessage(messages.iconAlt, { title: project.name })"
                  no-shadow
                />
              </nuxt-link>
            </div>

            <div class="table-cell">
              <span class="project-title">
                <IssuesIcon
                  v-if="project.moderator_message"
                  :aria-label="formatMessage(messages.moderatorMessageAria)"
                />

                <nuxt-link
                  class="hover-link wrap-as-needed"
                  :to="`/project/${project.slug ? project.slug : project.id}`"
                >
                  {{ project.name }}
                </nuxt-link>
              </span>
            </div>

            <div class="table-cell">
              <CopyCode :text="project.id" />
            </div>

            <div class="table-cell">
              <BoxIcon />
              <span>{{
                formatProjectTypeLabel(
                  $getProjectTypeForDisplay(project.project_types[0] ?? "project", project.loaders),
                )
              }}</span>
            </div>

            <div class="table-cell">
              <Badge v-if="project.status" :type="project.status" class="status" />
            </div>

            <div class="table-cell">
              <nuxt-link
                class="btn icon-only"
                :to="`/project/${project.slug ? project.slug : project.id}/settings`"
              >
                <SettingsIcon />
              </nuxt-link>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Multiselect } from "vue-multiselect";
import {
  BoxIcon,
  SettingsIcon,
  TrashIcon,
  IssuesIcon,
  PlusIcon,
  XIcon,
  EditIcon,
  SaveIcon,
  SortAscendingIcon,
  SortDescendingIcon,
} from "@icmods/assets";
import { Button, Modal, Avatar, CopyCode, Badge, Checkbox, commonMessages } from "@icmods/ui";

import ModalCreation from "~/components/ui/ModalCreation.vue";
import OrganizationProjectTransferModal from "~/components/ui/OrganizationProjectTransferModal.vue";

const { formatMessage } = useVIntl();

const projectTypeMessages = defineMessages({
  mod: { id: "project-type.mod.singular", defaultMessage: "Mod" },
  modpack: { id: "project-type.modpack.singular", defaultMessage: "Modpack" },
  server: { id: "project-type.server.singular", defaultMessage: "Server" },
  behaviorpack: { id: "project-type.behaviorpack.singular", defaultMessage: "Behavior Pack" },
  project: { id: "project-type.project.singular", defaultMessage: "Project" },
});

function formatProjectTypeLabel(type) {
  return projectTypeMessages[type] ? formatMessage(projectTypeMessages[type]) : type;
}

const messages = defineMessages({
  title: {
    id: "organization.settings.projects.title",
    defaultMessage: "Projects",
  },
  editLinks: {
    id: "organization.settings.projects.edit-links",
    defaultMessage: "Edit links",
  },
  editLinksDescription: {
    id: "organization.settings.projects.edit-links.description",
    defaultMessage:
      "Any links you specify below will be overwritten on each of the selected projects. Any you leave blank will be ignored. You can clear a link from all selected projects using the trash can button.",
  },
  issueTracker: {
    id: "organization.settings.projects.links.issue-tracker",
    defaultMessage: "Issue tracker",
  },
  issueTrackerTitle: {
    id: "organization.settings.projects.links.issue-tracker-title",
    defaultMessage: "A place for users to report bugs, issues, and concerns about your project.",
  },
  sourceCode: {
    id: "organization.settings.projects.links.source-code",
    defaultMessage: "Source code",
  },
  sourceCodeTitle: {
    id: "organization.settings.projects.links.source-code-title",
    defaultMessage: "A page/repository containing the source code for your project",
  },
  wikiPage: {
    id: "organization.settings.projects.links.wiki-page",
    defaultMessage: "Wiki page",
  },
  wikiPageTitle: {
    id: "organization.settings.projects.links.wiki-page-title",
    defaultMessage: "A page containing information, documentation, and help for the project.",
  },
  discordInvite: {
    id: "organization.settings.projects.links.discord-invite",
    defaultMessage: "Discord invite",
  },
  discordInviteTitle: {
    id: "organization.settings.projects.links.discord-invite-title",
    defaultMessage: "An invitation link to your Discord server.",
  },
  placeholderClearLink: {
    id: "organization.settings.projects.links.placeholder-clear",
    defaultMessage: "Existing link will be cleared",
  },
  placeholderValidUrl: {
    id: "organization.settings.projects.links.placeholder-url",
    defaultMessage: "Enter a valid URL",
  },
  placeholderValidDiscordUrl: {
    id: "organization.settings.projects.links.placeholder-discord",
    defaultMessage: "Enter a valid Discord invite URL",
  },
  clearLink: {
    id: "organization.settings.projects.links.clear-link",
    defaultMessage: "Clear link",
  },
  changesAppliedTo: {
    id: "organization.settings.projects.links.applied-to",
    defaultMessage:
      "Changes will be applied to {count, plural, one {# project} other {# projects}}.",
  },
  andMore: {
    id: "organization.settings.projects.links.and-more",
    defaultMessage: "and {count} more...",
  },
  less: {
    id: "organization.settings.projects.links.less",
    defaultMessage: "Less",
  },
  more: {
    id: "organization.settings.projects.links.more",
    defaultMessage: "More",
  },
  showAllLoaders: {
    id: "organization.settings.projects.links.show-all",
    defaultMessage: "Show all loaders",
  },
  cancel: {
    id: "organization.settings.projects.button.cancel",
    defaultMessage: "Cancel",
  },
  saveChanges: {
    id: "organization.settings.projects.button.save-changes",
    defaultMessage: "Save changes",
  },
  emptyState: {
    id: "organization.settings.projects.empty",
    defaultMessage: "You don't have any projects yet. Click the green button above to begin.",
  },
  bulkEditHint: {
    id: "organization.settings.projects.bulk-edit-hint",
    defaultMessage: "You can edit multiple projects at once by selecting them below.",
  },
  sortBy: {
    id: "organization.settings.projects.sort.label",
    defaultMessage: "Sort by",
  },
  sortName: {
    id: "organization.settings.projects.sort.name",
    defaultMessage: "Name",
  },
  sortStatus: {
    id: "organization.settings.projects.sort.status",
    defaultMessage: "Status",
  },
  sortType: {
    id: "organization.settings.projects.sort.type",
    defaultMessage: "Type",
  },
  descending: {
    id: "organization.settings.projects.sort.descending",
    defaultMessage: "Descending",
  },
  ascending: {
    id: "organization.settings.projects.sort.ascending",
    defaultMessage: "Ascending",
  },
  columnIcon: {
    id: "organization.settings.projects.table.icon",
    defaultMessage: "Icon",
  },
  columnName: {
    id: "organization.settings.projects.table.name",
    defaultMessage: "Name",
  },
  columnId: {
    id: "organization.settings.projects.table.id",
    defaultMessage: "ID",
  },
  columnType: {
    id: "organization.settings.projects.table.type",
    defaultMessage: "Type",
  },
  columnStatus: {
    id: "organization.settings.projects.table.status",
    defaultMessage: "Status",
  },
  iconAlt: {
    id: "organization.settings.projects.table.icon-alt",
    defaultMessage: "Icon for {title}",
  },
  moderatorMessageAria: {
    id: "organization.settings.projects.table.moderator-message",
    defaultMessage: "Project has a message from the moderators. View the project to see more.",
  },
  successTitle: {
    id: "organization.settings.projects.notify.success-title",
    defaultMessage: "Success",
  },
  transferSuccess: {
    id: "organization.settings.projects.notify.transfer-success",
    defaultMessage: "Transferred selected projects to organization.",
  },
  bulkEditSuccess: {
    id: "organization.settings.projects.notify.bulk-edit-success",
    defaultMessage: "Bulk edited selected project's links.",
  },
  errorTitle: {
    id: "organization.settings.projects.notify.error-title",
    defaultMessage: "An error occurred",
  },
  unknownError: {
    id: "organization.settings.projects.notify.unknown-error",
    defaultMessage: "Unknown error",
  },
});

const getSortLabel = (option) => {
  if (option === "Name") return formatMessage(messages.sortName);
  if (option === "Status") return formatMessage(messages.sortStatus);
  if (option === "Type") return formatMessage(messages.sortType);
  return option;
};

const { organization, projects, refresh } = inject("organizationContext");

const auth = await useAuth();

const { data: userProjects, refresh: refreshUserProjects } = await useAsyncData(
  `user/${auth.value.user.id}/projects`,
  () => useBaseFetch(`user/${auth.value.user.id}/projects`),
  {
    watch: [auth],
  },
);

const usersOwnedProjects = ref([]);

watch(
  () => userProjects.value,
  async () => {
    if (!userProjects.value) return;
    if (!userProjects.value.length) return;

    const projects = userProjects.value.filter((project) => project.organization === null);

    const teamIds = projects.map((project) => project?.team).filter((x) => x);
    // Shape of teams is member[][]
    const teams = await useBaseFetch(`teams?ids=${JSON.stringify(teamIds)}`, {
      apiVersion: 3,
    });
    // for each team id, figure out if the user is a member, and is_owner. Then filter the projects to only include those that are owned by the user
    const ownedTeamIds = teamIds.filter((_tid, i) => {
      const team = teams?.[i];
      if (!team) return false;
      const member = team.find((member) => member.user.id === auth.value.user.id);
      return member && member.is_owner;
    });
    const ownedProjects = projects.filter((project) => ownedTeamIds.includes(project.team));
    usersOwnedProjects.value = ownedProjects;
  }, // watch options
  { immediate: true, deep: true },
);

const onProjectTransferSubmit = async (projects) => {
  try {
    for (const project of projects) {
      await useBaseFetch(`organization/${organization.value.id}/projects`, {
        method: "POST",
        body: JSON.stringify({
          project_id: project.id,
        }),
        apiVersion: 3,
      });
    }

    await refresh();
    await refreshUserProjects();

    addNotification({
      group: "main",
      title: formatMessage(messages.successTitle),
      text: formatMessage(messages.transferSuccess),
      type: "success",
    });
  } catch (err) {
    addNotification({
      group: "main",
      title: formatMessage(messages.errorTitle),
      text: err?.data?.description || err?.message || err || formatMessage(messages.unknownError),
      type: "error",
    });
    console.error(err);
  }
};

const EDIT_DETAILS = 1 << 2;

const updateSort = (inputProjects, sort, descending) => {
  let sortedArray = inputProjects;
  switch (sort) {
    case "Name":
      sortedArray = inputProjects.slice().sort((a, b) => {
        return a.name.localeCompare(b.name);
      });
      break;
    case "Status":
      sortedArray = inputProjects.slice().sort((a, b) => {
        if (a.status < b.status) {
          return -1;
        }
        if (a.status > b.status) {
          return 1;
        }
        return 0;
      });
      break;
    case "Type":
      sortedArray = inputProjects.slice().sort((a, b) => {
        if (a.project_type < b.project_type) {
          return -1;
        }
        if (a.project_type > b.project_type) {
          return 1;
        }
        return 0;
      });
      break;
    default:
      break;
  }

  if (descending) {
    sortedArray = sortedArray.reverse();
  }

  return sortedArray;
};

const sortedProjects = ref(updateSort(projects.value, "Name"));
const selectedProjects = ref([]);
const sortBy = ref("Name");
const descending = ref(false);
const editLinksModal = ref(null);

watch(
  () => projects.value,
  (newVal) => {
    sortedProjects.value = updateSort(newVal, sortBy.value, descending.value);
  },
);

const emptyLinksData = {
  showAffected: false,
  source: {
    val: "",
    clear: false,
  },
  discord: {
    val: "",
    clear: false,
  },
  wiki: {
    val: "",
    clear: false,
  },
  issues: {
    val: "",
    clear: false,
  },
};

const editLinks = ref(emptyLinksData);

const updateDescending = () => {
  descending.value = !descending.value;
  sortedProjects.value = updateSort(sortedProjects.value, sortBy.value, descending.value);
};

const onBulkEditLinks = useClientTry(async () => {
  const linkData = editLinks.value;

  const baseData = {};

  if (linkData.issues.clear) {
    baseData.issues_url = null;
  } else if (linkData.issues.val.trim().length > 0) {
    baseData.issues_url = linkData.issues.val.trim();
  }

  if (linkData.source.clear) {
    baseData.source_url = null;
  } else if (linkData.source.val.trim().length > 0) {
    baseData.source_url = linkData.source.val.trim();
  }

  if (linkData.wiki.clear) {
    baseData.wiki_url = null;
  } else if (linkData.wiki.val.trim().length > 0) {
    baseData.wiki_url = linkData.wiki.val.trim();
  }

  if (linkData.discord.clear) {
    baseData.discord_url = null;
  } else if (linkData.discord.val.trim().length > 0) {
    baseData.discord_url = linkData.discord.val.trim();
  }

  await useBaseFetch(`projects?ids=${JSON.stringify(selectedProjects.value.map((x) => x.id))}`, {
    method: "PATCH",
    body: JSON.stringify(baseData),
  });

  editLinksModal.value.hide();

  addNotification({
    group: "main",
    title: formatMessage(messages.successTitle),
    text: formatMessage(messages.bulkEditSuccess),
    type: "success",
  });

  selectedProjects.value = [];
  editLinks.value = emptyLinksData;
});
</script>
<style lang="scss" scoped>
.table {
  display: grid;
  border-radius: var(--radius-md);
  overflow: hidden;
  margin-top: var(--gap-md);
  border: 1px solid var(--color-button-bg);
  background-color: var(--color-raised-bg);

  .table-row {
    grid-template-columns: 2.75rem 3.75rem 2fr 1fr 1fr 1fr 3.5rem;
  }

  .table-cell {
    display: flex;
    align-items: center;
    gap: var(--gap-xs);
    padding: var(--gap-md);
    padding-left: 0;
  }

  .check-cell {
    padding-left: var(--gap-md);
  }

  @media screen and (max-width: 750px) {
    display: flex;
    flex-direction: column;

    .table-row {
      display: grid;
      grid-template: "checkbox icon name type settings" "checkbox icon id status settings";
      grid-template-columns:
        min-content min-content minmax(min-content, 2fr)
        minmax(min-content, 1fr) min-content;

      :nth-child(1) {
        grid-area: checkbox;
      }

      :nth-child(2) {
        grid-area: icon;
      }

      :nth-child(3) {
        grid-area: name;
      }

      :nth-child(4) {
        grid-area: id;
        padding-top: 0;
      }

      :nth-child(5) {
        grid-area: type;
      }

      :nth-child(6) {
        grid-area: status;
        padding-top: 0;
      }

      :nth-child(7) {
        grid-area: settings;
      }
    }

    .table-head {
      grid-template: "checkbox settings";
      grid-template-columns: min-content minmax(min-content, 1fr);

      :nth-child(2),
      :nth-child(3),
      :nth-child(4),
      :nth-child(5),
      :nth-child(6) {
        display: none;
      }
    }
  }

  @media screen and (max-width: 560px) {
    .table-row {
      display: grid;
      grid-template: "checkbox icon name settings" "checkbox icon id settings" "checkbox icon type settings" "checkbox icon status settings";
      grid-template-columns: min-content min-content minmax(min-content, 1fr) min-content;

      :nth-child(5) {
        padding-top: 0;
      }
    }

    .table-head {
      grid-template: "checkbox settings";
      grid-template-columns: min-content minmax(min-content, 1fr);
    }
  }
}

.project-title {
  display: flex;
  flex-direction: row;
  gap: var(--spacing-card-xs);

  svg {
    color: var(--color-orange);
  }
}

.status {
  margin-top: var(--spacing-card-xs);
}

.hover-link:hover {
  text-decoration: underline;
}

.labeled-control-row {
  flex: 1;
  display: flex;
  flex-direction: row;
  min-width: 0;
  align-items: center;
  gap: var(--gap-sm);
  white-space: nowrap;
}

.small-select {
  width: fit-content;
  width: -moz-fit-content;
}

.label-button[data-active="true"] {
  --background-color: var(--color-red);
  --text-color: var(--color-brand-inverted);
}

.links-modal {
  .links {
    display: grid;
    gap: var(--spacing-card-sm);
    grid-template-columns: 1fr 2fr;

    .input-group {
      flex-wrap: nowrap;
    }

    @media screen and (max-width: 530px) {
      grid-template-columns: 1fr;
      .input-group {
        flex-wrap: wrap;
      }
    }
  }

  ul {
    margin: 0 0 var(--spacing-card-sm) 0;
  }
}

h1 {
  margin-block: var(--gap-sm) var(--gap-lg);
  font-size: 2em;
  line-height: 1em;
}

:deep(.checkbox-outer) {
  button.checkbox {
    border: none;
  }
}
</style>
