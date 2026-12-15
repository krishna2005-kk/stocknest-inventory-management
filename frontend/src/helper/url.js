const configuredApiUrl = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

// REACT_APP_API_URL is the public API base URL ending in /api.
export const base_URL = configuredApiUrl.replace(/\/+$/, "").replace(/\/api$/i, "");
export const api_url = `${base_URL}/api`;
export const purchase_url = "/purchase";

[executed on device: krishna-kalsariya (63176347-14fb-47a3-8de6-c6d5fbb09dec)]