import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { mountHeroTerminal } from '../src/lib/hero-terminal.ts';
import { mountTrokoSimulator } from '../src/lib/troko-simulator.ts';

// Run after the Astro build: node --test tests/portfolio.test.mjs
const index = new URL('../dist/index.html', import.meta.url);
const html = await readFile(index, 'utf8');
const endpoint = 'https://api.github.com/repos/Darklong15/ia-personal/releases/latest';
const releaseBase = 'https://github.com/Darklong15/ia-personal/releases/tag/';
const fallbackTag = 'v0.4.0';
const release = {
  tag_name: 'v0.5.0',
  html_url: `${releaseBase}v0.5.0`,
  published_at: '2026-12-21T00:00:00Z',
};

const scripts = await Promise.all([...html.matchAll(/<script\b([^>]*)>(.*?)<\/script>/gs)]
  .map(([, attributes, content]) => {
    const src = attributes.match(/\bsrc="(\/[^"]+)"/)?.[1];
    return src ? readFile(new URL(`.${src}`, index), 'utf8') : content;
  }));
const script = scripts.find((content) => content.includes(endpoint));
assert.ok(script, 'El HTML debe cargar el script de última release');

test('el HTML entrega la ficha estática y los repositorios curados en orden', () => {
  const featured = html.match(/<article class="featured panel".*?<\/article>/s)?.[0];
  assert.ok(featured);
  assert.match(featured, /href="https:\/\/github\.com\/Darklong15\/ia-personal\/releases\/tag\/v0\.4\.0"/);
  assert.match(featured, /data-release-tag>v0\.4\.0<\/span>/);
  assert.match(featured, /Cifras de v0\.4\.0/);
  assert.deepEqual([...featured.matchAll(/<strong>(\d+)<\/strong>/g)].map(([, value]) => Number(value)), [0, 368, 7, 4]);

  const list = html.match(/<ul class="card-grid repo-list">(.*?)<\/ul>/s)?.[1];
  assert.ok(list);
  const names = [...list.matchAll(/<h4><a [^>]+>([^<]+)</g)].map(([, name]) => name.trim());
  assert.deepEqual(names, ['ia-personal', 'Darklong15.github.io']);
  assert.ok(!list.includes('Asistente de IA local-first'));
});

test('la ficha conserva el diagrama de arquitectura con un marcador único', () => {
  const diagrams = [...html.matchAll(/<svg\b[^>]*>.*?<\/svg>/gs)].map(([svg]) => svg);
  const diagram = diagrams.find((svg) => svg.includes('>Arquitectura de ia-personal</title>'));
  assert.ok(diagram);
  assert.match(diagram, /<marker\b[^>]* id="troko-arrow"/);
  assert.ok(diagram.includes('marker-end="url(#troko-arrow)"'));
  assert.equal([...html.matchAll(/\sid="troko-arrow"/g)].length, 1);
});

const terminalCommands = [
  ['doctor', 'doctor', 'doctor'],
  ['orchestrate', 'orchestrate --branch main', 'orchestrate-run --branch main'],
  ['brief', 'brief', 'brief --workspace portfolio-web'],
];

