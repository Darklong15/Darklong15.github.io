import { profile } from '../data/profile';
import { fallbackRepositories, type Repository } from '../data/projects';

interface RepositoryListing {
  repositories: readonly Repository[];
  source: 'github' | 'static';
}

const endpoint = new URL(`https://api.github.com/users/${profile.username}/repos`);
endpoint.search = new URLSearchParams({ type: 'owner', sort: 'updated', per_page: '100' }).toString();

const fallbackByName = new Map(fallbackRepositories.map((repo) => [repo.name.toLowerCase(), repo]));
const excludedNames = new Set([profile.username.toLowerCase(), 'p8-omni-core-techboutique']);
const practiceName = /(?:^|[-_.])(?:curso|ejercicios?|practice|pr[aá]cticas?|tutorial)(?:$|[-_.])/i;
const languageName = /^[a-z][a-z0-9 +#./-]{0,29}$/i;

function readRepository(value: unknown): Repository | undefined {
  if (typeof value !== 'object' || value === null) return;

  const repo = value as Record<string, unknown>;
  if (repo.private !== false || repo.visibility !== 'public' || repo.fork !== false) return;
  if (typeof repo.name !== 'string' || !/^[a-z0-9._-]{1,100}$/i.test(repo.name)) return;

  const name = repo.name.toLowerCase();
  if (excludedNames.has(name) || name.startsWith('practica')) return;

  const curated = fallbackByName.get(name);
  if (!curated && practiceName.test(repo.name)) return;

  const url = `https://github.com/${profile.username}/${repo.name}` as const;
  if (typeof repo.html_url !== 'string' || repo.html_url.toLowerCase() !== url.toLowerCase()) return;

  const language = typeof repo.language === 'string' && languageName.test(repo.language)
    ? repo.language
    : curated?.language;
  const updatedAt = typeof repo.pushed_at === 'string' && Number.isFinite(Date.parse(repo.pushed_at))
    ? new Date(repo.pushed_at).toISOString()
    : undefined;

  return { name: repo.name, url, description: curated?.description, language, updatedAt };
}

export async function getPublicRepositories(): Promise<RepositoryListing> {
  try {
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(3_000),
    });

    if (response.ok) {
      const data: unknown = await response.json();
      if (Array.isArray(data)) {
        const repositories = data.map(readRepository).filter((repo) => repo !== undefined);
        if (repositories.length) {
          const byName = new Map(repositories.map((repo) => [repo.name.toLowerCase(), repo]));
          const prioritized = fallbackRepositories.flatMap((repo) => {
            const match = byName.get(repo.name.toLowerCase());
            if (!match) return [];
            byName.delete(repo.name.toLowerCase());
            return [match];
          });
          return { repositories: [...prioritized, ...byName.values()].slice(0, 6), source: 'github' };
        }
      }
    }
  } catch {
    // Network failures, timeouts and invalid JSON use the curated listing.
  }

  return { repositories: fallbackRepositories, source: 'static' };
}
