<template>
  <div>
    <section class="universal-card">
      <h2>{{ formatMessage(messages.title) }}</h2>
      <div class="adjacent-input">
        <label id="project-issue-tracker" :title="formatMessage(messages.issueTrackerDesc)">
          <span class="label__title">{{ formatMessage(messages.issueTracker) }}</span>
          <span class="label__description">
            {{ formatMessage(messages.issueTrackerDesc) }}
          </span>
        </label>
        <input
          id="project-issue-tracker"
          v-model="issuesUrl"
          type="url"
          :placeholder="formatMessage(messages.urlPlaceholder)"
          maxlength="2048"
          :disabled="!hasPermission"
        />
      </div>
      <div class="adjacent-input">
        <label id="project-source-code" :title="formatMessage(messages.sourceCodeDesc)">
          <span class="label__title">{{ formatMessage(messages.sourceCode) }}</span>
          <span class="label__description">
            {{ formatMessage(messages.sourceCodeDesc) }}
          </span>
        </label>
        <input
          id="project-source-code"
          v-model="sourceUrl"
          type="url"
          maxlength="2048"
          :placeholder="formatMessage(messages.urlPlaceholder)"
          :disabled="!hasPermission"
        />
      </div>
      <div class="adjacent-input">
        <label id="project-wiki-page" :title="formatMessage(messages.wikiPageDesc)">
          <span class="label__title">{{ formatMessage(messages.wikiPage) }}</span>
          <span class="label__description">
            {{ formatMessage(messages.wikiPageDesc) }}
          </span>
        </label>
        <input
          id="project-wiki-page"
          v-model="wikiUrl"
          type="url"
          maxlength="2048"
          :placeholder="formatMessage(messages.urlPlaceholder)"
          :disabled="!hasPermission"
        />
      </div>
      <div class="adjacent-input">
        <label id="project-discord-invite" :title="formatMessage(messages.discordInviteDesc)">
          <span class="label__title">{{ formatMessage(messages.discordInvite) }}</span>
          <span class="label__description"> {{ formatMessage(messages.discordInviteDesc) }} </span>
        </label>
        <input
          id="project-discord-invite"
          v-model="discordUrl"
          type="url"
          maxlength="2048"
          :placeholder="formatMessage(messages.urlPlaceholder)"
          :disabled="!hasPermission"
        />
      </div>
      <span class="label">
        <span class="label__title">{{ formatMessage(messages.donationLinks) }}</span>
        <span class="label__description">
          {{ formatMessage(messages.donationLinksDesc) }}
        </span>
      </span>

      <div
        v-for="(donationLink, index) in donationLinks"
        :key="`donation-link-${index}`"
        class="input-group donation-link-group"
      >
        <input
          v-model="donationLink.url"
          type="url"
          maxlength="2048"
          :placeholder="formatMessage(messages.urlPlaceholder)"
          :disabled="!hasPermission"
          @input="updateDonationLinks"
        />
        <DropdownSelect
          v-model="donationLink.id"
          :name="formatMessage(messages.donationPlatformSelector)"
          :options="tags.donationPlatforms.map((x) => x.short)"
          :display-name="
            (option) => tags.donationPlatforms.find((platform) => platform.short === option)?.name
          "
          :placeholder="formatMessage(messages.selectPlatform)"
          render-up
          class="platform-selector"
          @update:model-value="updateDonationLinks"
        />
      </div>
      <div class="button-group">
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
    </section>
  </div>
</template>

<script setup>
import { useVIntl, defineMessages } from "@vintl/vintl";
import { DropdownSelect } from "@icmods/ui";
import SaveIcon from "~/assets/images/utils/save.svg?component";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  title: {
    id: "project.settings.links.title",
    defaultMessage: "External links",
  },
  issueTracker: {
    id: "project.settings.links.issue-tracker",
    defaultMessage: "Issue tracker",
  },
  issueTrackerDesc: {
    id: "project.settings.links.issue-tracker-desc",
    defaultMessage: "A place for users to report bugs, issues, and concerns about your project.",
  },
  sourceCode: {
    id: "project.settings.links.source-code",
    defaultMessage: "Source code",
  },
  sourceCodeDesc: {
    id: "project.settings.links.source-code-desc",
    defaultMessage: "A page/repository containing the source code for your project",
  },
  wikiPage: {
    id: "project.settings.links.wiki-page",
    defaultMessage: "Wiki page",
  },
  wikiPageDesc: {
    id: "project.settings.links.wiki-page-desc",
    defaultMessage: "A page containing information, documentation, and help for the project.",
  },
  discordInvite: {
    id: "project.settings.links.discord-invite",
    defaultMessage: "Discord invite",
  },
  discordInviteDesc: {
    id: "project.settings.links.discord-invite-desc",
    defaultMessage: "An invitation link to your Discord server.",
  },
  donationLinks: {
    id: "project.settings.links.donation-links",
    defaultMessage: "Donation links",
  },
  donationLinksDesc: {
    id: "project.settings.links.donation-links-desc",
    defaultMessage: "Add donation links for users to support you directly.",
  },
  urlPlaceholder: {
    id: "project.settings.links.url-placeholder",
    defaultMessage: "Enter a valid URL",
  },
  donationPlatformSelector: {
    id: "project.settings.links.donation-platform-selector",
    defaultMessage: "Donation platform selector",
  },
  selectPlatform: {
    id: "project.settings.links.select-platform",
    defaultMessage: "Select platform",
  },
  saveChanges: {
    id: "project.settings.save-changes",
    defaultMessage: "Save changes",
  },
});

