import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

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
