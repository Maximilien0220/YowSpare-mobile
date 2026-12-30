import { expect, test } from "@playwright/test";

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

test.describe("Public authentication with a stale browser session", () => {
  for (const path of ["login", "signup", "login/mfa/confirm"]) {
    test(`${path} validates input instead of authenticating the old session`, async ({
      request,
    }) => {
      const response = await request.post(`${baseUrl}/api/auth/${path}`, {
        headers: {
          Authorization: "Bearer expired-session-regression-test",
          "X-Tenant-Id": "stale-tenant",
          "X-Organization-Id": "stale-organization",
          "X-Agency-Id": "stale-agency",
        },
        // Invalid input checks header handling without creating an account or session.
        data: {},
      });

      expect(response.status()).toBe(400);
    });
  }
});
