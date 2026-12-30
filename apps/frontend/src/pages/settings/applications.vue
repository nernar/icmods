<template>
  <div>
    <div class="universal-card">
    <ConfirmModal
      ref="modal_confirm"
      :title="formatMessage(deleteModalMessages.title)"
      :description="formatMessage(deleteModalMessages.description)"
      :proceed-label="formatMessage(deleteModalMessages.action)"
      @proceed="removeApp(editingId)"
    />
    <Modal ref="appModal" :header="formatMessage(appModalMessages.title)">
      <div class="universal-modal">
        <label for="app-name">
          <span class="label__title">{{ formatMessage(appModalMessages.nameLabel) }}</span>
        </label>
        <input
          id="app-name"
          v-model="name"
          maxlength="2048"
          type="text"
          autocomplete="off"
          :placeholder="formatMessage(appModalMessages.namePlaceholder)"
        />
        <label v-if="editingId" for="app-icon">
          <span class="label__title">{{ formatMessage(appModalMessages.iconLabel) }}</span>
        </label>
        <div v-if="editingId" class="icon-submission">
          <Avatar size="md" :src="icon" />
          <FileInput
            :max-size="262144"
            class="btn"
            :prompt="formatMessage(appModalMessages.uploadIcon)"
            accept="image/png,image/jpeg,image/gif,image/webp"
            @change="onImageSelection"
          >
            <UploadIcon />
          </FileInput>
        </div>
        <label v-if="editingId" for="app-url">
          <span class="label__title">{{ formatMessage(appModalMessages.urlLabel) }}</span>
        </label>
        <input
          v-if="editingId"
          id="app-url"
          v-model="url"
          maxlength="255"
          type="url"
          autocomplete="off"
          placeholder="https://example.com"
        />
        <label v-if="editingId" for="app-description">
          <span class="label__title">{{ formatMessage(commonMessages.descriptionLabel) }}</span>
        </label>
        <textarea
          v-if="editingId"
          id="app-description"
          v-model="description"
          class="description-textarea"
          maxlength="255"
          type="text"
          autocomplete="off"
          :placeholder="formatMessage(appModalMessages.descriptionPlaceholder)"
        />
        <label for="app-scopes">
          <span class="label__title">{{ formatMessage(commonMessages.scopesLabel) }}</span>
        </label>
        <div id="app-scopes" class="checkboxes">
          <Checkbox
            v-for="scope in scopeList"
            :key="scope"
            :label="scopesToLabels(getScopeValue(scope)).join(', ')"
            :model-value="hasScope(scopesVal, scope)"
            @update:model-value="() => (scopesVal = toggleScope(scopesVal, scope))"
          />
        </div>
        <label for="app-redirect-uris">
          <span class="label__title">{{ formatMessage(appModalMessages.redirectUrisLabel) }}</span>
        </label>
        <div class="uri-input-list">
          <div v-for="(_, index) in redirectUris" :key="index">
            <div class="input-group url-input-group-fixes">
              <input
                v-model="redirectUris[index]"
                maxlength="2048"
                type="url"
                autocomplete="off"
                placeholder="https://example.com/auth/callback"
              />
              <Button v-if="index !== 0" icon-only @click="() => redirectUris.splice(index, 1)">
                <TrashIcon />
              </Button>
              <Button
                v-if="index === 0"
                color="primary"
                icon-only
                @click="() => redirectUris.push('')"
              >
                <PlusIcon /> {{ formatMessage(appModalMessages.addMoreUris) }}
              </Button>
            </div>
          </div>
          <div v-if="redirectUris.length <= 0">
            <Button color="primary" icon-only @click="() => redirectUris.push('')">
              <PlusIcon /> {{ formatMessage(appModalMessages.addRedirectUri) }}
            </Button>
          </div>
        </div>

        <div class="submit-row input-group push-right">
          <button class="iconified-button" @click="$refs.appModal.hide()">
            <XIcon />
            {{ formatMessage(commonMessages.cancelButton) }}
          </button>
          <button
            v-if="editingId"
            :disabled="!canSubmit"
            type="button"
            class="iconified-button brand-button"
            @click="editApp"
          >
            <SaveIcon />
            {{ formatMessage(commonMessages.saveChangesButton) }}
          </button>
          <button
            v-else
            :disabled="!canSubmit"
            type="button"
            class="iconified-button brand-button"
            @click="createApp"
          >
            <PlusIcon />
            {{ formatMessage(appModalMessages.createApp) }}
          </button>
        </div>
      </div>
    </Modal>

    <div class="header__row">
      <div class="header__title">
        <h2 class="text-2xl">{{ formatMessage(commonSettingsMessages.applications) }}</h2>
      </div>
      <button
        class="btn btn-primary"
        @click="
          () => {
            name = null;
            icon = null;
            scopesVal = 0;
            redirectUris = [''];
            editingId = null;
            expires = null;
            $refs.appModal.show();
          }
        "
      >
        <PlusIcon /> {{ formatMessage(messages.newApp) }}
      </button>
    </div>
    <p>
      <IntlFormatted :message-id="messages.description">
        <template #doc-link="{ children }">
          <a class="text-link" href="https://docs.inner-core.org">
            <component :is="() => children" />
          </a>
        </template>
      </IntlFormatted>
    </p>
    <div v-for="app in usersApps" :key="app.id" class="universal-card recessed token mt-4">
      <div class="token-info">
        <div class="token-icon">
          <Avatar size="sm" :src="app.icon_url" />
          <div>
            <h2 class="token-title">{{ app.name }}</h2>
            <div>
              {{
                formatMessage(cardMessages.createdOn, {
                  date: formatDate(app.created),
                })
              }}
            </div>
          </div>
        </div>
        <div>
          <label for="token-information">
            <span class="label__title">{{ formatMessage(cardMessages.about) }}</span>
          </label>
          <div class="token-content">
            <div>
              {{ formatMessage(cardMessages.clientId) }}
              <CopyCode :text="app.id" />
            </div>
            <div v-if="!!clientCreatedInState(app.id)">
              <div>
                {{ formatMessage(cardMessages.clientSecret) }}
                <CopyCode :text="clientCreatedInState(app.id)?.client_secret" />
              </div>
              <div class="secret_disclaimer">
                <i> {{ formatMessage(cardMessages.secretDisclaimer) }} </i>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="token-actions">
        <button
          type="button"
          class="iconified-button raised-button"
          @click="
            () => {
              setForm({
                ...app,
                redirect_uris: app.redirect_uris.map((u) => u.uri) || [],
              });
              $refs.appModal.show();
            }
          "
        >
          <EditIcon />
          {{ formatMessage(commonMessages.editButton) }}
        </button>
        <button
          type="button"
          class="iconified-button raised-button"
          @click="
            () => {
              editingId = app.id;
              $refs.modal_confirm.show();
            }
          "
        >
          <TrashIcon />
          {{ formatMessage(commonMessages.deleteLabel) }}
        </button>
      </div>
    </div>
  </div>

  <div v-if="isModerator" class="universal-card">
      <ConfirmModal
        ref="webhookDeleteModal"
        :title="formatMessage(webhookMessages.deleteTitle)"
        :description="formatMessage(webhookMessages.deleteDesc)"
        :proceed-label="formatMessage(webhookMessages.deleteAction)"
        @proceed="removeWebhook"
      />
      <Modal ref="webhookModal" :header="formatMessage(webhookMessages.modalTitle)">
        <div class="universal-modal">
          <label for="webhook-name">
            <span class="label__title">{{ formatMessage(webhookMessages.nameLabel) }}</span>
          </label>
          <input
            id="webhook-name"
            v-model="webhookName"
            maxlength="128"
            type="text"
            autocomplete="off"
            :placeholder="formatMessage(webhookMessages.namePlaceholder)"
          />
          <label for="webhook-url">
            <span class="label__title">{{ formatMessage(webhookMessages.urlLabel) }}</span>
          </label>
          <input
            id="webhook-url"
            v-model="webhookUrl"
            maxlength="2048"
            type="url"
            autocomplete="off"
            placeholder="https://modbot.inner-core.org/webhooks/icmods"
          />
          <label for="webhook-events">
            <span class="label__title">{{ formatMessage(webhookMessages.eventsLabel) }}</span>
          </label>
          <div id="webhook-events" class="checkboxes">
            <Checkbox
              v-for="ev in webhookEventOptions"
              :key="ev.id"
              :label="formatMessage(ev.label)"
              :model-value="webhookEvents.includes(ev.id)"
              @update:model-value="() => toggleWebhookEvent(ev.id)"
            />
          </div>
          <label v-if="editingWebhookId" class="mt-2 flex items-center gap-2">
            <Checkbox
              :label="formatMessage(webhookMessages.enabledLabel)"
              :model-value="webhookEnabled"
              @update:model-value="(v) => (webhookEnabled = v)"
            />
          </label>
          <div class="submit-row input-group push-right">
            <button class="iconified-button" @click="$refs.webhookModal.hide()">
              <XIcon />
              {{ formatMessage(commonMessages.cancelButton) }}
            </button>
            <button
              :disabled="!canSubmitWebhook"
              type="button"
              class="iconified-button brand-button"
              @click="editingWebhookId ? saveWebhook() : createWebhook()"
            >
              <SaveIcon v-if="editingWebhookId" />
              <PlusIcon v-else />
              {{
                editingWebhookId
                  ? formatMessage(commonMessages.saveChangesButton)
                  : formatMessage(webhookMessages.createAction)
              }}
            </button>
          </div>
        </div>
      </Modal>

      <div>
        <div class="header__row">
          <div class="header__title">
            <h2 class="text-2xl">{{ formatMessage(webhookMessages.sectionTitle) }}</h2>
          </div>
          <button class="btn btn-primary" @click="openCreateWebhookModal">
            <PlusIcon /> {{ formatMessage(webhookMessages.newWebhook) }}
          </button>
        </div>
        <p>{{ formatMessage(webhookMessages.sectionDescription) }}</p>

        <div
          v-for="hook in modWebhooks"
          :key="hook.id"
          class="universal-card recessed token mt-4"
        >
          <div class="token-info">
            <h2 class="token-title">{{ hook.name }}</h2>
            <div class="webhook-url">{{ hook.url }}</div>
            <div class="webhook-events-row">
              <span
                class="webhook-badge"
                :class="hook.enabled ? 'webhook-badge--on' : 'webhook-badge--off'"
              >
                {{
                  hook.enabled
                    ? formatMessage(webhookMessages.statusEnabled)
                    : formatMessage(webhookMessages.statusDisabled)
                }}
              </span>
              <span v-for="ev in hook.events" :key="ev" class="webhook-badge">
                {{ formatWebhookEventLabel(ev) }}
              </span>
            </div>
            <div v-if="hook.last_delivery_at" class="secret_disclaimer">
              {{
                formatMessage(webhookMessages.lastDelivery, {
                  date: formatDateTime(hook.last_delivery_at),
                  status: hook.last_status_code ?? "ERR",
                })
              }}
            </div>
            <div v-if="webhookSecrets[hook.id]">
              <div>
                {{ formatMessage(webhookMessages.secretLabel) }}
                <CopyCode :text="webhookSecrets[hook.id]" />
              </div>
              <div class="secret_disclaimer">
                <i>{{ formatMessage(webhookMessages.secretDisclaimer) }}</i>
              </div>
            </div>
          </div>
          <div class="token-actions">
            <button type="button" class="iconified-button raised-button" @click="sendTestWebhook(hook.id)">
              {{ formatMessage(webhookMessages.testAction) }}
            </button>
            <button type="button" class="iconified-button raised-button" @click="rotateWebhookSecret(hook.id)">
              {{ formatMessage(webhookMessages.rotateAction) }}
            </button>
            <button type="button" class="iconified-button raised-button" @click="openEditWebhookModal(hook)">
              <EditIcon />
              {{ formatMessage(commonMessages.editButton) }}
            </button>
            <button
              type="button"
              class="iconified-button raised-button"
              @click="
                () => {
                  editingWebhookId = hook.id;
                  $refs.webhookDeleteModal.show();
                }
              "
            >
              <TrashIcon />
              {{ formatMessage(commonMessages.deleteLabel) }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { UploadIcon, PlusIcon, XIcon, TrashIcon, EditIcon, SaveIcon } from "@icmods/assets";
import {
  CopyCode,
  ConfirmModal,
  Button,
  Checkbox,
  Avatar,
  FileInput,
  commonMessages,
  commonSettingsMessages,
  useDateFormat,
} from "@icmods/ui";
import Modal from "~/components/ui/Modal.vue";

import {
  scopeList,
  hasScope,
  toggleScope,
  useScopes,
  getScopeValue,
} from "~/composables/auth/scopes.ts";

const { formatMessage } = useVIntl();
const { formatDate, formatDateTime } = useDateFormat();

const errorMessages = defineMessages({
  noEditingId: { id: "settings.applications.error.no-editing-id", defaultMessage: "No application selected" },
  noAppFound: { id: "settings.applications.error.not-found", defaultMessage: "Application not found" },
  noChanges: { id: "settings.applications.error.no-changes", defaultMessage: "No changes detected" },
});

const messages = defineMessages({
  pageTitle: {
    id: "settings.applications.page-title",
    defaultMessage: "Applications",
  },
  newApp: {
    id: "settings.applications.action.new",
    defaultMessage: "New Application",
  },
  description: {
    id: "settings.applications.description",
    defaultMessage:
      "Applications can be used to authenticate Inner Core users with your products. For more information, see <doc-link>Inner Core Mods API documentation</doc-link>.",
  },
});

const deleteModalMessages = defineMessages({
  title: {
    id: "settings.applications.modal.delete.title",
    defaultMessage: "Are you sure you want to delete this application?",
  },
  description: {
    id: "settings.applications.modal.delete.description",
    defaultMessage:
      "This will permanently delete this application and revoke all access tokens. (forever!)",
  },
  action: {
    id: "settings.applications.modal.delete.action",
    defaultMessage: "Delete this application",
  },
});

const appModalMessages = defineMessages({
  title: {
    id: "settings.applications.modal.info.title",
    defaultMessage: "Application information",
  },
  nameLabel: {
    id: "settings.applications.modal.info.name.label",
    defaultMessage: "Name",
  },
  namePlaceholder: {
    id: "settings.applications.modal.info.name.placeholder",
    defaultMessage: "Enter the application's name...",
  },
  iconLabel: {
    id: "settings.applications.modal.info.icon.label",
    defaultMessage: "Icon",
  },
  uploadIcon: {
    id: "settings.applications.modal.info.icon.upload",
    defaultMessage: "Upload icon",
  },
  urlLabel: {
    id: "settings.applications.modal.info.url.label",
    defaultMessage: "URL",
  },
  descriptionPlaceholder: {
    id: "settings.applications.modal.info.description.placeholder",
    defaultMessage: "Enter the application's description...",
  },
  redirectUrisLabel: {
    id: "settings.applications.modal.info.redirect-uris.label",
    defaultMessage: "Redirect uris",
  },
  addMoreUris: {
    id: "settings.applications.modal.info.redirect-uris.add-more",
    defaultMessage: "Add more",
  },
  addRedirectUri: {
    id: "settings.applications.modal.info.redirect-uris.add",
    defaultMessage: "Add a redirect uri",
  },
  createApp: {
    id: "settings.applications.modal.info.action.create",
    defaultMessage: "Create App",
  },
});

const cardMessages = defineMessages({
  createdOn: {
    id: "settings.applications.card.created-on",
    defaultMessage: "Created on {date}",
  },
  about: {
    id: "settings.applications.card.about",
    defaultMessage: "About",
  },
  clientId: {
    id: "settings.applications.card.client-id",
    defaultMessage: "Client ID",
  },
  clientSecret: {
    id: "settings.applications.card.client-secret",
    defaultMessage: "Client Secret",
  },
  secretDisclaimer: {
    id: "settings.applications.card.secret-disclaimer",
    defaultMessage: "Save your secret now, it will be hidden after you leave this page!",
  },
});

const iconUpdatedMessages = defineMessages({
  title: {
    id: "settings.applications.notification.icon-updated.title",
    defaultMessage: "Icon updated",
  },
  text: {
    id: "settings.applications.notification.icon-updated.text",
    defaultMessage: "Your application icon has been updated.",
  },
});

const webhookMessages = defineMessages({
  sectionTitle: {
    id: "settings.applications.webhooks.title",
    defaultMessage: "Moderation webhooks",
  },
  sectionDescription: {
    id: "settings.applications.webhooks.description",
    defaultMessage:
      "Receive signed HTTP POST notifications (X-ICMods-Signature-256) when projects enter review, reports are created, or Zorix rejects a project.",
  },
  newWebhook: {
    id: "settings.applications.webhooks.action.new",
    defaultMessage: "New Webhook",
  },
  modalTitle: {
    id: "settings.applications.webhooks.modal.title",
    defaultMessage: "Moderation webhook",
  },
  nameLabel: {
    id: "settings.applications.webhooks.modal.name.label",
    defaultMessage: "Name",
  },
  namePlaceholder: {
    id: "settings.applications.webhooks.modal.name.placeholder",
    defaultMessage: "Telegram moderation bot",
  },
  urlLabel: {
    id: "settings.applications.webhooks.modal.url.label",
    defaultMessage: "Payload URL",
  },
  eventsLabel: {
    id: "settings.applications.webhooks.modal.events.label",
    defaultMessage: "Events",
  },
  eventProjectReview: {
    id: "settings.applications.webhooks.event.project-review",
    defaultMessage: "Project submitted for review",
  },
  eventReportCreated: {
    id: "settings.applications.webhooks.event.report-created",
    defaultMessage: "Report created",
  },
  eventAutomodRejected: {
    id: "settings.applications.webhooks.event.automod-rejected",
    defaultMessage: "Zorix rejected",
  },
  enabledLabel: {
    id: "settings.applications.webhooks.modal.enabled",
    defaultMessage: "Enabled",
  },
  createAction: {
    id: "settings.applications.webhooks.action.create",
    defaultMessage: "Create Webhook",
  },
  deleteTitle: {
    id: "settings.applications.webhooks.modal.delete.title",
    defaultMessage: "Delete this moderation webhook?",
  },
  deleteDesc: {
    id: "settings.applications.webhooks.modal.delete.description",
    defaultMessage: "Notifications will immediately stop being sent to this URL.",
  },
  deleteAction: {
    id: "settings.applications.webhooks.modal.delete.action",
    defaultMessage: "Delete webhook",
  },
  statusEnabled: {
    id: "settings.applications.webhooks.status.enabled",
    defaultMessage: "Active",
  },
  statusDisabled: {
    id: "settings.applications.webhooks.status.disabled",
    defaultMessage: "Paused",
  },
  lastDelivery: {
    id: "settings.applications.webhooks.last-delivery",
    defaultMessage: "Last delivery: {date} (status: {status})",
  },
  secretLabel: {
    id: "settings.applications.webhooks.secret.label",
    defaultMessage: "Webhook Secret",
  },
  secretDisclaimer: {
    id: "settings.applications.webhooks.secret.disclaimer",
    defaultMessage: "Save this secret now — it will be hidden after you leave this page!",
  },
  testAction: {
    id: "settings.applications.webhooks.action.test",
    defaultMessage: "Test",
  },
  rotateAction: {
    id: "settings.applications.webhooks.action.rotate",
    defaultMessage: "Rotate secret",
  },
  testSuccessTitle: {
    id: "settings.applications.webhooks.test.success.title",
    defaultMessage: "Test webhook delivered",
  },
  testSuccessText: {
    id: "settings.applications.webhooks.test.success.text",
    defaultMessage: "Endpoint responded with HTTP {status}.",
  },
  testFailTitle: {
    id: "settings.applications.webhooks.test.fail.title",
    defaultMessage: "Test webhook failed",
  },
  testFailText: {
    id: "settings.applications.webhooks.test.fail.text",
    defaultMessage: "{error}",
  },
});

definePageMeta({
  middleware: "auth",
});

useHead({
  title: () => `${formatMessage(messages.pageTitle)} — Inner Core Mods`,
});

const data = useNuxtApp();
const { scopesToLabels } = useScopes();

const appModal = ref();

// Any apps created in the current state will be stored here
// Users can copy Client Secrets and such before the page reloads
const createdApps = ref([]);

const editingId = ref(null);
const name = ref(null);
const icon = ref(null);
const scopesVal = ref(BigInt(0));
const redirectUris = ref([""]);
const url = ref(null);
const description = ref(null);

const loading = ref(false);

const auth = await useAuth();

const { data: usersApps, refresh } = await useAsyncData(
  "usersApps",
  () =>
    useBaseFetch(`user/${auth.value.user.id}/oauth_apps`, {
      apiVersion: 3,
    }),
  {
    watch: [auth],
  },
);

const setForm = (app) => {
  if (app?.id) {
    editingId.value = app.id;
  } else {
    editingId.value = null;
  }
  name.value = app?.name || "";
  icon.value = app?.icon_url || "";
  scopesVal.value = app?.max_scopes || BigInt(0);
  url.value = app?.url || "";
  description.value = app?.description || "";

  if (app?.redirect_uris) {
    redirectUris.value = app.redirect_uris.map((uri) => uri?.uri || uri);
  } else {
    redirectUris.value = [""];
  }
};

const canSubmit = computed(() => {
  // Make sure name, scopes, and return uri are at least filled in
  const filledIn =
    name.value && name.value !== "" && name.value?.length > 2 && redirectUris.value.length > 0;
  // Make sure the redirect uris are either one empty string or all filled in with valid urls
  const oneValid = redirectUris.value.length === 1 && redirectUris.value[0] === "";
  let allValid;
  try {
    allValid = redirectUris.value.every((uri) => {
      const url = new URL(uri);
      return !!url;
    });
  } catch {
    allValid = false;
  }
  return filledIn && (oneValid || allValid);
});

const clientCreatedInState = (id) => {
  return createdApps.value.find((app) => app.id === id);
};

async function onImageSelection(files) {
  if (!editingId.value) {
    throw new Error(formatMessage(errorMessages.noEditingId));
  }

  if (files.length > 0) {
    const file = files[0];
    const extFromType = file.type.split("/")[1];

    await useBaseFetch("oauth/app/" + editingId.value + "/icon", {
      method: "PATCH",
      internal: true,
      body: file,
      query: {
        ext: extFromType,
      },
    });

    await refresh();

    const app = usersApps.value.find((app) => app.id === editingId.value);
    if (app) {
      setForm(app);
    }

    data.$notify({
      group: "main",
      title: formatMessage(iconUpdatedMessages.title),
      text: formatMessage(iconUpdatedMessages.text),
      type: "success",
    });
  }
}

async function createApp() {
  startLoading();
  loading.value = true;
  try {
    const createdAppInfo = await useBaseFetch("oauth/app", {
      method: "POST",
      internal: true,
      body: {
        name: name.value,
        icon_url: icon.value,
        max_scopes: Number(scopesVal.value), // JS is 52 bit for ints so we're good for now
        redirect_uris: redirectUris.value,
      },
    });

    createdApps.value.push(createdAppInfo);

    setForm(null);
    appModal.value.hide();

    await refresh();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
  loading.value = false;
  stopLoading();
}

async function editApp() {
  startLoading();
  loading.value = true;
  try {
    if (!editingId.value) {
      throw new Error(formatMessage(errorMessages.noEditingId));
    }

    // check if there's any difference between the current app and the one in the state
    const app = usersApps.value.find((app) => app.id === editingId.value);
    if (!app) {
      throw new Error(formatMessage(errorMessages.noAppFound));
    }

    if (
      app.name === name.value &&
      app.icon_url === icon.value &&
      app.max_scopes === scopesVal.value &&
      app.redirect_uris === redirectUris.value &&
      app.url === url.value &&
      app.description === description.value
    ) {
      setForm(null);
      editingId.value = null;
      appModal.value.hide();
      throw new Error(formatMessage(errorMessages.noChanges));
    }

    const body = {
      name: name.value,
      max_scopes: Number(scopesVal.value), // JS is 52 bit for ints so we're good for now
      redirect_uris: redirectUris.value,
    };

    if (url.value && url.value?.length > 0) {
      body.url = url.value;
    }

    if (description.value && description.value?.length > 0) {
      body.description = description.value;
    }

    if (icon.value && icon.value?.length > 0) {
      body.icon_url = icon.value;
    }

    await useBaseFetch("oauth/app/" + editingId.value, {
      method: "PATCH",
      internal: true,
      body,
    });

    await refresh();
    setForm(null);
    editingId.value = null;

    appModal.value.hide();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
  loading.value = false;
  stopLoading();
}

async function removeApp() {
  startLoading();
  try {
    if (!editingId.value) {
      throw new Error(formatMessage(errorMessages.noEditingId));
    }
    await useBaseFetch(`oauth/app/${editingId.value}`, {
      internal: true,
      method: "DELETE",
    });
    await refresh();
    editingId.value = null;
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
  stopLoading();
}

const isModerator = computed(() => {
  const role = auth.value?.user?.role;
  return role === "moderator" || role === "admin";
});

const webhookEventOptions = [
  { id: "project_review", label: webhookMessages.eventProjectReview },
  { id: "report_created", label: webhookMessages.eventReportCreated },
  { id: "automod_rejected", label: webhookMessages.eventAutomodRejected },
];

const formatWebhookEventLabel = (id) => {
  const match = webhookEventOptions.find((ev) => ev.id === id);
  return match ? formatMessage(match.label) : id;
};

const webhookModal = ref();
const webhookDeleteModal = ref();
const editingWebhookId = ref(null);
const webhookName = ref("");
const webhookUrl = ref("");
const webhookEvents = ref(["project_review", "report_created"]);
const webhookEnabled = ref(true);
const webhookSecrets = ref({});

const { data: modWebhooks, refresh: refreshWebhooks } = await useAsyncData(
  "moderationWebhooks",
  () =>
    isModerator.value
      ? useBaseFetch("moderation/webhooks", { internal: true }).catch(() => [])
      : Promise.resolve([]),
  {
    watch: [auth],
    default: () => [],
  },
);

const canSubmitWebhook = computed(() => {
  if (!webhookName.value.trim() || webhookEvents.value.length === 0) return false;
  try {
    const parsed = new URL(webhookUrl.value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
});

function toggleWebhookEvent(evId) {
  if (webhookEvents.value.includes(evId)) {
    webhookEvents.value = webhookEvents.value.filter((x) => x !== evId);
  } else {
    webhookEvents.value = [...webhookEvents.value, evId];
  }
}

function openCreateWebhookModal() {
  editingWebhookId.value = null;
  webhookName.value = "";
  webhookUrl.value = "";
  webhookEvents.value = ["project_review", "report_created"];
  webhookEnabled.value = true;
  webhookModal.value.show();
}

function openEditWebhookModal(hook) {
  editingWebhookId.value = hook.id;
  webhookName.value = hook.name;
  webhookUrl.value = hook.url;
  webhookEvents.value = [...hook.events];
  webhookEnabled.value = hook.enabled;
  webhookModal.value.show();
}

async function createWebhook() {
  startLoading();
  try {
    const created = await useBaseFetch("moderation/webhooks", {
      method: "POST",
      internal: true,
      body: {
        name: webhookName.value.trim(),
        url: webhookUrl.value.trim(),
        events: webhookEvents.value,
      },
    });
    if (created?.id && created?.secret) {
      webhookSecrets.value = { ...webhookSecrets.value, [created.id]: created.secret };
    }
    webhookModal.value.hide();
    await refreshWebhooks();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || err?.message || err,
      type: "error",
    });
  }
  stopLoading();
}

async function saveWebhook() {
  startLoading();
  try {
    await useBaseFetch(`moderation/webhooks/${editingWebhookId.value}`, {
      method: "PATCH",
      internal: true,
      body: {
        name: webhookName.value.trim(),
        url: webhookUrl.value.trim(),
        events: webhookEvents.value,
        enabled: webhookEnabled.value,
      },
    });
    webhookModal.value.hide();
    editingWebhookId.value = null;
    await refreshWebhooks();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || err?.message || err,
      type: "error",
    });
  }
  stopLoading();
}

async function removeWebhook() {
  if (!editingWebhookId.value) return;
  startLoading();
  try {
    await useBaseFetch(`moderation/webhooks/${editingWebhookId.value}`, {
      method: "DELETE",
      internal: true,
    });
    editingWebhookId.value = null;
    await refreshWebhooks();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || err?.message || err,
      type: "error",
    });
  }
  stopLoading();
}

