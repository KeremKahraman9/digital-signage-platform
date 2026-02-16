import { IPlatformAdapter } from './IPlatformAdapter';
import { ScheduleEngine } from './ScheduleEngine';
import { OfflineCacheManager } from './OfflineCacheManager';
import { ProofOfPlayService } from './ProofOfPlayService';
import { PlayerState, Schedule, MediaAsset, PlayerState as StateType, Playlist } from './types';

export class PlayerCore {
    private state: StateType = 'INIT';
    private schedules: Schedule[] = [];
    private currentAssetIndex: number = 0;
    private playbackTimer: any = null;

    constructor(
        private adapter: IPlatformAdapter,
        private engine: ScheduleEngine,
        private cache: OfflineCacheManager,
        private pop: ProofOfPlayService
    ) { }

    public async start() {
        console.log("[PlayerCore] Starting...");
        await this.adapter.initialize();
        this.transitionTo('SYNCING');

        // Load dynamic data from server
        this.schedules = await this.loadLocalSchedules();
        await this.syncAllAssets();

        this.runMainLoop();
    }

    private async syncAllAssets() {
        for (const schedule of this.schedules) {
            await this.cache.syncPlaylist(schedule.playlist);
        }
    }

    private transitionTo(newState: StateType) {
        console.log(`[PlayerCore] State Change: ${this.state} -> ${newState}`);
        this.state = newState;
    }

    private runMainLoop() {
        // Heartbeat & Watchdog
        setInterval(() => {
            this.adapter.updateWatchdog();
        }, 5000);

        // Playback Logic
        this.playNext();
    }

    private playNext() {
        if (this.playbackTimer) clearTimeout(this.playbackTimer);

        const now = new Date();
        const activePlaylist = this.engine.resolveActivePlaylist(this.schedules, now);

        if (!activePlaylist || activePlaylist.assets.length === 0) {
            this.handleNoContent();
            return;
        }

        this.transitionTo('PLAYING');

        // Loop within the active playlist
        if (this.currentAssetIndex >= activePlaylist.assets.length) {
            this.currentAssetIndex = 0;
        }

        const asset = activePlaylist.assets[this.currentAssetIndex];
        this.renderAsset(asset);

        // Schedule next play
        if (asset.type === 'VIDEO' && asset.duration === 0) {
            // Wait for video ended event (In a real app, this should be handled via event emitter from UI)
            // For this implementation, we'll check the DOM video element
            const video = document.getElementById('screen-video') as HTMLVideoElement;
            if (video) {
                video.onended = () => {
                    this.currentAssetIndex++;
                    this.playNext();
                };
                return;
            }
        }

        // Default or Image duration
        const duration = asset.duration || 5000;
        this.playbackTimer = setTimeout(() => {
            this.currentAssetIndex++;
            this.playNext();
        }, duration);
    }

    private async renderAsset(asset: MediaAsset) {
        console.log(`[PlayerCore] Preparing Asset: ${asset.id}`);

        // 1. Try to get Local Blob URL from Cache
        const localUrl = await this.cache.getLocalUrl(asset.id);
        const finalUrl = localUrl || asset.url; // Fallback to remote if cache fails

        if (!localUrl) {
            console.warn(`[PlayerCore] Asset ${asset.id} not in cache, playing from remote: ${asset.url}`);
        }

        // 2. Perform actual rendering (Logic for UI)
        // In this architecture, we would emit an event or call a specialized renderer
        // For simulation, we assume success.

        // 3. Log Proof-of-Play
        this.pop.record({
            assetId: asset.id,
            playlistId: "current_active",
            timestamp: new Date().toISOString(),
            duration: asset.duration,
            status: 'SUCCESS'
        });

        // The UI should use finalUrl to update <img> or <video> tags
    }

    private handleNoContent() {
        console.warn("[PlayerCore] No active schedule found. Playing default fallback.");
        // Implement fallback asset logic
        setTimeout(() => this.playNext(), 10000);
    }

    private async loadLocalSchedules(): Promise<Schedule[]> {
        const SERVER_IP = 'localhost'; // Use localhost for dev info
        const deviceId = localStorage.getItem('ds_device_id') || 'webos-device-01';
        try {
            const resp = await fetch(`http://${SERVER_IP}:4000/api/sync/${deviceId}`);
            const data = await resp.json();
            return data.schedules;
        } catch (e) {
            console.error("Local sync fetch failed, using internal fallback", e);
            return [];
        }
    }
}
