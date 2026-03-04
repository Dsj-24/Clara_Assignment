/**
 * Clara AI Pipeline - Storage Abstraction Layer
 * 
 * Provides a unified interface for storing/retrieving account data.
 * Supports local JSON file storage (default) with optional Supabase backend.
 */

const fs = require('fs');
const path = require('path');
const { config, logger, ensureDir, writeJson, readJsonSafe } = require('./config');

// ─── Local File Storage ──────────────────────────────────────────────────────

class LocalStorage {
  constructor(outputDir) {
    this.outputDir = outputDir || config.outputDir;
    ensureDir(this.outputDir);
  }

  /**
   * Get the directory path for an account version.
   */
  _accountDir(accountId, version = 'v1') {
    return path.join(this.outputDir, 'accounts', accountId, version);
  }

  /**
   * Save an account memo.
   */
  async saveMemo(accountId, memo, version = 'v1') {
    const dir = this._accountDir(accountId, version);
    const filePath = path.join(dir, 'account_memo.json');
    writeJson(filePath, memo);
    return filePath;
  }

  /**
   * Load an account memo.
   */
  async loadMemo(accountId, version = 'v1') {
    const filePath = path.join(this._accountDir(accountId, version), 'account_memo.json');
    return readJsonSafe(filePath);
  }

  /**
   * Save an agent spec.
   */
  async saveAgentSpec(accountId, spec, version = 'v1') {
    const dir = this._accountDir(accountId, version);
    const filePath = path.join(dir, 'agent_spec.json');
    writeJson(filePath, spec);
    return filePath;
  }

  /**
   * Load an agent spec.
   */
  async loadAgentSpec(accountId, version = 'v1') {
    const filePath = path.join(this._accountDir(accountId, version), 'agent_spec.json');
    return readJsonSafe(filePath);
  }

  /**
   * Save a changelog.
   */
  async saveChangelog(accountId, changelog) {
    const dir = this._accountDir(accountId, 'v2');
    const filePath = path.join(dir, 'changelog.md');
    ensureDir(dir);
    fs.writeFileSync(filePath, changelog, 'utf8');
    logger.info(`Wrote changelog: ${filePath}`);
    return filePath;
  }

  /**
   * Save a changelog as JSON.
   */
  async saveChangelogJson(accountId, changelogData) {
    const dir = this._accountDir(accountId, 'v2');
    const filePath = path.join(dir, 'changelog.json');
    writeJson(filePath, changelogData);
    return filePath;
  }

  /**
   * List all account IDs that have outputs.
   */
  async listAccounts() {
    const accountsDir = path.join(this.outputDir, 'accounts');
    if (!fs.existsSync(accountsDir)) return [];
    return fs.readdirSync(accountsDir).filter(f => {
      return fs.statSync(path.join(accountsDir, f)).isDirectory();
    });
  }

  /**
   * Check if an account version exists.
   */
  async exists(accountId, version = 'v1') {
    const memoPath = path.join(this._accountDir(accountId, version), 'account_memo.json');
    return fs.existsSync(memoPath);
  }
}

// ─── Storage Factory ─────────────────────────────────────────────────────────

/**
 * Create a storage instance based on config.
 * Currently supports: local (default).
 * Supabase can be added as a future extension.
 */
function createStorage() {
  const backend = config.storageBackend;

  if (backend === 'supabase') {
    logger.warn('Supabase backend not yet implemented. Falling back to local storage.');
  }

  logger.info(`Using storage backend: local (${config.outputDir})`);
  return new LocalStorage(config.outputDir);
}

module.exports = { createStorage, LocalStorage };
