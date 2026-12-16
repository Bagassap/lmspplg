export const SUPER_ADMIN_LOGIN_IDS: readonly string[] = ["02082021080", "13072015051"];

export const isSuperAdmin = (loginId?: string | null) => !!loginId && SUPER_ADMIN_LOGIN_IDS.includes(loginId);
