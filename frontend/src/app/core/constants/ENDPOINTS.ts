// File generated automatically. Do not edit
// import { environment } from "src/environments/environment";

export const BASE_PATH = `http://localhost:5000`;

export const ENDPOINTS = {
  GET: {
    '/clips/:hash': (hash: string | number) => `${BASE_PATH}/clips/${hash}`,
    '/clips': `${BASE_PATH}/clips`,
    '/jobs/:uuid': (uuid: string | number) => `${BASE_PATH}/jobs/${uuid}`,
    '/jobs': `${BASE_PATH}/jobs`,
  },
  POST: {
    '/clips/:hash': (hash: string | number) => `${BASE_PATH}/clips/${hash}`,
  },
  PATCH: {
    '/jobs/:uuid': (uuid: string | number) => `${BASE_PATH}/jobs/${uuid}`,
  },
} as const;
