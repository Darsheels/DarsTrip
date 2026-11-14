import "./env.js";
import pg from "pg";

const { Pool } = pg;

const dbUrl = process.env.DB_URL?.trim();
const isFullUri = /^postgres(ql)?:\/\//.test(dbUrl ?? "");

const poolConfig = {
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
};

if (process.env.NODE_ENV === "production" || process.env.DB_SSL === "true") {
  if (process.env.DB_CA_CERT) {
    // Verify the server against your host's CA certificate.
    poolConfig.ssl = { ca: process.env.DB_CA_CERT };
  } else if (process.env.DB_SSL_ALLOW_UNAUTHORIZED === "true") {
    // Escape hatch for hosts that use a self-signed certificate and don't
    // publish a CA. The connection is encrypted but the server isn't verified.
    console.warn(
      "DB_SSL_ALLOW_UNAUTHORIZED=true: database TLS certificate is NOT verified. Set DB_CA_CERT instead.",
    );
    poolConfig.ssl = { rejectUnauthorized: false };
  } else {
    poolConfig.ssl = { rejectUnauthorized: true };
  }
}

if (isFullUri) {
  poolConfig.connectionString = dbUrl;
} else {
  if (dbUrl) {
    console.warn("DB_URL is not a full PostgreSQL URI; falling back to DB_HOST/etc.");
  }
  if (!process.env.DB_HOST) {
    throw new Error(
      "Database not configured: set DB_URL or DB_HOST/DB_USER/DB_PASSWORD/DB_NAME",
    );
  }
  poolConfig.host = process.env.DB_HOST;
  if (process.env.DB_PORT) poolConfig.port = Number(process.env.DB_PORT);
  if (process.env.DB_USER) poolConfig.user = process.env.DB_USER;
  if (process.env.DB_PASSWORD) poolConfig.password = process.env.DB_PASSWORD;
  if (process.env.DB_NAME) poolConfig.database = process.env.DB_NAME;
}

const pool = new Pool(poolConfig);

pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
});

const db = {
  query: (text, params) => pool.query(text, params),
  all: async (text, params) => (await pool.query(text, params)).rows,
  getClient: () => pool.connect(), // caller must release(); use for transactions
  end: () => pool.end(),
};

export default db;