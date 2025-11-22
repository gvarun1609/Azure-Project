// src/utils/crypto.js
// Client-side crypto helpers for AES-GCM encryption of JSON and files.
// Exports: generateDEK, bufToBase64, base64ToBuf, encryptJsonWithDEK, encryptFileWithDEK, importDEKFromBase64, decryptJsonWithDEK (for testing)

function bufToBase64(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function base64ToBuf(b64) {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

export async function generateDEK() {
  const key = await window.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const raw = await window.crypto.subtle.exportKey("raw", key);
  return {
    keyObj: key,
    keyBase64: bufToBase64(raw)
  };
}

export async function importDEKFromBase64(b64) {
  const raw = base64ToBuf(b64);
  return window.crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM" },
    true,
    ["encrypt", "decrypt"]
  );
}

export async function encryptJsonWithDEK(keyObj, jsonObj) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV
  const encoder = new TextEncoder();
  const plaintext = encoder.encode(JSON.stringify(jsonObj));
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    keyObj,
    plaintext
  );
  return {
    ivBase64: bufToBase64(iv.buffer),
    ciphertextBase64: bufToBase64(ciphertext)
  };
}

export async function decryptJsonWithDEK(keyObj, ivBase64, ciphertextBase64) {
  const iv = base64ToBuf(ivBase64);
  const ct = base64ToBuf(ciphertextBase64);
  const plaintextBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(iv) },
    keyObj,
    ct
  );
  const decoder = new TextDecoder();
  return JSON.parse(decoder.decode(plaintextBuffer));
}

export async function encryptFileWithDEK(keyObj, file) {
  // reads file as ArrayBuffer then encrypts it with AES-GCM
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const arrayBuffer = await file.arrayBuffer();
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv },
    keyObj,
    arrayBuffer
  );
  return {
    ivBase64: bufToBase64(iv.buffer),
    ciphertextBase64: bufToBase64(ciphertext),
    filename: file.name,
    size: file.size,
    type: file.type
  };
}
