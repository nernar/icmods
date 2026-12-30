<template>
  <div>
    <ModalConfirm
      ref="modal_confirm"
      :title="formatMessage(messages.deleteConfirmTitle)"
      :description="formatMessage(messages.deleteConfirmDesc)"
      :has-to-type="true"
      :confirmation-text="project.title"
      :proceed-label="formatMessage(messages.deleteProceed)"
      @proceed="deleteProject"
    />
    <section class="universal-card">
      <div class="label">
        <h3>
          <span class="label__title size-card-header">{{
            formatMessage(messages.projectInfoTitle)
          }}</span>
        </h3>
      </div>
      <label for="project-icon">
        <span class="label__title">{{ formatMessage(messages.iconLabel) }}</span>
      </label>
      <div class="input-group">
        <Avatar
          :src="deletedIcon ? null : previewImage ? previewImage : project.icon_url"
          :alt="project.title"
          size="md"
          class="project__icon"
        />
        <div class="input-stack">
          <FileInput
            id="project-icon"
            :max-size="262144"
            :show-icon="true"
            accept="image/png,image/jpeg,image/gif,image/webp"
            class="choose-image iconified-button"
            :prompt="formatMessage(messages.uploadIcon)"
            :aria-label="formatMessage(messages.uploadIcon)"
            :disabled="!hasPermission"
            @change="showPreviewImage"
          >
            <UploadIcon aria-hidden="true" />
          </FileInput>
          <button
            v-if="!deletedIcon && (previewImage || project.icon_url)"
            class="iconified-button"
            :disabled="!hasPermission"
            @click="markIconForDeletion"
          >
            <TrashIcon aria-hidden="true" />
            {{ formatMessage(messages.removeIcon) }}
          </button>
        </div>
      </div>

      <label for="project-name">
        <span class="label__title">{{ formatMessage(messages.nameLabel) }}</span>
      </label>
      <input
        id="project-name"
        v-model="name"
        maxlength="2048"
        type="text"
        :disabled="!hasPermission"
      />

      <label for="project-slug">
        <span class="label__title">{{ formatMessage(messages.urlLabel) }}</span>
      </label>
      <div class="text-input-wrapper">
        <div class="text-input-wrapper__before">
          https://inner-core.org/{{ $getProjectTypeForUrl(project.project_type, project.loaders) }}/
        </div>
        <input
          id="project-slug"
          v-model="slug"
          type="text"
          maxlength="64"
          autocomplete="off"
          :disabled="!hasPermission"
        />
      </div>

      <label for="project-summary">
        <span class="label__title">{{ formatMessage(messages.summaryLabel) }}</span>
      </label>
      <div class="textarea-wrapper summary-input">
        <textarea
          id="project-summary"
          v-model="summary"
          maxlength="256"
          :disabled="!hasPermission"
        />
      </div>
      <template v-if="project.versions?.length !== 0">
        <div class="adjacent-input">
          <label for="project-env-client">
            <span class="label__title">{{ formatMessage(messages.clientSideLabel) }}</span>
            <span class="label__description">
              {{
                formatMessage(messages.clientSideDesc, {
                  type: localizedProjectType(project.project_type),
                })
              }}
            </span>
          </label>
          <Multiselect
            id="project-env-client"
            v-model="clientSide"
            class="small-multiselect"
            :placeholder="formatMessage(messages.selectOne)"
            :options="sideTypes"
            :custom-label="formatSideType"
            :searchable="false"
            :close-on-select="true"
            :show-labels="false"
            :allow-empty="false"
            :disabled="!hasPermission"
          />
        </div>
        <div class="adjacent-input">
          <label for="project-env-server">
            <span class="label__title">{{ formatMessage(messages.serverSideLabel) }}</span>
            <span class="label__description">
              {{
                formatMessage(messages.serverSideDesc, {
                  type: localizedProjectType(project.project_type),
                })
              }}
            </span>
          </label>
          <Multiselect
            id="project-env-server"
            v-model="serverSide"
            class="small-multiselect"
            :placeholder="formatMessage(messages.selectOne)"
            :options="sideTypes"
            :custom-label="formatSideType"
            :searchable="false"
            :close-on-select="true"
            :show-labels="false"
            :allow-empty="false"
            :disabled="!hasPermission"
          />
        </div>
      </template>
      <div class="adjacent-input">
        <label for="project-visibility">
          <span class="label__title">{{ formatMessage(messages.visibilityLabel) }}</span>
          <div class="label__description">
            {{ formatMessage(messages.visibilityDesc) }}

            <p>{{ formatMessage(messages.visibilityIfApproved) }}</p>
            <ul class="visibility-info">
              <li>
                <CheckIcon
                  v-if="visibility === 'approved' || visibility === 'archived'"
                  class="good"
                />
                <ExitIcon v-else class="bad" />
                {{
                  hasModifiedVisibility()
                    ? formatMessage(messages.willBeVisibleInSearch)
                    : formatMessage(messages.visibleInSearch)
                }}
              </li>
              <li>
                <ExitIcon
                  v-if="visibility === 'unlisted' || visibility === 'private'"
                  class="bad"
                />
                <CheckIcon v-else class="good" />
                {{
                  hasModifiedVisibility()
                    ? formatMessage(messages.willBeVisibleOnProfile)
                    : formatMessage(messages.visibleOnProfile)
                }}
              </li>
              <li>
                <CheckIcon v-if="visibility !== 'private'" class="good" />
                <IssuesIcon
                  v-else
                  v-tooltip="{
                    content:
                      visibility === 'private' ? formatMessage(messages.onlyMembersTooltip) : '',
                  }"
                  class="warn"
                />
                {{
                  hasModifiedVisibility()
                    ? formatMessage(messages.willBeVisibleViaUrl)
                    : formatMessage(messages.visibleViaUrl)
                }}
              </li>
            </ul>
          </div>
        </label>
        <Multiselect
          id="project-visibility"
          v-model="visibility"
          class="small-multiselect"
          :placeholder="formatMessage(messages.selectOne)"
          :options="tags.approvedStatuses"
          :custom-label="formatVisibilityLabel"
          :searchable="false"
          :close-on-select="true"
          :show-labels="false"
          :allow-empty="false"
          :disabled="!hasPermission"
        />
      </div>
      <div class="adjacent-input small">
        <label for="project-ai-driven">
          <span class="label__title">{{ formatMessage(messages.aiAssistedLabel) }}</span>
          <div class="label__description">
            {{ formatMessage(messages.aiAssistedDesc) }}
            <span v-if="aiUsageLocked" class="block mt-1" style="color: var(--color-orange)">
              {{ formatMessage(messages.aiLabelLocked, { label: project.ai_usage }) }}
            </span>
            <span
              v-else-if="isModerator && (project.ai_usage_locked || project.ai_usage === 'vibecode' || project.ai_usage === 'dumpcode')"
              class="block mt-1"
            >
              {{ formatMessage(messages.aiLabelCurrent, { label: project.ai_usage }) }}
            </span>
          </div>
        </label>
        <input
          id="project-ai-driven"
          v-model="aiDriven"
          class="switch stylized-toggle"
          type="checkbox"
          :disabled="!hasPermission || aiUsageLocked"
        />
      </div>
      <div
        v-if="isModerator"
        class="adjacent-input small"
      >
        <label for="project-ai-allow-edit">
          <span class="label__title">{{ formatMessage(messages.aiAllowEditLabel) }}</span>
          <span class="label__description">{{ formatMessage(messages.aiAllowEditDesc) }}</span>
        </label>
        <input
          id="project-ai-allow-edit"
          v-model="allowAuthorEditAi"
          class="switch stylized-toggle"
          type="checkbox"
        />
      </div>
      <div class="button-group">
        <button
          type="button"
          class="iconified-button brand-button"
          :disabled="!hasChanges"
          @click="saveChanges()"
        >
          <SaveIcon aria-hidden="true" />
          {{ formatMessage(messages.saveChanges) }}
        </button>
      </div>
    </section>

    <section class="universal-card">
      <div class="label">
        <h3>
          <span class="label__title size-card-header">{{
            formatMessage(messages.deleteProjectTitle)
          }}</span>
        </h3>
      </div>
      <p>
        {{ formatMessage(messages.deleteProjectDesc) }}
      </p>
      <button
        type="button"
        class="iconified-button danger-button"
        :disabled="!hasDeletePermission"
        @click="$refs.modal_confirm.show()"
      >
        <TrashIcon aria-hidden="true" />
        {{ formatMessage(messages.deleteProjectButton) }}
      </button>
    </section>
  </div>
