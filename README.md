# GDG on Campus BIT

[![Vercel deployment](https://img.shields.io/github/deployments/GDGOCTBIT/GDG-BIT/Production?label=Vercel%20production&logo=vercel)](https://github.com/GDGOCTBIT/GDG-BIT/deployments)
[![Last update](https://img.shields.io/github/last-commit/GDGOCTBIT/GDG-BIT?label=last%20update)](https://github.com/GDGOCTBIT/GDG-BIT/commits)
[![GitHub license](https://img.shields.io/github/license/GDGOCTBIT/GDG-BIT)](LICENSE)
[![Visit the website](https://img.shields.io/badge/website-visit-4285F4?logo=vercel)](https://gdsc-bit.vercel.app)

The community website for **Google Developer Groups on Campus, Bengal Institute of Technology**. It brings our events, people, projects, stories, and resources together, with tools for organizers to manage the site and issue certificates.

[Community page](https://gdg.community.dev/gdg-on-campus-bengal-institute-of-technology-kolkata-india/) · [GitHub organization](https://github.com/GDGOCBIT) · [Contributing](CONTRIBUTING.md)

![GDG on Campus BIT home page](docs/screenshots/home.png)

## What’s inside

- **Community pages:** events, gallery, team, projects, an event archive, and a hub for community links.
- **Dev Daily:** community-curated stories with drafts, scheduled publishing, cover images, and a visual editor for text and inline images.
- **Member accounts:** email and OTP registration, Google and GitHub sign-in when configured, and editable profiles.
- **Certificates:** design templates, generate certificates from a CSV, and share or verify issued certificates.
- **Admin dashboard:** manage members, team cards, gallery, projects, links, stories, admins, certificates, and activity logs.
- **Live community data:** events and team details are synchronized from the GDG community page; organization projects can be synchronized from GitHub.
- **Responsive design:** Google Developer Groups colors, light and dark themes, and layouts for desktop and mobile.

## Screenshots

### Gallery

![Gallery page showing community photos and posters](docs/screenshots/gallery.png)

### Team

![Team page showing organizers on lanyard badges](docs/screenshots/team.png)

### Event archive

![Event archive organized by year](docs/screenshots/archive.png)

### Dev Daily

![Dev Daily page featuring a community story](docs/screenshots/dev-daily.png)

### Admin dashboard

![Admin dashboard overview and site statistics](docs/screenshots/admin.png)

### Certificate generator

![Certificate generation screen and template preview](docs/screenshots/certificates.png)

## Tech stack

- **Frontend:** React, Vite, React Router, Tailwind CSS
- **API:** Node.js, Express, Passport
- **Database:** MongoDB and Mongoose
- **Media and email:** Cloudinary and SMTP
- **Deployment:** Vercel Node function serving the API and built frontend

## Run locally

### Prerequisites

Install Node.js and npm, and have access to a MongoDB database. Cloudinary, SMTP, and OAuth credentials are needed for the features that use them; see [Environment variables](#environment-variables).

1. Clone the repository and install both sets of dependencies:

   ```bash
   git clone https://github.com/GDGOCTBIT/GDG-BIT.git
   cd GDG-BIT
   npm ci
   npm ci --prefix client
   ```

2. Create the local configuration files:

   ```bash
   cp .env.example .env
   cp client/.env.example client/.env
   ```

   Fill in the root `.env`, including `DB_URI`, `JWT_SECRET`, `SESSION_SECRET`, `DATA_ENCRYPTION_SECRET_KEY`, and the URLs for your local setup. In `client/.env`, set `VITE_SECRET_KEY` to the same value as `DATA_ENCRYPTION_SECRET_KEY`. Configure the service credentials for the features you want to use.

3. Start the API and frontend in **separate terminals**:

   ```bash
   npm run dev
   ```

   ```bash
   npm run client
   ```

   The API runs on [localhost:5000](http://localhost:5000) and Vite runs on [localhost:5173](http://localhost:5173). Vite proxies `/api` requests to the local API. If you change the API port, update `client/vite.config.js` as well.

4. To build the frontend for production:

   ```bash
   npm --prefix client run build
   ```

   Express serves the resulting `client/dist` files as well as the API. Restart the Vite server after changing client environment variables.

## Environment variables

The complete list and sample values are in [`.env.example`](.env.example) and [`client/.env.example`](client/.env.example).

| Variables | Purpose |
| --- | --- |
| `PORT`, `FRONTEND_URL`, `BACKEND_URL` | API port and frontend/backend origins; OAuth callbacks use `BACKEND_URL`. |
| `DB_URI` | MongoDB connection string. |
| `JWT_SECRET`, `JWT_EXPIRE`, `SESSION_SECRET` | Token signing, token expiry, and session signing. |
| `DATA_ENCRYPTION_SECRET_KEY`, `VITE_SECRET_KEY` | Matching server and client values used by the existing encrypted responses. `VITE_SECRET_KEY` is bundled into the browser build and is not a private server secret. |
| `ADMIN_EMAILS` | Comma-separated initial admin emails. The first is the permanent owner; other admins can be managed from the dashboard. |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image uploads, including story covers and inline images. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SERVICE`, `SMTP_MAIL`, `SMTP_PASSWORD` | Sending account verification and password reset emails. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub sign-in. |
| `GDG_CHAPTER_ID`, `GDG_CHAPTER_SLUG`, `GITHUB_ORG` | Optional overrides for community and GitHub data sources. |
| `VITE_DEV_GOOGLE_AUTH_URL`, `VITE_DEV_GITHUB_AUTH_URL` | Local OAuth entry URLs used by the Vite client. |

For OAuth, register the callback URLs `/api/auth/google/callback` and `/api/auth/github/callback` on the corresponding provider, using your backend origin. A provider without credentials is unavailable until it is configured and the server is restarted.

## Deploy to Vercel

The production badge above reflects the latest **Production** deployment status reported to GitHub; it depends on the Vercel–GitHub integration reporting deployment statuses.

The repository’s [`vercel.json`](vercel.json) routes requests to `index.js` with `@vercel/node` and includes `api/**` and `client/dist/**` in the function. Express handles `/api` routes and serves the frontend build.

1. Import the repository into Vercel and select the intended branch. Use a Node.js runtime supported by the project’s dependencies.
2. Add the required root environment variables in the Vercel project settings for each target environment. Set `FRONTEND_URL` and `BACKEND_URL` to the appropriate deployed origins, configure MongoDB network access, and update the OAuth provider callback URLs for those origins.
3. Set `VITE_SECRET_KEY` for the **frontend build** to match `DATA_ENCRYPTION_SECRET_KEY`. Vite embeds `VITE_` variables when the client is built; changing them later requires a new build. Configure the remaining services as needed.
4. Build the frontend with `npm --prefix client run build` after installing client dependencies. The root `npm run build` also installs client dependencies and builds it. Ensure the deployment contains the resulting `client/dist` directory: it is currently tracked in this repository and included by `vercel.json`.
5. Deploy, then check the homepage, `/api`, sign-in and an admin workflow. Verify uploads, email, and OAuth separately if configured.

The local `.env` files are ignored by Git. Keep credentials in Vercel’s environment settings and do not commit them. Vercel environment settings are separate for production and preview deployments; configure the origins and provider callbacks appropriate to each environment.

## Project structure

```text
api/                  Express routes, controllers, models, middleware and services
client/src/           React pages, components, styles and utilities
client/dist/          Built frontend served by Express and included in Vercel
client/public/        Static assets
index.js              Express entry point
vercel.json           Vercel function and rewrite configuration
docs/screenshots/     Screenshots used in this README
```

## Contributing

Contributions are welcome. Fork the repository, create a branch, and open a pull request describing the change and how you tested it. Please read the [contribution guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md) first.

## License

See [LICENSE](LICENSE).
