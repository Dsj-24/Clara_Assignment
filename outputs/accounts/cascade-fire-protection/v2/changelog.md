# Changelog: Cascade Fire Protection
**Account ID:** cascade-fire-protection
**Updated:** 2026-03-04T18:09:38.103Z
**Version:** v1 → v2
**Source:** Onboarding call data merged into demo-derived configuration

---

## Summary
- **Total changes:** 8
- **Fields added:** 2
- **Fields updated:** 6

## Changes

### ✏️ Emergency Definition
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
[
  "sprinkler leaks",
  "system malfunctions",
  "fire alarm activation"
]
```
- **Current (v2):**
```json
[
  "sprinkler leaks",
  "fire alarm activations"
]
```

### ✏️ Emergency Routing Rules
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
{
  "contacts": [
    {
      "name": "on-call dispatcher",
      "phone": null,
      "role": "dispatcher",
      "priority": 1
    }
  ],
  "fallback": null
}
```
- **Current (v2):**
```json
{
  "contacts": [],
  "fallback": "888-555-0124"
}
```

### ✏️ Non Emergency Routing Rules
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
{
  "action": "wait until the next day",
  "details": null
}
```
- **Current (v2):**
```json
{
  "action": "transfer to office manager",
  "details": "transfer to Jessica at 555-019-2041 during business hours, take message after hours"
}
```

### 🆕 Call Transfer Rules
- **Action:** ADDED
- **Source:** onboarding
- **Current (v2):**
```json
{
  "timeout_seconds": null,
  "retries": null,
  "failure_message": "We are paging the on-call technician right now"
}
```

### ✏️ Integration Constraints
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
[
  "ServiceTrade for job tracking and dispatching"
]
```
- **Current (v2):**
```json
[
  "require property address for non-emergency messages in ServiceTrade"
]
```

### ✏️ After Hours Flow Summary
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
"transfer emergency calls directly to on-call dispatcher"
```
- **Current (v2):**
```json
"take message and require property address"
```

### 🆕 Office Hours Flow Summary
- **Action:** ADDED
- **Source:** onboarding
- **Current (v2):**
```json
"transfer to Jessica at 555-019-2041"
```

### ✏️ Notes
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
"current answering service is not meeting their needs"
```
- **Current (v2):**
```json
"Clara will directly transfer emergency calls to the after-hours dispatch line"
```
