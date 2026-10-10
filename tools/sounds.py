"""The site's sounds, built from the CC0 recordings downloaded into tools/.sounds-raw/ (git-ignored; the sources and
their pages are in main/sound/CREDITS.txt): each clip trimmed, levelled and written to main/sound/<name>_<n>.ogg (or
<name>.ogg for one), mono unless it's a loop that wants its width. A name with several clips is played as one of them
at random (sound.js).
    python tools/sounds.py            build them all
SOUNDS: name -> [(source under tools/.sounds-raw, start s, length s or None for all, gain dB)], with LOOPS kept stereo."""
import os, subprocess, sys

RAW = os.path.join(os.path.dirname(__file__), '.sounds-raw')
OUT = os.path.join(os.path.dirname(__file__), '..', 'main', 'sound')
K1, K2, K3, K4 = '01/Audio', '02/Audio', '03/Audio', '04/Audio'   # (Kenney's packs: impact, sci-fi, rpg, interface)
B = '09'   # (rubberduck's breaking and falling)

def series(fmt, ids, gain=0, start=0, dur=None):
    return [(fmt % i, start, dur, gain) for i in ids]

SOUNDS = {
    # the fight
    'rain': [('06/2.ogg', 0, None, -6)],
    'thunder': [('05/rain-thunder.ogg', 18.5, 9, 0)],
    'punch': series(K1 + '/impactPunch_medium_%03d.ogg', range(5)),
    'punch_heavy': series(K1 + '/impactPunch_heavy_%03d.ogg', range(5)),
    'kick': series(K1 + '/impactSoft_heavy_%03d.ogg', range(5), 2),
    'swing': series('07/swishes/swish-%d.wav', range(1, 14), -4),
    'block': series(K1 + '/impactSoft_medium_%03d.ogg', range(5)),
    'parry': series(K1 + '/impactWood_light_%03d.ogg', range(5)),
    'blocked': series(K1 + '/impactWood_medium_%03d.ogg', range(5), -3),
    'tick': series(K4 + '/tick_%03d.ogg', [2, 4], -14),
    'slow_in': [(K2 + '/lowFrequency_explosion_000.ogg', 0, None, -2)],
    'drone': [(K2 + '/spaceEngineLow_000.ogg', 0, None, -8)],
    'warble': [(K2 + '/forceField_000.ogg', 0, None, -10)],
    'deflect': series(K1 + '/impactMetal_heavy_%03d.ogg', range(5), -2),
    'guard_break': [(K2 + '/lowFrequency_explosion_001.ogg', 0, None, 0)],
    'shimmer': series(K1 + '/impactBell_heavy_%03d.ogg', range(3), -8),
    'fall': series(B + '/bfh1_falling_%02d.ogg', range(1, 8)),
    'masonry': series(B + '/bfh1_rock_breaking_%02d.ogg', range(1, 4)),
    'glass': series(B + '/bfh1_glass_breaking_%02d.ogg', range(1, 7)),
    'slime': series('14/slime_%02d.ogg', range(1, 7), -4),
    'splash': series('14/splash_%02d.ogg', range(1, 7), -10),
    'step': series(K1 + '/footstep_concrete_%03d.ogg', range(5), -10),
    'cloth': series(K3 + '/cloth%d.ogg', range(1, 5), -8),
    'burst': series(K2 + '/explosionCrunch_%03d.ogg', range(3)),
    'tear': [('13/sfx-cc0/handsaw-knife-scrape-01.wav', 0, None, 0), ('13/sfx-cc0/metal-fork-scrape-01.wav', 0, None, 0)],
    'clang': series('13/sfx-cc0/metal-hammer-hit-%02d.wav', [1, 2]),
    'wind': [('08/wind_woosh_loop.ogg', 0, None, -4)],
    'boom': series(K2 + '/lowFrequency_explosion_%03d.ogg', [0, 1], 2),
    # the siege
    'hum': [('12/sfx_19c.ogg', 0, 30, -6)],
    'swarm': [('12/sfx_19b.ogg', 0, 30, -8)],
    'engine': [(K2 + '/spaceEngineLarge_000.ogg', 0, None, -6)],
    'radio': series(K2 + '/computerNoise_%03d.ogg', range(4), -10),
    'quake': [('11/rumble.wav', 2, 10, 0)],
    'drill': [('12/sfx_11c.ogg', 0, None, -4)],
    'alarm': [('10/siren_0.mp3', 0, 6, -8)],
    'gun': series(K2 + '/laserSmall_%03d.ogg', range(5), -8),
    'hit_metal': series(K2 + '/impactMetal_%03d.ogg', range(5), -4),
    'explode': series(K2 + '/explosionCrunch_%03d.ogg', range(5), -2),
    'screech': [('12/sfx_01b.ogg', 0, None, -6), ('12/sfx_13a.ogg', 0, None, -6), ('12/sfx_13b.ogg', 0, None, -6)],
    'emp_ready': series(K4 + '/confirmation_%03d.ogg', [1], -6),
    'emp': series(K2 + '/forceField_%03d.ogg', [1, 2], 0),
    'clatter': series(B + '/bfh1_metal_falling_%02d.ogg', range(1, 6), -2),
    'warning': series(K4 + '/error_%03d.ogg', [3], -8),
    'win': series(K4 + '/confirmation_%03d.ogg', [3], -2),
}
LOOPS = {'rain', 'drone', 'warble', 'wind', 'hum', 'swarm', 'engine', 'drill', 'alarm'}

def build():
    os.makedirs(OUT, exist_ok=True)
    made = 0
    for name, clips in SOUNDS.items():
        for i, (src, start, dur, gain) in enumerate(clips):
            p = os.path.join(RAW, src)
            if not os.path.exists(p):
                print('missing', src); continue
            out = os.path.join(OUT, f'{name}_{i + 1}.ogg' if len(clips) > 1 else f'{name}.ogg')
            cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', str(start)] + (['-t', str(dur)] if dur else []) + ['-i', p,
                   '-af', f'loudnorm=I=-18:TP=-2,volume={gain}dB', '-ac', '2' if name in LOOPS else '1', '-ar', '44100', '-c:a', 'libvorbis', '-q:a', '3', out]
            subprocess.run(cmd, check=True); made += 1
    # the names and how many clips each, for sound.js
    import json
    json.dump({n: len(c) for n, c in SOUNDS.items()}, open(os.path.join(OUT, 'names.json'), 'w'), separators=(',', ':'))
    print('made', made)

if __name__ == '__main__':
    build()