</template>

<script setup>
import { useVIntl, defineMessages } from "@vintl/vintl";
import { Multiselect } from "vue-multiselect";

import Avatar from "~/components/ui/Avatar.vue";
import ModalConfirm from "~/components/ui/ModalConfirm.vue";
import FileInput from "~/components/ui/FileInput.vue";

import UploadIcon from "~/assets/images/utils/upload.svg?component";
import SaveIcon from "~/assets/images/utils/save.svg?component";
import TrashIcon from "~/assets/images/utils/trash.svg?component";
import ExitIcon from "~/assets/images/utils/x.svg?component";
import IssuesIcon from "~/assets/images/utils/issues.svg?component";
import CheckIcon from "~/assets/images/utils/check.svg?component";
import { isStaff } from "~/helpers/users.js";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  deleteConfirmTitle: {
    id: "project.settings.general.delete-confirm-title",
    defaultMessage: "Are you sure you want to delete this project?",
  },
  deleteConfirmDesc: {
    id: "project.settings.general.delete-confirm-desc",
    defaultMessage:
      "If you proceed, all versions and any attached data will be removed from our servers. This may break other projects, so be careful.",
  },
  deleteProceed: {
    id: "project.settings.general.delete-proceed",
    defaultMessage: "Delete",
  },
  projectInfoTitle: {
    id: "project.settings.general.info-title",
    defaultMessage: "Project information",
  },
  iconLabel: {
    id: "project.settings.general.icon-label",
    defaultMessage: "Icon",
  },
  uploadIcon: {
    id: "project.settings.general.upload-icon",
    defaultMessage: "Upload icon",
  },
  removeIcon: {
    id: "project.settings.general.remove-icon",
    defaultMessage: "Remove icon",
  },
  nameLabel: {
    id: "project.settings.general.name-label",
    defaultMessage: "Name",
  },
  urlLabel: {
    id: "project.settings.general.url-label",
    defaultMessage: "URL",
  },
  summaryLabel: {
    id: "project.settings.general.summary-label",
    defaultMessage: "Summary",
  },
  clientSideLabel: {
    id: "project.settings.general.client-side-label",
    defaultMessage: "Client-side",
  },
  clientSideDesc: {
    id: "project.settings.general.client-side-desc",
    defaultMessage:
      "Select based on if the {type} has functionality on the client side. Just because a mod works in Singleplayer doesn't mean it has actual client-side functionality.",
  },
  serverSideLabel: {
    id: "project.settings.general.server-side-label",
    defaultMessage: "Server-side",
  },
  serverSideDesc: {
    id: "project.settings.general.server-side-desc",
    defaultMessage:
      "Select based on if the {type} has functionality on the logical server. Remember that Singleplayer contains an integrated server.",
  },
  selectOne: {
    id: "project.settings.general.select-one",
    defaultMessage: "Select one",
  },
  visibilityLabel: {
    id: "project.settings.general.visibility-label",
    defaultMessage: "Visibility",
  },
  visibilityDesc: {
    id: "project.settings.general.visibility-desc",
    defaultMessage:
      "Public and archived projects are visible in search. Unlisted projects are published, but not visible in search or on user profiles. Private projects are only accessible by members of the project.",
  },
  visibilityIfApproved: {
    id: "project.settings.general.visibility-if-approved",
    defaultMessage: "If approved by the moderators:",
  },
  visibleInSearch: {
    id: "project.settings.general.visible-in-search",
    defaultMessage: "Visible in search",
  },
  willBeVisibleInSearch: {
    id: "project.settings.general.will-be-visible-in-search",
    defaultMessage: "Will be visible in search",
  },
  visibleOnProfile: {
    id: "project.settings.general.visible-on-profile",
    defaultMessage: "Visible on profile",
  },
  willBeVisibleOnProfile: {
    id: "project.settings.general.will-be-visible-on-profile",
    defaultMessage: "Will be visible on profile",
  },
  visibleViaUrl: {
    id: "project.settings.general.visible-via-url",
    defaultMessage: "Visible via URL",
  },
  willBeVisibleViaUrl: {
    id: "project.settings.general.will-be-visible-via-url",
    defaultMessage: "Will be visible via URL",
  },
  onlyMembersTooltip: {
    id: "project.settings.general.only-members-tooltip",
    defaultMessage: "Only members will be able to view the project.",
  },
  aiAssistedLabel: {
    id: "project.settings.general.ai-assisted-label",
    defaultMessage: "AI-assisted development",
  },
  aiAssistedDesc: {
    id: "project.settings.general.ai-assisted-desc",
    defaultMessage: "Mark this project if AI tools help with its development.",
  },
  aiAllowEditLabel: {
    id: "project.settings.general.ai-allow-edit",
    defaultMessage: "Allow editing",
  },
  aiAllowEditDesc: {
    id: "project.settings.general.ai-allow-edit-desc",
    defaultMessage: "Allow the project author to change this AI usage label.",
  },
  aiLabelLocked: {
    id: "project.settings.general.ai-label-locked",
    defaultMessage:
      "This label was set by a moderator ({label}) and cannot be changed here.",
  },
  aiLabelCurrent: {
    id: "project.settings.general.ai-label-current",
    defaultMessage: "Current moderator label: {label}. Turning this off resets it to none.",
  },
  saveChanges: {
    id: "project.settings.save-changes",
    defaultMessage: "Save changes",
  },
  deleteProjectTitle: {
    id: "project.settings.general.delete-title",
    defaultMessage: "Delete project",
  },
  deleteProjectDesc: {
    id: "project.settings.general.delete-desc",
    defaultMessage:
      "Removes your project from Inner Core Mods servers and search. Clicking on this will delete your project, so be extra careful!",
  },
  deleteProjectButton: {
    id: "project.settings.general.delete-button",
    defaultMessage: "Delete project",
  },
  projectDeletedTitle: {
    id: "project.settings.general.deleted-title",
    defaultMessage: "Project deleted",
  },
  projectDeletedText: {
    id: "project.settings.general.deleted-text",
    defaultMessage: "Your project has been deleted.",
  },
  iconRemovedTitle: {
    id: "project.settings.general.icon-removed-title",
    defaultMessage: "Project icon removed",
  },
  iconRemovedText: {
    id: "project.settings.general.icon-removed-text",
    defaultMessage: "Your project's icon has been removed.",
  },
});

