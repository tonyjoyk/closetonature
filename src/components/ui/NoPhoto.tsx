// NoPhoto (T03): what a photo area shows when there is no photo (S15). Fills its parent.

export function NoPhoto({ label }: { /** for example "No photo yet" */ label: string }) {
  return (
    <span class="ui-nophoto">
      <svg viewBox="0 0 52 30" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 27C6 14 18 3 33 3c7 0 12 3 17 8-6 9-17 15-32 15H2Z" />
        <path d="M2 27 26 12" />
        <circle cx="40" cy="10.5" r="1.25" fill="currentColor" />
      </svg>
      <span class="ui-nophoto-text">{label}</span>
    </span>
  );
}
