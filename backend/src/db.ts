import { PrismaClient } from '@prisma/client';

console.log("Initializing PrismaClient...");
const prisma = new PrismaClient();

export default prisma;
