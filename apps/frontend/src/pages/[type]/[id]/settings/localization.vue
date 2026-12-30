<template>
  <div>
    <ModalConfirm
      ref="deleteModal"
      :title="formatMessage(messages.deleteConfirmTitle)"
      :description="formatMessage(messages.deleteConfirmDesc, { locale: formatLocaleName(activeLocale) })"
      :has-to-type="false"
      :proceed-label="formatMessage(messages.deleteButton)"
      @proceed="deleteActiveTranslation"
    />

    <section class="universal-card">
      <h2>{{ formatMessage(messages.title) }}</h2>

      <div class="adjacent-input">
        <div class="label">
          <span class="label__title">{{ formatMessage(messages.primaryLanguage) }}</span>
          <span class="label__description">{{ formatMessage(messages.primaryLanguageDesc) }}</span>
        </div>
        <DropdownSelect
          v-model="primaryLocale"
          name="primary-locale"
          :options="supportedLocales"
          :display-name="formatLocaleName"
          :disabled="!canEdit || savingPrimary"
          @change="onPrimaryLocaleChange"
        />
      </div>
    </section>

    <section class="universal-card">
      <div class="section-head">
        <h2>{{ formatMessage(messages.translationLanguage) }}</h2>
        <div class="input-group">
          <button
            v-if="activeLocale && !isViewingPrimary"
            type="button"
            class="btn control-height filter-chip"
            :class="{ selected: onlyUntranslated }"
            :aria-pressed="onlyUntranslated"
            @click="onlyUntranslated = !onlyUntranslated"
          >
            <CheckIcon v-if="onlyUntranslated" aria-hidden="true" />
            <span>{{ formatMessage(messages.untranslatedOnly) }}</span>
          </button>
          <DropdownSelect
            v-if="editableLocales.length > 0"
            v-model="activeLocale"
            name="target-locale"
            :options="editableLocales"
            :display-name="formatLocaleWithProgress"
            :disabled="!canEdit"
          />
          <button
            v-for="loc in addableLocales"
            :key="loc"
            type="button"
            class="iconified-button control-height"
            :disabled="!canEdit"
            @click="addLocale(loc)"
          >
            <PlusIcon aria-hidden="true" />
            {{ formatMessage(messages.addLanguage, { locale: formatLocaleName(loc) }) }}
          </button>
          <button
            v-if="activeSavedTranslation && !isViewingPrimary"
            type="button"
            class="iconified-button icon-only delete-icon-btn"
            :title="formatMessage(messages.deleteButton)"
            :aria-label="formatMessage(messages.deleteButton)"
            :disabled="!canEdit"
            @click="$refs.deleteModal.show()"
          >
            <TrashIcon aria-hidden="true" />
          </button>
        </div>
      </div>

      <MascotMessage
        v-if="!activeLocale"
        mood="clueless"
        :message="formatMessage(messages.selectOrAddPrompt)"
      />

      <template v-else>
        <MascotMessage
          v-if="allTranslated"
          mood="clueless"
          :message="formatMessage(messages.allTranslatedMessage)"
        />

        <template v-if="showSummarySection">
          <div class="label">
            <label for="loc-description">
              <span class="label__title">{{ formatMessage(messages.summaryFieldLabel) }}</span>
            </label>
          </div>
          <div
            class="diff-gutter summary-gutter"
            :class="{
              'is-outdated': !isViewingPrimary && progress.descriptionOutdated,
              'is-missing': !isViewingPrimary && !descriptionDraft.trim(),
            }"
            :title="isViewingPrimary ? undefined : getFieldTooltip(!descriptionDraft.trim(), progress.descriptionOutdated)"
          >
            <div class="textarea-wrapper summary-input">
              <textarea
                id="loc-description"
                v-model="descriptionDraft"
                :placeholder="source.description"
                :disabled="isReadOnly"
              />
            </div>
          </div>
        </template>

        <template v-if="showBodySection">
          <div class="section-head section-head--body">
            <div class="label">
              <h3>
                <span class="label__title">{{ formatMessage(messages.bodyFieldLabel) }}</span>
              </h3>
            </div>
            <Chips
              v-model="editorMode"
              :items="['blocks', 'full']"
              :format-label="formatEditorMode"
              :capitalize="false"
            />
          </div>

          <p v-if="!isViewingPrimary && progress.structureDiverged" class="known-errors">
            {{ formatMessage(messages.structureDivergedWarning) }}
          </p>

          <MarkdownTranslationEditor
            v-if="editorMode === 'blocks'"
            v-model="bodyDraft"
            :source="source.body"
            :blocks="displayedBlocks"
            :disabled="isReadOnly"
            :source-changed-label="formatMessage(messages.changedBadge)"
            :missing-label="formatMessage(messages.missingBadge)"
          />

          <template v-else>
            <div v-if="!isViewingPrimary" class="source-toggle-row">
              <Toggle id="loc-show-primary" v-model="showPrimarySource" />
              <label for="loc-show-primary">{{ formatMessage(messages.showPrimarySource) }}</label>
            </div>
            <div
              v-if="!isViewingPrimary && showPrimarySource"
              class="universal-card recessed markdown-body"
              v-html="renderHighlightedString(source.body || '')"
            />
            <MarkdownEditor
              :model-value="fullEditorText"
              :on-image-upload="onUploadHandler"
              :disabled="isReadOnly"
              @update:model-value="onFullBodyInput"
            />
          </template>
        </template>

        <template v-if="showGallerySection">
          <div class="label">
            <h3>
              <span class="label__title">{{ formatMessage(messages.galleryFieldLabel) }}</span>
            </h3>
          </div>
          <p v-if="translatableGallery.length === 0" class="label__description">
            {{ formatMessage(messages.galleryEmpty) }}
          </p>
          <div v-else class="items">
            <div
              v-for="item in visibleGallery"
              :key="item.key"
              class="card recessed gallery-item"
            >
              <img :src="item.url" :alt="item.title || 'gallery-image'" />
              <div class="gallery-body">
                <div
                  v-if="shouldShowGalleryField(item, 'title')"
                  class="gallery-field"
                  :class="{ 'is-missing': !isViewingPrimary && !getGalleryDraft(item.key).title.trim() }"
                  :title="isViewingPrimary ? undefined : getFieldTooltip(!getGalleryDraft(item.key).title.trim(), false)"
                >
                  <input
                    :value="getGalleryDraft(item.key).title"
                    type="text"
                    maxlength="64"
                    :placeholder="item.title"
                    :disabled="isReadOnly"
                    @input="setGalleryDraftField(item.key, 'title', $event.target.value)"
                  />
                </div>
                <div
                  v-if="shouldShowGalleryField(item, 'description')"
                  class="gallery-field"
                  :class="{ 'is-missing': !isViewingPrimary && !getGalleryDraft(item.key).description.trim() }"
                  :title="isViewingPrimary ? undefined : getFieldTooltip(!getGalleryDraft(item.key).description.trim(), false)"
                >
                  <div class="textarea-wrapper">
                    <textarea
                      :value="getGalleryDraft(item.key).description"
                      rows="2"
                      maxlength="255"
                      :placeholder="item.description"
                      :disabled="isReadOnly"
                      @input="setGalleryDraftField(item.key, 'description', $event.target.value)"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>

        <div v-if="!allTranslated || hasChanges" class="input-group save-row">
          <button
            type="button"
            class="iconified-button brand-button"
            :disabled="isReadOnly || saving || !hasChanges"
            @click="saveTranslation"
          >
            <SaveIcon aria-hidden="true" />
            {{ formatMessage(messages.saveChanges) }}
          </button>
          <span v-if="!canEdit" class="label__description">
            {{ formatMessage(messages.readOnlyHint) }}
          </span>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import {
  CheckIcon,
  PlusIcon,
  SaveIcon,
  TrashIcon,
} from "@icmods/assets";
import {
  Chips,
  DropdownSelect,
  MarkdownEditor,
  MarkdownTranslationEditor,
  MascotMessage,
  Toggle,
  commonMessages,
} from "@icmods/ui";
import {
  SUPPORTED_PROJECT_LOCALES,
  computeTranslationProgress,
  renderHighlightedString,
} from "@icmods/utils";
import ModalConfirm from "~/components/ui/ModalConfirm.vue";
import { addNotification } from "~/composables/notifs.js";
import { useImageUpload } from "~/composables/image-upload.ts";

