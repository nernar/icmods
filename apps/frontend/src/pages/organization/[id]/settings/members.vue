<template>
  <div class="normal-page__content">
    <div class="universal-card">
      <div class="label">
        <h3>
          <span class="label__title size-card-header">{{
            formatMessage(messages.manageMembers)
          }}</span>
        </h3>
      </div>
      <span class="label">
        <span class="label__title">{{ formatMessage(messages.inviteMemberTitle) }}</span>
        <span class="label__description">
          {{ formatMessage(messages.inviteMemberDescription) }}
        </span>
      </span>
      <div class="input-group">
        <input
          id="username"
          v-model="currentUsername"
          type="text"
          :placeholder="formatMessage(messages.usernamePlaceholder)"
          :disabled="
            !isPermission(
              currentMember.organization_permissions,
              organizationPermissions.MANAGE_INVITES,
            )
          "
          @keypress.enter="() => onInviteTeamMember(organization.team, currentUsername)"
        />
        <label for="username" class="hidden">{{ formatMessage(messages.usernameLabel) }}</label>
        <Button
          color="primary"
          :disabled="
            !isPermission(
              currentMember.organization_permissions,
              organizationPermissions.MANAGE_INVITES,
            )
          "
          @click="() => onInviteTeamMember(organization.team_id, currentUsername)"
        >
          <UserPlusIcon />
          {{ formatMessage(messages.inviteButton) }}
        </Button>
      </div>
      <div class="adjacent-input">
        <span class="label">
          <span class="label__title">{{ formatMessage(messages.leaveOrganizationTitle) }}</span>
          <span class="label__description">
            {{ formatMessage(messages.leaveOrganizationDescription) }}
          </span>
        </span>
        <Button
          color="danger"
          :disabled="currentMember.is_owner"
          @click="() => onLeaveProject(organization.team_id, auth.user.id)"
        >
          <UserRemoveIcon />
          {{ formatMessage(messages.leaveOrganizationButton) }}
        </Button>
      </div>
    </div>
    <div v-if="allTeamMembers.length > 0" class="universal-card">
      <div class="label">
        <h3>
          <span class="label__title size-card-header">{{
            formatMessage(messages.activeMembers)
          }}</span>
        </h3>
      </div>
      <div class="members-list">
        <div
          v-for="(member, index) in allTeamMembers"
          :key="member.user.id"
          class="member universal-card recessed"
          :class="{ open: openTeamMembers.includes(member.user.id) }"
        >
      <div class="member-header">
        <div class="info">
          <Avatar :src="member.user.avatar_url" :alt="member.user.username" size="sm" circle />
          <div class="text">
            <nuxt-link :to="'/user/' + member.user.username" class="name">
              <p>{{ member.user.username }}</p>
              <CrownIcon v-if="member.is_owner" v-tooltip="formatMessage(messages.ownerTooltip)" />
            </nuxt-link>
            <p>{{ formatRoleLabel(member.role, formatMessage) }}</p>
          </div>
        </div>
        <div class="side-buttons">
          <Badge v-if="member.accepted" type="accepted" />
          <Badge v-else type="pending" />
          <Button
            icon-only
            transparent
            class="dropdown-icon"
            @click="
              openTeamMembers.indexOf(member.user.id) === -1
                ? openTeamMembers.push(member.user.id)
                : (openTeamMembers = openTeamMembers.filter((it) => it !== member.user.id))
            "
          >
            <DropdownIcon />
          </Button>
        </div>
      </div>
      <div class="content">
        <div class="adjacent-input">
          <label :for="`member-${member.user.id}-role`">
            <span class="label__title">{{ formatMessage(messages.roleLabel) }}</span>
            <span class="label__description">
              {{ formatMessage(messages.roleDescription) }}
            </span>
          </label>
          <input
            :id="`member-${member.user.id}-role`"
            v-model="member.role"
            type="text"
            :disabled="
              !isPermission(
                currentMember.organization_permissions,
                organizationPermissions.EDIT_MEMBER,
              )
            "
          />
        </div>
        <div class="adjacent-input">
          <label :for="`member-${member.user.id}-monetization-weight`">
            <span class="label__title">{{ formatMessage(messages.monetizationWeightLabel) }}</span>
            <span class="label__description">
              {{ formatMessage(messages.monetizationWeightDescription) }}
            </span>
          </label>
          <input
            :id="`member-${member.user.id}-monetization-weight`"
            v-model="member.payouts_split"
            type="number"
            :disabled="
              !isPermission(
                currentMember.organization_permissions,
                organizationPermissions.EDIT_MEMBER,
              )
            "
          />
        </div>
        <template v-if="!member.is_owner">
          <span class="label">
            <span class="label__title">{{ formatMessage(messages.projectPermissionsTitle) }}</span>
          </span>
          <div class="permissions">
            <Checkbox
              v-for="[label, permission] in Object.entries(projectPermissions)"
              :key="permission"
              :model-value="isPermission(member.permissions, permission)"
              :disabled="
                !isPermission(
                  currentMember.organization_permissions,
                  organizationPermissions.EDIT_MEMBER_DEFAULT_PERMISSIONS,
                ) || !isPermission(currentMember.permissions, permission)
              "
              :label="permToLabel(label)"
              @update:model-value="allTeamMembers[index].permissions ^= permission"
            />
          </div>
        </template>
        <template v-if="!member.is_owner">
          <span class="label">
            <span class="label__title">{{
              formatMessage(messages.organizationPermissionsTitle)
            }}</span>
          </span>
          <div class="permissions">
            <Checkbox
              v-for="[label, permission] in Object.entries(organizationPermissions)"
              :key="permission"
              :model-value="isPermission(member.organization_permissions, permission)"
              :disabled="
                !isPermission(
                  currentMember.organization_permissions,
                  organizationPermissions.EDIT_MEMBER,
                ) || !isPermission(currentMember.organization_permissions, permission)
              "
              :label="permToLabel(label)"
              @update:model-value="allTeamMembers[index].organization_permissions ^= permission"
            />
          </div>
        </template>
        <div class="input-group">
          <Button
            color="primary"
            :disabled="
              !isPermission(
                currentMember.organization_permissions,
                organizationPermissions.EDIT_MEMBER,
              )
            "
            @click="onUpdateTeamMember(organization.team_id, member)"
          >
            <SaveIcon />
            {{ formatMessage(messages.saveChanges) }}
          </Button>
          <Button
            v-if="!member.is_owner"
            color="danger"
            :disabled="
              !isPermission(
                currentMember.organization_permissions,
                organizationPermissions.EDIT_MEMBER,
              ) &&
              !isPermission(
                currentMember.organization_permissions,
                organizationPermissions.REMOVE_MEMBER,
              )
            "
            @click="onRemoveMember(organization.team_id, member)"
          >
            <UserRemoveIcon />
            {{ formatMessage(messages.removeMemberButton) }}
          </Button>
          <Button
            v-if="!member.is_owner && currentMember.is_owner && member.accepted"
            @click="() => onTransferOwnership(organization.team_id, member.user.id)"
          >
            <TransferIcon />
            {{ formatMessage(messages.transferOwnershipButton) }}
          </Button>
        </div>
      </div>
    </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import {
  SaveIcon,
  TransferIcon,
  UserPlusIcon,
  UserXIcon as UserRemoveIcon,
  DropdownIcon,
} from "@icmods/assets";
import { Button, Badge, Avatar, Checkbox } from "@icmods/ui";
import { ref } from "vue";
import CrownIcon from "~/assets/images/utils/crown.svg?component";

