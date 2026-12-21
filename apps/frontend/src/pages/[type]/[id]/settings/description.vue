<template>
  <div>
    <div class="universal-card">
      <div class="markdown-disclaimer">
        <h2>{{ formatMessage(messages.title) }}</h2>
        <span class="label__description">
          {{ formatMessage(messages.description) }}
          <span class="label__subdescription">
            {{ formatMessage(messages.rulesPrefix) }}
            <nuxt-link to="/legal/rules" class="text-link" target="_blank">{{
              formatMessage(messages.contentRules)
            }}</nuxt-link>
            {{ formatMessage(messages.rulesSuffix) }}
          </span>
        </span>
      </div>
      <MarkdownEditor
        v-model="description"
        :on-image-upload="onUploadHandler"
        :disabled="(currentMember.permissions & EDIT_BODY) !== EDIT_BODY"
      />
      <div class="input-group markdown-disclaimer">
        <button
          type="button"
          class="iconified-button brand-button"
          :disabled="!hasChanges"
          @click="saveChanges()"
        >
          <SaveIcon />
          {{ formatMessage(messages.saveChanges) }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { useVIntl, defineMessages } from "@vintl/vintl";
import { MarkdownEditor } from "@icmods/ui";
import Chips from "~/components/ui/Chips.vue";
import SaveIcon from "~/assets/images/utils/save.svg?component";
import { renderHighlightedString } from "~/helpers/highlight.js";
import { useImageUpload } from "~/composables/image-upload.ts";

const messages = defineMessages({
  title: {
    id: "project.settings.description.title",
    defaultMessage: "Description",
  },
  description: {
    id: "project.settings.description.intro",
    defaultMessage: "You can type an extended description of your mod here.",
  },
  rulesPrefix: {
    id: "project.settings.description.rules-prefix",
    defaultMessage:
      "The description must clearly and honestly describe the purpose and function of the project. See section 2.1 of the",
  },
  contentRules: {
    id: "project.settings.description.content-rules",
    defaultMessage: "Content Rules",
  },
  rulesSuffix: {
    id: "project.settings.description.rules-suffix",
    defaultMessage: "for the full requirements.",
  },
  saveChanges: {
    id: "project.settings.save-changes",
    defaultMessage: "Save changes",
  },
  errorTitle: {
    id: "project.settings.error.title",
    defaultMessage: "An error occurred",
  },
  patchFnNotFound: {
    id: "project.settings.error.patch-fn-not-found",
    defaultMessage: "Patch project function not found",
  },
});

export default defineNuxtComponent({
  components: {
    Chips,
    SaveIcon,
    MarkdownEditor,
  },
  props: {
    project: {
      type: Object,
      default() {
        return {};
      },
    },
    allMembers: {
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
    patchProject: {
      type: Function,
      default() {
        return () => {
          this.$notify({
            group: "main",
            title: this.formatMessage(messages.errorTitle),
            text: this.formatMessage(messages.patchFnNotFound),
            type: "error",
          });
        };
      },
    },
  },
  setup() {
    const { formatMessage } = useVIntl();
    return {
      formatMessage,
      messages,
    };
  },
  data() {
    return {
      description: this.project.body,
      bodyViewMode: "source",
    };
  },
  computed: {
    patchData() {
      const data = {};

      if (this.description !== this.project.body) {
        data.body = this.description;
      }

      return data;
    },
    hasChanges() {
      return Object.keys(this.patchData).length > 0;
    },
  },
  created() {
    this.EDIT_BODY = 1 << 3;
  },
  methods: {
    renderHighlightedString,
    saveChanges() {
      if (this.hasChanges) {
        this.patchProject(this.patchData);
      }
    },
    async onUploadHandler(file) {
      const response = await useImageUpload(file, {
        context: "project",
        projectID: this.project.id,
      });
      return response.url;
    },
  },
});
</script>

<style scoped>
.markdown-disclaimer {
  margin-block: 1rem;
}
</style>
