export type MediaType = 'IMAGE' | 'VIDEO' | 'HTML';

export interface MediaAsset {
    id: string;
    url: string;
    hash: string; // SHA-256 for integrity checks
    type: MediaType;
    duration: number; // in milliseconds
}

export interface Playlist {
    id: string;
    assets: MediaAsset[];
}

export interface Schedule {
    id: string;
    priority: number;
    daysOfWeek: number[]; // 0-6
    startTime: string; // HH:mm:ss
    endTime: string; // HH:mm:ss
    startDate?: string; // YYYY-MM-DD
    endDate?: string; // YYYY-MM-DD
    playlist: Playlist;
}

export interface DeviceConfig {
    deviceId: string;
    heartbeatInterval: number;
    syncInterval: number;
}

export type PlayerState = 'INIT' | 'SYNCING' | 'PLAYING' | 'ERROR';

export interface NetworkInfo {
    isOnline: boolean;
    type: string;
}