test('el Hero entrega la terminal con tres comandos y la salida de doctor visible sin JavaScript', () => {
  const terminal = html.match(/<section\b[^>]*\bdata-hero-terminal[ >].*?<\/section>/s)?.[0];
  assert.ok(terminal);
  assert.match(terminal, /id="hero-terminal-title"[^>]*>.*ia-personal · governed runtime<\/h2>/);
  assert.match(terminal, /<div\b[^>]*data-terminal-tabs[^>]*role="tablist"[^>]*\shidden[\s>]/);

  for (const [id, label, command] of terminalCommands) {
    const tab = terminal.match(new RegExp(`<button[^>]*id="terminal-tab-${id}"[^>]*>[^<]*</button>`))?.[0];
    const panel = terminal.match(new RegExp(`<div[^>]*id="terminal-panel-${id}"[^>]*>.*?</div>`, 's'))?.[0];
    assert.ok(tab && panel);
    const selected = id === 'doctor';
    assert.match(tab, new RegExp(`aria-selected="${selected}"[^>]*>\\s*${label}\\s*<`));
    assert.match(tab, new RegExp(`aria-controls="terminal-panel-${id}"`));
    assert.match(panel, new RegExp(`aria-labelledby="terminal-tab-${id}"`));
    assert.equal(/\shidden[\s=>]/.test(panel.slice(0, panel.indexOf('>') + 1)), !selected);
    assert.equal(panel.match(/<code\b[^>]*>([^<]+)<\/code>/)?.[1], `python -m ai_workspace.cli ${command}`);
  }

  assert.match(terminal, /core: Python 3\.11\+ \(0 external deps\)/);
  assert.match(terminal, /tests: 368 passing \(CI 3\.11\/3\.12\/3\.13\)/);
  assert.match(terminal, /catalog: 7 Agent Skills · 4 providers/);
  assert.match(terminal, /class="terminal__line--ok"[^>]*>network: loopback 127\.0\.0\.1 · audit ledger v2 OK/);
  assert.match(terminal, /class="terminal__line--blocked"[^>]*>STATUS: BLOCKED \(FAIL-CLOSED\)/);
  assert.match(terminal, /mode: read-only · zero cloud leak/);
  assert.deepEqual([...terminal.matchAll(/<li\b[^>]*>([^<]+)<\/li>/g)].map(([, value]) => value), [
    'v0.4.0', '368 tests passing', '0 external deps',
  ]);
  assert.ok(scripts.some((content) => content.includes('[data-hero-terminal]')));
});

const trokoViews = [
  ['face', 'Rostro'],
  ['pomodoro', 'Pomodoro'],
  ['today', 'Hoy'],
  ['habits', 'Hábitos'],
  ['reminders', 'Recordatorios'],
];
const trokoStates = ['idle', 'listening', 'thinking', 'speaking'];

test('la ficha renderiza las cinco vistas de Troko y el rostro speaking como vista inicial', () => {
  const featured = html.match(/<article class="featured panel".*?<\/article>/s)?.[0];
  const simulator = featured?.match(/<section\b[^>]*\bdata-troko[ >].*?<\/section>/s)?.[0];
  assert.ok(simulator);
  assert.match(simulator, />Troko 240×240<\/h3>/);
  assert.match(simulator, /data-view="face" data-state="speaking"/);
  assert.match(simulator, />Rostro · speaking<\/span>/);
  assert.match(simulator, /role="tablist"/);

  for (const [id, label] of trokoViews) {
    const tab = simulator.match(new RegExp(`<button[^>]*data-troko-view="${id}"[^>]*>[^<]*</button>`))?.[0];
    const panel = simulator.match(new RegExp(`<div[^>]*id="troko-panel-${id}"[^>]*>`))?.[0];
    assert.ok(tab && panel);
    assert.match(tab, new RegExp(`aria-controls="troko-panel-${id}"`));
    assert.match(tab, new RegExp(`aria-selected="${id === 'face'}"[^>]*>\\s*${label}\\s*<`));
    assert.match(panel, new RegExp(`aria-labelledby="troko-tab-${id}"`));
    assert.equal(/\shidden[\s=>]/.test(panel), id !== 'face');
  }
  for (const state of trokoStates) {
    assert.match(simulator, new RegExp(`data-troko-state="${state}" aria-pressed="${state === 'speaking'}"[^>]*>${state}<`));
  }
  assert.match(simulator, /25:00/);
  assert.match(simulator, /3 abiertas · 0 hechas/);
  assert.match(simulator, /18:00<\/time> · Revisar PR/);
  assert.match(simulator, /20:00<\/time> · Respaldo local/);
  assert.ok(scripts.some((content) => content.includes('[data-troko-view]')));
});

