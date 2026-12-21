<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Button, FileInput, Avatar, ConfirmModal } from "@icmods/ui";
import { UploadIcon, SaveIcon, TrashIcon } from "@icmods/assets";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  infoTitle: {
    id: "organization.settings.index.info-title",
    defaultMessage: "Organization information",
  },
  iconLabel: {
    id: "organization.settings.index.icon",
    defaultMessage: "Icon",
  },
  uploadIcon: {
    id: "organization.settings.index.upload-icon",
    defaultMessage: "Upload icon",
  },
  removeIcon: {
    id: "organization.settings.index.remove-icon",
    defaultMessage: "Remove icon",
  },
  nameLabel: {
    id: "organization.settings.index.name",
    defaultMessage: "Name",
  },
  urlLabel: {
    id: "organization.settings.index.url",
    defaultMessage: "URL",
  },
  summaryLabel: {
    id: "organization.settings.index.summary",
    defaultMessage: "Summary",
  },
  saveChanges: {
    id: "organization.settings.index.save-changes",
    defaultMessage: "Save changes",
  },
  deleteTitle: {
    id: "organization.settings.index.delete-title",
    defaultMessage: "Delete organization",
  },
  deleteDescription: {
    id: "organization.settings.index.delete-description",
    defaultMessage:
      "Deleting your organization will transfer all of its projects to the organization owner. This action cannot be undone.",
  },
  deleteModalTitle: {
    id: "organization.settings.index.delete-modal.title",
    defaultMessage: "Are you sure you want to delete {name}?",
  },
  deleteModalDescription: {
    id: "organization.settings.index.delete-modal.description",
    defaultMessage: "This will delete this organization forever (like *forever* ever).",
  },
  deleteModalProceed: {
    id: "organization.settings.index.delete-modal.proceed",
    defaultMessage: "Delete",
  },
  updatedTitle: {
    id: "organization.settings.index.notify.updated-title",
    defaultMessage: "Organization updated",
  },
  updatedText: {
    id: "organization.settings.index.notify.updated-text",
    defaultMessage: "Your organization has been updated.",
  },
  deletedTitle: {
    id: "organization.settings.index.notify.deleted-title",
    defaultMessage: "Organization deleted",
  },
  deletedText: {
    id: "organization.settings.index.notify.deleted-text",
    defaultMessage: "Your organization has been deleted.",
  },
});

const {
  organization,
  refresh: refreshOrganization,
  hasPermission,
  deleteIcon,
  patchIcon,
  patchOrganization,
} = inject("organizationContext");

const icon = ref(null);
const deletedIcon = ref(false);
const previewImage = ref(null);

const name = ref(organization.value.name);
const slug = ref(organization.value.slug);

const summary = ref(organization.value.description);

const patchData = computed(() => {
  const data = {};
  if (name.value !== organization.value.name) {
    data.name = name.value;
  }
  if (slug.value !== organization.value.slug) {
    data.slug = slug.value;
  }
  if (summary.value !== organization.value.description) {
    data.description = summary.value;
  }
  return data;
});

const hasChanges = computed(() => {
  return Object.keys(patchData.value).length > 0 || deletedIcon.value || icon.value;
});

const markIconForDeletion = () => {
  deletedIcon.value = true;
  icon.value = null;
  previewImage.value = null;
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

const orgId = useRouteId();

const onSaveChanges = useClientTry(async () => {
  if (hasChanges.value) {
    await patchOrganization(orgId, patchData.value);
  }

  if (deletedIcon.value) {
    await deleteIcon();
    deletedIcon.value = false;
  } else if (icon.value) {
    await patchIcon(icon.value);
    icon.value = null;
  }

  await refreshOrganization();

  addNotification({
    group: "main",
    title: formatMessage(messages.updatedTitle),
    text: formatMessage(messages.updatedText),
    type: "success",
  });
});

const onDeleteOrganization = useClientTry(async () => {
  await useBaseFetch(`organization/${orgId}`, {
    method: "DELETE",
    apiVersion: 3,
  });

  addNotification({
    group: "main",
    title: formatMessage(messages.deletedTitle),
    text: formatMessage(messages.deletedText),
    type: "success",
  });

  await navigateTo("/dashboard/organizations");
});
</script>

<template>
  <div class="normal-page__content">
    <ConfirmModal
      ref="modal_deletion"
      :title="formatMessage(messages.deleteModalTitle, { name: organization.name })"
      :description="formatMessage(messages.deleteModalDescription)"
      :has-to-type="true"
      :proceed-label="formatMessage(messages.deleteModalProceed)"
      :confirmation-text="organization.name"
      @proceed="onDeleteOrganization"
    />
    <div class="universal-card">
      <div class="label">
        <h3>
          <span class="label__title size-card-header">{{ formatMessage(messages.infoTitle) }}</span>
        </h3>
      </div>
      <label for="project-icon">
        <span class="label__title">{{ formatMessage(messages.iconLabel) }}</span>
      </label>
      <div class="input-group">
        <Avatar
          :src="deletedIcon ? null : previewImage ? previewImage : organization.icon_url"
          :alt="organization.name"
          size="md"
          class="project__icon"
        />
        <div class="input-stack">
          <FileInput
            id="project-icon"
            :max-size="262144"
            :show-icon="true"
            accept="image/png,image/jpeg,image/gif,image/webp"
            class="btn"
            :prompt="formatMessage(messages.uploadIcon)"
            :disabled="!hasPermission"
            @change="showPreviewImage"
          >
            <UploadIcon />
          </FileInput>
          <Button
            v-if="!deletedIcon && (previewImage || organization.icon_url)"
            :disabled="!hasPermission"
            @click="markIconForDeletion"
          >
            <TrashIcon />
            {{ formatMessage(messages.removeIcon) }}
          </Button>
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
        <div class="text-input-wrapper__before">https://inner-core.org/organization/</div>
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
      <div class="button-group">
        <Button color="primary" :disabled="!hasChanges" @click="onSaveChanges">
          <SaveIcon />
          {{ formatMessage(messages.saveChanges) }}
        </Button>
      </div>
    </div>
    <div class="universal-card">
      <div class="label">
        <h3>
          <span class="label__title size-card-header">{{
            formatMessage(messages.deleteTitle)
          }}</span>
        </h3>
      </div>
      <p>{{ formatMessage(messages.deleteDescription) }}</p>
      <Button color="danger" @click="() => $refs.modal_deletion.show()">
        <TrashIcon />
        {{ formatMessage(messages.deleteTitle) }}
      </Button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.summary-input {
  min-height: 8rem;
  max-width: 24rem;
}
</style>
