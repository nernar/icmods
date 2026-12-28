<template>
  <div>
    <Modal
      v-if="currentMember"
      ref="modal_edit_item"
      :header="editIndex === -1 ? formatMessage(messages.uploadGalleryImage) : formatMessage(messages.editGalleryItem)"
    >
      <div class="modal-gallery universal-labels">
        <div class="gallery-file-input">
          <div class="file-header">
            <ImageIcon aria-hidden="true" />
            <strong>{{ editFile ? editFile.name : formatMessage(messages.currentImage) }}</strong>
            <FileInput
              v-if="editIndex === -1"
              class="iconified-button raised-button"
              :prompt="formatMessage(messages.replace)"
              :accept="acceptFileTypes"
              :max-size="524288000"
              should-always-reset
              :aria-label="formatMessage(messages.replaceImage)"
              @change="
                (x) => {
                  editFile = x[0];
                  showPreviewImage();
                }
              "
            >
              <TransferIcon aria-hidden="true" />
            </FileInput>
          </div>
          <img
            :src="
              previewImage
                ? previewImage
                : project.gallery[editIndex] && project.gallery[editIndex].url
                  ? project.gallery[editIndex].url
                  : 'https://cdn.inner-core.org/artwork/placeholder-banner.svg'
            "
            alt="gallery-preview"
          />
        </div>
        <label for="gallery-image-title">
          <span class="label__title">{{ formatMessage(messages.titleLabel) }}</span>
        </label>
        <input
          id="gallery-image-title"
          v-model="editTitle"
          type="text"
          maxlength="64"
          :placeholder="formatMessage(messages.titlePlaceholder)"
        />
        <label for="gallery-image-desc">
          <span class="label__title">{{ formatMessage(messages.descriptionLabel) }}</span>
        </label>
        <div class="textarea-wrapper">
          <textarea
            id="gallery-image-desc"
            v-model="editDescription"
            maxlength="255"
            :placeholder="formatMessage(messages.descriptionPlaceholder)"
          />
        </div>
        <label for="gallery-image-ordering">
          <span class="label__title">{{ formatMessage(messages.orderIndexLabel) }}</span>
        </label>
        <input
          id="gallery-image-ordering"
          v-model="editOrder"
          type="number"
          :placeholder="formatMessage(messages.orderIndexPlaceholder)"
        />
        <label for="gallery-image-featured">
          <span class="label__title">{{ formatMessage(messages.featuredLabel) }}</span>
          <span class="label__description">
            {{ formatMessage(messages.featuredDescription) }}

          </span>
        </label>
        <button
          v-if="!editFeatured"
          id="gallery-image-featured"
          class="iconified-button"
          @click="editFeatured = true"
        >
          <StarIcon aria-hidden="true" />
          {{ formatMessage(messages.featureImage) }}
        </button>
        <button
          v-else
          id="gallery-image-featured"
          class="iconified-button"
          @click="editFeatured = false"
        >
          <StarIcon fill="currentColor" aria-hidden="true" />
          {{ formatMessage(messages.unfeatureImage) }}
        </button>
        <div class="button-group">
          <button class="iconified-button" @click="$refs.modal_edit_item.hide()">
            <XIcon aria-hidden="true" />
            {{ formatMessage(messages.cancel) }}
          </button>
          <button
            v-if="editIndex === -1"
            class="iconified-button brand-button"
            :disabled="shouldPreventActions"
            @click="createGalleryItem"
          >
            <PlusIcon aria-hidden="true" />
            {{ formatMessage(messages.addGalleryImage) }}
          </button>
          <button
            v-else
            class="iconified-button brand-button"
            :disabled="shouldPreventActions"
            @click="editGalleryItem"
          >
            <SaveIcon aria-hidden="true" />
            {{ formatMessage(messages.saveChanges) }}
          </button>
        </div>
      </div>
    </Modal>
    <ConfirmModal
      v-if="currentMember"
      ref="modal_confirm"
      :title="formatMessage(messages.deleteConfirmTitle)"
      :description="formatMessage(messages.deleteConfirmDescription)"
      :has-to-type="false"
      :proceed-label="formatMessage(messages.delete)"
      @proceed="deleteGalleryImage"
    />
    <div
      v-if="expandedGalleryItem != null"
      class="expanded-image-modal"
      @click="expandedGalleryItem = null"
    >
      <div class="content">
        <img
          class="image"
          :class="{ 'zoomed-in': zoomedIn }"
          :src="
            expandedGalleryItem.raw_url
              ? expandedGalleryItem.raw_url
              : 'https://cdn.inner-core.org/artwork/placeholder-banner.svg'
          "
          :alt="expandedGalleryItem.title ? expandedGalleryItem.title : 'gallery-image'"
          @click.stop
        />

        <div class="floating" @click.stop>
          <div class="text">
            <h2 v-if="expandedGalleryItem.title">
              {{ expandedGalleryItem.title }}
            </h2>
            <p v-if="expandedGalleryItem.description">
              {{ expandedGalleryItem.description }}
            </p>
          </div>
          <div class="controls">
            <div class="buttons">
              <button class="close circle-button" @click="expandedGalleryItem = null">
                <XIcon aria-hidden="true" />
              </button>
              <a
                class="open circle-button"
                target="_blank"
                :href="
                  expandedGalleryItem.raw_url
                    ? expandedGalleryItem.raw_url
                    : 'https://cdn.inner-core.org/artwork/placeholder-banner.svg'
                "
              >
                <ExternalIcon aria-hidden="true" />
              </a>
              <button class="circle-button" @click="zoomedIn = !zoomedIn">
                <ExpandIcon v-if="!zoomedIn" aria-hidden="true" />
                <ContractIcon v-else aria-hidden="true" />
              </button>
              <button
                v-if="project.gallery.length > 1"
                class="previous circle-button"
                @click="previousImage()"
              >
                <LeftArrowIcon aria-hidden="true" />
              </button>
              <button
                v-if="project.gallery.length > 1"
                class="next circle-button"
                @click="nextImage()"
              >
                <RightArrowIcon aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-if="currentMember" class="card header-buttons">
      <FileInput
        :max-size="524288000"
        :accept="acceptFileTypes"
        :prompt="formatMessage(messages.uploadImage)"
        :aria-label="formatMessage(messages.uploadImage)"
        class="iconified-button brand-button"
        :disabled="!isPermission(currentMember?.permissions, 1 << 2)"
        @change="handleFiles"
      >
        <UploadIcon aria-hidden="true" />
      </FileInput>
      <span class="indicator">
        <InfoIcon aria-hidden="true" /> {{ formatMessage(messages.uploadHint) }}
      </span>
      <DropArea
        :accept="acceptFileTypes"
        :disabled="!isPermission(currentMember?.permissions, 1 << 2)"
        @change="handleFiles"
      />
    </div>
    <div class="items">
      <div v-for="(item, index) in project.gallery" :key="index" class="card gallery-item">
        <a class="gallery-thumbnail" @click="expandImage(item, index)">
          <img
            :src="item.url ? item.url : 'https://cdn.inner-core.org/artwork/placeholder-banner.svg'"
            :alt="item.title ? item.title : 'gallery-image'"
          />
        </a>
        <div class="gallery-body">
          <div class="gallery-info">
            <h2 v-if="item.title">
              {{ item.title }}
            </h2>
            <p v-if="item.description">
              {{ item.description }}
            </p>
          </div>
        </div>
        <div class="gallery-bottom">
          <div class="gallery-created">
            <CalendarIcon aria-hidden="true" :aria-label="formatMessage(messages.dateCreatedAria)" />
            {{ formatDate(item.created) }}
          </div>
          <div v-if="currentMember" class="gallery-buttons input-group">
            <button
              class="iconified-button"
              @click="
                () => {
                  resetEdit();
                  editIndex = index;
                  editTitle = item.title;
                  editDescription = item.description;
                  editFeatured = item.featured;
                  editOrder = item.ordering;
                  $refs.modal_edit_item.show();
                }
              "
            >
              <EditIcon aria-hidden="true" />
              {{ formatMessage(messages.edit) }}
            </button>
            <button
              class="iconified-button"
              @click="
                () => {
                  deleteIndex = index;
                  $refs.modal_confirm.show();
                }
              "
            >
              <TrashIcon aria-hidden="true" />
              {{ formatMessage(messages.remove) }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  PlusIcon,
  CalendarIcon,
  EditIcon,
  TrashIcon,
  SaveIcon,
  StarIcon,
  XIcon,
  RightArrowIcon,
  LeftArrowIcon,
  ExternalIcon,
  ExpandIcon,
  ContractIcon,
  UploadIcon,
  InfoIcon,
  ImageIcon,
  TransferIcon,
} from "@icmods/assets";
import { ConfirmModal, useDateFormat } from "@icmods/ui";
import FileInput from "~/components/ui/FileInput.vue";
import DropArea from "~/components/ui/DropArea.vue";
import Modal from "~/components/ui/Modal.vue";

