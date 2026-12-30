<template>
  <NewModal ref="refundModal">
    <template #title>
      <span class="text-lg font-extrabold text-contrast">{{ formatMessage(messages.refundTitle) }}</span>
    </template>
    <div class="flex flex-col gap-3">
      <div class="flex flex-col gap-2">
        <label for="refund-type" class="flex flex-col gap-1">
          <span class="text-lg font-semibold text-contrast">
            {{ formatMessage(messages.refundTypeLabel) }}
            <span class="text-brand-red">*</span>
          </span>
          <span>{{ formatMessage(messages.refundTypeDesc) }}</span>
        </label>
        <DropdownSelect
          id="refund-type"
          v-model="refundType"
          :options="refundTypes"
          :display-name="formatRefundType"
          :name="formatMessage(messages.refundTypeLabel)"
        />
      </div>
      <div v-if="refundType === 'partial'" class="flex flex-col gap-2">
        <label for="amount" class="flex flex-col gap-1">
          <span class="text-lg font-semibold text-contrast">
            {{ formatMessage(messages.amountLabel) }}
            <span class="text-brand-red">*</span>
          </span>
          <span>
            {{ formatMessage(messages.amountDesc, { net: selectedCharge?.net ?? 0 }) }}
          </span>
        </label>
        <input id="amount" v-model="refundAmount" type="number" autocomplete="off" />
      </div>
      <div class="flex flex-col gap-2">
        <label for="unprovision" class="flex flex-col gap-1">
          <span class="text-lg font-semibold text-contrast">
            {{ formatMessage(messages.unprovisionLabel) }}
            <span class="text-brand-red">*</span>
          </span>
          <span>{{ formatMessage(messages.unprovisionDesc) }}</span>
        </label>
        <Toggle
          id="unprovision"
          :model-value="unprovision"
          :checked="unprovision"
          @update:model-value="() => (unprovision = !unprovision)"
        />
      </div>
      <div class="flex gap-2">
        <ButtonStyled color="brand">
          <button :disabled="refunding" @click="refundCharge">
            <CheckIcon aria-hidden="true" />
            {{ formatMessage(messages.refundButton) }}
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <button @click="refundModal.hide()">
            <XIcon aria-hidden="true" />
            {{ formatMessage(messages.cancel) }}
          </button>
        </ButtonStyled>
      </div>
    </div>
  </NewModal>
  <div class="normal-page no-sidebar">
    <h1>{{ formatMessage(messages.title, { username: user.username }) }}</h1>
    <div class="normal-page__content">
      <div v-if="subscriptionCharges.length === 0" class="card text-secondary">
        {{ formatMessage(messages.empty) }}
      </div>
      <div v-for="subscription in subscriptionCharges" :key="subscription.id" class="card">
        <span class="font-extrabold text-contrast">
          <template v-if="subscription.product?.metadata?.type === 'midas'">
            {{ formatMessage(messages.innerCorePlus) }}
          </template>
          <template v-else>{{ formatMessage(messages.unknownProduct) }}</template>
          <template v-if="subscription.interval">
            ({{ formatInterval(subscription.interval) }})
          </template>
        </span>
        <div class="mb-4 mt-2 flex items-center gap-1">
          {{ formatSubscriptionStatus(subscription.status) }} ⋅ {{ formatMessage(commonMessages.dateTooltip, { date: new Date(subscription.created) }) }}
          <template v-if="subscription.metadata?.id"> ⋅ {{ subscription.metadata.id }}</template>
        </div>
        <div
          v-for="charge in subscription.charges"
          :key="charge.id"
          class="universal-card recessed flex items-center justify-between gap-4"
        >
          <div class="flex w-full items-center justify-between gap-4">
            <div class="flex items-center gap-1">
              <Badge
                :color="charge.status === 'succeeded' ? 'green' : 'red'"
                :type="formatChargeStatus(charge.status)"
              />
              ⋅
              {{ formatChargeType(charge.type) }}
              ⋅
              {{ formatMessage(commonMessages.dateTooltip, { date: new Date(charge.due) }) }}
              ⋅
              <span>{{ formatPrice(vintl.locale, charge.amount, charge.currency_code) }}</span>
              <template v-if="subscription.interval"> ⋅ {{ formatInterval(subscription.interval) }} </template>
            </div>
            <button
              v-if="charge.status === 'succeeded' && charge.type !== 'refund'"
              class="btn"
              @click="showRefundModal(charge)"
            >
              {{ formatMessage(messages.refundButton) }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { commonMessages, Badge, NewModal, ButtonStyled, DropdownSelect, Toggle } from "@icmods/ui";
import { formatPrice } from "@icmods/utils";
import { CheckIcon, XIcon } from "@icmods/assets";
import { products } from "~/generated/state.json";

const route = useRoute();
const data = useNuxtApp();
const vintl = useVIntl();
const { formatMessage } = vintl;

const messages = defineMessages({
  pageTitle: { id: "admin.billing.page-title", defaultMessage: "{username}'s subscriptions — Inner Core Mods" },
  title: { id: "admin.billing.title", defaultMessage: "{username}'s subscriptions" },
  empty: { id: "admin.billing.empty", defaultMessage: "No subscriptions found." },
  userNotFoundError: { id: "admin.billing.error.not-found", defaultMessage: "User not found" },
  innerCorePlus: { id: "badge.role.plus", defaultMessage: "Inner Core Plus" },
  unknownProduct: { id: "settings.billing.charges.unknown-product", defaultMessage: "Unknown product" },
  intervalMonthly: { id: "settings.billing.charges.interval.monthly", defaultMessage: "monthly" },
  intervalYearly: { id: "settings.billing.charges.interval.yearly", defaultMessage: "yearly" },
  statusSucceeded: { id: "settings.billing.charges.status.succeeded", defaultMessage: "Succeeded" },
  statusFailed: { id: "settings.billing.charges.status.failed", defaultMessage: "Failed" },
  statusProcessing: { id: "settings.billing.charges.status.processing", defaultMessage: "Processing" },
  statusRefunded: { id: "settings.billing.charges.status.refunded", defaultMessage: "Refunded" },
  subActive: { id: "admin.billing.status.active", defaultMessage: "Active" },
  subCanceled: { id: "admin.billing.status.canceled", defaultMessage: "Canceled" },
  subCancelled: { id: "admin.billing.status.cancelled", defaultMessage: "Cancelled" },
  subPastDue: { id: "admin.billing.status.past_due", defaultMessage: "Past due" },
  subUnpaid: { id: "admin.billing.status.unpaid", defaultMessage: "Unpaid" },
  subTrialing: { id: "admin.billing.status.trialing", defaultMessage: "Trialing" },
  subIncomplete: { id: "admin.billing.status.incomplete", defaultMessage: "Incomplete" },
  subPaused: { id: "admin.billing.status.paused", defaultMessage: "Paused" },
  chargePayment: { id: "admin.billing.charge-type.payment", defaultMessage: "Payment" },
  chargeSubscription: { id: "admin.billing.charge-type.subscription", defaultMessage: "Subscription" },
  chargeRefund: { id: "admin.billing.charge-type.refund", defaultMessage: "Refund" },
  refundTitle: { id: "admin.billing.refund.title", defaultMessage: "Refund charge" },
  refundTypeLabel: { id: "admin.billing.refund.type.label", defaultMessage: "Refund type" },
  refundTypeDesc: { id: "admin.billing.refund.type.desc", defaultMessage: "The type of refund to issue." },
  refundTypeFull: { id: "admin.billing.refund.type.full", defaultMessage: "Full" },
  refundTypePartial: { id: "admin.billing.refund.type.partial", defaultMessage: "Partial" },
  amountLabel: { id: "admin.billing.refund.amount.label", defaultMessage: "Amount" },
  amountDesc: { id: "admin.billing.refund.amount.desc", defaultMessage: "Enter the amount in cents of USD. For example for $2, enter 200 (net {net})." },
  unprovisionLabel: { id: "admin.billing.refund.unprovision.label", defaultMessage: "Unprovision" },
  unprovisionDesc: { id: "admin.billing.refund.unprovision.desc", defaultMessage: "Whether or not the subscription should be unprovisioned on refund." },
  refundButton: { id: "admin.billing.refund.button", defaultMessage: "Refund charge" },
  cancel: { id: "admin.billing.refund.cancel", defaultMessage: "Cancel" },
  refundErrorTitle: { id: "admin.billing.refund.error-title", defaultMessage: "Error refunding" },
});

const intervalMap = {
  monthly: messages.intervalMonthly,
  yearly: messages.intervalYearly,
};
const chargeStatusMap = {
  succeeded: messages.statusSucceeded,
  failed: messages.statusFailed,
  processing: messages.statusProcessing,
  refunded: messages.statusRefunded,
};
const subscriptionStatusMap = {
  active: messages.subActive,
  canceled: messages.subCanceled,
  cancelled: messages.subCancelled,
  past_due: messages.subPastDue,
  unpaid: messages.subUnpaid,
  trialing: messages.subTrialing,
  incomplete: messages.subIncomplete,
  paused: messages.subPaused,
};
const chargeTypeMap = {
  payment: messages.chargePayment,
  subscription: messages.chargeSubscription,
  refund: messages.chargeRefund,
};

function formatInterval(interval) {
  return intervalMap[interval] ? formatMessage(intervalMap[interval]) : interval;
}
function formatChargeStatus(status) {
  return chargeStatusMap[status] ? formatMessage(chargeStatusMap[status]) : status;
}
function formatSubscriptionStatus(status) {
  return subscriptionStatusMap[status] ? formatMessage(subscriptionStatusMap[status]) : status;
}
function formatChargeType(type) {
  return chargeTypeMap[type] ? formatMessage(chargeTypeMap[type]) : type;
}
function formatRefundType(type) {
  if (type === "full") return formatMessage(messages.refundTypeFull);
  if (type === "partial") return formatMessage(messages.refundTypePartial);
  return type;
}

const { data: user } = await useAsyncData(`user/${route.params.id}`, () =>
  useBaseFetch(`user/${route.params.id}`),
);

if (!user.value) {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(messages.userNotFoundError),
  });
}

