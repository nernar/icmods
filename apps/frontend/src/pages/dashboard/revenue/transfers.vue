<template>
  <div>
    <section class="universal-card payout-history">
      <h2>{{ formatMessage(messages.title) }}</h2>
      <p>{{ formatMessage(messages.description) }}</p>
      <template v-if="sortedPayouts.length > 0">
        <div class="input-group">
          <DropdownSelect
            v-model="selectedYear"
            :options="years"
            :display-name="(x) => (x === 'all' ? formatMessage(messages.allYears) : x)"
            :name="formatMessage(messages.yearFilterName)"
          />
          <DropdownSelect
            v-model="selectedMethod"
            :options="methods"
            :display-name="formatMethodLabel"
            :name="formatMessage(messages.methodFilterName)"
          />
        </div>
        <p>
          {{
            selectedYear !== "all"
              ? selectedMethod !== "all"
                ? formatMessage(messages.transfersTotalYearMethod, {
                    amount: $formatMoney(totalAmount),
                    year: selectedYear,
                    method: selectedMethod,
                  })
                : formatMessage(messages.transfersTotalYear, {
                    amount: $formatMoney(totalAmount),
                    year: selectedYear,
                  })
              : selectedMethod !== "all"
                ? formatMessage(messages.transfersTotalMethod, {
                    amount: $formatMoney(totalAmount),
                    method: selectedMethod,
                  })
                : formatMessage(messages.transfersTotal, { amount: $formatMoney(totalAmount) })
          }}
        </p>
        <MascotMessage
          v-if="filteredPayouts.length === 0"
          mood="clueless"
          :message="formatMessage(messages.emptyFiltered)"
        />
      </template>
      <MascotMessage
        v-else
        mood="clueless"
        :message="formatMessage(messages.emptyState)"
      />
      <div
        v-for="payout in filteredPayouts"
        :key="payout.id"
        class="universal-card recessed payout"
      >
        <div class="platform">
          <PayPalIcon v-if="payout.method === 'paypal'" />
          <TremendousIcon v-else-if="payout.method === 'tremendous'" />
          <VenmoIcon v-else-if="payout.method === 'venmo'" />
          <UnknownIcon v-else />
        </div>
        <div class="payout-info">
          <div>
            <strong>
              {{ formatDateTime(payout.created) }}
            </strong>
          </div>
          <div>
            <span class="amount">{{ $formatMoney(payout.amount) }}</span>
            <template v-if="payout.fee">
              ⋅ {{ formatMessage(messages.feeLabel, { amount: $formatMoney(payout.fee) }) }}
            </template>
          </div>
          <div class="payout-status">
            <span>
              <Badge
                v-if="payout.status === 'success'"
                color="green"
                :type="formatMessage(messages.statusSuccess)"
              />
              <Badge
                v-else-if="payout.status === 'cancelling'"
                color="yellow"
                :type="formatMessage(messages.statusCancelling)"
              />
              <Badge
                v-else-if="payout.status === 'cancelled'"
                color="red"
                :type="formatMessage(messages.statusCancelled)"
              />
              <Badge
                v-else-if="payout.status === 'failed'"
                color="red"
                :type="formatMessage(messages.statusFailed)"
              />
              <Badge
                v-else-if="payout.status === 'in-transit'"
                color="yellow"
                :type="formatMessage(messages.statusInTransit)"
              />
              <Badge v-else :type="payout.status" />
            </span>
            <template v-if="payout.method">
              <span>⋅</span>
              <span>{{ $formatWallet(payout.method) }} ({{ payout.method_address }})</span>
            </template>
          </div>
        </div>
        <div class="input-group">
          <button
            v-if="payout.status === 'in-transit'"
            class="iconified-button raised-button"
            @click="cancelPayout(payout.id)"
          >
            <XIcon /> {{ formatMessage(messages.cancelPayment) }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { XIcon, PayPalIcon, UnknownIcon } from "@icmods/assets";
import { capitalizeString } from "@icmods/utils";
import { Badge, DropdownSelect, MascotMessage, useDateFormat } from "@icmods/ui";
import TremendousIcon from "~/assets/images/external/tremendous.svg?component";
import VenmoIcon from "~/assets/images/external/venmo-small.svg?component";

const vintl = useVIntl();
const { formatMessage } = vintl;
const { formatDateTime } = useDateFormat();

const messages = defineMessages({
  pageTitle: {
    id: "revenue.transfers.page-title",
    defaultMessage: "Transfer history — Inner Core Mods",
  },
  title: {
    id: "revenue.transfers.title",
    defaultMessage: "Transfer history",
  },
  revenueLabel: {
    id: "revenue.transfers.breadcrumb.revenue",
    defaultMessage: "Revenue",
  },
  description: {
    id: "revenue.transfers.description",
    defaultMessage: "All of your withdrawals from your Inner Core Mods balance will be listed here:",
  },
  allYears: {
    id: "revenue.transfers.filter.all-years",
    defaultMessage: "All years",
  },
  yearFilterName: {
    id: "revenue.transfers.filter.year-name",
    defaultMessage: "Year filter",
  },
  anyMethod: {
    id: "revenue.transfers.filter.any-method",
    defaultMessage: "Any method",
  },
  methodFilterName: {
    id: "revenue.transfers.filter.method-name",
    defaultMessage: "Method filter",
  },
  feeLabel: {
    id: "revenue.transfers.label.fee",
    defaultMessage: "Fee {amount}",
  },
  statusSuccess: {
    id: "revenue.transfers.status.success",
    defaultMessage: "Success",
  },
  statusCancelling: {
    id: "revenue.transfers.status.cancelling",
    defaultMessage: "Cancelling",
  },
  statusCancelled: {
    id: "revenue.transfers.status.cancelled",
    defaultMessage: "Cancelled",
  },
  statusFailed: {
    id: "revenue.transfers.status.failed",
    defaultMessage: "Failed",
  },
  statusInTransit: {
    id: "revenue.transfers.status.in-transit",
    defaultMessage: "In transit",
  },
  cancelPayment: {
    id: "revenue.transfers.button.cancel",
    defaultMessage: "Cancel payment",
  },
  errorTitle: {
    id: "revenue.transfers.error.title",
    defaultMessage: "An error occurred",
  },
  transfersTotal: {
    id: "revenue.transfers.total",
    defaultMessage: "You have withdrawn {amount} in total.",
  },
  transfersTotalYear: {
    id: "revenue.transfers.total.year",
    defaultMessage: "You have withdrawn {amount} in {year}.",
  },
  transfersTotalMethod: {
    id: "revenue.transfers.total.method",
    defaultMessage: "You have withdrawn {amount} through {method}.",
  },
  transfersTotalYearMethod: {
    id: "revenue.transfers.total.year_method",
    defaultMessage: "You have withdrawn {amount} in {year} through {method}.",
  },
  emptyState: {
    id: "revenue.transfers.empty",
    defaultMessage: "No transfers yet.",
  },
  emptyFiltered: {
    id: "revenue.transfers.empty-filtered",
    defaultMessage: "No transfers match the selected filters.",
  },
});

function formatMethodLabel(method) {
  if (method === "all") return formatMessage(messages.anyMethod);
  if (method === "paypal") return "PayPal";
  if (method === "venmo") return "Venmo";
  if (method === "tremendous") return "Tremendous";
  return capitalizeString(method);
}

useHead({
  title: () => formatMessage(messages.pageTitle),
});

const data = await useNuxtApp();
const auth = await useAuth();

const { data: payouts, refresh } = await useAsyncData(`payout`, () =>
  useBaseFetch(`payout`, {
    apiVersion: 3,
  }),
);

const sortedPayouts = computed(() =>
  payouts.value.sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime()),
);

