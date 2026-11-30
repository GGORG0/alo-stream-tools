export async function withTimeout<T>(
  operation: Promise<T>,
  durationMs: number,
  message: string,
): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error(message)), durationMs);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}
