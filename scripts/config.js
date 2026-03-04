/**
 * Clara AI Pipeline - Shared Logger & Configuration
 * Centralized logging and config loading for all pipeline scripts.
 */

const path = require('path');
const fs = require('fs');

// Load .env if present
try {
  require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
} catch (e) {
  // dotenv is optional
}

// ─── Configuration ───────────────────────────────────────────────────────────

const config = {
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  storageBackend: process.env.STORAGE_BACKEND || 'local',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  asanaToken: process.env.ASANA_ACCESS_TOKEN || '',
  asanaProjectId: process.env.ASANA_PROJECT_ID || '',
  outputDir: path.resolve(process.env.OUTPUT_DIR || path.join(__dirname, '..', 'outputs')),
  dataDir: path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data')),
  logLevel: process.env.LOG_LEVEL || 'info',
};

// ─── Logger ──────────────────────────────────────────────────────────────────

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const currentLevel = LOG_LEVELS[config.logLevel] ?? 1;

function timestamp() {
  return new Date().toISOString();
}

const logger = {
  debug: (...args) => {
    if (currentLevel <= 0) console.log(`[${timestamp()}] [DEBUG]`, ...args);
  },
  info: (...args) => {
    if (currentLevel <= 1) console.log(`[${timestamp()}] [INFO]`, ...args);
  },
  warn: (...args) => {
    if (currentLevel <= 2) console.warn(`[${timestamp()}] [WARN]`, ...args);
  },
  error: (...args) => {
    if (currentLevel <= 3) console.error(`[${timestamp()}] [ERROR]`, ...args);
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Ensure a directory exists, creating it recursively if needed.
 */
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    logger.debug(`Created directory: ${dirPath}`);
  }
}

/**
 * Generate a simple slug from a company name for use as account_id.
 * e.g. "ABC Fire Protection Inc." -> "abc-fire-protection-inc"
 */
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Read JSON file safely, return null on failure.
 */
function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    logger.warn(`Failed to read JSON from ${filePath}: ${e.message}`);
    return null;
  }
}

/**
 * Write JSON with pretty formatting.
 */
function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  logger.info(`Wrote: ${filePath}`);
}

module.exports = { config, logger, ensureDir, slugify, readJsonSafe, writeJson };
