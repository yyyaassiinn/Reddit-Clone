// API documentation (OpenAPI 3). Swagger UI shows it at /api-docs.
// When you add or change a route, update its entry under `paths` below.
const TOPICS = require("../constants/topics");

// ---------- Small helpers, so each route stays short ----------

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const list = (name) => ({ type: "array", items: ref(name) });
const object = (properties, required) => ({
  type: "object",
  properties,
  ...(required && { required }),
});
const json = (schema, example) => ({
  "application/json": { schema, ...(example !== undefined && { example }) },
});

// A successful response
const ok = (description, schema, example) => ({
  description,
  content: json(schema, example),
});
const NO_CONTENT = { description: "Deleted. The response has no body." };

// Every response that logs someone in also sets the refresh cookie
const REFRESH_COOKIE = {
  "Set-Cookie": {
    description:
      "`refreshToken`: httpOnly, valid for 7 days, only sent to `/api/auth`. Used by `POST /api/auth/refresh`.",
    schema: { type: "string" },
  },
};
const loggedIn = (description) => ({
  ...ok(description, ref("Session")),
  headers: REFRESH_COOKIE,
});

// An error response: every error in this API is { "error": "message" }.
// Several messages for the same status are listed in the description.
const fail = (...messages) => ({
  description: messages.join(" / "),
  content: json(ref("Error"), { error: messages[0] }),
});

const body = (schema, example) => ({
  required: true,
  content: json(schema, example),
});

const pathParam = (name, description, example) => ({
  name,
  in: "path",
  required: true,
  description,
  schema: { type: "string" },
  example,
});
const queryParam = (name, description, schema) => ({
  name,
  in: "query",
  description,
  schema,
});

// ---------- Values used by many routes ----------

const LOGIN = [{ bearerAuth: [] }]; // a token is required
const OPTIONAL_LOGIN = [{}, { bearerAuth: [] }]; // works with or without a token

const ID = "665f1c2ab7e4d3a1f0c9b812";
const postId = pathParam("id", "Post `_id`", ID);
const commentId = pathParam("commentId", "Comment `_id`", ID);
const conversationId = pathParam("conversationId", "Conversation `_id`", ID);
const requestId = pathParam("id", "Join request `_id`", ID);
const communityName = pathParam(
  "name",
  "Community name, without `r/`. Capital letters don't matter.",
  "WebDev",
);
const page = queryParam("page", "Page number, starting at 1", {
  type: "integer",
  minimum: 1,
  default: 1,
});
const session = queryParam(
  "session",
  "The `sessionStart` returned with page 1. Send it back for the next pages so the order doesn't change. " +
    "It is valid for 1 hour; a missing or old value starts again from page 1.",
  { type: "integer" },
);
const sort = queryParam("sort", "Order of the posts", {
  type: "string",
  enum: ["best", "hot", "new", "top"],
  default: "best",
});
const username = queryParam(
  "username",
  "Whose profile to read. Leave it out for your own.",
  { type: "string" },
);

const UNAUTHORIZED = fail(
  "You must be logged in to perform this action",
  "Invalid or expired token",
);
const SERVER_ERROR = fail("Server error");
const TOO_MANY = fail("Too many authentication attempts. Please try again later.");
const POST_NOT_FOUND = fail("Post not found", "Community not found");
const COMMUNITY_NOT_FOUND = fail("r/WebDev doesn't exist");
const PRIVATE = "This community is private";
const MODS_ONLY = "Only moderators of this community can do that";

const vote = body(
  object({ vote: { type: "integer", enum: [1, -1, 0] } }, ["vote"]),
  { vote: 1 },
);
const commentBody = { type: "string", minLength: 1, maxLength: 10000 };

// The three simple moderation buttons only differ in what they set
const moderationAction = (summary, effect) => ({
  tags: ["Moderation"],
  summary,
  description: `Moderator only (the community's creator). Sets \`${effect}\`. No request body.`,
  security: LOGIN,
  parameters: [postId],
  responses: {
    200: ok("The updated post", ref("Post")),
    400: fail("Invalid post ID"),
    401: UNAUTHORIZED,
    403: fail(MODS_ONLY),
    404: POST_NOT_FOUND,
    500: SERVER_ERROR,
  },
});

// ---------- Schemas ----------

const id = { type: "string", example: ID };
const date = { type: "string", format: "date-time" };
const flag = { type: "boolean", default: false };
const count = { type: "integer", example: 12 };
const text = (example) => ({ type: "string", example });
const myVote = {
  type: "integer",
  enum: [1, -1, 0],
  description: "The logged-in user's vote (0 = no vote, or logged out)",
};

