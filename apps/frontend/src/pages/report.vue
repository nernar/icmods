<template>
  <div class="page">
    <Card>
      <div class="content">
        <div>
          <h1 class="card-title-adjustments">{{ formatMessage(messages.title) }}</h1>
          <div>
            <p>
              <IntlFormatted :message-id="messages.intro1">
                <template #terms-link="{ children }">
                  <nuxt-link class="text-link" to="/legal/terms">
                    <component :is="() => children" />
                  </nuxt-link>
                </template>
                <template #rules-link="{ children }">
                  <nuxt-link class="text-link" to="/legal/rules">
                    <component :is="() => children" />
                  </nuxt-link>
                </template>
              </IntlFormatted>
            </p>
            <p>{{ formatMessage(messages.intro2) }}</p>
            <p>{{ formatMessage(messages.intro3) }}</p>
          </div>
        </div>
        <div class="report-info-section">
          <div class="report-info-item">
            <label for="report-item">{{ formatMessage(messages.itemTypeLabel) }}</label>
            <DropdownSelect
              id="report-item"
              v-model="reportItem"
              name="report-item"
              :options="reportItems"
              :display-name="formatReportItem"
              :multiple="false"
              :searchable="false"
              :show-no-results="false"
              :show-labels="false"
              :placeholder="formatMessage(messages.itemTypePlaceholder)"
            />
          </div>
          <div class="report-info-item">
            <label for="report-item-id">{{ formatMessage(messages.itemIdLabel) }}</label>
            <input
              id="report-item-id"
              v-model="reportItemID"
              type="text"
              :placeholder="formatMessage(messages.itemIdPlaceholder)"
              autocomplete="off"
              :disabled="reportItem === ''"
            />
          </div>
          <div class="report-info-item">
            <label for="report-type">{{ formatMessage(messages.reasonLabel) }}</label>
            <DropdownSelect
              id="report-type"
              v-model="reportType"
              name="report-type"
              :options="reportTypes"
              :multiple="false"
              :searchable="false"
              :show-no-results="false"
              :show-labels="false"
              :display-name="formatReportType"
              :placeholder="formatMessage(messages.reasonPlaceholder)"
            />
          </div>
        </div>
        <div class="report-submission-section">
          <div>
            <p>
              <IntlFormatted :message-id="messages.bodyHint">
                <template #strong="{ children }">
                  <strong>
                    <component :is="() => children" />
                  </strong>
                </template>
              </IntlFormatted>
            </p>
          </div>
          <MarkdownEditor v-model="reportBody" placeholder="" :on-image-upload="onImageUpload" />
        </div>
        <div class="submit-button">
          <Button
            id="submit-button"
            color="primary"
            :disabled="submitLoading || !canSubmit"
            @click="submitReport"
          >
            <SaveIcon aria-hidden="true" />
            {{ formatMessage(messages.submitButton) }}
          </Button>
        </div>
      </div>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Card, Button, MarkdownEditor, DropdownSelect } from "@icmods/ui";
import { SaveIcon } from "@icmods/assets";
import { useImageUpload } from "~/composables/image-upload.ts";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  pageTitle: { id: "report.submit.page-title", defaultMessage: "Submit a Report — Inner Core Mods" },
  title: { id: "report.submit.title", defaultMessage: "Submit a Report" },
  intro1: {
    id: "report.submit.intro-1",
    defaultMessage:
      "Modding should be safe for everyone, so we take abuse and malicious intent seriously at Inner Core Mods. If you encounter content that violates our <terms-link>Terms of Service</terms-link> or our <rules-link>Rules</rules-link>, please report it to us here.",
  },
  intro2: {
    id: "report.submit.intro-2",
    defaultMessage:
      "This form is intended exclusively for reporting abuse or harmful content to Inner Core Mods staff. For bugs related to specific projects, please use the project's designated Issues link or Discord channel.",
  },
  intro3: {
    id: "report.submit.intro-3",
    defaultMessage:
      "Your privacy is important to us; rest assured that your identifying information will be kept confidential.",
  },
  itemTypeLabel: { id: "report.submit.item-type", defaultMessage: "Item type to report" },
  itemTypePlaceholder: { id: "report.submit.item-type.placeholder", defaultMessage: "Choose report item" },
  itemProject: { id: "report.submit.item-type.project", defaultMessage: "Project" },
  itemVersion: { id: "report.submit.item-type.version", defaultMessage: "Version" },
  itemUser: { id: "report.submit.item-type.user", defaultMessage: "User" },
  itemIdLabel: { id: "report.submit.item-id", defaultMessage: "Item ID" },
  itemIdPlaceholder: { id: "report.submit.item-id.placeholder", defaultMessage: "ex. project ID" },
  reasonLabel: { id: "report.submit.reason", defaultMessage: "Reason for report" },
  reasonPlaceholder: { id: "report.submit.reason.placeholder", defaultMessage: "Choose report type" },
  typeSpam: { id: "report.submit.type.spam", defaultMessage: "Spam" },
  typeCopyright: { id: "report.submit.type.copyright", defaultMessage: "Copyright" },
  typeInappropriate: { id: "report.submit.type.inappropriate", defaultMessage: "Inappropriate" },
  typeMalicious: { id: "report.submit.type.malicious", defaultMessage: "Malicious" },
  typeNameSquatting: { id: "report.submit.type.name-squatting", defaultMessage: "Name squatting" },
  bodyHint: {
    id: "report.submit.body-hint",
    defaultMessage:
      "Please provide additional context about your report. Include links and images if possible. <strong>Empty reports will be closed.</strong>",
  },
  submitButton: { id: "report.submit.button", defaultMessage: "Submit" },
  errorTitle: { id: "report.submit.error.title", defaultMessage: "An error occurred" },
  errorAllFields: { id: "report.submit.error.all-fields", defaultMessage: "Please fill out all required fields" },
  errorItemType: { id: "report.submit.error.item-type", defaultMessage: "Please select a report item" },
  errorItemId: { id: "report.submit.error.item-id", defaultMessage: "Please enter a report item ID" },
  errorReason: { id: "report.submit.error.reason", defaultMessage: "Please select a report type" },
  errorBody: { id: "report.submit.error.body", defaultMessage: "Please enter a report body" },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});

