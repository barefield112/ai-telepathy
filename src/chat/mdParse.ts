/**
 * A small Markdown subset for assistant replies: headings, paragraphs, numbered and
 * bulleted lists, rules, **bold**, *italic* and `code`. Every block is split into
 * word tokens so replies can stream in word by word.
 */

export interface Span {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
}

export type Block =
  | { type: 'p'; lines: Span[][] }
  | { type: 'h'; level: 1 | 2 | 3; spans: Span[] }
  | { type: 'ol'; start: number; items: Span[][] }
  | { type: 'ul'; items: Span[][] }
  | { type: 'hr' };

export function parseInline(text: string): Span[] {
  const out: Span[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith('**')) out.push({ text: tok.slice(2, -2), bold: true });
    else if (tok.startsWith('`')) out.push({ text: tok.slice(1, -1), code: true });
    else out.push({ text: tok.slice(1, -1), italic: true });
    last = m.index! + tok.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

export function parseMarkdown(md: string): Block[] {
  const blocks: Block[] = [];
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  let para: Span[][] | null = null;
  const flush = () => {
    if (para) blocks.push({ type: 'p', lines: para });
    para = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flush();
      continue;
    }
    let m: RegExpExecArray | null;
    if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
      flush();
      blocks.push({ type: 'h', level: m[1].length as 1 | 2 | 3, spans: parseInline(m[2]) });
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flush();
      blocks.push({ type: 'hr' });
    } else if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(line))) {
      flush();
      const prev = blocks[blocks.length - 1];
      if (prev?.type === 'ol') prev.items.push(parseInline(m[2]));
      else blocks.push({ type: 'ol', start: parseInt(m[1], 10), items: [parseInline(m[2])] });
    } else if ((m = /^\s*[-*•]\s+(.*)$/.exec(line))) {
      flush();
      const prev = blocks[blocks.length - 1];
      if (prev?.type === 'ul') prev.items.push(parseInline(m[1]));
      else blocks.push({ type: 'ul', items: [parseInline(m[1])] });
    } else {
      if (!para) para = [];
      para.push(parseInline(line.trim()));
    }
  }
  flush();
  return blocks;
}

/** Split a span's text into word tokens, each keeping its trailing space. */
export function words(text: string): string[] {
  return text.match(/\S+\s*|\s+/g) ?? [];
}

function spansTokens(spans: Span[]): number {
  return spans.reduce((n, s) => n + words(s.text).length, 0);
}

/** Tokens in a block: list markers count as one token each so items appear in order. */
export function blockTokens(b: Block): number {
  switch (b.type) {
    case 'p':
      return b.lines.reduce((n, l) => n + spansTokens(l), 0);
    case 'h':
      return spansTokens(b.spans);
    case 'ol':
    case 'ul':
      return b.items.reduce((n, it) => n + 1 + spansTokens(it), 0);
    case 'hr':
      return 1;
  }
}

export function totalTokens(blocks: Block[]): number {
  return blocks.reduce((n, b) => n + blockTokens(b), 0);
}

export function plainText(md: string): string {
  return md.replace(/\*\*|`|^#{1,3}\s+/gm, '').replace(/(^|\s)[*_]([^*_]+)[*_]/g, '$1$2');
}