const years = computed(() => {
  const values = sortedPayouts.value.map((x) => new Date(x.created).getFullYear());
  return ["all", ...new Set(values)];
});

const selectedYear = ref("all");

const methods = computed(() => {
  const values = sortedPayouts.value.filter((x) => x.method).map((x) => x.method);
  return ["all", ...new Set(values)];
});

const selectedMethod = ref("all");

const filteredPayouts = computed(() =>
  sortedPayouts.value
    .filter((x) => selectedYear.value === "all" || new Date(x.created).getFullYear() === selectedYear.value)
    .filter((x) => selectedMethod.value === "all" || x.method === selectedMethod.value),
);

const totalAmount = computed(() =>
  filteredPayouts.value.reduce((sum, payout) => sum + payout.amount, 0),
);

async function cancelPayout(id) {
  startLoading();
  try {
    await useBaseFetch(`payout/${id}`, {
      method: "DELETE",
      apiVersion: 3,
    });
    await refresh();
    await useAuth(auth.value.token);
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(messages.errorTitle),
      text: err.data.description,
      type: "error",
    });
  }
  stopLoading();
}
</script>
<style lang="scss" scoped>
.payout {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  .platform {
    display: flex;
    padding: 0.75rem;
    background-color: var(--color-raised-bg);
    width: fit-content;
    height: fit-content;
    border-radius: 20rem;

    svg {
      width: 2rem;
      height: 2rem;
    }
  }

  .payout-status {
    display: flex;
    gap: 0.5ch;
  }

  .amount {
    color: var(--color-heading);
    font-weight: 500;
  }

  @media screen and (min-width: 800px) {
    flex-direction: row;
    align-items: center;

    .input-group {
      margin-left: auto;
    }
  }
}
</style>
