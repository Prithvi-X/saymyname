import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('typescript');

function loadTsModule(relPath, mocks = {}) {
  const fullPath = path.resolve(__dirname, '..', relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });

  const mod = { exports: {} };
  const customRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(mocks, specifier)) {
      return mocks[specifier];
    }
    return require(specifier);
  };

  const fn = new Function('require', 'module', 'exports', transpiled.outputText);
  fn(customRequire, mod, mod.exports);
  return mod.exports;
}

function createHarness() {
  const store = new Map();
  let secureReads = 0;

  const secureStoreMock = {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'after_first_unlock',
    setItemAsync: async (k, v) => {
      store.set(k, v);
    },
    getItemAsync: async (k) => {
      secureReads += 1;
      return store.has(k) ? store.get(k) : null;
    },
    deleteItemAsync: async (k) => {
      store.delete(k);
    },
  };

  const secureStorage = loadTsModule('src/lib/secure-storage.ts', {
    'expo-secure-store': secureStoreMock,
  });

  const apiClient = loadTsModule('src/lib/api-client.ts', {
    './env': { getApiBaseUrl: () => 'https://api.example.test/api/v1' },
    './secure-storage': secureStorage,
  });

  return {
    store,
    secureStorage,
    apiClient,
    getSecureReads: () => secureReads,
  };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    text: async () => JSON.stringify(body),
    json: async () => body,
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('Mobile SecureStore cache & API client isolation regression suite', () => {
  test('SecureStore caches tokens in memory and clears on logout', async () => {
    const { secureStorage, getSecureReads } = createHarness();
    await secureStorage.saveSessionTokens({ accessToken: 'tok-a', refreshToken: 'ref-a' });
    assert.equal(await secureStorage.getAccessToken(), 'tok-a');
    assert.equal(await secureStorage.getAccessToken(), 'tok-a');
    assert.equal(getSecureReads(), 0, 'in-memory cache should avoid SecureStore IPC');

    await secureStorage.clearSessionTokens();
    assert.equal(await secureStorage.getAccessToken(), null);
    assert.equal(await secureStorage.getRefreshToken(), null);
  });

  test('Deduplicates concurrent GET requests and does not poison cache on failure', async () => {
    const { secureStorage, apiClient } = createHarness();
    await secureStorage.saveSessionTokens({ accessToken: 'tok-a', refreshToken: 'ref-a' });

    const prevFetch = globalThis.fetch;
    let calls = 0;
    const d1 = deferred();
    globalThis.fetch = () => {
      calls += 1;
      if (calls === 1) return d1.promise;
      return Promise.resolve(jsonResponse({ ok: true }));
    };

    try {
      const p1 = apiClient.apiRequest('/dating/likes/received');
      const p2 = apiClient.apiRequest('/dating/likes/received');
      await Promise.resolve();
      assert.equal(calls, 1, 'concurrent identical GETs must trigger only 1 fetch');
      d1.resolve(jsonResponse({ message: 'Server error' }, 500));
      await assert.rejects(() => p1, (err) => err.status === 500);
      await assert.rejects(() => p2, (err) => err.status === 500);

      const retry = await apiClient.apiRequest('/dating/likes/received');
      assert.deepEqual(retry, { ok: true });
      assert.equal(calls, 2, 'subsequent GET after failure must retry cleanly');
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  test('Isolates Account A pending GET from Account B after switch and prevents stale cleanup', async () => {
    const { secureStorage, apiClient } = createHarness();
    await secureStorage.saveSessionTokens({ accessToken: 'tok-a', refreshToken: 'ref-a' });

    const prevFetch = globalThis.fetch;
    const dA = deferred();
    const dB = deferred();
    const seenAuth = [];

    globalThis.fetch = (_url, init) => {
      seenAuth.push(init?.headers?.Authorization);
      return seenAuth.length === 1 ? dA.promise : dB.promise;
    };

    try {
      const reqA = apiClient.apiRequest('/identity/me');
      await Promise.resolve();

      // Account A logs out and Account B logs in
      apiClient.clearInFlightGetRequests();
      await secureStorage.clearSessionTokens();
      await secureStorage.saveSessionTokens({ accessToken: 'tok-b', refreshToken: 'ref-b' });

      const reqB1 = apiClient.apiRequest('/identity/me');
      const reqB2 = apiClient.apiRequest('/identity/me');
      await Promise.resolve();
      assert.equal(seenAuth.length, 2, 'Account B concurrent calls must dedupe within gen 1');

      // Account A's old request finishes AFTER Account B started
      dA.resolve(jsonResponse({ account: { id: 'account-a' } }, 200));
      await assert.rejects(
        () => reqA,
        (err) => err.code === 'SESSION_CHANGED',
        'stale Account A response must never resolve into Account B session',
      );

      // Account B's in-flight entry must still be intact
      const reqB3 = apiClient.apiRequest('/identity/me');
      await Promise.resolve();
      assert.equal(seenAuth.length, 2, 'Account A cleanup must not evict Account B entry');

      dB.resolve(jsonResponse({ account: { id: 'account-b' } }, 200));
      const [resB1, resB2, resB3] = await Promise.all([reqB1, reqB2, reqB3]);
      assert.equal(resB1.account.id, 'account-b');
      assert.equal(resB2.account.id, 'account-b');
      assert.equal(resB3.account.id, 'account-b');
      assert.deepEqual(seenAuth, ['Bearer tok-a', 'Bearer tok-b']);
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  test('Normal 403 Forbidden does not expire session or clear tokens', async () => {
    const { secureStorage, apiClient } = createHarness();
    await secureStorage.saveSessionTokens({ accessToken: 'tok-a', refreshToken: 'ref-a' });
    let expiredCalled = false;
    apiClient.setOnSessionExpired(() => {
      expiredCalled = true;
    });

    const prevFetch = globalThis.fetch;
    globalThis.fetch = async () => jsonResponse({ message: 'Forbidden' }, 403);

    try {
      await assert.rejects(
        () => apiClient.apiRequest('/together/relationships/bad-id/space'),
        (err) => err.status === 403,
      );
      assert.equal(expiredCalled, false);
      assert.equal(await secureStorage.getAccessToken(), 'tok-a');
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  test('401 triggers single-flight refresh and retries with rotated token', async () => {
    const { secureStorage, apiClient } = createHarness();
    await secureStorage.saveSessionTokens({ accessToken: 'expired', refreshToken: 'ref-1' });

    const prevFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, auth: init?.headers?.Authorization });
      if (url.endsWith('/identity/refresh')) {
        return jsonResponse({ accessToken: 'fresh-tok', refreshToken: 'ref-2' }, 200);
      }
      if (init?.headers?.Authorization === 'Bearer expired') {
        return jsonResponse({ message: 'Expired' }, 401);
      }
      return jsonResponse({ ok: true }, 200);
    };

    try {
      const res = await apiClient.apiRequest('/profiles/me');
      assert.deepEqual(res, { ok: true });
      assert.equal(await secureStorage.getAccessToken(), 'fresh-tok');
      assert.equal(await secureStorage.getRefreshToken(), 'ref-2');
      assert.equal(calls.filter((c) => c.url.endsWith('/identity/refresh')).length, 1);
    } finally {
      globalThis.fetch = prevFetch;
    }
  });
});
