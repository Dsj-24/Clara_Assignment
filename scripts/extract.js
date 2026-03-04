/**
 * Clara AI Pipeline - LLM Extraction Engine
 * 
 * Uses Groq free-tier API (Llama 3.3 70B) to extract structured
 * account configuration data from raw demo/onboarding transcripts.
 * 
 * Zero-cost: Groq provides generous free API access.
 */

const Groq = require('groq-sdk');
const Ajv = require('ajv');
const path = require('path');
const { config, logger, readJsonSafe } = require('./config');

// ─── Schema Validation Setup ─────────────────────────────────────────────────

const ajv = new Ajv({ allErrors: true });
const memoSchema = readJsonSafe(path.join(__dirname, 'schemas', 'account_memo.schema.json'));
let validateMemo = null;
if (memoSchema) {
  validateMemo = ajv.compile(memoSchema);
}

// ─── Extraction Prompt ───────────────────────────────────────────────────────

const DEMO_EXTRACTION_PROMPT = `You are a data extraction specialist for Clara Answers, an AI voice agent platform for service trade businesses.

Your task is to extract structured account configuration data from a DEMO CALL transcript.

CRITICAL RULES:
1. ONLY extract information that is EXPLICITLY stated in the transcript.
2. If a field is not mentioned, set it to null (for single values) or empty array [] (for lists).
3. NEVER invent, assume, or hallucinate any information.
4. If something is discussed but unclear, add it to "questions_or_unknowns".
5. This is a DEMO call — data is preliminary and may be vague. That is expected.

Extract the following fields into a JSON object:

{
  "company_name": "string - Full company name as mentioned",
  "business_hours": {
    "days": ["Monday", "Tuesday", ...] or [] if not mentioned,
    "start": "HH:MM" or null if not mentioned,
    "end": "HH:MM" or null if not mentioned,
    "timezone": "IANA timezone" or null if not mentioned
  },
  "office_address": "string or null",
  "services_supported": ["list of services"] or [],
  "emergency_definition": ["what counts as emergency"] or [],
  "emergency_routing_rules": {
    "contacts": [{"name": "string", "phone": "string", "role": "string", "priority": 1}] or [],
    "fallback": "string or null"
  },
  "non_emergency_routing_rules": {
    "action": "string or null - what happens with non-emergency calls",
    "details": "string or null"
  },
  "call_transfer_rules": {
    "timeout_seconds": integer or null,
    "retries": integer or null,
    "failure_message": "string or null"
  },
  "integration_constraints": ["specific constraints mentioned"] or [],
  "after_hours_flow_summary": "string or null - brief description of after-hours handling",
  "office_hours_flow_summary": "string or null - brief description of business-hours handling", 
  "questions_or_unknowns": ["list of info that was unclear or missing"],
  "notes": "any other relevant observations"
}

IMPORTANT: Output ONLY valid JSON. No markdown fences, no explanation text.`;

const ONBOARDING_EXTRACTION_PROMPT = `You are a data extraction specialist for Clara Answers, an AI voice agent platform for service trade businesses.

Your task is to extract structured account configuration data from an ONBOARDING CALL transcript.

CRITICAL RULES:
1. ONLY extract information that is EXPLICITLY stated in the transcript.
2. Onboarding calls contain CONFIRMED, OPERATIONAL details — be precise.
3. If a field is not mentioned, set it to null or empty array [].
4. NEVER invent or assume information not in the transcript.
5. Pay special attention to:
   - Exact business hours and timezone
   - Specific emergency triggers
   - Transfer phone numbers with exact digits
   - Integration-specific constraints (e.g., ServiceTrade rules)
   - After-hours vs business-hours routing differences

Extract the following fields into a JSON object:

{
  "company_name": "string - Full company name as mentioned",
  "business_hours": {
    "days": ["Monday", "Tuesday", ...] or [] if not mentioned,
    "start": "HH:MM" or null,
    "end": "HH:MM" or null,
    "timezone": "IANA timezone" or null
  },
  "office_address": "string or null",
  "services_supported": ["list of services"] or [],
  "emergency_definition": ["what counts as emergency - be specific"] or [],
  "emergency_routing_rules": {
    "contacts": [{"name": "string", "phone": "string", "role": "string", "priority": 1}] or [],
    "fallback": "string or null - what happens if all contacts unreachable"
  },
  "non_emergency_routing_rules": {
    "action": "string or null",
    "details": "string or null"
  },
  "call_transfer_rules": {
    "timeout_seconds": integer or null,
    "retries": integer or null,
    "failure_message": "string or null - what to say to caller if transfer fails"
  },
  "integration_constraints": ["specific constraints, e.g. 'never create sprinkler jobs in ServiceTrade'"] or [],
  "after_hours_flow_summary": "string or null",
  "office_hours_flow_summary": "string or null",
  "questions_or_unknowns": ["list of info still unclear after onboarding"],
  "notes": "any other relevant observations"
}

IMPORTANT: Output ONLY valid JSON. No markdown fences, no explanation text.`;