const schemas = {
  Error: object({ error: text("Post not found") }, ["error"]),
  Author: {
    ...object({ _id: id, username: text("jana"), avatar: text("") }),
    nullable: true,
    description: "null when the account was deleted",
  },
  User: object({
    id,
    username: text("jana"),
    email: { type: "string", nullable: true, example: "jana@example.com" },
    phoneNumber: { type: "string", nullable: true, example: null },
    isVerified: { type: "boolean", example: true },
  }),
  Session: object({
    user: ref("User"),
    accessToken: { type: "string", description: "JWT, valid for 15 minutes" },
  }),

  GoogleUsernameNeeded: object({
    needsUsername: { type: "boolean", example: true },
    googleSignupToken: { type: "string", description: "Valid for 15 minutes" },
    suggestedUsername: text("jana_m"),
  }),

  Post: object({
    _id: id,
    title: { type: "string", maxLength: 300, example: "My first post" },
    body: { type: "string", maxLength: 40000, description: "Markdown", example: "Hello **world**" },
    image: { type: "string", description: "Data URL, or an empty string" },
    author: { ...id, nullable: true, description: "User `_id` (null when the account was deleted)" },
    community: { ...id, description: "Community `_id`" },
    score: count,
    commentCount: count,
    spoiler: flag,
    nsfw: flag,
    brandAffiliate: flag,
    locked: { ...flag, description: "No new comments" },
    modLabel: { ...flag, description: "Shown as posted by a moderator" },
    approved: flag,
    removed: flag,
    spam: { ...flag, description: "Spam posts are also `removed`" },
    summary: { type: "string", description: "Saved AI summary, or an empty string" },
    translation: { type: "string", description: "Saved AI translation, or an empty string" },
    editedAt: date,
    createdAt: date,
    updatedAt: date,
  }),
  PostWithAuthor: {
    allOf: [ref("Post"), object({ author: ref("Author") })],
  },
  PostDetails: {
    allOf: [
      ref("PostWithAuthor"),
      object({ community: object({ _id: id, name: text("WebDev") }), myVote }),
    ],
  },
  FeedPage: object({
    posts: list("PostDetails"),
    nextPage: { type: "integer", nullable: true, example: 2, description: "null on the last page" },
    sessionStart: { type: "integer", example: 1766338740000 },
    reset: { type: "boolean", description: "true when the session was too old and page 1 was sent instead" },
  }),

  Comment: object({
    _id: id,
    post: id,
    parent: { ...id, nullable: true, description: "The comment this replies to, or null" },
    author: ref("Author"),
    body: { type: "string", description: "Empty when a moderator removed the comment" },
    score: count,
    removed: flag,
    myVote,
    canEdit: { type: "boolean", description: "true for your own comments" },
    canRemove: { type: "boolean", description: "true for the community's moderator (only in the list)" },
    editedAt: date,
    createdAt: date,
    updatedAt: date,
  }),

  CommunityType: {
    type: "string",
    enum: ["public", "restricted", "private"],
    default: "public",
    description:
      "public: anyone reads and posts. restricted: anyone reads, approved users post. private: only members read and post.",
  },
  Community: object({
    _id: id,
    name: text("WebDev"),
    nameLower: text("webdev"),
    description: text("Everything about building for the web"),
    topic: { type: "string", enum: TOPICS },
    type: ref("CommunityType"),
    mature: flag,
    memberCount: count,
    creator: { ...id, nullable: true, description: "The moderator's user `_id`" },
    rules: {
      type: "array",
      items: object({ title: text("No spam"), description: { type: "string" } }),
    },
    createdAt: date,
    updatedAt: date,
  }),
  CommunityPage: {
    allOf: [
      ref("Community"),
      object({
        moderators: { type: "array", items: { type: "string" }, example: ["jana"] },
        isJoined: { type: "boolean" },
        isModerator: { type: "boolean" },
        canPost: { type: "boolean" },
      }),
    ],
  },
  PrivateCommunity: object({
    error: text("r/WebDev is a private community"),
    preview: object({
      name: text("WebDev"),
      description: { type: "string" },
      memberCount: count,
      type: ref("CommunityType"),
      hasRequested: { type: "boolean", description: "You already asked to join" },
    }),
  }),
  JoinRequest: object({ _id: id, user: ref("Author"), community: id, requestedAt: date }),

  Conversation: object({
    _id: id,
    participants: list("Author"),
    lastMessage: text("See you tomorrow"),
    lastMessageAt: date,
    createdAt: date,
    updatedAt: date,
  }),
  Message: object({
    _id: id,
    conversation: id,
    sender: ref("Author"),
    text: { type: "string", maxLength: 2000, example: "Hello!" },
    createdAt: date,
    updatedAt: date,
  }),

  Profile: object({
    username: text("jana"),
    displayName: text("Jana"),
    bio: { type: "string" },
    avatarUrl: { type: "string" },
    bannerUrl: { type: "string" },
    createdAt: { ...date, nullable: true },
    karma: { type: "integer", description: "Total score of the visible posts and comments" },
    contributions: { type: "integer", description: "Number of visible posts and comments" },
    activeIn: { type: "integer", description: "Number of communities they are active in" },
    canEdit: { type: "boolean", description: "true for your own profile" },
  }),
  ProfilePost: object({
    _id: id,
    title: text("My first post"),
    body: { type: "string" },
    image: { type: "string" },
    author: object({ _id: id, username: text("jana") }),
    community: object({ _id: id, name: text("WebDev") }),
    score: count,
    commentCount: count,
    spoiler: flag,
    nsfw: flag,
    myVote,
    createdAt: date,
    editedAt: date,
  }),
  ProfileComment: object({
    _id: id,
    body: { type: "string" },
    author: object({ username: text("jana"), avatar: { type: "string" } }),
    post: object({
      _id: id,
      title: text("My first post"),
      community: object({ _id: id, name: text("WebDev") }),
    }),
    score: count,
    myVote,
    canEdit: { type: "boolean" },
    createdAt: date,
    editedAt: date,
  }),
};

