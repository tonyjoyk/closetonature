// Small stateful demos for the kit page only (src/pages/dev/kit.astro). Not used by the site.
import { useState } from 'preact/hooks';
import registry from '../../../../states/registry.json';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { Dialog } from '../Dialog';
import { Popover } from '../Popover';
import { ScoreCard } from '../ScoreCard';
import { Tag } from '../Tag';
import { Tile } from '../Tile';

/** The kit's sample state: the registry's default. */
const KIT_STATE = registry.states.find((s) => s.slug === registry.default)!.name;

const GROUPS = [
  { id: 'all', label: 'All', count: undefined },
  { id: 'mammals', label: 'Mammals', count: 15 },
  { id: 'birds', label: 'Birds', count: 15 },
  { id: 'reptiles', label: 'Reptiles', count: 6 },
  { id: 'amphibians', label: 'Amphibians', count: 4 },
] as const;

export function KitChips() {
  const [on, setOn] = useState<string>('all');
  return (
    <div class="kit-row" role="group" aria-label="Animal group">
      {GROUPS.map((g) => (
        <Chip key={g.id} pressed={on === g.id} count={g.count} onClick={() => setOn(g.id)}>
          {g.label}
        </Chip>
      ))}
    </div>
  );
}

export function KitDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} data-testid="kit-open-dialog">
        Open the dialog
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Flag Great hornbill for review"
        closeLabel="Close"
        actions={
          <>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Send
            </Button>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
          </>
        }
      >
        <p class="ui-quiet">Tell us what looks wrong. We read every flag.</p>
        <label class="ui-field">
          <span class="ui-field-label">Add a note</span>
          <textarea class="ui-textarea" />
        </label>
      </Dialog>
    </>
  );
}

// Compositions that pass one component into another, written here so the kit page uses the
// components the same way the app does.

export function KitScores({ idPrefix = 'kit', withPopover = true }: { idPrefix?: string; withPopover?: boolean }) {
  return (
    <>
      <ScoreCard
        id={`${idPrefix}-s1`}
        label="Chance of spotting"
        word="Hard to spot"
        value={4}
        readout="4 out of 10"
        tag={<Tag>Draft</Tag>}
        info={
          withPopover ? (
            <Popover label="About the chance of spotting" title="How we work out this score">
              <p>This is an editor's estimate for the demo. It is not a promise.</p>
            </Popover>
          ) : undefined
        }
        action={
          <a class="ui-link" href="#kit-panel">
            (how?)
          </a>
        }
      />
      <ScoreCard
        id={`${idPrefix}-s2`}
        label="Risk of extinction"
        word="Vulnerable"
        value={5}
        readout="5 out of 10"
        info={
          withPopover ? (
            <Popover label="About the risk of extinction" title="What this means">
              <p>Risk is about the animal, not about danger to you.</p>
            </Popover>
          ) : undefined
        }
        action={
          <a class="ui-link" href="#kit-panel">
            What this means
          </a>
        }
        note="IUCN Red List, worldwide"
      />
      <ScoreCard
        id={`${idPrefix}-s3`}
        label="Population trend"
        word="Falling"
        info={
          withPopover ? (
            <Popover label="About the population trend" title="Whose trend this is">
              <p>This is the worldwide trend. We do not have counts for {KIT_STATE} yet.</p>
            </Popover>
          ) : undefined
        }
        action={
          <a class="ui-link" href="#kit-panel">
            (see trend)
          </a>
        }
        note="Worldwide"
      />
    </>
  );
}

export function KitDraftTile() {
  return <Tile href="#kit-tiles" slug="kit-d" name="Wayanad bush frog" words="Hard to spot · Not assessed yet" meta="Lives in 1 park" noPhotoLabel="No photo yet" tag={<Tag>Draft</Tag>} />;
}

export function KitDialogStatic() {
  return (
    <Dialog
      open
      modal={false}
      onClose={() => {}}
      title="Flag Great hornbill for review"
      closeLabel="Close"
      actions={
        <>
          <Button variant="primary">Send</Button>
          <Button>Cancel</Button>
        </>
      }
    >
      <p class="ui-quiet">Tell us what looks wrong. We read every flag.</p>
      <label class="ui-field">
        <span class="ui-field-label">Add a note</span>
        <textarea class="ui-textarea" />
      </label>
      <label class="ui-field">
        <span class="ui-field-label">
          Your email <span class="ui-field-hint">(optional, only if you would like a reply)</span>
        </span>
        <input class="ui-input ui-input--square" type="email" />
      </label>
    </Dialog>
  );
}