const EDIT_DETAILS = 1 << 2;
const EDIT_BODY = 1 << 3;

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
  currentMember: {
    type: Object,
    default: null,
  },
  patchProject: {
    type: Function,
    required: true,
  },
  translationsData: {
    type: Object,
    default: null,
  },
  refreshTranslations: {
    type: Function,
    default: async () => {},
  },
});

const { formatMessage } = useVIntl();

async function onUploadHandler(file) {
  const response = await useImageUpload(file, {
    context: "project",
    projectID: props.project.id,
  });
  return response.url;
}

const messages = defineMessages({
  title: { id: "project.settings.localization.title", defaultMessage: "Localization" },
  primaryLanguage: { id: "project.settings.localization.primary-language", defaultMessage: "Primary language" },
  primaryLanguageDesc: {
    id: "project.settings.localization.primary-language-desc",
    defaultMessage: "The source language of General, Description, and Gallery. All translations are tracked relative to it.",
  },
  primaryBadge: { id: "project.settings.localization.primary-badge", defaultMessage: "primary" },
  translationLanguage: { id: "project.settings.localization.translation-language", defaultMessage: "Translation" },
  addLanguage: { id: "project.settings.localization.add-language", defaultMessage: "Add {locale}" },
  selectOrAddPrompt: {
    id: "project.settings.localization.select-prompt",
    defaultMessage: "Add a language above to start translating this project.",
  },
  changedBadge: { id: "project.settings.localization.changed", defaultMessage: "Source changed" },
  missingBadge: { id: "project.settings.localization.missing", defaultMessage: "Not translated" },
  blocksMode: { id: "project.settings.localization.mode-blocks", defaultMessage: "Paragraphs" },
  fullMode: { id: "project.settings.localization.mode-full", defaultMessage: "Full Markdown" },
  showPrimarySource: { id: "project.settings.localization.show-primary", defaultMessage: "Show primary text" },
  summaryFieldLabel: { id: "project.settings.general.summary-label", defaultMessage: "Summary" },
  bodyFieldLabel: { id: "project.settings.description.title", defaultMessage: "Description" },
  galleryFieldLabel: { id: "project.settings.localization.gallery-field", defaultMessage: "Gallery" },
  galleryEmpty: {
    id: "project.settings.localization.gallery-empty",
    defaultMessage: "No gallery images with text to translate.",
  },
  structureDivergedWarning: {
    id: "project.settings.localization.structure-diverged",
    defaultMessage:
      "The block structure of this translation differs from the primary text. Switch to Full Markdown if you want to preserve custom sections.",
  },
  saveChanges: { id: "project.settings.save-changes", defaultMessage: "Save changes" },
  deleteButton: { id: "project.settings.localization.delete", defaultMessage: "Delete" },
  deleteConfirmTitle: {
    id: "project.settings.localization.delete-title",
    defaultMessage: "Delete translation?",
  },
  deleteConfirmDesc: {
    id: "project.settings.localization.delete-desc",
    defaultMessage: "The {locale} translation will be permanently removed.",
  },
  savedTitle: { id: "project.settings.localization.saved-title", defaultMessage: "Translation saved" },
  savedText: { id: "project.settings.localization.saved-text", defaultMessage: "Your translation has been saved." },
  deletedTitle: { id: "project.settings.localization.deleted-title", defaultMessage: "Translation deleted" },
  deletedText: { id: "project.settings.localization.deleted-text", defaultMessage: "Translation removed." },
  readOnlyHint: {
    id: "project.settings.localization.read-only",
    defaultMessage: "You need Edit Details or Edit Body permission to edit translations.",
  },
  untranslatedOnly: {
    id: "project.settings.localization.untranslated-only",
    defaultMessage: "Untranslated",
  },
  allTranslatedMessage: {
    id: "project.settings.localization.all-translated",
    defaultMessage: "This language is done, take a breather.",
  },
});

