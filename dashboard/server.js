/**
 * Clara AI Pipeline — Dashboard Server
 * 
 * Simple Express server that serves the dashboard UI and
 * provides API endpoints to read pipeline outputs.
 * 
 * Usage: node dashboard/server.js
 * Then open: http://localhost:3000
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.DASHBOARD_PORT || 3000;
const OUTPUTS_DIR = path.resolve(__dirname, '..', 'outputs');

// Serve static dashboard files
app.use(express.static(__dirname));

// ─── API: Get All Accounts ──────────────────────────────────────────────────

app.get('/api/accounts', (req, res) => {
  try {
    const accountsDir = path.join(OUTPUTS_DIR, 'accounts');
    
    if (!fs.existsSync(accountsDir)) {
      return res.json({ accounts: [], data: {} });
    }

    const accountIds = fs.readdirSync(accountsDir).filter(f => {
      return fs.statSync(path.join(accountsDir, f)).isDirectory();
    });

    const accounts = [];
    const data = {};

    for (const id of accountIds) {
      const accountData = {};

      // Load v1
      const v1Dir = path.join(accountsDir, id, 'v1');
      if (fs.existsSync(v1Dir)) {
        accountData.v1 = {};
        const memoPath = path.join(v1Dir, 'account_memo.json');
        const specPath = path.join(v1Dir, 'agent_spec.json');
        if (fs.existsSync(memoPath)) accountData.v1.memo = JSON.parse(fs.readFileSync(memoPath, 'utf8'));
        if (fs.existsSync(specPath)) accountData.v1.spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
      }

      // Load v2
      const v2Dir = path.join(accountsDir, id, 'v2');
      if (fs.existsSync(v2Dir)) {
        accountData.v2 = {};
        const memoPath = path.join(v2Dir, 'account_memo.json');
        const specPath = path.join(v2Dir, 'agent_spec.json');
        const changelogJsonPath = path.join(v2Dir, 'changelog.json');
        const changelogMdPath = path.join(v2Dir, 'changelog.md');
        
        if (fs.existsSync(memoPath)) accountData.v2.memo = JSON.parse(fs.readFileSync(memoPath, 'utf8'));
        if (fs.existsSync(specPath)) accountData.v2.spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
        if (fs.existsSync(changelogJsonPath)) accountData.v2.changelog = JSON.parse(fs.readFileSync(changelogJsonPath, 'utf8'));
        if (fs.existsSync(changelogMdPath)) accountData.v2.changelogMd = fs.readFileSync(changelogMdPath, 'utf8');
      }

      accounts.push({ id });
      data[id] = accountData;
    }

    res.json({ accounts, data });
  } catch (err) {
    console.error('Error loading accounts:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── API: Get Tasks ─────────────────────────────────────────────────────────

app.get('/api/tasks', (req, res) => {
  try {
    const tasksPath = path.join(OUTPUTS_DIR, 'tasks.json');
    if (fs.existsSync(tasksPath)) {
      const tasks = JSON.parse(fs.readFileSync(tasksPath, 'utf8'));
      res.json(tasks);
    } else {
      res.json([]);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Start Server ───────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n⚡ Clara AI Dashboard running at: http://localhost:${PORT}`);
  console.log(`   Reading outputs from: ${OUTPUTS_DIR}\n`);
});