const tags = useTags();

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
  patchProject: {
    type: Function,
    default() {
      return () => {};
    },
  },
});

const issuesUrl = ref(props.project.issues_url);
const sourceUrl = ref(props.project.source_url);
const wikiUrl = ref(props.project.wiki_url);
const discordUrl = ref(props.project.discord_url);

const rawDonationLinks = JSON.parse(JSON.stringify(props.project.donation_urls));
rawDonationLinks.push({
  id: null,
  platform: null,
  url: null,
});
const donationLinks = ref(rawDonationLinks);

const hasPermission = computed(() => {
  const EDIT_DETAILS = 1 << 2;
  return (props.currentMember.permissions & EDIT_DETAILS) === EDIT_DETAILS;
});

const patchData = computed(() => {
  const data = {};

  if (checkDifference(issuesUrl.value, props.project.issues_url)) {
    data.issues_url = issuesUrl.value === "" ? null : issuesUrl.value.trim();
  }
  if (checkDifference(sourceUrl.value, props.project.source_url)) {
    data.source_url = sourceUrl.value === "" ? null : sourceUrl.value.trim();
  }
  if (checkDifference(wikiUrl.value, props.project.wiki_url)) {
    data.wiki_url = wikiUrl.value === "" ? null : wikiUrl.value.trim();
  }
  if (checkDifference(discordUrl.value, props.project.discord_url)) {
    data.discord_url = discordUrl.value === "" ? null : discordUrl.value.trim();
  }

  const validDonationLinks = donationLinks.value.filter((link) => link.url && link.id);

  if (
    validDonationLinks !== props.project.donation_urls &&
    !(
      props.project.donation_urls &&
      props.project.donation_urls.length === 0 &&
      validDonationLinks.length === 0
    )
  ) {
    data.donation_urls = validDonationLinks;
  }

  if (data.donation_urls) {
    data.donation_urls.forEach((link) => {
      const platform = tags.value.donationPlatforms.find((platform) => platform.short === link.id);
      link.platform = platform.name;
    });
  }

  return data;
});

const hasChanges = computed(() => {
  return Object.keys(patchData.value).length > 0;
});

async function saveChanges() {
  if (patchData.value && (await props.patchProject(patchData.value))) {
    donationLinks.value = JSON.parse(JSON.stringify(props.project.donation_urls));
    donationLinks.value.push({
      id: null,
      platform: null,
      url: null,
    });
  }
}

function updateDonationLinks() {
  const links = donationLinks.value;
  links.forEach((link) => {
    if (link.url) {
      const url = link.url.toLowerCase();
      if (url.includes("patreon.com")) {
        link.id = "patreon";
      } else if (url.includes("ko-fi.com")) {
        link.id = "ko-fi";
      } else if (url.includes("paypal.com") || url.includes("paypal.me")) {
        link.id = "paypal";
      } else if (url.includes("buymeacoffee.com") || url.includes("buymeacoff.ee")) {
        link.id = "bmac";
      } else if (url.includes("github.com/sponsors")) {
        link.id = "github";
      }
    }
  });
  if (!links.find((link) => !(link.url && link.id))) {
    links.push({
      id: null,
      platform: null,
      url: null,
    });
  }
  donationLinks.value = links;
}
function checkDifference(newLink, existingLink) {
  if (newLink === "" && existingLink !== null) {
    return true;
  }
  if (!newLink && !existingLink) {
    return false;
  }
  return newLink !== existingLink;
}
</script>
<style lang="scss" scoped>
.donation-link-group {
  input {
    flex-grow: 2;
    max-width: 26rem;
  }

  :deep(.animated-dropdown .selected) {
    height: 40px;
  }
}

.button-group {
  justify-content: flex-start;
}
</style>
