const KEY = "recentPosts";
const MAX = 5;

export function getRecentPosts() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

export function addRecentPost(post) {
    if (!post?._id) return;

    const existing = getRecentPosts();
    const prev = existing.find((p) => p.id === String(post._id));
    const communityName =
        typeof post.community === "object" && post.community?.name
            ? post.community.name
            : typeof post.community === "string" && !/^[a-f0-9]{24}$/i.test(post.community)
              ? post.community
              : prev?.community || "reddit";

    const entry = {
        id: String(post._id),
        title: post.title || prev?.title || "",
        community: communityName,
        image:
            typeof post.image === "string" && post.image.length < 250000
                ? post.image
                : prev?.image || "",
        score: post.score ?? prev?.score ?? 0,
        commentCount: post.commentCount ?? prev?.commentCount ?? 0,
        createdAt: post.createdAt || prev?.createdAt || new Date().toISOString(),
    };

    const others = existing.filter((p) => p.id !== entry.id);
    const updated = [entry, ...others].slice(0, MAX);

    try {
        localStorage.setItem(KEY, JSON.stringify(updated));
    } catch {
        try {
            const withoutImage = [{ ...entry, image: "" }, ...others].slice(0, MAX);
            localStorage.setItem(KEY, JSON.stringify(withoutImage));
        } catch {
            return;
        }
    }

    window.dispatchEvent(new Event("recent-posts-changed"));
}

export function clearRecentPosts() {
    try {
        localStorage.removeItem(KEY);
    } catch {
        return;
    }
    window.dispatchEvent(new Event("recent-posts-changed"));
}
