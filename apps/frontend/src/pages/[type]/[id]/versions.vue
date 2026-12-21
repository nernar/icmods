<template>
  <section class="experimental-styles-within overflow-visible">
    <div
      v-if="currentMember && isPermission(currentMember?.permissions, 1 << 0)"
      class="card flex items-center gap-4"
    >
      <FileInput
        :max-size="524288000"
        :accept="acceptFileFromProjectType(project.project_type)"
        :prompt="formatMessage(messages.uploadVersion)"
        class="btn btn-primary"
        :aria-label="formatMessage(messages.uploadVersion)"
        @change="handleFiles"
      >
        <UploadIcon aria-hidden="true" />
      </FileInput>
      <span class="flex items-center gap-2">
        <InfoIcon aria-hidden="true" /> {{ formatMessage(messages.uploadHint) }}
      </span>
      <DropArea :accept="acceptFileFromProjectType(project.project_type)" @change="handleFiles" />
    </div>
    <ProjectPageVersions
      :project="project"
      :versions="versions"
      :show-files="flags.showVersionFilesInTable"
      :current-member="!!currentMember"
      :loaders="tags.loaders"
      :game-versions="tags.gameVersions"
      :base-id="baseDropdownId"
      :version-link="
        (version) =>
          `/${project.project_type}/${
            project.slug ? project.slug : project.id
          }/version/${encodeURI(version.displayUrlEnding)}`
      "
    >
      <template #actions="{ version }">
        <ButtonStyled circular type="transparent">
          <a
            v-tooltip="formatMessage(messages.download)"
            :href="getPrimaryFile(version).url"
            class="group-hover:!bg-brand group-hover:[&>svg]:!text-brand-inverted"
            :aria-label="formatMessage(messages.download)"
            @click="emits('onDownload')"
          >
            <DownloadIcon aria-hidden="true" />
          </a>
        </ButtonStyled>
        <ButtonStyled circular type="transparent">
          <OverflowMenu
            class="group-hover:!bg-button-bg"
            :dropdown-id="`${baseDropdownId}-${version.id}`"
            :options="[
              {
                id: 'download',
                color: 'primary',
                hoverFilled: true,
                link: getPrimaryFile(version).url,
                action: () => {
                  emits('onDownload');
                },
              },
              {
                id: 'new-tab',
                action: () => {},
                link: `/${project.project_type}/${
                  project.slug ? project.slug : project.id
                }/version/${encodeURI(version.displayUrlEnding)}`,
                external: true,
              },
              {
                id: 'copy-link',
                action: () =>
                  copyToClipboard(
                    `https://inner-core.org/${project.project_type}/${
                      project.slug ? project.slug : project.id
                    }/version/${encodeURI(version.displayUrlEnding)}`,
                  ),
              },
              {
                id: 'share',
                action: () => {},
                shown: false,
              },
              {
                id: 'report',
                color: 'red',
                hoverFilled: true,
                action: () => (auth.user ? reportVersion(version.id) : navigateTo('/auth/sign-in')),
                shown: !currentMember,
              },
              { divider: true, shown: currentMember },
              {
                id: 'edit',
                link: `/${project.project_type}/${
                  project.slug ? project.slug : project.id
                }/version/${encodeURI(version.displayUrlEnding)}/edit`,
                shown: currentMember,
              },
              {
                id: 'delete',
                color: 'red',
                hoverFilled: true,
                action: () => {},
                shown: currentMember && false,
              },
            ]"
            :aria-label="formatMessage(messages.moreOptions)"
          >
            <MoreVerticalIcon aria-hidden="true" />
            <template #download>
              <DownloadIcon aria-hidden="true" />
              {{ formatMessage(messages.download) }}
            </template>
            <template #new-tab>
              <ExternalIcon aria-hidden="true" />
              {{ formatMessage(messages.openInNewTab) }}
            </template>
            <template #copy-link>
              <LinkIcon aria-hidden="true" />
              {{ formatMessage(messages.copyLink) }}
            </template>
            <template #share>
              <ShareIcon aria-hidden="true" />
              {{ formatMessage(messages.share) }}
            </template>
            <template #report>
              <ReportIcon aria-hidden="true" />
              {{ formatMessage(messages.report) }}
            </template>
            <template #edit>
              <EditIcon aria-hidden="true" />
              {{ formatMessage(messages.edit) }}
            </template>
            <template #delete>
              <TrashIcon aria-hidden="true" />
              {{ formatMessage(messages.delete) }}
            </template>
          </OverflowMenu>
        </ButtonStyled>
      </template>
    </ProjectPageVersions>
  </section>