function interactiveElement(properties = {}, initialAttributes = {}) {
  const attributes = new Map(Object.entries(initialAttributes));
  return Object.assign(new EventTarget(), {
    getAttribute: (name) => attributes.get(name),
    setAttribute: (name, value) => attributes.set(name, value),
    focus() { this.focused = true; },
  }, properties);
}

test('la terminal cambia de comando con clic, flechas, Inicio y Fin', () => {
  const panels = terminalCommands.map(([id], index) => interactiveElement({
    id: `terminal-panel-${id}`,
    hidden: index !== 0,
  }));
  const tabs = panels.map(({ id }, index) => interactiveElement(
    { tabIndex: index === 0 ? 0 : -1 },
    { 'aria-controls': id, 'aria-selected': String(index === 0) },
  ));
  const tabList = { hidden: true, querySelectorAll: () => tabs };
  mountHeroTerminal({
    querySelector: (selector) => selector === '[data-terminal-tabs]' ? tabList : null,
    querySelectorAll: (selector) => selector === '[role="tabpanel"]' ? panels : [],
  });
  assert.equal(tabList.hidden, false);

  function assertSelection(index) {
    assert.deepEqual(tabs.map((tab) => tab.getAttribute('aria-selected')), tabs.map((_, i) => String(i === index)));
    assert.deepEqual(tabs.map(({ tabIndex }) => tabIndex), tabs.map((_, i) => i === index ? 0 : -1));
    assert.deepEqual(panels.map(({ hidden }) => hidden), panels.map((_, i) => i !== index));
  }

  assertSelection(0);
  tabs[1].dispatchEvent(new Event('click'));
  assertSelection(1);

  for (const [from, key, to] of [[1, 'End', 2], [2, 'ArrowRight', 0], [0, 'ArrowLeft', 2], [2, 'Home', 0]]) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
    tabs.forEach((tab) => { tab.focused = false; });
    tabs[from].dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    assert.equal(tabs[to].focused, true);
    assertSelection(to);
  }
});

function mountTroko() {
  const tabs = trokoViews.map(([id, textContent]) => interactiveElement(
    { dataset: { trokoView: id }, textContent },
    { 'aria-controls': `troko-panel-${id}` },
  ));
  const panels = trokoViews.map(([id]) => interactiveElement({ id: `troko-panel-${id}` }));
  const states = trokoStates.map((state) => interactiveElement({ dataset: { trokoState: state } }));
  const tasks = Array.from({ length: 3 }, () => interactiveElement({ checked: false }));
  const controls = [interactiveElement({ hidden: true }), interactiveElement({ hidden: true })];
  const badge = interactiveElement();
  const count = interactiveElement();
  const clock = interactiveElement({ textContent: '25:00' });
  const toggle = interactiveElement({ textContent: 'Iniciar' });
  const reset = interactiveElement();
  const elements = {
    '[data-troko-view]': tabs,
    '[role="tabpanel"]': panels,
    '[data-troko-state]': states,
    '[data-troko-task]': tasks,
    '[data-troko-controls]': controls,
    '[data-troko-badge]': [badge],
    '[data-troko-count]': [count],
    '[data-troko-clock]': [clock],
    '[data-troko-toggle]': [toggle],
    '[data-troko-reset]': [reset],
  };
  const root = {
    dataset: { view: 'face', state: 'speaking' },
    querySelector: (selector) => elements[selector]?.[0],
    querySelectorAll: (selector) => elements[selector] ?? [],
  };
  mountTrokoSimulator(root);
  return { root, tabs, panels, states, badge, tasks, count, controls, clock, toggle, reset };
}

