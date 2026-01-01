# Technical Documentation for New UI Validation App

This document provides a complete technical overview of the **New UI Validation App**, a Shopify App built with Remix that provides a custom Checkout UI Extension. The app allows merchants to define custom text fields in the admin, which are then rendered in the checkout process.

---

## 1. Initial Setup

### App Creation
The app is built using the Shopify CLI with the Remix template.
- **Template**: Remix Implementation (React Router v7)
- **Type**: Embedded App (loads inside Shopify Admin)

### Environment Configuration
The app relies on a `.env` file in the root directory.
- `SHOPIFY_API_KEY`: Client ID of the app.
- `SHOPIFY_API_SECRET`: Client Secret.
- `SCOPES`: Access scopes required (e.g., `write_products`, `read_customer_events`).
- `SHOPIFY_APP_URL`: The public URL of the app (handled automatically during dev by `cloudflared`).
- `DATABASE_URL`: Connection string for the database (e.g., `file:dev.sqlite`).

### File & Folder Structure
- **`/app`**: Contains the main application logic (Remix).
    - **`routes/`**: Handles URL routing (Admin UI pages & API endpoints).
    - **`models/`**: Interactions with data storage.
    - **`db.server.js`**: Database connection initialization.
    - **`shopify.server.js`**: Shopify App configuration and auth setup.
- **`/extensions`**: Contains Shopify Extensions.
    - **`custom-text-field/`**: The Checkout UI Extension code.
- **`/prisma`**: Database schema and migrations.
    - **`schema.prisma`**: Defines the `Session` table.
    - **`dev.sqlite`**: Local SQLite database file.

### First Files Added/Executed
1.  **`package.json`**: Defines dependencies and scripts.
2.  **`shopify.app.toml`**: Main configuration for the app (name, URLs, scopes).
3.  **`app/shopify.server.js`**: Initializes the `shopifyApp` object, setting up authentication and session storage.
4.  **`app/entry.server.jsx`**: Entry point for the Remix server.

---

## 2. Field & Layout Implementation

### Layout Structure
The app uses **Polaris** components for the Admin UI to match Shopify's design system.
- **`Page`**, **`Layout`**, **`Card`**, **`BlockStack`**: Used to structure the admin dashboard.

### Adding Fields (Admin Side)
- **Route**: `app/routes/app.create-text-field.jsx`
- **Process**:
    1.  User enters `Title`, `Label`, `Required` status, and `Error Message`.
    2.  `handleSave` triggers a `POST` request to the same route.
    3.  The `action` function saves the new block data.

### Checkout Layout (Extension Side)
- **File**: `extensions/custom-text-field/src/Checkout.jsx`
- **Component**: `<TextField />` wrapped in `<BlockStack />`.
- **Logic**:
    - Uses `useSettings()` to get the `block_id` entered by the merchant in the Checkout Editor.
    - Uses `useBuyerJourneyIntercept` to validation checks (block checkout if required & empty).

### Data Storage & Retrieval
- **Storage**: Data is NOT stored in the SQLite database (except for Sessions). It is stored in **Shop Metafields**.
    - **Namespace**: `validation_app`
    - **Key**: `blocks`
    - **Type**: `json`
    - **Method**: The app reads all blocks, pushes the new one, and updates the metafield.
- **Retrieval**:
    - **Admin**: Reads the metafield JSON.
    - **Checkout**: The extension calls the app's internal API (`/api/block/:id`) to get the specific block's configuration.

---

## 3. Server-Side Logic

### Server Files
- **`metafield.server.js`**: Contains helper functions (`getBlocksFromAdmin`, `addBlock`, `updateBlock`, `deleteBlock`) to effectively treat the Shop Metafield as a database for the blocks. It executes GraphQL mutations against the Shopify Admin API.
- **`db.server.js`**: Singleton instance of the Prisma client for session management.
- **`shopify.server.js`**: Configures the Shopify App object, including auth strategies, webhooks, and session storage.

### Request & Data Handling
1.  **Admin UI Requests**: handled by Remix `loader` (GET) and `action` (POST). Authenticated via `authenticate.admin(request)`.
2.  **Extension API Requests**:
    -   Endpoint: `app/routes/api.block.$id.jsx`
    -   The request includes `?shop=...`.
    -   **CORS**: Handles preflight `OPTIONS` requests to allow fetch from the checkout domain.
    -   **Auth**: It uses `unauthenticated.admin(shop)` to get an admin context without a user session, relying on the offline token stored in SQLite to query the Metafields.

---

## 4. Code Flow Explanation

### Execution Order
1.  **App Start**: `shopify app dev` starts the node server and the local tunnel.
2.  **Installation**: Merchant installs the app -> `shopify.server.js` handles OAuth -> Session stored in SQLite.
3.  **Admin Creation**:
    -   Merchant fills form -> `create-text-field.jsx` Action -> `metafield.server.js` (GraphQL Mutation) -> Updates Shop Metafield.
4.  **Checkout Rendering**:
    -   Customer visits checkout -> `Checkout.jsx` loads -> reads `block_id` from settings.
    -   `useEffect` calls `fetch(APP_URL/api/block/ID)`.
    -   App Logic: `api.block.$id.jsx` -> validates shop -> finds offline session -> fetches Metafield -> finds block by ID -> returns JSON.
    -   Extension renders specific field based on JSON.
5.  **Validation**:
    -   User clicks "Pay now" -> `useBuyerJourneyIntercept` checks if field is required & empty -> Blocks progress if needed.

---

## 5. Packages & Dependencies

### Core Packages
- **`@shopify/shopify-app-react-router`**: Main library to integrate Shopify Auth and context with Remix (React Router).
- **`@shopify/polaris`**: React component library for the Admin UI.
- **`prisma` & `@prisma/client`**: ORM for managing the SQLite database (Session storage).
- **`@shopify/shopify-app-session-storage-prisma`**: Adapter to store Shopify sessions in Prisma.

### Extension Packages
- **`@shopify/ui-extensions-react`**: React bindings for building Checkout UI Extensions.

### Utilities
- **`remix-utils`**: Used for `cors` helper to enable cross-origin requests from checkout to the app app.
- **`isbot`**: Detects bots (standard Remix dependency).

---

## 6. Build & Run Instructions

### Install Dependencies
Run this in the root directory:
```bash
npm install
```

### Run Locally
Start the development server (backend + frontend + extensions):
```bash
npm run dev
# OR
shopify app dev
```
Follow the prompt to log in to Shopify Partners and select your app.

### Database Setup
The app uses SQLite. Ensure the database is initialized:
```bash
npm run setup
```
This runs `prisma generate` and `prisma migrate deploy`.

### Deploy
To deploy the app to Shopify infrastructure (or update the config):
```bash
npm run deploy
# OR
shopify app deploy
```

---

## 7. Configuration & Settings

### Environment Variables
These are typically managed automatically by the Shopify CLI in development (`shopify.app.toml` links to them), but in production, you must set:
- `SHOPIFY_API_KEY`
- `SHOPIFY_API_SECRET`
- `SCOPES`
- `SHOPIFY_APP_URL`

### Shopify Settings
- **Embedded App**: Must be set to `true` in `shopify.app.toml`.
- **Access Scopes**: Must match what is in `shopify.app.toml`. If changed, run `shopify app config push`.

### Extension Settings
- The extension configuration is defined in `shopify.extension.toml`.
- **Target**: `purchase.checkout.block.render`
- **Settings**: Defined under `[extensions.settings]`, specifically the `block_id` field which links the UI component to the data created in the app.
