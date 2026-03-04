/**
 * Clara AI Pipeline - Prompt Quality Validator
 * 
 * Checks that every generated agent prompt contains all required
 * conversation flow elements and doesn't mention forbidden terms.
 */

const fs = require('fs');
const path = require('path');
const { config, logger, readJsonSafe } = require('./config');

// Required elements that every prompt must contain
const REQUIRED_ELEMENTS = [
  { label: 'Greeting', patterns: ['greeting', 'thank you for calling', 'welcome'] },
  { label: 'Purpose/Request', patterns: ['purpose', 'how can i help', 'how can I help', 'what can i do'] },
  { label: 'Name Collection', patterns: ['name', 'full name'] },
  { label: 'Number Collection', patterns: ['phone number', 'callback', 'number'] },
  { label: 'Transfer Protocol', patterns: ['transfer', 'connect'] },
  { label: 'Fallback Protocol', patterns: ['fails', 'unable', 'fallback', 'couldn\'t', 'wasn\'t able'] },
  { label: 'Anything Else', patterns: ['anything else', 'is there anything'] },
  { label: 'Close/End', patterns: ['close', 'end', 'have a great day', 'goodbye', 'have a good'] },
  { label: 'Emergency Flow', patterns: ['emergency', 'urgent'] },
  { label: 'After Hours', patterns: ['after hours', 'closed', 'office is currently closed'] },
  { label: 'Business Hours', patterns: ['business hours', 'office hours', 'during business'] },
];

// Terms that must NOT appear in the prompt (exposed to caller)
const FORBIDDEN_TERMS = [
  'function call',
  'function_call',
  'API call',
  'api_call',
  'webhook',
  'tool_use',
  'tool use',
  'internal system',
];

function main() {
  const accountsDir = path.join(config.outputDir, 'accounts');

  if (!fs.existsSync(accountsDir)) {
    console.log('❌ No outputs directory found. Run the pipeline first.');
    process.exit(1);
  }

  const accounts = fs.readdirSync(accountsDir).filter(f => {
    return fs.statSync(path.join(accountsDir, f)).isDirectory();
  });

  console.log(`\n📝 Validating prompts for ${accounts.length} accounts...\n`);

  let totalPass = 0;
  let totalFail = 0;

  for (const accountId of accounts) {
    for (const version of ['v1', 'v2']) {
      const specPath = path.join(accountsDir, accountId, version, 'agent_spec.json');
      if (!fs.existsSync(specPath)) continue;

      const spec = readJsonSafe(specPath);
      if (!spec?.system_prompt) {
        console.log(`  ✗ ${accountId}/${version} — No system_prompt found`);
        totalFail++;
        continue;
      }

      const prompt = spec.system_prompt.toLowerCase();
      console.log(`\n--- ${accountId}/${version} (${prompt.length} chars) ---`);

      // Check required elements
      let passCount = 0;
      for (const element of REQUIRED_ELEMENTS) {
        const found = element.patterns.some(p => prompt.includes(p.toLowerCase()));
        if (found) {
          console.log(`  ✓ ${element.label}`);
          passCount++;
        } else {
          console.log(`  ✗ ${element.label} — MISSING`);
        }
      }

      // Check forbidden terms
      let forbiddenFound = false;
      for (const term of FORBIDDEN_TERMS) {
        if (prompt.includes(term.toLowerCase())) {
          console.log(`  ⚠ FORBIDDEN TERM found: "${term}"`);
          forbiddenFound = true;
        }
      }

      if (passCount === REQUIRED_ELEMENTS.length && !forbiddenFound) {
        console.log(`  ✅ PASS — All checks passed`);
        totalPass++;
      } else {
        console.log(`  ❌ PARTIAL — ${passCount}/${REQUIRED_ELEMENTS.length} elements found`);
        totalFail++;
      }
    }
  }

  console.log(`\n${'─'.repeat(40)}`);
  console.log(`Prompt validation complete: ${totalPass} passed, ${totalFail} failed\n`);

  process.exit(totalFail > 0 ? 1 : 0);
}

main();
