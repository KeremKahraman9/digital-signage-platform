-- CreateTable
CREATE TABLE "devices" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deviceId" TEXT NOT NULL,
    "name" TEXT,
    "lastSeen" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "version" TEXT,
    "lastScreenshot" TEXT,
    "lastScreenshotTime" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "currentBroadcastFlowId" TEXT,
    CONSTRAINT "devices_currentBroadcastFlowId_fkey" FOREIGN KEY ("currentBroadcastFlowId") REFERENCES "broadcast_flows" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "broadcast_flows" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "media" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "filename" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "duration" INTEGER NOT NULL DEFAULT 5000,
    "hash" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "_BroadcastFlowToMedia" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_BroadcastFlowToMedia_A_fkey" FOREIGN KEY ("A") REFERENCES "broadcast_flows" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_BroadcastFlowToMedia_B_fkey" FOREIGN KEY ("B") REFERENCES "media" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "devices_deviceId_key" ON "devices"("deviceId");

-- CreateIndex
CREATE UNIQUE INDEX "_BroadcastFlowToMedia_AB_unique" ON "_BroadcastFlowToMedia"("A", "B");

-- CreateIndex
CREATE INDEX "_BroadcastFlowToMedia_B_index" ON "_BroadcastFlowToMedia"("B");
