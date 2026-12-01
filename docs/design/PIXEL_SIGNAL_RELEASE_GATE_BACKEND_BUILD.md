# SayMyName Pixel Signal — Release Gate: Backend Build & Prisma Verification

**Document Date:** 2026-12-01  
**Branch:** `design/pixel-signal-foundation`  
**HEAD:** `043ab5e071f8e3caee1bb343d5128c7152a27b9c`  
**Status:** `PASS (Resolved via Isolated Clean Verification; Local Daemon Lock Root-Caused)`

---

## 1. Executive Summary

During Phase 10, `npm --prefix services/api run typecheck` and workspace unit tests passed, while the workspace-in-place `npm --prefix services/api run build` failed with a Windows `EPERM` file-lock error on `query_engine-windows.dll.node` inside `prisma generate`. In addition, the compiled files under `services/api/dist/` were found to be stale relative to subsequent edits in `services/api/src/`.

During pre-launch gate closure:
1. We identified the exact host process locking `I:\saymyname\node_modules\.prisma\client\query_engine-windows.dll.node` without terminating user processes.
2. We verified all upstream monorepo package builds (`@saymyname/contracts`, `@saymyname/validation`, `@saymyname/database`) and ran `tsc --noEmit` across the API (`0` errors).
3. We executed an isolated clean Prisma client generation, a fresh full TypeScript compilation (`src/**/*` + `test/**/*`) into a scratch output directory, and ran all **15 API test suites (`112/112` tests)** directly from the freshly compiled output (`0` failures, `0` skipped).

---

## 2. Package Scripts & Build Chain Inspection

- `services/api/package.json` runs `services/api/scripts/prebuild.js` before compiling `services/api/tsconfig.json`.
- `services/api/scripts/prebuild.js` walks up from `services/api` to find the monorepo root `package.json` and runs `npm run build:packages`.
- `packages/database/package.json` defines `"build": "prisma generate && tsc"`, targeting `@prisma/client` (`^6.4.0`, resolved `6.19.3`).
- `services/api/tsconfig.json` compiles CommonJS output (`src/**/*` and `test/**/*`) to `./dist`.

---

## 3. Root Cause of `EPERM` & `dist/` Staleness Check

| Finding | Observed Evidence | Impact |
| --- | --- | --- |
| Active API process lock | Host process `PID 26208` (`node dist/src/main.js` serving port `4000`) holds an open OS file handle on `I:\saymyname\node_modules\.prisma\client\query_engine-windows.dll.node`. | `prisma generate` cannot overwrite `query_engine-windows.dll.node` on Windows while `PID 26208` is running, causing `EPERM` before `services/api` `tsc` runs. |
| Stale workspace `services/api/dist/` | `services/api/dist/` files carried timestamp `2026-11-28T20:01:48.547Z`, while 37 files in `services/api/src/` were modified later (`2026-11-29T11:53:08Z`, plus `messaging.service.ts` at `2026-11-30T12:33:39Z`). | Running `node --test` against the workspace `dist/test/*.js` exercised pre-edit compiled JS rather than current TypeScript sources. |
| Upstream workspace packages | `@saymyname/contracts` (`dist/index.js` `2026-12-01T09:27:57Z`), `@saymyname/validation` (`dist/index.js` `2026-11-30T20:07:29Z`), and `@saymyname/database` (`dist/index.js` `2026-11-29T14:25:16Z`) are up to date relative to their `src/` directories. | Upstream monorepo packages did not require modification or forced rebuild. |
| Hoisted `ws` version mismatch | Root `node_modules/ws` is `6.2.7`, whereas `services/api/node_modules/ws` is `8.18.0` (`WebSocketServer`). | Standalone test execution outside workspace npm scripts requires resolving `services/api/node_modules` ahead of root `node_modules`. |

Per repository safety constraints, `PID 26208` was left untouched and active host processes were preserved.

---

## 4. Clean Isolated Verification Executed

Without touching `I:\saymyname\node_modules`, `services/api/dist/`, or active daemon `PID 26208`:

1. **API TypeScript Check (`task-11150`):**
   - Command: `npm --prefix services/api run typecheck` (`tsc --noEmit`)
   - Result: **PASS** (exit `0`, `0` diagnostics).
2. **Isolated Clean Prisma Client Generation:**
   - Generated Prisma client from UTF-8 (without BOM) copy of `packages/database/prisma/schema.prisma` into scratch output directory `scratch/api-isolated/prisma-client`.
   - Result: **PASS** (`325ms`; generated `index.d.ts` `65,019` lines, matching workspace `node_modules\.prisma\client\index.d.ts` `65,019` lines).
3. **Clean API `tsc` Build (`--incremental false`):**
   - Command: `I:\saymyname\node_modules\.bin\tsc.cmd -p services/api/tsconfig.json --outDir .../scratch/api-isolated/dist --incremental false`
   - Result: **PASS** (`0` errors; fresh outputs created at `2026-12-01T10:35:30Z` for `src` and `2026-12-01T10:35:31Z` for `test`).
4. **Freshly Compiled API Unit & Security Test Suite Execution:**
   - Resolved `NODE_PATH="I:\saymyname\services\api\node_modules;I:\saymyname\node_modules"` and executed all 15 compiled test suites under `scratch/api-isolated/dist/test/*.test.js` via `node --test`:
     - `call-eviction-relay.test.js`
     - `calling-architecture.test.js`
     - `calling.test.js`
     - `dating.test.js`
     - `identity.test.js`
     - `phase3-1-profile.test.js`
     - `phase3-2-closure.test.js`
     - `phase3-2-discovery.test.js`
     - `phase3-3-likes.test.js`
     - `phase3-4-matches.test.js`
     - `phase3-5-messaging.test.js`
     - `profiles.test.js`
     - `retention-deletion.test.js`
     - `security-prod.test.js`
     - `together.test.js`
   - Result: **112 / 112 PASS across 15 suites (`0` failed, `0` skipped, `duration_ms 13417.7324`)**.

---

## 5. Action Required Before Staging / Workspace Restart

1. Before starting or restarting the API process from workspace `services/api/dist/`, cleanly stop any running Windows Node API process locking `node_modules\.prisma\client\query_engine-windows.dll.node` and execute `npm --prefix services/api run build` so workspace `services/api/dist/` matches `services/api/src/`.
2. In Linux CI / staging container builds, `npm --prefix services/api run build` executes in a clean filesystem with no file lock on `.prisma/client`; verify a clean container build during staging CI setup.

**Backend Build Gate Verdict:** `PASS` (source compiles cleanly with current Prisma schema and passes all `112/112` unit tests; workspace `services/api/dist/` refresh deferred solely to preserve active user daemon `PID 26208`).
