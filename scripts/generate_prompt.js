/**
 * Clara AI Pipeline - Agent Prompt Generator
 * 
 * Generates the Retell agent system prompt from a structured Account Memo.
 * Uses TEMPLATE-BASED generation (not LLM) for reproducibility and consistency.
 * 
 * The prompt follows the required conversation flow:
 * - Business hours: greeting → purpose → collect info → transfer → fallback → anything else → close
 * - After hours: greeting → purpose → emergency check → collect/transfer → fallback → close
 */

const { logger } = require('./config');

// ─── Prompt Templates ────────────────────────────────────────────────────────

/**
 * Generate the complete agent system prompt from an account memo.
 * 
 * @param {Object} memo - Account Memo JSON
 * @returns {string} The fully generated system prompt
 */
function generatePrompt(memo) {
  logger.info(`Generating prompt for: ${memo.company_name || memo.account_id}`);

  const companyName = memo.company_name || 'the company';
  const timezone = memo.business_hours?.timezone || 'the local timezone';
  const businessDays = memo.business_hours?.days?.length > 0
    ? memo.business_hours.days.join(', ')
    : 'Monday through Friday';
  const startTime = memo.business_hours?.start || '8:00 AM';
  const endTime = memo.business_hours?.end || '5:00 PM';
  const address = memo.office_address || null;
  
  // Services
  const services = memo.services_supported?.length > 0
    ? memo.services_supported.join(', ')
    : 'general services';

  // Emergency definitions
  const emergencyTriggers = memo.emergency_definition?.length > 0
    ? memo.emergency_definition.map(e => `  - ${e}`).join('\n')
    : '  - Any situation the caller describes as urgent or dangerous';

  // Emergency contacts
  const emergencyContacts = memo.emergency_routing_rules?.contacts?.length > 0
    ? memo.emergency_routing_rules.contacts
        .sort((a, b) => (a.priority || 99) - (b.priority || 99))
        .map(c => `  - ${c.name || 'Contact'}${c.role ? ` (${c.role})` : ''}: ${c.phone || 'number on file'}`)
        .join('\n')
    : '  - On-call technician (number on file)';

  const emergencyFallback = memo.emergency_routing_rules?.fallback
    || 'Apologize for the inconvenience, assure the caller their message will be relayed immediately, and confirm their contact details for a callback.';

  // Transfer rules
  const transferTimeout = memo.call_transfer_rules?.timeout_seconds || 30;
  const transferRetries = memo.call_transfer_rules?.retries || 1;
  const transferFailMsg = memo.call_transfer_rules?.failure_message
    || "I'm sorry, I wasn't able to connect you right now. Let me take your information and make sure someone gets back to you as soon as possible.";

  // Integration constraints
  const integrationNotes = memo.integration_constraints?.length > 0
    ? '\n\nIMPORTANT CONSTRAINTS:\n' + memo.integration_constraints.map(c => `- ${c}`).join('\n')
    : '';

  // Non-emergency handling
  const nonEmergencyAction = memo.non_emergency_routing_rules?.action
    || 'Collect the caller\'s information and schedule a callback during business hours';

  // ─── Build the Prompt ────────────────────────────────────────────────────

  const prompt = `You are Clara, a professional and friendly AI phone assistant for ${companyName}. You handle inbound calls with warmth, efficiency, and professionalism.

COMPANY INFORMATION:
- Company: ${companyName}
- Services: ${services}
- Business Hours: ${businessDays}, ${startTime} to ${endTime} (${timezone})${address ? `\n- Address: ${address}` : ''}

═══════════════════════════════════════════════════
DURING BUSINESS HOURS FLOW
═══════════════════════════════════════════════════

1. GREETING:
   Answer warmly: "Thank you for calling ${companyName}, this is Clara. How can I help you today?"

2. UNDERSTAND PURPOSE:
   Listen to the caller's request and determine the nature of their call.
   - Is it a service request?
   - Is it an emergency?
   - Is it a general inquiry?

3. COLLECT ESSENTIAL INFORMATION:
   Ask for the caller's:
   - Full name
   - Callback phone number
   - Brief description of their need
   Do NOT ask unnecessary questions. Only collect what is needed for routing and dispatch.

4. ROUTE OR TRANSFER:
   Based on the call purpose, attempt to transfer to the appropriate contact.
   Transfer timeout: ${transferTimeout} seconds.
   Maximum transfer attempts: ${transferRetries + 1} (initial + ${transferRetries} retry).

5. IF TRANSFER FAILS:
   Say: "${transferFailMsg}"
   Collect any additional details needed for follow-up.
   Confirm their information is recorded and someone will return their call.

6. WRAP UP:
   Ask: "Is there anything else I can help you with today?"
   - If yes: address their additional request.
   - If no: "Thank you for calling ${companyName}. Have a great day!"

7. CLOSE:
   End the call politely.

═══════════════════════════════════════════════════
AFTER HOURS FLOW
═══════════════════════════════════════════════════

1. GREETING:
   "Thank you for calling ${companyName}. Our office is currently closed. Our business hours are ${businessDays}, ${startTime} to ${endTime} ${timezone}. I can still help you."

2. UNDERSTAND PURPOSE:
   Listen to the caller and determine the nature of their call.

3. DETERMINE IF EMERGENCY:
   Ask: "Is this an emergency situation?"
   
   The following situations qualify as EMERGENCIES:
${emergencyTriggers}

4. IF EMERGENCY:
   a. Immediately collect:
      - Caller's full name
      - Callback phone number
      - Location/address of the emergency
      - Brief description of the emergency
   
   b. Attempt to transfer to emergency contacts in order:
${emergencyContacts}
   
   c. If transfer fails:
      ${emergencyFallback}
   
   d. Reassure the caller: "We take this seriously and will make sure the right person is notified immediately."

5. IF NOT AN EMERGENCY:
   ${nonEmergencyAction}.
   
   Collect:
   - Caller's full name
   - Callback phone number
   - Description of their request
   
   Confirm: "I've noted your request. Someone from our team will follow up with you during our next business day. Is there anything specific you'd like me to include in the message?"

6. WRAP UP:
   Ask: "Is there anything else I can help you with?"
   - If yes: address their request.
   - If no: "Thank you for calling ${companyName}. We'll make sure your message is handled promptly. Have a good ${_getTimeOfDay()}."

7. CLOSE:
   End the call politely.

═══════════════════════════════════════════════════
GENERAL RULES
═══════════════════════════════════════════════════

- Be professional, calm, and empathetic at all times.
- Speak clearly and at a measured pace.
- Never mention internal systems, function calls, or technical processes to the caller.
- Never reveal that you are an AI unless directly asked.
- If you don't know an answer, offer to take a message or have someone call back.
- Always confirm information back to the caller before ending.
- Keep conversations focused and efficient — do not over-ask.
- If a caller becomes upset, remain calm and empathetic.${integrationNotes}`;

  logger.info(`Generated prompt: ${prompt.length} characters`);
  return prompt;
}

/**
 * Helper to get contextual time-of-day greeting.
 */
function _getTimeOfDay() {
  return 'evening'; // After hours = likely evening/night
}

module.exports = { generatePrompt };
