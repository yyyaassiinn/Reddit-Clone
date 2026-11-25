
export default function CommunityCard({ name, description }) {
    return (
    <div className="cc-card">
      <div className="cc-card__banner" />
      <div className="cc-card__body">
        <div className="cc-card__head">
          <span className="cc-card__icon">r/</span>
          <div>
            <div className="cc-card__name">r/{name || "communityname"}</div>
            <small>1 weekly visitor · 1 weekly contributor</small>
          </div>
        </div>
        <p>{description || "Your community description"}</p>
      </div>
    </div>
  );
}