</template>

<script setup>
import { ButtonStyled, OverflowMenu, FileInput, ProjectPageVersions } from "@icmods/ui";
import {
  DownloadIcon,
  MoreVerticalIcon,
  TrashIcon,
  ExternalIcon,
  LinkIcon,
  ShareIcon,
  EditIcon,
  ReportIcon,
  UploadIcon,
  InfoIcon,
} from "@icmods/assets";
import DropArea from "~/components/ui/DropArea.vue";
import { acceptFileFromProjectType } from "~/helpers/fileUtils.js";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { inferVersionInfo } from "~/helpers/infer.js";

const props = defineProps({
  project: {
    type: Object,
    default() {
      return {};
    },
  },
  versions: {
    type: Array,
    default() {
      return [];
    },
  },
  currentMember: {
    type: Object,
    default() {
      return null;
    },
  },
});

const { formatMessage } = useVIntl();
const messages = defineMessages({
  uploadVersion: { id: "project.versions.upload.button", defaultMessage: "Upload a version" },
  uploadHint: { id: "project.versions.upload.hint", defaultMessage: "Click to choose a file or drag one onto this page" },
  download: { id: "project.versions.action.download", defaultMessage: "Download" },
  moreOptions: { id: "project.versions.action.more-options", defaultMessage: "More options" },
  openInNewTab: { id: "project.versions.action.open-new-tab", defaultMessage: "Open in new tab" },
  copyLink: { id: "project.versions.action.copy-link", defaultMessage: "Copy link" },
  share: { id: "project.versions.action.share", defaultMessage: "Share" },
  report: { id: "project.versions.action.report", defaultMessage: "Report" },
  edit: { id: "project.versions.action.edit", defaultMessage: "Edit" },
  delete: { id: "project.versions.action.delete", defaultMessage: "Delete" },
  incompatibleTypeError: { id: "project.versions.error.incompatible-type", defaultMessage: "Incompatible project type." },
  invalidStructureTitle: { id: "project.versions.error.invalid-structure.title", defaultMessage: "Invalid file structure" },
  missingMetadataError: { id: "project.versions.error.invalid-structure.default", defaultMessage: "Missing required metadata file (mod.info or modpack.json)." },
});

const tags = useTags();
const flags = useFeatureFlags();
const auth = await useAuth();

const emits = defineEmits(["onDownload"]);

const router = useNativeRouter();

const baseDropdownId = useId();

function getPrimaryFile(version) {
  return version.files.find((x) => x.primary) || version.files[0];
}

async function handleFiles(files) {
  try {
    const inferredData = await inferVersionInfo(
      files[0],
      props.project,
      tags.value.gameVersions,
    );

    if (props.versions && props.versions.length > 0 && props.project.loaders && !props.project.loaders.includes(inferredData.loaders[0])) {
      throw new Error(formatMessage(messages.incompatibleTypeError));
    }
  } catch (err) {
    if (!err?.isUserError) console.error("Error parsing version file data", err);
    const data = useNuxtApp();
    if (data.$notify) {
      data.$notify({
        group: "main",
        title: formatMessage(messages.invalidStructureTitle),
        text: err.message || formatMessage(messages.missingMetadataError),
        type: "error",
      });
    }
    return;
  }

  await router.push({
    name: "type-id-version-version",
    params: {
      type: props.project.project_type,
      id: props.project.slug ? props.project.slug : props.project.id,
      version: "create",
    },
    state: {
      newPrimaryFile: files[0],
    },
  });
}

async function copyToClipboard(text) {
  await navigator.clipboard.writeText(text);
}
</script>