const supportedLocales = [...SUPPORTED_PROJECT_LOCALES];
const LOCALE_LABELS = {
  "en-US": "English",
  "ru-RU": "Русский",
};

function formatLocaleName(loc) {
  return LOCALE_LABELS[loc] || loc;
}

function formatEditorMode(mode) {
  return mode === "full" ? formatMessage(messages.fullMode) : formatMessage(messages.blocksMode);
}

function getFieldTooltip(missing, outdated) {
  if (outdated) return formatMessage(messages.changedBadge);
  if (missing) return formatMessage(messages.missingBadge);
  return undefined;
}

const canEdit = computed(() => {
  const perms = props.currentMember?.permissions ?? 0;
  return (perms & EDIT_BODY) === EDIT_BODY || (perms & EDIT_DETAILS) === EDIT_DETAILS;
});

const localTranslations = ref([]);
watch(
  () => props.translationsData,
  (val) => {
    localTranslations.value = Array.isArray(val?.translations)
      ? val.translations.map((t) => ({ ...t, gallery: { ...(t.gallery || {}) } }))
      : [];
  },
  { immediate: true },
);

const primaryLocale = ref(
  props.translationsData?.primary_locale || props.project?.primary_locale || "en-US",
);
watch(
  () => props.translationsData?.primary_locale || props.project?.primary_locale,
  (val) => {
    if (val) primaryLocale.value = val;
  },
);

