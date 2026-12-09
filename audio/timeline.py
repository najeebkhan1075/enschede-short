# Enschede Fireworks Disaster picture/sound timeline. DUR is the
# measured voice.wav duration; beats anchored to words/sentences.
import json, os, wave
FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")
def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()
DUR = _voice_dur()                       # 69.646 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS
WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
def word_start(word, occurrence=0):
    return float([w for w in WORDS if w["word"] == word][occurrence]["start"])
def word_end(word, occurrence=0):
    return float([w for w in WORDS if w["word"] == word][occurrence]["end"])
# sentence starts (exact, from sentences.json)
SENT = {0: 0.0, 1: 3.864, 2: 8.322, 3: 11.488, 4: 12.484, 5: 15.289, 6: 19.437, 7: 22.06, 8: 24.193, 9: 28.238, 10: 31.12, 11: 35.035, 12: 37.168, 13: 40.154, 14: 42.597, 15: 44.575, 16: 47.224, 17: 49.874, 18: 53.479, 19: 58.273, 20: 62.86, 21: 66.491, 22: 68.573}
# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1]                       # setting: Enschede, 13 May 2000
SETTING_END = SENT[4]                    # only depot in a residential area
HOOP = SENT[4]
SLIP = SENT[5]                           # inside: 177 tonnes
BURST = SENT[19]                         # reforms / rebuilt Roombeek
BURST_SENT = SENT[19]
BLAST = SENT[19]
WALL = 32.788                            # depot exploded again and again
GALLONS = SENT[8]                        # flames reached containers
WAVE = SENT[9]                           # firefighters rushed in
TEA = 41.049                             # died (memorial bell, gentle)
WAKE = SENT[20]                          # every year, Enschede remembers
SNAP = 35.565                            # final explosion
DIED2 = SENT[20]
LUCKILY = SENT[9]
UNLUCKY = SENT[10]
VAT = SENT[15]                           # chain-reaction analogy
HOOPS = SENT[15]
STRAIN = SENT[17]                        # chain reaction / labels
BALLOON = SENT[19]                       # reforms (warm swell)
POP = SENT[19]
AFTER = SENT[20]                         # annual remembrance
CENTURY = SENT[21]
THEATRE = SENT[21]                       # fireworks belong in the sky
STILL = SENT[21]
END = DUR
# music dropout: silent from the final explosion through destroyed
# homes and the plainly stated loss, returning at the analogy.
QUAKE = 35.565                           # "explosion" — dead stop, memorial silence
DROPOUT_START = QUAKE
RETURN = SENT[15]                        # analogy: warm return
CRASH = SNAP
BOWL_ANALOGY = SENT[18]                  # investigators
LAKE = SENT[21]                          # fireworks belong in the sky
SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]
def words(path):
    return json.load(open(path, encoding="utf-8"))
