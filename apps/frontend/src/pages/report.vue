<template>
  <div class="page">
    <Card>
      <div v-if="isInvalidReport" class="content invalid-report">
        <MascotMessage mood="clueless" :message="formatMessage(messages.invalidTargetMessage)">
          <ButtonStyled color="brand">
            <nuxt-link to="/">
              <HomeIcon aria-hidden="true" />
              {{ formatMessage(messages.goHome) }}
            </nuxt-link>
          </ButtonStyled>
        </MascotMessage>
      </div>
      <div v-else class="content">
        <div>
          <h1 class="card-title-adjustments">{{ formatMessage(messages.title) }}</h1>
          <nuxt-link
            v-if="reportItem === 'project' && targetProject"
            :to="`/${$getProjectTypeForUrl(targetProject.project_type, targetProject.loaders)}/${targetProject.slug || targetProject.id}`"
            class="report-target-card"
            target="_blank"
          >
            <EntityAvatar
              :src="targetProject.icon_url"
              :alt="targetProject.title"
              :kind="$getProjectTypeForUrl(targetProject.project_type, targetProject.loaders)"
              size="sm"
              raised
            />
            <div class="target-info">
              <div class="target-title-row">
                <span class="target-title">{{ targetProject.title }}</span>
              </div>
              <p v-if="targetProject.description" class="target-subtitle">
                {{ targetProject.description }}
              </p>
            </div>
            <ExternalIcon class="target-external" aria-hidden="true" />
          </nuxt-link>
          <nuxt-link
            v-else-if="reportItem === 'version' && targetVersion && targetProject"
            :to="`/${$getProjectTypeForUrl(targetProject.project_type, targetProject.loaders)}/${targetProject.slug || targetProject.id}/version/${targetVersion.id}`"
            class="report-target-card"
            target="_blank"
          >
            <EntityAvatar
              :src="targetProject.icon_url"
              :alt="targetProject.title"
              kind="version"
              size="sm"
              raised
            />
            <div class="target-info">
              <div class="target-title-row">
                <span class="target-title">{{ targetVersion.name }}</span>
                <Badge
                  v-if="targetVersion.version_type === 'release'"
                  type="release"
                  color="brand"
                />
                <Badge
                  v-else-if="targetVersion.version_type === 'beta'"
                  type="beta"
                  color="orange"
                />
                <Badge
                  v-else-if="targetVersion.version_type === 'alpha'"
                  type="alpha"
                  color="red"
                />
              </div>
              <p class="target-subtitle">
                <span>{{ targetProject.title }}</span>
                <span v-if="targetVersion.date_published">
                  {{ formatDateTime(targetVersion.date_published) }}
                </span>
              </p>
            </div>
            <ExternalIcon class="target-external" aria-hidden="true" />
          </nuxt-link>
          <nuxt-link
            v-else-if="reportItem === 'user' && targetUser"
            :to="`/user/${targetUser.username}`"
            class="report-target-card"
            target="_blank"
          >
            <EntityAvatar
              :src="targetUser.avatar_url"
              :alt="targetUser.username"
              kind="user"
              size="sm"
              raised
            />
            <div class="target-info">
              <div class="target-title-row">
                <span class="target-title">{{ targetUser.username }}</span>
                <Badge
                  v-if="targetUser.role && targetUser.role !== 'developer'"
                  :type="targetUser.role"
                />
              </div>
              <p v-if="targetUser.created" class="target-subtitle">
                {{ formatDateTime(targetUser.created) }}
              </p>
            </div>
            <ExternalIcon class="target-external" aria-hidden="true" />
          </nuxt-link>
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
import { Card, Button, ButtonStyled, MarkdownEditor, DropdownSelect, MascotMessage, useDateFormat } from "@icmods/ui";
import {
  SaveIcon,
  HomeIcon,
  ExternalIcon,
} from "@icmods/assets";
import EntityAvatar from "~/components/ui/EntityAvatar.vue";
import Badge from "~/components/ui/Badge.vue";
import { useImageUpload } from "~/composables/image-upload.ts";