const props = defineProps({
  project: {
    type: Object,
    required: true,
    default: () => ({}),
  },
  currentMember: {
    type: Object,
    required: true,
    default: () => ({}),
  },
  patchProject: {
    type: Function,
    required: true,
    default: () => {},
  },
  patchIcon: {
    type: Function,
    required: true,
    default: () => {},
  },
  resetProject: {
    type: Function,
    required: true,
    default: () => {},
  },
});

const auth = await useAuth();
const isModerator = computed(() => isStaff(auth.user));
const tags = useTags();
const router = useNativeRouter();

const name = ref(props.project.title);
const slug = ref(props.project.slug);
const summary = ref(props.project.description);
const icon = ref(null);
const previewImage = ref(null);
const clientSide = ref(props.project.client_side);
const serverSide = ref(props.project.server_side);
const aiDriven = ref(
  props.project.ai_usage === "ai-driven" ||
    props.project.ai_usage === "vibecode" ||
    props.project.ai_usage === "dumpcode",
);
const allowAuthorEditAi = ref(!Boolean(props.project.ai_usage_locked));
const aiUsageLocked = computed(
  () => !isModerator.value && Boolean(props.project.ai_usage_locked),
);
const deletedIcon = ref(false);
const visibility = ref(
  tags.value.approvedStatuses.includes(props.project.status)
    ? props.project.status
    : props.project.requested_status,
);

