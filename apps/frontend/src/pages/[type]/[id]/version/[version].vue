<template>
  <div v-if="version" class="version-page">
    <ConfirmModal
      v-if="currentMember"
      ref="modal_confirm"
      :title="formatMessage(messages.deleteConfirmTitle)"
      :description="formatMessage(messages.deleteConfirmDescription)"
      :has-to-type="false"
      :proceed-label="formatMessage(messages.delete)"
      @proceed="deleteVersion()"
    />
    <div :class="isEditing ? 'version-page__edit-header' : 'version-top-row'">
    <div class="version-page__title universal-card">
      <div class="version-header">
        <template v-if="isEditing">
          <input
            v-model="version.name"
            type="text"
            :placeholder="formatMessage(messages.versionTitlePlaceholder)"
            maxlength="256"
          />
        </template>
        <h2 :class="{ 'sr-only': isEditing }">
          {{ version.name }}
        </h2>
        <template v-if="!isEditing">
          <Badge
            v-if="version.version_type === 'release'"
            type="release"
            color="brand"
          />
          <Badge
            v-else-if="version.version_type === 'beta'"
            type="beta"
            color="orange"
          />
          <Badge
            v-else-if="version.version_type === 'alpha'"
            type="alpha"
            color="red"
          />
        </template>
        <div v-if="version.featured" class="featured">
          <StarIcon aria-hidden="true" />
          {{ formatMessage(messages.featured) }}
        </div>
        <div v-else-if="featuredVersions.find((x) => x.id === version.id)" class="featured">
          <StarIcon aria-hidden="true" />
          {{ formatMessage(messages.autoFeatured) }}
        </div>
      </div>
      <div v-if="!isEditing" class="version-meta">
        <span class="meta-item">
          <DownloadIcon aria-hidden="true" />
          {{ formatDownloads(version.downloads) }}
        </span>
        <span v-tooltip="formatDateTime(version.date_published)" class="meta-item">
          <CalendarIcon aria-hidden="true" />
          {{ formatDateTime(version.date_published) }}
        </span>
      </div>
      <div v-if="newFiles.length === 0 && version.files.length === 0 && !replaceFile" class="known-errors">
        <ul>
          <li>{{ formatMessage(messages.errMustHaveFile) }}</li>
        </ul>
      </div>
      <div v-if="fieldErrors && showKnownErrors" class="known-errors">
        <ul>
          <li v-if="version.version_number === ''">{{ formatMessage(messages.errMustHaveNumber) }}</li>
          <li v-if="version.game_versions.length === 0">
            {{ formatMessage(messages.errMustHaveGameVersions) }}
          </li>
          <li v-if="version.loaders.length === 0">
            {{ formatMessage(messages.errMustHaveLoaders) }}
          </li>
        </ul>
      </div>
      <div v-if="isCreating" class="input-group">
        <ButtonStyled color="brand">
          <button :disabled="shouldPreventActions" @click="createVersion">
            <PlusIcon aria-hidden="true" />
            {{ formatMessage(messages.create) }}
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <nuxt-link
            v-if="auth.user"
            :to="`/${project.project_type}/${project.slug ? project.slug : project.id}/versions`"
          >
            <CrossIcon aria-hidden="true" />
            {{ formatMessage(messages.cancel) }}
          </nuxt-link>
        </ButtonStyled>
      </div>
      <div v-else-if="isEditing" class="input-group">
        <ButtonStyled color="brand">
          <button :disabled="shouldPreventActions" @click="saveEditedVersion">
            <SaveIcon aria-hidden="true" />
            {{ formatMessage(messages.save) }}
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <button @click="version.featured = !version.featured">
            <StarIcon aria-hidden="true" />
            <template v-if="!version.featured"> {{ formatMessage(messages.featureVersion) }}</template>
            <template v-else> {{ formatMessage(messages.unfeatureVersion) }}</template>
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <nuxt-link
            v-if="currentMember"
            class="action"
            :to="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/version/${encodeURI(version.displayUrlEnding)}`"
          >
            <CrossIcon aria-hidden="true" />
            {{ formatMessage(messages.discardChanges) }}
          </nuxt-link>
        </ButtonStyled>
      </div>
      <div v-else class="input-group">
        <ButtonStyled v-if="primaryFile" color="brand">
          <a
            v-tooltip="primaryFile.filename + ' (' + $formatBytes(primaryFile.size) + ')'"
            :href="primaryFile.url"
            @click="emit('onDownload')"
          >
            <DownloadIcon aria-hidden="true" />
            {{ formatMessage(messages.download) }}
          </a>
        </ButtonStyled>
        <ButtonStyled v-if="!auth.user">
          <nuxt-link to="/auth/sign-in">
            <ReportIcon aria-hidden="true" />
            {{ formatMessage(messages.report) }}
          </nuxt-link>
        </ButtonStyled>
        <ButtonStyled v-else-if="!currentMember">
          <button @click="() => reportVersion(version.id)">
            <ReportIcon aria-hidden="true" />
            {{ formatMessage(messages.report) }}
          </button>
        </ButtonStyled>
        <ButtonStyled v-if="currentMember">
          <nuxt-link
            class="action"
            :to="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/version/${encodeURI(version.displayUrlEnding)}/edit`"
          >
            <EditIcon aria-hidden="true" />
            {{ formatMessage(messages.edit) }}
          </nuxt-link>
        </ButtonStyled>
        <ButtonStyled v-if="currentMember">
          <button @click="$refs.modal_confirm.show()">
            <TrashIcon aria-hidden="true" />
            {{ formatMessage(messages.delete) }}
          </button>
        </ButtonStyled>
      </div>
    </div>
    <template v-if="!isEditing">
      <div class="universal-card version-side-card">
        <div>
          <h3>{{ formatMessage(messages.gameVersions) }}</h3>
          <div class="game-version-pills">
            <TagItem
              v-for="gameVersion in displayedGameVersions"
              :key="`version-tag-${gameVersion}`"
            >
              {{ gameVersion }}
            </TagItem>
          </div>
        </div>
        <div class="version-id-block">
          <h3>{{ formatMessage(messages.versionId) }}</h3>
          <CopyCode :text="version.id" />
        </div>
      </div>
    </template>
    </div>
    <div v-if="isEditing" class="version-page__metadata universal-card full-width-inputs">
      <h3>{{ formatMessage(messages.metadata) }}</h3>
      <div class="metadata-edit-grid">
        <div>
          <h4>{{ formatMessage(messages.releaseChannel) }}</h4>
          <Multiselect
            v-model="version.version_type"
            class="input"
            :placeholder="formatMessage(messages.selectOne)"
            :options="['release', 'beta', 'alpha']"
            :custom-label="formatReleaseChannel"
            :searchable="false"
            :close-on-select="true"
            :show-labels="false"
            :allow-empty="false"
          />
        </div>
        <div>
          <h4>{{ formatMessage(messages.versionNumber) }}</h4>
          <div class="iconified-input">
            <label class="hidden" for="version-number">{{ formatMessage(messages.versionNumber) }}</label>
            <HashIcon aria-hidden="true" />
            <input
              id="version-number"
              v-model="version.version_number"
              type="text"
              autocomplete="off"
              maxlength="54"
            />
          </div>
        </div>
        <div>
          <h4>{{ formatMessage(messages.gameVersions) }}</h4>
          <multiselect
            v-model="version.game_versions"
            :options="
              tags.gameVersions
                .filter((it) => it.version_type === 'release')
                .map((x) => x.version)
            "
            :loading="tags.gameVersions.length === 0"
            :multiple="true"
            :searchable="false"
            :show-no-results="false"
            :close-on-select="false"
            :clear-on-select="false"
            :show-labels="false"
            :limit="6"
            :hide-selected="true"
            :custom-label="(version) => version"
            :placeholder="formatMessage(messages.chooseVersionsPlaceholder)"
          />
        </div>
      </div>
    </div>
    <div class="version-page__changelog universal-card">
      <div class="changelog-head">
        <h3>{{ formatMessage(messages.changelog) }}</h3>
        <UserChip
          v-if="!isEditing && version.author"
          :to="'/user/' + version.author.user.username"
          :src="version.author.avatar_url"
          :alt="version.author.user.username"
          :name="version.author.name"
          :is-owner="Boolean(version.author.is_owner)"
          :subtitle="
            version.author.role
              ? formatRoleLabel(version.author.role, formatMessage)
              : version.author_id === 'GVFjtWTf'
                ? formatMessage(messages.archivist)
                : ''
          "
        />
      </div>
      <template v-if="isEditing">
        <div class="changelog-editor-spacing">
          <MarkdownEditor v-model="version.changelog" :on-image-upload="onImageUpload" />
        </div>
      </template>
      <div
        v-else
        class="markdown-body"
        v-html="
          version.changelog ? renderHighlightedString(version.changelog) : formatMessage(messages.noChangelog)
        "
      />
    </div>
    <div
      v-if="deps.length > 0 || (isEditing && project.project_type !== 'modpack')"
      class="version-page__dependencies universal-card"
    >
      <h3>{{ formatMessage(messages.dependencies) }}</h3>
      <div
        v-for="(dependency, index) in deps.filter((x) => !x.file_name)"
        :key="index"
        class="dependency"
        :class="{ 'button-transparent': !isEditing }"
        @click="!isEditing ? $router.push(dependency.link) : {}"
      >
        <Avatar
          :src="dependency.project ? dependency.project.icon_url : null"
          alt="dependency-icon"
          size="sm"
        />
        <nuxt-link v-if="!isEditing" :to="dependency.link" class="info">
          <span class="project-title">
            {{ dependency.project ? dependency.project.title : formatMessage(messages.unknownProject) }}
          </span>
          <span v-if="dependency.version" class="dep-type" :class="dependency.dependency_type">
            {{
              formatMessage(messages.dependencyVersionRelation, {
                version: dependency.version.version_number,
                type: formatDependencyType(dependency.dependency_type),
              })
            }}
          </span>
          <span v-else class="dep-type" :class="dependency.dependency_type">
            {{ formatDependencyType(dependency.dependency_type) }}
          </span>
        </nuxt-link>
        <div v-else class="info">
          <span class="project-title">
            {{ dependency.project ? dependency.project.title : formatMessage(messages.unknownProject) }}
          </span>
          <span v-if="dependency.version" class="dep-type" :class="dependency.dependency_type">
            {{
              formatMessage(messages.dependencyVersionRelation, {
                version: dependency.version.version_number,
                type: formatDependencyType(dependency.dependency_type),
              })
            }}
          </span>
          <span v-else class="dep-type" :class="dependency.dependency_type">
            {{ formatDependencyType(dependency.dependency_type) }}
          </span>
        </div>
        <ButtonStyled v-if="isEditing && project.project_type !== 'modpack'">
          <button @click="version.dependencies.splice(index, 1)">
            <TrashIcon aria-hidden="true" />
            {{ formatMessage(messages.remove) }}
          </button>
        </ButtonStyled>
      </div>
      <div
        v-for="(dependency, index) in deps.filter((x) => x.file_name)"
        :key="index"
        class="dependency"
      >
        <Avatar :src="null" alt="dependency-icon" size="sm" />
        <div class="info">
          <span class="project-title">
            {{ dependency.file_name }}
          </span>
          <span class="dep-type" :class="dependency.dependency_type">{{ formatMessage(messages.addedViaOverrides) }}</span>
        </div>
      </div>
      <div v-if="isEditing && project.project_type !== 'modpack'" class="add-dependency">
        <h4>{{ formatMessage(messages.addDependency) }}</h4>
        <div class="input-group">
          <Multiselect
            v-model="dependencyAddMode"
            class="input"
            :options="['project', 'version']"
            :custom-label="formatDependencyMode"
            :searchable="false"
            :close-on-select="true"
            :show-labels="false"
            :allow-empty="false"
          />
          <input
            v-model="newDependencyId"
            type="text"
            :placeholder="
              dependencyAddMode === 'project'
                ? formatMessage(messages.dependencyPlaceholderProject)
                : formatMessage(messages.dependencyPlaceholderVersion)
            "
            @keyup.enter="addDependency(dependencyAddMode, newDependencyId, newDependencyType)"
          />
          <Multiselect
            v-model="newDependencyType"
            class="input"
            :options="['required', 'optional', 'incompatible', 'embedded']"
            :custom-label="formatDependencyType"
            :searchable="false"
            :close-on-select="true"
            :show-labels="false"
            :allow-empty="true"
          />
        </div>
        <div class="input-group">
          <ButtonStyled color="brand">
            <button @click="addDependency(dependencyAddMode, newDependencyId, newDependencyType)">
              <PlusIcon aria-hidden="true" />
              {{ formatMessage(messages.addDependency) }}
            </button>
          </ButtonStyled>
        </div>
      </div>
    </div>
    <div class="version-page__files universal-card">
      <h3>{{ formatMessage(messages.files) }}</h3>
      <div v-if="isEditing && replaceFile" class="file primary">
        <FileIcon aria-hidden="true" />
        <span class="filename">
          <strong>{{ replaceFile.name }}</strong>
          <span class="file-size">({{ $formatBytes(replaceFile.size) }})</span>
        </span>
        <FileInput
          class="iconified-button raised-button"
          :prompt="formatMessage(messages.replace)"
          :aria-label="formatMessage(messages.replace)"
          :accept="acceptFileFromProjectType(project.project_type)"
          :max-size="524288000"
          should-always-reset
          @change="(x) => handleFileChange(x[0])"
        >
          <TransferIcon aria-hidden="true" />
        </FileInput>
      </div>
      <div
        v-for="(file, index) in version.files"
        :key="file.hashes.sha1"
        :class="{
          file: true,
          primary: primaryFile.hashes.sha1 === file.hashes.sha1,
        }"
      >
        <FileIcon aria-hidden="true" />
        <span class="filename">
          <strong>{{ file.filename }}</strong>
          <span class="file-size">({{ $formatBytes(file.size) }})</span>
          <span v-if="primaryFile.hashes.sha1 === file.hashes.sha1" class="file-type">
            {{ formatMessage(messages.primary) }}
          </span>
          <span
            v-else-if="file.file_type === 'required-resource-pack' && !isEditing"
            class="file-type"
          >
            {{ formatMessage(messages.requiredResourcePack) }}
          </span>
          <span
            v-else-if="file.file_type === 'optional-resource-pack' && !isEditing"
            class="file-type"
          >
            {{ formatMessage(messages.optionalResourcePack) }}
          </span>
        </span>
        <multiselect
          v-if="
            version.loaders.some((x) => tags.loaderData.behaviorPackLoaders.includes(x)) &&
            isEditing &&
            primaryFile.hashes.sha1 !== file.hashes.sha1
          "
          v-model="oldFileTypes[index]"
          class="raised-multiselect"
          :placeholder="formatMessage(messages.selectFileType)"
          :options="fileTypes"
          track-by="value"
          label="display"
          :searchable="false"
          :close-on-select="true"
          :show-labels="false"
          :allow-empty="false"
        />
        <ButtonStyled v-if="isEditing">
          <button
            :disabled="primaryFile.hashes.sha1 === file.hashes.sha1"
            @click="
              () => {
                deleteFiles.push(file.hashes.sha1);
                version.files.splice(index, 1);
                oldFileTypes.splice(index, 1);
              }
            "
          >
            <TrashIcon aria-hidden="true" />
            {{ formatMessage(messages.remove) }}
          </button>
        </ButtonStyled>
        <ButtonStyled v-else>
          <a
            :href="file.url"
            class="raised-button"
            :title="`Download ${file.filename}`"
            tabindex="0"
          >
            <DownloadIcon aria-hidden="true" />
            {{ formatMessage(messages.download) }}
          </a>
        </ButtonStyled>
      </div>
      <template v-if="isEditing">
        <div v-for="(file, index) in newFiles" :key="index" class="file">
          <FileIcon aria-hidden="true" />
          <span class="filename">
            <strong>{{ file.name }}</strong>
            <span class="file-size">({{ $formatBytes(file.size) }})</span>
          </span>
          <multiselect
            v-if="version.loaders.some((x) => tags.loaderData.behaviorPackLoaders.includes(x))"
            v-model="newFileTypes[index]"
            class="raised-multiselect"
            :placeholder="formatMessage(messages.selectFileType)"
            :options="fileTypes"
            track-by="value"
            label="display"
            :searchable="false"
            :close-on-select="true"
            :show-labels="false"
            :allow-empty="false"
          />
          <ButtonStyled>
            <button
              class="raised-button"
              @click="
                () => {
                  newFiles.splice(index, 1);
                  newFileTypes.splice(index, 1);
                }
              "
            >
              <TrashIcon aria-hidden="true" />
              {{ formatMessage(messages.remove) }}
            </button>
          </ButtonStyled>
        </div>
        <div class="additional-files">
          <h4>{{ formatMessage(messages.uploadAdditionalFiles) }}</h4>
          <span v-if="version.loaders.some((x) => tags.loaderData.behaviorPackLoaders.includes(x))">
            {{ formatMessage(messages.additionalFilesRpHint) }}
          </span>
          <span v-else>{{ formatMessage(messages.additionalFilesDefaultHint) }}</span>
          <FileInput
            :prompt="formatMessage(messages.dropOrClickPrompt)"
            :aria-label="formatMessage(messages.uploadAdditionalFileAria)"
            multiple
            long-style
            :accept="acceptFileFromProjectType(project.project_type)"
            :max-size="524288000"
            @change="(x) => handleAdditionalFiles(x)"
          >
            <UploadIcon aria-hidden="true" />
          </FileInput>
        </div>
      </template>
    </div>
  </div>
