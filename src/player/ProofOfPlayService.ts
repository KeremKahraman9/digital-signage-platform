export interface PlayLog {
    assetId: string;
    playlistId: string;
    timestamp: string;
    duration: number;
    status: 'SUCCESS' | 'ERROR';
}

export class ProofOfPlayService {
    private logs: PlayLog[] = [];
    private readonly BATCH_SIZE = 10;

    constructor() { }

    public async record(log: PlayLog) {
        console.log(`[PoP] Logging play for ${log.assetId}`);
        this.logs.push(log);

        if (this.logs.length >= this.BATCH_SIZE) {
            await this.flush();
        }
    }

    /**
     * Sends logs to backend and clears local queue
     */
    public async flush() {
        if (this.logs.length === 0) return;

        console.log(`[PoP] Flushing ${this.logs.length} logs to backend...`);
        try {
            // In a real app: await fetch('/api/pop', { method: 'POST', body: JSON.stringify(this.logs) });
            this.logs = []; // Clear queue on success
        } catch (e) {
            console.error("[PoP] Failed to flush logs. Keeping them for next retry.");
        }
    }
}