const hasPermission = computed(() => {
  const EDIT_DETAILS = 1 << 2;
  return (props.currentMember.permissions & EDIT_DETAILS) === EDIT_DETAILS;
});

const hasDeletePermission = computed(() => {
  const DELETE_PROJECT = 1 << 7;
  return (props.currentMember.permissions & DELETE_PROJECT) === DELETE_PROJECT;
});

const sideTypes = ["required", "optional", "unsupported"];

const sideTypeMessages = defineMessages({
  required: { id: "project.settings.side.required", defaultMessage: "Required" },
  optional: { id: "project.settings.side.optional", defaultMessage: "Optional" },
  unsupported: { id: "project.settings.side.unsupported", defaultMessage: "Unsupported" },
  unknown: { id: "project.settings.side.unknown", defaultMessage: "Unknown" },
});

const projectTypeMessages = defineMessages({
  mod: { id: "project.publishing.type.mod", defaultMessage: "mod" },
  modpack: { id: "project.publishing.type.modpack", defaultMessage: "modpack" },
  server: { id: "project.publishing.type.server", defaultMessage: "server" },
  project: { id: "project.publishing.type.project", defaultMessage: "project" },
});

const statusMessages = defineMessages({
  approved: { id: "badge.status.public", defaultMessage: "Public" },
  unlisted: { id: "badge.status.unlisted", defaultMessage: "Unlisted" },
  withheld: { id: "badge.status.unlisted", defaultMessage: "Unlisted" },
  private: { id: "badge.status.private", defaultMessage: "Private" },
  scheduled: { id: "badge.status.scheduled", defaultMessage: "Scheduled" },
  draft: { id: "badge.status.draft", defaultMessage: "Draft" },
  archived: { id: "badge.status.archived", defaultMessage: "Archived" },
  rejected: { id: "badge.status.rejected", defaultMessage: "Rejected" },
  low_quality: { id: "badge.status.low-quality", defaultMessage: "Low quality" },
  processing: { id: "badge.status.under-review", defaultMessage: "Under review" },
});

