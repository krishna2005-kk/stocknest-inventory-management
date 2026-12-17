import axios from "axios";
import { api_url } from "./url";

const createBaseUrl = axios.create({
  baseURL: api_url,
});

export const get = (url, config) => createBaseUrl.get(url, config);
