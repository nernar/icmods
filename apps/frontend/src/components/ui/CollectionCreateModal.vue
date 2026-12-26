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
          ref="nameInput"
          v-model="name"
          type="text"
          maxlength="64"
          :placeholder="formatMessage(messages.namePlaceholder)"
          autocomplete="off"
        />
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
        {{ formatMessage(messages.publicNotice, { count: projectIds.length }) }}
      </p>
      <div class="flex gap-2">
        <ButtonStyled color="brand">
          <button @click="create">
            <PlusIcon aria-hidden="true" />
            {{ formatMessage(messages.createButton) }}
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
import { NewModal, ButtonStyled } from "@icmods/ui";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  header: { id: "collection.create.header", defaultMessage: "Creating a collection" },
  nameLabel: { id: "collection.create.name", defaultMessage: "Name" },
  namePlaceholder: { id: "collection.create.name-placeholder", defaultMessage: "Enter collection name..." },
  summaryLabel: { id: "collection.create.summary", defaultMessage: "Summary" },
  summaryDescription: {
    id: "collection.create.summary-description",
    defaultMessage: "A sentence or two that describes your collection.",
  },
  publicNotice: {
    id: "collection.create.public-notice",
    defaultMessage:
      "Your new collection will be created as a public collection with {count, plural, =0 {no projects} one {# project} other {# projects}}.",
  },
  createButton: { id: "collection.create.submit", defaultMessage: "Create collection" },
  cancelButton: { id: "collection.create.cancel", defaultMessage: "Cancel" },
  errorTitle: { id: "collection.create.error-title", defaultMessage: "An error occurred" },
});

const router = useNativeRouter();

const name = ref("");
const description = ref("");

const modal = ref();
const nameInput = ref();

const props = defineProps({
  projectIds: {
    type: Array,
    default() {
      return [];
    },
  },
});

async function create() {
  startLoading();
  try {
    const result = await useBaseFetch("collection", {
      method: "POST",
      body: {
        name: name.value.trim(),
        description: description.value.trim(),
        projects: props.projectIds,
      },
      apiVersion: 3,
    });

    await initUserCollections();

    modal.value.hide();
    await router.push(`/collection/${result.id}`);
  } catch (err) {
    addNotification({
      group: "main",
      title: formatMessage(messages.errorTitle),
      text: err?.data?.description || err?.message || err,
      type: "error",
    });
  }
  stopLoading();
}
function show(event) {
  name.value = "";
  description.value = "";
  modal.value.show(event);
  nextTick(() => {
    nameInput.value?.focus();
  });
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