test('Troko cambia de vista con clic y teclado, conserva el rostro y cuenta las tareas', () => {
  const { root, tabs, panels, states, badge, tasks, count, controls } = mountTroko();
  assert.ok(controls.every((group) => !group.hidden));
  states[2].dispatchEvent(new Event('click'));
  assert.equal(root.dataset.state, 'thinking');
  assert.equal(badge.textContent, 'Rostro · thinking');
  assert.deepEqual(states.map((button) => button.getAttribute('aria-pressed')), ['false', 'false', 'true', 'false']);

  tabs[2].dispatchEvent(new Event('click'));
  assert.equal(root.dataset.view, 'today');
  assert.equal(badge.textContent, 'Hoy');
  assert.deepEqual(panels.map(({ hidden }) => hidden), [true, true, false, true, true]);
  assert.deepEqual(tabs.map(({ tabIndex }) => tabIndex), [-1, -1, 0, -1, -1]);
  assert.equal(tabs[2].getAttribute('aria-selected'), 'true');

  tasks[1].checked = true;
  tasks[1].dispatchEvent(new Event('change'));
  assert.equal(count.textContent, '2 abiertas · 1 hechas');

  for (const [from, key, to] of [[2, 'End', 4], [4, 'ArrowRight', 0], [0, 'ArrowLeft', 4], [4, 'Home', 0]]) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
    tabs[from].dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    assert.equal(tabs[to].focused, true);
    assert.equal(tabs[to].getAttribute('aria-selected'), 'true');
    assert.equal(panels[to].hidden, false);
  }
  assert.equal(badge.textContent, 'Rostro · thinking');
});

test('Pomodoro inicia, pausa, reanuda, reinicia y se detiene al llegar a cero', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'] });
  const { clock, toggle, reset } = mountTroko();
  const click = () => new Event('click');
  assert.equal(clock.textContent, '25:00');

  toggle.dispatchEvent(click());
  assert.equal(toggle.textContent, 'Pausar');
  t.mock.timers.tick(1_000);
  assert.equal(clock.textContent, '24:59');

  toggle.dispatchEvent(click());
  assert.equal(toggle.textContent, 'Iniciar');
  t.mock.timers.tick(5_000);
  assert.equal(clock.textContent, '24:59');

  toggle.dispatchEvent(click());
  t.mock.timers.tick(1_000);
  assert.equal(clock.textContent, '24:58');
  reset.dispatchEvent(click());
  t.mock.timers.tick(1_000);
  assert.equal(clock.textContent, '25:00');
  assert.equal(toggle.textContent, 'Iniciar');

  toggle.dispatchEvent(click());
  t.mock.timers.tick(25 * 60_000);
  assert.equal(clock.textContent, '00:00');
  assert.equal(toggle.textContent, 'Iniciar');
  toggle.dispatchEvent(click());
  assert.equal(clock.textContent, '25:00');
  reset.dispatchEvent(click());
});

test('la portada enlaza el favicon SVG generado', async () => {
  assert.match(html, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg">/);
  const favicon = await readFile(new URL('./favicon.svg', index), 'utf8');
  assert.match(favicon, /<svg\b/);
});

test('la portada enlaza la entrada de bitácora generada', async () => {
  const log = html.match(/<section\b[^>]*\bid="bitacora"[^>]*>.*?<\/section>/s)?.[0];
  assert.ok(log);
  const link = log.match(/<a\b[^>]*\bhref="(\/bitacora\/dogfooding-ia-personal-v0-4-0\/)"/);
  assert.ok(link, 'La sección de bitácora debe enlazar la primera entrada');

  const entry = await readFile(new URL(`.${link[1]}index.html`, index), 'utf8');
  assert.match(entry, /<h1\b[^>]*>Construyendo mi portafolio con ia-personal v0\.4\.0 — Notas de dogfooding<\/h1>/);
  assert.match(entry, /<code[^>]*>\[REDACTED\]<\/code>/);
  assert.match(entry, /<h2\b[^>]*>Resultado del MVP<\/h2>/);
  assert.match(entry, /href="\/#bitacora"[^>]*>← Volver a la bitácora<\/a>/);
});

test('el filtro descarta las prácticas con o sin separador, el perfil y P8', async (t) => {
  const moduleUrl = new URL('../src/lib/github.ts', import.meta.url);
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      const resolved = context.parentURL === moduleUrl.href && specifier.startsWith('../data/')
        ? `${specifier}.ts`
        : specifier;
      return nextResolve(resolved, context);
    },
  });
  t.after(() => hooks.deregister());
  const { getPublicRepositories } = await import(moduleUrl.href);
  const names = [
    'Darklong15.github.io', 'ia-personal', 'Darklong15',
    'practica9-app-entrenamiento-ia-', 'P8-OMNI-CORE-TechBoutique', 'Practica-extra',
  ];
  t.mock.method(globalThis, 'fetch', () => Response.json(names.map((name) => ({
    name,
    html_url: `https://github.com/Darklong15/${name}`,
    private: false,
    visibility: 'public',
    fork: false,
  }))));

  const { repositories, source } = await getPublicRepositories();
  assert.equal(source, 'github');
  assert.deepEqual(repositories.map(({ name }) => name), ['ia-personal', 'Darklong15.github.io']);
});

