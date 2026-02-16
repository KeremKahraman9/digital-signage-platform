# Project Overview

This is a **Digital Signage Platform** solution consisting of three main components: a cross-platform HTML5 Player, a Web Admin Panel, and a Backend API. The project aims to provide a stable, manageable, and offline-first digital signage experience across various devices (Tizen, webOS, Android, Windows).

## Components

### 1. Digital Signage Player (Root)
*   **Location:** `./` (Root directory)
*   **Tech Stack:** TypeScript, Vite, HTML5.
*   **Purpose:** The core playback engine that runs on the signage devices.
*   **Key Architecture:**
    *   **Adapter Pattern:** Uses `IPlatformAdapter` to abstract platform-specific operations (storage, power management, network) for cross-compatibility.
    *   **Offline-First:** Implements caching (`OfflineCacheManager`) to ensure playback continues without internet.
    *   **Scheduling:** Features a deterministic schedule engine (`ScheduleEngine`) for complex playlist management.
    *   **Proof-of-Play:** Logs and reports playback statistics.

### 2. Admin Panel
*   **Location:** `./admin-panel`
*   **Tech Stack:** TypeScript, Vite, Axios.
*   **Purpose:** A web-based dashboard for managing content, playlists, devices, and schedules.

### 3. Backend
*   **Location:** `./backend`
*   **Tech Stack:** Node.js, Express, TypeScript, WebSocket (`ws`).
*   **Purpose:** Provides REST API for the Admin Panel and WebSocket/REST endpoints for the Player (command & control, synchronization).

---

# Building and Running

Since this is a multi-project repository, you need to run commands for each component separately.

## Prerequisites
*   Node.js (Ensure a recent version is installed)
*   npm

## 1. Player (Root)
To run the player in development mode:
```bash
npm install
npm run dev
```
To build for production:
```bash
npm run build
```

## 2. Admin Panel
To run the admin panel:
```bash
cd admin-panel
npm install
npm run dev
```

## 3. Backend
To start the backend server:
```bash
cd backend
npm install
npm run dev
```

---

# Development Conventions

*   **Language:** TypeScript is strictly used across all projects.
*   **Module System:** ES Modules (`type: "module"` in `package.json`).
*   **Architecture:**
    *   **Interfaces:** Use interfaces (e.g., `IPlatformAdapter`) to define contracts for platform-specific logic.
    *   **Separation of Concerns:** Core player logic is separated into distinct modules (`player/` directory) like `ScheduleEngine`, `RemoteCommandClient`, etc.
*   **Styling:** Standard CSS (checked `style.css` in file list) or potentially utility classes if added later.
*   **State Management:** (To be determined, likely internal state in classes based on current structure).

# Key Files & Directories

*   `src/player/IPlatformAdapter.ts`: Core interface for device abstraction.
*   `src/player/Player.ts`: Main player logic entry point.
*   `freelance-draft.md`: Contains high-level project requirements and architectural notes.
*   `backend/src/index.ts`: Backend entry point.
