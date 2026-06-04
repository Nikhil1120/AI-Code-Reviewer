"use client";

import { useMemo } from "react";

// A tiny markdown renderer — enough for the AI's output:
// ## headings, paragraphs, - / 1. lists, **bold**, *italic*, `inline code`
// and ``` fenced code blocks. We escape HTML so streaming text stays safe.

function escape(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderInline(s: string) {
  return escape(s)
    .replace(/`([^`]+?)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|\W)\*([^*]+?)\*(?=\W|$)/g, "$1<em>$2</em>");
}

function toHtml(src: string): string {
  const out: string[] = [];
  const lines = src.split(/\r?\n/);
  let i = 0;
  let inCode = false;
  let codeBuf: string[] = [];
  let codeLang = "";

  const flushList = (() => {
    let buffer: { type: "ul" | "ol"; items: string[] } | null = null;
    const flush = () => {
      if (!buffer) return;
      out.push(`<${buffer.type}>${buffer.items.map((it) => `<li>${renderInline(it)}</li>`).join("")}</${buffer.type}>`);
      buffer = null;
    };
    const push = (type: "ul" | "ol", item: string) => {
      if (!buffer || buffer.type !== type) {
        flush();
        buffer = { type, items: [] };
      }
      buffer.items.push(item);
    };
    return { flush, push };
  })();

  while (i < lines.length) {
    const line = lines[i] ?? "";

    // Fenced code blocks
    const fence = /^```(\w*)\s*$/.exec(line);
    if (fence) {
      if (!inCode) {
        flushList.flush();
        inCode = true;
        codeBuf = [];
        codeLang = fence[1] || "";
      } else {
        out.push(
          `<pre><code class="lang-${escape(codeLang)}">${escape(codeBuf.join("\n"))}</code></pre>`,
        );
        inCode = false;
      }
      i++;
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      i++;
      continue;
    }

    // Headings
    const h = /^(#{1,6})\s+(.+)$/.exec(line);
    if (h) {
      flushList.flush();
      const level = Math.min(6, h[1].length);
      out.push(`<h${level}>${renderInline(h[2])}</h${level}>`);
      i++;
      continue;
    }

    // Lists
    const ul = /^[\-\*]\s+(.+)$/.exec(line);
    const ol = /^\d+\.\s+(.+)$/.exec(line);
    if (ul) {
      flushList.push("ul", ul[1]);
      i++;
      continue;
    }
    if (ol) {
      flushList.push("ol", ol[1]);
      i++;
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      flushList.flush();
      i++;
      continue;
    }

    // Paragraph (collect until blank)
    flushList.flush();
    const para: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^```/.test(lines[i]) &&
      !/^#{1,6}\s+/.test(lines[i]) &&
      !/^[\-\*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i])
    ) {
      para.push(lines[i]);
      i++;
    }
    out.push(`<p>${renderInline(para.join(" "))}</p>`);
  }

  if (inCode) {
    out.push(`<pre><code>${escape(codeBuf.join("\n"))}</code></pre>`);
  }
  flushList.flush();
  return out.join("\n");
}

export default function Markdown({ source }: { source: string }) {
  const html = useMemo(() => toHtml(source), [source]);
  return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;
}
