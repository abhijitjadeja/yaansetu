# Yaansetu

Yaansetu is a pnpm + Turborepo monorepo with two Next.js apps:

- `apps/storefront`: the public dealership storefront
- `apps/admin`: the internal dealer admin app

It also includes shared workspace packages:

- `packages/db`: shared Supabase client helpers, domain constants, and server-side utility functions
- `packages/ui`: shared UI helpers for logo presets
- `packages/eslint-config`
- `packages/typescript-config`

## Architecture

The database is not part of this repository and is not deployed to Vercel.

This repo uses Supabase as an external backend for:

- Postgres data
- Auth
- Storage for vehicle photos and brand assets

`packages/db` is only a shared TypeScript package. It wraps access to Supabase and exports shared helpers. There is no local database service to deploy from this repo.

## Local Development

Requirements:

- Node.js 18+
- pnpm 9
- a Supabase project with the required tables, auth, and storage buckets

Install dependencies:

```sh
pnpm install
```

Run both apps:

```sh
pnpm dev
```

Useful commands:

```sh
pnpm check-types
pnpm lint
pnpm build
```

## Required Environment Variables

Shared:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Storefront email:

- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

Admin AI generation:

- `AI_PROVIDER`
- `AI_MODEL`
- `AI_BASE_URL`
- `AI_API_KEY`
- `GOOGLE_API_KEY`
- `LOCAL_LLM_BASE_URL`
- `LOCAL_LLM_API_KEY`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`

Optional domain UI defaults:

- `YAANSETU_APEX_A_RECORD`
- `YAANSETU_CNAME_RECORD`

## Deploying To Vercel

Deploy `apps/storefront` and `apps/admin` as two separate Vercel projects connected to the same Git repository.

### Storefront project

- Root Directory: `apps/storefront`
- Install Command: `pnpm install`
- Build Command: `pnpm build`

Required environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`

### Admin project

- Root Directory: `apps/admin`
- Install Command: `pnpm install`
- Build Command: `pnpm build`

Required environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Optional AI environment variables:

- `AI_PROVIDER`
- `AI_MODEL`
- `AI_BASE_URL`
- `AI_API_KEY`
- `GOOGLE_API_KEY`
- `LOCAL_LLM_BASE_URL`
- `LOCAL_LLM_API_KEY`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`

Optional domain UI defaults:

- `YAANSETU_APEX_A_RECORD`
- `YAANSETU_CNAME_RECORD`

## Database And Storage

Vercel does not host your current database layer.

You should keep Supabase as the system of record and configure both Vercel projects to talk to the same Supabase project using environment variables.

Minimum Supabase expectations:

- a `dealerships` table
- an `inventory` table
- a `leads` table
- a public `vehicle-photos` storage bucket
- a public `brand-assets` storage bucket
- auth configured for the admin experience

If you want infrastructure-as-code later, the next step would be adding Supabase migrations and setup docs to this repo. That is separate from Vercel deployment.
