<template>
  <NewModal ref="modal" :header="formatMessage(messages.header)">
    <div class="flex flex-col gap-3">
      <div class="flex flex-col gap-2">
        <label for="name">
          <span class="text-lg font-semibold text-contrast">
            {{ formatMessage(messages.nameLabel) }}
            <span class="text-brand-red">*</span>
          </span>
        </label>
        <input
          id="name"
          v-model="name"
          type="text"
          maxlength="64"
          :placeholder="formatMessage(messages.namePlaceholder)"
          autocomplete="off"
          @input="updateSlug()"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label for="slug">
          <span class="text-lg font-semibold text-contrast">
            {{ formatMessage(messages.urlLabel) }}
            <span class="text-brand-red">*</span>
          </span>
        </label>
        <div class="text-input-wrapper">
          <div class="text-input-wrapper__before">https://inner-core.org/organization/</div>
          <input
            id="slug"
            v-model="slug"
            type="text"
            maxlength="64"
            autocomplete="off"
            @input="manualSlug = true"
          />
        </div>
      </div>
      <div class="flex flex-col gap-2">
        <label for="additional-information" class="flex flex-col gap-1">
          <span class="text-lg font-semibold text-contrast">
            {{ formatMessage(messages.summaryLabel) }}
            <span class="text-brand-red">*</span>
          </span>
          <span>{{ formatMessage(messages.summaryDescription) }}</span>
        </label>
        <div class="textarea-wrapper">
          <textarea id="additional-information" v-model="description" maxlength="256" />
        </div>
      </div>
      <p class="m-0 max-w-[30rem]">
        {{ formatMessage(messages.ownerNotice) }}
      </p>
      <div class="flex gap-2">
        <ButtonStyled color="brand">
          <button @click="createOrganization">
            <PlusIcon aria-hidden="true" />
            {{ formatMessage(messages.submitButton) }}
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <button @click="modal.hide()">
            <XIcon aria-hidden="true" />
            {{ formatMessage(messages.cancelButton) }}
          </button>
        </ButtonStyled>
      </div>
    </div>
  </NewModal>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { XIcon, PlusIcon } from "@icmods/assets";
import { ButtonStyled, NewModal } from "@icmods/ui";
import { slugify } from "@icmods/utils";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  header: { id: "organization.create.header", defaultMessage: "Creating an organization" },
  nameLabel: { id: "organization.create.name", defaultMessage: "Name" },
  namePlaceholder: { id: "organization.create.name-placeholder", defaultMessage: "Enter organization name..." },
  urlLabel: { id: "organization.create.url", defaultMessage: "URL" },
  summaryLabel: { id: "organization.create.summary", defaultMessage: "Summary" },
  summaryDescription: {
    id: "organization.create.summary-description",
    defaultMessage: "A sentence or two that describes your organization.",
  },
  ownerNotice: {
    id: "organization.create.owner-notice",
    defaultMessage:
      "You will be the owner of this organization, but you can invite other members and transfer ownership at any time.",
  },
  submitButton: { id: "organization.create.submit", defaultMessage: "Create organization" },
  cancelButton: { id: "organization.create.cancel", defaultMessage: "Cancel" },
  errorTitle: { id: "organization.create.error-title", defaultMessage: "An error occurred" },
});

const router = useNativeRouter();

const name = ref("");
const slug = ref("");
const description = ref("");
const manualSlug = ref(false);

const modal = ref();

async function createOrganization() {
  startLoading();
  try {
    const value = {
      name: name.value.trim(),
      description: description.value.trim(),
      slug: slug.value.trim().replace(/ +/g, ""),
    };

    const result = await useBaseFetch("organization", {
      method: "POST",
      body: JSON.stringify(value),
      apiVersion: 3,
    });

    modal.value.hide();

    await router.push(`/organization/${result.slug}`);
  } catch (err) {
    console.error(err);
    addNotification({
      group: "main",
      title: formatMessage(messages.errorTitle),
      text: err.data.description,
      type: "error",
    });
  }
  stopLoading();
}
function show(event) {
  name.value = "";
  description.value = "";
  modal.value.show(event);
}

function updateSlug() {
  if (!manualSlug.value) {
    slug.value = slugify(name.value);
  }
}

defineExpose({
  show,
});
</script>

<style scoped lang="scss">
.modal-creation {
  input {
    width: 20rem;
    max-width: 100%;
  }

  .text-input-wrapper {
    width: 100%;
  }

  textarea {
    min-height: 5rem;
  }

  .input-group {
    margin-top: var(--gap-md);
  }
}
</style>
