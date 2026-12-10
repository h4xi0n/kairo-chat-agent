import type { DocumentChunk, DocumentVisibility, UserRole } from '../schema/entities.js';

export interface ChunkDocumentParams {
  documentId: string;
  title: string;
  content: string;
  maxChars?: number;
  overlapChars?: number;
  createdAt?: number;
  visibility?: DocumentVisibility;
  allowedRoles?: UserRole[];
}

interface MarkdownSection {
  location: string;
  text: string;
}

const HEADING_REGEX = /^(#{1,6})\s+(.+?)\s*$/;

function splitMarkdownSections(content: string): MarkdownSection[] {
  const lines = content.split(/\r?\n/);
  const headingStack: Array<{ level: number; text: string }> = [];
  const sections: MarkdownSection[] = [];
  let buffer: string[] = [];
  let currentLocation = '';

  const flush = () => {
    const text = buffer.join('\n').trim();
    if (text.length > 0) {
      sections.push({
        location: currentLocation,
        text,
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const match = HEADING_REGEX.exec(line);
    if (match) {
      flush();
      const level = match[1].length;
      const headingText = match[2].trim();
      while (headingStack.length > 0 && headingStack[headingStack.length - 1].level >= level) {
        headingStack.pop();
      }
      headingStack.push({ level, text: headingText });
      currentLocation = headingStack.map((h) => h.text).join(' > ');
      buffer.push(line);
    } else {
      buffer.push(line);
    }
  }

  flush();
  return sections;
}

function findWordSafeEnd(text: string, start: number, maxLen: number): number {
  const hardEnd = Math.min(text.length, start + maxLen);
  if (hardEnd >= text.length) return text.length;

  // Prefer paragraph break
  const paraBreak = text.lastIndexOf('\n\n', hardEnd);
  if (paraBreak > start + Math.floor(maxLen * 0.4)) {
    return paraBreak;
  }

  // Prefer newline or sentence boundary
  const sentenceMatch = /[.!?]\s+/g;
  let lastSentenceEnd = -1;
  const slice = text.slice(start, hardEnd);
  let m: RegExpExecArray | null;
  while ((m = sentenceMatch.exec(slice)) !== null) {
    lastSentenceEnd = start + m.index + 1;
  }
  if (lastSentenceEnd > start + Math.floor(maxLen * 0.4)) {
    return lastSentenceEnd;
  }

  // Snap back to whitespace so we never split mid-word
  let pos = hardEnd;
  while (pos > start && !/\s/.test(text[pos])) {
    pos--;
  }
  if (pos > start) {
    return pos;
  }

  // Single token longer than maxLen: hard split as last resort
  return hardEnd;
}

function findWordSafeOverlapStart(text: string, end: number, overlapChars: number): number {
  if (overlapChars <= 0) return end;
  const targetStart = Math.max(0, end - overlapChars);
  if (targetStart === 0) return 0;

  // Move forward to the next word boundary so overlap doesn't start mid-word
  let pos = targetStart;
  if (pos > 0 && !/\s/.test(text[pos - 1]) && !/\s/.test(text[pos])) {
    while (pos < end && !/\s/.test(text[pos])) {
      pos++;
    }
    while (pos < end && /\s/.test(text[pos])) {
      pos++;
    }
  } else {
    while (pos < end && /\s/.test(text[pos])) {
      pos++;
    }
  }

  return pos < end ? pos : end;
}

function splitSectionIntoChunks(
  sectionText: string,
  maxChars: number,
  overlapChars: number
): string[] {
  const trimmed = sectionText.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];

  const chunks: string[] = [];
  let start = 0;

  while (start < trimmed.length) {
    while (start < trimmed.length && /\s/.test(trimmed[start])) {
      start++;
    }
    if (start >= trimmed.length) break;

    const end = findWordSafeEnd(trimmed, start, maxChars);
    const piece = trimmed.slice(start, end).trim();
    if (piece.length > 0) {
      chunks.push(piece);
    }

    if (end >= trimmed.length) break;

    const nextStart = findWordSafeOverlapStart(trimmed, end, overlapChars);
    // Guarantee forward progress
    start = nextStart > start ? nextStart : end;
  }

  return chunks;
}

/**
 * Splits a document into ~512-char overlapping chunks while preserving Markdown
 * heading boundaries, paragraph/sentence boundaries, and word integrity.
 */
export function chunkDocument(params: ChunkDocumentParams): DocumentChunk[] {
  const {
    documentId,
    title,
    content,
    maxChars = 512,
    overlapChars = 64,
    createdAt = Date.now(),
    visibility,
    allowedRoles,
  } = params;

  const trimmed = content.trim();
  if (!trimmed) return [];

  const sections = splitMarkdownSections(trimmed);
  const result: DocumentChunk[] = [];
  let chunkIndex = 0;

  for (const section of sections) {
    const pieces = splitSectionIntoChunks(section.text, maxChars, overlapChars);
    for (const piece of pieces) {
      const chunk: DocumentChunk = {
        id: `${documentId}#chunk-${chunkIndex}`,
        documentId,
        chunkIndex,
        title,
        location: section.location || `chunk ${chunkIndex}`,
        content: piece,
        createdAt,
      };
      if (visibility !== undefined) {
        chunk.visibility = visibility;
      }
      if (allowedRoles !== undefined) {
        chunk.allowedRoles = [...allowedRoles];
      }
      result.push(chunk);
      chunkIndex++;
    }
  }

  return result;
}
