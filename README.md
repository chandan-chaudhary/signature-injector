# Seamless Signatures

Seamless Signatures provides a complete PDF signing experience: a backend that embeds visual signatures into PDFs and maintains a tamper-evident SHA-256 audit trail, plus a client-side PDF editor for placing signatures and initiating signing flows.

## Overview

The server accepts PDF files and signature metadata (page, coordinates, signer), renders signatures at precise positions using `pdf-lib`, computes SHA-256 hashes for both the original and signed documents, and persists audit records in MongoDB. The client is a Vite + React-based editor that lets users place, preview, and submit signatures to the backend.

This setup supports programmatic signing (via API), interactive web signing (via the client), batch workflows, and integrity verification checks to detect any post-signing tampering.

## Features

- PDF signature embedding at coordinate-level precision
- SHA-256 hashing for tamper detection
- Persistent audit trail and metadata stored in MongoDB
- APIs for signing, retrieval, and verification
- Web-based PDF editor for placing signatures and exporting signed PDFs

## Tech Stack

- Backend: Node.js, TypeScript, Express, `pdf-lib`, Mongoose (MongoDB driver)
- Frontend: React, TypeScript, Vite, Tailwind CSS, `react-pdf`, `react-signature-canvas`
- Dev & Tooling: `tsx`, TypeScript, Vite, ESLint, Tailwind CSS

## Prerequisites

- Node.js 18+ and npm
- MongoDB (local or cloud)

## Installation

Follow these steps to set up both server and client locally.

# Server

  ```bash
  cd server
  npm install
  ```

  Create a `.env` in the `server/` directory with at least:

  ```env
  PORT=4000
  MONGO_URI=mongodb+srv://<user>:<pass>@cluster.example.mongodb.net/dbname
  ```

# Client

  ```bash
  cd client
  npm install
  ```

  Create a `.env` in the `client/` directory with at least:

  ```env
  VITE_BACKEND_API_URL=http://localhost:8080
  ```

## Running Locally

- Start the server (development):

  ```bash
  cd server
  npm run dev
  ```

- Start the client (development):

  ```bash
  cd client
  npm run dev
  ```

After both are running, open the client (usually `http://localhost:5173`) and use its UI to upload/place signatures; the client will call the server API at the configured.

## Notes

- Server scripts: `npm run dev` (watch mode via `tsx`), `npm run build` and `npm start` for production.
- Client scripts: `npm run dev` (Vite), `npm run build`, `npm run preview`.

If you want, I can also add example API request payloads and curl snippets for signing and verification endpoints.
