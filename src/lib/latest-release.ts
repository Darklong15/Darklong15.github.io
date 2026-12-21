const endpoint = 'https://api.github.com/repos/Darklong15/ia-personal/releases/latest';
const releaseBase = 'https://github.com/Darklong15/ia-personal/releases/tag/';
const releasePath = new URL(releaseBase).pathname;

async function updateLatestRelease() {
  const link = document.querySelector<HTMLAnchorElement>('a[data-latest-release]');
  const tag = link?.querySelector('[data-release-tag]');
  if (!link || !tag) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4_000);

  try {
    const response = await fetch(endpoint, {
      credentials: 'omit',
      redirect: 'error',
      signal: controller.signal,
    });
    if (!response.ok) return;

    const data: unknown = await response.json();
    if (controller.signal.aborted || typeof data !== 'object' || data === null) return;

    const { tag_name, html_url, published_at } = data as Record<string, unknown>;
    if (typeof tag_name !== 'string' || !tag_name || tag_name.includes('..') || /[\\\s\p{C}]/u.test(tag_name)) return;
    if (typeof html_url !== 'string' || !html_url.startsWith(releaseBase)) return;
    if (typeof published_at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(published_at)) return;

    const publishedAt = new Date(published_at);
    if (publishedAt.toISOString() !== published_at.replace(/Z$/, '.000Z')) return;

    const url = new URL(html_url);
    if (url.href !== `${url.origin}${url.pathname}` || !url.href.startsWith(releaseBase)) return;
    if (decodeURIComponent(url.pathname.slice(releasePath.length)) !== tag_name) return;

    link.href = url.href;
    tag.textContent = tag_name;
  } catch {
    // The static release stays visible when the request or validation fails.
  } finally {
    clearTimeout(timeout);
  }
}

void updateLatestRelease();
