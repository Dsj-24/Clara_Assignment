/**
 * Clara AI Pipeline - Output Validation
 * 
 * Validates all generated output files against their JSON schemas.
 * Checks both account memos and agent specs for structural integrity.
 */

const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');
const { config, logger, readJsonSafe } = require('./config');

const ajv = new Ajv({ allErrors: true });

// Load schemas
const memoSchema = readJsonSafe(path.join(__dirname, 'schemas', 'account_memo.schema.json'));
const specSchema = readJsonSafe(path.join(__dirname, 'schemas', 'agent_spec.schema.json'));

const validateMemo = memoSchema ? ajv.compile(memoSchema) : null;
const validateSpec = specSchema ? ajv.compile(specSchema) : null;

function main() {
  const accountsDir = path.join(config.outputDir, 'accounts');

  if (!fs.existsSync(accountsDir)) {
    console.log('❌ No outputs directory found. Run the pipeline first.');
    process.exit(1);
  }

  const accounts = fs.readdirSync(accountsDir).filter(f => {
    return fs.statSync(path.join(accountsDir, f)).isDirectory();
  });

  if (accounts.length === 0) {
    console.log('❌ No account outputs found. Run the pipeline first.');
    process.exit(1);
  }

  console.log(`\n📋 Validating outputs for ${accounts.length} accounts...\n`);

  let totalPass = 0;
  let totalFail = 0;

  for (const accountId of accounts) {
    console.log(`\n--- ${accountId} ---`);

    for (const version of ['v1', 'v2']) {
      const versionDir = path.join(accountsDir, accountId, version);
      if (!fs.existsSync(versionDir)) continue;

      // Validate Account Memo
      const memoPath = path.join(versionDir, 'account_memo.json');
      if (fs.existsSync(memoPath)) {
        const memo = readJsonSafe(memoPath);
        if (memo && validateMemo) {
          const valid = validateMemo(memo);
          if (valid) {
            console.log(`  ✓ ${version}/account_memo.json — VALID`);
            totalPass++;
          } else {
            console.log(`  ✗ ${version}/account_memo.json — INVALID`);
            console.log(`    Errors: ${JSON.stringify(validateMemo.errors, null, 2)}`);
            totalFail++;
          }
        } else if (memo) {
          console.log(`  ⚠ ${version}/account_memo.json — no schema to validate (skipped)`);
        } else {
          console.log(`  ✗ ${version}/account_memo.json — failed to parse`);
          totalFail++;
        }
      }

      // Validate Agent Spec
      const specPath = path.join(versionDir, 'agent_spec.json');
      if (fs.existsSync(specPath)) {
        const spec = readJsonSafe(specPath);
        if (spec && validateSpec) {
          const valid = validateSpec(spec);
          if (valid) {
            console.log(`  ✓ ${version}/agent_spec.json — VALID`);
            totalPass++;
          } else {
            console.log(`  ✗ ${version}/agent_spec.json — INVALID`);
            console.log(`    Errors: ${JSON.stringify(validateSpec.errors, null, 2)}`);
            totalFail++;
          }
        } else if (spec) {
          console.log(`  ⚠ ${version}/agent_spec.json — no schema to validate (skipped)`);
        } else {
          console.log(`  ✗ ${version}/agent_spec.json — failed to parse`);
          totalFail++;
        }
      }

      // Check changelog exists for v2
      if (version === 'v2') {
        const changelogMdPath = path.join(versionDir, 'changelog.md');
        const changelogJsonPath = path.join(versionDir, 'changelog.json');
        
        if (fs.existsSync(changelogMdPath)) {
          console.log(`  ✓ ${version}/changelog.md — EXISTS`);
          totalPass++;
        } else {
          console.log(`  ⚠ ${version}/changelog.md — MISSING`);
        }
        
        if (fs.existsSync(changelogJsonPath)) {
          console.log(`  ✓ ${version}/changelog.json — EXISTS`);
          totalPass++;
        }
      }
    }
  }

  console.log(`\n${'─'.repeat(40)}`);
  console.log(`Validation complete: ${totalPass} passed, ${totalFail} failed\n`);

  process.exit(totalFail > 0 ? 1 : 0);
}

main();
