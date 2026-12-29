<template>
  <section class="universal-card">
    <Breadcrumbs
      :current-title="formatMessage(messages.title)"
      :link-stack="[{ href: '/dashboard/revenue', label: formatMessage(messages.revenueLabel) }]"
    />

    <h2>{{ formatMessage(messages.title) }}</h2>

    <h3>{{ formatMessage(messages.regionTitle) }}</h3>
    <Multiselect
      id="country-multiselect"
      v-model="country"
      class="country-multiselect"
      :placeholder="formatMessage(messages.selectCountryPlaceholder)"
      track-by="id"
      label="name"
      :options="countries"
      :searchable="true"
      :close-on-select="true"
      :show-labels="false"
      :allow-empty="false"
    />

    <h3>{{ formatMessage(messages.withdrawMethodTitle) }}</h3>

    <div class="iconified-input">
      <label class="hidden" for="search">{{ formatMessage(messages.searchLabel) }}</label>
      <SearchIcon aria-hidden="true" />
      <input
        id="search"
        v-model="search"
        name="search"
        :placeholder="formatMessage(messages.searchOptionsPlaceholder)"
        autocomplete="off"
      />
    </div>
    <div class="withdraw-options-scroll">
      <div class="withdraw-options">
        <button
          v-for="method in (payoutMethods || [])
            .filter((x) => x.name.toLowerCase().includes(search.toLowerCase()))
            .sort((a, b) =>
              a.type !== 'tremendous'
                ? -1
                : a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
            )"
          :key="method.id"
          class="withdraw-option button-base"
          :class="{ selected: selectedMethodId === method.id }"
          @click="() => (selectedMethodId = method.id)"
        >
          <div class="preview" :class="{ 'show-bg': !method.image_url || method.name === 'ACH' }">
            <template v-if="method.image_url && method.name !== 'ACH'">
              <div class="preview-badges">
                <span class="badge">
                  {{
                    getRangeOfMethod(method)
                      .map($formatMoney)
                      .map((i) => i.replace(".00", ""))
                      .join("–")
                  }}
                </span>
              </div>
              <img
                v-if="method.image_url && method.name !== 'ACH'"
                class="preview-img"
                :src="method.image_url"
                :alt="method.name"
              />
            </template>
            <div v-else class="placeholder">
              <template v-if="method.type === 'venmo'">
                <VenmoIcon class="enlarge" />
              </template>
              <template v-else>
                <PayPalIcon v-if="method.type === 'paypal'" />
                <span>{{ method.name }}</span>
              </template>
            </div>
          </div>
          <div class="label">
            <RadioButtonChecked v-if="selectedMethodId === method.id" class="radio" />
            <RadioButtonIcon v-else class="radio" />
            <span>{{ method.name }}</span>
          </div>
        </button>
      </div>
    </div>

    <h3>{{ formatMessage(messages.amountTitle) }}</h3>
    <template v-if="selectedMethod">
    <p>
      {{
        formatMessage(messages.amountDescriptionPrefix)
      }}
      <strong>{{ $formatMoney(userBalance.available) }}</strong>
      {{
        formatMessage(messages.amountDescriptionSuffix, { method: selectedMethod.name })
      }}
    </p>
    <div class="confirmation-input">
      <template v-if="selectedMethod.interval.fixed">
        <Chips
          v-model="amount"
          :items="selectedMethod.interval.fixed.values"
          :format-label="(val) => '$' + val"
        />
      </template>
      <template v-else-if="minWithdrawAmount == maxWithdrawAmount">
        <div>
          <p>
            {{ formatMessage(messages.fixedAmountPrefix) }}
            <strong>{{ $formatMoney(minWithdrawAmount) }}</strong
            >.
          </p>
        </div>
      </template>
      <template v-else>
        <div>
          <p>
            {{ formatMessage(messages.minAmountPrefix) }}
            <strong>{{ $formatMoney(minWithdrawAmount) }}</strong>
            {{ formatMessage(messages.maxAmountMiddle) }}
            <strong>{{ $formatMoney(maxWithdrawAmount) }}</strong
            >.
          </p>
          <input
            id="confirmation"
            v-model="amount"
            type="text"
            pattern="^\d*(\.\d{0,2})?$"
            autocomplete="off"
            :placeholder="formatMessage(messages.amountPlaceholder)"
          />
          <p>
            {{ formatMessage(messages.enteredAmountPrefix) }}
            <strong>{{ $formatMoney(parsedAmount) }}</strong>
            {{ formatMessage(messages.enteredAmountSuffix) }}
          </p>
        </div>
      </template>
    </div>

    <div class="confirm-text">
      <template v-if="knownErrors.length === 0 && amount">
        <Checkbox
          v-if="fees > 0"
          v-model="agreedFees"
          :description="formatMessage(messages.consentToFeeDescription)"
        >
          {{
            formatMessage(messages.consentToFeeText, {
              fees: $formatMoney(fees),
              wallet: $formatWallet(selectedMethod.type),
            })
          }}
        </Checkbox>
        <Checkbox
          v-model="agreedTransfer"
          :description="formatMessage(messages.confirmTransferDescription)"
        >
          <template v-if="selectedMethod.type === 'tremendous'">
            {{ formatMessage(messages.confirmTransferTremendous, { account: withdrawAccount }) }}
          </template>
          <template v-else>
            {{
              formatMessage(messages.confirmTransferOther, {
                wallet: $formatWallet(selectedMethod.type),
                account: withdrawAccount,
              })
            }}
          </template>
        </Checkbox>
        <Checkbox v-model="agreedTerms" class="rewards-checkbox">
          {{ formatMessage(messages.agreeTermsPrefix) }}
          <nuxt-link to="/legal/cmp" class="text-link">{{
            formatMessage(messages.rewardsProgramTerms)
          }}</nuxt-link>
        </Checkbox>
      </template>
      <template v-else>
        <span v-for="(error, index) in knownErrors" :key="index" class="invalid">
          {{ error }}
        </span>
      </template>
    </div>
    </template>
    <div class="button-group">
      <nuxt-link to="/dashboard/revenue" class="iconified-button">
        <XIcon />
        {{ formatMessage(messages.cancelButton) }}
      </nuxt-link>
      <button
        :disabled="
          !selectedMethod ||
          knownErrors.length > 0 ||
          !amount ||
          !agreedTransfer ||
          !agreedTerms ||
          (fees > 0 && !agreedFees)
        "
        class="iconified-button brand-button"
        @click="withdraw"
      >
        <TransferIcon />
        {{ formatMessage(messages.withdrawButton) }}
      </button>
    </div>
  </section>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Multiselect } from "vue-multiselect";
