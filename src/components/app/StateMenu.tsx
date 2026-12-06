// The state menu in the header (G6b item 6): the state's name is a menu button, "Kerala", "Goa", the current
// one ticked; choosing one goes to that state's home. Before the island runs (or without script) it is plain
// links, so every state is one click away. Keys and screen readers as for the sort menu (ui/Menu.tsx).
import { useEffect, useState } from 'preact/hooks';
import { site } from '../../copy/site';
import { regionPath, url } from '../../lib/url';
import { Menu } from '../ui/Menu';

interface Props {
  current: string;
  states: { slug: string; name: string }[];
}

export default function StateMenu({ current, states }: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const items = states.map((s) => ({ id: s.slug, label: s.name, href: url(regionPath(s.slug)) }));
  const now = states.find((s) => s.slug === current) ?? states[0];
  if (!ready) {
    return (
      <nav class="state-links" aria-label={site.stateMenu}>
        {items.map((i) => (
          <a href={i.href} aria-current={i.id === current ? 'page' : undefined}>
            {i.label}
          </a>
        ))}
      </nav>
    );
  }
  return <Menu label={site.stateMenu} trigger={now.name} triggerKind="text" items={items} selectedId={current} align="start" />;
}
