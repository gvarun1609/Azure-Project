// src/config.js
export const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";
export const LOGO_URL = "/mnt/data/A_table_in_the_image_details_a_technology_stack_us.png"; 
// if that path doesn't match, replace with the local path you want to use or an online URL.

// Example endpoints
export const ENDPOINTS = {
  WRAP_KEY: `${API_BASE}/api/wrap-key`,
  SUBMIT: `${API_BASE}/api/submit`,
  ADMIN_LOGIN: `${API_BASE}/api/admin/login`,
  ADMIN_RECORDS: `${API_BASE}/api/admin/records`,
  ADMIN_DECRYPT: `${API_BASE}/api/admin/decrypt`
};
