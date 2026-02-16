import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import http from 'http';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import prisma from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Serve static media files
app.use('/media', express.static(path.join(__dirname, '../media')));

// MULTER SETUP
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../media');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir);
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});
const upload = multer({ storage });

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Active WebSocket connections (still in-memory)
const connectedDevices = new Map<string, WebSocket>();

const currentPlaylist = {
    id: "pl_webos_1",
    assets: [
        { id: "asset_dog", type: "IMAGE", url: "https://picsum.photos/id/237/1920/1080", duration: 10000, hash: "h1" },
        { id: "asset_laptop", type: "IMAGE", url: "https://picsum.photos/id/1/1920/1080", duration: 5000, hash: "h2" }
    ]
};

// 1. SYNC ENDPOINT
app.get('/api/sync/:deviceId', async (req, res) => {
    const { deviceId } = req.params;
    console.log(`[API] Sync requested: ${deviceId}`);

    try {
        // Update last seen
        await prisma.device.update({
            where: { deviceId },
            data: { lastSeen: new Date() }
        }).catch(() => {
            // Device might not exist yet if only hitting generic sync without identifying
            console.log(`[API] Device ${deviceId} not found in DB during sync (ignoring update)`);
        });

        const device = await prisma.device.findUnique({
            where: { deviceId },
            include: {
                currentBroadcastFlow: {
                    include: { medias: true }
                }
            }
        });

        let outputPlaylist = currentPlaylist;

        if (device?.currentBroadcastFlow) {
            outputPlaylist = {
                id: device.currentBroadcastFlow.id,
                assets: device.currentBroadcastFlow.medias.map((m: any) => ({
                    id: m.id,
                    type: m.type,
                    url: m.url,
                    duration: m.duration,
                    hash: m.hash
                }))
            };
        }

        res.json({
            schedules: [{
                id: "sch_live",
                priority: 10,
                daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
                startTime: "00:00:00",
                endTime: "23:59:59",
                playlist: outputPlaylist
            }]
        });
    } catch (error: unknown) {
        console.error("Sync error:", error);
        res.status(500).json({ error: "Sync failed" });
    }
});

// 2. DEVICE LIST & STATUS ENDPOINT
app.get('/api/devices', async (req, res) => {
    try {
        const devices = await prisma.device.findMany();
        const list = devices.map((d: any) => ({
            ...d,
            isOnline: connectedDevices.has(d.deviceId) // Source of truth for realtime status
        }));
        res.json(list);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch devices" });
    }
});

// 2.5 GET SINGLE DEVICE DETAILS
app.get('/api/devices/:deviceId', async (req, res) => {
    const { deviceId } = req.params;

    try {
        const device = await prisma.device.findUnique({
            where: { deviceId },
            include: {
                currentBroadcastFlow: {
                    include: { medias: true }
                }
            }
        });

        if (!device) {
            return res.status(404).json({ error: "Device not found" });
        }

        let outputPlaylist = currentPlaylist;
        if (device.currentBroadcastFlow) {
            outputPlaylist = {
                id: device.currentBroadcastFlow.id,
                assets: device.currentBroadcastFlow.medias.map((m: any) => ({
                    id: m.id,
                    type: m.type,
                    url: m.url,
                    duration: m.duration,
                    hash: m.hash
                }))
            };
        }

        const details = {
            ...device,
            isOnline: connectedDevices.has(deviceId),
            currentSchedule: {
                id: "sch_live",
                name: device.currentBroadcastFlow ? device.currentBroadcastFlow.name : "Default Daily Schedule",
                playlist: outputPlaylist
            }
        };

        res.json(details);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch device details" });
    }
});

// BROADCAST FLOW ENDPOINTS
app.post('/api/upload', upload.array('files'), async (req, res) => {
    const files = req.files as Express.Multer.File[];
    const createdAssets = [];

    try {
        for (const file of files) {
            const asset = await prisma.media.create({
                data: {
                    filename: file.filename,
                    type: file.mimetype.startsWith('video/') ? 'VIDEO' : 'IMAGE',
                    url: `http://localhost:4000/media/${file.filename}`,
                    duration: file.mimetype.startsWith('video/') ? 0 : 5000,
                    hash: `h_${file.filename}`
                }
            });
            createdAssets.push(asset);
        }
        res.json(createdAssets);
    } catch (error) {
        console.error("Upload error:", error);
        res.status(500).json({ error: "Upload failed" });
    }
});