const sourceGallery = computed(() => {
  const items = props.translationsData?.source_gallery ?? props.project?.gallery ?? [];
  return items.map((g) => ({
    key: g.raw_url || g.url,
    url: g.url,
    raw_url: g.raw_url || g.url,
    title: (g.title || "").trim(),
    description: (g.description || "").trim(),
  }));
});

const translatableGallery = computed(() =>
  sourceGallery.value.filter((item) => item.title || item.description),
);

const source = computed(() => ({
  description: props.translationsData?.source_description ?? props.project?.description ?? "",
  body: props.translationsData?.source_body ?? props.project?.body ?? "",
  gallery: sourceGallery.value,
  source_hash: props.translationsData?.source_hash ?? null,
}));

const draftLocales = ref([]);
const editableLocales = computed(() => {
  const list = [];
  for (const t of localTranslations.value) {
    if (t.locale !== primaryLocale.value && !list.includes(t.locale)) {
      list.push(t.locale);
    }
  }
  for (const loc of draftLocales.value) {
    if (loc !== primaryLocale.value && !list.includes(loc)) {
      list.push(loc);
    }
  }
  if (primaryLocale.value && !list.includes(primaryLocale.value)) {
    list.push(primaryLocale.value);
  }
  return list;
});

const addableLocales = computed(() =>
  supportedLocales.filter((loc) => loc !== primaryLocale.value && !editableLocales.value.includes(loc)),
);

const activeLocale = ref(
  editableLocales.value.find((loc) => loc !== primaryLocale.value) || primaryLocale.value || "",
);
watch(editableLocales, (list) => {
  if (!list.includes(activeLocale.value)) {
    activeLocale.value = list.find((loc) => loc !== primaryLocale.value) || list[0] || "";
  }
});

const isViewingPrimary = computed(() => Boolean(activeLocale.value && activeLocale.value === primaryLocale.value));
const isReadOnly = computed(() => !canEdit.value || isViewingPrimary.value);

const activeSavedTranslation = computed(
  () => localTranslations.value.find((t) => t.locale === activeLocale.value) || null,
);

const descriptionDraft = ref("");
const bodyDraft = ref("");
const fullEditorText = ref("");
const galleryDraft = ref({});
const editorMode = ref("blocks");
const onlyUntranslated = ref(false);
const showPrimarySource = ref(false);
const saving = ref(false);
const savingPrimary = ref(false);
const pendingSnapshot = ref({
  summary: true,
  blockIndices: new Set(),
  galleryKeys: {},
});

