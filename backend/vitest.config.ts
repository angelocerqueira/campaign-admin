import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    fileParallel: false,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
    env: { API_PORT: '0', NODE_ENV: 'test' },
  },
});
