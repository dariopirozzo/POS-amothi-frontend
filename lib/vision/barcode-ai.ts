"use client";

type BarcodeMatchMethod = "exact" | "fuzzy" | "none";

export type BarcodeMatchResult = {
  matchedBarcode?: string;
  confidence: number;
  method: BarcodeMatchMethod;
  candidates: string[];
};

const OCR_CHAR_FIXES: Record<string, string> = {
  O: "0",
  Q: "0",
  D: "0",
  I: "1",
  L: "1",
  Z: "2",
  S: "5",
  B: "8",
  G: "6",
};

function normalizeRaw(value: string) {
  return value.toUpperCase().replace(/\s+/g, "").trim();
}

function applyOcrFixes(value: string) {
  return value
    .split("")
    .map((char) => OCR_CHAR_FIXES[char] ?? char)
    .join("");
}

function levenshtein(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, () =>
    Array<number>(b.length + 1).fill(0),
  );

  for (let i = 0; i <= a.length; i += 1) {
    dp[i][0] = i;
  }

  for (let j = 0; j <= b.length; j += 1) {
    dp[0][j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }

  return dp[a.length][b.length];
}

export function extractBarcodeCandidates(rawInput: string) {
  const normalized = normalizeRaw(rawInput);
  const fixed = applyOcrFixes(normalized);

  const candidateSet = new Set<string>();
  const patterns = [/\b\d{8,14}\b/g, /\b[A-Z0-9]{8,20}\b/g];

  for (const source of [normalized, fixed]) {
    for (const pattern of patterns) {
      for (const match of source.matchAll(pattern)) {
        candidateSet.add(match[0]);
      }
    }
  }

  if (candidateSet.size === 0 && fixed.length >= 8) {
    candidateSet.add(fixed);
  }

  return [...candidateSet].sort((a, b) => b.length - a.length);
}

export function findBestBarcodeMatch(
  rawInput: string,
  knownBarcodes: string[],
): BarcodeMatchResult {
  const knownMap = new Map<string, string>();

  for (const barcode of knownBarcodes) {
    knownMap.set(normalizeRaw(barcode), barcode);
  }

  const candidates = extractBarcodeCandidates(rawInput);

  for (const candidate of candidates) {
    const exact = knownMap.get(normalizeRaw(candidate));

    if (exact) {
      return {
        matchedBarcode: exact,
        confidence: 1,
        method: "exact",
        candidates,
      };
    }
  }

  let bestBarcode: string | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  let bestCandidateLength = 0;

  for (const candidate of candidates) {
    const normalizedCandidate = normalizeRaw(candidate);

    for (const [normalizedKnown, originalKnown] of knownMap.entries()) {
      const distance = levenshtein(normalizedCandidate, normalizedKnown);

      if (distance < bestDistance) {
        bestDistance = distance;
        bestBarcode = originalKnown;
        bestCandidateLength = Math.max(normalizedCandidate.length, normalizedKnown.length);
      }
    }
  }

  if (!bestBarcode || !Number.isFinite(bestDistance) || bestCandidateLength === 0) {
    return {
      confidence: 0,
      method: "none",
      candidates,
    };
  }

  const ratio = bestDistance / bestCandidateLength;
  const isAcceptable = bestDistance <= 2 || ratio <= 0.2;

  if (!isAcceptable) {
    return {
      confidence: 0,
      method: "none",
      candidates,
    };
  }

  return {
    matchedBarcode: bestBarcode,
    confidence: Math.max(0.4, 1 - ratio),
    method: "fuzzy",
    candidates,
  };
}
