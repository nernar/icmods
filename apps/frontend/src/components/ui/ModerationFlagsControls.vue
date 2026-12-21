<template>
  <div class="moderation-flags-card">
    <h4 class="flags-title">Moderation labels</h4>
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
        Dumpcode sets project status to low_quality (direct link only, hidden from search &amp; carousel).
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
    await useBaseFetch(`project/${props.project.id}`, {
      method: "PATCH",
      body,
    });
    if ("is_exclusive" in body) {
      props.project.is_exclusive = body.is_exclusive;
    }
    if ("has_native_libs" in body) {
      props.project.has_native_libs = body.has_native_libs;
    }
    if ("ai_usage" in body) {
      props.project.ai_usage = body.ai_usage;
      props.project.ai_usage_locked = body.ai_usage !== "none";
      if (body.ai_usage === "dumpcode") {
        props.project.status = "low_quality";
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
.moderation-flags-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: var(--radius-md);
  background: var(--color-bg);
  border: 1px solid var(--color-divider);
}

.flags-title {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: 700;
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
