// noinspection JSUnusedGlobalSymbols

export const getUserLink = (user: { username: string }) => {
	return `/user/${user.username}`;
};

export const isStaff = (user?: { role?: string } | null) => {
	return Boolean(user && user.role && STAFF_ROLES.includes(user.role));
};

export const STAFF_ROLES = ["moderator", "admin"];
