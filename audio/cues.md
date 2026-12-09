# Enschede Fireworks Disaster - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,343,028 samples = 69.646 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.9 LU, max momentary -8.9 LUFS, max short-term -12.0 LUFS
- Stems: voice -13.6 LUFS, music -24.0 LUFS, sfx -33.6 LUFS (voice gain +6.78 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 6.53 dB, active (>0.1 dB) on 18.88 % of samples, >0.5 dB on 9.80 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.2 LUFS
  Loudness range:
    LRA:         2.9 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.8 LUFS
    LRA high:  -12.9 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.86 | -12.3 | -22.0 | -35.9 | -21.8 | 9.5 | 8.1 | 3.0 |
| setting | 3.86-12.48 | -13.4 | -24.0 | -30.7 | -23.2 | 9.8 | 8.2 | 4.5 |
| action | 12.48-35.56 | -12.8 | -22.8 | -35.3 | -22.6 | 9.8 | 8.6 | 2.7 |
| burst (dropout) | 35.56-44.58 | -15.1 | -43.2 | -31.4 | -31.4 | 16.3 | 16.6 | 10.5 |
| return | 44.58-53.48 | -14.3 | -26.3 | -38.5 | -26.1 | 11.7 | 9.5 | 5.7 |
| bowl | 53.48-62.86 | -13.8 | -25.4 | -32.2 | -24.8 | 11.0 | 10.7 | 6.7 |
| consequence | 62.86-66.49 | -16.4 | -26.9 | -34.2 | -26.2 | 9.8 | 9.6 | 6.2 |
| callback | 66.49-69.65 | -16.2 | -27.8 | -36.2 | -27.2 | 10.9 | 13.4 | 5.3 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -11.3, setting -9.2, action -7.8, return -9.9, bowl -9.1, consequence -12.6, callback -14.6, dropout -7.8.

Rides (music only, dB): 3.30-3.90 s -3.0, 62.40-63.00 s -4.0, 68.50-69.10 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 3.0-3.95 under celebration into catastrophe |
| 3.93 | 118 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 8.16 | 245 | full band: theme A3-A4 (cymbal) under quiet Saturday Roombeek |
| 12.48 | 375 | action march: 177 tonnes, fire begins, containers, firefighters (theme, thinning) |
| 34.61 | 1038 | action: snare roll crescendo into the dead stop on the final explosion |
| 35.56 | 1067 | DEAD STOP on the final explosion - music silent through destroyed homes and the loss, memorial |
| 44.58 | 1337 | warm return: pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes over the chain-reaction analogy |
| 53.48 | 1604 | investigators/reforms: music-box theme over labels, storage rules and rebuilt Roombeek |
| 62.86 | 1886 | remembrance: soft march returns under annual memorial |
| 66.49 | 1995 | callback: fireworks belong in the sky, relaxed swung version, vibes, walking pizzicato bass, brushes |
| 68.75 | 2062 | final Bb chord on Roombeek is why, rings out to the end |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.6 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_farm (bed, integrated) | Roombeek street air: breeze, distant town murmur (hook-setting) | -29 | -29.0 | -42.6 | +0.00 |
| 2 | 3.294 | 98.8 | bell_knock | distant firework pop + soft thud on catastrophe (hook) | -8 | -14.0 | -27.6 | +0.00 |
| 3 | 3.864 | 115.9 | family_murmur | quiet Saturday street murmur in Roombeek | -10 | -16.0 | -29.7 | +0.00 |
| 4 | 15.289 | 458.7 | warning_clank | 177 tonnes: crate clank + rattle | -7 | -13.0 | -26.6 | +0.00 |
| 5 | 24.193 | 725.8 | doors_smash | flames reach containers: fire whoosh + timber tear (no voices) | -7 | -13.0 | -26.6 | +0.00 |
| 6 | 28.238 | 847.1 | fall_whistle | firefighters rush in: whoosh + latch clink, hose | -8 | -14.0 | -27.6 | +0.00 |
| 7 | 32.788 | 983.6 | house_wreck | depot exploded again: strain whoosh + soft thud (gentle, distant) | -5 | -11.0 | -24.6 | +0.00 |
| 8 | 35.565 | 1066.9 | amb_blast (bed, integrated) | low rumble bed (final explosion to loss, gentle, memorial) | -18 | -18.0 | -31.6 | +0.00 |
| 9 | 35.565 | 1066.9 | impact_boom | final explosion: soft distant thud, then quiet | -12 | -18.0 | -31.6 | +0.00 |
| 10 | 41.049 | 1231.5 | cat_bell | memorial bell on died (gentle, far) | -16 | -22.0 | -35.6 | +0.20 |
| 11 | 44.575 | 1337.2 | amb_farm2 (bed, integrated) | warm air returns (analogy, reforms, memorial) | -30 | -30.0 | -43.6 | +0.00 |
| 12 | 44.575 | 1337.2 | squeeze_creak | matchbox creak over the chain-reaction analogy | -9 | -15.0 | -28.6 | +0.00 |
| 13 | 49.874 | 1496.2 | hands_strain | chain reaction: soft whoosh + creak | -10 | -16.0 | -29.6 | +0.00 |
| 14 | 58.273 | 1748.2 | empty_pop | bunkers separated: gentle latch + relief | -9 | -15.0 | -28.6 | +0.00 |
| 15 | 58.273 | 1748.2 | empty_swell | warm swell as storage rules tighten | -10 | -16.0 | -29.6 | +0.00 |
| 16 | 58.273 | 1748.2 | exploded_hit | rebuilt Roombeek: clink + soft whoosh | -8 | -14.0 | -27.6 | +0.00 |
| 17 | 58.273 | 1748.2 | release_clank | storage tightened: chain tap + brass clink (bunker hardware) | -10 | -16.0 | -29.6 | +0.00 |
| 18 | 62.860 | 1885.8 | chickens_gone | quiet murmur at the annual remembrance | -13 | -19.0 | -32.9 | +0.00 |
| 19 | 62.860 | 1885.8 | survived_clank | remembrance: quiet brass clanks | -11 | -17.0 | -30.6 | +0.00 |
| 20 | 66.491 | 1994.7 | crater_steps | quiet steps at the memorial | -16 | -22.0 | -35.6 | +0.00 |
| 21 | 67.291 | 2018.7 | theatre_step | quiet step 2/3 toward the exit | -16 | -22.0 | -35.6 | +0.20 |
| 22 | 68.091 | 2042.7 | theatre_step | quiet step 3/3 toward the exit | -16 | -22.0 | -35.6 | +0.00 |
| 23 | 68.746 | 2062.4 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.6 | +0.30 |
