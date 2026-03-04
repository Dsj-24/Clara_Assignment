/**
 * Clara AI Pipeline - Changelog Generator
 * 
 * Produces human-readable changelogs (markdown) and structured
 * changelog data (JSON) from diff results.
 */

const { logger } = require('./config');

/**
 * Generate a markdown changelog from diff results.
 * 
 * @param {string} accountId - Account identifier
 * @param {string} companyName - Company name
 * @param {Array} changes - Array of change objects from diff_engine
 * @returns {string} Markdown changelog
 */
function generateChangelogMd(accountId, companyName, changes) {
  const lines = [];
  const timestamp = new Date().toISOString();

  lines.push(`# Changelog: ${companyName}`);
  lines.push(`**Account ID:** ${accountId}`);
  lines.push(`**Updated:** ${timestamp}`);
  lines.push(`**Version:** v1 → v2`);
  lines.push(`**Source:** Onboarding call data merged into demo-derived configuration`);
  lines.push('');
  lines.push('---');
  lines.push('');

  if (changes.length === 0) {
    lines.push('No changes detected between demo and onboarding data.');
    return lines.join('\n');
  }

  lines.push(`## Summary`);
  lines.push(`- **Total changes:** ${changes.length}`);
  
  const added = changes.filter(c => c.action === 'ADDED').length;
  const updated = changes.filter(c => c.action === 'UPDATED').length;
  if (added > 0) lines.push(`- **Fields added:** ${added}`);
  if (updated > 0) lines.push(`- **Fields updated:** ${updated}`);
  lines.push('');

  lines.push('## Changes');
  lines.push('');

  for (const change of changes) {
    const fieldLabel = change.field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    const icon = change.action === 'ADDED' ? '🆕' : '✏️';
    
    lines.push(`### ${icon} ${fieldLabel}`);
    lines.push(`- **Action:** ${change.action}`);
    lines.push(`- **Source:** ${change.source}`);
    
    if (change.action === 'UPDATED') {
      lines.push(`- **Previous (v1):**`);
      lines.push('```json');
      lines.push(JSON.stringify(change.old_value, null, 2));
      lines.push('```');
    }
    
    lines.push(`- **Current (v2):**`);
    lines.push('```json');
    lines.push(JSON.stringify(change.new_value, null, 2));
    lines.push('```');
    lines.push('');
  }

  logger.info(`Generated changelog: ${changes.length} changes for ${accountId}`);
  return lines.join('\n');
}

/**
 * Generate a structured JSON changelog.
 * 
 * @param {string} accountId - Account identifier
 * @param {string} companyName - Company name
 * @param {Array} changes - Array of change objects from diff_engine
 * @returns {Object} Structured changelog JSON
 */
function generateChangelogJson(accountId, companyName, changes) {
  return {
    account_id: accountId,
    company_name: companyName,
    version_from: 'v1',
    version_to: 'v2',
    timestamp: new Date().toISOString(),
    total_changes: changes.length,
    changes: changes.map(c => ({
      field: c.field,
      action: c.action,
      source: c.source,
      old_value: c.old_value ?? null,
      new_value: c.new_value,
    })),
  };
}

module.exports = { generateChangelogMd, generateChangelogJson };