async function rotateWebhookSecret(id) {
  startLoading();
  try {
    const updated = await useBaseFetch(`moderation/webhooks/${id}/rotate`, {
      method: "POST",
      internal: true,
    });
    if (updated?.secret) {
      webhookSecrets.value = { ...webhookSecrets.value, [id]: updated.secret };
    }
    await refreshWebhooks();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || err?.message || err,
      type: "error",
    });
  }
  stopLoading();
}

async function sendTestWebhook(id) {
  startLoading();
  try {
    const res = await useBaseFetch(`moderation/webhooks/${id}/test`, {
      method: "POST",
      internal: true,
    });
    if (res?.ok) {
      data.$notify({
        group: "main",
        title: formatMessage(webhookMessages.testSuccessTitle),
        text: formatMessage(webhookMessages.testSuccessText, { status: res.status_code ?? 200 }),
        type: "success",
      });
    } else {
      data.$notify({
        group: "main",
        title: formatMessage(webhookMessages.testFailTitle),
        text: formatMessage(webhookMessages.testFailText, {
          error: res?.error || `HTTP ${res?.status_code ?? "ERR"}`,
        }),
        type: "error",
      });
    }
    await refreshWebhooks();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || err?.message || err,
      type: "error",
    });
  }
  stopLoading();
}
</script>
<style lang="scss" scoped>
.description-textarea {
  height: 6rem;
  resize: vertical;
}

