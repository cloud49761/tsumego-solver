export const APP_REPOSITORY_URL = 'https://github.com/cloud49761/tsumego-solver';

interface VersionMetadata {
  name: string;
  version: string;
  gitHash: string;
  commitDate: string;
  buildDate: string;
  repository: string;
}

export function createVersionMetadata({
  version,
  commit,
  commitDate,
  buildDate,
}: {
  version: string;
  commit: string;
  commitDate: string;
  buildDate: string;
}): VersionMetadata {
  return {
    name: 'Tsumego Solver',
    version,
    gitHash: commit,
    commitDate,
    buildDate,
    repository: APP_REPOSITORY_URL,
  };
}
