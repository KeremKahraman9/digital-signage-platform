import { IPlatformAdapter } from './IPlatformAdapter';
import { NetworkInfo } from './types';
import html2canvas from 'html2canvas';

export class BrowserAdapter implements IPlatformAdapter {
    private watchdogLog: string[] = [];

    public async initialize(): Promise<void> {
        console.log("[BrowserAdapter] Initializing Browser Environment...");
        return Promise.resolve();
    }

    public getStoragePath(): string {
        // Browsers don't have a direct file system path like native OS,
        // so we use a virtual prefix for indexedDB or Cache API.
        return 'virtual://browser-storage/';
    }

    public restartApp(): void {
        console.warn("[BrowserAdapter] Restarting app via window.location.reload()");
        window.location.reload();
    }

    public getNetworkStatus(): NetworkInfo {
        return {
            isOnline: navigator.onLine,
            type: (navigator as any).connection?.effectiveType || 'unknown'
        };
    }

    public async takeScreenshot(): Promise<string> {
        console.log("[BrowserAdapter] Capturing real-time screenshot...");
        const screenElement = document.getElementById('screen');
        if (!screenElement) return "";

        try {
            const canvas = await html2canvas(screenElement, {
                useCORS: true,
                allowTaint: true,
                backgroundColor: null
            });
            // Return only the base64 part
            return canvas.toDataURL("image/png").split(',')[1];
        } catch (e) {
            console.error("Screenshot capture failed", e);
            return "";
        }
    }

    public updateWatchdog(): void {
        const timestamp = new Date().toISOString();
        // For simulation, we log it. In a real player, this could touch a specific key in LocalStorage
        // that a separate "Monitor" web-worker checks.
        localStorage.setItem('ds_watchdog_last_heartbeat', timestamp);
    }
}
