# Changelog: Patriot Plumbing Co
**Account ID:** patriot-plumbing
**Updated:** 2026-03-04T18:09:40.883Z
**Version:** v1 → v2
**Source:** Onboarding call data merged into demo-derived configuration

---

## Summary
- **Total changes:** 6
- **Fields added:** 1
- **Fields updated:** 5

## Changes

### ✏️ Emergency Definition
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
[
  "burst pipe",
  "sewer backup"
]
```
- **Current (v2):**
```json
[
  "burst pipes",
  "sewer backups",
  "gas leaks",
  "no hot water if infant or elderly person in the house"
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
      "name": "Dave",
      "phone": null,
      "role": "Owner",
      "priority": 1
    },
    {
      "name": "Senior Tech",
      "phone": null,
      "role": "Senior Tech",
      "priority": 2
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
      "name": "Dave",
      "phone": "555-019-4455",
      "role": "owner",
      "priority": 1
    }
  ],
  "fallback": "instruct caller to shut off main water valve if leak, and Patriot Plumbing will call back in 5 minutes"
}
```

### ✏️ Non Emergency Routing Rules
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
{
  "action": "wait until morning",
  "details": null
}
```
- **Current (v2):**
```json
{
  "action": "take detailed message with name, phone, address, and issue",
  "details": "no transfers during business hours, just message taking for review in batches"
}
```

### ✏️ Integration Constraints
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
[
  "QuickBooks for invoicing",
  "shared Google Calendar for scheduling"
]
```
- **Current (v2):**
```json
[
  "do not service outside of Maricopa County"
]
```

### 🆕 Office Hours Flow Summary
- **Action:** ADDED
- **Source:** onboarding
- **Current (v2):**
```json
"AI takes detailed messages for lead collection, no transfers"
```

### ✏️ Notes
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
"current phone system is not working well, owner wants emergency calls to be handled promptly"
```
- **Current (v2):**
```json
"Patriot Plumbing has specific emergency triggers and routing rules, and does not service outside of Maricopa County"
```