import {
  PayPalIcon,
  SearchIcon,
  RadioButtonIcon,
  RadioButtonChecked,
  XIcon,
  TransferIcon,
} from "@icmods/assets";
import { Chips, Checkbox, Breadcrumbs } from "@icmods/ui";
import { all } from "iso-3166-1";
import VenmoIcon from "~/assets/images/external/venmo.svg?component";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  title: {
    id: "dashboard.withdraw.title",
    defaultMessage: "Withdraw",
  },
  revenueLabel: {
    id: "dashboard.withdraw.breadcrumb.revenue",
    defaultMessage: "Revenue",
  },
  regionTitle: {
    id: "dashboard.withdraw.region.title",
    defaultMessage: "Region",
  },
  selectCountryPlaceholder: {
    id: "dashboard.withdraw.region.placeholder",
    defaultMessage: "Select country...",
  },
  withdrawMethodTitle: {
    id: "dashboard.withdraw.method.title",
    defaultMessage: "Withdraw method",
  },
  searchLabel: {
    id: "dashboard.withdraw.search.label",
    defaultMessage: "Search",
  },
  searchOptionsPlaceholder: {
    id: "dashboard.withdraw.search.placeholder",
    defaultMessage: "Search options...",
  },
  amountTitle: {
    id: "dashboard.withdraw.amount.title",
    defaultMessage: "Amount",
  },
  amountDescriptionPrefix: {
    id: "dashboard.withdraw.amount.description-prefix",
    defaultMessage:
      "You are initiating a transfer of your revenue from Inner Core Creator Monetization Program. How much of your",
  },
  amountDescriptionSuffix: {
    id: "dashboard.withdraw.amount.description-suffix",
    defaultMessage: "balance would you like to transfer to {method}?",
  },
  fixedAmountPrefix: {
    id: "dashboard.withdraw.amount.fixed-prefix",
    defaultMessage: "This method has a fixed transfer amount of",
  },
  minAmountPrefix: {
    id: "dashboard.withdraw.amount.min-prefix",
    defaultMessage: "This method has a minimum transfer amount of",
  },
  maxAmountMiddle: {
    id: "dashboard.withdraw.amount.max-middle",
    defaultMessage: "and a maximum transfer amount of",
  },
  amountPlaceholder: {
    id: "dashboard.withdraw.amount.placeholder",
    defaultMessage: "Amount to transfer...",
  },
  enteredAmountPrefix: {
    id: "dashboard.withdraw.amount.entered-prefix",
    defaultMessage: "You have entered",
  },
  enteredAmountSuffix: {
    id: "dashboard.withdraw.amount.entered-suffix",
    defaultMessage: "to transfer.",
  },
  consentToFeeDescription: {
    id: "dashboard.withdraw.consent.fee.description",
    defaultMessage: "Consent to fee",
  },
  consentToFeeText: {
    id: "dashboard.withdraw.consent.fee.text",
    defaultMessage:
      "I acknowledge that an estimated {fees} will be deducted from the amount I receive to cover {wallet} processing fees.",
  },
  confirmTransferDescription: {
    id: "dashboard.withdraw.consent.transfer.description",
    defaultMessage: "Confirm transfer",
  },
  confirmTransferTremendous: {
    id: "dashboard.withdraw.consent.transfer.tremendous",
    defaultMessage:
      "I confirm that I am initiating a transfer and I will receive further instructions on how to redeem this payment via email to: {account}",
  },
  confirmTransferOther: {
    id: "dashboard.withdraw.consent.transfer.other",
    defaultMessage:
      "I confirm that I am initiating a transfer to the following {wallet} account: {account}",
  },
  agreeTermsPrefix: {
    id: "dashboard.withdraw.consent.terms.prefix",
    defaultMessage: "I agree to the",
  },
  rewardsProgramTerms: {
    id: "dashboard.withdraw.consent.terms.rewards-program",
    defaultMessage: "Rewards Program Terms",
  },
  cancelButton: {
    id: "dashboard.withdraw.button.cancel",
    defaultMessage: "Cancel",
  },
  withdrawButton: {
    id: "dashboard.withdraw.button.withdraw",
    defaultMessage: "Withdraw",
  },
  errorLinkPaypal: {
    id: "dashboard.withdraw.error.link-paypal",
    defaultMessage: "Please link your PayPal account in the dashboard to proceed.",
  },
  errorSetVenmo: {
    id: "dashboard.withdraw.error.set-venmo",
    defaultMessage: "Please set your Venmo handle in the dashboard to proceed.",
  },
  errorSetEmail: {
    id: "dashboard.withdraw.error.set-email",
    defaultMessage: "Please set your email address in your account settings to proceed.",
  },
  errorVerifyEmail: {
    id: "dashboard.withdraw.error.verify-email",
    defaultMessage: "Please verify your email address to proceed.",
  },
  errorInvalidAmount: {
    id: "dashboard.withdraw.error.invalid-amount",
    defaultMessage: "{amount} is not a valid amount",
  },
  errorMaxAmount: {
    id: "dashboard.withdraw.error.max-amount",
    defaultMessage: "The amount must be no more than {amount}",
  },
  errorMinAmount: {
    id: "dashboard.withdraw.error.min-amount",
    defaultMessage: "The amount must be at least {amount}",
  },
  successTitle: {
    id: "dashboard.withdraw.success.title",
    defaultMessage: "Withdrawal complete",
  },
  successTremendousText: {
    id: "dashboard.withdraw.success.tremendous",
    defaultMessage:
      "An email has been sent to your account with further instructions on how to redeem your payout!",
  },
  successOtherText: {
    id: "dashboard.withdraw.success.other",
    defaultMessage: "Payment has been sent to your {wallet} account!",
  },
  errorTitle: {
    id: "dashboard.withdraw.error.title",
    defaultMessage: "An error occurred",
  },
});

