// SkeletonTile (T03): the still, grey stand-in for a tile while the list loads (S15). No spinner, no motion.
// It is hidden from screen readers; the list that holds it says "Loading" once, in words.

export function SkeletonTile({ compact = false }: { compact?: boolean }) {
  return (
    <div class="ui-skel" data-compact={compact ? 'true' : undefined} aria-hidden="true">
      <div class="ui-skel-photo" />
      <div class="ui-skel-lines">
        <div class="ui-skel-line" />
        <div class="ui-skel-line" />
        <div class="ui-skel-line" />
      </div>
    </div>
  );
}
