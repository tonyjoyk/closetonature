// On-screen text for the roaming animals (rule C-5). Owned by T13.
// Short, complete sentences. Indian spelling. Every number has a word next to it.

export const roam = {
  /** The control with the map controls. Its words say what a press does. */
  pause: 'Pause animals',
  play: 'Play animals',
  pauseTip: 'Stop the animals on the map',
  playTip: 'Let the animals on the map move',

  /**
   * Name of a roaming animal: its button's name for screen readers and the tag shown on focus and
   * under the pointer (ACC-5, INT-1). A roamer means "lives in this park", never a sighting (NEV-6).
   */
  animal: (animal: string) => animal,
  atPark: (park: string) => `at ${park}`,

  /** Read after the map's own hint, for people who move with the arrow keys. */
  hint: 'After the last park, the arrow keys move to the animals that walk on the map. Press Enter to open an animal.',
};
