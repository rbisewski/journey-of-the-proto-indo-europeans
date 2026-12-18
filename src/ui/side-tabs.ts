import { msg } from '../i18n/index.ts';
import { h } from './dom.ts';

export interface SideTab {
  readonly label: string;
  readonly panel: HTMLElement;
}

/**
 * WAI-ARIA tabs over the side panels. Arrow keys move between tabs and are stopped here,
 * so they do not also step the timeline (which listens on `document`).
 */
export function mountSideTabs(tablist: HTMLElement, tabs: readonly SideTab[]): void {
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', msg('tabs.label'));

  const buttons = tabs.map(({ label, panel }, i) => {
    panel.setAttribute('role', 'tabpanel');
    // Focusable panel (WAI-ARIA tabs pattern): scrollable content is reachable by keyboard
    // even when it contains no interactive elements, e.g. the About text.
    panel.tabIndex = 0;
    const button = h('button', { type: 'button', role: 'tab', id: `tab-${panel.id}`, 'aria-controls': panel.id }, label);
    panel.setAttribute('aria-labelledby', button.id);
    button.addEventListener('click', () => select(i));
    return button;
  });

  const select = (index: number) => {
    tabs.forEach(({ panel }, i) => {
      const selected = i === index;
      buttons[i]!.setAttribute('aria-selected', String(selected));
      buttons[i]!.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
  };

  tablist.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    const current = buttons.findIndex((b) => b.getAttribute('aria-selected') === 'true');
    const next = (current + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    select(next);
    buttons[next]!.focus();
  });

  tablist.replaceChildren(...buttons);
  select(0);
}
