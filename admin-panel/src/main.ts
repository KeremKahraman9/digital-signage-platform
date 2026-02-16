import './style.css'
import axios from 'axios';

const SERVER_IP = 'localhost';
const BACKEND_URL = `http://${SERVER_IP}:4000`;

interface Device {
  id: string;
  deviceId: string;  // The actual device identifier (e.g., "webos-device-xyz")
  isOnline: boolean;
  lastSeen: string;
  lastScreenshot?: string;
  lastScreenshotTime?: string;
}

// State to track auto-refresh (Live Mode) per device
const liveModes = new Set<string>();

// --- TAB SYSTEM & STATE ---
let activeTab = 'devices';
let selectedFiles: File[] = [];

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div>
    <div class="dashboard-header">
      <h1>Digital Signage Hub</h1>
      <button id="refresh-btn">🔄 Refresh List</button>
    </div>

    <div class="tab-system">
      <button class="tab-btn active" data-tab="devices">Devices</button>
      <button class="tab-btn" data-tab="broadcast">Broadcast Flow</button>
    </div>

    <div id="devices-tab" class="tab-content active">
      <div id="device-grid" class="device-grid">
        <!-- Devices will be injected here -->
      </div>
    </div>

    <div id="broadcast-tab" class="tab-content">
      <div class="broadcast-container">
        <div class="upload-section">
          <div class="section-title">1. Upload Media</div>
          <div class="upload-area" id="drop-zone">
            <span>📁 Click or Drag Media Here</span>
            <input type="file" id="file-input" multiple style="display: none" accept="image/*,video/*">
          </div>
          <div id="upload-preview" class="preview-list"></div>
        </div>
        
        <div class="target-section">
          <div class="section-title">2. Select Devices</div>
          <div id="device-select-list" class="device-select-list">
            <!-- Choice list will be injected here -->
          </div>
          <div class="broadcast-actions">
            <button id="btn-broadcast" class="btn-primary" disabled>🚀 Broadcast to Selected Devices</button>
          </div>
        </div>
      </div>
    </div>
  </div>
`;

// --- TAB LOGIC ---
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.getAttribute('data-tab')!;
    activeTab = tab;

    // Update UI
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById(`${tab}-tab`)!.classList.add('active');

    if (tab === 'broadcast') {
      renderDeviceSelection();
    }
  });
});

// --- BROADCAST LOGIC ---
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const dropZone = document.getElementById('drop-zone');

dropZone?.addEventListener('click', () => fileInput.click());
fileInput?.addEventListener('change', (e) => {
  const files = (e.target as HTMLInputElement).files;
  if (files) {
    selectedFiles = Array.from(files);
    renderUploadPreview();
    updateBroadcastButton();
  }
});

function renderUploadPreview() {
  const preview = document.getElementById('upload-preview')!;
  preview.innerHTML = selectedFiles.map(file => `
    <div class="preview-item">
      <div class="preview-thumb-stub">📁</div>
      <div class="item-info">
        <div class="item-name">${file.name}</div>
        <div class="item-meta">${(file.size / 1024 / 1024).toFixed(2)} MB</div>
      </div>
    </div>
  `).join('');
}

async function renderDeviceSelection() {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/devices`);
    const devices: Device[] = response.data;
    const list = document.getElementById('device-select-list')!;

    list.innerHTML = devices.map(d => `
      <label class="device-select-item">
        <input type="checkbox" class="device-checkbox" value="${d.deviceId}">
        <div class="item-info">
          <div class="item-name">${d.deviceId}</div>
          <div class="item-meta">${d.isOnline ? '🟢 ONLINE' : '🔴 OFFLINE'}</div>
        </div>
      </label>
    `).join('');

    document.querySelectorAll('.device-checkbox').forEach(cb => {
      cb.addEventListener('change', updateBroadcastButton);
    });
  } catch (e) { console.error(e); }
}

function updateBroadcastButton() {
  const btn = document.getElementById('btn-broadcast') as HTMLButtonElement;
  const checked = document.querySelectorAll('.device-checkbox:checked').length > 0;
  btn.disabled = !(selectedFiles.length > 0 && checked);
}

