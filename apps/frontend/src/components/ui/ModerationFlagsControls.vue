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
        {{ project.is_exclusive ? "Remove exclusive" : "Mark exclusive" }}
      </button>
      <button
        type="button"
        class="btn"
        :class="{ 'btn-danger': project.has_native_libs }"
        :disabled="saving"
        @click="patchFlag({ has_native_libs: !project.has_native_libs })"
      >
        <CodeIcon aria-hidden="true" />
        {{ project.has_native_libs ? "Remove native libs" : "Mark native libs" }}
      </button>
    </div>
    <div class="ai-usage-group">
      <label class="ai-label">AI usage</label>
      <div class="ai-buttons">
        <button
          v-for="option in aiOptions"
          :key="option.value"
          type="button"
          class="btn btn-sm"
          :class="{
            'btn-primary': (project.ai_usage ?? 'none') === option.value && option.value !== 'dumpcode',
            'btn-danger': (project.ai_usage ?? 'none') === option.value && option.value === 'dumpcode',
          }"
          :disabled="saving"
          @click="patchFlag({ ai_usage: option.value })"
        >
          {{ option.label }}
        </button>
      </div>
      <p v-if="project.ai_usage === 'dumpcode'" class="dumpcode-hint">
        Dumpcode sets project status to low quality (direct link only, hidden from search &amp; carousel).
      </p>
    </div>
  </div>
</template>

<script setup>
import { CrownIcon, CodeIcon } from "@icmods/assets";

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

const aiOptions = [
  { value: "none", label: "None" },
  { value: "ai-driven", label: "AI-Driven" },
  { value: "vibecode", label: "Vibecode" },
  { value: "dumpcode", label: "Dumpcode" },
];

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
      props.project.ai_usage_locked = payload.ai_usage !== "none";
      if (payload.ai_usage === "dumpcode") {
        props.project.status = "low_quality";
      } else if (restoringFromDumpcode) {
        props.project.status = restoredStatus;
      }
    }
    if (props.resetProject) {
      await props.resetProject();
    }
  } catch (err) {
    app.$notify({
      group: "main",
      title: "An error occurred",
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
