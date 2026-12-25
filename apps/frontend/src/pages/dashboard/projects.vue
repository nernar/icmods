<template>
  <div>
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
            <button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              class="square-button label-button"
              :data-active="editLinks.issues.clear"
              @click="editLinks.issues.clear = !editLinks.issues.clear"
            >
              <TrashIcon />
            </button>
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
            <button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              class="square-button label-button"
              :data-active="editLinks.source.clear"
              @click="editLinks.source.clear = !editLinks.source.clear"
            >
              <TrashIcon />
            </button>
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
            <button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              class="square-button label-button"
              :data-active="editLinks.wiki.clear"
              @click="editLinks.wiki.clear = !editLinks.wiki.clear"
            >
              <TrashIcon />
            </button>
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
            <button
              v-tooltip="formatMessage(messages.clearLink)"
              :aria-label="formatMessage(messages.clearLink)"
              class="square-button label-button"
              :data-active="editLinks.discord.clear"
              @click="editLinks.discord.clear = !editLinks.discord.clear"
            >
              <TrashIcon />
            </button>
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
            {{ project.title }}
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
          <button class="iconified-button" @click="$refs.editLinksModal.hide()">
            <CrossIcon />
            {{ formatMessage(messages.cancel) }}
          </button>
          <button class="iconified-button brand-button" @click="bulkEditLinks()">
            <SaveIcon />
            {{ formatMessage(messages.saveChanges) }}
          </button>
        </div>
      </div>
    </Modal>
    <ModalCreation ref="modal_creation" />
    <section class="universal-card">
      <div class="header__row">
        <h2 class="header__title text-2xl">{{ formatMessage(messages.title) }}</h2>
        <div class="input-group">
          <button class="iconified-button brand-button" @click="$refs.modal_creation.show()">
            <PlusIcon />
            {{ formatMessage(commonMessages.createAProjectButton) }}
          </button>
        </div>
      </div>
      <p v-if="projects.length < 1">
        {{ formatMessage(messages.emptyState) }}
      </p>
      <template v-else>
        <p>{{ formatMessage(messages.bulkEditHint) }}</p>
        <div class="input-group">
          <button
            class="iconified-button"
            :disabled="selectedProjects.length === 0"
            @click="$refs.editLinksModal.show()"
          >
            <EditIcon />
            {{ formatMessage(messages.editLinks) }}
          </button>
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
                @update:model-value="projects = updateSort(projects, sortBy, descending)"
              />
              <button
                v-tooltip="
                  descending ? formatMessage(messages.descending) : formatMessage(messages.ascending)
                "
                class="square-button"
                @click="updateDescending()"
              >
                <DescendingIcon v-if="descending" />
                <AscendingIcon v-else />
              </button>
            </div>
          </div>
        </div>
        <div class="grid-table">
          <div class="grid-table__row grid-table__header">
            <div>
              <Checkbox
                :model-value="selectedProjects === projects"
                @update:model-value="
                  selectedProjects === projects
                    ? (selectedProjects = [])
                    : (selectedProjects = projects)
                "
              />
            </div>
            <div>{{ formatMessage(messages.columnIcon) }}</div>
            <div>{{ formatMessage(messages.columnName) }}</div>
            <div>{{ formatMessage(messages.columnId) }}</div>
            <div>{{ formatMessage(messages.columnType) }}</div>
            <div>{{ formatMessage(messages.columnStatus) }}</div>
            <div />
          </div>
          <div v-for="project in projects" :key="`project-${project.id}`" class="grid-table__row">
            <div>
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
            <div>
              <nuxt-link
                tabindex="-1"
                :to="`/${$getProjectTypeForUrl(project.project_type, project.loaders)}/${
                  project.slug ? project.slug : project.id
                }`"
              >
                <Avatar
                  :src="project.icon_url"
                  aria-hidden="true"
                  :alt="formatMessage(messages.iconAlt, { title: project.title })"
                  no-shadow
                />
              </nuxt-link>
            </div>

            <div>
              <span class="project-title">
                <IssuesIcon
                  v-if="project.moderator_message"
                  :aria-label="formatMessage(messages.moderatorMessageAria)"
                />

                <nuxt-link
                  class="hover-link wrap-as-needed"
                  :to="`/${$getProjectTypeForUrl(project.project_type, project.loaders)}/${
                    project.slug ? project.slug : project.id
                  }`"
                >
                  {{ project.title }}
                </nuxt-link>
              </span>
            </div>

            <div>
              <CopyCode :text="project.id" />
            </div>

            <div>
              {{ getProjectTypeLabel(project) }}
            </div>

            <div>
              <Badge v-if="project.status" :type="project.status" class="status" />
            </div>

            <div>
              <nuxt-link
                class="square-button"
                :to="`/${$getProjectTypeForUrl(project.project_type, project.loaders)}/${
                  project.slug ? project.slug : project.id
                }/settings`"
              >
                <SettingsIcon />
              </nuxt-link>
            </div>
          </div>
        </div>
      </template>
    </section>
  </div>
</template>

<script>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Multiselect } from "vue-multiselect";
import {
  SettingsIcon,
  TrashIcon,
  PlusIcon,
  XIcon as CrossIcon,
  IssuesIcon,
  EditIcon,
  SaveIcon,
  SortAscendingIcon as AscendingIcon,
  SortDescendingIcon as DescendingIcon,
} from "@icmods/assets";
import { commonMessages } from "@icmods/ui";

import Badge from "~/components/ui/Badge.vue";
import Checkbox from "~/components/ui/Checkbox.vue";
import Modal from "~/components/ui/Modal.vue";
import Avatar from "~/components/ui/Avatar.vue";
import ModalCreation from "~/components/ui/ModalCreation.vue";
import CopyCode from "~/components/ui/CopyCode.vue";

const messages = defineMessages({
  pageTitle: {
    id: "dashboard.projects.page-title",
    defaultMessage: "Projects — Inner Core Mods",
  },
  title: {
    id: "dashboard.projects.title",
    defaultMessage: "Projects",
  },
  editLinks: {
    id: "dashboard.projects.edit-links",
    defaultMessage: "Edit links",
  },
  editLinksDescription: {
    id: "dashboard.projects.edit-links.description",
    defaultMessage:
      "Any links you specify below will be overwritten on each of the selected projects. Any you leave blank will be ignored. You can clear a link from all selected projects using the trash can button.",
  },
  issueTracker: {
    id: "dashboard.projects.links.issue-tracker",
    defaultMessage: "Issue tracker",
  },
  issueTrackerTitle: {
    id: "dashboard.projects.links.issue-tracker-title",
    defaultMessage: "A place for users to report bugs, issues, and concerns about your project.",
  },
  sourceCode: {
    id: "dashboard.projects.links.source-code",
    defaultMessage: "Source code",
  },
  sourceCodeTitle: {
    id: "dashboard.projects.links.source-code-title",
    defaultMessage: "A page/repository containing the source code for your project",
  },
  wikiPage: {
    id: "dashboard.projects.links.wiki-page",
    defaultMessage: "Wiki page",
  },
  wikiPageTitle: {
    id: "dashboard.projects.links.wiki-page-title",
    defaultMessage: "A page containing information, documentation, and help for the project.",
  },
  discordInvite: {
    id: "dashboard.projects.links.discord-invite",
    defaultMessage: "Discord invite",
  },
  discordInviteTitle: {
    id: "dashboard.projects.links.discord-invite-title",
    defaultMessage: "An invitation link to your Discord server.",
  },
  placeholderClearLink: {
    id: "dashboard.projects.links.placeholder-clear",
    defaultMessage: "Existing link will be cleared",
  },
  placeholderValidUrl: {
    id: "dashboard.projects.links.placeholder-url",
    defaultMessage: "Enter a valid URL",
  },
  placeholderValidDiscordUrl: {
    id: "dashboard.projects.links.placeholder-discord",
    defaultMessage: "Enter a valid Discord invite URL",
  },
  clearLink: {
    id: "dashboard.projects.links.clear-link",
    defaultMessage: "Clear link",
  },
  changesAppliedTo: {
    id: "dashboard.projects.links.applied-to",
    defaultMessage:
      "Changes will be applied to {count, plural, one {# project} other {# projects}}.",
  },
  andMore: {
    id: "dashboard.projects.links.and-more",
    defaultMessage: "and {count} more...",
  },
  less: {
    id: "dashboard.projects.links.less",
    defaultMessage: "Less",
  },
  more: {
    id: "dashboard.projects.links.more",
    defaultMessage: "More",
  },
  showAllLoaders: {
    id: "dashboard.projects.links.show-all",
    defaultMessage: "Show all loaders",
  },
  cancel: {
    id: "dashboard.projects.button.cancel",
    defaultMessage: "Cancel",
  },
  saveChanges: {
    id: "dashboard.projects.button.save-changes",
    defaultMessage: "Save changes",
  },
  emptyState: {
    id: "dashboard.projects.empty",
    defaultMessage: "You don't have any projects yet. Click the green button above to begin.",
  },
  bulkEditHint: {
    id: "dashboard.projects.bulk-edit-hint",
    defaultMessage: "You can edit multiple projects at once by selecting them below.",
  },
  sortBy: {
    id: "dashboard.projects.sort.label",
    defaultMessage: "Sort by",
  },
  sortName: {
    id: "dashboard.projects.sort.name",
    defaultMessage: "Name",
  },
  sortStatus: {
    id: "dashboard.projects.sort.status",
    defaultMessage: "Status",
  },
  sortType: {
    id: "dashboard.projects.sort.type",
    defaultMessage: "Type",
  },
  descending: {
    id: "dashboard.projects.sort.descending",
    defaultMessage: "Descending",
  },
  ascending: {
    id: "dashboard.projects.sort.ascending",
    defaultMessage: "Ascending",
  },
  columnIcon: {
    id: "dashboard.projects.table.icon",
    defaultMessage: "Icon",
  },
  columnName: {
    id: "dashboard.projects.table.name",
    defaultMessage: "Name",
  },
  columnId: {
    id: "dashboard.projects.table.id",
    defaultMessage: "ID",
  },
  columnType: {
    id: "dashboard.projects.table.type",
    defaultMessage: "Type",
  },
  columnStatus: {
    id: "dashboard.projects.table.status",
    defaultMessage: "Status",
  },
  iconAlt: {
    id: "dashboard.projects.table.icon-alt",
    defaultMessage: "Icon for {title}",
  },
  moderatorMessageAria: {
    id: "dashboard.projects.table.moderator-message",
    defaultMessage: "Project has a message from the moderators. View the project to see more.",
  },
  successTitle: {
    id: "dashboard.projects.notify.success-title",
    defaultMessage: "Success",
  },
  bulkEditSuccess: {
    id: "dashboard.projects.notify.bulk-edit-success",
    defaultMessage: "Bulk edited selected project's links.",
  },
  errorTitle: {
    id: "dashboard.projects.notify.error-title",
    defaultMessage: "An error occurred",
  },
  typeMod: {
    id: "project-type.mod.singular",
    defaultMessage: "Mod",
  },
  typeModpack: {
    id: "project-type.modpack.singular",
    defaultMessage: "Modpack",
  },
  typeServer: {
    id: "project-type.server.singular",
    defaultMessage: "Server",
  },
  typeBehaviorpack: {
    id: "project-type.behaviorpack.singular",
    defaultMessage: "Behavior Pack",
  },
  typeProject: {
    id: "project-type.project.singular",
    defaultMessage: "Project",
  },
});

export default defineNuxtComponent({
  components: {
    Avatar,
    Badge,
    SettingsIcon,
    TrashIcon,
    Checkbox,
    IssuesIcon,
    PlusIcon,
    CrossIcon,
    EditIcon,
    SaveIcon,
    Modal,
    ModalCreation,
    Multiselect,
    CopyCode,
    AscendingIcon,
    DescendingIcon,
  },
  async setup() {
    const { formatMessage } = useVIntl();

    useHead({
      title: () => formatMessage(messages.pageTitle),
    });

    const user = await useUser();
    await initUserProjects();
    return { formatMessage, messages, user };
  },
  data() {
    return {
      projects: this.updateSort(this.user?.projects ?? [], "Name"),
      versions: [],
      selectedProjects: [],
      sortBy: "Name",
      descending: false,
      editLinks: {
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
      },
      commonMessages,
    };
  },
  created() {
    this.UPLOAD_VERSION = 1 << 0;
    this.DELETE_VERSION = 1 << 1;
    this.EDIT_DETAILS = 1 << 2;
    this.EDIT_BODY = 1 << 3;
    this.MANAGE_INVITES = 1 << 4;
    this.REMOVE_MEMBER = 1 << 5;
    this.EDIT_MEMBER = 1 << 6;
    this.DELETE_PROJECT = 1 << 7;
  },
  methods: {
    getProjectTypeLabel(project) {
      const resolved = this.$getProjectTypeForUrl(project.project_type, project.loaders);
      const map = {
        mod: this.messages.typeMod,
        modpack: this.messages.typeModpack,
        server: this.messages.typeServer,
        behaviorpack: this.messages.typeBehaviorpack,
        project: this.messages.typeProject,
      };
      return map[resolved] ? this.formatMessage(map[resolved]) : this.$formatProjectType(resolved);
    },
    getSortLabel(option) {
      if (option === "Name") return this.formatMessage(this.messages.sortName);
      if (option === "Status") return this.formatMessage(this.messages.sortStatus);
      if (option === "Type") return this.formatMessage(this.messages.sortType);
      return option;
    },
    updateDescending() {
      this.descending = !this.descending;
      this.projects = this.updateSort(this.projects, this.sortBy, this.descending);
    },
    updateSort(projects, sort, descending) {
      const list = Array.isArray(projects) ? projects : [];
      let sortedArray = list;
      switch (sort) {
        case "Name":
          sortedArray = list.slice().sort((a, b) => {
            return a.title.localeCompare(b.title);
          });
          break;
        case "Status":
          sortedArray = list.slice().sort((a, b) => {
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
          sortedArray = list.slice().sort((a, b) => {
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
    },
    async bulkEditLinks() {
      try {
        const baseData = {
          issues_url: this.editLinks.issues.clear ? null : this.editLinks.issues.val.trim(),
          source_url: this.editLinks.source.clear ? null : this.editLinks.source.val.trim(),
          wiki_url: this.editLinks.wiki.clear ? null : this.editLinks.wiki.val.trim(),
          discord_url: this.editLinks.discord.clear ? null : this.editLinks.discord.val.trim(),
        };

        if (!baseData.issues_url?.length ?? 1 > 0) {
          delete baseData.issues_url;
        }

        if (!baseData.source_url?.length ?? 1 > 0) {
          delete baseData.source_url;
        }

        if (!baseData.wiki_url?.length ?? 1 > 0) {
          delete baseData.wiki_url;
        }

        if (!baseData.discord_url?.length ?? 1 > 0) {
          delete baseData.discord_url;
        }

        await useBaseFetch(
          `projects?ids=${JSON.stringify(this.selectedProjects.map((x) => x.id))}`,
          {
            method: "PATCH",
            body: baseData,
          },
        );

        this.$refs.editLinksModal.hide();
        this.$notify({
          group: "main",
          title: this.formatMessage(this.messages.successTitle),
          text: this.formatMessage(this.messages.bulkEditSuccess),
          type: "success",
        });
        this.selectedProjects = [];

        this.editLinks.issues.val = "";
        this.editLinks.source.val = "";
        this.editLinks.wiki.val = "";
        this.editLinks.discord.val = "";
        this.editLinks.issues.clear = false;
        this.editLinks.source.clear = false;
        this.editLinks.wiki.clear = false;
        this.editLinks.discord.clear = false;
      } catch (e) {
        this.$notify({
          group: "main",
          title: this.formatMessage(this.messages.errorTitle),
          text: e,
          type: "error",
        });
      }
    },
  },
});
</script>
<style lang="scss" scoped>
.grid-table {
  display: grid;
  grid-template-columns:
    min-content min-content minmax(min-content, 2fr)
    minmax(min-content, 1fr) minmax(min-content, 1fr) minmax(min-content, 1fr) min-content;
  border-radius: var(--size-rounded-sm);
  overflow: hidden;
  margin-top: var(--spacing-card-md);
  outline: 1px solid transparent;

  .grid-table__row {
    display: contents;

    > div {
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: var(--spacing-card-sm);

      // Left edge of table
      &:first-child {
        padding-left: var(--spacing-card-bg);
      }

      // Right edge of table
      &:last-child {
        padding-right: var(--spacing-card-bg);
      }
    }

    &:nth-child(2n + 1) > div {
      background-color: var(--color-table-alternate-row);
    }

    &.grid-table__header > div {
      background-color: var(--color-bg);
      font-weight: bold;
      color: var(--color-text-dark);
      padding-top: var(--spacing-card-bg);
      padding-bottom: var(--spacing-card-bg);
    }
  }

  @media screen and (max-width: 750px) {
    display: flex;
    flex-direction: column;

    .grid-table__row {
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

    .grid-table__header {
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
    .grid-table__row {
      display: grid;
      grid-template: "checkbox icon name settings" "checkbox icon id settings" "checkbox icon type settings" "checkbox icon status settings";
      grid-template-columns: min-content min-content minmax(min-content, 1fr) min-content;

      :nth-child(5) {
        padding-top: 0;
      }
    }

    .grid-table__header {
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
  gap: var(--spacing-card-md);
  white-space: nowrap;
}

.small-select {
  width: -moz-fit-content;
  width: fit-content;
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
</style>