import { defineMessages, useVIntl } from "@vintl/vintl";
import { isPermission } from "~/utils/permissions.ts";

const props = defineProps({
  project: {
    type: Object,
    default() {
      return {};
    },
  },
  currentMember: {
    type: Object,
    default() {
      return null;
    },
  },
  resetProject: {
    type: Function,
    required: true,
    default: () => {},
  },
});

const { formatMessage } = useVIntl();
const { formatDate } = useDateFormat();
const messages = defineMessages({
  uploadGalleryImage: { id: "project.gallery.modal.upload-title", defaultMessage: "Upload gallery image" },
  editGalleryItem: { id: "project.gallery.modal.edit-title", defaultMessage: "Edit gallery item" },
  currentImage: { id: "project.gallery.modal.current-image", defaultMessage: "Current image" },
  replace: { id: "project.gallery.modal.replace", defaultMessage: "Replace" },
  replaceImage: { id: "project.gallery.modal.replace-aria", defaultMessage: "Replace image" },
  titleLabel: { id: "project.gallery.modal.title.label", defaultMessage: "Title" },
  titlePlaceholder: { id: "project.gallery.modal.title.placeholder", defaultMessage: "Enter title..." },
  descriptionLabel: { id: "project.gallery.modal.description.label", defaultMessage: "Description" },
  descriptionPlaceholder: { id: "project.gallery.modal.description.placeholder", defaultMessage: "Enter description..." },
  orderIndexLabel: { id: "project.gallery.modal.order.label", defaultMessage: "Order Index" },
  orderIndexPlaceholder: { id: "project.gallery.modal.order.placeholder", defaultMessage: "Enter order index..." },
  featuredLabel: { id: "project.gallery.modal.featured.label", defaultMessage: "Featured" },
  featuredDescription: { id: "project.gallery.modal.featured.description", defaultMessage: "A featured gallery image shows up in search and your project card. Only one gallery image can be featured." },
  featureImage: { id: "project.gallery.modal.feature-button", defaultMessage: "Feature image" },
  unfeatureImage: { id: "project.gallery.modal.unfeature-button", defaultMessage: "Unfeature image" },
  cancel: { id: "project.gallery.modal.cancel", defaultMessage: "Cancel" },
  addGalleryImage: { id: "project.gallery.modal.add-button", defaultMessage: "Add gallery image" },
  saveChanges: { id: "project.gallery.modal.save-button", defaultMessage: "Save changes" },
  deleteConfirmTitle: { id: "project.gallery.delete-modal.title", defaultMessage: "Are you sure you want to delete this gallery image?" },
  deleteConfirmDescription: { id: "project.gallery.delete-modal.description", defaultMessage: "This will remove this gallery image forever (like really forever)." },
  delete: { id: "project.gallery.delete-modal.confirm", defaultMessage: "Delete" },
  uploadImage: { id: "project.gallery.upload.button", defaultMessage: "Upload an image" },
  uploadHint: { id: "project.gallery.upload.hint", defaultMessage: "Click to choose an image or drag one onto this page" },
  dateCreatedAria: { id: "project.gallery.item.date-created", defaultMessage: "Date created" },
  edit: { id: "project.gallery.item.edit", defaultMessage: "Edit" },
  remove: { id: "project.gallery.item.remove", defaultMessage: "Remove" },
  seoTitle: { id: "project.gallery.seo.title", defaultMessage: "{title} - Gallery" },
  seoDescription: { id: "project.gallery.seo.description", defaultMessage: "View {count} images of {title} on Inner Core Mods." },
});

