/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Both variables are optional: without a token the GitHub API is called
  // unauthenticated (lower rate limit), and the username falls back to the
  // default in useGithubProjects.
  readonly VITE_GITHUB_TOKEN?: string;
  readonly VITE_GITHUB_USERNAME?: string;
  // more env variables...
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
