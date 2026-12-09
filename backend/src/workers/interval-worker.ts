export type IntervalWorker = {
  name: string;
  start: () => void;
  stop: () => Promise<void>;
};

export function createIntervalWorker(options: {
  name: string;
  intervalMs: number;
  tick: () => Promise<void>;
}): IntervalWorker {
  let timer: NodeJS.Timeout | null = null;
  let running = false;
  let inFlight: Promise<void> | null = null;

  const runTick = () => {
    if (!running || inFlight) {
      return;
    }

    inFlight = options
      .tick()
      .catch((error: unknown) => {
        console.error(`[${options.name}]`, error);
      })
      .finally(() => {
        inFlight = null;
      });
  };

  return {
    name: options.name,
    start() {
      if (running) {
        return;
      }

      running = true;
      runTick();
      timer = setInterval(runTick, options.intervalMs);
      timer.unref();
    },
    async stop() {
      running = false;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (inFlight) {
        await inFlight;
      }
    },
  };
}
