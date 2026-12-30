import { useState, useEffect, useCallback, useRef } from 'react';
import { GithubRepo } from '@/types';
// Single source of truth for the whitelist: data/projects.ts also documents
// it as the repo list fetched live by this hook — keep one copy only.
import { GITHUB_WHITELIST } from '@/data/projects';

export interface TransformedProject {
  id: string;
  title: string;
  description: string;
  imageSrc: string;
  tags: string[];
  liveDemoUrl?: string;
  githubUrl: string;
  year: string;
  type: string;
  stars: number;
  forks: number;
}

interface UseGithubProjectsReturn {
  repos: TransformedProject[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * GitHub's homepage field is free text from the repo owner: it is often
 * a bare domain ("example.com", which the browser would resolve as a
 * relative path on this site) and could in principle be a non-http
 * scheme. Normalise it to an absolute http(s) URL, or drop it so the
 * card simply shows no live-demo link.
 */
const normalizeHomepage = (homepage?: string | null): string | undefined => {
  const trimmed = homepage?.trim();
  if (!trimmed) return undefined;
  // An explicit scheme that is not http(s) (javascript:, data:, ...)
  // is rejected outright; host:port is not a scheme.
  const scheme = trimmed.match(/^([a-z][a-z0-9+.-]*):/i)?.[1]?.toLowerCase();
  const isHostPort = /^[a-z0-9.-]+:\d+(\/|$)/i.test(trimmed);
  if (scheme && scheme !== 'http' && scheme !== 'https' && !isHostPort) {
    return undefined;
  }
  const withScheme = scheme && !isHostPort
    ? trimmed
    : `https://${trimmed.replace(/^\/\//, '')}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Fetches the user's public repos from the GitHub REST API, keeps only the
 * GITHUB_WHITELIST repos, and transforms each one into the shape the
 * portfolio project cards expect (title, tags, stars, forks, links...),
 * finally sorting by star count descending. An optional
 * VITE_GITHUB_TOKEN raises the unauthenticated API rate limit.
 */

export const useGithubProjects = (): UseGithubProjectsReturn => {
  const [repos, setRepos] = useState<TransformedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Controller for the in-flight request, so unmounting (or a refetch)
  // aborts it instead of letting it call setState after it no longer matters.
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchRepos = useCallback(async () => {
    // Abort any previous in-flight request before starting a new one.
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    // Give up after 15s: a hung connection otherwise left the projects
    // section on its loading state forever, with no error and no retry.
    let timedOut = false;
    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);

    try {
      // Trim both: a value pasted into a hosting dashboard often picks
      // up a trailing space or newline, which made the username 404
      // and the Authorization header invalid.
      const token = import.meta.env.VITE_GITHUB_TOKEN?.trim();
      const username = import.meta.env.VITE_GITHUB_USERNAME?.trim() || 'mwakidenis';

      const headers: HeadersInit = {
        Accept: 'application/vnd.github.v3+json',
      };

      if (token) {
        // Bearer is the documented scheme for GitHub tokens; the legacy
        // "token" scheme still works but is deprecated in the REST docs.
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(
        // The username comes from an env var, so encode it: a stray space
        // or slash would otherwise break the URL path (or hit the wrong
        // endpoint) instead of producing a clean 404.
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`,
        { headers, signal: controller.signal }
      );

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Invalid GitHub token. Check VITE_GITHUB_TOKEN.');
        }
        if (response.status === 429) {
          throw new Error('API rate limit exceeded. Please try again later.');
        }
        if (response.status === 403) {
          // A 403 is only a rate limit when the quota is actually spent
          // (x-ratelimit-remaining: 0); other 403s are permission or
          // abuse-detection blocks, and telling the visitor to "try
          // again later" would never fix those.
          throw new Error(
            response.headers.get('x-ratelimit-remaining') === '0'
              ? 'API rate limit exceeded. Please try again later.'
              : 'GitHub API request was forbidden.'
          );
        }
        if (response.status === 404) {
          throw new Error('User not found.');
        }
        throw new Error(`Failed to fetch repositories: ${response.statusText}`);
      }

      const data: GithubRepo[] = await response.json();

      // A 200 response should be an array, but proxies and API changes
      // can return an error object instead — fail with a clear message
      // rather than crashing on .filter below.
      if (!Array.isArray(data)) {
        throw new Error('Unexpected response from the GitHub API.');
      }

      // Filter repos by whitelist
      const filteredRepos = data.filter((repo) => {
        return GITHUB_WHITELIST.includes(repo.name);
      });

      // Transform and sort repos
      const transformedRepos: TransformedProject[] = filteredRepos.map((repo) => ({
        id: repo.id.toString(),
        // Title-case the slug for display: "my-portfolio" / "my_portfolio"
        // -> "My Portfolio" (whitelist slugs use both separators).
        title: repo.name.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        description: repo.description || 'No description available',
        imageSrc: '/placeholder.svg',
        // An empty topics array is truthy, so fall back on length, not ||:
        // otherwise a repo with no topics gets zero tags instead of its language.
        tags: repo.topics?.length ? repo.topics.slice(0, 6) : [repo.language || 'Code'].filter(Boolean),
        liveDemoUrl: normalizeHomepage(repo.homepage),
        githubUrl: repo.html_url,
        // An unparseable created_at would render the year as "NaN";
        // fall back to an empty string so the card shows nothing odd.
        year: (() => {
          const parsed = new Date(repo.created_at);
          return Number.isNaN(parsed.getTime()) ? '' : parsed.getFullYear().toString();
        })(),
        type: repo.language || 'Project',
        // Guard the counts: a malformed payload with a missing or
        // non-numeric count would make the star sort below compare
        // against NaN and leave the order arbitrary.
        stars: Number.isFinite(repo.stargazers_count) ? repo.stargazers_count : 0,
        forks: Number.isFinite(repo.forks_count) ? repo.forks_count : 0,
      }));

      // Sort by stars (descending)
      transformedRepos.sort((a, b) => b.stars - a.stars);

      setRepos(transformedRepos);
    } catch (err) {
      // An aborted fetch is intentional (unmount or refetch), not an
      // error — unless it was our own timeout that aborted it.
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (timedOut) {
          setError('GitHub took too long to respond. Please try again.');
        }
        return;
      }
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      clearTimeout(timeoutTimer);
      // Only clear loading if this request is still the current one; an
      // aborted-then-refetched request must not switch loading off early.
      if (abortControllerRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchRepos();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchRepos]);

  return {
    repos,
    loading,
    error,
    refetch: fetchRepos,
  };
};

export default useGithubProjects;