// ---------- Routes ----------

const authPaths = {
  "/api/auth/signup": {
    post: {
      tags: ["Auth"],
      summary: "Email signup, step 1: send a code",
      description: "Emails a six-digit code that is valid for 10 minutes.",
      requestBody: body(
        object({ email: { type: "string", format: "email" } }, ["email"]),
        { email: "jana@example.com" },
      ),
      responses: {
        200: ok("Code sent", object({ message: text("Verification code sent.") })),
        400: fail("A valid email address is required."),
        409: fail("An account with that email already exists."),
        429: TOO_MANY,
        500: fail("Unable to start signup. Please try again."),
        502: fail("Unable to send the verification email. Please try again."),
      },
    },
  },
  "/api/auth/signup/verify": {
    post: {
      tags: ["Auth"],
      summary: "Email signup, step 2: check the code",
      requestBody: body(
        object({ email: { type: "string", format: "email" }, code: { type: "string", pattern: "^\\d{6}$" } }, ["email", "code"]),
        { email: "jana@example.com", code: "123456" },
      ),
      responses: {
        200: ok("Code accepted", object({ verificationToken: { type: "string", description: "Valid for 15 minutes; send it in step 3" } })),
        400: fail("Invalid or expired verification code.", "Valid email and six-digit code are required."),
        429: TOO_MANY,
        500: fail("Unable to verify code. Please try again."),
      },
    },
  },
  "/api/auth/signup/complete": {
    post: {
      tags: ["Auth"],
      summary: "Email signup, step 3: choose a username and password",
      requestBody: body(
        object(
          {
            verificationToken: { type: "string" },
            username: { type: "string", minLength: 3, maxLength: 20 },
            password: { type: "string", format: "password", minLength: 8, description: "At most 72 bytes" },
          },
          ["verificationToken", "username", "password"],
        ),
        { verificationToken: "<token from step 2>", username: "jana", password: "<your password>" },
      ),
      responses: {
        201: loggedIn("Account created and logged in"),
        400: fail(
          "Username must be between 3 and 20 characters.",
          "Password must be 8 or more characters and at most 72 bytes.",
          "Email verification is required.",
        ),
        401: fail("Verification expired. Please verify your email again."),
        409: fail("An account with that email or username already exists."),
        429: TOO_MANY,
        500: fail("Unable to complete signup. Please try again."),
      },
    },
  },
  "/api/auth/login": {
    post: {
      tags: ["Auth"],
      summary: "Log in with a username or email",
      description: "Copy `accessToken` from the answer into the **Authorize** button to use the locked routes.",
      requestBody: body(
        object({ identifier: { type: "string", description: "Username or email" }, password: { type: "string", format: "password" } }, ["identifier", "password"]),
        { identifier: "jana", password: "<your password>" },
      ),
      responses: {
        200: loggedIn("Logged in"),
        400: fail("Username or email and password are required."),
        401: fail("Invalid username/email or password."),
        429: TOO_MANY,
        500: fail("Unable to log in. Please try again."),
      },
    },
  },
  "/api/auth/google": {
    post: {
      tags: ["Auth"],
      summary: "Log in with Google",
      description: "A new Google user gets `needsUsername: true` and finishes with `/api/auth/google/complete`.",
      requestBody: body(object({ credential: { type: "string", description: "Google ID token" } }, ["credential"])),
      responses: {
        200: {
          ...ok("Logged in (the refresh cookie is set), or a username is needed", {
            oneOf: [ref("Session"), ref("GoogleUsernameNeeded")],
          }),
          headers: REFRESH_COOKIE,
        },
        400: fail("A Google credential is required."),
        401: fail("Invalid Google credential.", "Google account must have a verified email address."),
        409: fail("An account already uses this email. Sign in with that account instead."),
        429: TOO_MANY,
        500: fail("Unable to sign in with Google. Please try again."),
        503: fail("Google sign-in is not configured."),
      },
    },
  },
  "/api/auth/google/complete": {
    post: {
      tags: ["Auth"],
      summary: "Finish a Google signup with a username",
      requestBody: body(
        object({ googleSignupToken: { type: "string" }, username: { type: "string", minLength: 3, maxLength: 20 } }, ["googleSignupToken", "username"]),
        { googleSignupToken: "<token from /api/auth/google>", username: "jana" },
      ),
      responses: {
        201: loggedIn("Account created and logged in"),
        400: fail("Username must be between 3 and 20 characters.", "Google verification is required."),
        401: fail("Google signup session expired. Please try again."),
        409: fail("That username is already taken.", "An account with that email already exists."),
        429: TOO_MANY,
        500: fail("Unable to complete Google signup. Please try again."),
      },
    },
  },
  "/api/auth/phone": {
    post: {
      tags: ["Auth"],
      summary: "Log in or sign up with a phone number",
      requestBody: body(object({ idToken: { type: "string", description: "Firebase ID token" } }, ["idToken"])),
      responses: {
        200: loggedIn("Logged in"),
        201: loggedIn("Account created with a generated username, and logged in"),
        400: fail("A Firebase ID token is required."),
        401: fail("Invalid or expired phone verification token.", "Token does not contain a verified phone number."),
        409: fail("An account with that phone number already exists.", "Unable to create a unique username. Please try again."),
        429: TOO_MANY,
        500: fail("Unable to sign in with phone number. Please try again."),
        503: fail("Phone sign-in is not configured on the server."),
      },
    },
  },
  "/api/auth/refresh": {
    post: {
      tags: ["Auth"],
      summary: "Get a new access token",
      description:
        "Uses the `refreshToken` cookie set at login, so the user stays logged in after the 15-minute access token expires. " +
        "Also renews the cookie for 7 more days. No request body. " +
        "In Swagger it works after logging in from this page, because the browser keeps the cookie.",
      responses: {
        200: loggedIn("New access token"),
        401: fail("No refresh token provided.", "Invalid or expired refresh token.", "User not found."),
        500: fail("Unable to refresh session."),
      },
    },
  },
  "/api/auth/logout": {
    post: {
      tags: ["Auth"],
      summary: "Log out",
      description:
        "Deletes the refresh cookie. No request body. The frontend should also forget its access token.",
      responses: {
        200: {
          ...ok("Logged out", object({ message: text("Logged out.") })),
          headers: {
            "Set-Cookie": { description: "Clears `refreshToken`", schema: { type: "string" } },
          },
        },
      },
    },
  },
  "/api/auth/me": {
    get: {
      tags: ["Auth"],
      summary: "Get the logged-in user",
      security: LOGIN,
      responses: {
        200: ok("The current user", object({ user: ref("User") })),
        401: UNAUTHORIZED,
        404: fail("User not found."),
        500: fail("Unable to retrieve your account. Please try again."),
      },
    },
  },
};

