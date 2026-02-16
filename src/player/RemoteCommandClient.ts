import { IPlatformAdapter } from './IPlatformAdapter';
import { PlayerCore } from './Player';

export class RemoteCommandClient {
    private ws: WebSocket | null = null;
    private reconnectTimer: any = null;

    constructor(
        private player: PlayerCore,
        private adapter: IPlatformAdapter,
        private wsUrl: string
    ) { }

    public connect() {
        console.log(`[WS] Connecting to ${this.wsUrl}...`);

        try {
            this.ws = new WebSocket(this.wsUrl);

            this.ws.onopen = () => {
                console.log("[WS] Connected to command server.");
                if (this.reconnectTimer) clearTimeout(this.reconnectTimer);

                // Identify device to server
                const deviceId = this.getOrCreateDeviceId();
                this.ws?.send(JSON.stringify({
                    type: 'IDENTIFY',
                    deviceId: deviceId,
                    version: '1.0.0'
                }));
            };

            this.ws.onmessage = (event) => {
                try {
                    const cmd = JSON.parse(event.data);
                    this.handleCommand(cmd);
                } catch (e) {
                    console.error("[WS] Invalid command format", e);
                }
            };

            this.ws.onclose = () => {
                console.warn("[WS] Connection lost. Retrying in 5s...");
                this.reconnectTimer = setTimeout(() => this.connect(), 5000);
            };

            this.ws.onerror = (err) => {
                console.error("[WS] Socket error", err);
                this.ws?.close();
            };
        } catch (e) {
            console.error("[WS] Startup error", e);
        }
    }

    private handleCommand(cmd: { type: string, payload?: any }) {
        console.log(`[WS] Received remote command: ${cmd.type}`);

        switch (cmd.type) {
            case 'RESTART':
                this.adapter.restartApp();
                break;
            case 'SYNC_NOW':
                // Re-trigger player sync sequence
                this.player.start();
                break;
            case 'TAKE_SCREENSHOT':
                this.adapter.takeScreenshot().then(imgBase64 => {
                    console.log("[WS] Sending screenshot back to server.");
                    this.ws?.send(JSON.stringify({
                        type: 'SCREENSHOT_RESPONSE',
                        deviceId: this.getOrCreateDeviceId(),
                        data: imgBase64
                    }));
                });
                break;
            default:
                console.warn(`[WS] Unknown command: ${cmd.type}`);
        }
    }

    private getOrCreateDeviceId(): string {
        let id = localStorage.getItem('ds_device_id');
        if (!id) {
            // Generate a random ID like 'webos-device-x7z9'
            const randomSuffix = Math.random().toString(36).substring(7);
            id = `webos-device-${randomSuffix}`;
            localStorage.setItem('ds_device_id', id);
            console.log(`[WS] Generated new Device ID: ${id}`);
        } else {
            console.log(`[WS] Loaded existing Device ID: ${id}`);
        }
        return id;
    }
}
