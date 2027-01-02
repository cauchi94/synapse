"""Records every fixed call in one natural voice and packs them into voice/calls.bin, which js/voice.js plays.
Run it after adding words the app says (the tests name any that are missing), then run npm run stamp:

  pip install kokoro-onnx numpy
  python3 tools/make-voice.py kokoro-v1.0.onnx voices-v1.0.bin [voice] [--add]

--add records only what is missing and keeps the rest; without it, everything is recorded again (about 4 minutes).

Both model files: github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 (Kokoro-82M, Apache 2.0, by hexgrad).
Voices: af_heart (used now), bf_emma, am_michael, bm_george and others.

The file: 4 bytes with the length of the list, the list as JSON {words: [first byte, samples, first step]}, then the sound,
24 kHz mono, ADPCM with 5 bits a sample (the IMA step table), low bits first. Our own small format, because phones add a different bit of silence
in front of an MP3 and a call has to start on time."""
import json, re, struct, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

SR = 24000
COLOURS = 'Red Orange Yellow Green Blue Purple Pink White Black'.split()
MORE_COLOURS = 'Grey Gray Brown Teal Turquoise Cyan Lime Gold Silver Navy Violet Magenta'.split()  # names people give their own cones
DIRS = ['Up', 'Right', 'Down', 'Left', 'Up right', 'Down right', 'Down left', 'Up left']
MOVES = ['sprint', 'shuffle', 'backpedal', 'hop', 'touch the floor']
EXERCISES = ['Burpee', 'Burpees', 'Squat', 'Squats', 'High knees', 'Push-ups', 'Lunges', 'Plank', 'Sit-ups', 'Pull-ups', 'Jumping jacks', 'Mountain climbers', 'Skipping',
             'Jump rope', 'Jump squats', 'Side plank', 'Crunches', 'Dips', 'Rows', 'Deadlifts', 'Kettlebell swings', 'Box jumps', 'Wall sit', 'Sprint', 'Run', 'Walk', 'Jog', 'Bike', 'Stretch', 'Work']
DRILLS = ['Colours', 'Arrows', 'First step', 'Move calls', 'Work then react', 'Change of mind', 'Hands and feet', 'Odd even', 'Odd or even', 'High low', 'Vowels', 'Four cones', 'Maths', 'Hold',
          'Misleading words', 'Opposite', 'Edge colours', 'Edge arrows', 'Two back', 'Mixed cues', 'Follow the rule', 'Opposite vowels', 'Edge', 'Mixed', 'with hold', 'Remember three', 'All at once',
          'Reaction', 'Decision', 'Left or right', 'Step and hold', 'Seated march']
SAYS = ['Go', 'Stop', 'Done', 'then react', 'Rest', 'Next', 'First', 'Warm up', 'Cool down', 'Half way', 'Switch', 'Switch, Colour', 'Switch, Arrow', 'Rule, Colour', 'Rule, Arrow', 'reps']
# steady drills speak slower: these are kept apart with a ~ in front
SLOW = COLOURS + MORE_COLOURS + ['Left', 'Right', 'Hold', 'Stop', 'And down', 'Foot back', 'Step back', 'Well done', 'Rest', 'Ten seconds', 'Sit tall, feet flat', 'Both hands on the worktop']

words = (COLOURS + MORE_COLOURS + DIRS + [f'{c}, {m}' for c in COLOURS + DIRS for m in MOVES] + [m.capitalize() for m in MOVES] + EXERCISES + DRILLS + SAYS
         + [f'{h} hand, {f} foot' for h in ('left', 'right') for f in ('left', 'right')]
         + [str(n) for n in range(1, 101)] + list('ABCDEFGHIJKLMNOPQRSTUVWXYZ') + [f'{a} plus {b}' for a in range(1, 10) for b in range(1, 10)]
         + ['1 rep'] + [f'{n} reps' for n in [*range(2, 13), 15, 20, 25, 30, 40, 50]] + [f'Exercise {n}' for n in range(2, 13)])

key = lambda t: ' '.join(re.sub(r'[^a-z0-9]+', ' ', t.lower()).split())  # the same as vkey in js/voice.js