function normalizeGalleryMap(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    const t = v?.title ? String(v.title) : "";
    const d = v?.description ? String(v.description) : "";
    if (t.trim() || d.trim()) {
      out[k] = { title: t.trim(), description: d.trim() };
    }
  }
  return out;
}

function getGalleryDraft(key) {
  return galleryDraft.value[key] || { title: "", description: "" };
}

function setGalleryDraftField(key, field, value) {
  const existing = getGalleryDraft(key);
  galleryDraft.value = {
    ...galleryDraft.value,
    [key]: {
      title: field === "title" ? value : existing.title,
      description: field === "description" ? value : existing.description,
    },
  };
}

function syncDraftsFromActive() {
  if (isViewingPrimary.value) {
    descriptionDraft.value = source.value.description || "";
    bodyDraft.value = source.value.body || "";
    const copy = {};
    for (const item of sourceGallery.value) {
      copy[item.key] = {
        title: item.title || "",
        description: item.description || "",
      };
    }
    galleryDraft.value = copy;
    return;
  }
  const saved = activeSavedTranslation.value;
  descriptionDraft.value = saved?.description || "";
  bodyDraft.value = saved?.body || "";
  const copy = {};
  if (saved?.gallery && typeof saved.gallery === "object") {
    for (const [k, v] of Object.entries(saved.gallery)) {
      copy[k] = {
        title: v?.title || "",
        description: v?.description || "",
      };
    }
  }
  galleryDraft.value = copy;
}

function syncFullEditorText() {
  fullEditorText.value = bodyDraft.value.trim()
    ? bodyDraft.value
    : (source.value.body || "");
}

function onFullBodyInput(value) {
  fullEditorText.value = value;
  bodyDraft.value = value;
}

watch(editorMode, (mode) => {
  if (mode === "full") {
    syncFullEditorText();
  }
});

watch(activeLocale, () => {
  syncDraftsFromActive();
  if (editorMode.value === "full") {
    syncFullEditorText();
  }
}, { immediate: true });
watch(source, () => {
  if (isViewingPrimary.value) syncDraftsFromActive();
  if (editorMode.value === "full" && !bodyDraft.value.trim()) {
    syncFullEditorText();
  }
});
watch(activeSavedTranslation, (val, oldVal) => {
  if (val?.locale !== oldVal?.locale || val?.updated_at !== oldVal?.updated_at) {
    syncDraftsFromActive();
    if (editorMode.value === "full") {
      syncFullEditorText();
    }
  }
});

const draftRecord = computed(() =>
  activeLocale.value && !isViewingPrimary.value
    ? {
        locale: activeLocale.value,
        description: descriptionDraft.value,
        body: bodyDraft.value,
        gallery: galleryDraft.value,
        based_on_source_hash: activeSavedTranslation.value?.based_on_source_hash ?? null,
        source_snapshot_description: activeSavedTranslation.value?.source_snapshot_description ?? null,
        source_snapshot_body: activeSavedTranslation.value?.source_snapshot_body ?? null,
      }
    : null,
);

const progress = computed(() => computeTranslationProgress(source.value, draftRecord.value));

function capturePendingSnapshot() {
  if (isViewingPrimary.value || !activeLocale.value) {
    pendingSnapshot.value = { summary: false, blockIndices: new Set(), galleryKeys: {} };
    return;
  }
  const current = draftRecord.value;
  const currentProgress = computeTranslationProgress(source.value, current);
  const blockIndices = new Set(
    currentProgress.blocks
      .filter((b) => b.translatable && (b.status === "missing" || b.status === "outdated"))
      .map((b) => b.sourceIndex),
  );
  const galleryKeys = {};
  for (const item of translatableGallery.value) {
    const draftItem = current?.gallery?.[item.key] || {};
    const needTitle = Boolean(item.title && !String(draftItem.title || "").trim());
    const needDesc = Boolean(item.description && !String(draftItem.description || "").trim());
    if (needTitle || needDesc) {
      galleryKeys[item.key] = { title: needTitle, description: needDesc };
    }
  }
  const summaryPending = Boolean(
    currentProgress.descriptionOutdated || !String(current?.description || "").trim(),
  );
  pendingSnapshot.value = {
    summary: summaryPending,
    blockIndices,
    galleryKeys,
  };
}