</template>
<script>
import { commonMessages, ButtonStyled, Checkbox, Chips, ConfirmModal, MarkdownEditor, TagItem, UserChip, useDateFormat } from "@icmods/ui";
import { CalendarIcon } from "@icmods/assets";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Multiselect } from "vue-multiselect";
import { acceptFileFromProjectType } from "~/helpers/fileUtils.js";
import { inferVersionInfo } from "~/helpers/infer.js";
import { formatVersionsForDisplay, renderHighlightedString } from "@icmods/utils";
import { reportVersion } from "~/utils/report-helpers.ts";
import { useImageUpload } from "~/composables/image-upload.ts";
import { formatRoleLabel } from "~/utils/roles.ts";

import Avatar from "~/components/ui/Avatar.vue";
import Badge from "~/components/ui/Badge.vue";
import CopyCode from "~/components/ui/CopyCode.vue";
import Categories from "~/components/ui/search/Categories.vue";
import FileInput from "~/components/ui/FileInput.vue";

import FileIcon from "~/assets/images/utils/file.svg?component";
import TrashIcon from "~/assets/images/utils/trash.svg?component";
import EditIcon from "~/assets/images/utils/edit.svg?component";
import DownloadIcon from "~/assets/images/utils/download.svg?component";
import StarIcon from "~/assets/images/utils/star.svg?component";
import ReportIcon from "~/assets/images/utils/report.svg?component";
import SaveIcon from "~/assets/images/utils/save.svg?component";
import CrossIcon from "~/assets/images/utils/x.svg?component";
import HashIcon from "~/assets/images/utils/hash.svg?component";
import PlusIcon from "~/assets/images/utils/plus.svg?component";
import TransferIcon from "~/assets/images/utils/transfer.svg?component";
import UploadIcon from "~/assets/images/utils/upload.svg?component";
import BackIcon from "~/assets/images/utils/left-arrow.svg?component";
import BoxIcon from "~/assets/images/utils/box.svg?component";
import RightArrowIcon from "~/assets/images/utils/right-arrow.svg?component";
import Modal from "~/components/ui/Modal.vue";
import ChevronRightIcon from "~/assets/images/utils/chevron-right.svg?component";