const title = computed(() => formatMessage(messages.seoTitle, { title: props.project.title }));
const description = computed(() => formatMessage(messages.seoDescription, { count: props.project.gallery.length, title: props.project.title }));

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
});
</script>

<script>
export default defineNuxtComponent({
  data() {
    return {
      expandedGalleryItem: null,
      expandedGalleryIndex: 0,
      zoomedIn: false,

      deleteIndex: -1,

      editIndex: -1,
      editTitle: "",
      editDescription: "",
      editFeatured: false,
      editOrder: null,
      editFile: null,
      previewImage: null,
      shouldPreventActions: false,
    };
  },
  computed: {
    acceptFileTypes() {
      return "image/png,image/jpeg,image/gif,image/webp,.png,.jpeg,.gif,.webp";
    },
  },
  mounted() {
    this._keyListener = (e) => {
      if (!this.expandedGalleryItem) {
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        this.expandedGalleryItem = null;
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.previousImage();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this.nextImage();
      }
    };

    document.addEventListener("keydown", this._keyListener);
  },
  beforeUnmount() {
    if (this._keyListener) {
      document.removeEventListener("keydown", this._keyListener);
    }
    this.expandedGalleryItem = null;
  },
  methods: {
    nextImage() {
      this.expandedGalleryIndex++;
      if (this.expandedGalleryIndex >= this.project.gallery.length) {
        this.expandedGalleryIndex = 0;
      }
      this.expandedGalleryItem = this.project.gallery[this.expandedGalleryIndex];
    },
    previousImage() {
      this.expandedGalleryIndex--;
      if (this.expandedGalleryIndex < 0) {
        this.expandedGalleryIndex = this.project.gallery.length - 1;
      }
      this.expandedGalleryItem = this.project.gallery[this.expandedGalleryIndex];
    },
    expandImage(item, index) {
      this.expandedGalleryItem = item;
      this.expandedGalleryIndex = index;
      this.zoomedIn = false;
    },
    resetEdit() {
      this.editIndex = -1;
      this.editTitle = "";
      this.editDescription = "";
      this.editFeatured = false;
      this.editOrder = null;
      this.editFile = null;
      this.previewImage = null;
    },
    handleFiles(files) {
      this.resetEdit();
      this.editFile = files[0];

      this.showPreviewImage();
      this.$refs.modal_edit_item.show();
    },
    showPreviewImage() {
      const reader = new FileReader();
      if (this.editFile instanceof Blob) {
        reader.readAsDataURL(this.editFile);
        reader.onload = (event) => {
          this.previewImage = event.target.result;
        };
      }
    },
    async createGalleryItem() {
      this.shouldPreventActions = true;
      startLoading();

      try {
        let url = `project/${this.project.id}/gallery?ext=${
          this.editFile
            ? this.editFile.type.split("/")[this.editFile.type.split("/").length - 1]
            : null
        }&featured=${this.editFeatured}`;

        if (this.editTitle) {
          url += `&title=${encodeURIComponent(this.editTitle)}`;
        }
        if (this.editDescription) {
          url += `&description=${encodeURIComponent(this.editDescription)}`;
        }
        if (this.editOrder) {
          url += `&ordering=${this.editOrder}`;
        }

        await useBaseFetch(url, {
          method: "POST",
          body: this.editFile,
        });
        await this.resetProject();

        this.$refs.modal_edit_item.hide();
      } catch (err) {
        this.$notify({
          group: "main",
          title: this.$formatMessage({ id: "common.error.title", defaultMessage: "An error occurred" }),
          text: err.data ? err.data.description : err,
          type: "error",
        });
      }

      stopLoading();
      this.shouldPreventActions = false;
    },
    async editGalleryItem() {
      this.shouldPreventActions = true;
      startLoading();

      try {
        let url = `project/${this.project.id}/gallery?url=${encodeURIComponent(
          this.project.gallery[this.editIndex].url,
        )}&featured=${this.editFeatured}`;

        if (this.editTitle) {
          url += `&title=${encodeURIComponent(this.editTitle)}`;
        }
        if (this.editDescription) {
          url += `&description=${encodeURIComponent(this.editDescription)}`;
        }
        if (this.editOrder) {
          url += `&ordering=${this.editOrder}`;
        }

        await useBaseFetch(url, {
          method: "PATCH",
        });

        await this.resetProject();
        this.$refs.modal_edit_item.hide();
      } catch (err) {
        this.$notify({
          group: "main",
          title: this.$formatMessage({ id: "common.error.title", defaultMessage: "An error occurred" }),
          text: err.data ? err.data.description : err,
          type: "error",
        });
      }

      stopLoading();
      this.shouldPreventActions = false;
    },
    async deleteGalleryImage() {
      startLoading();

      try {
        await useBaseFetch(
          `project/${this.project.id}/gallery?url=${encodeURIComponent(
            this.project.gallery[this.deleteIndex].url,
          )}`,
          {
            method: "DELETE",
          },
        );

        await this.resetProject();
      } catch (err) {
        this.$notify({
          group: "main",
          title: this.$formatMessage({ id: "common.error.title", defaultMessage: "An error occurred" }),
          text: err.data ? err.data.description : err,
          type: "error",
        });
      }

      stopLoading();
    },
  },
});
</script>

