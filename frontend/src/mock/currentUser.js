// Fake logged-in user until login is connected to the backend.
// When login works, only this file needs to change.
export const CURRENT_USER = {
  id: 'u1',
  username: 'youssef_dev',
};

// The person who created a community is its moderator.
// Usernames on Reddit are unique and can't be changed, so comparing them is safe.
export function isModerator(user, community) {
  if (!user || !community) return false;
  return community.creator === user.username;
}