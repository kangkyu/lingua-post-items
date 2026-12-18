/**
 * Admins can delete anything and review reports. They are named by user id in
 * ADMIN_USER_IDS (comma-separated, set in apphosting.yaml), so making someone
 * an admin is a deploy, not a database edit.
 */
const adminIds = () => (process.env.ADMIN_USER_IDS || '')
  .split(',')
  .map((id) => Number(id.trim()))
  .filter((id) => Number.isInteger(id) && id > 0);

export const isAdmin = (user) => !!user && adminIds().includes(user.id);