useHead({
  title: () => formatMessage(messages.pageTitle, { username: user.value?.username ?? "" }),
});

let subscriptions, charges, refreshCharges;
try {
  [{ data: subscriptions }, { data: charges, refresh: refreshCharges }] = await Promise.all([
    useAsyncData(`billing/subscriptions?user_id=${route.params.id}`, () =>
      useBaseFetch(`billing/subscriptions?user_id=${user.value.id}`, {
        internal: true,
      }),
    ),
    useAsyncData(`billing/payments?user_id=${route.params.id}`, () =>
      useBaseFetch(`billing/payments?user_id=${user.value.id}`, {
        internal: true,
      }),
    ),
  ]);
} catch {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(messages.userNotFoundError),
  });
}

const subscriptionCharges = computed(() => {
  return (subscriptions.value ?? []).map((subscription) => {
    return {
      ...subscription,
      charges: (charges.value ?? []).filter((charge) => charge.subscription_id === subscription.id),
      product: products.find((product) =>
        product.prices.some((price) => price.id === subscription.price_id),
      ),
    };
  });
});

const refunding = ref(false);
const refundModal = ref();
const selectedCharge = ref(null);
const refundType = ref("full");
const refundTypes = ref(["full", "partial"]);
const refundAmount = ref(0);
const unprovision = ref(false);

function showRefundModal(charge) {
  selectedCharge.value = charge;
  refundType.value = "full";
  refundAmount.value = 0;
  unprovision.value = false;
  refundModal.value.show();
}

async function refundCharge() {
  refunding.value = true;
  try {
    await useBaseFetch(`billing/charge/${selectedCharge.value.id}/refund`, {
      method: "POST",
      body: JSON.stringify({
        type: refundType.value,
        amount: refundAmount.value,
        unprovision: unprovision.value,
      }),
      internal: true,
    });
    await refreshCharges();
    refundModal.value.hide();
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(messages.refundErrorTitle),
      text: err.data?.description ?? err,
      type: "error",
    });
  }
  refunding.value = false;
}
</script>