function formatVisibilityLabel(value) {
  return statusMessages[value] ? formatMessage(statusMessages[value]) : value;
}

function formatSideType(value) {
  return sideTypeMessages[value] ? formatMessage(sideTypeMessages[value]) : value;
}

function localizedProjectType(type) {
  return projectTypeMessages[type] ? formatMessage(projectTypeMessages[type]) : type;
}

const patchData = computed(() => {
  const data = {};

  if (name.value !== props.project.title) {
    data.title = name.value.trim();
  }
  if (slug.value !== props.project.slug) {
    data.slug = slug.value.trim();
  }
  if (summary.value !== props.project.description) {
    data.description = summary.value.trim();
  }
  if (clientSide.value !== props.project.client_side) {
    data.client_side = clientSide.value;
  }
  if (serverSide.value !== props.project.server_side) {
    data.server_side = serverSide.value;
  }
  if (!aiUsageLocked.value) {
    const currentAiUsage = props.project.ai_usage ?? "none";
    if (aiDriven.value && currentAiUsage === "none") {
      data.ai_usage = "ai-driven";
    } else if (!aiDriven.value && currentAiUsage !== "none") {
      data.ai_usage = "none";
    }
  }
  if (isModerator.value) {
    const nextLocked = !allowAuthorEditAi.value;
    if (nextLocked !== Boolean(props.project.ai_usage_locked) || "ai_usage" in data) {
      data.ai_usage_locked = nextLocked;
    }
  }
  if (tags.value.approvedStatuses.includes(props.project.status)) {
    if (visibility.value !== props.project.status) {
      data.status = visibility.value;
    }
  } else if (visibility.value !== props.project.requested_status) {
    data.requested_status = visibility.value;
  }

  return data;
});

const hasChanges = computed(() => {
  return Object.keys(patchData.value).length > 0 || deletedIcon.value || icon.value;
});

const hasModifiedVisibility = () => {
  const originalVisibility = tags.value.approvedStatuses.includes(props.project.status)
    ? props.project.status
    : props.project.requested_status;

  return originalVisibility !== visibility.value;
};

const saveChanges = async () => {
  const data = patchData.value;
  const aiUsageChanged = "ai_usage" in data || "ai_usage_locked" in data;
  if (hasChanges.value) {
    await props.patchProject(data);
  }

  if (deletedIcon.value) {
    await deleteIcon();
    deletedIcon.value = false;
  } else if (icon.value) {
    await props.patchIcon(icon.value);
    icon.value = null;
  }

  if (aiUsageChanged) {
    await props.resetProject();
    aiDriven.value =
      props.project.ai_usage === "ai-driven" ||
      props.project.ai_usage === "vibecode" ||
      props.project.ai_usage === "dumpcode";
    allowAuthorEditAi.value = !Boolean(props.project.ai_usage_locked);
  }
};

const showPreviewImage = (files) => {
  const reader = new FileReader();
  icon.value = files[0];
  deletedIcon.value = false;
  reader.readAsDataURL(icon.value);
  reader.onload = (event) => {
    previewImage.value = event.target.result;
  };
};

const deleteProject = async () => {
  await useBaseFetch(`project/${props.project.id}`, {
    method: "DELETE",
  });
  await initUserProjects();
  await router.push("/dashboard/projects");
  addNotification({
    group: "main",
    title: formatMessage(messages.projectDeletedTitle),
    text: formatMessage(messages.projectDeletedText),
    type: "success",
  });
};

const markIconForDeletion = () => {
  deletedIcon.value = true;
  icon.value = null;
  previewImage.value = null;
};

const deleteIcon = async () => {
  await useBaseFetch(`project/${props.project.id}/icon`, {
    method: "DELETE",
  });
  await props.resetProject();
  addNotification({
    group: "main",
    title: formatMessage(messages.iconRemovedTitle),
    text: formatMessage(messages.iconRemovedText),
    type: "success",
  });
};
</script>
<style lang="scss" scoped>
.visibility-info {
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: var(--spacing-card-xs);
  }
}

svg {
  &.good {
    color: var(--color-brand);
  }

  &.bad {
    color: var(--color-red);
  }

  &.warn {
    color: var(--color-orange);
  }
}

.summary-input {
  min-height: 8rem;
  max-width: 24rem;
}

.small-multiselect {
  max-width: 15rem;
}

.button-group {
  justify-content: flex-start;
}
</style>
