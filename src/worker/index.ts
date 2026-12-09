
import { Hono } from "hono";

const app = new Hono<{ Bindings: Env }>();

// GOLDMIND AI API information
app.get("/", (c) => {
  return c.json({
    name: "GOLDMIND AI",
    service: "Trading Intelligence API",
    status: "online",
    version: "1.0.0",
  });
});

// Health check for the dashboard
app.get("/api/health", (c) => {
  return c.json({
    success: true,
    service: "GOLDMIND AI",
    status: "healthy",
    message: "Backend connection successful.",
    timestamp: new Date().toISOString(),
  });
});

// API information
app.get("/api/", (c) => {
  return c.json({
    name: "GOLDMIND AI",
    status: "online",
    endpoints: [
      "/",
      "/api/health",
      "/api/",
    ],
  });
});

export default app;
