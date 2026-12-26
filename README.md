# PesminAdminApp

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.1.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Deployment

A push to `main` runs the checks, then `.github/workflows/ci.yml` builds and deploys to Vercel production.
Vercel's Git deployments are disabled in `vercel.json`. The repository needs the Actions secrets
`VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. To roll back, promote an earlier deployment in Vercel.

## Production API routing and Google sign-in

Vercel must use `pesmin-admin-app` as the project root so the included `vercel.json`
forwards `/api/*` to `https://app.pesmin.com/api/*` before the SPA fallback. Keep
browser requests same-origin: the admin session is a host-only HttpOnly cookie.
After deployment, signed-out `/api/v1/admin/me` must return **401 JSON**, not HTML.
The upstream must be healthy and reachable from Vercel (including Cloudflare rules).

Google admin login is configured on the **API**, never with a frontend client secret:

```dotenv
ADMIN_APP_URL=https://portal.pesmin.io.vn
ADMIN_GOOGLE_REDIRECT_URL=https://portal.pesmin.io.vn/api/v1/admin/auth/google/callback
```

The API also requires its existing `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
`PEMI_SECRETS_KEY`. Register the exact admin callback above in the Google OAuth
web client's Authorized redirect URIs; retain the ordinary customer callback.
With Terraform, set `admin_app_url` after callback registration and refresh edge
configuration using the existing deployment process. Apply API migrations 78/79
before testing. Leaving both admin URL variables empty disables Google cleanly;
password sign-in remains available.

Only existing active `platform_admins` accounts can use Google, with authoritative
Gmail/Workspace email identity and the existing MFA/lockout requirements. Google
never creates an admin or assigns a role. Bootstrap credentials only insert a
missing admin; they do not reset an existing account's password.