watch(
  [onlyUntranslated, activeLocale, activeSavedTranslation, source],
  () => {
    if (onlyUntranslated.value) {
      capturePendingSnapshot();
    }
  },
  { immediate: true },
);

const isFilteringUntranslated = computed(() => onlyUntranslated.value && !isViewingPrimary.value);

const showSummarySection = computed(
  () => !isFilteringUntranslated.value || pendingSnapshot.value.summary,
);

const displayedBlocks = computed(() => {
  if (isViewingPrimary.value) {
    return progress.value.blocks.map((b) => ({
      ...b,
      targetText: b.sourceText,
      status: b.translatable ? "translated" : "passthrough",
    }));
  }
  if (isFilteringUntranslated.value) {
    return progress.value.blocks.filter(
      (b) => b.translatable && pendingSnapshot.value.blockIndices.has(b.sourceIndex),
    );
  }
  return progress.value.blocks;
});

const showBodySection = computed(
  () => !isFilteringUntranslated.value || pendingSnapshot.value.blockIndices.size > 0,
);

const visibleGallery = computed(() => {
  if (!isFilteringUntranslated.value) return translatableGallery.value;
  return translatableGallery.value.filter((item) => Boolean(pendingSnapshot.value.galleryKeys[item.key]));
});

const showGallerySection = computed(() => {
  if (!isFilteringUntranslated.value) return true;
  return visibleGallery.value.length > 0;
});

function shouldShowGalleryField(item, field) {
  if (!item[field]) return false;
  if (!isFilteringUntranslated.value) return true;
  return Boolean(pendingSnapshot.value.galleryKeys[item.key]?.[field]);
}

const allTranslated = computed(
  () =>
    isFilteringUntranslated.value &&
    !showSummarySection.value &&
    !showBodySection.value &&
    !showGallerySection.value,
);

const hasChanges = computed(() => {
  if (!activeLocale.value || isViewingPrimary.value) return false;
  const saved = activeSavedTranslation.value;
  const currentGallery = normalizeGalleryMap(galleryDraft.value);
  if (!saved) {
    return Boolean(
      descriptionDraft.value.trim() ||
        bodyDraft.value.trim() ||
        Object.keys(currentGallery).length > 0,
    );
  }
  const savedGallery = normalizeGalleryMap(saved.gallery);
  return (
    (saved.description || "") !== descriptionDraft.value ||
    (saved.body || "") !== bodyDraft.value ||
    JSON.stringify(savedGallery) !== JSON.stringify(currentGallery) ||
    progress.value.outdated
  );
});

function formatLocaleWithProgress(loc) {
  if (loc === primaryLocale.value) {
    return `${formatLocaleName(loc)} — ${formatMessage(messages.primaryBadge)}`;
  }
  const record =
    loc === activeLocale.value
      ? draftRecord.value
      : localTranslations.value.find((t) => t.locale === loc) || null;
  const p = computeTranslationProgress(source.value, record);
  return `${formatLocaleName(loc)} — ${p.percent}%`;
}

function addLocale(loc) {
  if (!draftLocales.value.includes(loc)) {
    draftLocales.value.push(loc);
  }
  activeLocale.value = loc;
}

async function onPrimaryLocaleChange() {
  savingPrimary.value = true;
  try {
    await props.patchProject({ primary_locale: primaryLocale.value });
    await props.refreshTranslations();
  } catch (err) {
    addNotification({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || String(err),
      type: "error",
    });
  } finally {
    savingPrimary.value = false;
  }
}

