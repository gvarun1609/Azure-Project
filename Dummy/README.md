# College Encryption Frontend

## Setup
1. Install: `npm install`
2. Start: `npm start`
3. The app runs at `http://localhost:3000`.

## Configuration
Edit `src/config.js`:
- `API_BASE` — set to your backend base URL, e.g. `https://your-backend.example.com`
- `LOGO_URL` — you can leave the provided local path to display the uploaded image or replace with your own.

## API expectations
Backend endpoints expected:
- POST /api/wrap-key -> { dek_base64 } => { wrappedDEK }
- POST /api/submit -> { ciphertext_base64, iv_base64, wrappedDEK, metadata }
- POST /api/admin/login -> { username, password } => { token }
- GET  /api/admin/records -> Authorization: Bearer token
- POST /api/admin/decrypt -> Authorization: Bearer token { recordId } => { plaintext }

## Security note
This frontend performs client-side encryption and sends the raw DEK to the backend to be wrapped by Key Vault. Ensure the communication is HTTPS and the backend handles wrapping securely without logging keys. In production, consider advanced flows (e.g., using ephemeral key exchange or public-key encryption).
