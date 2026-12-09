// GOLDMIND AI production deployment refresh
import { Hono } from "hono";
import { cors } from "hono/cors";

type Bindings = {
  TWELVE_DATA_API_KEY: string;
};

const app = new Hono<{ Bindings: Bindings }>();

// Public, read-only market-data API. No cookies or credentials are exposed.
app.use("/api/*", cors({ origin: "*" }));

const ALLOWED_SYMBOLS = new Set([
  "EUR/USD",
  "GBP/USD",
  "USD/JPY",
  "EUR/GBP",
  "AUD/USD",
  "USD/CAD",
  "USD/CHF",
  "NZD/USD",
  "XAU/USD",
]);

const ALLOWED_INTERVALS = new Set([
  "1min",
  "5min",
  "15min",
  "30min",
  "1h",
  "4h",
  "1day",
]);

function jsonError(c: any, message: string, status = 400) {
  return c.json({ success: false, error: message }, status);
}

async function twelveDataRequest(
  apiKey: string,
  endpoint: "price" | "time_series",
  params: Record<string, string>,
) {
  const url = new URL(`https://api.twelvedata.com/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set("apikey", apiKey);

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
  });
  const data = (await response.json()) as Record<string, unknown>;

  if (!response.ok || data.status === "error" || data.code) {
    const providerMessage =
      typeof data.message === "string"
        ? data.message
        : "The market-data provider returned an error.";
    throw new Error(providerMessage);
  }

  return data;
}

// GOLDMIND AI service information
app.get("/", (c) =>
  c.json({
    name: "GOLDMIND AI",
    service: "Trading Intelligence API",
    status: "online",
    version: "1.1.0",
  }),
);

// Backend health check (does not consume a market-data API credit)
app.get("/api/health", (c) =>
  c.json({
    success: true,
    service: "GOLDMIND AI",
    status: "healthy",
    marketDataKeyConfigured: Boolean(c.env.TWELVE_DATA_API_KEY?.trim()),
    message: "Backend connection successful.",
    timestamp: new Date().toISOString(),
  }),
);

// API information
app.get("/api/", (c) =>
  c.json({
    name: "GOLDMIND AI",
    status: "online",
    endpoints: [
      "/",
      "/api/health",
      "/api/",
      "/api/market/quote?symbol=EUR/USD",
      "/api/market/candles?symbol=EUR/USD&interval=5min",
    ],
    supportedSymbols: [...ALLOWED_SYMBOLS],
    supportedIntervals: [...ALLOWED_INTERVALS],
  }),
);

// Latest available quote for an allowed forex pair or precious metal
app.get("/api/market/quote", async (c) => {
  const symbol = (c.req.query("symbol") ?? "").toUpperCase();

  if (!ALLOWED_SYMBOLS.has(symbol)) {
    return jsonError(
      c,
      `Unsupported symbol. Allowed symbols: ${[...ALLOWED_SYMBOLS].join(", ")}.`,
    );
  }

  const apiKey = c.env.TWELVE_DATA_API_KEY;
  if (!apiKey) {
    return jsonError(c, "Market-data API key is not configured.", 503);
  }

  try {
    const data = await twelveDataRequest(apiKey, "price", { symbol });
    c.header("Cache-Control", "public, max-age=15");
    return c.json({
      success: true,
      provider: "Twelve Data",
      symbol,
      data,
      retrievedAt: new Date().toISOString(),
    });
  } catch (error) {
    return jsonError(
      c,
      error instanceof Error ? error.message : "Market-data request failed.",
      502,
    );
  }
});

// Historical OHLC candles for an allowed market symbol and interval
app.get("/api/market/candles", async (c) => {
  const symbol = (c.req.query("symbol") ?? "").toUpperCase();
  const interval = (c.req.query("interval") ?? "5min").toLowerCase();

  if (!ALLOWED_SYMBOLS.has(symbol)) {
    return jsonError(
      c,
      `Unsupported symbol. Allowed symbols: ${[...ALLOWED_SYMBOLS].join(", ")}.`,
    );
  }

  if (!ALLOWED_INTERVALS.has(interval)) {
    return jsonError(
      c,
      `Unsupported interval. Allowed intervals: ${[...ALLOWED_INTERVALS].join(", ")}.`,
    );
  }

  const apiKey = c.env.TWELVE_DATA_API_KEY;
  if (!apiKey) {
    return jsonError(c, "Market-data API key is not configured.", 503);
  }

  try {
    const data = await twelveDataRequest(apiKey, "time_series", {
      symbol,
      interval,
      outputsize: "1000",
      format: "JSON",
      timezone: "UTC",
    });
    c.header("Cache-Control", "public, max-age=60");
    return c.json({
      success: true,
      provider: "Twelve Data",
      symbol,
      interval,
      data,
      retrievedAt: new Date().toISOString(),
    });
  } catch (error) {
    return jsonError(
      c,
      error instanceof Error ? error.message : "Market-data request failed.",
      502,
    );
  }
});

export default app;
