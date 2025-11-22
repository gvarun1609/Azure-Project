// src/api.js
import axios from "axios";
import { ENDPOINTS } from "./config";

export async function wrapKey(dekBase64) {
  const res = await axios.post(ENDPOINTS.WRAP_KEY, { dek_base64: dekBase64 });
  return res.data;
}

export async function submitEncrypted(payload) {
  // payload: {ciphertext_base64, iv_base64, wrappedDEK, metadata}
  const res = await axios.post(ENDPOINTS.SUBMIT, payload);
  return res.data;
}

export async function adminLogin(username, password) {
  const res = await axios.post(ENDPOINTS.ADMIN_LOGIN, { username, password });
  return res.data;
}

export async function fetchRecords(token) {
  const res = await axios.get(ENDPOINTS.ADMIN_RECORDS, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data;
}

export async function decryptRecord(token, recordId) {
  const res = await axios.post(
    ENDPOINTS.ADMIN_DECRYPT,
    { recordId },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data;
}
