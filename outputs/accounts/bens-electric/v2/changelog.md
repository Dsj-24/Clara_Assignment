# Changelog: Ben's Electric
**Account ID:** bens-electric
**Updated:** 2026-03-04T18:09:36.673Z
**Version:** v1 → v2
**Source:** Onboarding call data merged into demo-derived configuration

---

## Summary
- **Total changes:** 8
- **Fields added:** 2
- **Fields updated:** 6

## Changes

### ✏️ Business Hours
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
{
  "days": [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday"
  ],
  "start": "08:00",
  "end": "17:00",
  "timezone": "America/Chicago"
}
```
- **Current (v2):**
```json
{
  "days": [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday"
  ],
  "start": "07:00",
  "end": "16:00",
  "timezone": "America/Chicago"
}
```

### ✏️ Emergency Definition
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
[
  "power outage",
  "sparking wires",
  "burning smell",
  "something dangerous"
]
```
- **Current (v2):**
```json
[
  "sparking wires",
  "burning smells",
  "power outages",
  "flooded panel"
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
      "name": "on-call tech",
      "phone": null,
      "role": "on-call tech",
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
      "name": "Dave",
      "phone": "5550198822",
      "role": "dispatcher",
      "priority": 1
    }
  ],
  "fallback": "text Dave and inform customer that someone will be dispatched within 90 minutes"
}
```

### ✏️ Non Emergency Routing Rules
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
{
  "action": "take their info and call them back the next business day",
  "details": null
}
```
- **Current (v2):**
```json
{
  "action": "take name, number, and service needed, inform caller of next morning callback",
  "details": "office will call back by 9 AM the next morning to schedule"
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
  "failure_message": "we're dispatching someone regardless and they'll be there within 90 minutes"
}
```

### 🆕 Integration Constraints
- **Action:** ADDED
- **Source:** onboarding
- **Current (v2):**
```json
[
  "do not handle appliance repair jobs"
]
```

### ✏️ After Hours Flow Summary
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
"route emergency calls to on-call tech, non-emergency calls are handled the next business day"
```
- **Current (v2):**
```json
"take name, number, and service needed, inform caller of next morning callback"
```

### ✏️ Notes
- **Action:** UPDATED
- **Source:** onboarding
- **Previous (v1):**
```json
"multilingual support options are available, onboarding call will be scheduled to get all specifics dialed in"
```
- **Current (v2):**
```json
"updated business hours to 7 AM to 4 PM Central for summer"
```