document.getElementById('btn-broadcast')?.addEventListener('click', async () => {
  const checkedIds = Array.from(document.querySelectorAll('.device-checkbox:checked')).map((el: any) => el.value);
  const btn = document.getElementById('btn-broadcast') as HTMLButtonElement;

  btn.innerText = "⏳ Uploading...";
  btn.disabled = true;

  try {
    // 1. Upload files
    const formData = new FormData();
    selectedFiles.forEach(f => formData.append('files', f));

    const uploadRes = await axios.post(`${BACKEND_URL}/api/upload`, formData);
    const assets = uploadRes.data;

    // 2. Broadcast
    await axios.post(`${BACKEND_URL}/api/broadcast`, {
      deviceIds: checkedIds,
      assets: assets
    });

    alert("✅ Broadcast successful!");
    selectedFiles = [];
    renderUploadPreview();
    updateBroadcastButton();
    btn.innerText = "🚀 Broadcast to Selected Devices";
  } catch (error) {
    console.error(error);
    alert("❌ Broadcast failed");
    btn.innerText = "🚀 Broadcast to Selected Devices";
    btn.disabled = false;
  }
});

// --- REFRESH LOGIC ---
async function fetchDevices() {
  if (activeTab !== 'devices') return; // Don't refresh cards if not visible
  try {
    const response = await axios.get(`${BACKEND_URL}/api/devices`);
    const devices: Device[] = response.data;
    renderDevices(devices);
  } catch (error) {
    console.error("Failed to fetch devices", error);
  }
}

function renderDevices(devices: Device[]) {
  const grid = document.getElementById('device-grid');
  if (!grid) return;

  // Preserve existing cards to avoid full re-render flickering if possible, 
  // but for simplicity we'll rebuild or diff.
  // Ideally, use a framework like React/Vue. Vanilla JS requires careful DOM manipulation.
  // We will re-render for now but try to keep focus? No, simpler to just re-render content.

  // NOTE: Full re-render clears input state/scroll. Ideally we shouldn't do this every 2s.
  // Let's check for existing elements by ID.

  devices.forEach(device => {
    let card = document.getElementById(`card-${device.id}`);
    if (!card) {
      card = createDeviceCard(device);
      grid.appendChild(card);
    } else {
      updateDeviceCard(card, device);
    }
  });

  // Remove devices that are no longer there (if any logic removed them from backend)
  // (Optional refinement)
}

function createDeviceCard(device: Device): HTMLElement {
  const div = document.createElement('div');
  div.id = `card-${device.id}`;
  div.className = 'device-card';
  div.innerHTML = getCardHTML(device);
  div.addEventListener('click', () => showDeviceDetails(device.deviceId));
  attachEventListeners(div, device.deviceId);
  return div;
}

function updateDeviceCard(element: HTMLElement, device: Device) {
  // Only update specific parts to avoid killing listeners
  const statusBadge = element.querySelector('.status-badge') as HTMLElement;
  if (statusBadge) {
    statusBadge.className = `status-badge ${device.isOnline ? 'status-online' : 'status-offline'}`;
    statusBadge.innerText = device.isOnline ? 'ONLINE' : 'OFFLINE';
  }

  const lastSeen = element.querySelector('.last-seen') as HTMLElement;
  if (lastSeen) lastSeen.innerText = `Last seen: ${new Date(device.lastSeen).toLocaleTimeString()}`;

  const img = element.querySelector('.screenshot-img') as HTMLImageElement;
  const noSignal = element.querySelector('.no-signal') as HTMLElement;

  if (device.lastScreenshot) {
    // Only update src if changed to avoid flicker
    const newSrc = `data:image/png;base64,${device.lastScreenshot}`;
    if (img.src !== newSrc) img.src = newSrc;

    img.style.display = 'block';
    if (noSignal) noSignal.style.display = 'none';

    // Update screenshot time tag if we added one (optional)
  } else {
    img.style.display = 'none';
    if (noSignal) noSignal.style.display = 'flex';
  }
}