.secret_disclaimer {
  font-size: var(--font-size-sm);
}
.submit-row {
  padding-top: var(--gap-lg);
}
.uri-input-list {
  display: grid;
  row-gap: 0.5rem;
}
.url-input-group-fixes {
  width: 100%;

  input {
    width: 100% !important;
    flex-basis: 24rem !important;
  }
}
.checkboxes {
  display: grid;
  column-gap: 0.5rem;

  @media screen and (min-width: 432px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media screen and (min-width: 800px) {
    grid-template-columns: repeat(3, 1fr);
  }
}

.icon-submission {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--gap-md);
}

.token {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--gap-sm);

  .token-info {
    display: flex;
    flex-direction: column;
    gap: var(--gap-sm);
  }

  .token-content {
    display: grid;
    gap: var(--gap-xs);
  }

  .token-icon {
    display: flex;
    align-items: flex-start;
    gap: var(--gap-lg);
    padding-bottom: var(--gap-sm);
  }

  .token-heading {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--color-gray-700);

    margin-top: var(--spacing-card-md);
    margin-bottom: var(--spacing-card-sm);
  }

  .token-title {
    margin-bottom: var(--spacing-card-xs);
  }

  .token-actions {
    display: grid;
    grid-auto-flow: column;
    grid-template-rows: repeat(2, auto);
    align-items: stretch;
    gap: 0.5rem;
    flex-shrink: 0;
    margin-left: auto;
    align-self: flex-start;

    .iconified-button {
      width: 100%;
      justify-content: flex-start;
    }

    > :only-child {
      grid-row: auto;
    }
  }

  @media screen and (max-width: 799px) {
    .token-actions {
      grid-auto-flow: row;
      grid-template-rows: none;
      grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
      margin-left: 0;
      width: 100%;
    }
  }

  .input-group {
    margin-left: auto;

    // For the children override the padding so that y padding is --gap-sm and x padding is --gap-lg
    // Knossos global styling breaks everything
    > * {
      padding: var(--gap-sm) var(--gap-lg);
    }
  }

  @media screen and (min-width: 800px) {
    flex-direction: row;
  }
}
.webhook-url {
  font-family: var(--font-mono, monospace);
  font-size: var(--font-size-sm);
  color: var(--color-secondary);
  word-break: break-all;
}

.webhook-events-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.webhook-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.15rem 0.5rem;
  border-radius: var(--radius-xs, 0.35rem);
  font-size: var(--font-size-xs, 0.75rem);
  font-weight: 600;
  background: var(--color-button-bg);
  color: var(--color-base);

  &--on {
    background: var(--color-brand-highlight);
    color: var(--color-brand);
  }

  &--off {
    background: var(--color-red-highlight, rgba(255, 73, 110, 0.18));
    color: var(--color-red, #ff496e);
  }
}
</style>
