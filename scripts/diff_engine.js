/**
 * Clara AI Pipeline - Diff/Patch Engine
 * 
 * Handles the v1 → v2 merge process:
 * - Takes existing v1 Account Memo + new onboarding extraction
 * - Merges them intelligently (onboarding overrides demo where explicit)
 * - Preserves demo data for fields not mentioned in onboarding
 * - Flags and logs all changes
 */

const { logger } = require('./config');

/**
 * Deep diff two objects and return a list of changes.
 * 
 * @param {Object} v1 - Original (demo) data
 * @param {Object} v2Source - New (onboarding) data to merge
 * @returns {{ changes: Array, merged: Object }}
 */
function diffAndMerge(v1, v2Source) {
  const changes = [];
  const merged = JSON.parse(JSON.stringify(v1)); // Deep clone v1

  // Fields that should be compared and potentially updated
  const mergeableFields = [
    'company_name',
    'business_hours',
    'office_address',
    'services_supported',
    'emergency_definition',
    'emergency_routing_rules',
    'non_emergency_routing_rules',
    'call_transfer_rules',
    'integration_constraints',
    'after_hours_flow_summary',
    'office_hours_flow_summary',
    'questions_or_unknowns',
    'notes',
  ];

  for (const field of mergeableFields) {
    const oldVal = v1[field];
    const newVal = v2Source[field];

    // Skip if the new data doesn't mention this field at all
    if (newVal === undefined) continue;

    // Skip if new value is null/empty and old value exists (don't erase confirmed data)
    if (isEmptyValue(newVal) && !isEmptyValue(oldVal)) {
      logger.debug(`Skipping empty onboarding value for "${field}" — preserving demo data`);
      continue;
    }

    // Check if values are actually different
    if (JSON.stringify(oldVal) === JSON.stringify(newVal)) {
      continue; // No change
    }

    // Record the change
    const change = {
      field,
      old_value: oldVal,
      new_value: newVal,
      action: isEmptyValue(oldVal) ? 'ADDED' : 'UPDATED',
      source: 'onboarding',
    };

    changes.push(change);
    merged[field] = newVal;
    logger.info(`Change detected: ${field} [${change.action}]`);
  }

  // Merge questions_or_unknowns: remove resolved ones, add new ones
  if (v1.questions_or_unknowns?.length > 0 && changes.length > 0) {
    const resolvedFields = changes.map(c => c.field);
    const stillUnknown = (v1.questions_or_unknowns || []).filter(q => {
      // Check if any resolved change addresses this question
      return !resolvedFields.some(f => q.toLowerCase().includes(f.replace(/_/g, ' ')));
    });
    
    const newUnknowns = v2Source.questions_or_unknowns || [];
    merged.questions_or_unknowns = [...new Set([...stillUnknown, ...newUnknowns])];
    
    if (stillUnknown.length < (v1.questions_or_unknowns || []).length) {
      changes.push({
        field: 'questions_or_unknowns',
        old_value: v1.questions_or_unknowns,
        new_value: merged.questions_or_unknowns,
        action: 'UPDATED',
        source: 'resolution',
      });
    }
  }

  // Update metadata
  merged.version = 'v2';
  merged.source = 'onboarding';
  merged.extracted_at = new Date().toISOString();

  logger.info(`Merge complete: ${changes.length} changes detected`);
  return { changes, merged };
}

/**
 * Check if a value is effectively empty.
 */
function isEmptyValue(val) {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string' && val.trim() === '') return true;
  if (Array.isArray(val) && val.length === 0) return true;
  if (typeof val === 'object' && !Array.isArray(val)) {
    return Object.values(val).every(v => isEmptyValue(v));
  }
  return false;
}

module.exports = { diffAndMerge, isEmptyValue };
