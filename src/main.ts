import { PlayerCore } from './player/Player';
import { BrowserAdapter } from './player/BrowserAdapter';
import { ScheduleEngine } from './player/ScheduleEngine';
import { OfflineCacheManager } from './player/OfflineCacheManager';
import { ProofOfPlayService } from './player/ProofOfPlayService';
import { RemoteCommandClient } from './player/RemoteCommandClient';
import { MediaAsset } from './player/types';

// GLOBAL ERROR CATCHER
window.onerror = (msg, url, line, col, error) => {
    const screen = document.getElementById('screen');
    if (screen) screen.innerText = `CRASH: ${msg}\nLine: ${line}`;
    console.error(msg, error);
};

// UI Helper
function logToScreen(msg: string) {
    const logs = document.getElementById('logs');
    if (logs) {
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.innerText = `[${new Date().toLocaleTimeString()}] ${msg}`;
        logs.prepend(entry);
    }
}

function updateStateUI(state: string) {
    const el = document.getElementById('player-state');
    if (el) el.innerText = state;
}

function updateScreenUI(asset: MediaAsset, isLocal: boolean) {
    const screen = document.getElementById('screen');
    const screenText = document.getElementById('screen-text');
    const screenImg = document.getElementById('screen-img') as HTMLImageElement;
    let screenVideo = document.getElementById('screen-video') as HTMLVideoElement;

    if (!screenVideo && screen) {
        screenVideo = document.createElement('video');
        screenVideo.id = 'screen-video';
        screenVideo.style.cssText = "display:none; max-width: 100%; max-height: 100%; object-fit: contain;";
        screen.appendChild(screenVideo);
    }

    if (screen && screenText && screenImg && screenVideo) {
        screen.style.borderColor = isLocal ? '#4caf50' : '#f44336';

        if (asset.type === 'IMAGE') {
            screenVideo.style.display = 'none';
            screenVideo.pause();
            screenText.style.display = 'none';
            screenImg.style.display = 'block';
            screenImg.crossOrigin = "anonymous";
            screenImg.src = asset.url;
        } else if (asset.type === 'VIDEO') {
            screenImg.style.display = 'none';
            screenText.style.display = 'none';
            screenVideo.style.display = 'block';
            screenVideo.src = asset.url;
            screenVideo.play().catch(e => console.error("Video play failed", e));
        } else {
            screenImg.style.display = 'none';
            screenVideo.style.display = 'none';
            screenVideo.pause();
            screenText.style.display = 'block';
            screenText.innerText = `FALLBACK: ${asset.id}`;
        }
    }
}

const adapter = new BrowserAdapter();
const engine = new ScheduleEngine();
const cache = new OfflineCacheManager();
const pop = new ProofOfPlayService();
const player = new PlayerCore(adapter, engine, cache, pop);

// BİLGİSAYARININ YEREL IP ADRESİNİ BURAYA YAZ (Örn: 192.168.1.x)
const SERVER_IP = 'localhost'; // Yerel IP adresin

const ws = new RemoteCommandClient(player, adapter, `ws://${SERVER_IP}:4000`);

// Intercept transitions and rendering
const originalTransition = (player as any).transitionTo.bind(player);
(player as any).transitionTo = (state: any) => {
    updateStateUI(state);
    logToScreen(`=> ${state}`);
    originalTransition(state);
};

const originalRender = (player as any).renderAsset.bind(player);
(player as any).renderAsset = async (asset: MediaAsset) => {
    const localUrl = await cache.getLocalUrl(asset.id);
    updateScreenUI(asset, !!localUrl);
    logToScreen(`Play: ${asset.id}`);
    await originalRender(asset);
};

// Start WS connection
ws.connect();

// Start Player (It will fetch schedules from PORT 4000)
player.start();
