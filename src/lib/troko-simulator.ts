const pomodoroDuration = 25 * 60_000;

export function mountTrokoSimulator(root: HTMLElement) {
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-troko-view]'));
  const panels = root.querySelectorAll<HTMLElement>('[role="tabpanel"]');
  const states = root.querySelectorAll<HTMLButtonElement>('[data-troko-state]');
  const badge = root.querySelector<HTMLElement>('[data-troko-badge]');
  const clock = root.querySelector<HTMLElement>('[data-troko-clock]');
  const toggle = root.querySelector<HTMLButtonElement>('[data-troko-toggle]');
  const reset = root.querySelector<HTMLButtonElement>('[data-troko-reset]');
  const tasks = Array.from(root.querySelectorAll<HTMLInputElement>('[data-troko-task]'));
  const count = root.querySelector<HTMLElement>('[data-troko-count]');
  if (!badge || !clock || !toggle || !reset || !count) return;

  const selectView = (tab: HTMLButtonElement) => {
    const view = tab.dataset.trokoView;
    if (!view) return;

    root.dataset.view = view;
    badge.textContent = view === 'face' ? `Rostro · ${root.dataset.state}` : tab.textContent?.trim() ?? '';
    for (const candidate of tabs) {
      candidate.setAttribute('aria-selected', String(candidate === tab));
      candidate.tabIndex = candidate === tab ? 0 : -1;
    }
    for (const panel of panels) {
      panel.hidden = panel.id !== tab.getAttribute('aria-controls');
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectView(tab));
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
      selectView(nextTab);
      nextTab.focus();
    });
  });

  for (const button of states) {
    button.addEventListener('click', () => {
      const state = button.dataset.trokoState;
      if (!state) return;
      root.dataset.state = state;
      badge.textContent = `Rostro · ${state}`;
      for (const candidate of states) {
        candidate.setAttribute('aria-pressed', String(candidate === button));
      }
    });
  }

  const updateTaskCount = () => {
    const done = tasks.filter((task) => task.checked).length;
    count.textContent = `${tasks.length - done} abiertas · ${done} hechas`;
  };
  tasks.forEach((task) => task.addEventListener('change', updateTaskCount));
  updateTaskCount();

  let remaining = pomodoroDuration;
  let deadline = 0;
  let interval: ReturnType<typeof setInterval> | undefined;

  const renderTime = () => {
    const seconds = Math.ceil(remaining / 1_000);
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    const time = `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
    if (clock.textContent !== time) clock.textContent = time;
  };

  const stop = () => {
    if (interval !== undefined) clearInterval(interval);
    interval = undefined;
    toggle.textContent = 'Iniciar';
  };

  const tick = () => {
    remaining = Math.max(0, deadline - Date.now());
    renderTime();
    if (remaining === 0) stop();
  };

  toggle.addEventListener('click', () => {
    if (interval !== undefined) {
      tick();
      stop();
      return;
    }
    if (remaining === 0) {
      remaining = pomodoroDuration;
      renderTime();
    }
    deadline = Date.now() + remaining;
    interval = setInterval(tick, 250);
    toggle.textContent = 'Pausar';
  });

  reset.addEventListener('click', () => {
    stop();
    remaining = pomodoroDuration;
    renderTime();
  });

  for (const controls of root.querySelectorAll<HTMLElement>('[data-troko-controls]')) {
    controls.hidden = false;
  }
}