async function runClient(fetchResponse, { timesOut = false } = {}) {
  const tag = { textContent: fallbackTag };
  const link = {
    href: `${releaseBase}${fallbackTag}`,
    querySelector: (selector) => selector === '[data-release-tag]' ? tag : null,
  };
  const timer = Symbol('timer');
  const finished = Promise.withResolvers();
  let request;
  let timerCallback;
  let delay;
  let clearedTimer;

  runInNewContext(script, {
    AbortController,
    URL,
    document: { querySelector: (selector) => selector === 'a[data-latest-release]' ? link : null },
    fetch: (url, options) => {
      request = { url, options };
      return fetchResponse(options.signal);
    },
    setTimeout: (callback, milliseconds) => {
      timerCallback = callback;
      delay = milliseconds;
      return timer;
    },
    clearTimeout: (id) => {
      clearedTimer = id;
      finished.resolve();
    },
  });

  assert.equal(request.url, endpoint);
  assert.equal(request.options.credentials, 'omit');
  assert.ok(request.options.signal instanceof AbortSignal);
  assert.equal(delay, 4_000);
  if (timesOut) {
    timerCallback();
    assert.equal(request.options.signal.aborted, true);
  }
  await finished.promise;
  assert.equal(clearedTimer, timer);
  return [tag.textContent, link.href];
}

const fallback = [fallbackTag, `${releaseBase}${fallbackTag}`];

test('la respuesta válida actualiza el badge y su enlace', async () => {
  const result = await runClient(() => Response.json(release));
  assert.deepEqual(result, [release.tag_name, release.html_url]);
});

test('la desconexión conserva la release estática', async () => {
  const result = await runClient(() => Promise.reject(new TypeError('Sin conexión')));
  assert.deepEqual(result, fallback);
});

test('a los 4000 ms se aborta la solicitud y se conserva la release estática', async () => {
  const result = await runClient((signal) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }), { timesOut: true });
  assert.deepEqual(result, fallback);
});

for (const status of [403, 429]) {
  test(`HTTP ${status} conserva la release estática`, async () => {
    const result = await runClient(() => new Response(undefined, { status }));
    assert.deepEqual(result, fallback);
  });
}

test('el JSON inválido conserva la release estática', async () => {
  const result = await runClient(() => new Response('{'));
  assert.deepEqual(result, fallback);
});

test('los campos inválidos conservan la release estática', async () => {
  for (const invalid of [
    { tag_name: '' },
    { published_at: '2026-02-30T00:00:00Z' },
    { html_url: 'http://github.com/Darklong15/ia-personal/releases/tag/v0.5.0' },
    { html_url: 'https://github.com/Darklong15/otro/releases/tag/v0.5.0' },
    { html_url: `${releaseBase}v0.6.0` },
    { tag_name: '../v0.5.0', html_url: `${releaseBase}..%2Fv0.5.0` },
  ]) {
    const result = await runClient(() => Response.json({ ...release, ...invalid }));
    assert.deepEqual(result, fallback);
  }
});
