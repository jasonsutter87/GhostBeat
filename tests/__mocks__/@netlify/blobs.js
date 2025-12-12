// Mock implementation of @netlify/blobs for testing
const stores = new Map();

function getStoreData(storeName) {
  if (!stores.has(storeName)) {
    stores.set(storeName, new Map());
  }
  return stores.get(storeName);
}

export function getStore(name) {
  const data = getStoreData(name);

  return {
    async get(key, options = {}) {
      const value = data.get(key);
      if (value === undefined) return null;
      if (options.type === 'json') {
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      }
      return value;
    },

    async set(key, value) {
      const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
      data.set(key, stringValue);
    },

    async setJSON(key, value) {
      data.set(key, JSON.stringify(value));
    },

    async delete(key) {
      data.delete(key);
    },

    async list(options = {}) {
      const prefix = options.prefix || '';
      const blobs = [];
      for (const key of data.keys()) {
        if (key.startsWith(prefix)) {
          blobs.push({ key });
        }
      }
      return { blobs };
    }
  };
}

// Test helpers
export function __clearAllStores() {
  stores.clear();
}

export function __getStoreData(storeName) {
  return getStoreData(storeName);
}