import { removeTeamMember } from "~/helpers/teams.js";
import { isPermission } from "~/utils/permissions.ts";
import { formatRoleLabel } from "~/utils/roles.ts";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  manageMembers: {
    id: "organization.settings.members.title",
    defaultMessage: "Manage members",
  },
  activeMembers: {
    id: "organization.settings.members.active-members",
    defaultMessage: "Active members",
  },
  inviteMemberTitle: {
    id: "organization.settings.members.invite.title",
    defaultMessage: "Invite a member",
  },
  inviteMemberDescription: {
    id: "organization.settings.members.invite.description",
    defaultMessage:
      "Enter the Inner Core username of the person you'd like to invite to be a member of this organization.",
  },
  usernamePlaceholder: {
    id: "organization.settings.members.username.placeholder",
    defaultMessage: "Username",
  },
  usernameLabel: {
    id: "organization.settings.members.username.label",
    defaultMessage: "Username",
  },
  inviteButton: {
    id: "organization.settings.members.button.invite",
    defaultMessage: "Invite",
  },
  leaveOrganizationTitle: {
    id: "organization.settings.members.leave.title",
    defaultMessage: "Leave organization",
  },
  leaveOrganizationDescription: {
    id: "organization.settings.members.leave.description",
    defaultMessage: "Remove yourself as a member of this organization.",
  },
  leaveOrganizationButton: {
    id: "organization.settings.members.leave.button",
    defaultMessage: "Leave organization",
  },
  ownerTooltip: {
    id: "organization.settings.members.owner-tooltip",
    defaultMessage: "Organization owner",
  },
  roleLabel: {
    id: "organization.settings.members.role.label",
    defaultMessage: "Role",
  },
  roleDescription: {
    id: "organization.settings.members.role.description",
    defaultMessage: "The title of the role that this member plays for this organization.",
  },
  monetizationWeightLabel: {
    id: "organization.settings.members.monetization-weight.label",
    defaultMessage: "Monetization weight",
  },
  monetizationWeightDescription: {
    id: "organization.settings.members.monetization-weight.description",
    defaultMessage:
      "Relative to all other members' monetization weights, this determines what portion of the organization projects' revenue goes to this member.",
  },
  projectPermissionsTitle: {
    id: "organization.settings.members.project-permissions",
    defaultMessage: "Project permissions",
  },
  organizationPermissionsTitle: {
    id: "organization.settings.members.organization-permissions",
    defaultMessage: "Organization permissions",
  },
  saveChanges: {
    id: "organization.settings.members.button.save-changes",
    defaultMessage: "Save changes",
  },
  removeMemberButton: {
    id: "organization.settings.members.button.remove",
    defaultMessage: "Remove member",
  },
  transferOwnershipButton: {
    id: "organization.settings.members.button.transfer-ownership",
    defaultMessage: "Transfer ownership",
  },
  invitedTitle: {
    id: "organization.settings.members.notify.invited-title",
    defaultMessage: "Member invited",
  },
  invitedText: {
    id: "organization.settings.members.notify.invited-text",
    defaultMessage: "{username} has been invited to the organization.",
  },
  removedTitle: {
    id: "organization.settings.members.notify.removed-title",
    defaultMessage: "Member removed",
  },
  removedText: {
    id: "organization.settings.members.notify.removed-text",
    defaultMessage: "{username} has been removed from the organization.",
  },
  updatedTitle: {
    id: "organization.settings.members.notify.updated-title",
    defaultMessage: "Member updated",
  },
  updatedText: {
    id: "organization.settings.members.notify.updated-text",
    defaultMessage: "{username} has been updated.",
  },
  transferredTitle: {
    id: "organization.settings.members.notify.transferred-title",
    defaultMessage: "Ownership transferred",
  },
  transferredText: {
    id: "organization.settings.members.notify.transferred-text",
    defaultMessage: "The ownership of {name} has been successfully transferred.",
  },
});