function getCardHTML(device: Device): string {
  const statusClass = device.isOnline ? 'status-online' : 'status-offline';
  const statusText = device.isOnline ? 'ONLINE' : 'OFFLINE';
  const hasScreenshot = !!device.lastScreenshot;

  return `
      <div class="device-header">
        <div class="device-id">${device.deviceId}</div>
        <div class="status-badge ${statusClass}">${statusText}</div>
      </div>
      
      <div class="screenshot-container ${liveModes.has(device.deviceId) ? 'live-active' : ''}" id="screen-container-${device.deviceId}">
        <span class="live-indicator">LIVE</span>
        <img class="screenshot-img" src="${hasScreenshot ? `data:image/png;base64,${device.lastScreenshot}` : ''}" style="display: ${hasScreenshot ? 'block' : 'none'}" />
        <div class="no-signal" style="display: ${hasScreenshot ? 'none' : 'flex'}">
            <span>📡 No Signal</span>
            <small>Waiting for screenshot...</small>
        </div>
      </div>

      <div class="device-controls">
        <button class="btn-shot" data-id="${device.deviceId}">📸 Snap</button>
        <button class="btn-live" data-id="${device.deviceId}">${liveModes.has(device.deviceId) ? 'Stop Live' : '🔴 Live'}</button>
        <button class="btn-refresh" data-id="${device.deviceId}">🔄 Reload</button>
        <button class="btn-danger btn-reboot" data-id="${device.deviceId}">⚠️ Reboot</button>
      </div>
      <div class="last-seen">Last seen: ${new Date(device.lastSeen).toLocaleTimeString()}</div>
    `;
}

function attachEventListeners(card: HTMLElement, deviceId: string) {
  card.querySelector('.btn-shot')?.addEventListener('click', (e) => { e.stopPropagation(); sendCommand(deviceId, 'TAKE_SCREENSHOT'); });
  card.querySelector('.btn-reboot')?.addEventListener('click', (e) => { e.stopPropagation(); sendCommand(deviceId, 'RESTART'); });
  card.querySelector('.btn-refresh')?.addEventListener('click', (e) => { e.stopPropagation(); sendCommand(deviceId, 'SYNC_NOW'); });

  const liveBtn = card.querySelector('.btn-live');
  liveBtn?.addEventListener('click', (e) => { e.stopPropagation(); toggleLiveMode(deviceId, liveBtn, card); });
}

async function sendCommand(deviceId: string, type: string) {
  console.log(`Sending ${type} to ${deviceId}`);
  try {
    await axios.post(`${BACKEND_URL}/api/commands`, { type, deviceId });
  } catch (e) {
    console.error("Command failed", e);
    alert("Command failed to send");
  }
}

function toggleLiveMode(deviceId: string, btn: Element, card: HTMLElement) {
  const container = card.querySelector(`#screen-container-${deviceId}`);

  if (liveModes.has(deviceId)) {
    liveModes.delete(deviceId);
    btn.innerHTML = "🔴 Live";
    container?.classList.remove('live-active');
  } else {
    liveModes.add(deviceId);
    btn.innerHTML = "Stop Live";
    container?.classList.add('live-active');
    // Trigger immediate shot
    sendCommand(deviceId, 'TAKE_SCREENSHOT');
  }
}

// Global loop for data fetching
setInterval(fetchDevices, 2000);

// Global loop for Live Mode (Trigger screenshot every 2s for active live devices)
setInterval(() => {
  liveModes.forEach(id => {
    sendCommand(id, 'TAKE_SCREENSHOT');
  });
}, 2000);

// Initial fetch
fetchDevices();

document.getElementById('refresh-btn')?.addEventListener('click', fetchDevices);

// --- MODAL LOGIC ---

