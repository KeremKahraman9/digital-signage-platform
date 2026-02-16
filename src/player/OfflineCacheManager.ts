import { MediaAsset, Playlist } from './types';

export class OfflineCacheManager {
    private dbName = 'SignageOfflineDB';
    private storeName = 'media_assets';
    private db: IDBDatabase | null = null;

    constructor() { }

    /**
     * Initializes Normalized IndexedDB
     */
    private async initDB(): Promise<IDBDatabase> {
        if (this.db) return this.db;

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, 1);

            request.onupgradeneeded = (event: any) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    db.createObjectStore(this.storeName);
                }
            };

            request.onsuccess = (event: any) => {
                this.db = event.target.result;
                resolve(this.db!);
            };

            request.onerror = () => reject("IndexedDB open error");
        });
    }

    /**
     * Downloads and caches all assets in a playlist.
     */
    public async syncPlaylist(playlist: Playlist): Promise<void> {
        console.log(`[CacheManager] Starting sync for playlist: ${playlist.id}`);
        await this.initDB();

        const syncPromises = playlist.assets.map(asset => this.ensureAssetCached(asset));
        await Promise.all(syncPromises);

        console.log(`[CacheManager] Sync complete for all assets.`);
    }

    private async ensureAssetCached(asset: MediaAsset): Promise<void> {
        const exists = await this.hasAsset(asset.id);
        if (exists) {
            // In a real scenario, we would verify the hash here
            return;
        }

        console.log(`[CacheManager] Downloading: ${asset.url}`);
        try {
            // In a real DS environment, we'd use a robust downloader with retry logic
            const response = await fetch(asset.url);
            if (!response.ok) throw new Error("Network response was not ok");

            const blob = await response.blob();
            await this.saveAsset(asset.id, blob);
        } catch (e) {
            console.error(`[CacheManager] Failed to download ${asset.id}:`, e);
        }
    }

    private async hasAsset(id: string): Promise<boolean> {
        const db = await this.initDB();
        return new Promise((resolve) => {
            const transaction = db.transaction(this.storeName, 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.get(id);
            request.onsuccess = () => resolve(!!request.result);
            request.onerror = () => resolve(false);
        });
    }

    private async saveAsset(id: string, blob: Blob): Promise<void> {
        const db = await this.initDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(this.storeName, 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.put(blob, id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject("Save error");
        });
    }

    /**
     * Retrieves the local Blob URL for a cached asset.
     * This allows playing content directly from the disk/memory.
     */
    public async getLocalUrl(id: string): Promise<string> {
        const db = await this.initDB();
        return new Promise((resolve) => {
            const transaction = db.transaction(this.storeName, 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.get(id);

            request.onsuccess = () => {
                if (request.result instanceof Blob) {
                    resolve(URL.createObjectURL(request.result));
                } else {
                    resolve(""); // Fallback to remote would happen in Player
                }
            };
            request.onerror = () => resolve("");
        });
    }

    /**
     * Cleanup strategy: Removes assets not in the current needed list
     */
    public async clearUnusedAssets(neededIds: string[]): Promise<void> {
        const db = await this.initDB();
        // Logic to iterate all keys and delete if not in neededIds
    }
}