const postPaths = {
  "/api/posts": {
    post: {
      tags: ["Posts"],
      summary: "Create a post",
      description:
        "The author is always the logged-in user. Restricted communities need an approved user, private ones a member. " +
        "Posts in mature communities are always NSFW.",
      security: LOGIN,
      requestBody: body(
        object(
          {
            title: { type: "string", minLength: 1, maxLength: 300 },
            community: { type: "string", description: "Community `_id`" },
            body: { type: "string", maxLength: 40000, description: "Markdown" },
            image: { type: "string", description: "JPG, PNG or WebP as a base64 data URL, up to about 1 MB" },
            spoiler: flag,
            nsfw: flag,
            brandAffiliate: flag,
          },
          ["title", "community"],
        ),
        { title: "My first post", community: ID, body: "Hello **world**", spoiler: false, nsfw: false, brandAffiliate: false },
      ),
      responses: {
        201: ok("Post created", ref("Post")),
        400: fail("Title is required", "Invalid community", "Invalid image", "Image must be a JPG, PNG or WebP", "Image is too large"),
        401: UNAUTHORIZED,
        403: fail("You must be a member to post in this community", "Only approved users can post in this community"),
        404: fail("Community not found"),
      },
    },
  },
  "/api/posts/{id}": {
    get: {
      tags: ["Posts"],
      summary: "Get one post",
      security: OPTIONAL_LOGIN,
      parameters: [postId],
      responses: {
        200: ok("The post", ref("PostDetails")),
        400: fail("Invalid post id"),
        403: fail(PRIVATE),
        404: POST_NOT_FOUND,
        500: SERVER_ERROR,
      },
    },
    patch: {
      tags: ["Posts"],
      summary: "Edit your post's text",
      description: "Only `body` can change. Editing clears the saved AI summary and translation.",
      security: LOGIN,
      parameters: [postId],
      requestBody: body(
        object({ body: { type: "string", minLength: 1, maxLength: 40000 } }, ["body"]),
        { body: "The new text" },
      ),
      responses: {
        200: ok("The new text", object({ _id: id, body: { type: "string" }, editedAt: date })),
        400: fail("Only the post text can be edited", "Post text must be 1 to 40000 characters", "Invalid post id"),
        401: UNAUTHORIZED,
        403: fail("You can only change your own posts", "Removed posts cannot be edited", PRIVATE),
        404: POST_NOT_FOUND,
      },
    },
    delete: {
      tags: ["Posts"],
      summary: "Delete your post",
      description: "The post's content and votes are deleted. Its comments are kept.",
      security: LOGIN,
      parameters: [postId],
      responses: {
        204: NO_CONTENT,
        400: fail("Invalid post id"),
        401: UNAUTHORIZED,
        403: fail("You can only change your own posts", PRIVATE),
        404: POST_NOT_FOUND,
      },
    },
  },
  "/api/posts/{id}/vote": {
    put: {
      tags: ["Posts"],
      summary: "Vote on a post",
      description: "`1` = upvote, `-1` = downvote, `0` = remove your vote.",
      security: LOGIN,
      parameters: [postId],
      requestBody: vote,
      responses: {
        200: ok("Vote saved", object({ postId: id, vote: myVote, score: count })),
        400: fail("vote must be 1, -1 or 0", "Invalid post id"),
        401: UNAUTHORIZED,
        403: fail(PRIVATE),
        404: POST_NOT_FOUND,
        500: fail("Could not save your vote"),
      },
    },
  },
};

const AI_DOWN = fail("Couldn't reach the AI right now, try again later");
const POST_CHANGED = fail("The post changed. Refresh and try again.");

