import prisma from './src/db.js';

async function main() {
    console.log("Testing Prisma connection...");
    try {
        const devices = await prisma.device.findMany();
        console.log("Successfully fetched devices:", devices);
    } catch (e) {
        console.error("Error fetching devices:", e);
    }
}

main();
