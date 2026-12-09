import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("GET /health", () => {
  it("returns ok", async () => {
    const response = await request(createApp()).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });
});

describe("order request validation", () => {
  it("rejects an order missing a line", async () => {
    const response = await request(createApp()).post("/api/orders").send({ email: "maya.ellis@example.com", items: [] });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("validation_error");
  });

  it("rejects a payment outcome other than SUCCESS or FAILURE", async () => {
    const response = await request(createApp()).post("/api/orders/ord_1/pay").send({ outcome: "MAYBE" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("validation_error");
  });
});