const { organization, refresh: refreshOrganization, currentMember } = inject("organizationContext");

const auth = await useAuth();

const currentUsername = ref("");
const openTeamMembers = ref([]);

const allTeamMembers = ref(organization.value.members);

watch(
  () => organization.value,
  () => {
    allTeamMembers.value = organization.value.members;
  },
);

const projectPermissions = {
  UPLOAD_VERSION: 1 << 0,
  DELETE_VERSION: 1 << 1,
  EDIT_DETAILS: 1 << 2,
  EDIT_BODY: 1 << 3,
  MANAGE_INVITES: 1 << 4,
  REMOVE_MEMBER: 1 << 5,
  EDIT_MEMBER: 1 << 6,
  DELETE_PROJECT: 1 << 7,
  VIEW_ANALYTICS: 1 << 8,
  VIEW_PAYOUTS: 1 << 9,
};

const organizationPermissions = {
  EDIT_DETAILS: 1 << 0,
  MANAGE_INVITES: 1 << 1,
  REMOVE_MEMBER: 1 << 2,
  EDIT_MEMBER: 1 << 3,
  ADD_PROJECT: 1 << 4,
  REMOVE_PROJECT: 1 << 5,
  DELETE_ORGANIZATION: 1 << 6,
  EDIT_MEMBER_DEFAULT_PERMISSIONS: 1 << 7,
};

