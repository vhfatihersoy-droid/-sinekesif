export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startImdbAutoScheduler } = await import(
      "@/lib/services/auto-scheduler"
    );
    startImdbAutoScheduler();
  }
}