<style lang="scss" scoped>
.header-buttons {
  display: flex;
  align-items: center;
  gap: 1rem;

  .indicator {
    display: flex;
    gap: 0.5ch;
    align-items: center;
    color: var(--color-text-inactive);
  }
}

.expanded-image-modal {
  position: fixed;
  z-index: 20;
  overflow: auto;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #000000;
  background-color: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;

  .content {
    position: relative;
    width: calc(100vw - 2 * var(--spacing-card-lg));
    height: calc(100vh - 2 * var(--spacing-card-lg));

    .circle-button {
      padding: 0.5rem;
      line-height: 1;
      display: flex;
      max-width: 2rem;
      color: var(--color-button-text);
      background-color: var(--color-button-bg);
      border-radius: var(--size-rounded-max);
      margin: 0;
      box-shadow: inset 0px -1px 1px rgb(17 24 39 / 10%);

      &:not(:last-child) {
        margin-right: 0.5rem;
      }

      &:hover {
        background-color: var(--color-button-bg-hover) !important;

        svg {
          color: var(--color-button-text-hover) !important;
        }
      }

      &:active {
        background-color: var(--color-button-bg-active) !important;

        svg {
          color: var(--color-button-text-active) !important;
        }
      }

      svg {
        height: 1rem;
        width: 1rem;
      }
    }

    .image {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      max-width: calc(100vw - 2 * var(--spacing-card-lg));
      max-height: calc(100vh - 2 * var(--spacing-card-lg));
      border-radius: var(--size-rounded-card);

      &.zoomed-in {
        object-fit: cover;
        width: auto;
        height: calc(100vh - 2 * var(--spacing-card-lg));
        max-width: calc(100vw - 2 * var(--spacing-card-lg));
      }
    }
    .floating {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      bottom: var(--spacing-card-md);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--spacing-card-sm);
      transition: opacity 0.25s ease-in-out;
      opacity: 1;
      padding: 2rem 2rem 0 2rem;

      &:not(&:hover) {
        opacity: 0.4;
        .text {
          transform: translateY(2.5rem) scale(0.8);
          opacity: 0;
        }
        .controls {
          transform: translateY(0.25rem) scale(0.9);
        }
      }

      .text {
        display: flex;
        flex-direction: column;
        max-width: 40rem;
        transition:
          opacity 0.25s ease-in-out,
          transform 0.25s ease-in-out;
        text-shadow: 1px 1px 10px #000000d4;
        margin-bottom: 0.25rem;
        gap: 0.5rem;

        h2 {
          color: var(--dark-color-text-dark);
          font-size: 1.25rem;
          text-align: center;
          margin: 0;
        }

        p {
          color: var(--dark-color-text);
          margin: 0;
        }
      }
      .controls {
        background-color: var(--color-raised-bg);
        padding: var(--spacing-card-md);
        border-radius: var(--size-rounded-card);
        transition:
          opacity 0.25s ease-in-out,
          transform 0.25s ease-in-out;
      }
    }
  }
}