const permMessages = defineMessages({
  UPLOAD_VERSION: { id: "permissions.upload-version", defaultMessage: "Upload version" },
  DELETE_VERSION: { id: "permissions.delete-version", defaultMessage: "Delete version" },
  EDIT_DETAILS: { id: "permissions.edit-details", defaultMessage: "Edit details" },
  EDIT_BODY: { id: "permissions.edit-body", defaultMessage: "Edit body" },
  MANAGE_INVITES: { id: "permissions.manage-invites", defaultMessage: "Manage invites" },
  REMOVE_MEMBER: { id: "permissions.remove-member", defaultMessage: "Remove member" },
  EDIT_MEMBER: { id: "permissions.edit-member", defaultMessage: "Edit member" },
  DELETE_PROJECT: { id: "permissions.delete-project", defaultMessage: "Delete project" },
  VIEW_ANALYTICS: { id: "permissions.view-analytics", defaultMessage: "View analytics" },
  VIEW_PAYOUTS: { id: "permissions.view-payouts", defaultMessage: "View payouts" },
  ADD_PROJECT: { id: "permissions.add-project", defaultMessage: "Add project" },
  REMOVE_PROJECT: { id: "permissions.remove-project", defaultMessage: "Remove project" },
  DELETE_ORGANIZATION: { id: "permissions.delete-organization", defaultMessage: "Delete organization" },
  EDIT_MEMBER_DEFAULT_PERMISSIONS: { id: "permissions.edit-member-default-permissions", defaultMessage: "Edit member default permissions" },
});

const permToLabel = (key) => {
  if (permMessages[key]) {
    return formatMessage(permMessages[key]);
  }
  const o = key.split("_").join(" ");
  return o.charAt(0).toUpperCase() + o.slice(1).toLowerCase();
};

const leaveProject = async (teamId, uid) => {
  await removeTeamMember(teamId, uid);
  await navigateTo(`/organization/${organization.value.id}`);
};

const onLeaveProject = useClientTry(leaveProject);

const onInviteTeamMember = useClientTry(async (teamId, username) => {
  const user = await useBaseFetch(`user/${username}`);
  const data = {
    user_id: user.id.trim(),
  };
  await useBaseFetch(`team/${teamId}/members`, {
    method: "POST",
    body: data,
  });
  await refreshOrganization();
  currentUsername.value = "";
  addNotification({
    group: "main",
    title: formatMessage(messages.invitedTitle),
    text: formatMessage(messages.invitedText, { username: user.username }),
    type: "success",
  });
});

const onRemoveMember = useClientTry(async (teamId, member) => {
  await removeTeamMember(teamId, member.user.id);
  await refreshOrganization();
  addNotification({
    group: "main",
    title: formatMessage(messages.removedTitle),
    text: formatMessage(messages.removedText, { username: member.user.username }),
    type: "success",
  });
});

const onUpdateTeamMember = useClientTry(async (teamId, member) => {
  const data = !member.is_owner
    ? {
        permissions: member.permissions,
        organization_permissions: member.organization_permissions,
        role: member.role,
        payouts_split: member.payouts_split,
      }
    : {
        payouts_split: member.payouts_split,
        role: member.role,
      };
  await useBaseFetch(`team/${teamId}/members/${member.user.id}`, {
    method: "PATCH",
    body: data,
  });
  await refreshOrganization();
  addNotification({
    group: "main",
    title: formatMessage(messages.updatedTitle),
    text: formatMessage(messages.updatedText, { username: member.user.username }),
    type: "success",
  });
});

const onTransferOwnership = useClientTry(async (teamId, uid) => {
  const data = {
    user_id: uid,
  };
  await useBaseFetch(`team/${teamId}/owner`, {
    method: "PATCH",
    body: data,
  });
  await refreshOrganization();
  addNotification({
    group: "main",
    title: formatMessage(messages.transferredTitle),
    text: formatMessage(messages.transferredText, { name: organization.value.name }),
    type: "success",
  });
});
</script>

<style lang="scss" scoped>
.members-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);

  > .member {
    margin-bottom: 0;
  }
}

.member {
  background-color: var(--color-table-alternate-row);
  .member-header {
    display: flex;
    justify-content: space-between;
    .info {
      display: flex;
      .text {
        margin: auto 0 auto 0.5rem;
        font-size: var(--font-size-sm);

        .name {
          font-weight: bold;

          display: flex;
          align-items: center;
          gap: 0.25rem;

          svg {
            color: var(--color-orange);
          }
        }

        p {
          margin: 0.2rem 0;
        }
      }
    }
    .side-buttons {
      display: flex;
      align-items: center;
      .dropdown-icon {
        margin-left: 1rem;
        svg {
          transition: 150ms ease transform;
        }
      }
    }
  }
  .content {
    display: none;
    flex-direction: column;
    padding-top: var(--gap-md);
    .main-info {
      margin-bottom: var(--gap-lg);
    }
    .permissions {
      margin-bottom: var(--gap-md);
      max-width: 45rem;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
      grid-gap: 0.5rem;
    }
  }
  &.open {
    .member-header {
      .dropdown-icon svg {
        transform: rotate(180deg);
      }
    }
    .content {
      display: flex;
    }
  }
}
</style>
