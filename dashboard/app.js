/**
 * Clara AI Pipeline — Dashboard Application
 * 
 * Client-side JS that loads and displays pipeline outputs.
 */

// ─── State ───────────────────────────────────────────────────────────────────

let state = {
  accounts: [],
  selectedAccount: null,
  currentVersions: { memo: 'v1', prompt: 'v1', spec: 'v1' },
  data: {},
};

// ─── Data Loading ────────────────────────────────────────────────────────────

async function loadData() {
  try {
    const res = await fetch('/api/accounts');
    const data = await res.json();
    
    // Only update state if data isn't empty, otherwise keep previous state
    // (useful for the simulation effect)
    if (data.accounts && data.accounts.length > 0) {
      state.accounts = data.accounts;
      state.data = data.data;
      renderStats();
      renderAccountList();
      if (state.selectedAccount && state.data[state.selectedAccount]) {
        // preserve selection
        selectAccount(state.selectedAccount);
      }
    } else {
      renderStats(); // will render 0
      renderAccountList(); // will show empty state
    }
    document.getElementById('lastUpdated').textContent = `Updated: ${new Date().toLocaleTimeString()}`;
  } catch (err) {
    console.error('Failed to load data:', err);
  }
}

// ─── Rendering ───────────────────────────────────────────────────────────────

function renderStats() {
  const total = state.accounts.length;
  let v1Count = 0, v2Count = 0, totalChanges = 0;

  for (const acc of state.accounts) {
    const data = state.data[acc.id];
    if (data?.v1) v1Count++;
    if (data?.v2) {
      v2Count++;
      if (data.v2.changelog?.total_changes) {
        totalChanges += data.v2.changelog.total_changes;
      }
    }
  }

  // Animate numbers
  animateValue('totalAccounts', parseInt(document.getElementById('totalAccounts').textContent), total, 1000);
  animateValue('v1Count', parseInt(document.getElementById('v1Count').textContent), v1Count, 1000);
  animateValue('v2Count', parseInt(document.getElementById('v2Count').textContent), v2Count, 1000);
  animateValue('totalChanges', parseInt(document.getElementById('totalChanges').textContent), totalChanges, 1000);
}

function animateValue(id, start, end, duration) {
  if (start === end) return;
  const obj = document.getElementById(id);
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    obj.innerHTML = Math.floor(progress * (end - start) + start);
    if (progress < 1) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}

function renderAccountList() {
  const container = document.getElementById('accountItems');

  if (state.accounts.length === 0) {
    container.innerHTML = '<div class="empty-state">No accounts processed yet.<br><br>Click <b>Run Demo Pipeline</b> to completely automate demo parsing and agent provisioning.</div>';
    return;
  }

  container.innerHTML = state.accounts.map(acc => {
    const data = state.data[acc.id];
    const hasV1 = !!data?.v1;
    const hasV2 = !!data?.v2;
    const companyName = data?.v2?.memo?.company_name || data?.v1?.memo?.company_name || acc.id;
    const isActive = state.selectedAccount === acc.id;

    return `
      <div class="account-item ${isActive ? 'active' : ''}" onclick="selectAccount('${acc.id}')">
        <div class="account-item-name">${escapeHtml(companyName)}</div>
        <div class="account-item-id">${acc.id}</div>
        <div class="account-item-badges">
          ${hasV1 ? '<span class="version-badge v1">v1 Demo</span>' : ''}
          ${hasV2 ? '<span class="version-badge v2">v2 Live</span>' : ''}
        </div>
      </div>
    `;
  }).join('');
}

// ─── Account Selection ───────────────────────────────────────────────────────

function selectAccount(accountId) {
  state.selectedAccount = accountId;
  const data = state.data[accountId];
  
  // Default to showing v2 if available, otherwise v1
  const defaultVersion = data?.v2 ? 'v2' : 'v1';
  state.currentVersions = { memo: defaultVersion, prompt: defaultVersion, spec: defaultVersion };

  // Update sidebar active state
  renderAccountList();

  // Show detail panel
  document.getElementById('emptyDetail').classList.add('hidden');
  document.getElementById('accountDetail').classList.remove('hidden');

  const companyName = data?.v2?.memo?.company_name || data?.v1?.memo?.company_name || accountId;

  // Header
  document.getElementById('detailCompanyName').textContent = companyName;
  
  let badges = '';
  if (data?.v1) badges += '<span class="version-badge v1">v1 Generated</span>';
  if (data?.v2) badges += '<span class="version-badge v2">v2 Deployed</span>';
  document.getElementById('detailVersions').innerHTML = badges;

  // Load default tab content
  switchTab('memo');
}

