const PALETTE = ["av-a", "av-b", "av-c", "av-d", "av-e", "av-f"];

function paletteFor(uid) {
  let h = 0;
  for (let i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) % PALETTE.length;
  return PALETTE[h];
}

export default function CandidateAvatar({ uid, name, photoDataUrl, size = 56, crown = false }) {
  const initials = (name || "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className={`avatar ${photoDataUrl ? "" : paletteFor(uid || name || "x")}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        backgroundImage: photoDataUrl ? `url(${photoDataUrl})` : undefined,
      }}
    >
      {!photoDataUrl && initials}
      {crown && <span className="crown">👑</span>}
    </div>
  );
}
