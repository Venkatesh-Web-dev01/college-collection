# college-collection

A full-stack college project and resource collection built with TypeScript and Vite, pairing a frontend client (`src/`) with a backend server (`server/` and `server.ts`).

## Project Structure

```text
college-collection/
├── server/          # Backend modules, routes, and services
├── src/             # Frontend application source code
├── .env.example     # Example environment variables
├── .gitignore       # Ignored files and directories
├── bun.lock         # Bun lockfile
├── index.html       # Root HTML entry point
├── metadata.json    # Project/app metadata
├── package.json     # Dependencies and scripts
├── server.ts        # Backend server entry point
├── tsconfig.json    # TypeScript configuration
└── vite.config.ts   # Vite bundler and dev server configuration


How It Is Structured

>Frontend client: Located in src/ with index.html as the root HTML entry point and vite.config.ts configuring the Vite bundler and dev server.

>Backend server: Located in server/ and server.ts (backend modules, routes, services, and server entry point).

>Tooling and configuration: Uses TypeScript (tsconfig.json), Bun (bun.lock), package.json for dependencies and scripts, .env.example for example environment variables, .gitignore for ignored files/directories, and metadata.json for project/app metadata.

1.Clone the repository and inspect project metadata:Requires Git and Bun installed locally.Clone the main branch of college-collection and check package.json, metadata.json, and tsconfig.json to see available scripts, project metadata, and TypeScript compiler settings.

2.Configure environment variables and install dependencies:Copy .env.example to a local .env file and populate any required environment variables. Run bun install using bun.lock and package.json to install frontend and server packages.

3.Develop frontend features in src/:Build and update user-facing views and college collection features inside src/, using index.html as the root entry point and adjusting bundler or dev-server behavior in vite.config.ts.

4.Build backend routes and services in server/:Add or update API endpoints, backend modules, and services inside server/, wired into the backend entry point at server.ts.

5.Verify TypeScript types and run the app:Check type safety across both client and server code against tsconfig.json, and start the dev/server processes defined in package.json to test frontend-to-backend integration.

6.Commit and push changes to main:Keep untracked build artifacts and local secrets out via .gitignore, update README.md when adding new features or structure, and commit changes to the main branch on Venkatesh-Web-dev01.


Layer Responsibilities (server.ts, server/, src/)

1. Backend Entry Point (server.ts)
Boots the Bun HTTP server after validating environment variables via server/config/env.ts.

2. Backend AI Modules (server/)
config/env.ts: Centralizes runtime environment access (Bun.env), validates required API keys/model names at startup, and exposes typed config objects so missing secrets fail fast on boot rather than mid-request.

>routes/ai.ts: Defines endpoints such as POST /api/ai/ask (standard JSON response) and POST /api/ai/stream (Server-Sent Events or chunked text stream).

>schemas/aiSchemas.ts: Validates incoming payloads (prompt text, selected course/collection scope, chat history length) and normalizes output types before inference runs.

3. Frontend Client (src/)
types/ai.ts: Shared frontend TypeScript interfaces for prompts, citations/collection references, stream states (idle, streaming, done, error), and error payloads.


Request & Streaming Flow
Prompt & Scope Selection (src/components/ai/): The user enters a question and optionally selects a subject or collection filter, dispatching a request through src/hooks/useAiStream.ts and src/services/aiClient.ts.

Ingress & Validation (server.ts → server/routes/ai.ts → server/schemas/aiSchemas.ts): The request passes rate limiting, validates input structure and length, and reaches aiController.ts.
