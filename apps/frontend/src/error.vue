<template>
  <NuxtLayout>
    <div class="main">
      <div class="error">
        <Logo404 v-if="error.statusCode === 404" />
        <h1 v-else>
          <span v-if="error.statusCode" class="status-code">{{ error.statusCode }}</span>
          {{ headingText }}
        </h1>
        <p class="error-message">{{ displayMessage }}</p>
        <p v-if="apiDescription" class="error-detail">{{ apiDescription }}</p>
        <p v-if="errorPath" class="error-meta">{{ t(errorMessages.path, "Path:") }} <code>{{ errorPath }}</code></p>
        <details v-if="canViewTechnicalDetails && technicalDetails" class="error-details">
          <summary>{{ t(errorMessages.technicalDetails, "Technical details") }}</summary>
          <pre>{{ technicalDetails }}</pre>
        </details>
        <div class="button-group">
          <button type="button" class="iconified-button raised-button brand-button" @click="retry">
            {{ t(errorMessages.tryAgain, "Try again") }}
          </button>
          <nuxt-link to="/" class="iconified-button raised-button">
            {{ t(errorMessages.goHome, "Go home") }}
          </nuxt-link>
          <a
            href="https://discord.gg/UbmjP8zeFz"
            class="iconified-button raised-button"
            rel="noopener"
          >
            {{ t(errorMessages.getHelp, "Get help on Discord") }}
          </a>
        </div>
      </div>
    </div>
  </NuxtLayout>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import Logo404 from "~/assets/images/404.svg";

const errorMessages = defineMessages({
  heading: { id: "error.heading", defaultMessage: "An error occurred!" },
  unknown: { id: "error.unknown", defaultMessage: "Unknown error" },
  path: { id: "error.path", defaultMessage: "Path:" },
  technicalDetails: { id: "error.technical-details", defaultMessage: "Technical details" },
  tryAgain: { id: "error.try-again", defaultMessage: "Try again" },
  goHome: { id: "error.go-home", defaultMessage: "Go home" },
  getHelp: { id: "error.get-help", defaultMessage: "Get help on Discord" },
});

let t = (_descriptor, fallback) => fallback;
try {
  const { formatMessage } = useVIntl();
  t = (descriptor, fallback) => {
    try {
      return formatMessage(descriptor);
    } catch {
      return fallback;
    }
  };
} catch {
  // vintl may be unavailable during early SSR failure
}

const props = defineProps({
  error: {
    type: Object,
    default() {
      return {
        statusCode: 500,
        message: "Unknown error",
      };
    },
  },
});

const authState = useState("auth", () => ({ user: null }));

const parsedData = computed(() => {
  const raw = props.error?.data;
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return { message: raw };
    }
  }
  return typeof raw === "object" ? raw : null;
});

const apiDescription = computed(() => {
  const desc = parsedData.value?.description || parsedData.value?.error;
  if (!desc || desc === props.error?.message) return "";
  return String(desc);
});

const headingText = computed(() => {
  const statusMessage = props.error?.statusMessage;
  if (statusMessage && statusMessage !== "Server Error" && statusMessage !== "Internal Server Error") {
    return statusMessage;
  }
  return t(errorMessages.heading, "An error occurred!");
});

const displayMessage = computed(() => {
  const msg = props.error?.message;
  if (msg && msg !== "Internal Server Error" && msg !== "Server Error") {
    return msg;
  }
  if (apiDescription.value) {
    return apiDescription.value;
  }
  return props.error?.statusMessage || msg || t(errorMessages.unknown, "Unknown error");
});

const errorPath = computed(() => props.error?.url || "");

const canViewTechnicalDetails = computed(() => {
  if (import.meta.dev) return true;
  const role = authState.value?.user?.role;
  return role === "admin" || role === "moderator";
});

const technicalDetails = computed(() => {
  const parts = [];
  if (props.error?.statusCode) parts.push(`statusCode: ${props.error.statusCode}`);
  if (props.error?.statusMessage) parts.push(`statusMessage: ${props.error.statusMessage}`);
  if (props.error?.url) parts.push(`url: ${props.error.url}`);
  if (props.error?.message) parts.push(`message: ${props.error.message}`);
  if (parsedData.value) {
    parts.push(`data: ${JSON.stringify(parsedData.value, null, 2)}`);
  }
  if (props.error?.stack) {
    parts.push(`\n${props.error.stack}`);
  }
  return parts.join("\n");
});

console.error("[error]", {
  statusCode: props.error?.statusCode,
  statusMessage: props.error?.statusMessage,
  url: props.error?.url,
  message: props.error?.message,
  data: parsedData.value,
  stack: props.error?.stack,
});

function retry() {
  clearError({ redirect: props.error?.url || "/" });
}
</script>

<style lang="scss" scoped>
.main {
  margin: var(--spacing-card-lg) auto;
  width: calc(100% - 4rem);

  @media screen and (min-width: 800px) {
    width: 680px;
  }
}

.error {
  h1 {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.5rem;
    flex-wrap: wrap;
  }

  .status-code {
    display: inline-block;
    padding: 0.1rem 0.55rem;
    border-radius: var(--radius-sm, 0.5rem);
    background: var(--color-red-highlight, rgba(255, 73, 110, 0.18));
    color: var(--color-red, #ff496e);
    font-size: 0.85em;
    font-weight: 700;
  }

  .error-message {
    font-weight: 500;
    margin-bottom: 0.5rem;
  }

  .error-detail {
    color: var(--color-secondary);
    margin-bottom: 0.5rem;
  }

  .error-meta {
    color: var(--color-secondary);
    font-size: 0.9rem;
    margin-bottom: 1rem;
  }

  .error-details {
    margin: 1rem 0;
    padding: 0.75rem 1rem;
    border-radius: var(--radius-md, 0.75rem);
    background: var(--color-raised-bg);
    border: 1px solid var(--color-divider);

    summary {
      cursor: pointer;
      font-weight: 600;
      color: var(--color-contrast);
    }

    pre {
      margin: 0.75rem 0 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-size: 0.8rem;
      line-height: 1.45;
      color: var(--color-secondary);
      max-height: 24rem;
      overflow: auto;
    }
  }

  .button-group {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  svg {
    fill: var(--color-text);
    color: var(--color-text);

    width: 100%;
    height: auto;
  }
}
</style>
