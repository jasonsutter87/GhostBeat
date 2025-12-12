// Demo endpoint checker - pings public APIs and returns real status
export async function handler(event) {
  const endpoints = [
    { id: 'github', name: 'GitHub API', url: 'https://api.github.com' },
    { id: 'jsonplaceholder', name: 'JSONPlaceholder', url: 'https://jsonplaceholder.typicode.com/posts/1' },
    { id: 'httpbin', name: 'HTTP Bin', url: 'https://httpbin.org/get' },
    { id: 'openweather', name: 'OpenWeather API', url: 'https://api.openweathermap.org/data/2.5/weather?q=London&appid=demo' },
    { id: 'coingecko', name: 'CoinGecko API', url: 'https://api.coingecko.com/api/v3/ping' },
    { id: 'restcountries', name: 'REST Countries', url: 'https://restcountries.com/v3.1/name/usa' },
    { id: 'mandatedreporter', name: 'Mandated Reporter Training', url: 'https://account.mandatedreportertraining.com/' },
  ];

  const results = await Promise.all(
    endpoints.map(async (endpoint) => {
      const start = Date.now();
      let status = 'down';
      let statusCode = 0;
      let latency = 0;

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

        const response = await fetch(endpoint.url, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'User-Agent': 'GhostBeat-Demo/1.0',
          },
        });

        clearTimeout(timeout);
        latency = Date.now() - start;
        statusCode = response.status;

        // Consider 2xx and 3xx as "up", 4xx might be expected (like rate limits)
        if (statusCode >= 200 && statusCode < 500) {
          status = latency > 1000 ? 'degraded' : 'up';
        } else {
          status = 'down';
        }
      } catch (error) {
        latency = Date.now() - start;
        status = 'down';

        if (error.name === 'AbortError') {
          statusCode = 408; // Timeout
        }
      }

      return {
        id: endpoint.id,
        name: endpoint.name,
        url: new URL(endpoint.url).hostname,
        status,
        statusCode,
        latency,
        checkedAt: new Date().toISOString(),
      };
    })
  );

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=30', // Cache for 30 seconds
    },
    body: JSON.stringify({
      success: true,
      checks: results,
      timestamp: new Date().toISOString(),
    }),
  };
}
