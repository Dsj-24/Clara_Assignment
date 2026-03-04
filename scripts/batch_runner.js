/**
 * Clara AI Pipeline - Batch Runner
 * 
 * CLI tool that orchestrates the full pipeline:
 *   Pipeline A: Demo transcripts → v1 Account Memo + Agent Spec
 *   Pipeline B: Onboarding transcripts → v2 Account Memo + Agent Spec + Changelog
 * 
 * Usage:
 *   node scripts/batch_runner.js --pipeline a --input ./data/demo_transcripts/
 *   node scripts/batch_runner.js --pipeline b --input ./data/onboarding_transcripts/
 *   node scripts/batch_runner.js --pipeline all
 */

const path = require('path');
const { config, logger } = require('./config');
const { ingestDirectory } = require('./ingest');
const { extractFromTranscript } = require('./extract');
const { generateAgentSpec } = require('./generate_agent_spec');
const { diffAndMerge } = require('./diff_engine');
const { generateChangelogMd, generateChangelogJson } = require('./changelog');
const { createStorage } = require('./storage');
const { createAsanaTask } = require('./task_tracker');

// ─── CLI Argument Parsing ────────────────────────────────────────────────────

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = { pipeline: 'all', input: null };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--pipeline' && args[i + 1]) {
      parsed.pipeline = args[i + 1].toLowerCase();
      i++;
    } else if (args[i] === '--input' && args[i + 1]) {
      parsed.input = path.resolve(args[i + 1]);
      i++;
    }
  }

  return parsed;
}

// ─── Pipeline A: Demo → v1 ──────────────────────────────────────────────────

async function runPipelineA(inputDir, storage) {
  const demoDir = inputDir || path.join(config.dataDir, 'demo_transcripts');
  logger.info(`\n${'═'.repeat(60)}`);
  logger.info(`PIPELINE A: Demo Call → Agent v1`);
  logger.info(`Input: ${demoDir}`);
  logger.info(`${'═'.repeat(60)}\n`);

  const transcripts = ingestDirectory(demoDir, 'demo');
  
  if (transcripts.length === 0) {
    logger.warn('No demo transcripts found. Skipping Pipeline A.');
    return { processed: 0, failed: 0, accounts: [] };
  }

  const results = { processed: 0, failed: 0, accounts: [] };

  for (const transcript of transcripts) {
    try {
      logger.info(`\n--- Processing: ${transcript.filename} (${transcript.account_id}) ---`);

      // Step 1: Extract structured data via LLM
      const memo = await extractFromTranscript(
        transcript.raw_text,
        'demo',
        transcript.account_id
      );

      // Step 2: Generate agent spec (with prompt)
      const agentSpec = generateAgentSpec(memo, 'v1');

      // Step 3: Store artifacts
      await storage.saveMemo(transcript.account_id, memo, 'v1');
      await storage.saveAgentSpec(transcript.account_id, agentSpec, 'v1');

      // Step 4: Create task tracker entry
      await createAsanaTask(
        transcript.account_id,
        memo.company_name || transcript.account_id,
        'demo_processed',
        `v1 agent spec generated from demo call. ${memo.questions_or_unknowns?.length || 0} unknowns.`
      );

      results.processed++;
      results.accounts.push({
        account_id: transcript.account_id,
        company_name: memo.company_name,
        status: 'v1_created',
        unknowns: memo.questions_or_unknowns?.length || 0,
      });

      logger.info(`✓ Successfully processed: ${memo.company_name || transcript.account_id}`);

    } catch (err) {
      logger.error(`✗ Failed to process ${transcript.filename}: ${err.message}`);
      results.failed++;
      results.accounts.push({
        account_id: transcript.account_id,
        status: 'failed',
        error: err.message,
      });
    }
  }

  return results;
}

// ─── Pipeline B: Onboarding → v2 ────────────────────────────────────────────

