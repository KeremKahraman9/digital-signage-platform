# Digital Signage Platform

A comprehensive, cross-platform digital signage solution designed to run reliably on Tizen, webOS, Android, and Windows devices. The platform consists of an offline-first HTML5 player, a web-based admin panel, and a backend API for command and control.

## 🏗 Project Structure

The repository is organized into three main components:

1.  **Digital Signage Player** (Root)
    *   **Tech Stack:** TypeScript, Vite, HTML5
    *   **Description:** The playback engine that runs on end devices. It features an adapter pattern for cross-platform compatibility, offline caching, and a deterministic schedule engine.
2.  **Admin Panel** (`/admin-panel`)
    *   **Tech Stack:** TypeScript, Vite, Axios
    *   **Description:** A web dashboard for managing playlists, devices, content, and schedules.
3.  **Backend** (`/backend`)
    *   **Tech Stack:** Node.js, Express, TypeScript, WebSocket (`ws`)
    *   **Description:** The central server providing REST APIs for the admin panel and WebSocket connections for real-time device control (heartbeat, sync, restart).

## 🚀 Key Features

*   **Cross-Platform Support:** Single codebase running on multiple platforms via `IPlatformAdapter` abstraction.
*   **Offline-First:** Robust caching (`OfflineCacheManager`) ensures continuous playback during network outages.
*   **Advanced Scheduling:** Priority-based deterministic scheduling for precise content targeting (Day, Time, Date Range).
*   **Remote Management:** Real-time commands via WebSockets (Force Sync, Restart, Screenshot).
*   **Proof-of-Play:** Detailed logging and reporting of content playback statistics.

## 🛠 Installation & Development

This is a multi-project repository. You will need to set up each component individually.

### Prerequisites
*   Node.js (LTS version recommended)
*   npm

### 1. Player (Root Directory)
The core player application.

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build
```

### 2. Admin Panel
The management interface.

```bash
cd admin-panel

# Install dependencies
npm install

# Run in development mode
npm run dev
```

### 3. Backend API
The server handling data and communications.

```bash
cd backend

# Install dependencies
npm install

# Start the server (uses nodemon for hot-reloading)
npm run dev
```

## 📐 Architecture Highlights

*   **Adapter Pattern:** Platform-specific logic (storage, filesystem, power) is isolated in adapters, keeping the core logic clean and portable.
*   **State Management:** The player operates with an internal state machine to handle playback flow and schedule resolution.
*   **Real-time Comms:** Uses WebSockets for low-latency communication between the server and the players.

## 📝 License

Proprietary/Private
