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
          @input="updatedName()"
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
          <div class="text-input-wrapper__before">https://inner-core.org/project/</div>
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
        <label for="visibility" class="flex flex-col gap-1">
          <span class="text-lg font-semibold text-contrast">
            {{ formatMessage(messages.visibilityLabel) }}
            <span class="text-brand-red">*</span>
          </span>
          <span>{{ formatMessage(messages.visibilityDescription) }}</span>
        </label>
        <DropdownSelect
          id="visibility"
          v-model="visibility"
          :options="visibilities"
          :display-name="(x) => x.display"
          :name="formatMessage(messages.visibilityLabel)"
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
      <div class="flex gap-2">
        <ButtonStyled color="brand">
          <button @click="createProject">
            <PlusIcon aria-hidden="true" />
            {{ formatMessage(messages.submitButton) }}
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <button @click="cancel">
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
import { NewModal, ButtonStyled, DropdownSelect } from "@icmods/ui";
import { slugify } from "@icmods/utils";
import { XIcon, PlusIcon } from "@icmods/assets";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  header: { id: "project.create.header", defaultMessage: "Creating a project" },
  nameLabel: { id: "project.create.name", defaultMessage: "Name" },
  namePlaceholder: { id: "project.create.name-placeholder", defaultMessage: "Enter project name..." },
  urlLabel: { id: "project.create.url", defaultMessage: "URL" },
  visibilityLabel: { id: "project.create.visibility", defaultMessage: "Visibility" },
  visibilityDescription: {
    id: "project.create.visibility-description",
    defaultMessage: "The visibility of your project after it has been approved.",
  },
  visibilityPublic: { id: "project.create.visibility.public", defaultMessage: "Public" },
  visibilityUnlisted: { id: "project.create.visibility.unlisted", defaultMessage: "Unlisted" },
  visibilityPrivate: { id: "project.create.visibility.private", defaultMessage: "Private" },
  summaryLabel: { id: "project.create.summary", defaultMessage: "Summary" },
  summaryDescription: {
    id: "project.create.summary-description",
    defaultMessage: "A sentence or two that describes your project.",
  },
  submitButton: { id: "project.create.submit", defaultMessage: "Create project" },
  cancelButton: { id: "project.create.cancel", defaultMessage: "Cancel" },
  errorTitle: { id: "project.create.error-title", defaultMessage: "An error occurred" },
});

const router = useRouter();
const app = useNuxtApp();

const props = defineProps({
  organizationId: {
    type: String,
    required: false,
    default: null,
  },
});

const modal = ref();

const name = ref("");
const slug = ref("");
const description = ref("");
const manualSlug = ref(false);
const visibilities = computed(() => [
  {
    actual: "approved",
    display: formatMessage(messages.visibilityPublic),
  },
  {
    actual: "unlisted",
    display: formatMessage(messages.visibilityUnlisted),
  },
  {
    actual: "private",
    display: formatMessage(messages.visibilityPrivate),
  },
]);
const visibilityKey = ref("approved");
const visibility = computed({
  get: () => visibilities.value.find((x) => x.actual === visibilityKey.value) ?? visibilities.value[0],
  set: (val) => {
    if (val?.actual) {
      visibilityKey.value = val.actual;
    }
  },
});

const cancel = () => {
  modal.value.hide();
};

async function createProject() {
  startLoading();

  const formData = new FormData();

  const auth = await useAuth();

  const projectData = {
    title: name.value.trim(),
    project_type: "mod",
    slug: slug.value,
    description: description.value.trim(),
    body: "",
    requested_status: visibility.value.actual,
    initial_versions: [],
    team_members: [
      {
        user_id: auth.value.user.id,
        name: auth.value.user.username,
        role: "Owner",
      },
    ],
    categories: [],
    client_side: "required",
    server_side: "required",
    license_id: "LicenseRef-Unknown",
    is_draft: true,
  };

  if (props.organizationId) {
    projectData.organization_id = props.organizationId;
  }

  formData.append("data", JSON.stringify(projectData));

  try {
    await useBaseFetch("project", {
      method: "POST",
      body: formData,
      headers: {
        "Content-Disposition": formData,
      },
    });

    modal.value.hide();
    await router.push({
      name: "type-id",
      params: {
        type: "project",
        id: slug.value,
      },
    });
  } catch (err) {
    app.$notify({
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
  slug.value = "";
  description.value = "";
  manualSlug.value = false;
  modal.value.show(event);
}

defineExpose({
  show,
});

function updatedName() {
  if (!manualSlug.value) {
    slug.value = slugify(name.value);
  }
}
</script>