// ─── Groq Client ─────────────────────────────────────────────────────────────

function createGroqClient() {
  if (!config.groqApiKey) {
    throw new Error(
      'GROQ_API_KEY not set. Get a free key at https://console.groq.com/keys\n' +
      'Then add it to your .env file.'
    );
  }
  return new Groq({ apiKey: config.groqApiKey });
}

// ─── Extraction Function ─────────────────────────────────────────────────────

/**
 * Extract structured data from a transcript using Groq LLM.
 * 
 * @param {string} transcriptText - Raw transcript text
 * @param {string} sourceType - "demo" or "onboarding"
 * @param {string} accountId - Pre-assigned account ID
 * @param {number} retries - Number of retry attempts (default: 3)
 * @returns {Object} Validated Account Memo JSON
 */
async function extractFromTranscript(transcriptText, sourceType = 'demo', accountId = 'unknown', retries = 3) {
  const client = createGroqClient();
  const systemPrompt = sourceType === 'demo' ? DEMO_EXTRACTION_PROMPT : ONBOARDING_EXTRACTION_PROMPT;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logger.info(`Extraction attempt ${attempt}/${retries} for account "${accountId}" (${sourceType})`);

      const completion = await client.chat.completions.create({
        model: config.groqModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Here is the ${sourceType} call transcript:\n\n${transcriptText}` },
        ],
        temperature: 0.1, // Low temperature for factual extraction
        max_tokens: 4096,
        response_format: { type: 'json_object' },
      });

      const responseText = completion.choices[0]?.message?.content;
      if (!responseText) {
        throw new Error('Empty response from LLM');
      }

      // Parse and clean JSON
      let extracted;
      try {
        extracted = JSON.parse(responseText);
      } catch (parseErr) {
        // Try to fix common issues (markdown fences)
        const cleaned = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        extracted = JSON.parse(cleaned);
      }

      // Add metadata fields
      extracted.account_id = accountId;
      extracted.version = sourceType === 'demo' ? 'v1' : 'v2';
      extracted.source = sourceType;
      extracted.extracted_at = new Date().toISOString();

      // Validate against schema
      if (validateMemo) {
        const valid = validateMemo(extracted);
        if (!valid) {
          logger.warn(`Schema validation warnings for ${accountId}:`, JSON.stringify(validateMemo.errors, null, 2));
          // Don't fail on validation — just warn. The data is still usable.
        } else {
          logger.info(`Schema validation passed for ${accountId}`);
        }
      }

      logger.info(`Extraction successful for "${accountId}" (${sourceType})`);
      return extracted;

    } catch (err) {
      logger.error(`Extraction attempt ${attempt} failed: ${err.message}`);
      
      if (attempt < retries) {
        // Exponential backoff: 2s, 4s, 8s
        const waitMs = Math.pow(2, attempt) * 1000;
        logger.info(`Retrying in ${waitMs / 1000}s...`);
        await new Promise(r => setTimeout(r, waitMs));
      } else {
        throw new Error(`Extraction failed after ${retries} attempts: ${err.message}`);
      }
    }
  }
}

module.exports = { extractFromTranscript };