.buttons {
  display: flex;

  button {
    margin-right: 0.5rem;
  }
}

.items {
  display: grid;
  grid-template-rows: 1fr;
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

  img {
    width: 100%;
    margin-top: 0;
    margin-bottom: 0;
    border-radius: var(--size-rounded-card) var(--size-rounded-card) 0 0;

    min-height: 10rem;
    object-fit: cover;
  }

  .gallery-body {
    flex-grow: 1;
    width: calc(100% - 2 * var(--spacing-card-md));
    padding: var(--spacing-card-sm) var(--spacing-card-md);

    .gallery-info {
      h2 {
        margin-bottom: 0.5rem;
      }

      p {
        margin: 0 0 0.5rem 0;
      }
    }
  }

  .gallery-thumbnail {
    cursor: pointer;

    img {
      transition: filter 0.25s ease-in-out;

      &:hover {
        filter: brightness(0.7);
      }
    }
  }

  .gallery-bottom {
    width: calc(100% - 2 * var(--spacing-card-md));
    padding: 0 var(--spacing-card-md) var(--spacing-card-sm) var(--spacing-card-md);

    .gallery-created {
      display: flex;
      align-items: center;
      margin-bottom: 0.5rem;
      color: var(--color-icon);

      svg {
        width: 1rem;
        height: 1rem;
        margin-right: 0.25rem;
      }
    }

    .gallery-buttons {
      display: flex;
    }

    .columns {
      margin-bottom: 0.5rem;
    }
  }
}

.modal-gallery {
  padding: var(--spacing-card-bg);
  display: flex;
  flex-direction: column;

  .gallery-file-input {
    .file-header {
      border-radius: var(--size-rounded-card) var(--size-rounded-card) 0 0;

      display: flex;
      align-items: center;
      gap: 0.5rem;
      background-color: var(--color-button-bg);
      padding: var(--spacing-card-md);

      svg {
        min-width: 1rem;
      }
      strong {
        word-wrap: anywhere;
      }

      .iconified-button {
        margin-left: auto;
      }
    }

    img {
      border-radius: 0 0 var(--size-rounded-card) var(--size-rounded-card);
      width: 100%;
      height: auto;
      max-height: 15rem;
      object-fit: contain;
      background-color: #000000;
    }
  }
}

.brand-button {
  color: var(--color-accent-contrast);
}
</style>
