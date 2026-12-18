import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
process.env.UNINAV_TEST_KEY ??= randomUUID();
const key = process.env.UNINAV_TEST_KEY;
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3219",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npm run e2e:serve",
    env: {
      UNINAV_DIR: `storage/test-${key}`,
      UNINAV_ORIGIN: "http://127.0.0.1:3219",
      UNINAV_FEEDBACK: "1",
      UNINAV_ADMIN_PASSWORD: key + "admin",
      UNINAV_EDITOR_PASSWORD: key + "editor",
      UNINAV_VIEWER_PASSWORD: key + "viewer",
    },
    url: "http://127.0.0.1:3219",
    reuseExistingServer: false,
  },
});