const vintl = useVIntl();
const { formatMessage } = vintl;
const { formatDateTime } = useDateFormat();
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
  invalidTargetMessage: {
    id: "report.submit.invalid-target",
    defaultMessage: "This report link is invalid or the target could not be found.",
  },
  goHome: {
    id: "report.submit.go-home",
    defaultMessage: "Go to home page",
  },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});

const tags = useTags();
const route = useNativeRoute();
const router = useRouter();
const runtimeConfig = useRuntimeConfig();
const initialLocale = vintl.locale;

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

const validReportItems = ["project", "version", "user"];
const reportTypes = computed(() => tags.value.reportTypes);

const initialToken = auth.value?.token;

const fetchTarget = async (path: string) => {
  const headers: Record<string, string> = {};
  if (initialToken) headers.Authorization = initialToken;
  if (initialLocale) headers["Accept-Language"] = initialLocale;
  return await $fetch<any>(`${runtimeConfig.public.apiBaseUrl}${path}`, { headers });
};

const { data: targetData } = await useAsyncData(
  `report-target:${reportItem.value}:${reportItemID.value}`,
  async () => {
    const item = reportItem.value;
    const id = reportItemID.value.trim();
    if (!validReportItems.includes(item) || !id) {
      return { invalid: true, project: null, version: null, user: null };
    }
    try {
      if (item === "project") {
        const project = await fetchTarget(`project/${encodeURIComponent(id)}`);
        return { invalid: !project?.id, project: project || null, version: null, user: null };
      }
      if (item === "version") {
        const version = await fetchTarget(`version/${encodeURIComponent(id)}`);
        if (!version?.id) return { invalid: true, project: null, version: null, user: null };
        const project = version.project_id
          ? await fetchTarget(`project/${encodeURIComponent(version.project_id)}`).catch(() => null)
          : null;
        return { invalid: !project?.id, project, version, user: null };
      }
      if (item === "user") {
        const user = await fetchTarget(`user/${encodeURIComponent(id)}`);
        return { invalid: !user?.id, project: null, version: null, user: user || null };
      }
    } catch {
      return { invalid: true, project: null, version: null, user: null };
    }
    return { invalid: true, project: null, version: null, user: null };
  },
);

const isInvalidReport = computed(() => Boolean(targetData.value?.invalid));
const targetProject = computed(() => targetData.value?.project ?? null);
const targetVersion = computed(() => targetData.value?.version ?? null);
const targetUser = computed(() => targetData.value?.user ?? null);

const canSubmit = computed(() => {
  return (
    !isInvalidReport.value &&
    reportItem.value !== "" &&
    reportItemID.value !== "" &&
    reportType.value !== "" &&
    reportBody.value !== ""
  );
});

const submissionValidation = () => {
  if (isInvalidReport.value) {
    throw new Error(formatMessage(messages.invalidTargetMessage));
  }

  if (!canSubmit.value) {
    throw new Error(formatMessage(messages.errorAllFields));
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

  &.invalid-report {
    padding-block: var(--gap-lg);
  }
}

.report-target-card {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-block: var(--spacing-card-sm) var(--spacing-card-md);
  padding: 0.75rem 1rem;
  border-radius: var(--size-rounded-sm);
  background-color: var(--color-bg);
  text-decoration: none;
  color: inherit;
  transition: filter 0.15s ease;

  &:hover {
    filter: brightness(1.06);
  }

  .target-info {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    min-width: 0;
    flex: 1;
  }

  .target-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
  }

  .target-title {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-bold);
    color: var(--color-text-dark);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .target-subtitle {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    font-size: var(--font-size-sm);
    color: var(--color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .target-external {
    width: 1.1rem;
    height: 1.1rem;
    color: var(--color-secondary);
    flex-shrink: 0;
  }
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
