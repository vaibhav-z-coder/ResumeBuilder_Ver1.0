import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    console.error("DATABASE_URL is not set in environment variables!");
    const pool = new Pool({ connectionString: "" });
    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
  }

  try {
    const databaseUrl = new URL(rawUrl);
    databaseUrl.searchParams.delete("sslmode");
    databaseUrl.searchParams.delete("sslcert");
    databaseUrl.searchParams.delete("sslkey");
    databaseUrl.searchParams.delete("sslrootcert");

    const pool = new Pool({
      connectionString: databaseUrl.toString(),
      ssl: {
        rejectUnauthorized: false,
      },
    });

    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
  } catch (err) {
    console.error("Error creating PrismaPg adapter:", err);
    const pool = new Pool({ connectionString: rawUrl });
    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
  }
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}