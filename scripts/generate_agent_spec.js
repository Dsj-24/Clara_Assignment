/**
 * Clara AI Pipeline - Retell Agent Spec Generator
 * 
 * Builds a complete Retell agent configuration specification from
 * an Account Memo and generated system prompt.
 */

const { logger } = require('./config');
const { generatePrompt } = require('./generate_prompt');

/**
 * Generate a Retell Agent Spec from an Account Memo.
 * 
 * @param {Object} memo - Account Memo JSON
 * @param {string} [version='v1'] - Version tag
 * @returns {Object} Complete Retell Agent Spec
 */
function generateAgentSpec(memo, version = 'v1') {
  const companyName = memo.company_name || memo.account_id;
  logger.info(`Generating agent spec (${version}) for: ${companyName}`);

  // Generate the system prompt
  const systemPrompt = generatePrompt(memo);

  // Build transfer targets from routing rules
  const transferTargets = [];
  
  if (memo.emergency_routing_rules?.contacts?.length > 0) {
    for (const contact of memo.emergency_routing_rules.contacts) {
      transferTargets.push({
        name: contact.name || 'Emergency Contact',
        phone: contact.phone || null,
        condition: `Emergency - ${contact.role || 'on-call'}`,
      });
    }
  }

  // Build the spec
  const spec = {
    agent_name: `Clara - ${companyName}`,
    voice_style: 'professional, calm, empathetic',
    system_prompt: systemPrompt,
    key_variables: {
      timezone: memo.business_hours?.timezone || null,
      business_hours: memo.business_hours
        ? `${memo.business_hours.days?.join(', ') || 'Mon-Fri'} ${memo.business_hours.start || '8:00'}-${memo.business_hours.end || '17:00'}`
        : null,
      address: memo.office_address || null,
      emergency_routing: memo.emergency_routing_rules?.contacts?.length > 0
        ? memo.emergency_routing_rules.contacts.map(c => c.name || c.phone).join(' → ')
        : null,
    },
    tool_invocations: [
      'transfer_call',
      'end_call',
      'create_ticket',
      'send_notification',
    ],
    call_transfer_protocol: {
      enabled: true,
      targets: transferTargets,
      timeout_seconds: memo.call_transfer_rules?.timeout_seconds || 30,
    },
    fallback_protocol: {
      message: memo.call_transfer_rules?.failure_message
        || "I'm sorry, I wasn't able to connect you right now. Let me take your information and make sure someone gets back to you as soon as possible.",
      action: 'collect_info_and_assure_callback',
    },
    version: version,
    account_id: memo.account_id,
    generated_at: new Date().toISOString(),
  };

  logger.info(`Agent spec generated: ${spec.agent_name} (${version}), prompt length: ${systemPrompt.length} chars`);
  return spec;
}

module.exports = { generateAgentSpec };
