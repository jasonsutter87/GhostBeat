/**
 * Create a headers object that mimics the Netlify Functions headers interface
 */
export function createHeaders(headersObj) {
  const map = new Map(
    Object.entries(headersObj).map(([k, v]) => [k.toLowerCase(), v])
  );

  return {
    get(key) {
      return map.get(key.toLowerCase()) || null;
    },
    has(key) {
      return map.has(key.toLowerCase());
    },
    entries() {
      return map.entries();
    },
    [Symbol.iterator]() {
      return map[Symbol.iterator]();
    },
    // Direct property access for compatibility
    ...Object.fromEntries(
      Object.entries(headersObj).map(([k, v]) => [k.toLowerCase(), v])
    )
  };
}

/**
 * Create a mock request object
 */
export function createMockRequest(options = {}) {
  const {
    method = 'GET',
    body = null,
    headers = {},
    url = 'http://localhost:8888/api/test'
  } = options;

  return {
    method,
    headers: createHeaders(headers),
    url,
    json: async () => body,
    text: async () => JSON.stringify(body)
  };
}

/**
 * Create a mock context object
 */
export function createMockContext() {
  return {
    geo: {
      country: { code: 'US' },
      subdivision: { code: 'CA' }
    }
  };
}
