// Minimal stand-ins for Express's req/res, enough for controller tests.
export function mockRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

// A Mapbox Search Box feature.
export const feature = (name, latitude, longitude) => ({
  properties: { name, full_address: `${name}, Somewhere` },
  geometry: { coordinates: [longitude, latitude] },
});

export const jsonResponse = (body) => ({
  ok: true,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

export const errorResponse = (status = 422) => ({
  ok: false,
  status,
  text: async () => "bad request",
});