const tags = useTags();
const route = useNativeRoute();
const router = useRouter();

const auth = await useAuth();

if (!auth.value.user) {
  router.push("/auth/sign-in?redirect=" + encodeURIComponent(route.fullPath));
}

const accessQuery = (id: string): string => {
  return route.query?.[id]?.toString() || "";
};

const submitLoading = ref<boolean>(false);

const uploadedImageIDs = ref<string[]>([]);

const reportBody = ref<string>(accessQuery("body"));
const reportItem = ref<string>(accessQuery("item"));
const reportItemID = ref<string>(accessQuery("itemID"));
const reportType = ref<string>("");

const reportItems = ["project", "version", "user"];
const reportTypes = computed(() => tags.value.reportTypes);

const canSubmit = computed(() => {
  return (
    reportItem.value !== "" &&
    reportItemID.value !== "" &&
    reportType.value !== "" &&
    reportBody.value !== ""
  );
});

const submissionValidation = () => {
  if (!canSubmit.value) {
    throw new Error(formatMessage(messages.errorAllFields));
  }

  if (reportItem.value === "") {
    throw new Error(formatMessage(messages.errorItemType));
  }

  if (reportItemID.value === "") {
    throw new Error(formatMessage(messages.errorItemId));
  }

  if (reportType.value === "") {
    throw new Error(formatMessage(messages.errorReason));
  }

  if (reportBody.value === "") {
    throw new Error(formatMessage(messages.errorBody));
  }

  return true;
};

const capitalizeString = (value?: string) => {
  if (!value) return "";
  return value?.charAt(0).toUpperCase() + value?.slice(1);
};

const formatReportItem = (value?: string) => {
  if (value === "project") return formatMessage(messages.itemProject);
  if (value === "version") return formatMessage(messages.itemVersion);
  if (value === "user") return formatMessage(messages.itemUser);
  return capitalizeString(value);
};

const formatReportType = (value?: string) => {
  if (value === "spam") return formatMessage(messages.typeSpam);
  if (value === "copyright") return formatMessage(messages.typeCopyright);
  if (value === "inappropriate") return formatMessage(messages.typeInappropriate);
  if (value === "malicious") return formatMessage(messages.typeMalicious);
  if (value === "name-squatting") return formatMessage(messages.typeNameSquatting);
  return capitalizeString(value);
};

const submitReport = async () => {
  submitLoading.value = true;

  let data: {
    [key: string]: unknown;
  } = {
    report_type: reportType.value,
    item_type: reportItem.value,
    item_id: reportItemID.value,
    body: reportBody.value,
  };

  function takeNLast<T>(arr: T[], n: number): T[] {
    return arr.slice(Math.max(arr.length - n, 0));
  }

  if (uploadedImageIDs.value.length > 0) {
    data = {
      ...data,
      uploaded_images: takeNLast(uploadedImageIDs.value, 10),
    };
  }

  try {
    submissionValidation();
  } catch (error) {
    submitLoading.value = false;

    if (error instanceof Error) {
      addNotification({
        group: "main",
        title: formatMessage(messages.errorTitle),
        text: error.message,
        type: "error",
      });
    }

    return;
  }

  try {
    const response = (await useBaseFetch("report", {
      method: "POST",
      body: data,
    })) as { id: string };

    submitLoading.value = false;

    if (response?.id) {
      navigateTo(`/dashboard/report/${response.id}`);
    }
  } catch (error) {
    submitLoading.value = false;

    if (error instanceof Error) {
      addNotification({
        group: "main",
        title: formatMessage(messages.errorTitle),
        text: error.message,
        type: "error",
      });
    }

    throw error;
  }
};

const onImageUpload = async (file: File) => {
  const item = await useImageUpload(file, { context: "report" });
  uploadedImageIDs.value.push(item.id);
  return item.url;
};
</script>

<style scoped lang="scss">
.submit-button {
  display: flex;
  justify-content: flex-end;
  width: 100%;

  margin-top: var(--spacing-card-md);
}

.card-title-adjustments {
  margin-block: var(--spacing-card-md) var(--spacing-card-sm);
}

.page {
  padding: 0.5rem;
  margin-left: auto;
  margin-right: auto;
  max-width: 56rem;
}

.content {
  // TODO: Get rid of this hack when removing global styles from the website.
  // Overflow decides the behavior of md editor but also clips the border.
  // In the future, we should use ring instead of block-shadow for the
  // green ring around the md editor
  padding-inline: var(--gap-md);
  padding-bottom: var(--gap-md);
  margin-inline: calc(var(--gap-md) * -1);

  display: grid;

  // Disable horizontal stretch
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
}

.report-info-section {
  display: block;

  width: 100%;
  gap: var(--gap-md);

  :global(.animated-dropdown) {
    & > .selected {
      height: 40px;
    }
  }

  .report-info-item {
    display: block;

    width: 100%;
    max-width: 100%;

    label {
      display: block;
      margin-bottom: var(--gap-sm);
      color: var(--color-text-dark);
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-bold);
      margin-block: var(--spacing-card-md) var(--spacing-card-sm);
    }
  }
}
</style>
