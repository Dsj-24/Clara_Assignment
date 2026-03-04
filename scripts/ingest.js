/**
 * Clara AI Pipeline - Transcript Ingestion & Normalization
 * 
 * Accepts transcript files (.txt, .json, .vtt) and normalizes them
 * into a standard internal format for downstream processing.
 */

const fs = require('fs');
const path = require('path');
const { logger, slugify } = require('./config');

// ─── Supported Formats ──────────────────────────────────────────────────────

/**
 * Parse a plain text transcript file.
 */
function parseTxt(content) {
  return content.trim();
}

/**
 * Parse a JSON transcript file (assumes { text: "..." } or { transcript: "..." }).
 */
function parseJson(content) {
  const data = JSON.parse(content);
  return data.text || data.transcript || data.content || JSON.stringify(data);
}

/**
 * Parse a VTT (WebVTT) subtitle file into plain text.
 */
function parseVtt(content) {
  const lines = content.split('\n');
  const textLines = [];
  for (const line of lines) {
    // Skip headers, timestamps, blank lines
    if (line.startsWith('WEBVTT') || line.includes('-->') || line.trim() === '' || /^\d+$/.test(line.trim())) {
      continue;
    }
    textLines.push(line.trim());
  }
  return textLines.join(' ');
}

// ─── Format Router ───────────────────────────────────────────────────────────

const parsers = {
  '.txt': parseTxt,
  '.json': parseJson,
  '.vtt': parseVtt,
};

// ─── Account ID Extraction ───────────────────────────────────────────────────

/**
 * Try to extract a company name / account ID from the filename.
 * Filenames are expected in formats like:
 *   "Demo - ABC Fire Protection.txt"
 *   "Onboarding_xyz_company.txt"
 *   "case_1_demo.txt"
 */
function extractAccountIdFromFilename(filename) {
  const base = path.basename(filename, path.extname(filename));
  // Remove common prefixes
  let cleaned = base
    .replace(/^(demo|onboarding|case)[_\s-]*/i, '')
    .replace(/[_\s-]*(demo|onboarding|call|recording|transcript)[_\s-]*/gi, '')
    .trim();

  if (!cleaned || cleaned.length < 2) {
    // Fallback: use full base name
    cleaned = base;
  }

  return slugify(cleaned);
}

// ─── Main Ingest Function ────────────────────────────────────────────────────

/**
 * Ingest a single transcript file and return a normalized object.
 * 
 * @param {string} filePath - Absolute path to the transcript file
 * @param {string} sourceType - "demo" or "onboarding"
 * @returns {{ account_id: string, source_type: string, raw_text: string, filename: string, ingested_at: string }}
 */
function ingestTranscript(filePath, sourceType = 'demo') {
  const ext = path.extname(filePath).toLowerCase();
  const parser = parsers[ext];

  if (!parser) {
    throw new Error(`Unsupported transcript format: ${ext}. Supported: ${Object.keys(parsers).join(', ')}`);
  }

  logger.info(`Ingesting transcript: ${filePath} (type: ${sourceType})`);

  const rawContent = fs.readFileSync(filePath, 'utf8');
  const normalizedText = parser(rawContent);

  if (!normalizedText || normalizedText.length < 50) {
    logger.warn(`Transcript seems very short (${normalizedText.length} chars): ${filePath}`);
  }

  const accountId = extractAccountIdFromFilename(filePath);

  const result = {
    account_id: accountId,
    source_type: sourceType,
    raw_text: normalizedText,
    filename: path.basename(filePath),
    ingested_at: new Date().toISOString(),
  };

  logger.info(`Ingested: account_id="${accountId}", chars=${normalizedText.length}, source=${sourceType}`);
  return result;
}

/**
 * Ingest all transcript files from a directory.
 * 
 * @param {string} dirPath - Directory containing transcript files
 * @param {string} sourceType - "demo" or "onboarding"
 * @returns {Array} Array of ingested transcript objects
 */
function ingestDirectory(dirPath, sourceType = 'demo') {
  if (!fs.existsSync(dirPath)) {
    throw new Error(`Transcript directory not found: ${dirPath}`);
  }

  const files = fs.readdirSync(dirPath).filter(f => {
    const ext = path.extname(f).toLowerCase();
    return Object.keys(parsers).includes(ext);
  });

  if (files.length === 0) {
    logger.warn(`No transcript files found in: ${dirPath}`);
    return [];
  }

  logger.info(`Found ${files.length} transcript files in ${dirPath}`);

  return files.map(f => ingestTranscript(path.join(dirPath, f), sourceType));
}

module.exports = { ingestTranscript, ingestDirectory, extractAccountIdFromFilename };
