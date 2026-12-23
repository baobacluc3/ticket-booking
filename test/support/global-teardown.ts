export default async function globalTeardown() {
  await (
    globalThis as { stopContainers?: () => Promise<unknown> }
  ).stopContainers?.();
}