const aiPaths = {
  "/api/posts/{id}/summarize": {
    post: {
      tags: ["AI"],
      summary: "Summarize a post with AI",
      description:
        "Gemini writes a 2-3 sentence summary of the text and, if the post has one, its image. " +
        "The result is saved on the post, so the next request returns it without calling the AI again. " +
        "The post needs an image or at least 300 characters of text. No request body.",
      security: OPTIONAL_LOGIN,
      parameters: [postId],
      responses: {
        200: ok("The summary", object({ summary: { type: "string" } }), {
          summary: "The author compares three ways to learn React and recommends building small projects first.",
        }),
        400: fail("Post is too short to summarize", "Post has been removed", "Invalid post id"),
        403: fail(PRIVATE),
        404: POST_NOT_FOUND,
        409: POST_CHANGED,
        500: SERVER_ERROR,
        502: AI_DOWN,
      },
    },
  },
  "/api/posts/{id}/translate": {
    post: {
      tags: ["AI"],
      summary: "Translate a post to English with AI",
      description:
        "Works from any language. The result is saved on the post, so the next request returns it without calling the AI again. No request body.",
      security: OPTIONAL_LOGIN,
      parameters: [postId],
      responses: {
        200: ok("The translation", object({ translation: { type: "string" } }), {
          translation: "Title: My first post\n\nHello everyone!",
        }),
        400: fail("This post is already in English", "Post has been removed", "Invalid post id"),
        403: fail(PRIVATE),
        404: POST_NOT_FOUND,
        409: POST_CHANGED,
        500: SERVER_ERROR,
        502: AI_DOWN,
      },
    },
  },
};

const commentPaths = {
  "/api/comments/posts/{postId}": {
    get: {
      tags: ["Comments"],
      summary: "Get a post's comments",
      description: "10 per page, newest first. Replies are in the same list and point to their parent with `parent`.",
      security: OPTIONAL_LOGIN,
      parameters: [pathParam("postId", "Post `_id`", ID), page],
      responses: {
        200: ok(
          "One page of comments",
          object({ comments: list("Comment"), nextPage: { type: "integer", nullable: true, example: null } }),
        ),
        400: fail("Invalid post id"),
        403: fail(PRIVATE),
        404: POST_NOT_FOUND,
        500: SERVER_ERROR,
      },
    },
    post: {
      tags: ["Comments"],
      summary: "Add a comment or a reply",
      security: LOGIN,
      parameters: [pathParam("postId", "Post `_id`", ID)],
      requestBody: body(
        object({ body: commentBody, parent: { type: "string", nullable: true, description: "Comment `_id`, only for a reply" } }, ["body"]),
        { body: "Nice post!", parent: null },
      ),
      responses: {
        201: ok("Comment added", ref("Comment")),
        400: fail("Comment can't be empty", "Comment cannot exceed 10000 characters", "Invalid parent comment id", "Invalid post id"),
        401: UNAUTHORIZED,
        403: fail("Comments are locked on this post", PRIVATE),
        404: fail("Post not found", "Parent comment not found", "Community not found"),
        500: SERVER_ERROR,
      },
    },
  },
  "/api/comments/{commentId}": {
    patch: {
      tags: ["Comments"],
      summary: "Edit your comment",
      security: LOGIN,
      parameters: [commentId],
      requestBody: body(object({ body: commentBody }, ["body"]), { body: "The new text" }),
      responses: {
        200: ok("The new text", object({ _id: id, body: { type: "string" }, editedAt: date })),
        400: fail("Comment can't be empty", "Comment cannot exceed 10000 characters", "Only comment text can be edited", "Invalid comment id"),
        401: UNAUTHORIZED,
        403: fail("You can only change your own comments", "Removed comments cannot be edited", PRIVATE),
        404: fail("Comment not found", "Post not found", "Community not found"),
        500: fail("Could not process comment request"),
      },
    },
    delete: {
      tags: ["Comments"],
      summary: "Delete your comment",
      description: "Its replies are kept and move up one level.",
      security: LOGIN,
      parameters: [commentId],
      responses: {
        204: NO_CONTENT,
        400: fail("Invalid comment id"),
        401: UNAUTHORIZED,
        403: fail("You can only change your own comments", PRIVATE),
        404: fail("Comment not found", "Post not found", "Community not found"),
        500: fail("Could not process comment request"),
      },
    },
  },
  "/api/comments/{commentId}/vote": {
    put: {
      tags: ["Comments"],
      summary: "Vote on a comment",
      description: "`1` = upvote, `-1` = downvote, `0` = remove your vote.",
      security: LOGIN,
      parameters: [commentId],
      requestBody: vote,
      responses: {
        200: ok("Vote saved", object({ commentId: id, vote: myVote, score: count })),
        400: fail("vote must be 1, -1 or 0", "Invalid comment id"),
        401: UNAUTHORIZED,
        403: fail(PRIVATE),
        404: fail("Comment not found", "Post not found", "Community not found"),
        500: fail("Could not save your vote"),
      },
    },
  },
};

