// On-screen text for Flag for review (S10, S18) and the pre-filled GitHub issue (rule C-5). Owned by T11.

export const REASONS = [
  { id: 'fact', label: 'A fact or number is wrong' },
  { id: 'map', label: 'The map shows the wrong place' },
  { id: 'photo', label: 'The photo is wrong' },
  { id: 'how-to-spot', label: 'How to spot needs changes' },
  { id: 'other', label: 'Something else' },
] as const;

export const flag = {
  title: (animal: string | null) => (animal ? `Flag ${animal} for review` : 'Flag for review'),
  intro: 'Tell us what looks wrong. We read every flag.',
  close: 'Close',
  reasonLegend: 'What looks wrong?',
  noteLabel: 'Add a note',
  noteHint: 'Up to 1,000 characters.',
  noteError: 'Please add a note so we know what to check.',
  emailLabel: 'Your email',
  emailHint: '(optional, only if you would like a reply)',
  emailError: 'That email address does not look right. Check it, or leave it empty.',
  send: 'Send',
  sending: 'Sending',
  cancel: 'Cancel',
  /** the button says the account too (owner, 6 Dec 2026) */
  github: 'Continue on GitHub (needs an account)',
  pageNote: 'We add the page and section for you.',
  privacy:
    'Your note goes into a spreadsheet that only the project owner can open. Your email is optional and is deleted once the flag is closed.',
  /** at the top of the form, before anything is typed (owner, 6 Dec 2026) */
  githubNote: 'Needs a GitHub account. This form opens GitHub, where you send your flag.',
  githubPrivacy: 'Your note will be public on GitHub. Leave out anything personal.',
  failed: "We couldn't send your flag. Please try again.",
  limit: "You've already sent 5 flags in the last hour. Please try again later.",
  sentTitle: 'Thanks. We got your flag.',
  sentBody: "We'll look at it and fix what is wrong.",
  githubOpenedTitle: 'GitHub is open in a new tab.',
  githubOpenedBody: "Your flag isn't sent until you submit it there.",
  honeypotLabel: 'Website',
};

// The pre-filled GitHub issue used when no spreadsheet endpoint is set.
export const issue = {
  host: 'https://github.com',
  title: (animal: string | null) => (animal ? `Flag for review: ${animal}` : 'Flag for review'),
  lines: {
    animal: 'Animal',
    section: 'Section',
    reason: 'What looks wrong',
    note: 'Note',
    page: 'Page',
    version: 'Data version',
    footer: 'Sent from the Flag for review form. The email address is left out on purpose.',
  },
};
