<template>
  <div class="moderation-flags">
    <div class="flags-row">
      <button
        type="button"
        class="btn"
        :class="{ 'btn-orange': project.is_exclusive }"
        :disabled="saving"
        @click="patchFlag({ is_exclusive: !project.is_exclusive })"
      >
        <CrownIcon aria-hidden="true" />
        {{
          project.is_exclusive
            ? formatMessage(messages.removeExclusive)
            : formatMessage(messages.markExclusive)
        }}
      </button>
      <button
        type="button"
        class="btn"
        :class="{ 'btn-danger': project.has_native_libs }"
        :disabled="saving"
        @click="patchFlag({ has_native_libs: !project.has_native_libs })"
      >
        <CodeIcon aria-hidden="true" />
        {{
          project.has_native_libs
            ? formatMessage(messages.removeNativeLibs)
            : formatMessage(messages.markNativeLibs)
        }}
      </button>
    </div>
    <div class="ai-usage-group">
      <label class="ai-label">{{ formatMessage(messages.aiUsageLabel) }}</label>
      <div class="ai-buttons">
        <button
          v-for="option in aiOptions"
          :key="option.value"
          type="button"
          class="btn btn-sm"
          :class="{
            'btn-primary':
              (project.ai_usage ?? 'none') === option.value && option.value !== 'dumpcode',
            'btn-danger':
              (project.ai_usage ?? 'none') === option.value && option.value === 'dumpcode',
          }"
          :disabled="saving"
          @click="patchFlag({ ai_usage: option.value })"
        >
          {{ option.label }}
        </button>
        <button
          v-tooltip="
            project.ai_usage_locked
              ? formatMessage(messages.aiUnlockEdit)
              : formatMessage(messages.aiLockEdit)
          "
          type="button"
          class="btn btn-sm icon-only"
          :class="{ 'btn-orange': project.ai_usage_locked }"
          :aria-label="
            project.ai_usage_locked
              ? formatMessage(messages.aiUnlockEdit)
              : formatMessage(messages.aiLockEdit)
          "
          :aria-pressed="Boolean(project.ai_usage_locked)"
          :disabled="saving"
          @click="patchFlag({ ai_usage_locked: !project.ai_usage_locked })"
        >
          <LockIcon v-if="project.ai_usage_locked" aria-hidden="true" />
          <LockOpenIcon v-else aria-hidden="true" />
        </button>
      </div>
      <p v-if="project.ai_usage === 'dumpcode'" class="dumpcode-hint">
        {{ formatMessage(messages.dumpcodeHint) }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { useVIntl, defineMessages } from "@vintl/vintl";
import { CrownIcon, CodeIcon, LockIcon, LockOpenIcon } from "@icmods/assets";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  removeExclusive: {
    id: "moderation.flags.remove-exclusive",
    defaultMessage: "Remove exclusive",
  },
  markExclusive: {
    id: "moderation.flags.mark-exclusive",
    defaultMessage: "Mark exclusive",
  },
  removeNativeLibs: {
    id: "moderation.flags.remove-native-libs",
    defaultMessage: "Remove native libs",
  },
  markNativeLibs: {
    id: "moderation.flags.mark-native-libs",
    defaultMessage: "Mark native libs",
  },
  aiUsageLabel: {
    id: "moderation.flags.ai-usage-label",
    defaultMessage: "AI usage",
  },
  aiNone: {
    id: "moderation.flags.ai-none",
    defaultMessage: "None",
  },
  aiDriven: {
    id: "moderation.flags.ai-driven",
    defaultMessage: "AI-Driven",
  },
  aiVibecode: {
    id: "moderation.flags.ai-vibecode",
    defaultMessage: "Vibecode",
  },
  aiDumpcode: {
    id: "moderation.flags.ai-dumpcode",
    defaultMessage: "Dumpcode",
  },
  aiLockEdit: {
    id: "moderation.flags.ai-lock",
    defaultMessage: "Lock AI usage editing",
  },
  aiUnlockEdit: {
    id: "moderation.flags.ai-unlock",
    defaultMessage: "Allow author to edit AI usage",
  },
  dumpcodeHint: {
    id: "moderation.flags.dumpcode-hint",
    defaultMessage:
      "Dumpcode sets project status to low quality (direct link only, hidden from search & carousel).",
  },
  errorTitle: {
    id: "moderation.flags.error-title",
    defaultMessage: "An error occurred",
  },
});

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
  resetProject: {
    type: Function,
    default: null,
  },
});

const aiOptions = computed(() => [
  { value: "none", label: formatMessage(messages.aiNone) },
  { value: "ai-driven", label: formatMessage(messages.aiDriven) },
  { value: "vibecode", label: formatMessage(messages.aiVibecode) },
  { value: "dumpcode", label: formatMessage(messages.aiDumpcode) },
]);

const saving = ref(false);
const app = useNuxtApp();

async function patchFlag(body) {
  saving.value = true;
  try {
    const payload = { ...body };
    const restoringFromDumpcode =
      "ai_usage" in body &&
      body.ai_usage !== "dumpcode" &&
      props.project.ai_usage === "dumpcode" &&
      props.project.status === "low_quality";
    const restoredStatus = props.project.approved ? "approved" : "draft";
    if (restoringFromDumpcode) {
      payload.status = restoredStatus;
    }
    await useBaseFetch(`project/${props.project.id}`, {
      method: "PATCH",
      body: payload,
    });
    if ("is_exclusive" in payload) {
      props.project.is_exclusive = payload.is_exclusive;
    }
    if ("has_native_libs" in payload) {
      props.project.has_native_libs = payload.has_native_libs;
    }
    if ("ai_usage" in payload) {
      props.project.ai_usage = payload.ai_usage;
      props.project.ai_usage_locked =
        "ai_usage_locked" in payload
          ? Boolean(payload.ai_usage_locked)
          : payload.ai_usage !== "none";
      if (payload.ai_usage === "dumpcode") {
        props.project.status = "low_quality";
      } else if (restoringFromDumpcode) {
        props.project.status = restoredStatus;
      }
    } else if ("ai_usage_locked" in payload) {
      props.project.ai_usage_locked = Boolean(payload.ai_usage_locked);
    }
    if (props.resetProject) {
      await props.resetProject();
    }
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(messages.errorTitle),
      text: err.data ? err.data.description : String(err),
      type: "error",
    });
  } finally {
    saving.value = false;
  }
}
</script>

<style lang="scss" scoped>
.moderation-flags {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.flags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.ai-usage-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.ai-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-secondary);
}

.ai-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.dumpcode-hint {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-red);
}

.btn-orange {
  background: var(--color-orange);
  color: var(--color-accent-contrast);
}
</style>