const auth = await useAuth();
const data = useNuxtApp();

const countries = computed(() =>
  all().map((x) => ({
    id: x.alpha2,
    name: x.alpha2 === "TW" ? "Taiwan" : x.country,
  })),
);
const search = ref("");

const amount = ref("");
const country = ref(
  countries.value.find((x) => x.id === (auth.value.user.payout_data.paypal_region ?? "US")),
);

const [{ data: userBalance }, { data: payoutMethods, refresh: refreshPayoutMethods }] =
  await Promise.all([
    useAsyncData(`payout/balance`, () => useBaseFetch(`payout/balance`, { apiVersion: 3 })),
    useAsyncData(`payout/methods?country=${country.value.id}`, () =>
      useBaseFetch(`payout/methods?country=${country.value.id}`, { apiVersion: 3 }),
    ),
  ]);

const selectedMethodId = ref(payoutMethods.value?.[0]?.id ?? null);
const selectedMethod = computed(() =>
  payoutMethods.value?.find((x) => x.id === selectedMethodId.value) ?? null,
);

const parsedAmount = computed(() => {
  const regex = /^\$?(\d*(\.\d{2})?)$/gm;
  const matches = regex.exec(amount.value);
  return matches && matches[1] ? parseFloat(matches[1]) : 0.0;
});
const fees = computed(() => {
  if (!selectedMethod.value?.fee) {
    return 0;
  }
  return Math.min(
    Math.max(
      selectedMethod.value.fee.min,
      selectedMethod.value.fee.percentage * parsedAmount.value,
    ),
    selectedMethod.value.fee.max ?? Number.MAX_VALUE,
  );
});