async function runPipelineB(inputDir, storage) {
  const onboardingDir = inputDir || path.join(config.dataDir, 'onboarding_transcripts');
  logger.info(`\n${'═'.repeat(60)}`);
  logger.info(`PIPELINE B: Onboarding Call → Agent v2`);
  logger.info(`Input: ${onboardingDir}`);
  logger.info(`${'═'.repeat(60)}\n`);

  const transcripts = ingestDirectory(onboardingDir, 'onboarding');

  if (transcripts.length === 0) {
    logger.warn('No onboarding transcripts found. Skipping Pipeline B.');
    return { processed: 0, failed: 0, accounts: [] };
  }

  const results = { processed: 0, failed: 0, accounts: [] };

  for (const transcript of transcripts) {
    try {
      logger.info(`\n--- Processing: ${transcript.filename} (${transcript.account_id}) ---`);

      // Step 1: Load existing v1 memo
      const v1Memo = await storage.loadMemo(transcript.account_id, 'v1');
      if (!v1Memo) {
        logger.warn(`No v1 memo found for ${transcript.account_id}. Creating v1 first from onboarding data.`);
        // If no v1 exists, treat the onboarding data as the initial version
        const memo = await extractFromTranscript(
          transcript.raw_text,
          'onboarding',
          transcript.account_id
        );
        memo.version = 'v1';
        const agentSpec = generateAgentSpec(memo, 'v1');
        await storage.saveMemo(transcript.account_id, memo, 'v1');
        await storage.saveAgentSpec(transcript.account_id, agentSpec, 'v1');
        
        results.processed++;
        results.accounts.push({
          account_id: transcript.account_id,
          company_name: memo.company_name,
          status: 'v1_created_from_onboarding',
          note: 'No prior demo data found',
        });
        continue;
      }

      // Step 2: Extract onboarding data
      const onboardingData = await extractFromTranscript(
        transcript.raw_text,
        'onboarding',
        transcript.account_id
      );

      // Step 3: Diff and merge
      const { changes, merged } = diffAndMerge(v1Memo, onboardingData);

      // Step 4: Generate v2 agent spec
      const agentSpecV2 = generateAgentSpec(merged, 'v2');

      // Step 5: Generate changelog
      const changelogMd = generateChangelogMd(
        transcript.account_id,
        merged.company_name || transcript.account_id,
        changes
      );
      const changelogJson = generateChangelogJson(
        transcript.account_id,
        merged.company_name || transcript.account_id,
        changes
      );

      // Step 6: Store all artifacts
      await storage.saveMemo(transcript.account_id, merged, 'v2');
      await storage.saveAgentSpec(transcript.account_id, agentSpecV2, 'v2');
      await storage.saveChangelog(transcript.account_id, changelogMd);
      await storage.saveChangelogJson(transcript.account_id, changelogJson);

      // Step 7: Update task tracker
      await createAsanaTask(
        transcript.account_id,
        merged.company_name || transcript.account_id,
        'onboarding_complete',
        `v2 agent spec generated. ${changes.length} changes from onboarding.`
      );

      results.processed++;
      results.accounts.push({
        account_id: transcript.account_id,
        company_name: merged.company_name,
        status: 'v2_created',
        changes_count: changes.length,
      });

      logger.info(`✓ Successfully updated: ${merged.company_name || transcript.account_id} (${changes.length} changes)`);

    } catch (err) {
      logger.error(`✗ Failed to process ${transcript.filename}: ${err.message}`);
      results.failed++;
      results.accounts.push({
        account_id: transcript.account_id,
        status: 'failed',
        error: err.message,
      });
    }
  }

  return results;
}

// ─── Summary Report ──────────────────────────────────────────────────────────

function printSummary(label, results) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`📊 ${label} Summary`);
  console.log(`${'─'.repeat(60)}`);
  console.log(`  Processed: ${results.processed}`);
  console.log(`  Failed:    ${results.failed}`);
  console.log(`  Total:     ${results.processed + results.failed}`);
  console.log('');
  
  for (const account of results.accounts) {
    const icon = account.status.includes('fail') ? '✗' : '✓';
    const extra = account.changes_count !== undefined ? ` (${account.changes_count} changes)` : '';
    const unknowns = account.unknowns !== undefined ? ` (${account.unknowns} unknowns)` : '';
    console.log(`  ${icon} ${account.account_id}: ${account.company_name || '?'} — ${account.status}${extra}${unknowns}`);
  }
  console.log('');
}

// ─── Main Entry Point ────────────────────────────────────────────────────────

async function main() {
  const args = parseArgs();
  const storage = createStorage();

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  Clara AI Pipeline — Batch Runner`);
  console.log(`  Pipeline: ${args.pipeline}`);
  console.log(`  Time: ${new Date().toISOString()}`);
  console.log(`${'═'.repeat(60)}\n`);

  try {
    if (args.pipeline === 'a' || args.pipeline === 'all') {
      const resultsA = await runPipelineA(
        args.pipeline === 'a' ? args.input : null,
        storage
      );
      printSummary('Pipeline A (Demo → v1)', resultsA);
    }

    if (args.pipeline === 'b' || args.pipeline === 'all') {
      const resultsB = await runPipelineB(
        args.pipeline === 'b' ? args.input : null,
        storage
      );
      printSummary('Pipeline B (Onboarding → v2)', resultsB);
    }

    console.log('✅ Pipeline execution complete.\n');

  } catch (err) {
    logger.error(`Pipeline execution failed: ${err.message}`);
    console.error(err);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { runPipelineA, runPipelineB };