app.post('/api/broadcast', async (req, res) => {
    const { deviceIds, assets } = req.body;
    console.log(`[API] Broadcast request for devices: ${deviceIds.join(', ')}`);

    try {
        // Create a new Broadcast Flow record
        const flowName = `Broadcast ${new Date().toLocaleString()}`;

        // Find existing media by ID or create if missing (assuming assets come from upload)
        // For simplicity, we assume assets have IDs that exist in Media table.
        // If assets are new or raw, we'd need more logic. 
        // We'll rely on the IDs provided.
        const mediaIds = assets.map((a: any) => ({ id: a.id }));

        const flow = await prisma.broadcastFlow.create({
            data: {
                name: flowName,
                medias: {
                    connect: mediaIds
                }
            }
        });

        // Update devices to use this flow
        await prisma.device.updateMany({
            where: { deviceId: { in: deviceIds } },
            data: { currentBroadcastFlowId: flow.id }
        });

        // Trigger SYNC command via WebSocket
        deviceIds.forEach((deviceId: string) => {
            const client = connectedDevices.get(deviceId);
            if (client && client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({ type: 'SYNC_NOW', payload: {} }));
            }
        });

        res.json({ status: "BROADCASTED", flowId: flow.id });
    } catch (error) {
        console.error("Broadcast error:", error);
        res.status(500).json({ error: "Broadcast failed" });
    }
});

// 3. REMOTE COMMAND ENDPOINT
app.post('/api/commands', (req, res) => {
    const { type, deviceId } = req.body;
    console.log(`[API] Command ${type} -> ${deviceId}`);

    const client = connectedDevices.get(deviceId);
    if (client && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ type, payload: {} }));
        return res.json({ status: "SENT" });
    }

    res.status(404).json({ error: "Device not found or offline" });
});

// 4. WEBSOCKET LOGIC
wss.on('connection', (ws) => {
    let currentDeviceId: string | null = null;

    ws.on('message', async (message) => {
        console.log("[WS] Raw message received:", message.toString());
        try {
            const data = JSON.parse(message.toString());
            console.log("[WS] Parsed type:", data.type);

            if (data.type === 'IDENTIFY') {
                console.log("[WS] Processing IDENTIFY for:", data.deviceId);
                currentDeviceId = data.deviceId;
                connectedDevices.set(data.deviceId, ws);

                await prisma.device.upsert({
                    where: { deviceId: data.deviceId },
                    update: {
                        isOnline: true,
                        lastSeen: new Date(),
                        version: data.version
                    },
                    create: {
                        deviceId: data.deviceId,
                        isOnline: true,
                        lastSeen: new Date(),
                        version: data.version,
                        name: `Device ${data.deviceId.substr(0, 4)}`
                    }
                });

                console.log(`[WS] Device identified & DB updated: ${data.deviceId}`);
            }

            if (data.type === 'SCREENSHOT_RESPONSE') {
                console.log(`[WS] Screenshot received from ${data.deviceId}`);
                await prisma.device.update({
                    where: { deviceId: data.deviceId },
                    data: {
                        lastScreenshot: data.data,
                        lastScreenshotTime: new Date()
                    }
                }).catch((e: unknown) => console.error("Error updating screenshot", e));
            }
        } catch (e) {
            console.error("[WS] Error parsing message", e);
        }
    });

    ws.on('close', async () => {
        if (currentDeviceId) {
            console.log(`[WS] Device disconnected: ${currentDeviceId}`);
            connectedDevices.delete(currentDeviceId);

            await prisma.device.update({
                where: { deviceId: currentDeviceId },
                data: { isOnline: false }
            }).catch((e: unknown) => console.error("Error updating offline status", e));
        }
    });
});


const PORT = 4000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Backend] running on http://localhost:${PORT}`);
});
