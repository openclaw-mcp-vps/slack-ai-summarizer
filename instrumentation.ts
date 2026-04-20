export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  const { initializeLocalScheduler } = await import("@/lib/scheduler");
  initializeLocalScheduler();
}