const getIntervalRange = (intervalType) => {
  if (!intervalType) {
    return [];
  }

  const { min, max, values } = intervalType;
  if (values) {
    const first = values[0];
    const last = values.slice(-1)[0];
    return first === last ? [first] : [first, last];
  }

  return min === max ? [min] : [min, max];
};

const getRangeOfMethod = (method) => {
  return getIntervalRange(method.interval?.fixed || method.interval?.standard);
};

const maxWithdrawAmount = computed(() => {
  const interval = selectedMethod.value?.interval;
  return interval?.standard ? interval.standard.max : interval?.fixed?.values.slice(-1)[0] ?? 0;
});

const minWithdrawAmount = computed(() => {
  const interval = selectedMethod.value?.interval;
  return interval?.standard ? interval.standard.min : interval?.fixed?.values?.[0] ?? fees.value;
});

const withdrawAccount = computed(() => {
  if (!selectedMethod.value) {
    return "";
  }
  if (selectedMethod.value.type === "paypal") {
    return auth.value.user.payout_data.paypal_address;
  } else if (selectedMethod.value.type === "venmo") {
    return auth.value.user.payout_data.venmo_handle;
  } else {
    return auth.value.user.email;
  }
});
const knownErrors = computed(() => {
  const errors = [];
  if (!selectedMethod.value) {
    return errors;
  }
  if (selectedMethod.value.type === "paypal" && !auth.value.user.payout_data.paypal_address) {
    errors.push(formatMessage(messages.errorLinkPaypal));
  }
  if (selectedMethod.value.type === "venmo" && !auth.value.user.payout_data.venmo_handle) {
    errors.push(formatMessage(messages.errorSetVenmo));
  }
  if (selectedMethod.value.type === "tremendous") {
    if (!auth.value.user.email) {
      errors.push(formatMessage(messages.errorSetEmail));
    }
    if (!auth.value.user.email_verified) {
      errors.push(formatMessage(messages.errorVerifyEmail));
    }
  }

  if (!parsedAmount.value && amount.value.length > 0) {
    errors.push(formatMessage(messages.errorInvalidAmount, { amount: amount.value }));
  } else if (
    parsedAmount.value > userBalance.value.available ||
    parsedAmount.value > maxWithdrawAmount.value
  ) {
    const maxAmount = Math.min(userBalance.value.available, maxWithdrawAmount.value);
    errors.push(
      formatMessage(messages.errorMaxAmount, { amount: data.$formatMoney(maxAmount) }),
    );
  } else if (parsedAmount.value <= fees.value || parsedAmount.value < minWithdrawAmount.value) {
    const minAmount = Math.max(fees.value + 0.01, minWithdrawAmount.value);
    errors.push(
      formatMessage(messages.errorMinAmount, { amount: data.$formatMoney(minAmount) }),
    );
  }

  return errors;
});

const agreedTransfer = ref(false);
const agreedFees = ref(false);
const agreedTerms = ref(false);

