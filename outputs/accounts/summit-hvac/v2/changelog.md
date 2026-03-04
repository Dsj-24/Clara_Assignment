# Changelog: Summit HVAC Services
**Account ID:** summit-hvac
**Updated:** 2026-03-04T18:09:42.126Z
**Version:** v1 → v2
**Source:** Onboarding call data merged into demo-derived configuration

---

## Summary
- **Total changes:** 4
- **Fields added:** 1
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
      "name": "on-call technician",
      "phone": null,
      "role": "technician",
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
      "name": "on-call",
      "phone": "555-012-9988",
      "role": null,
      "priority": 1
    }
  ],
  "fallback": null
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
  "failure_message": "Apologize and promise immediate callback"
}
```

### ✏️ Questions Or Unknowns
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
[
  "on-call technician's phone number",
  "specific details on non-emergency call handling"
]
```
- **Current (v2):**
```json
[
  "Business hours",
  "Office address",
  "Services supported",
  "Emergency definition",
  "Non-emergency routing rules",
  "Call transfer rules",
  "Integration constraints"
]
```

### ✏️ Notes
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
"demo call, preliminary data, potential for further discussion during onboarding"
```
- **Current (v2):**
```json
"Limited information provided during onboarding call"
```
