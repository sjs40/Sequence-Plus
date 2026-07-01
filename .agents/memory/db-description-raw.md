---
name: DB description column stores raw Statcast values
description: The pitches.description column has raw Statcast event strings, not friendly names. Use prior_pitch_description for normalized values.
---

## Rule
`pitches.description` = raw Statcast strings (`called_strike`, `swinging_strike`, `swinging_strike_blocked`, `foul`, `foul_tip`, `ball`, `hit_into_play`, `hit_by_pitch`, etc.)

`pitches.prior_pitch_description` = normalized friendly strings (`Called Strike`, `Swinging Strike`, `Foul`, `Ball`, `In Play`, `HBP`, `Other`)

## Why
The data pipeline calls `normalize_description()` into a temp column `description_norm`, uses it for prior pitch keys, then drops it. The original raw `description` from Statcast is what gets stored.

## How to apply
- Aggregation SQL on `description` must use raw Statcast values (e.g. `'swinging_strike'`, `'called_strike'`)
- For whiff%: `description IN ('swinging_strike', 'swinging_strike_blocked', 'missed_bunt', 'swinging_pitchout')`
- For swing contact: add `'foul', 'foul_tip', 'foul_bunt', 'bunt_foul_tip', 'hit_into_play'`
- For CSW%: add `'called_strike', 'automatic_strike'` to the whiff set
- Live game pitches (from MLB API mock) use normalized friendly names for display only
