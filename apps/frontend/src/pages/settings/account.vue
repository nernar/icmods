<template>
  <div>
    <ModalConfirm
      ref="modal_confirm"
      :title="formatMessage(deleteAccountModalMessages.title)"
      :description="formatMessage(deleteAccountModalMessages.description)"
      :proceed-label="formatMessage(deleteAccountModalMessages.proceedLabel)"
      :confirmation-text="auth.user.username"
      :has-to-type="true"
      @proceed="deleteAccount"
    />
    <Modal
      ref="changeEmailModal"
      :header="
        auth.user.email
          ? formatMessage(emailMessages.changeEmail)
          : formatMessage(emailMessages.addEmail)
      "
    >
      <div class="universal-modal">
        <p>{{ formatMessage(emailMessages.modalDescription) }}</p>
        <label for="email-input">
          <span class="label__title">{{ formatMessage(emailMessages.addressLabel) }}</span>
        </label>
        <input
          id="email-input"
          v-model="email"
          maxlength="2048"
          type="email"
          :placeholder="formatMessage(emailMessages.addressPlaceholder)"
          @keyup.enter="saveEmail()"
        />
        <div class="input-group push-right">
          <button class="iconified-button" @click="$refs.changeEmailModal.hide()">
            <XIcon />
            {{ formatMessage(commonMessages.cancelButton) }}
          </button>
          <button
            type="button"
            class="iconified-button brand-button"
            :disabled="!email"
            @click="saveEmail()"
          >
            <SaveIcon />
            {{ formatMessage(emailMessages.saveEmail) }}
          </button>
        </div>
      </div>
    </Modal>
    <Modal
      ref="managePasswordModal"
      :header="
        removePasswordMode
          ? formatMessage(passwordMessages.removePassword)
          : auth.user.has_password
            ? formatMessage(passwordMessages.changePassword)
            : formatMessage(passwordMessages.addPassword)
      "
    >
      <div class="universal-modal">
        <ul
          v-if="newPassword !== confirmNewPassword && confirmNewPassword.length > 0"
          class="known-errors"
        >
          <li>{{ formatMessage(passwordMessages.mismatchError) }}</li>
        </ul>
        <label v-if="removePasswordMode" for="old-password">
          <span class="label__title">{{ formatMessage(passwordMessages.confirmLabel) }}</span>
          <span class="label__description">
            {{ formatMessage(passwordMessages.confirmDescription) }}
          </span>
        </label>
        <label v-else-if="auth.user.has_password" for="old-password">
          <span class="label__title">{{ formatMessage(passwordMessages.oldLabel) }}</span>
        </label>
        <input
          v-if="auth.user.has_password"
          id="old-password"
          v-model="oldPassword"
          maxlength="2048"
          type="password"
          autocomplete="current-password"
          :placeholder="
            removePasswordMode
              ? formatMessage(passwordMessages.confirmLabel)
              : formatMessage(passwordMessages.oldLabel)
          "
        />
        <template v-if="!removePasswordMode">
          <label for="new-password">
            <span class="label__title">{{ formatMessage(passwordMessages.newLabel) }}</span>
          </label>
          <input
            id="new-password"
            v-model="newPassword"
            maxlength="2048"
            type="password"
            autocomplete="new-password"
            :placeholder="formatMessage(passwordMessages.newLabel)"
          />
          <label for="confirm-new-password">
            <span class="label__title">{{ formatMessage(passwordMessages.confirmNewLabel) }}</span>
          </label>
          <input
            id="confirm-new-password"
            v-model="confirmNewPassword"
            maxlength="2048"
            type="password"
            autocomplete="new-password"
            :placeholder="formatMessage(passwordMessages.confirmNewLabel)"
          />
        </template>
        <p></p>
        <div class="input-group push-right">
          <button class="iconified-button" @click="$refs.managePasswordModal.hide()">
            <XIcon />
            {{ formatMessage(commonMessages.cancelButton) }}
          </button>
          <template v-if="removePasswordMode">
            <button
              type="button"
              class="iconified-button danger-button"
              :disabled="!oldPassword"
              @click="savePassword"
            >
              <TrashIcon />
              {{ formatMessage(passwordMessages.removePassword) }}
            </button>
          </template>
          <template v-else>
            <button
              v-if="auth.user.has_password && auth.user.auth_providers.length > 0"
              type="button"
              class="iconified-button danger-button"
              @click="removePasswordMode = true"
            >
              <TrashIcon />
              {{ formatMessage(passwordMessages.removePassword) }}
            </button>
            <button
              type="button"
              class="iconified-button brand-button"
              :disabled="
                newPassword.length == 0 ||
                (auth.user.has_password && oldPassword.length == 0) ||
                newPassword !== confirmNewPassword
              "
              @click="savePassword"
            >
              <SaveIcon />
              {{ formatMessage(passwordMessages.savePassword) }}
            </button>
          </template>
        </div>
      </div>
    </Modal>
    <Modal
      ref="manageTwoFactorModal"
      :header="
        auth.user.has_totp && twoFactorStep === 0
          ? formatMessage(twoFactorMessages.removeHeader)
          : formatMessage(twoFactorMessages.setupHeader)
      "
    >
      <div class="universal-modal">
        <template v-if="auth.user.has_totp && twoFactorStep === 0">
          <label for="two-factor-code">
            <span class="label__title">{{ formatMessage(twoFactorMessages.enterCodeLabel) }}</span>
            <span class="label__description">
              {{ formatMessage(twoFactorMessages.enterCodeDescription) }}
            </span>
          </label>
          <input
            id="two-factor-code"
            v-model="twoFactorCode"
            maxlength="11"
            type="text"
            :placeholder="formatMessage(twoFactorMessages.codePlaceholder)"
            @keyup.enter="removeTwoFactor()"
          />
          <p v-if="twoFactorIncorrect" class="known-errors">
            {{ formatMessage(twoFactorMessages.incorrectCode) }}
          </p>
          <div class="input-group push-right">
            <button class="iconified-button" @click="$refs.manageTwoFactorModal.hide()">
              <XIcon />
              {{ formatMessage(commonMessages.cancelButton) }}
            </button>
            <button class="iconified-button danger-button" @click="removeTwoFactor">
              <TrashIcon />
              {{ formatMessage(twoFactorMessages.removeButton) }}
            </button>
          </div>
        </template>
        <template v-else>
          <template v-if="twoFactorStep === 0">
            <p>
              {{ formatMessage(twoFactorMessages.setupIntro) }}
              <br /><br />
              <IntlFormatted :message-id="twoFactorMessages.setupScan">
                <template #authy-link="{ children }">
                  <a href="https://authy.com/">
                    <component :is="() => children" />
                  </a>
                </template>
                <template #ms-auth-link="{ children }">
                  <a href="https://www.microsoft.com/en-us/security/mobile-authenticator-app">
                    <component :is="() => children" />
                  </a>
                </template>
              </IntlFormatted>
            </p>
            <qrcode-vue
              v-if="twoFactorSecret"
              :value="`otpauth://totp/${encodeURIComponent(
                auth.user.email,
              )}?secret=${twoFactorSecret}&issuer=icmods`"
              :size="250"
              :margin="2"
              level="H"
            />
            <p>
              {{ formatMessage(twoFactorMessages.manualSecret) }}
              <strong>{{ twoFactorSecret }}</strong>
            </p>
          </template>
          <template v-if="twoFactorStep === 1">
            <label for="verify-code">
              <span class="label__title">{{ formatMessage(twoFactorMessages.verifyCodeLabel) }}</span>
              <span class="label__description">
                {{ formatMessage(twoFactorMessages.verifyCodeDescription) }}
              </span>
            </label>
            <input
              id="verify-code"
              v-model="twoFactorCode"
              maxlength="6"
              type="text"
              autocomplete="one-time-code"
              :placeholder="formatMessage(twoFactorMessages.codePlaceholder)"
              @keyup.enter="verifyTwoFactorCode()"
            />
            <p v-if="twoFactorIncorrect" class="known-errors">
              {{ formatMessage(twoFactorMessages.incorrectCode) }}
            </p>
          </template>
          <template v-if="twoFactorStep === 2">
            <p>
              {{ formatMessage(twoFactorMessages.backupCodesDescription) }}
            </p>
            <p>{{ formatMessage(twoFactorMessages.backupCodesOnce) }}</p>
            <ul>
              <li v-for="code in backupCodes" :key="code">{{ code }}</li>
            </ul>
          </template>
          <div class="input-group push-right">
            <button v-if="twoFactorStep === 1" class="iconified-button" @click="twoFactorStep = 0">
              <LeftArrowIcon />
              {{ formatMessage(twoFactorMessages.backButton) }}
            </button>
            <button
              v-if="twoFactorStep !== 2"
              class="iconified-button"
              @click="$refs.manageTwoFactorModal.hide()"
            >
              <XIcon />
              {{ formatMessage(commonMessages.cancelButton) }}
            </button>
            <button
              v-if="twoFactorStep <= 1"
              class="iconified-button brand-button"
              @click="twoFactorStep === 1 ? verifyTwoFactorCode() : (twoFactorStep = 1)"
            >
              <RightArrowIcon />
              {{ formatMessage(commonMessages.continueButton) }}
            </button>
            <button
              v-if="twoFactorStep === 2"
              class="iconified-button brand-button"
              @click="$refs.manageTwoFactorModal.hide()"
            >
              <CheckIcon />
              {{ formatMessage(twoFactorMessages.completeSetupButton) }}
            </button>
          </div>
        </template>
      </div>
    </Modal>
    <Modal ref="manageProvidersModal" :header="formatMessage(providersMessages.modalHeader)">
      <div class="universal-modal">
        <div class="table">
          <div class="table-head table-row">
            <div class="table-text table-cell">{{ formatMessage(providersMessages.providerCol) }}</div>
            <div class="table-text table-cell">{{ formatMessage(providersMessages.actionsCol) }}</div>
          </div>
          <div v-for="provider in authProviders" :key="provider.id" class="table-row">
            <div class="table-text table-cell">
              <span><component :is="provider.icon" /> {{ provider.display }}</span>
            </div>
            <div class="table-text manage table-cell">
              <button
                v-if="auth.user.auth_providers.includes(provider.id)"
                class="btn"
                @click="removeAuthProvider(provider.id)"
              >
                <TrashIcon /> {{ formatMessage(providersMessages.removeButton) }}
              </button>
              <a
                v-else
                class="btn"
                :href="`${getAuthUrl(provider.id, '/settings/account')}&token=${auth.token}`"
              >
                <ExternalIcon /> {{ formatMessage(providersMessages.addButton) }}
              </a>
            </div>
          </div>
        </div>
        <p></p>
        <div class="input-group push-right">
          <button class="iconified-button" @click="$refs.manageProvidersModal.hide()">
            <XIcon />
            {{ formatMessage(providersMessages.closeButton) }}
          </button>
        </div>
      </div>
    </Modal>
    <section class="universal-card">
      <h2 class="text-2xl">{{ formatMessage(messages.securityTitle) }}</h2>

      <div class="adjacent-input">
        <label for="theme-selector">
          <span class="label__title">{{ formatMessage(emailMessages.label) }}</span>
          <span class="label__description">{{ formatMessage(emailMessages.description) }}</span>
        </label>
        <div>
          <button class="iconified-button" @click="$refs.changeEmailModal.show()">
            <template v-if="auth.user.email">
              <EditIcon />
              {{ formatMessage(emailMessages.changeEmail) }}
            </template>
            <template v-else>
              <PlusIcon />
              {{ formatMessage(emailMessages.addEmail) }}
            </template>
          </button>
        </div>
      </div>
      <div class="adjacent-input">
        <label for="theme-selector">
          <span class="label__title">{{ formatMessage(commonMessages.passwordLabel) }}</span>
          <span v-if="auth.user.has_password" class="label__description">
            <template v-if="auth.user.auth_providers.length > 0">
              {{ formatMessage(passwordMessages.changeOrRemoveDescription) }}
            </template>
            <template v-else>
              {{ formatMessage(passwordMessages.changeDescription) }}
            </template>
          </span>
          <span v-else class="label__description">
            {{ formatMessage(passwordMessages.setDescription) }}
          </span>
        </label>
        <div>
          <button
            class="iconified-button"
            @click="
              () => {
                oldPassword = '';
                newPassword = '';
                confirmNewPassword = '';
                removePasswordMode = false;
                $refs.managePasswordModal.show();
              }
            "
          >
            <KeyIcon />
            <template v-if="auth.user.has_password">
              {{ formatMessage(passwordMessages.changePassword) }}
            </template>
            <template v-else> {{ formatMessage(passwordMessages.addPassword) }} </template>
          </button>
        </div>
      </div>
      <div class="adjacent-input">
        <label for="theme-selector">
          <span class="label__title">{{ formatMessage(twoFactorMessages.label) }}</span>
          <span class="label__description">
            {{ formatMessage(twoFactorMessages.description) }}
          </span>
        </label>
        <div>
          <button class="iconified-button" @click="showTwoFactorModal">
            <template v-if="auth.user.has_totp">
              <TrashIcon /> {{ formatMessage(twoFactorMessages.removeButton) }}
            </template>
            <template v-else>
              <PlusIcon /> {{ formatMessage(twoFactorMessages.setupButton) }}
            </template>
          </button>
        </div>
      </div>
      <div class="adjacent-input">
        <label for="theme-selector">
          <span class="label__title">{{ formatMessage(providersMessages.label) }}</span>
          <span class="label__description">
            {{ formatMessage(providersMessages.description) }}
          </span>
        </label>
        <div>
          <button class="iconified-button" @click="$refs.manageProvidersModal.show()">
            <SettingsIcon /> {{ formatMessage(providersMessages.manageButton) }}
          </button>
        </div>
      </div>
    </section>

    <section id="data-export" class="universal-card">
      <h2>{{ formatMessage(dataExportMessages.title) }}</h2>
      <p>
        {{ formatMessage(dataExportMessages.description) }}
      </p>
      <a v-if="generated" class="iconified-button" :href="generated" download="export.json">
        <DownloadIcon />
        {{ formatMessage(dataExportMessages.downloadButton) }}
      </a>
      <button v-else class="iconified-button" :disabled="generatingExport" @click="exportData">
        <template v-if="generatingExport">
          <UpdatedIcon /> {{ formatMessage(dataExportMessages.generatingButton) }}
        </template>
        <template v-else>
          <UpdatedIcon /> {{ formatMessage(dataExportMessages.generateButton) }}
        </template>
      </button>
    </section>

    <section id="delete-account" class="universal-card">
      <h2>{{ formatMessage(deleteAccountMessages.title) }}</h2>
      <p>
        {{ formatMessage(deleteAccountMessages.description) }}
      </p>
      <button
        type="button"
        class="iconified-button danger-button"
        @click="$refs.modal_confirm.show()"
      >
        <TrashIcon />
        {{ formatMessage(deleteAccountMessages.button) }}
      </button>
    </section>
  </div>
</template>

<script setup>
import {
  CheckIcon,
  EditIcon,
  ExternalIcon,
  LeftArrowIcon,
  PlusIcon,
  RightArrowIcon,
  SaveIcon,
  SettingsIcon,
  TrashIcon,
  UpdatedIcon,
  XIcon,
  DownloadIcon,
} from "@icmods/assets";
import { commonMessages } from "@icmods/ui";
import QrcodeVue from "qrcode.vue";
import GitHubIcon from "assets/icons/auth/sso-github.svg";
import MicrosoftIcon from "assets/icons/auth/sso-microsoft.svg";
import GoogleIcon from "assets/icons/auth/sso-google.svg";
import SteamIcon from "assets/icons/auth/sso-steam.svg";
import DiscordIcon from "assets/icons/auth/sso-discord.svg";
import KeyIcon from "assets/icons/auth/key.svg";
import GitLabIcon from "assets/icons/auth/sso-gitlab.svg";
import ModalConfirm from "~/components/ui/ModalConfirm.vue";
import Modal from "~/components/ui/Modal.vue";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  pageTitle: {
    id: "settings.account.page-title",
    defaultMessage: "Account settings",
  },
  securityTitle: {
    id: "settings.account.security.title",
    defaultMessage: "Account security",
  },
});

const emailMessages = defineMessages({
  label: {
    id: "settings.account.email.label",
    defaultMessage: "Email",
  },
  description: {
    id: "settings.account.email.description",
    defaultMessage: "Changes the email associated with your account.",
  },
  modalDescription: {
    id: "settings.account.email.modal.description",
    defaultMessage: "Your account information is not displayed publicly.",
  },
  addressLabel: {
    id: "settings.account.email.modal.address.label",
    defaultMessage: "Email address",
  },
  addressPlaceholder: {
    id: "settings.account.email.modal.address.placeholder",
    defaultMessage: "Enter your email address...",
  },
  changeEmail: {
    id: "settings.account.email.action.change",
    defaultMessage: "Change email",
  },
  addEmail: {
    id: "settings.account.email.action.add",
    defaultMessage: "Add email",
  },
  saveEmail: {
    id: "settings.account.email.action.save",
    defaultMessage: "Save email",
  },
});

const passwordMessages = defineMessages({
  changeOrRemoveDescription: {
    id: "settings.account.password.description.change-or-remove",
    defaultMessage: "Change or remove the password used to login to your account.",
  },
  changeDescription: {
    id: "settings.account.password.description.change",
    defaultMessage: "Change the password used to login to your account.",
  },
  setDescription: {
    id: "settings.account.password.description.set",
    defaultMessage: "Set a permanent password to login to your account.",
  },
  changePassword: {
    id: "settings.account.password.action.change",
    defaultMessage: "Change password",
  },
  addPassword: {
    id: "settings.account.password.action.add",
    defaultMessage: "Add password",
  },
  removePassword: {
    id: "settings.account.password.action.remove",
    defaultMessage: "Remove password",
  },
  savePassword: {
    id: "settings.account.password.action.save",
    defaultMessage: "Save password",
  },
  mismatchError: {
    id: "settings.account.password.error.mismatch",
    defaultMessage: "Input passwords do not match!",
  },
  confirmLabel: {
    id: "settings.account.password.confirm.label",
    defaultMessage: "Confirm password",
  },
  confirmDescription: {
    id: "settings.account.password.confirm.description",
    defaultMessage: "Please enter your password to proceed.",
  },
  oldLabel: {
    id: "settings.account.password.old.label",
    defaultMessage: "Old password",
  },
  newLabel: {
    id: "settings.account.password.new.label",
    defaultMessage: "New password",
  },
  confirmNewLabel: {
    id: "settings.account.password.confirm-new.label",
    defaultMessage: "Confirm new password",
  },
});

const twoFactorMessages = defineMessages({
  label: {
    id: "settings.account.2fa.label",
    defaultMessage: "Two-factor authentication",
  },
  description: {
    id: "settings.account.2fa.description",
    defaultMessage: "Add an additional layer of security to your account during login.",
  },
  removeHeader: {
    id: "settings.account.2fa.modal.remove.header",
    defaultMessage: "Remove two-factor authentication",
  },
  setupHeader: {
    id: "settings.account.2fa.modal.setup.header",
    defaultMessage: "Setup two-factor authentication",
  },
  enterCodeLabel: {
    id: "settings.account.2fa.enter-code.label",
    defaultMessage: "Enter two-factor code",
  },
  enterCodeDescription: {
    id: "settings.account.2fa.enter-code.description",
    defaultMessage: "Please enter a two-factor code to proceed.",
  },
  codePlaceholder: {
    id: "settings.account.2fa.code.placeholder",
    defaultMessage: "Enter code...",
  },
  incorrectCode: {
    id: "settings.account.2fa.error.incorrect-code",
    defaultMessage: "The code entered is incorrect!",
  },
  removeButton: {
    id: "settings.account.2fa.action.remove",
    defaultMessage: "Remove 2FA",
  },
  setupButton: {
    id: "settings.account.2fa.action.setup",
    defaultMessage: "Setup 2FA",
  },
  setupIntro: {
    id: "settings.account.2fa.setup.intro",
    defaultMessage:
      "Two-factor authentication keeps your account secure by requiring access to a second device in order to sign in.",
  },
  setupScan: {
    id: "settings.account.2fa.setup.scan",
    defaultMessage:
      "Scan the QR code with <authy-link>Authy</authy-link>, <ms-auth-link>Microsoft Authenticator</ms-auth-link>, or any other 2FA app to begin.",
  },
  manualSecret: {
    id: "settings.account.2fa.setup.manual-secret",
    defaultMessage: "If the QR code does not scan, you can manually enter the secret:",
  },
  verifyCodeLabel: {
    id: "settings.account.2fa.verify-code.label",
    defaultMessage: "Verify code",
  },
  verifyCodeDescription: {
    id: "settings.account.2fa.verify-code.description",
    defaultMessage: "Enter the one-time code from authenticator to verify access.",
  },
  backupCodesDescription: {
    id: "settings.account.2fa.backup-codes.description",
    defaultMessage:
      "Download and save these back-up codes in a safe place. You can use these in-place of a 2FA code if you ever lose access to your device! You should protect these codes like your password.",
  },
  backupCodesOnce: {
    id: "settings.account.2fa.backup-codes.once",
    defaultMessage: "Backup codes can only be used once.",
  },
  backButton: {
    id: "settings.account.2fa.action.back",
    defaultMessage: "Back",
  },
  completeSetupButton: {
    id: "settings.account.2fa.action.complete-setup",
    defaultMessage: "Complete setup",
  },
});

const providersMessages = defineMessages({
  modalHeader: {
    id: "settings.account.providers.modal.header",
    defaultMessage: "Authentication providers",
  },
  label: {
    id: "settings.account.providers.label",
    defaultMessage: "Manage authentication providers",
  },
  description: {
    id: "settings.account.providers.description",
    defaultMessage:
      "Add or remove sign-on methods from your account, including GitHub, GitLab, Microsoft, Discord, Steam, and Google.",
  },
  manageButton: {
    id: "settings.account.providers.action.manage",
    defaultMessage: "Manage providers",
  },
  providerCol: {
    id: "settings.account.providers.table.provider",
    defaultMessage: "Provider",
  },
  actionsCol: {
    id: "settings.account.providers.table.actions",
    defaultMessage: "Actions",
  },
  removeButton: {
    id: "settings.account.providers.action.remove",
    defaultMessage: "Remove",
  },
  addButton: {
    id: "settings.account.providers.action.add",
    defaultMessage: "Add",
  },
  closeButton: {
    id: "settings.account.providers.action.close",
    defaultMessage: "Close",
  },
});

const dataExportMessages = defineMessages({
  title: {
    id: "settings.account.data-export.title",
    defaultMessage: "Data export",
  },
  description: {
    id: "settings.account.data-export.description",
    defaultMessage:
      "Request a copy of all your personal data you have uploaded to Inner Core Mods. This may take several minutes to complete.",
  },
  downloadButton: {
    id: "settings.account.data-export.action.download",
    defaultMessage: "Download export",
  },
  generatingButton: {
    id: "settings.account.data-export.action.generating",
    defaultMessage: "Generating export...",
  },
  generateButton: {
    id: "settings.account.data-export.action.generate",
    defaultMessage: "Generate export",
  },
});

const deleteAccountMessages = defineMessages({
  title: {
    id: "settings.account.delete.title",
    defaultMessage: "Delete account",
  },
  description: {
    id: "settings.account.delete.description",
    defaultMessage:
      "Once you delete your account, there is no going back. Deleting your account will remove all attached data, excluding projects, from our servers.",
  },
  button: {
    id: "settings.account.delete.action",
    defaultMessage: "Delete account",
  },
});

const deleteAccountModalMessages = defineMessages({
  title: {
    id: "settings.account.delete.modal.title",
    defaultMessage: "Are you sure you want to delete your account?",
  },
  description: {
    id: "settings.account.delete.modal.description",
    defaultMessage:
      "This will **immediately delete all of your user data and follows**. This will not delete your projects. Deleting your account cannot be reversed.\n\nIf you need help with your account, get support on the [Inner Core Discord](https://discord.gg/UbmjP8zeFz).",
  },
  proceedLabel: {
    id: "settings.account.delete.modal.action",
    defaultMessage: "Delete this account",
  },
});

useHead({
  title: () => `${formatMessage(messages.pageTitle)} — Inner Core Mods`,
});

definePageMeta({
  middleware: "auth",
});

const data = useNuxtApp();
const auth = await useAuth();

const changeEmailModal = ref();
const email = ref(auth.value.user.email);
async function saveEmail() {
  if (!email.value) {
    return;
  }

  startLoading();
  try {
    await useBaseFetch(`auth/email`, {
      method: "PATCH",
      body: {
        email: email.value,
      },
    });
    changeEmailModal.value.hide();
    await useAuth(auth.value.token);
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data.description,
      type: "error",
    });
  }
  stopLoading();
}

const managePasswordModal = ref();
const removePasswordMode = ref(false);
const oldPassword = ref("");
const newPassword = ref("");
const confirmNewPassword = ref("");
async function savePassword() {
  if (newPassword.value !== confirmNewPassword.value) {
    return;
  }

  startLoading();
  try {
    await useBaseFetch(`auth/password`, {
      method: "PATCH",
      body: {
        old_password: auth.value.user.has_password ? oldPassword.value : null,
        new_password: removePasswordMode.value ? null : newPassword.value,
      },
    });
    managePasswordModal.value.hide();
    await useAuth(auth.value.token);
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data.description,
      type: "error",
    });
  }
  stopLoading();
}

const manageTwoFactorModal = ref();
const twoFactorSecret = ref(null);
const twoFactorFlow = ref(null);
const twoFactorStep = ref(0);
async function showTwoFactorModal() {
  twoFactorStep.value = 0;
  twoFactorCode.value = null;
  twoFactorIncorrect.value = false;
  if (auth.value.user.has_totp) {
    manageTwoFactorModal.value.show();
    return;
  }

  twoFactorSecret.value = null;
  twoFactorFlow.value = null;
  backupCodes.value = [];
  manageTwoFactorModal.value.show();

  startLoading();
  try {
    const res = await useBaseFetch("auth/2fa/get_secret", {
      method: "POST",
    });

    twoFactorSecret.value = res.secret;
    twoFactorFlow.value = res.flow;
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data.description,
      type: "error",
    });
  }
  stopLoading();
}

const twoFactorIncorrect = ref(false);
const twoFactorCode = ref(null);
const backupCodes = ref([]);
async function verifyTwoFactorCode() {
  startLoading();
  try {
    const res = await useBaseFetch("auth/2fa", {
      method: "POST",
      body: {
        code: twoFactorCode.value ? twoFactorCode.value : "",
        flow: twoFactorFlow.value,
      },
    });

    backupCodes.value = res.backup_codes;
    twoFactorStep.value = 2;
    await useAuth(auth.value.token);
  } catch {
    twoFactorIncorrect.value = true;
  }
  stopLoading();
}

async function removeTwoFactor() {
  startLoading();
  try {
    await useBaseFetch("auth/2fa", {
      method: "DELETE",
      body: {
        code: twoFactorCode.value ? twoFactorCode.value.toString() : "",
      },
    });
    manageTwoFactorModal.value.hide();
    await useAuth(auth.value.token);
  } catch {
    twoFactorIncorrect.value = true;
  }
  stopLoading();
}

const authProviders = [
  {
    id: "github",
    display: "GitHub",
    icon: GitHubIcon,
  },
  /* {
    id: "gitlab",
    display: "GitLab",
    icon: GitLabIcon,
  },
  {
    id: "steam",
    display: "Steam",
    icon: SteamIcon,
  }, */
  {
    id: "discord",
    display: "Discord",
    icon: DiscordIcon,
  },
  /* {
    id: "microsoft",
    display: "Microsoft",
    icon: MicrosoftIcon,
  }, */
  {
    id: "google",
    display: "Google",
    icon: GoogleIcon,
  },
];

async function deleteAccount() {
  startLoading();
  try {
    await useBaseFetch(`user/${auth.value.user.id}`, {
      method: "DELETE",
    });
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data.description,
      type: "error",
    });
  }

  useCookie("auth-token").value = null;
  window.location.href = "/";

  stopLoading();
}

const generatingExport = ref(false);
const generated = ref();
async function exportData() {
  startLoading();
  generatingExport.value = true;
  try {
    const res = await useBaseFetch("gdpr/export", {
      method: "POST",
      internal: true,
    });

    const jsonString = JSON.stringify(res, null, 2);

    const blob = new Blob([jsonString], { type: "application/json" });
    generated.value = URL.createObjectURL(blob);
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err.data.description,
      type: "error",
    });
  }

  generatingExport.value = false;
  stopLoading();
}
</script>
<style lang="scss" scoped>
canvas {
  margin: 0 auto;
  border-radius: var(--size-rounded-card);
}

.table-row {
  grid-template-columns: 1fr 10rem;

  span {
    display: flex;
    align-items: center;
    margin: auto 0;

    svg {
      width: 1.25rem;
      height: 1.25rem;
      margin-right: 0.35rem;
    }
  }
}
</style>
