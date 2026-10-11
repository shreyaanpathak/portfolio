"""The site's sounds, built from the CC0 recordings downloaded into tools/.sounds-raw/ (git-ignored; the sources and
their pages are in main/sound/CREDITS.txt): each clip trimmed, levelled and written to main/sound/<name>_<n>.ogg (or
<name>.ogg for one), mono unless it's a loop that wants its width. A name with several clips is played as one of them
at random (sound.js).
    python tools/sounds.py            build them all
    python tools/sounds.py NAME ...   build only these (names.json is written whole either way)
SOUNDS: name -> [(source under tools/.sounds-raw, start s, length s or None for all, gain dB[, more ffmpeg filters])], with
LOOPS kept stereo."""
import os, subprocess, sys

RAW = os.path.join(os.path.dirname(__file__), '.sounds-raw')
OUT = os.path.join(os.path.dirname(__file__), '..', 'main', 'sound')
K1, K2, K3, K4 = '01/Audio', '02/Audio', '03/Audio', '04/Audio'   # (Kenney's packs: impact, sci-fi, rpg, interface)
B = '09'   # (rubberduck's breaking and falling)
PX = 'pixabay/'   # (the blows: Pixabay's)
DARK = '17/Dark_Rainy_Night(ambience).ogg'   # (kindland's stormy night: its thunder claps)
BSB = 'bsb/%04d.mp3'   # (BigSoundBank's, by number: their titles in CREDITS.txt)

def series(fmt, ids, gain=0, start=0, dur=None):
    return [(fmt % i, start, dur, gain) for i in ids]

SOUNDS = {
    # the fight
    'rain': [('06/2.ogg', 0, None, -6)],
    # the downpour over it in the film's heaviest parts (the heavy half of the recording), and the rain on the roof indoors
    'rain_heavy': [('15/light_rain_and_heavy_rain.mp3', 36, 40, -4)],
    'rain_roof': [('16/rain-gutter-loop_0.mp3', 0, 60, -4)],
    # thunder: claps cut from three recordings, one at random each strike
    'thunder': [('05/rain-thunder.ogg', 18.5, 9, 0)] + [(DARK, t, 7, 0) for t in (32, 89, 143, 200)] + [('18/sfx100v2_thunder_01.ogg', 0, None, 0)],
    # the blows (Pixabay's, under its Content License): yours landing, heavy ones, his landing on you, kicks; each a
    # mix of the five, trimmed to its one hit
    'punch': [(PX + 'universfield-classic-punch-impact-352711.mp3', .06, .5, 0), (PX + 'dragon-studio-hard-punch-sfx-515251.mp3', 0, 1.1, -1),
              (PX + 'khoamthanh-punch-knuckle-blunt-medium-503895.mp3', .11, .4, 0)],
    'punch_heavy': [(PX + 'universfield-power-punch-192118.mp3', .08, .5, 1), (PX + 'dragon-studio-hard-punch-sfx-515251.mp3', 0, 1.1, 1)],
    'hurt': [(PX + 'khoamthanh-punch-knuckle-blunt-medium-503895.mp3', .11, .45, 1), (PX + 'universfield-power-punch-192118.mp3', .08, .5, -1),
             (PX + 'universfield-classic-punch-impact-352711.mp3', .06, .5, -2)],
    'kick': [(PX + 'freesound_community-fist-punch-or-kick-7171.mp3', .24, .4, 0), (PX + 'khoamthanh-punch-knuckle-blunt-medium-503895.mp3', .11, .4, -1),
             (PX + 'universfield-power-punch-192118.mp3', .08, .45, -2)],
    'swing': series('07/swishes/swish-%d.wav', range(1, 14), -4),
    'block': series(K1 + '/impactSoft_medium_%03d.ogg', range(5)),
    'parry': series(K1 + '/impactWood_light_%03d.ogg', range(5)),
    'blocked': series(K1 + '/impactWood_medium_%03d.ogg', range(5), -3),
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
    # the site (main/shared/sfx.js): the Matrix layer under every page
    'hum_data': [(BSB % 125, 0, 10, -16)],
    'tick': series(K4 + '/tick_%03d.ogg', [1, 2, 4], -10),
    'glitch': series(K4 + '/glitch_%03d.ogg', range(1, 5), -12),
    'deja': [(BSB % 2617, 0, 2.5, -10)],
    'crack': series(K1 + '/impactGlass_light_%03d.ogg', range(5), -6),
    'rabbit': series(K1 + '/footstep_carpet_%03d.ogg', range(5), -12),
    # the phone, the console and the chart
    'ring': [(BSB % 253, 0, None, -8)],
    'pickup': [(K3 + '/metalLatch.ogg', 0, None, -6)],
    'hangup': [(BSB % 2645, 0, None, -10)],
    'key': series('cuts/key_%02d.wav', range(1, 9), -12),
    'crt_on': [(BSB % 2134, 0, None, -8)],
    'crt_off': series(BSB, range(1783, 1787), -6),
    'static': [(BSB % 310, 0, 2.5, -12), (BSB % 2512, 1, 2.5, -12)],
    'transmit': [(BSB % 589, .4, 1.6, -10)],
    'click': series(K4 + '/click_%03d.ogg', range(1, 6), -10),
    # the worlds' ambiences, each under its world (SKIN.ambience), and their entrances
    'amb_depth': [(BSB % 2135, 10, 30, -8)],
    'amb_fields': [(BSB % 150, 0, 26, -10)],
    'amb_lastcity': [('18/sfx100v2_loop_machine_02.ogg', 0, None, -12)],
    'amb_303': [(BSB % 2118, 0, 9.8, -14)],
    'amb_white': [(BSB % 1037, 10, 20, -30, 'highpass=f=4000,lowpass=f=9000')],   # (white noise filtered to a soft high hiss)
    'amb_mobil': [(BSB % 3032, 20, 30, -10)],
    'hatch': [(BSB % 2355, 0, None, -8)],
    'gate': [(BSB % 1125, 0, 8, -8)],
    'klaxon': [(BSB % 3411, 0, None, -12)],
    'drain': [(BSB % 1652, 0, None, -8)],
    # the Green Line trolley (mobil/trolley.js): through at speed; or braking in, its doors, its bell, pulling out
    'tram_pass': [(BSB % 3539, 9, 6.5, -4)],
    'tram_in': [(BSB % 3041, 18.5, 7, -4)],
    'tram_out': [(BSB % 3540, 1, 8, -4)],
    'doors_open': [(BSB % 336, .3, 2.3, -6)],
    'doors_close': [(BSB % 336, 2.6, 2, -6)],
    'tram_bell': [(BSB % 2153, 0, 1.6, -14)],
    # the mainframe (resume/mainframe.js)
    'part': series(K2 + '/doorOpen_%03d.ogg', range(3), -4),
    'charge': [(K2 + '/spaceEngineSmall_000.ogg', 0, None, -8)],
    'drop': series('cuts/drop_%02d.wav', range(1, 6), -10),
    'accept': series(K4 + '/confirmation_%03d.ogg', [2], -6),
    'refuse': series(K4 + '/error_%03d.ogg', [4], -6),
    'reading': [(BSB % 335, 0, 10, -12)],
    # the fight's and the siege's extras: the rain on your coat, the burn, the crater's pipes, a Sentinel cutting in
    'coat_rain': [(BSB % 1292, 10, 30, -10)],
    'fire': [(BSB % 31, 5, 30, -6)],
    'sparks': [(BSB % 134, s, d, -8) for s, d in ((.3, 1.2), (1.8, .9), (4.3, 2.4), (8, 2.4), (16.8, 1.3), (18.2, 1.8))],
    'hiss': [(BSB % 227, 0, None, -10)],
    'weld': [(BSB % 952, 2.2, 7, -10)],
}
LOOPS = {'rain', 'rain_heavy', 'rain_roof', 'drone', 'warble', 'wind', 'hum', 'swarm', 'engine', 'drill', 'alarm', 'hum_data', 'reading',
         'amb_depth', 'amb_fields', 'amb_lastcity', 'amb_303', 'amb_white', 'amb_mobil', 'coat_rain', 'fire', 'weld'}
