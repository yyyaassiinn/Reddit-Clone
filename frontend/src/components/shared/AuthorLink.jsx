import { Link } from "react-router-dom";

export default function AuthorLink({ author }) {
    const username = typeof author === "string" ? author : author?.username;
    if (!username) return <span>[deleted]</span>;

    return <Link to={`/user/${encodeURIComponent(username)}`}>u/{username}</Link>;
}
