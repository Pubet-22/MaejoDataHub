export default function SpecimenCard({ position, code, visibility, title, meta }) {
  const badgeClass =
    visibility === "PUBLIC" ? "specimen-card__badge--public" : "specimen-card__badge--private";
  const badgeLabel = visibility === "PUBLIC" ? "Public" : "Private";

  return (
    <div className={`specimen-card ${position}`}>
      <div className="specimen-card__row">
        <span className="specimen-card__code">{code}</span>
        <span className={`specimen-card__badge ${badgeClass}`}>{badgeLabel}</span>
      </div>
      <p className="specimen-card__title">{title}</p>
      <p className="specimen-card__meta">{meta}</p>
    </div>
  );
}
