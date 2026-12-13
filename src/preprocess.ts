/**
 * Automatically quotes unquoted non-ASCII object keys in OpenUI Lang source
 * (e.g. `{旅游总花费: 920}` -> `{"旅游总花费": 920}`) because @openuidev/lang-core
 * only lexes ASCII identifiers as unquoted keys while fully supporting quoted
 * string keys. Preserves all existing string literals verbatim.
 */
export function normalizeOpenUICode(code: string): string {
  if (!code || !/[^\x00-\x7F]/.test(code)) return code;

  let out = "";
  let i = 0;
  const len = code.length;
  let inQuote: '"' | "'" | null = null;
  let braceDepth = 0;

  while (i < len) {
    const ch = code[i];

    if (inQuote) {
      out += ch;
      if (ch === "\\" && i + 1 < len) {
        out += code[i + 1];
        i += 2;
        continue;
      }
      if (ch === inQuote) inQuote = null;
      i += 1;
      continue;
    }

    if (ch === '"' || ch === "'") {
      inQuote = ch;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === "{") {
      braceDepth += 1;
      out += ch;
      i += 1;
    } else if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
      out += ch;
      i += 1;
      continue;
    } else if (ch === "," && braceDepth > 0) {
      out += ch;
      i += 1;
    } else {
      out += ch;
      i += 1;
      continue;
    }

    // Right after `{` or `,` inside an object: check if an unquoted key containing non-ASCII precedes `:`
    if (braceDepth > 0) {
      let j = i;
      while (j < len && (code[j] === " " || code[j] === "\t" || code[j] === "\r" || code[j] === "\n")) {
        j += 1;
      }
      if (j < len && code[j] !== '"' && code[j] !== "'" && code[j] !== "}" && code[j] !== "{") {
        let k = j;
        let hasNonAscii = false;
        while (k < len && !/[\s:,{}\[\]()'"`=+*\/<>!?|&]/.test(code[k])) {
          if (code.charCodeAt(k) > 0x7f) hasNonAscii = true;
          k += 1;
        }
        if (hasNonAscii && k > j) {
          let colonIdx = k;
          while (colonIdx < len && (code[colonIdx] === " " || code[colonIdx] === "\t")) {
            colonIdx += 1;
          }
          if (colonIdx < len && code[colonIdx] === ":") {
            const ws = code.slice(i, j);
            const rawKey = code.slice(j, k);
            out += `${ws}"${rawKey}"`;
            i = k;
          }
        }
      }
    }
  }

  return out;
}