const communityPaths = {
  "/api/communities": {
    get: {
      tags: ["Communities"],
      summary: "List public and joined communities",
      security: OPTIONAL_LOGIN,
      responses: {
        200: ok(
          "Communities, sorted by name",
          { type: "array", items: object({ _id: id, name: text("WebDev"), memberCount: count }) },
        ),
        500: fail("Could not load communities"),
      },
    },
    post: {
      tags: ["Communities"],
      summary: "Create a community",
      description: "The creator becomes its moderator and first member.",
      security: LOGIN,
      requestBody: body(
        object(
          {
            name: { type: "string", minLength: 3, maxLength: 21, pattern: "^[A-Za-z0-9_]+$" },
            description: { type: "string", maxLength: 500 },
            topic: { type: "string", enum: TOPICS },
            type: ref("CommunityType"),
            mature: flag,
          },
          ["name", "description", "topic"],
        ),
        { name: "WebDev", description: "Everything about building for the web", topic: "💻 Technology", type: "public", mature: false },
      ),
      responses: {
        201: ok("Community created", ref("Community")),
        400: fail("Community name is required", "Name can only contain letters, numbers and _", "Description is required", "Unknown topic"),
        401: UNAUTHORIZED,
        409: fail("r/WebDev is already taken"),
        500: fail("Could not create community"),
      },
    },
  },
  "/api/communities/joined": {
    get: {
      tags: ["Communities"],
      summary: "List the communities you joined",
      security: LOGIN,
      responses: {
        200: ok(
          "Communities, sorted by name",
          { type: "array", items: object({ _id: id, name: text("WebDev"), type: ref("CommunityType") }) },
        ),
        401: UNAUTHORIZED,
        500: fail("Could not load your communities"),
      },
    },
  },
  "/api/communities/{name}": {
    get: {
      tags: ["Communities"],
      summary: "Get a community",
      security: OPTIONAL_LOGIN,
      parameters: [communityName],
      responses: {
        200: ok("The community and what you can do in it", ref("CommunityPage")),
        403: ok("Private community: only a short preview is returned", ref("PrivateCommunity")),
        404: COMMUNITY_NOT_FOUND,
        500: fail("Could not load community"),
      },
    },
  },
  "/api/communities/{name}/posts": {
    get: {
      tags: ["Communities"],
      summary: "Get all of a community's posts",
      description: "Newest first. The moderator also gets removed posts (used by the Mod Queue); everyone else doesn't.",
      security: OPTIONAL_LOGIN,
      parameters: [communityName],
      responses: {
        200: ok("The posts", list("PostWithAuthor")),
        403: fail("r/WebDev is a private community"),
        404: COMMUNITY_NOT_FOUND,
        500: fail("Could not load posts"),
      },
    },
  },
  "/api/communities/{name}/join": {
    post: {
      tags: ["Communities"],
      summary: "Join a community",
      description: "For a private community this sends a join request to the moderator instead. No request body.",
      security: LOGIN,
      parameters: [communityName],
      responses: {
        200: ok("Joined, or request sent", {
          oneOf: [
            object({ isJoined: { type: "boolean", example: true }, memberCount: count }),
            object({ requested: { type: "boolean", example: true } }),
          ],
        }),
        401: UNAUTHORIZED,
        404: COMMUNITY_NOT_FOUND,
        409: fail("You are already a member"),
        500: fail("Could not join community"),
      },
    },
    delete: {
      tags: ["Communities"],
      summary: "Leave a community",
      security: LOGIN,
      parameters: [communityName],
      responses: {
        200: ok("Left", object({ isJoined: { type: "boolean", example: false }, memberCount: count })),
        400: fail("The creator can't leave the community"),
        401: UNAUTHORIZED,
        404: COMMUNITY_NOT_FOUND,
        409: fail("You are not a member"),
        500: fail("Could not leave community"),
      },
    },
  },
};