SEAM = .06   # (s: a cut loop's ends faded in and out, so its seam doesn't click; a cut clip's end faded out over TAIL)
TAIL = .4

# made rather than recorded: name -> [ffmpeg aevalsrc expression of t (seconds), its length (s)]; the heartbeat a low lub
# and a softer dub, the beat's own sound (the fight plays it on every beat)
SYNTH = {'heartbeat': ["0.95*sin(2*PI*52*t)*exp(-t*26)*lt(t,0.14)+0.7*sin(2*PI*44*(t-0.16))*exp(-(t-0.16)*30)*gte(t,0.16)+0.12*sin(2*PI*110*t)*exp(-t*60)", .34]}

# the fades a cut clip gets at its ends: a loop, both (short); anything else cut short, its tail
def ends(name, dur):
    if not dur: return ''
    if name in LOOPS: return f',afade=t=in:d={SEAM},afade=t=out:st={dur - SEAM}:d={SEAM}'
    return f',afade=t=out:st={dur - TAIL}:d={TAIL}'

def build(only=None):
    os.makedirs(OUT, exist_ok=True)
    made = 0
    for name, (expr, dur) in SYNTH.items():
        if only and name not in only: continue
        out = os.path.join(OUT, f'{name}.ogg')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f"aevalsrc='{expr}':s=44100:d={dur}", '-af', 'loudnorm=I=-18:TP=-2,afade=t=out:st=%.2f:d=0.04' % (dur - .04),
                        '-ac', '1', '-c:a', 'libvorbis', '-q:a', '3', out], check=True); made += 1
    for name, clips in SOUNDS.items():
        if only and name not in only: continue
        for i, (src, start, dur, gain, *more) in enumerate(clips):
            p = os.path.join(RAW, src)
            if not os.path.exists(p):
                print('missing', src); continue
            out = os.path.join(OUT, f'{name}_{i + 1}.ogg' if len(clips) > 1 else f'{name}.ogg')
            cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', str(start)] + (['-t', str(dur)] if dur else []) + ['-i', p,
                   '-af', ''.join(f'{f},' for f in more) + f'loudnorm=I=-18:TP=-2,volume={gain}dB' + ends(name, dur), '-ac', '2' if name in LOOPS else '1', '-ar', '44100', '-c:a', 'libvorbis', '-q:a', '3', out]
            subprocess.run(cmd, check=True); made += 1
    # the names and how many clips each, for sound.js
    import json
    json.dump({**{n: len(c) for n, c in SOUNDS.items()}, **{n: 1 for n in SYNTH}}, open(os.path.join(OUT, 'names.json'), 'w'), separators=(',', ':'))
    print('made', made)

if __name__ == '__main__':
    build(set(sys.argv[1:]) or None)
