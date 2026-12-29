// Fluent Emoji (Microsoft, MIT): public/art/fluent-emoji-license.txt.
// Um único arquivo local deixa as imagens disponíveis inclusive no modo offline.
const atlas = Array.from(
  "🛏🪥🍎👕📚📖⚽🧹" + "🛁😁🧸📵😴🎁🏃🎯" + "⭐🏆💧🎨🐶🌱🎸🚲" + "📝🍽🎒🧦🌙☀🤗✨" +
  "🚀🦸🔟⚙💯🔥⚡🌈" + "🏅🛍🎉😂🪴🤸✍💬" + "🍓🎤🙏🖍🌟🧢🎀🌸"
);

export function TaskIcon({ value }: { value: string }) {
  const cell = atlas.indexOf(value.replaceAll("\uFE0F", ""));
  if (cell < 0) return <>{value}</>;
  return <span role="img" aria-label={value} className="task-icon" style={{
    backgroundPosition: `${100 * (cell % 8) / 7}% ${100 * Math.floor(cell / 8) / 6}%`,
  }}/>;
}

export function TaskText({ value }: { value: string }) {
  const lastSpace = value.lastIndexOf(" ");
  if (lastSpace < 0) return <>{value}</>;
  const end = value.slice(lastSpace + 1);
  return <>{value.slice(0, lastSpace + 1)}<TaskIcon value={end}/></>;
}