STEPS = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963,
         1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767]
MOVE = [-1] * 8 + [1, 2, 4, 6, 8, 10, 13, 16]


def trim(a):
    """no silence in front, so the call starts with the cue"""
    n = SR // 200
    e = np.array([np.sqrt(np.mean(a[i:i + n] ** 2)) for i in range(0, len(a) - n, n)])
    on = np.where(e > max(e.max() * .02, 1e-4))[0]
    a = a[max(0, on[0] * n - SR * 8 // 1000):(on[-1] + 1) * n + SR // 20].copy()
    a[:96] *= np.linspace(0, 1, 96)
    a[-720:] *= np.linspace(1, 0, 720)
    return a


def level(a):
    """every call equally loud, whatever its length"""
    n = SR // 50
    e = np.sort([np.mean(a[i:i + n] ** 2) for i in range(0, len(a) - n, n)])
    a = a * (.11 / np.sqrt(np.mean(e[len(e) // 2:])))
    p = abs(a).max()
    return a if p < .95 else np.tanh(a / p * 1.3) / np.tanh(1.3) * .95


def pack(a, i0=0):
    x = np.clip(a * 32767, -32768, 32767).astype(int).tolist()
    p, i, out, err = 0, i0, [], 0
    for s in x:
        st, d = STEPS[i], s - p
        c = 16 if d < 0 else 0
        d, q, t = abs(d), st >> 4, st
        for b in (8, 4, 2, 1):
            if d >= t:
                c |= b; d -= t; q += t
            t >>= 1
        p = max(-32768, min(32767, p - q if c & 16 else p + q))
        i = max(0, min(88, i + MOVE[c & 15]))
        err += (s - p) ** 2
        out.append(c)
    bits = np.array([[c >> b & 1 for b in range(5)] for c in out], np.uint8).ravel()
    return np.packbits(bits, bitorder='little').tobytes(), len(x), err / max(1, sum(s * s for s in x))


def best(a):
    return min(((*pack(a, i), i) for i in (0, 16, 30)), key=lambda r: r[2])


def main():
    from kokoro_onnx import Kokoro
    args = [a for a in sys.argv[1:] if a != '--add']
    model, voices, voice = args[0], args[1], (args[2:] or ['af_heart'])[0]
    out, kept = Path(__file__).parent.parent / 'voice' / 'calls.bin', {}
    k, lang, jobs = Kokoro(model, voices), 'en-gb' if voice[0] == 'b' else 'en-us', {}
    for t in words:
        jobs.setdefault(key(t), (t, 1.1))
    for t in SLOW:
        jobs['~' + key(t)] = (t, .9)
    if '--add' in sys.argv:
        b = out.read_bytes()
        at = 4 + struct.unpack('<I', b[:4])[0]
        kept = {n: (b[at + o:at + o + (c * 5 + 7) // 8], c, i) for n, (o, c, i) in json.loads(b[4:at]).items() if n in jobs}
    sound = {n: level(trim(np.squeeze(k.create(t + '.', voice=voice, speed=s, lang=lang)[0]))) for n, (t, s) in jobs.items() if n not in kept}
    with ProcessPoolExecutor() as ex:
        packed = list(ex.map(best, sound.values(), chunksize=8))
    index, data = {}, b''
    new = {n: (b, count, i) for n, (b, count, _, i) in zip(sound, packed)}
    for n in jobs:
        b, count, i = kept.get(n) or new[n]
        index[n] = [len(data), count, i]
        data += b
    head = json.dumps(index, separators=(',', ':')).encode()
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(struct.pack('<I', len(head)) + head + data)
    print(f'{len(index)} calls, {len(new)} of them new, {sum(v[1] for v in index.values()) / SR:.0f} s, {out.stat().st_size / 1e6:.2f} MB')
    if new:
        db = [-10 * np.log10(r[2]) for r in packed]
        print(f'signal to noise {min(db):.0f} dB at worst, {np.median(db):.0f} dB typical; longest', max((len(a) / SR, n) for n, a in sound.items()))


if __name__ == '__main__':
    main()
