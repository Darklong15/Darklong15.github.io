export function mountHeroTerminal(root: HTMLElement) {
  const tabList = root.querySelector<HTMLElement>('[data-terminal-tabs]');
  if (!tabList) return;

  const tabs = Array.from(tabList.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const panels = root.querySelectorAll<HTMLElement>('[role="tabpanel"]');

  const selectTab = (tab: HTMLButtonElement) => {
    const panelId = tab.getAttribute('aria-controls');
    for (const candidate of tabs) {
      candidate.setAttribute('aria-selected', String(candidate === tab));
      candidate.tabIndex = candidate === tab ? 0 : -1;
    }
    for (const panel of panels) {
      panel.hidden = panel.id !== panelId;
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      let nextIndex;
      switch (event.key) {
        case 'ArrowLeft': nextIndex = (index + tabs.length - 1) % tabs.length; break;
        case 'ArrowRight': nextIndex = (index + 1) % tabs.length; break;
        case 'Home': nextIndex = 0; break;
        case 'End': nextIndex = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      const nextTab = tabs[nextIndex];
      selectTab(nextTab);
      nextTab.focus();
    });
  });

  tabList.hidden = false;
}