async function saveTranslation() {
  if (!activeLocale.value || isReadOnly.value) return;
  saving.value = true;
  try {
    const saved = await useBaseFetch(
      `project/${props.project.id}/translations/${encodeURIComponent(activeLocale.value)}`,
      {
        method: "PUT",
        body: {
          description: descriptionDraft.value,
          body: bodyDraft.value,
          gallery: normalizeGalleryMap(galleryDraft.value),
        },
      },
    );
    const idx = localTranslations.value.findIndex((t) => t.locale === activeLocale.value);
    if (idx !== -1) localTranslations.value.splice(idx, 1, saved);
    else localTranslations.value.push(saved);
    draftLocales.value = draftLocales.value.filter((l) => l !== activeLocale.value);
    await props.refreshTranslations();
    addNotification({
      group: "main",
      title: formatMessage(messages.savedTitle),
      text: formatMessage(messages.savedText),
      type: "success",
    });
  } catch (err) {
    addNotification({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || String(err),
      type: "error",
    });
  } finally {
    saving.value = false;
  }
}

async function deleteActiveTranslation() {
  if (!activeLocale.value || isReadOnly.value) return;
  const loc = activeLocale.value;
  try {
    if (activeSavedTranslation.value) {
      await useBaseFetch(`project/${props.project.id}/translations/${encodeURIComponent(loc)}`, {
        method: "DELETE",
      });
    }
    localTranslations.value = localTranslations.value.filter((t) => t.locale !== loc);
    draftLocales.value = draftLocales.value.filter((l) => l !== loc);
    await props.refreshTranslations();
    addNotification({
      group: "main",
      title: formatMessage(messages.deletedTitle),
      text: formatMessage(messages.deletedText),
      type: "success",
    });
  } catch (err) {
    addNotification({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || String(err),
      type: "error",
    });
  }
}
</script>

<style scoped lang="scss">
.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-card-sm);
  margin-bottom: var(--spacing-card-sm);

  h2 {
    margin: 0;
  }

  &.section-head--body {
    margin-top: var(--spacing-card-md);
  }
}

.control-height {
  height: 40px;
}

.filter-chip {
  svg {
    width: 1em;
    height: 1em;
  }

  &.selected {
    color: var(--color-contrast);
    background-color: var(--color-brand-highlight);
    box-shadow:
      inset 0 0 0 transparent,
      0 0 0 2px var(--color-brand);
  }
}

.delete-icon-btn {
  width: 40px;
  height: 40px;
  justify-content: center;
  padding: 0;

  svg {
    margin: 0;
  }
}

.source-toggle-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-card-sm);
  margin-bottom: var(--spacing-card-sm);
}

.summary-gutter {
  max-width: calc(24rem + 0.85rem + 3px);
}

.summary-input {
  min-height: 8rem;
  max-width: 24rem;
}

.diff-gutter {
  --_diff-color: var(--color-divider);
  display: flex;
  flex-direction: column;
  border-left: 3px solid var(--_diff-color);
  padding-left: 0.85rem;

  &.is-outdated {
    --_diff-color: var(--color-orange);
  }

  &.is-missing {
    --_diff-color: var(--color-red);
  }

  input,
  textarea {
    width: 100%;
    box-sizing: border-box;
  }
}

.items {
  display: grid;
  grid-template-columns: 1fr;
  grid-gap: var(--spacing-card-md);

  @media screen and (min-width: 1024px) {
    grid-template-columns: 1fr 1fr 1fr;
  }
}

.gallery-item {
  display: flex;
  flex-direction: column;
  padding: 0;
  margin-bottom: 0;
  overflow: hidden;
  background-color: var(--color-bg);
  box-shadow: none;

  img {
    width: 100%;
    margin: 0;
    border-radius: var(--size-rounded-card) var(--size-rounded-card) 0 0;
    min-height: 10rem;
    aspect-ratio: 16 / 9;
    object-fit: cover;
  }
}

.gallery-body {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);
  padding: var(--spacing-card-sm) var(--spacing-card-md) var(--spacing-card-md) 0;
}

.gallery-field {
  --_diff-color: var(--color-divider);
  border-left: 3px solid var(--_diff-color);
  padding-left: calc(var(--spacing-card-md) - 3px);

  &.is-missing {
    --_diff-color: var(--color-red);
  }

  input,
  textarea {
    width: 100%;
    box-sizing: border-box;
  }
}

.save-row {
  margin-top: var(--spacing-card-md);
}
</style>
