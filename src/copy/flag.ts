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
  intro: 'Tell us what looks wrong. We check every flag.',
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
  github: 'Continue on GitHub',
  pageNote: 'We add the page and section for you.',
  privacy:
    'Your note goes into a spreadsheet that only the project owner can open. Your email is optional and is deleted once the flag is closed.',
  githubNote: 'This opens GitHub. You need a GitHub account.',
  githubPrivacy: 'Your note will be public on GitHub. We leave your email out.',
  failed: 'We could not send your note. Please try again.',
  limit: 'You have already sent 5 notes in the last hour. Please try again later.',
  sentTitle: 'Thanks. We got your note.',
  sentBody: "We'll check it and fix anything that's wrong.",
  githubOpenedTitle: 'GitHub is open in a new tab.',
  githubOpenedBody: 'Your note is not sent until you submit it there.',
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
