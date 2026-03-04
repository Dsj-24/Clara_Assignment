# Changelog: Guardian Alarm Systems
**Account ID:** guardian-alarm
**Updated:** 2026-03-04T18:09:39.423Z
**Version:** v1 → v2
**Source:** Onboarding call data merged into demo-derived configuration

---

## Summary
- **Total changes:** 5
- **Fields added:** 2
- **Fields updated:** 3

## Changes

### ✏️ Emergency Routing Rules
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
{
  "contacts": [
    {
      "name": "on-call tech",
      "phone": null,
      "role": "emergency technician",
      "priority": 1
    }
  ],
  "fallback": null
}
```
- **Current (v2):**
```json
{
  "contacts": [
    {
      "name": null,
      "phone": "800-555-0000",
      "role": null,
      "priority": 1
    }
  ],
  "fallback": null
}
```

### 🆕 Non Emergency Routing Rules
- **Action:** ADDED
- **Source:** onboarding
- **Current (v2):**
```json
{
  "action": "route during business hours only",
  "details": null
}
```

### 🆕 Office Hours Flow Summary
- **Action:** ADDED
- **Source:** onboarding
- **Current (v2):**
```json
"General service"
```

### ✏️ Questions Or Unknowns
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
[
  "non-emergency call handling",
  "call transfer specifics",
  "phone number for on-call tech"
]
```
- **Current (v2):**
```json
[
  "Business hours",
  "Timezone",
  "Services supported",
  "Emergency definition",
  "Contact name and role"
]
```

### ✏️ Notes
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
"Client uses a custom CRM, wants to differentiate between alarm monitoring calls and general service calls"
```
- **Current (v2):**
```json
"Limited information provided during onboarding call"
```
