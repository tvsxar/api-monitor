# PulseKit

PulseKit is a REST API monitoring project. The repository contains a React client and an Express API.

## Local development

Use Node.js 24 and npm. Set up PostgreSQL and the authentication environment variables below before starting the server. From the repository root, run the server in one terminal:

```sh
cd server
npm ci
npm run dev
```

Verify the API at `http://127.0.0.1:3000/api/health`:

```sh
curl -i http://127.0.0.1:3000/api/health
```

The expected response is HTTP 200 with `{"status":"ok"}`.

Run the client in a second terminal:

```sh
cd client
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. The client calls Express directly at `http://127.0.0.1:3000` by default in development. To use another API origin, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`. Set `VITE_API_URL` before building the production client.

## PostgreSQL and authentication

Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` to the direct connection URL from your Neon development database. Use `sslmode=verify-full` to explicitly verify the server certificate and hostname. Keep any other URL parameters supplied by Neon.

Set `BETTER_AUTH_URL` to the public API origin, locally `http://127.0.0.1:3000`. Generate a value for `BETTER_AUTH_SECRET` with `openssl rand -base64 32` and store it in `server/.env`.

Set `CLIENT_ORIGIN` to the frontend origin, for example `http://127.0.0.1:5173` locally. In production it is required and should be the frontend's public HTTPS origin. Project and endpoint write requests must send that exact value in the `Origin` header.

From `server/`, apply the checked-in migration to your development database, generate Prisma Client and verify the connection:

```sh
npx prisma migrate deploy
npm run db:generate
npm run db:check
```

The check runs `SELECT 1`. The `/api/health` route reports whether Express is running.

The client supports email and password sign-up, sign-in and sign-out. Better Auth manages the session cookie and provides `GET /api/auth/get-session`.

Signed-in users can list, create and edit their own projects. Each project requires a name and an HTTP or HTTPS origin, such as `https://api.example.com`. The default limit is five projects per user and can be set with `MAX_PROJECTS_PER_USER`.

## Database migrations

For a new schema change, update `server/prisma/schema.prisma` and run `npx prisma migrate dev --name describe_change` from `server/` against your development database. Prisma uses a shadow database to check the migration history and puts the new SQL in a timestamped folder under `prisma/migrations/`.

Commit the schema and migration files together. Keep applied migrations as they are and use `npx prisma migrate deploy` to apply committed migrations to another database.

## Build

Run `npm run build` in each package directory. To run the compiled API, use `npm start` from `server/`.