const moderationPaths = {
  "/api/moderation/{id}/approve": {
    patch: moderationAction("Approve a post", "approved: true, removed: false, spam: false"),
  },
  "/api/moderation/{id}/remove": {
    patch: moderationAction("Remove a post", "removed: true, approved: false, spam: false"),
  },
  "/api/moderation/{id}/spam": {
    patch: moderationAction("Mark a post as spam", "removed: true, spam: true, approved: false"),
  },
  "/api/moderation/{id}/flags": {
    patch: {
      tags: ["Moderation"],
      summary: "Turn a post flag on or off",
      description: "Moderator only. Flips the chosen flag. `modLabel` only works on the moderator's own posts.",
      security: LOGIN,
      parameters: [postId],
      requestBody: body(
        object({ field: { type: "string", enum: ["nsfw", "spoiler", "locked", "modLabel"] } }, ["field"]),
        { field: "nsfw" },
      ),
      responses: {
        200: ok("The updated post", ref("Post")),
        400: fail("field must be one of: nsfw, spoiler, locked, modLabel", "Invalid post ID"),
        401: UNAUTHORIZED,
        403: fail(MODS_ONLY, "You can only add the mod label to your own posts"),
        404: POST_NOT_FOUND,
        500: SERVER_ERROR,
      },
    },
  },
  "/api/moderation/comments/{commentId}/remove": {
    patch: {
      tags: ["Moderation"],
      summary: "Remove a comment",
      description: "Moderator only. The text is hidden but the comment stays in place, so its replies are kept. No request body.",
      security: LOGIN,
      parameters: [commentId],
      responses: {
        200: ok("Comment removed", object({ _id: id, removed: { type: "boolean", example: true } })),
        400: fail("Invalid comment ID"),
        401: UNAUTHORIZED,
        403: fail(MODS_ONLY),
        404: fail("Comment not found", "Post not found", "Community not found"),
        500: SERVER_ERROR,
      },
    },
  },
  "/api/communities/{name}/requests": {
    get: {
      tags: ["Moderation"],
      summary: "List join requests",
      description: "Moderator only. Oldest first.",
      security: LOGIN,
      parameters: [communityName],
      responses: {
        200: ok("People waiting to join", list("JoinRequest")),
        401: UNAUTHORIZED,
        403: fail(MODS_ONLY),
        404: COMMUNITY_NOT_FOUND,
        500: fail("Could not load join requests"),
      },
    },
  },
  "/api/communities/{name}/requests/{id}/approve": {
    post: {
      tags: ["Moderation"],
      summary: "Accept a join request",
      description: "Moderator only. The user becomes a member. No request body.",
      security: LOGIN,
      parameters: [communityName, requestId],
      responses: {
        200: ok("Accepted", object({ approved: { type: "boolean", example: true } })),
        400: fail("Invalid request ID"),
        401: UNAUTHORIZED,
        403: fail(MODS_ONLY),
        404: fail("Join request not found", "r/WebDev doesn't exist"),
        409: fail("This user is already a member"),
        500: fail("Could not approve the request"),
      },
    },
  },
  "/api/communities/{name}/requests/{id}": {
    delete: {
      tags: ["Moderation"],
      summary: "Reject a join request",
      description: "Moderator only.",
      security: LOGIN,
      parameters: [communityName, requestId],
      responses: {
        200: ok("Rejected", object({ rejected: { type: "boolean", example: true } })),
        400: fail("Invalid request ID"),
        401: UNAUTHORIZED,
        403: fail(MODS_ONLY),
        404: fail("Join request not found", "r/WebDev doesn't exist"),
        500: fail("Could not reject the request"),
      },
    },
  },
  "/api/communities/{name}/members/{username}/approve": {
    patch: {
      tags: ["Moderation"],
      summary: "Let a member post in a restricted community",
      description: "Moderator only. No request body.",
      security: LOGIN,
      parameters: [communityName, pathParam("username", "The member's username", "jana")],
      responses: {
        200: ok("Approved", object({ username: text("jana"), role: text("approved") })),
        400: fail("Only restricted communities have approved posters"),
        401: UNAUTHORIZED,
        403: fail(MODS_ONLY),
        404: fail("User not found", "This user hasn't joined the community", "r/WebDev doesn't exist"),
        409: fail("This user can already post here"),
        500: fail("Could not approve the user"),
      },
    },
  },
};

const FEED_ERROR = fail("Could not load the feed");

const feedPaths = {
  "/api/feed/foryou": {
    get: {
      tags: ["Feed"],
      summary: "For You feed",
      description: "6 posts per page, ranked by popularity, age and your interests. Guests get popular public posts.",
      security: OPTIONAL_LOGIN,
      parameters: [page, session],
      responses: { 200: ok("One page of posts", ref("FeedPage")), 500: FEED_ERROR },
    },
  },
  "/api/feed/following": {
    get: {
      tags: ["Feed"],
      summary: "Following feed",
      description: "6 posts per page, from the communities you joined.",
      security: LOGIN,
      parameters: [sort, page, session],
      responses: { 200: ok("One page of posts", ref("FeedPage")), 401: UNAUTHORIZED, 500: FEED_ERROR },
    },
  },
  "/api/feed/community/{name}": {
    get: {
      tags: ["Feed"],
      summary: "One community's feed",
      description: "6 posts per page. Here `best` gives the same order as `hot`.",
      security: OPTIONAL_LOGIN,
      parameters: [communityName, sort, page, session],
      responses: {
        200: ok("One page of posts", ref("FeedPage")),
        403: fail("r/WebDev is a private community"),
        404: COMMUNITY_NOT_FOUND,
        500: FEED_ERROR,
      },
    },
  },
};

const PROFILE_ERROR = fail("Could not process profile request");

const profilePaths = {
  "/api/profile": {
    get: {
      tags: ["Profile"],
      summary: "Get a profile",
      security: LOGIN,
      parameters: [username],
      responses: {
        200: ok("The profile", ref("Profile")),
        400: fail("Invalid username"),
        401: UNAUTHORIZED,
        404: fail("Profile not found"),
        500: PROFILE_ERROR,
      },
    },
    patch: {
      tags: ["Profile"],
      summary: "Edit your profile",
      description: "Send only the fields you want to change.",
      security: LOGIN,
      requestBody: body(
        {
          ...object({
            displayName: { type: "string", maxLength: 30 },
            bio: { type: "string", maxLength: 500 },
            avatarUrl: { type: "string", description: "http(s) URL, a path starting with `/`, or a JPG, PNG or WebP data URL" },
            bannerUrl: { type: "string", description: "Same formats as `avatarUrl`" },
          }),
          minProperties: 1,
        },
        { displayName: "Jana", bio: "Hello!" },
      ),
      responses: {
        200: ok("The updated profile", ref("Profile")),
        400: fail("Provide at least one profile field", "Invalid profile field or value", "Invalid profile image source", "Invalid JSON"),
        401: UNAUTHORIZED,
        403: fail("You can only change your own profile"),
        404: fail("Profile not found"),
        413: fail("Profile data exceeds 5 MB"),
        500: PROFILE_ERROR,
      },
    },
    delete: {
      tags: ["Profile"],
      summary: "Delete your account",
      description: "**Can't be undone.** Your posts, comments and communities stay, without your name.",
      security: LOGIN,
      responses: {
        204: NO_CONTENT,
        401: UNAUTHORIZED,
        403: fail("You can only change your own profile"),
        404: fail("Profile not found"),
        500: PROFILE_ERROR,
      },
    },
  },
  "/api/profile/posts": {
    get: {
      tags: ["Profile"],
      summary: "Get a user's posts",
      description: "Newest first, without removed posts and private communities.",
      security: LOGIN,
      parameters: [username],
      responses: {
        200: ok("The posts", list("ProfilePost")),
        400: fail("Invalid username"),
        401: UNAUTHORIZED,
        404: fail("Profile not found"),
        500: PROFILE_ERROR,
      },
    },
  },
  "/api/profile/comments": {
    get: {
      tags: ["Profile"],
      summary: "Get a user's comments",
      description: "Newest first, without removed comments and private communities.",
      security: LOGIN,
      parameters: [username],
      responses: {
        200: ok("The comments", list("ProfileComment")),
        400: fail("Invalid username"),
        401: UNAUTHORIZED,
        404: fail("Profile not found"),
        500: PROFILE_ERROR,
      },
    },
  },
};

