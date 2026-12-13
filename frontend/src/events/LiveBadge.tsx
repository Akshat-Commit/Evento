/**
 * "Live now": a danger-soft pill with a softly pulsing red dot (DESIGN.md, Motion), for a show that has
 * started and is still on. It reads on pearl and on obsidian alike.
 */
export default function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-2.5 py-1 text-caption font-medium text-danger">
      <span aria-hidden="true" className="size-2 rounded-full bg-danger motion-safe:animate-pulse" />
      Live now
    </span>
  )
}