import AdPlaceholder from "~/components/ui/AdPlaceholder.vue";
export default defineNuxtComponent({
  components: {
    MarkdownEditor,
    Modal,
    FileInput,
    Checkbox,
    ChevronRightIcon,
    Chips,
    Categories,
    DownloadIcon,
    CalendarIcon,
    EditIcon,
    TrashIcon,
    StarIcon,
    FileIcon,
    ReportIcon,
    SaveIcon,
    CrossIcon,
    HashIcon,
    PlusIcon,
    TransferIcon,
    UploadIcon,
    BackIcon,
    Avatar,
    UserChip,
    Badge,
    CopyCode,
    TagItem,
    Multiselect,
    BoxIcon,
    RightArrowIcon,
    ConfirmModal,
    ButtonStyled,
    AdPlaceholder,
  },
  props: {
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
    featuredVersions: {
      type: Array,
      default() {
        return [];
      },
    },
    members: {
      type: Array,
      default() {
        return [{}];
      },
    },
    currentMember: {
      type: Object,
      default() {
        return null;
      },
    },
    dependencies: {
      type: Object,
      default() {
        return {};
      },
    },
    resetProject: {
      type: Function,
      required: true,
      default: () => {},
    },
  },
  async setup(props) {
    const vintl = useVIntl();
    const { formatMessage } = vintl;
    const { formatDateTime, formatShortDate } = useDateFormat();
    const formatDownloads = (count) => new Intl.NumberFormat(vintl.locale).format(count ?? 0);
    const messages = defineMessages({
      deleteConfirmTitle: { id: "project.version.delete-modal.title", defaultMessage: "Are you sure you want to delete this version?" },
      deleteConfirmDescription: { id: "project.version.delete-modal.description", defaultMessage: "This will remove this version forever (like really forever)." },
      delete: { id: "project.version.action.delete", defaultMessage: "Delete" },
      versionTitlePlaceholder: { id: "project.version.title.placeholder", defaultMessage: "Enter a version title..." },
      featured: { id: "project.version.featured", defaultMessage: "Featured" },
      autoFeatured: { id: "project.version.auto-featured", defaultMessage: "Auto-featured" },
      errMustHaveFile: { id: "project.version.error.file-required", defaultMessage: "Your version must have a file uploaded." },
      errMustHaveNumber: { id: "project.version.error.number-required", defaultMessage: "Your version must have a version number." },
      errMustHaveGameVersions: { id: "project.version.error.game-versions-required", defaultMessage: "Your version must have the supported Minecraft versions selected." },
      errMustHaveLoaders: { id: "project.version.error.loaders-required", defaultMessage: "Your version must have the supported mod loaders selected." },
      create: { id: "project.version.action.create", defaultMessage: "Create" },
      cancel: { id: "project.version.action.cancel", defaultMessage: "Cancel" },
      save: { id: "project.version.action.save", defaultMessage: "Save" },
      featureVersion: { id: "project.version.action.feature", defaultMessage: "Feature version" },
      unfeatureVersion: { id: "project.version.action.unfeature", defaultMessage: "Unfeature version" },
      discardChanges: { id: "project.version.action.discard", defaultMessage: "Discard changes" },
      download: { id: "project.version.action.download", defaultMessage: "Download" },
      report: { id: "project.version.action.report", defaultMessage: "Report" },
      edit: { id: "project.version.action.edit", defaultMessage: "Edit" },
      changelog: { id: "project.version.changelog.title", defaultMessage: "Changelog" },
      noChangelog: { id: "project.version.changelog.empty", defaultMessage: "No changelog specified." },
      dependencies: { id: "project.version.dependencies.title", defaultMessage: "Dependencies" },
      unknownProject: { id: "project.version.dependencies.unknown-project", defaultMessage: "Unknown Project" },
      addedViaOverrides: { id: "project.version.dependencies.overrides", defaultMessage: "Added via overrides" },
      addDependency: { id: "project.version.dependencies.add", defaultMessage: "Add dependency" },
      files: { id: "project.version.files.title", defaultMessage: "Files" },
      replace: { id: "project.version.files.replace", defaultMessage: "Replace" },
      remove: { id: "project.version.files.remove", defaultMessage: "Remove" },
      primary: { id: "project.version.files.primary", defaultMessage: "Primary" },
      requiredResourcePack: { id: "project.version.files.required-rp", defaultMessage: "Required resource pack" },
      optionalResourcePack: { id: "project.version.files.optional-rp", defaultMessage: "Optional resource pack" },
      selectFileType: { id: "project.version.files.select-type", defaultMessage: "Select file type" },
      uploadAdditionalFiles: { id: "project.version.files.upload-additional", defaultMessage: "Upload additional files" },
      additionalFilesRpHint: { id: "project.version.files.additional-rp-hint", defaultMessage: "Used for additional files such as required/optional resource packs" },
      additionalFilesDefaultHint: { id: "project.version.files.additional-default-hint", defaultMessage: "Used for files such as sources or Javadocs." },
      dropOrClickPrompt: { id: "project.version.files.drop-or-click", defaultMessage: "Drag and drop to upload or click to select" },
      uploadAdditionalFileAria: { id: "project.version.files.upload-additional-aria", defaultMessage: "Upload additional file" },
      metadata: { id: "project.version.metadata.title", defaultMessage: "Metadata" },
      releaseChannel: { id: "project.version.metadata.release-channel", defaultMessage: "Release channel" },
      selectOne: { id: "project.version.metadata.select-one", defaultMessage: "Select one" },
      versionNumber: { id: "project.version.metadata.version-number", defaultMessage: "Version number" },
      gameVersions: { id: "project.version.metadata.game-versions", defaultMessage: "Game versions" },
      chooseVersionsPlaceholder: { id: "project.version.metadata.choose-versions", defaultMessage: "Choose versions..." },
      downloads: { id: "project.version.metadata.downloads", defaultMessage: "Downloads" },
      publicationDate: { id: "project.version.metadata.publication-date", defaultMessage: "Publication date" },
      publisher: { id: "project.version.metadata.publisher", defaultMessage: "Publisher" },
      archivist: { id: "project.version.metadata.archivist", defaultMessage: "Archivist" },
      versionId: { id: "project.version.metadata.version-id", defaultMessage: "Version ID" },
      dependencyVersionRelation: { id: "project.version.dependencies.version-relation", defaultMessage: "Version {version} is {type}" },
      dependencyRequired: { id: "project.version.dependencies.type.required", defaultMessage: "Required" },
      dependencyOptional: { id: "project.version.dependencies.type.optional", defaultMessage: "Optional" },
      dependencyIncompatible: { id: "project.version.dependencies.type.incompatible", defaultMessage: "Incompatible" },
      dependencyEmbedded: { id: "project.version.dependencies.type.embedded", defaultMessage: "Embedded" },
      dependencyModeProject: { id: "project.version.dependencies.mode.project", defaultMessage: "Project" },
      dependencyModeVersion: { id: "project.version.dependencies.mode.version", defaultMessage: "Version" },
      dependencyPlaceholderProject: { id: "project.version.dependencies.placeholder.project", defaultMessage: "Enter the project ID/slug" },
      dependencyPlaceholderVersion: { id: "project.version.dependencies.placeholder.version", defaultMessage: "Enter the version ID" },
      channelRelease: { id: "project.versions.channel.release", defaultMessage: "Release" },
      channelBeta: { id: "project.versions.channel.beta", defaultMessage: "Beta" },
      channelAlpha: { id: "project.versions.channel.alpha", defaultMessage: "Alpha" },
      backToVersions: { id: "project.version.back-to-versions", defaultMessage: "Back to versions" },
      allVersions: { id: "project.version.all-versions", defaultMessage: "All versions" },
      errorTitle: { id: "common.error.title", defaultMessage: "An error occurred" },
      invalidFileTitle: { id: "project.version.error.invalid-file-title", defaultMessage: "Invalid file structure" },
      invalidFileDefault: { id: "project.version.error.invalid-file-default", defaultMessage: "Missing required metadata file (mod.info, modpack.json, or icmods.index.json)." },
      incompatibleProjectType: { id: "project.version.error.incompatible-project-type", defaultMessage: "Incompatible project type." },
      dependencyExistsTitle: { id: "project.version.error.dependency-exists-title", defaultMessage: "Dependency already added" },
      dependencyExistsText: { id: "project.version.error.dependency-exists-text", defaultMessage: "You cannot add the same dependency twice." },
      invalidDependencyTitle: { id: "project.version.error.invalid-dependency-title", defaultMessage: "Invalid dependency" },
      invalidDependencyText: { id: "project.version.error.invalid-dependency-text", defaultMessage: "The specified dependency could not be found." },
      noMatchingVersion: { id: "project.version.error.no-matching", defaultMessage: "No version matches the filters" },
      versionNotFound: { id: "project.version.error.not-found", defaultMessage: "Version not found" },
      seoCreateTitle: { id: "project.version.seo.create-title", defaultMessage: "Create Version - {title}" },
      seoTitle: { id: "project.version.seo.title", defaultMessage: "{name} - {title}" },
      seoDescription: { id: "project.version.seo.description", defaultMessage: "Download {title} {version} on Inner Core Mods. Supports {gameVersions} {loaders}. Published on {date}. {downloads} downloads." },
      bothArches: { id: "project.version.arch.both", defaultMessage: "both" },
    });

    const data = useNuxtApp();
    const route = useNativeRoute();

    const auth = await useAuth();
    const tags = useTags();
    const flags = useFeatureFlags();

    const path = route.name.split("-");
    const mode = path[path.length - 1];

    const fileTypes = [
      {
        display: formatMessage(messages.requiredResourcePack),
        value: "required-resource-pack",
      },
      {
        display: formatMessage(messages.optionalResourcePack),
        value: "optional-resource-pack",
      },
    ];
    let oldFileTypes = [];

    let isCreating = false;
    let isEditing = false;

    let version = {};
    let primaryFile = {};
    let alternateFile = {};

    let replaceFile = null;

    if (mode === "edit") {
      isEditing = true;
    }

    if (route.params.version === "create") {
      isCreating = true;
      isEditing = true;

      version = {
        id: "none",
        project_id: props.project.id,
        author_id: props.currentMember.user.id,
        name: "",
        version_number: "",
        changelog: "",
        date_published: Date.now(),
        downloads: 0,
        version_type: "release",
        files: [],
        dependencies: [],
        game_versions: [],
        loaders: [props.project.project_type === 'modpack' ? 'innercore' : (props.project.project_type === 'server' ? 'zotecore' : 'coreengine')],
        featured: false,
      };
      // For navigation from versions page / upload file prompt
      if (import.meta.client && history.state && history.state.newPrimaryFile) {
        replaceFile = history.state.newPrimaryFile;

        try {
          const inferredData = await inferVersionInfo(
            replaceFile,
            props.project,
            tags.value.gameVersions,
          );

          if (props.versions && props.versions.length > 0 && props.project.loaders && !props.project.loaders.includes(inferredData.loaders[0])) {
            throw new Error(formatMessage(messages.incompatibleProjectType));
          }

          version = {
            ...version,
            ...inferredData,
          };
        } catch (err) {
          if (!err?.isUserError) console.error("Error parsing version file data", err);
          replaceFile = null;
          if (data.$notify) {
            data.$notify({
              group: "main",
              title: formatMessage(messages.invalidFileTitle),
              text: err.message || formatMessage(messages.invalidFileDefault),
              type: "error",
            });
          }
        }
      }
    } else if (route.params.version === "latest") {
      let versionList = props.versions;
      if (route.query.loader) {
        versionList = versionList.filter((x) => x.loaders.includes(route.query.loader));
      }
      if (route.query.version) {
        versionList = versionList.filter((x) => x.game_versions.includes(route.query.version));
      }
      if (versionList.length === 0) {
        throw createError({
          fatal: true,
          statusCode: 404,
          message: formatMessage(messages.noMatchingVersion),
        });
      }
      version = versionList.reduce((a, b) => (a.date_published > b.date_published ? a : b));
    } else {
      version = props.versions.find((x) => x.id === route.params.version);

      if (!version) {
        version = props.versions.find((x) => x.displayUrlEnding === route.params.version);
      }
    }

    if (!version) {
      throw createError({
        fatal: true,
        statusCode: 404,
        message: formatMessage(messages.versionNotFound),
      });
    }

    version = JSON.parse(JSON.stringify(version));
    primaryFile = version.files.find((file) => file.primary) ?? version.files[0];
    alternateFile = version.files.find(
      (file) => file.file_type && file.file_type.includes("resource-pack"),
    );

    for (const dependency of version.dependencies) {
      dependency.version = props.dependencies.versions.find((x) => x.id === dependency.version_id);

      if (dependency.version) {
        dependency.project = props.dependencies.projects.find(
          (x) => x.id === dependency.version.project_id,
        );
      }

      if (!dependency.project) {
        dependency.project = props.dependencies.projects.find(
          (x) => x.id === dependency.project_id,
        );
      }

      dependency.link = dependency.project
        ? `/${dependency.project.project_type}/${dependency.project.slug ?? dependency.project.id}${
            dependency.version ? `/version/${encodeURI(dependency.version.version_number)}` : ""
          }`
        : "";
    }

    oldFileTypes = version.files.map((x) => fileTypes.find((y) => y.value === x.file_type));

    const title = computed(() =>
      isCreating
        ? formatMessage(messages.seoCreateTitle, { title: props.project.title })
        : formatMessage(messages.seoTitle, { name: version.name, title: props.project.title }),
    );
    const description = computed(() =>
      formatMessage(messages.seoDescription, {
        title: props.project.title,
        version: version.version_number,
        gameVersions: data.$formatVersion(version.game_versions),
        loaders: version.loaders.map((x) => data.$formatCategory(x)).join(" & "),
        date: formatShortDate(version.date_published),
        downloads: version.downloads,
      }),
    );

    useSeoMeta({
      title,
      description,
      ogTitle: title,
      ogDescription: description,
    });

    return {
      formatMessage,
      formatDateTime,
      formatDownloads,
      messages,
      commonMessages,
      auth,
      tags,
      flags,
      fileTypes: ref(fileTypes),
      oldFileTypes: ref(oldFileTypes),
      isCreating: ref(isCreating),
      isEditing: ref(isEditing),
      version: ref(version),
      primaryFile: ref(primaryFile),
      alternateFile: ref(alternateFile),
      replaceFile: ref(replaceFile),
      uploadedImageIds: ref([]),
    };
  },
  data() {
    return {
      dependencyAddMode: "project",
      newDependencyType: "required",
      newDependencyId: "",

      newFiles: [],
      deleteFiles: [],
      replaceFile: null,

      newFileTypes: [],

      packageLoaders: ["innercore", "coreengine"],

      showKnownErrors: false,
      shouldPreventActions: false,
    };
  },
  computed: {
    displayedGameVersions() {
      return formatVersionsForDisplay(
        this.version.game_versions ?? [],
        this.tags?.gameVersions ?? [],
        { bothLabel: this.formatMessage(this.messages.bothArches) },
      );
    },
    fieldErrors() {
      return (
        this.version.version_number === "" ||
        this.version.game_versions.length === 0 ||
        this.version.loaders.length === 0 ||
        (this.newFiles.length === 0 && this.version.files.length === 0 && !this.replaceFile)
      );
    },
    deps() {
      const order = ["required", "optional", "incompatible", "embedded"];
      return [...this.version.dependencies].sort(
        (a, b) => order.indexOf(a.dependency_type) - order.indexOf(b.dependency_type),
      );
    },
  },
  watch: {
    "$route.path"() {
      const path = this.$route.name.split("-");
      const mode = path[path.length - 1];

      this.isEditing = mode === "edit" || this.$route.params.version === "create";
    },
  },
  methods: {
    async handleFileChange(file) {
      try {
        const inferredData = await inferVersionInfo(
          file,
          this.project,
          this.tags.gameVersions,
        );

        if (this.versions && this.versions.length > 0 && this.project.loaders && !this.project.loaders.includes(inferredData.loaders[0])) {
          throw new Error(this.formatMessage(this.messages.incompatibleProjectType));
        }

        this.version = {
          ...this.version,
          ...inferredData,
        };
        this.replaceFile = file;
      } catch (err) {
        if (!err?.isUserError) console.error("Error parsing version file data", err);
        this.$notify({
          group: "main",
          title: this.formatMessage(this.messages.invalidFileTitle),
          text: err.message || this.formatMessage(this.messages.invalidFileDefault),
          type: "error",
        });
      }
    },
    async handleAdditionalFiles(files) {
      files.forEach((y) => {
        this.newFiles.push(y);
        this.newFileTypes.push(null);
      });
    },
    async onImageUpload(file) {
      const response = await useImageUpload(file, { context: "version" });

      this.uploadedImageIds.push(response.id);
      this.uploadedImageIds = this.uploadedImageIds.slice(-10);

      return response.url;
    },
    getPreviousLink() {
      if (this.$router.options.history.state.back) {
        if (this.$router.options.history.state.back.includes("/versions")) {
          return this.$router.options.history.state.back;
        }
      }
      return `/${this.project.project_type}/${
        this.project.slug ? this.project.slug : this.project.id
      }/versions`;
    },
    getPreviousLabel() {
      return this.$router.options.history.state.back &&
        this.$router.options.history.state.back.endsWith("/versions")
        ? this.formatMessage(this.messages.backToVersions)
        : this.formatMessage(this.messages.allVersions);
    },
    acceptFileFromProjectType,
    renderHighlightedString,
    formatRoleLabel,
    formatDependencyType(type) {
      if (type === "required") return this.formatMessage(this.messages.dependencyRequired);
      if (type === "optional") return this.formatMessage(this.messages.dependencyOptional);
      if (type === "incompatible") return this.formatMessage(this.messages.dependencyIncompatible);
      if (type === "embedded") return this.formatMessage(this.messages.dependencyEmbedded);
      return type;
    },
    formatDependencyMode(mode) {
      if (mode === "project") return this.formatMessage(this.messages.dependencyModeProject);
      if (mode === "version") return this.formatMessage(this.messages.dependencyModeVersion);
      return mode;
    },
    formatReleaseChannel(channel) {
      if (channel === "release") return this.formatMessage(this.messages.channelRelease);
      if (channel === "beta") return this.formatMessage(this.messages.channelBeta);
      if (channel === "alpha") return this.formatMessage(this.messages.channelAlpha);
      return channel;
    },
    async addDependency(dependencyAddMode, newDependencyId, newDependencyType, hideErrors) {
      try {
        if (dependencyAddMode === "project") {
          const project = await useBaseFetch(`project/${newDependencyId}`);

          if (this.version.dependencies.some((dep) => project.id === dep.project_id)) {
            this.$notify({
              group: "main",
              title: this.formatMessage(this.messages.dependencyExistsTitle),
              text: this.formatMessage(this.messages.dependencyExistsText),
              type: "error",
            });
          } else {
            this.version.dependencies.push({
              project,
              project_id: project.id,
              dependency_type: newDependencyType,
              link: `/${project.project_type}/${project.slug ?? project.id}`,
            });

            this.$emit("update:dependencies", {
              projects: this.dependencies.projects.concat([project]),
              versions: this.dependencies.versions,
            });
          }
        } else if (dependencyAddMode === "version") {
          const version = await useBaseFetch(`version/${this.newDependencyId}`);

          const project = await useBaseFetch(`project/${version.project_id}`);

          if (this.version.dependencies.some((dep) => version.id === dep.version_id)) {
            this.$notify({
              group: "main",
              title: this.formatMessage(this.messages.dependencyExistsTitle),
              text: this.formatMessage(this.messages.dependencyExistsText),
              type: "error",
            });
          } else {
            this.version.dependencies.push({
              version,
              project,
              version_id: version.id,
              project_id: project.id,
              dependency_type: this.newDependencyType,
              link: `/${project.project_type}/${project.slug ?? project.id}/version/${encodeURI(
                version.version_number,
              )}`,
            });

            this.$emit("update:dependencies", {
              projects: this.dependencies.projects.concat([project]),
              versions: this.dependencies.versions.concat([version]),
            });
          }
        }

        this.newDependencyId = "";
      } catch {
        if (!hideErrors) {
          this.$notify({
            group: "main",
            title: this.formatMessage(this.messages.invalidDependencyTitle),
            text: this.formatMessage(this.messages.invalidDependencyText),
            type: "error",
          });
        }
      }
    },
    async saveEditedVersion() {
      startLoading();

      if (this.fieldErrors) {
        this.showKnownErrors = true;

        stopLoading();
        return;
      }

      try {
        if (this.newFiles.length > 0) {
          const formData = new FormData();
          const fileParts = this.newFiles.map((f, idx) => `${f.name}-${idx}`);

          formData.append(
            "data",
            JSON.stringify({
              file_types: this.newFileTypes.reduce(
                (acc, x, i) => ({
                  ...acc,
                  [fileParts[i]]: x ? x.value : null,
                }),
                {},
              ),
            }),
          );

          for (let i = 0; i < this.newFiles.length; i++) {
            formData.append(fileParts[i], new Blob([this.newFiles[i]]), this.newFiles[i].name);
          }

          await useBaseFetch(`version/${this.version.id}/file`, {
            method: "POST",
            body: formData,
            headers: {
              "Content-Disposition": formData,
            },
          });
        }

        const body = {
          name: this.version.name || this.version.version_number,
          version_number: this.version.version_number,
          changelog: this.version.changelog,
          version_type: this.version.version_type,
          dependencies: this.version.dependencies,
          game_versions: this.version.game_versions,
          loaders: this.version.loaders,
          primary_file: ["sha1", this.primaryFile.hashes.sha1],
          featured: this.version.featured,
          file_types: this.oldFileTypes.map((x, i) => {
            return {
              algorithm: "sha1",
              hash: this.version.files[i].hashes.sha1,
              file_type: x ? x.value : null,
            };
          }),
        };

        if (this.project.project_type === "modpack") {
          delete body.dependencies;
        }

        await useBaseFetch(`version/${this.version.id}`, {
          method: "PATCH",
          body,
        });

        for (const hash of this.deleteFiles) {
          await useBaseFetch(`version_file/${hash}?version_id=${this.version.id}`, {
            method: "DELETE",
          });
        }

        await this.resetProjectVersions();

        await this.$router.replace(
          `/${this.project.project_type}/${
            this.project.slug ? this.project.slug : this.project.id
          }/version/${encodeURI(
            this.versions.find((x) => x.id === this.version.id).displayUrlEnding,
          )}`,
        );
      } catch (err) {
        this.$notify({
          group: "main",
          title: this.formatMessage(this.messages.errorTitle),
          text: err?.data?.description || err,
          type: "error",
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      stopLoading();
    },
    reportVersion,
    async createVersion() {
      this.shouldPreventActions = true;
      startLoading();
      if (this.fieldErrors) {
        this.showKnownErrors = true;
        this.shouldPreventActions = false;

        stopLoading();
        return;
      }

      try {
        await this.createVersionRaw(this.version);
      } catch (err) {
        this.$notify({
          group: "main",
          title: this.formatMessage(this.messages.errorTitle),
          text: err.data ? err.data.description : err,
          type: "error",
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      stopLoading();
      this.shouldPreventActions = false;
    },
    async createVersionRaw(version) {
      const formData = new FormData();

      const fileParts = this.newFiles.map((f, idx) => `${f.name}-${idx}`);
      if (this.replaceFile) {
        fileParts.unshift(this.replaceFile.name.concat("-primary"));
      }

      const newVersion = {
        project_id: version.project_id,
        file_parts: fileParts,
        version_number: version.version_number,
        version_title: version.name || version.version_number,
        version_body: version.changelog,
        dependencies: version.dependencies,
        game_versions: version.game_versions,
        loaders: version.loaders,
        release_channel: version.version_type,
        featured: version.featured,
        file_types: this.newFileTypes.reduce(
          (acc, x, i) => ({
            ...acc,
            [fileParts[this.replaceFile ? i + 1 : i]]: x ? x.value : null,
          }),
          {},
        ),
      };

      formData.append("data", JSON.stringify(newVersion));

      if (this.replaceFile) {
        formData.append(
          this.replaceFile.name.concat("-primary"),
          new Blob([this.replaceFile]),
          this.replaceFile.name,
        );
      }

      for (let i = 0; i < this.newFiles.length; i++) {
        formData.append(
          fileParts[this.replaceFile ? i + 1 : i],
          new Blob([this.newFiles[i]]),
          this.newFiles[i].name,
        );
      }

      const data = await useBaseFetch("version", {
        method: "POST",
        body: formData,
        headers: {
          "Content-Disposition": formData,
        },
      });

      await this.resetProjectVersions();

      await this.$router.push(
        `/${this.project.project_type}/${
          this.project.slug ? this.project.slug : this.project.project_id
        }/version/${data.id}`,
      );
    },
    async deleteVersion() {
      startLoading();

      await useBaseFetch(`version/${this.version.id}`, {
        method: "DELETE",
      });

      await this.resetProjectVersions();
      await this.$router.replace(`/${this.project.project_type}/${this.project.id}/versions`);
      stopLoading();
    },
    async resetProjectVersions() {
      const [versions, featuredVersions, dependencies] = await Promise.all([
        useBaseFetch(`project/${this.version.project_id}/version`),
        useBaseFetch(`project/${this.version.project_id}/version?featured=true`),
        useBaseFetch(`project/${this.version.project_id}/dependencies`),
        this.resetProject(),
      ]);

      const newCreatedVersions = this.$computeVersions(versions, this.members);
      const featuredIds = featuredVersions.map((x) => x.id);
      this.$emit("update:versions", newCreatedVersions);
      this.$emit(
        "update:featuredVersions",
        newCreatedVersions.filter((version) => featuredIds.includes(version.id)),
      );
      this.$emit("update:dependencies", dependencies);

      return newCreatedVersions;
    },
  },
});
</script>

<style lang="scss" scoped>
.changelog-editor-spacing {
  padding-block: var(--gap-md);
}

.version-page {
  display: flex;
  flex-direction: column;

  .version-top-row {
    display: flex;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: var(--spacing-card-md);
    overflow-x: auto;
    padding-bottom: 0.25rem;
    margin-bottom: calc(var(--spacing-card-md) - 0.25rem);

    > .universal-card {
      margin-bottom: 0;
    }

    > .version-page__title {
      flex: 1 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    > .version-side-card {
      flex: 0 0 auto;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 0.75rem;

      h3 {
        font-size: var(--font-size-nm);
        margin: 0 0 0.5rem 0;
      }
    }

    .game-version-pills {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.25rem;
    }

    .team-member {
      display: flex;
      align-items: center;
      padding: 0.25rem 0.5rem;
      margin: -0.25rem -0.5rem;
      cursor: pointer;

      .member-info {
        overflow: hidden;
        margin: auto 0 auto 0.75rem;

        .name {
          font-weight: bold;
        }

        p {
          font-size: var(--font-size-sm);
          margin: 0.2rem 0;
          white-space: nowrap;
        }
      }
    }
  }

  .version-page__title {
    .version-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      margin-bottom: 0.5rem;
      gap: var(--spacing-card-md);

      h2,
      input[type="text"] {
        margin: 0;
        font-size: var(--font-size-2xl);
        font-weight: bold;
      }

      input[type="text"] {
        max-width: 100%;
        min-width: 0;
        flex-grow: 1;
        width: 2rem;
      }

      .featured {
        display: flex;
        align-items: center;
        gap: var(--spacing-card-xs);

        svg {
          height: 1.45rem;
        }
      }
    }

    .version-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1.25rem;
      margin-bottom: 1rem;
      color: var(--color-base);
      font-size: var(--font-size-nm);
      font-weight: 600;

      .meta-item {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;

        svg {
          width: 1.5rem;
          height: 1.5rem;
          color: var(--color-secondary);
          flex-shrink: 0;
        }
      }
    }

    .known-errors {
      margin-bottom: 1rem;
    }
  }

  h3 {
    font-size: var(--font-size-lg);
    margin: 0 0 0.5rem 0;
  }

  .version-page__changelog {
    overflow-x: hidden;

    .changelog-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.5rem;

      h3 {
        margin: 0;
      }
    }
  }

  .version-page__dependencies {

    .dependency {
      align-items: center;
      display: flex;
      gap: var(--spacing-card-sm);
      padding: var(--spacing-card-sm);

      .info {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-card-xs);

        .project-title {
          font-weight: bold;
        }

        .dep-type {
          color: var(--color-text-secondary);

          &.incompatible {
            color: var(--color-red);
          }

          &::first-letter {
            text-transform: capitalize;
          }
        }
      }

      button {
        margin-left: auto;
      }
    }

    .add-dependency {
      h4 {
        margin-bottom: var(--spacing-card-sm);
      }

      .input-group {
        &:not(:last-child) {
          margin-bottom: var(--spacing-card-sm);
        }

        .multiselect {
          width: 8rem;
          flex-grow: 1;
        }

        input {
          flex-grow: 2;
        }
      }
    }
  }

  .version-page__files {

    .file {
      --text-color: var(--color-button-text);
      --background-color: var(--color-button-bg);

      &.primary {
        --background-color: var(--color-brand-highlight);
        --text-color: var(--color-button-text-active);
      }

      display: flex;
      align-items: center;

      font-weight: 500;
      color: var(--text-color);
      background-color: var(--background-color);
      padding: var(--spacing-card-sm) var(--spacing-card-bg);
      border-radius: var(--size-rounded-sm);

      svg {
        min-width: 1.1rem;
        min-height: 1.1rem;
        margin-right: 0.5rem;
      }

      .filename {
        word-wrap: anywhere;
      }

      .file-size {
        margin-left: 1ch;
        font-weight: 400;
        white-space: nowrap;
      }

      .file-type {
        margin-left: 1ch;
        font-style: italic;
        font-weight: 300;
      }

      .raised-multiselect {
        display: none;
        margin: 0 0.5rem;
        height: 40px;
        max-height: 40px;
        min-width: 235px;
      }

      .raised-button {
        margin-left: auto;
        background-color: var(--color-raised-bg);
      }

      &:not(:nth-child(2)) {
        margin-top: 0.5rem;
      }

      // TODO: Make file type editing  work on mobile
      @media (min-width: 600px) {
        .raised-multiselect {
          display: block;
        }
      }
    }

    .additional-files {
      h4 {
        margin-bottom: 0.5rem;
      }

      label {
        margin-top: 0.5rem;
      }
    }
  }
}

.version-page__metadata {
  h3 {
    font-size: var(--font-size-lg);
    margin: 0 0 0.75rem 0;
  }

  .metadata-edit-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: var(--spacing-card-md);
  }

  h4 {
    margin: 0 0 0.375rem 0;
  }
}

.separator {
  margin: var(--spacing-card-sm) 0;
}

.modal-package-mod {
  padding: var(--spacing-card-bg);
  display: flex;
  flex-direction: column;

  .markdown-body {
    margin-bottom: 1rem;
  }

  .multiselect {
    max-width: 20rem;
  }
}
</style>
