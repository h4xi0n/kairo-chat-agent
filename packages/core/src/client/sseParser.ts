import { SSEEventSchema, type SSEEvent } from '../schema/api.js';

function parseSSEFrame(rawFrame: string): SSEEvent | null {
  const lines = rawFrame.split(/\r?\n/);
  let eventType = '';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(':')) {
      continue;
    }
    if (line.startsWith('event:')) {
      eventType = line.slice('event:'.length).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trimStart());
    }
  }

  if (!eventType || dataLines.length === 0) {
    return null;
  }

  const rawJson = dataLines.join('\n');
  let parsedData: unknown;
  try {
    parsedData = JSON.parse(rawJson);
  } catch {
    return null;
  }

  const result = SSEEventSchema.safeParse({
    event: eventType,
    data: parsedData,
  });

  return result.success ? result.data : null;
}

/**
 * Incrementally parses an SSE `ReadableStream<Uint8Array>` into typed `SSEEvent`
 * objects, handling arbitrary TCP/stream chunk boundaries.
 */
export async function* parseSSEStream(
  stream: ReadableStream<Uint8Array>
): AsyncIterable<SSEEvent> {
  const reader = stream.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        const parsed = parseSSEFrame(frame);
        if (parsed) {
          yield parsed;
        }
      }
    }

    buffer += decoder.decode();
    if (buffer.trim().length > 0) {
      const trailing = parseSSEFrame(buffer);
      if (trailing) {
        yield trailing;
      }
    }
  } finally {
    reader.releaseLock();
  }
}