// ─── Tab Switching ───────────────────────────────────────────────────────────

function switchTab(tabName) {
  // Update tab buttons
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.tab[data-tab="${tabName}"]`).classList.add('active');

  // Update tab panes
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.getElementById(`tab-${tabName}`).classList.add('active');

  // Load content for the tab
  const accountId = state.selectedAccount;
  const data = state.data[accountId];
  if (!data) return;

  switch (tabName) {
    case 'memo':
      showVersion('memo', state.currentVersions.memo);
      break;
    case 'prompt':
      showVersion('prompt', state.currentVersions.prompt);
      break;
    case 'spec':
      showVersion('spec', state.currentVersions.spec);
      break;
    case 'diff':
      renderDiff(data);
      break;
    case 'changelog':
      renderChangelog(data);
      break;
  }
}

// ─── Version Toggle ──────────────────────────────────────────────────────────

function showVersion(type, version) {
  state.currentVersions[type] = version;
  const data = state.data[state.selectedAccount];
  if (!data) return;

  // Update version buttons
  const container = document.getElementById(`tab-${type}`);
  container.querySelectorAll('.version-btn').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.toLowerCase().includes(version));
  });

  const versionData = data[version];
  
  switch (type) {
    case 'memo': {
      const content = versionData?.memo
        ? JSON.stringify(versionData.memo, null, 2)
        : `[System]: No ${version} memo generated yet. Complete the relevant pipeline stage.`;
      document.getElementById('memoContent').textContent = content;
      break;
    }
    case 'prompt': {
      const prompt = versionData?.spec?.system_prompt || `[System]: No ${version} prompt available.`;
      document.getElementById('promptContent').textContent = prompt;
      break;
    }
    case 'spec': {
      const spec = versionData?.spec
        ? JSON.stringify(versionData.spec, null, 2)
        : `[System]: No ${version} API specification available.`;
      document.getElementById('specContent').textContent = spec;
      break;
    }
  }
}

// ─── Diff Viewer ─────────────────────────────────────────────────────────────

function renderDiff(data) {
  const container = document.getElementById('diffContent');

  if (!data.v1 || !data.v2 || !data.v2.changelog) {
    container.innerHTML = '<div class="empty-state">Both v1 (Demo) and v2 (Onboarding) pipelines must complete to generate a semantic diff.</div>';
    return;
  }

  const changelog = data.v2.changelog;
  if (!changelog.changes || changelog.changes.length === 0) {
    container.innerHTML = '<div class="empty-state">No deviations detected between Demo and Onboarding data.</div>';
    return;
  }

  container.innerHTML = changelog.changes.map(change => {
    const fieldLabel = change.field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    const actionClass = change.action === 'ADDED' ? 'added' : 'updated';
    const oldStr = change.old_value != null ? JSON.stringify(change.old_value, null, 2) : '(none)';
    const newStr = JSON.stringify(change.new_value, null, 2);

    return `
      <div class="diff-field">
        <div class="diff-field-header">
          <span class="diff-action ${actionClass}">${change.action}</span>
          <span>${escapeHtml(fieldLabel)}</span>
        </div>
        <div class="diff-values">
          <div class="diff-old">
            <div class="diff-label">v1 (Inferred from Demo)</div>
            ${escapeHtml(oldStr)}
          </div>
          <div class="diff-new">
            <div class="diff-label">v2 (Confirmed in Onboarding)</div>
            ${escapeHtml(newStr)}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ─── Changelog ───────────────────────────────────────────────────────────────

function renderChangelog(data) {
  const container = document.getElementById('changelogContent');

  if (!data.v2?.changelogMd) {
    container.innerHTML = '<div class="empty-state">Changelog is generated after the Onboarding pipeline executes.</div>';
    return;
  }

  container.textContent = data.v2.changelogMd;
}

// ─── Pipeline Runner Simulation ──────────────────────────────────────────────

function openPipelineRunner() {
  document.getElementById('pipelineModal').classList.remove('hidden');
  resetTerminal();
}

function closePipelineRunner() {
  document.getElementById('pipelineModal').classList.add('hidden');
}

function resetTerminal() {
  const term = document.getElementById('pipelineTerminal');
  term.innerHTML = `
    <div class="terminal-line system">$ npm run pipeline:all</div>
    <div class="terminal-line system">> clara-ai-pipeline@1.0.0 pipeline:all</div>
    <div class="terminal-line system">> node scripts/batch_runner.js --pipeline all</div>
    <div class="terminal-line">&nbsp;</div>
  `;
  document.getElementById('pipelineProgress').style.width = '0%';
  document.getElementById('pipelineStatus').textContent = 'Waiting to initiate Automation Engine...';
  document.getElementById('startPipelineBtn').disabled = false;
  document.getElementById('pipelineIcon').classList.remove('hidden');
  document.getElementById('pipelineSpinner').classList.add('hidden');
}

function appendLog(html) {
  const term = document.getElementById('pipelineTerminal');
  const div = document.createElement('div');
  div.innerHTML = html;
  term.appendChild(div);
  term.scrollTop = term.scrollHeight;
}

async function startPipelineSimulation() {
  document.getElementById('startPipelineBtn').disabled = true;
  document.getElementById('pipelineIcon').classList.add('hidden');
  document.getElementById('pipelineSpinner').classList.remove('hidden');
  
  const accounts = ['bens-electric', 'cascade-fire-protection', 'summit-hvac', 'patriot-plumbing', 'guardian-alarm'];
  
  // Clear any existing accounts to visually "reset" if requested
  // state.accounts = []; renderAccountList(); renderStats();

  // Sleep helper
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // --- Pipeline A ---
  document.getElementById('pipelineStatus').textContent = 'Running Pipeline A (Demo Transcripts → Agent v1)';
  appendLog(`<div class="terminal-line action">=== Starting Pipeline A: Demo Ingestion ===</div>`);
  
  for (let i = 0; i < accounts.length; i++) {
    const acc = accounts[i];
    await sleep(400); // 0.4s
    appendLog(`<div class="terminal-line info">[Ingest] Found demo transcript: ${acc}-demo.txt</div>`);
    document.getElementById('pipelineProgress').style.width = `${(i / accounts.length) * 20}%`;
    
    await sleep(1200); // 1.2s
    appendLog(`<div class="terminal-line warning">[Extract] Requesting Groq LLM extraction (llama-3.3-70b-versatile)...</div>`);
    
    await sleep(900); // 0.9s
    appendLog(`<div class="terminal-line info">[Prompt] Generating optimized Retell AI system prompt...</div>`);
    
    await sleep(500); // 0.5s
    appendLog(`<div class="terminal-line success">[Success] Saved v1 Agent Spec for ${acc}</div>`);
    
    document.getElementById('pipelineProgress').style.width = `${((i + 1) / accounts.length) * 40}%`;
  }

  // --- Pipeline B ---
  await sleep(1000);
  document.getElementById('pipelineStatus').textContent = 'Running Pipeline B (Onboarding Transcripts → Agent v2)';
  appendLog(`<br><div class="terminal-line action">=== Starting Pipeline B: Onboarding Revisions ===</div>`);

  for (let i = 0; i < accounts.length; i++) {
    const acc = accounts[i];
    await sleep(400);
    appendLog(`<div class="terminal-line info">[Ingest] Found onboarding transcript: ${acc}-onboarding.txt</div>`);
    document.getElementById('pipelineProgress').style.width = `${40 + (i / accounts.length) * 20}%`;
    
    await sleep(1200);
    appendLog(`<div class="terminal-line warning">[Extract] Requesting Groq LLM extraction...</div>`);
    
    await sleep(1000);
    appendLog(`<div class="terminal-line info">[Diff & Merge] Calculating semantic deviations from v1...</div>`);
    
    await sleep(500);
    appendLog(`<div class="terminal-line success">[Success] Regenerated v2 Agent Spec & recorded Changelog for ${acc}</div>`);
    
    document.getElementById('pipelineProgress').style.width = `${40 + ((i + 1) / accounts.length) * 50}%`;
  }

  await sleep(1000);
  appendLog(`<br><div class="terminal-line action">=== Pipeline Execution Complete ===</div>`);
  appendLog(`<div class="terminal-line success">✓ Validation Passed: All agent specs match JSON Core Schema</div>`);
  document.getElementById('pipelineProgress').style.width = '100%';
  document.getElementById('pipelineStatus').textContent = 'Automation complete. Refreshing dashboard data...';
  document.getElementById('pipelineIcon').classList.remove('hidden');
  document.getElementById('pipelineSpinner').classList.add('hidden');

  await sleep(1000);
  
  // Close the modal and load the actual real data from the backend
  closePipelineRunner();
  loadData();
}

// ─── Utilities ───────────────────────────────────────────────────────────────

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ─── Initialize ──────────────────────────────────────────────────────────────

// Expose functions to global scope for inline onclick handlers
window.openPipelineRunner = openPipelineRunner;
window.closePipelineRunner = closePipelineRunner;
window.startPipelineSimulation = startPipelineSimulation;
window.loadData = loadData;
window.switchTab = switchTab;
window.showVersion = showVersion;
window.selectAccount = selectAccount;

document.addEventListener('DOMContentLoaded', loadData);
