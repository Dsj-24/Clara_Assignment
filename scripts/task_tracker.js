/**
 * Clara AI Pipeline - Task Tracker Integration (Asana)
 * 
 * Creates and updates tasks in Asana (free tier) when accounts are processed.
 * Falls back to local JSON tracking if Asana is not configured.
 */

const { config, logger, writeJson, readJsonSafe, ensureDir } = require('./config');
const path = require('path');

// ─── Asana API (Free Tier) ───────────────────────────────────────────────────

/**
 * Create a task in Asana for a processed account.
 * Uses Asana's free REST API.
 */
async function createAsanaTask(accountId, companyName, status, details = '') {
  if (!config.asanaToken || !config.asanaProjectId) {
    logger.info('Asana not configured — using local task tracking');
    return createLocalTask(accountId, companyName, status, details);
  }

  try {
    const response = await fetch('https://app.asana.com/api/1.0/tasks', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.asanaToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: {
          name: `[Clara] ${companyName} — ${status}`,
          projects: [config.asanaProjectId],
          notes: `Account ID: ${accountId}\nStatus: ${status}\n\n${details}`,
          completed: status === 'onboarding_complete',
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Asana API error: ${response.status} ${err}`);
    }

    const data = await response.json();
    logger.info(`Created Asana task: ${data.data.gid} — ${companyName} (${status})`);
    return { source: 'asana', taskId: data.data.gid };

  } catch (err) {
    logger.warn(`Asana task creation failed: ${err.message}. Falling back to local tracking.`);
    return createLocalTask(accountId, companyName, status, details);
  }
}

// ─── Local Task Tracking (Fallback) ──────────────────────────────────────────

/**
 * Create a local task entry in tasks.json.
 */
function createLocalTask(accountId, companyName, status, details = '') {
  const tasksFile = path.join(config.outputDir, 'tasks.json');
  const tasks = readJsonSafe(tasksFile) || [];

  // Check if task already exists for this account
  const existingIdx = tasks.findIndex(t => t.account_id === accountId);

  const task = {
    account_id: accountId,
    company_name: companyName,
    status,
    details,
    created_at: existingIdx >= 0 ? tasks[existingIdx].created_at : new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    tasks[existingIdx] = task;
    logger.info(`Updated local task: ${accountId} — ${status}`);
  } else {
    tasks.push(task);
    logger.info(`Created local task: ${accountId} — ${companyName} (${status})`);
  }

  writeJson(tasksFile, tasks);
  return { source: 'local', taskId: accountId };
}

module.exports = { createAsanaTask, createLocalTask };