watch(country, async () => {
  await refreshPayoutMethods();
  if (payoutMethods.value && payoutMethods.value[0]) {
    selectedMethodId.value = payoutMethods.value[0].id;
  }
});

watch(selectedMethod, () => {
  if (selectedMethod.value.interval?.fixed) {
    amount.value = selectedMethod.value.interval.fixed.values[0];
  }
  if (maxWithdrawAmount.value === minWithdrawAmount.value) {
    amount.value = maxWithdrawAmount.value;
  }
  agreedTransfer.value = false;
  agreedFees.value = false;
  agreedTerms.value = false;
});

async function withdraw() {
  startLoading();
  try {
    const auth = await useAuth();

    await useBaseFetch(`payout`, {
      method: "POST",
      body: {
        amount: parsedAmount.value,
        method: selectedMethod.value.type,
        method_id: selectedMethod.value.id,
      },
      apiVersion: 3,
    });
    await useAuth(auth.value.token);
    await navigateTo("/dashboard/revenue");
    data.$notify({
      group: "main",
      title: formatMessage(messages.successTitle),
      text:
        selectedMethod.value.type === "tremendous"
          ? formatMessage(messages.successTremendousText)
          : formatMessage(messages.successOtherText, {
              wallet: data.$formatWallet(selectedMethod.value.type),
            }),
      type: "success",
    });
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
.withdraw-options-scroll {
  max-height: 460px;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: var(--gap-md);
    border: 3px solid var(--color-bg);
  }

  &::-webkit-scrollbar-track {
    background: var(--color-bg);
    border: 3px solid var(--color-bg);
  }

  &::-webkit-scrollbar-thumb {
    background-color: var(--color-raised-bg);
    border-radius: var(--radius-lg);
    border: 3px solid var(--color-bg);
  }
}

.withdraw-options {
  display: grid;
  grid-template-columns: repeat(1, 1fr);
  gap: var(--gap-lg);
  padding-right: 0.5rem;

  @media screen and (min-width: 300px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media screen and (min-width: 600px) {
    grid-template-columns: repeat(3, 1fr);
  }
}

.withdraw-option {
  width: 100%;
  border-radius: var(--radius-md);
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-divider);
  background-color: var(--color-button-bg);
  color: var(--color-text);

  &.selected {
    color: var(--color-contrast);

    .label svg {
      color: var(--color-brand);
    }
  }

  .preview {
    display: flex;
    justify-content: center;
    aspect-ratio: 30 / 19;
    position: relative;

    .preview-badges {
      // These will float over the image in the bottom right corner
      position: absolute;
      bottom: 0;
      right: 0;
      padding: var(--gap-sm) var(--gap-xs);

      .badge {
        background-color: var(--color-button-bg);
        border-radius: var(--radius-xs);
        padding: var(--gap-xs) var(--gap-sm);
        font-size: var(--font-size-xs);
      }
    }

    &.show-bg {
      background-color: var(--color-bg);
    }

    img {
      -webkit-user-drag: none;
      -khtml-user-drag: none;
      -moz-user-drag: none;
      -o-user-drag: none;
      user-drag: none;
      user-select: none;
      width: 100%;
      height: auto;
      object-fit: cover;
    }

    .placeholder {
      display: flex;
      align-items: center;
      gap: var(--gap-xs);

      svg {
        width: 2rem;
        height: auto;
      }

      span {
        font-weight: var(--font-weight-bold);
        font-size: 2rem;
        font-style: italic;
      }

      .enlarge {
        width: auto;
        height: 1.5rem;
      }
    }
  }

  .label {
    display: flex;
    align-items: center;
    padding: var(--gap-md) var(--gap-lg);

    svg {
      min-height: 1rem;
      min-width: 1rem;
      margin-right: 0.5rem;
    }

    span {
      text-overflow: ellipsis;
      overflow: hidden;
      white-space: nowrap;
    }
  }
}

.invalid {
  color: var(--color-red);
}

.confirm-text {
  margin: var(--spacing-card-md) 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);
}

.iconified-input {
  margin-bottom: var(--spacing-card-md);
}

.country-multiselect,
.iconified-input {
  max-width: 16rem;
}

.rewards-checkbox {
  a {
    margin-left: 0.5ch;
  }
}
</style>
