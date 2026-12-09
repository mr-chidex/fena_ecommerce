import type { Server } from "node:http";
import { createApp } from "./app.js";
import { getPrisma } from "./db.js";
import { env } from "./env.js";
import { createWorkers } from "./workers/index.js";
import type { IntervalWorker } from "./workers/interval-worker.js";

export async function startServer() {
  const app = createApp();
  const workers = createWorkers();
  let shuttingDown = false;

  const server = await new Promise<Server>((resolve) => {
    const listening = app.listen(env.PORT, () => {
      console.log(`Backend listening on http://localhost:${env.PORT}`);
      resolve(listening);
    });
  });

  for (const worker of workers) {
    worker.start();
    console.log(`${worker.name} started`);
  }

  const shutdown = async (signal: string) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down`);

    await stopWorkers(workers);
    await closeHttpServer(server);

    try {
      await getPrisma().$disconnect();
    } catch (error: unknown) {
      console.error("Failed to disconnect Prisma", error);
    }

    process.exit(0);
  };

  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  return { server, workers, shutdown };
}

async function stopWorkers(workers: IntervalWorker[]) {
  await Promise.all(
    workers.map(async (worker) => {
      await worker.stop();
      console.log(`${worker.name} stopped`);
    }),
  );
}

function closeHttpServer(server: Server) {
  return new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}
