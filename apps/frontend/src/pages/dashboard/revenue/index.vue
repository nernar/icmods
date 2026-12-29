<template>
  <div>
    <section class="universal-card">
      <h2 class="text-2xl">{{ formatMessage(messages.title) }}</h2>
      <div v-if="(userBalance?.available ?? 0) >= minWithdraw">
        <p>
          {{ formatMessage(messages.availableBalancePrefix) }}
          <strong>{{ $formatMoney(userBalance?.available ?? 0) }}</strong>
          {{ formatMessage(messages.availableBalanceMiddle) }}
          <strong>{{ $formatMoney(userBalance?.pending ?? 0) }}</strong>
          {{ formatMessage(messages.balancePendingMiddle) }}
          <nuxt-link class="text-link" to="/legal/cmp-info#pending">{{
            formatMessage(messages.pendingLink)
          }}</nuxt-link
          >.
        </p>
      </div>
      <p v-else>
        {{ formatMessage(messages.belowMinBalancePrefix) }}
        <strong>{{ $formatMoney(userBalance?.available ?? 0) }}</strong
        >{{ formatMessage(messages.belowMinBalanceMiddle, { min: minWithdraw }) }}
        <strong>{{ $formatMoney(userBalance?.pending ?? 0) }}</strong>
        {{ formatMessage(messages.balancePendingMiddle) }}
        <nuxt-link class="text-link" to="/legal/cmp-info#pending">{{
          formatMessage(messages.pendingLink)
        }}</nuxt-link
        >.
      </p>
      <div class="input-group mt-4">
        <nuxt-link
          v-if="(userBalance?.available ?? 0) >= minWithdraw"
          class="iconified-button brand-button"
          to="/dashboard/revenue/withdraw"
        >
          <TransferIcon /> {{ formatMessage(messages.withdrawButton) }}
        </nuxt-link>
        <NuxtLink class="iconified-button" to="/dashboard/revenue/transfers">
          <HistoryIcon /> {{ formatMessage(messages.viewTransferHistory) }}
        </NuxtLink>
      </div>
      <p>
        {{ formatMessage(messages.termsPrefix) }}
        <nuxt-link to="/legal/cmp" class="text-link">{{
          formatMessage(messages.rewardsProgramTerms)
        }}</nuxt-link
        >. {{ formatMessage(messages.moreInfoPrefix) }}
        <nuxt-link to="/legal/cmp-info" class="text-link">{{
          formatMessage(messages.hereLink)
        }}</nuxt-link
        >.
      </p>
    </section>
    <section class="universal-card">
      <h2 class="text-2xl">{{ formatMessage(messages.payoutMethodsTitle) }}</h2>
      <h3>PayPal</h3>
      <template v-if="auth.user.auth_providers.includes('paypal')">
        <p>
          {{
            formatMessage(messages.paypalConnected, {
              country: auth.user.payout_data.paypal_country,
              email: auth.user.payout_data.paypal_address,
            })
          }}
        </p>
        <button class="btn mt-4" @click="removeAuthProvider('paypal')">
          <XIcon /> {{ formatMessage(messages.disconnectAccount) }}
        </button>
      </template>
      <template v-else>
        <p>{{ formatMessage(messages.paypalConnectDescription) }}</p>
        <a class="btn mt-4" :href="`${getAuthUrl('paypal')}&token=${auth.token}`">
          <PayPalIcon />
          {{ formatMessage(messages.signInWithPaypal) }}
        </a>
      </template>
      <h3>Tremendous</h3>
      <p>
        {{ formatMessage(messages.tremendousDescription) }}
        <nuxt-link to="/settings/account" class="text-link">{{
          formatMessage(messages.hereLink)
        }}</nuxt-link
        >.
      </p>
      <h3>Venmo</h3>
      <p>{{ formatMessage(messages.venmoDescription) }}</p>
      <label class="hidden" for="venmo">{{ formatMessage(messages.venmoLabel) }}</label>
      <input
        id="venmo"
        v-model="auth.user.payout_data.venmo_handle"
        class="mt-4"
        type="search"
        name="search"
        placeholder="@example"
        autocomplete="off"
      />
      <button class="btn btn-secondary" @click="updateVenmo">
        <SaveIcon /> {{ formatMessage(messages.saveInformation) }}
      </button>
    </section>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { TransferIcon, HistoryIcon, PayPalIcon, SaveIcon, XIcon } from "@icmods/assets";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  title: {
    id: "dashboard.revenue.title",
    defaultMessage: "Revenue",
  },
  availableBalancePrefix: {
    id: "dashboard.revenue.balance.available-prefix",
    defaultMessage: "You have",
  },
  availableBalanceMiddle: {
    id: "dashboard.revenue.balance.available-middle",
    defaultMessage: "available to withdraw.",
  },
  belowMinBalancePrefix: {
    id: "dashboard.revenue.balance.below-min-prefix",
    defaultMessage: "You have made",
  },
  belowMinBalanceMiddle: {
    id: "dashboard.revenue.balance.below-min-middle",
    defaultMessage: ", which is under the minimum of ${min} to withdraw.",
  },
  balancePendingMiddle: {
    id: "dashboard.revenue.balance.pending-middle",
    defaultMessage: "of your balance is",
  },
  pendingLink: {
    id: "dashboard.revenue.balance.pending-link",
    defaultMessage: "pending",
  },
  withdrawButton: {
    id: "dashboard.revenue.button.withdraw",
    defaultMessage: "Withdraw",
  },
  viewTransferHistory: {
    id: "dashboard.revenue.button.transfer-history",
    defaultMessage: "View transfer history",
  },
  termsPrefix: {
    id: "dashboard.revenue.terms.prefix",
    defaultMessage:
      "By uploading projects to Inner Core Mods and withdrawing money from your account, you agree to the",
  },
  rewardsProgramTerms: {
    id: "dashboard.revenue.terms.rewards-program",
    defaultMessage: "Rewards Program Terms",
  },
  moreInfoPrefix: {
    id: "dashboard.revenue.terms.more-info",
    defaultMessage: "For more information on how the rewards system works, see our information page",
  },
  hereLink: {
    id: "dashboard.revenue.link.here",
    defaultMessage: "here",
  },
  payoutMethodsTitle: {
    id: "dashboard.revenue.payout-methods.title",
    defaultMessage: "Payout methods",
  },
  paypalConnected: {
    id: "dashboard.revenue.paypal.connected",
    defaultMessage: "Your PayPal {country} account is currently connected with email {email}",
  },
  disconnectAccount: {
    id: "dashboard.revenue.paypal.disconnect",
    defaultMessage: "Disconnect account",
  },
  paypalConnectDescription: {
    id: "dashboard.revenue.paypal.connect-description",
    defaultMessage: "Connect your PayPal account to enable withdrawing to your PayPal balance.",
  },
  signInWithPaypal: {
    id: "dashboard.revenue.paypal.sign-in",
    defaultMessage: "Sign in with PayPal",
  },
  tremendousDescription: {
    id: "dashboard.revenue.tremendous.description",
    defaultMessage:
      "Tremendous payments are sent to your Inner Core email. To change/set your Inner Core email, visit",
  },
  venmoDescription: {
    id: "dashboard.revenue.venmo.description",
    defaultMessage: "Enter your Venmo username below to enable withdrawing to your Venmo balance.",
  },
  venmoLabel: {
    id: "dashboard.revenue.venmo.label",
    defaultMessage: "Venmo address",
  },
  saveInformation: {
    id: "dashboard.revenue.button.save-information",
    defaultMessage: "Save information",
  },
  errorTitle: {
    id: "dashboard.revenue.error.title",
    defaultMessage: "An error occurred",
  },
});

const auth = await useAuth();
const minWithdraw = ref(0.01);

const { data: userBalance } = await useAsyncData(`payout/balance`, () =>
  useBaseFetch(`payout/balance`, { apiVersion: 3 }),
);

async function updateVenmo() {
  startLoading();
  try {
    const data = {
      venmo_handle: auth.value.user.payout_data.venmo_handle ?? null,
    };

    await useBaseFetch(`user/${auth.value.user.id}`, {
      method: "PATCH",
      body: data,
      apiVersion: 3,
    });
    await useAuth(auth.value.token);
  } catch (err) {
    const data = useNuxtApp();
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
strong {
  color: var(--color-text-dark);
  font-weight: 500;
}
</style>