const chatPaths = {
  "/api/chats": {
    get: {
      tags: ["Chats"],
      summary: "List your conversations",
      description: "Most recent first.",
      security: LOGIN,
      responses: {
        200: ok("The conversations", list("Conversation")),
        401: UNAUTHORIZED,
        500: fail("Could not load chats"),
      },
    },
    post: {
      tags: ["Chats"],
      summary: "Start or open a conversation",
      security: LOGIN,
      requestBody: body(object({ username: { type: "string", description: "With or without `u/`" } }, ["username"]), { username: "youssef" }),
      responses: {
        200: ok("The conversation (new or existing)", ref("Conversation")),
        400: fail("Username is required", "You cannot start a chat with yourself"),
        401: UNAUTHORIZED,
        404: fail("User u/youssef not found"),
        500: fail("Could not start chat"),
      },
    },
  },
  "/api/chats/{conversationId}/messages": {
    get: {
      tags: ["Chats"],
      summary: "Get a conversation's messages",
      description: "Oldest first. Only for people in the conversation.",
      security: LOGIN,
      parameters: [conversationId],
      responses: {
        200: ok("The messages", list("Message")),
        400: fail("Invalid conversation id"),
        401: UNAUTHORIZED,
        404: fail("Conversation not found"),
        500: fail("Could not load messages"),
      },
    },
    post: {
      tags: ["Chats"],
      summary: "Send a message",
      security: LOGIN,
      parameters: [conversationId],
      requestBody: body(object({ text: { type: "string", minLength: 1, maxLength: 2000 } }, ["text"]), { text: "Hello!" }),
      responses: {
        201: ok("Message sent", ref("Message")),
        400: fail("Message cannot be empty", "Message cannot exceed 2000 characters", "Invalid conversation id"),
        401: UNAUTHORIZED,
        404: fail("Conversation not found"),
        500: fail("Could not send message"),
      },
    },
  },
};

const otherPaths = {
  "/api/search": {
    get: {
      tags: ["Search"],
      summary: "Search communities and users",
      description: "Matches any part of the name. Returns up to 5 of each; an empty `q` returns empty lists.",
      parameters: [queryParam("q", "Text to search for", { type: "string" })],
      responses: {
        200: ok(
          "Matches",
          object({
            communities: {
              type: "array",
              items: object({ _id: id, name: text("WebDev"), description: { type: "string" }, memberCount: count }),
            },
            users: list("Author"),
          }),
        ),
        500: fail("Search failed"),
      },
    },
  },
  "/api/health": {
    get: {
      tags: ["Health"],
      summary: "Check that the server is running",
      responses: {
        200: ok("Running", object({ status: text("ok") })),
        429: fail("Too many requests. Please try again later."),
      },
    },
  },
};

// ---------- The document ----------

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "Reddit Clone API",
    version: "1.1.0",
    description: [
      "REST API of the Reddit clone (Express, MongoDB).",
      "",
      "**Trying the locked routes:** run `POST /api/auth/login`, copy `accessToken`, press **Authorize** and paste it. " +
        "The token lasts 15 minutes; get a new one with `POST /api/auth/refresh`. Routes that also work for guests use the token when there is one.",
      "",
      '**Errors** always look like `{ "error": "message" }`. When a status has several possible messages, they are separated by ` / `.',
    ].join("\n"),
  },
  servers: [{ url: "/", description: "This server" }],
  tags: [
    { name: "Auth", description: "Signup and login" },
    { name: "Posts", description: "Create, read, edit, delete and vote" },
    { name: "AI", description: "Summaries and translations with Gemini" },
    { name: "Comments", description: "Comments, replies and votes" },
    { name: "Communities", description: "Create, browse, join and leave" },
    { name: "Moderation", description: "Only for a community's moderator (its creator)" },
    { name: "Feed", description: "Ranked posts, page by page" },
    { name: "Profile", description: "Profiles and account" },
    { name: "Chats", description: "One-to-one messages" },
    { name: "Search" },
    { name: "Health" },
  ],
  paths: {
    ...authPaths,
    ...postPaths,
    ...aiPaths,
    ...commentPaths,
    ...communityPaths,
    ...moderationPaths,
    ...feedPaths,
    ...profilePaths,
    ...chatPaths,
    ...otherPaths,
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas,
  },
};