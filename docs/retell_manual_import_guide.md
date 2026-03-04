# How to Import Agent Specs into Retell AI

This guide walks you through manually importing a generated Agent Spec JSON into the Retell AI platform.

## Prerequisites

1. Create a free Retell account at [https://www.retellai.com](https://www.retellai.com)
2. Have your generated `agent_spec.json` file ready (found in `outputs/accounts/<account_id>/v1/` or `v2/`)

## Step-by-Step Import

### Step 1: Log into Retell Dashboard

- Navigate to [https://dashboard.retellai.com](https://dashboard.retellai.com)
- Sign in with your account

### Step 2: Create a New Agent

- Click **"Create Agent"** in the top-right corner
- Select **"Create from Scratch"**
- Enter the agent name from your spec (e.g., "Clara - ABC Fire Protection")

### Step 3: Configure the Agent

#### System Prompt

1. Navigate to the **"Agent Prompt"** or **"System Prompt"** section
2. Copy the entire `system_prompt` field from your `agent_spec.json`
3. Paste it into the System Prompt field

#### Voice

1. Go to **Voice Settings**
2. Select a voice that matches the `voice_style` in the spec (professional, calm, empathetic)
3. Recommended: Choose a female US English voice for Clara

#### Key Variables

1. If Retell supports dynamic variables, add the following from `key_variables`:
   - `timezone`
   - `business_hours`
   - `address`
   - `emergency_routing`

### Step 4: Configure Call Transfer

1. Go to **Tools** or **Functions** section
2. Add a **"Transfer Call"** function
3. Configure transfer targets from `call_transfer_protocol.targets` in the spec
4. Set timeout to the value in `call_transfer_protocol.timeout_seconds`

### Step 5: Test the Agent

1. Use Retell's **"Test Call"** feature
2. Simulate both a business-hours and after-hours call
3. Verify the greeting, information collection, and transfer attempts work

### Step 6: Review and Deploy

1. Ensure all fields match your agent spec
2. Review the conversation flow
3. When satisfied, activate the agent

## Updating to v2

When updating from v1 to v2 after onboarding:

1. Open the existing agent in Retell
2. Replace the System Prompt with the v2 version from `outputs/accounts/<id>/v2/agent_spec.json`
3. Update any changed transfer targets or routing rules
4. Refer to `outputs/accounts/<id>/v2/changelog.md` for a summary of what changed

## Notes

- Retell's free tier may have limitations on the number of agents or API calls
- If Retell's free tier does not allow programmatic agent creation, this manual import is the recommended approach
- Keep your `agent_spec.json` files as the source of truth — they can always be re-imported
