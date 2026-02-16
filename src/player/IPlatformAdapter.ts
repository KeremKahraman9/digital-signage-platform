import { NetworkInfo } from './types';

export interface IPlatformAdapter {
    /**
     * Initializes platform-specific hardware/API features.
     */
    initialize(): Promise<void>;

    /**
     * Gets the path where media assets should be stored locally.
     */
    getStoragePath(): string;

    /**
     * Restarts the application (Self-healing).
     */
    restartApp(): void;

    /**
     * Gets current network status.
     */
    getNetworkStatus(): NetworkInfo;

    /**
     * Captures a screenshot of the current player for remote monitoring.
     */
    takeScreenshot(): Promise<string>;

    /**
     * Writes a heartbeat to a physical file or system watchdog.
     */
    updateWatchdog(): void;
}
