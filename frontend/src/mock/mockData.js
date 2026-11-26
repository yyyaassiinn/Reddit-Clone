// Fake data until the backend exists.
// Same shapes as the real objects:
//   community → from CreateCommunityModal (+ creator)
//   post      → from CreatePost (+ id, author, createdAt, removed)

// You (youssef_dev) created this one, so you ARE the moderator here
export const MOD_COMMUNITY = {
  id: 'c1',
  name: 'webdev_egypt',
  description: 'Web developers in Egypt sharing projects and questions',
  topic: '💻 Technology',
  type: 'public',
  mature: false,
  creator: 'youssef_dev',
};

// Someone else created this one, so you are NOT the moderator here.
// Use it to test that the mod buttons are hidden.
export const OTHER_COMMUNITY = {
  id: 'c2',
  name: 'cairo_food',
  description: 'Best places to eat in Cairo',
  topic: '🍔 Food & Drinks',
  type: 'public',
  mature: false,
  creator: 'sara_cooks',
};

export const MOCK_POSTS = [
  {
    id: 'p1',
    community: 'webdev_egypt',
    author: 'ahmed_codes',
    title: 'Best way to learn React in 2026?',
    body: 'I know HTML/CSS and some JavaScript. Where should I start?',
    spoiler: false,
    nsfw: false,
    createdAt: '2026-11-26T14:00:00Z',
    removed: false,
  },
  {
    id: 'p2',
    community: 'webdev_egypt',
    author: 'spam_bot_99',
    title: 'CHEAP FOLLOWERS!!! click my link',
    body: 'Buy 10k followers for $1 at totally-not-a-scam.com',
    spoiler: false,
    nsfw: false,
    createdAt: '2026-11-26T15:30:00Z',
    removed: false,
  },
  {
    id: 'p3',
    community: 'webdev_egypt',
    author: 'youssef_dev',
    title: 'Welcome to r/webdev_egypt!',
    body: 'Share your projects, ask questions and be nice to each other.',
    spoiler: false,
    nsfw: false,
    createdAt: '2026-11-25T10:00:00Z',
    removed: false,
  },
  {
    id: 'p4',
    community: 'cairo_food',
    author: 'mona_eats',
    title: 'Where to get the best koshary?',
    body: 'Looking for recommendations downtown.',
    spoiler: false,
    nsfw: false,
    createdAt: '2026-11-26T12:00:00Z',
    removed: false,
  },
];