async function showDeviceDetails(deviceId: string) {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/devices/${deviceId}`);
    const details = response.data;
    renderModal(details);
  } catch (error) {
    console.error("Failed to fetch device details", error);
    alert("Could not load device details");
  }
}

function renderModal(device: any) {
  // Remove existing modal if any
  const existing = document.querySelector('.modal-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  // Auto-open animation
  requestAnimationFrame(() => overlay.classList.add('open'));

  overlay.innerHTML = `
        <div class="modal-content" onclick="event.stopPropagation()">
            <div class="modal-header">
                <h2>📺 ${device.deviceId} <span class="status-badge ${device.isOnline ? 'status-online' : 'status-offline'}">${device.isOnline ? 'ONLINE' : 'OFFLINE'}</span></h2>
                <button class="close-btn">&times;</button>
            </div>
            <div class="modal-body">
                <div class="details-left">
                    <div class="section-title">Live Preview</div>
                    <div class="screenshot-container large-screenshot" id="modal-screen-container">
                        ${device.lastScreenshot
      ? `<img id="modal-img" src="data:image/png;base64,${device.lastScreenshot}" />`
      : `<div class="no-signal-large"><span>📡 No Signal</span></div>`
    }
                    </div>
                    
                    <div class="control-grid">
                        <button id="modal-snap">📸 Snap Now</button>
                        <button id="modal-refresh">🔄 Sync/Reload</button>
                        <button id="modal-reboot" class="btn-danger">⚠️ Reboot Device</button>
                        <button id="modal-live" class="btn-live">${liveModes.has(device.deviceId) ? 'Stop Live' : '🔴 Live Mode'}</button>
                    </div>

                    <div style="margin-top: 1rem; color: #666; font-size: 0.9em;">
                        <strong>Last Seen:</strong> ${new Date(device.lastSeen).toLocaleString()}<br>
                        <strong>Version:</strong> ${device.version || 'Unknown'}
                    </div>
                </div>

                <div class="details-right">
                     <div class="playlist-container">
                        <div class="section-title">Current Broadcast Flow</div>
                        <div class="playlist-list">
                            ${(device.currentSchedule?.playlist?.assets || []).map((asset: any) => `
                                <div class="playlist-item">
                                    <img src="${asset.url}" class="item-thumb" loading="lazy" />
                                    <div class="item-info">
                                        <div class="item-name">${asset.id}</div>
                                        <div class="item-meta">${asset.type} • ${asset.duration / 1000}s</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                     </div>
                </div>
            </div>
        </div>
    `;

  // Close handlers
  const close = () => {
    overlay.classList.remove('open');
    setTimeout(() => overlay.remove(), 200);
  };
  overlay.querySelector('.close-btn')?.addEventListener('click', close);
  overlay.addEventListener('click', close); // Click outside

  // Action Handlers
  overlay.querySelector('#modal-snap')?.addEventListener('click', async () => {
    await sendCommand(device.deviceId, 'TAKE_SCREENSHOT');
    // Poll for update or just wait a bit and reload details?
    // For simplicity, we can let the global loop update the background card, 
    // but to update the modal we might need to refresh it.
    // Let's just re-fetch details after 1s
    setTimeout(() => updateModalImage(device.deviceId), 1000);
  });

  overlay.querySelector('#modal-reboot')?.addEventListener('click', () => sendCommand(device.deviceId, 'RESTART'));
  overlay.querySelector('#modal-refresh')?.addEventListener('click', () => sendCommand(device.deviceId, 'SYNC_NOW'));

  const liveBtn = overlay.querySelector('#modal-live');
  liveBtn?.addEventListener('click', () => {
    // Toggle global live mode state
    if (liveModes.has(device.deviceId)) {
      liveModes.delete(device.deviceId);
      if (liveBtn) liveBtn.innerHTML = "🔴 Live Mode";
    } else {
      liveModes.add(device.deviceId);
      if (liveBtn) liveBtn.innerHTML = "Stop Live";
      sendCommand(device.deviceId, 'TAKE_SCREENSHOT');
    }
    // Force update main list UI to match
    fetchDevices();
  });

  document.body.appendChild(overlay);
}

async function updateModalImage(deviceId: string) {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/devices/${deviceId}`);
    const device = response.data;
    const img = document.getElementById('modal-img') as HTMLImageElement;
    if (img && device.lastScreenshot) {
      img.src = `data:image/png;base64,${device.lastScreenshot}`;
    } else if (!img && device.lastScreenshot) {
      // If it was no signal before
      const container = document.getElementById('modal-screen-container');
      if (container) container.innerHTML = `<img id="modal-img" src="data:image/png;base64,${device.lastScreenshot}" style="width:100%; height:100%; object-fit:contain;" />`;
    }
  } catch (e) { console.error(e); }
}
