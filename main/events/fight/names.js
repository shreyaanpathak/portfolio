/* THE FIGHT, the moves by name, as the screen says the one you just did: the styles' own by their kung fu names
   (checklist section 3), the blocks by theirs (wing chun's pak sau and tan sau, the crane's wing, the mantis hook), the
   rest by what they are; each with its style, said apart (small, beside it). A mirror (_m) is named as its move.
     moveName(name, def) -> {name, style} | null   (null: not one to name, a step or a stance; style: '' for none) */
const STYLE = {wingchun:'wing chun', crane:'crane', tiger:'tiger', snake:'snake', dragon:'dragon', mantis:'mantis', eagle:'eagle claw',
  taichi:'tai chi', drunken:'drunken fist', monkey:'monkey'};
const NAMES = {
  // the styles' attacks
  wc_chain:'Chain punches', wc_paksau:'Pak sau strike', wc_heelkick:'Front heel kick', wc_lapsau:'Lap sau pull',
  crane_beak:'Crane’s beak', crane_wing:'Wing strike', crane_kick:'Crane kick',
  tiger_rake:'Tiger rake', tiger_double:'Double tiger claw', tiger_pounce:'Tiger pounce',
  snake_strike:'Snake strike', snake_coil:'Coiling arm', snake_sweep:'Snake sweep',
  dragon_palm:'Dragon palm', dragon_rise:'Rising dragon', dragon_tail:'Dragon’s tail',
  mantis_hooks:'Mantis hooks', mantis_stamp:'Mantis stamp', mantis_pull:'Hook and pull',
  eagle_talon:'Eagle’s talon', eagle_twist:'Wrist twist', eagle_lock:'Joint lock takedown',
  taichi_push:'Push hands', taichi_whip:'Single whip', taichi_throw:'Roll back and throw',
  drunk_cup:'Cup fist', drunk_shoulder:'Drunken shoulder', drunk_backfist:'Staggering backfist', drunk_fallkick:'Falling kick',
  monkey_flurry:'Monkey flurry', monkey_hop:'Hop round', monkey_knee:'Leaping knee', monkey_roll:'Roll and trip',
  // the blocks
  blk_slap:'Pak sau', blk_turn:'Tan sau', blk_low:'Gan sau', blk_wing:'Crane’s wing', blk_crane:'Crane stands on one leg',
  blk_claw:'Tiger catches', blk_snake:'Snake coils the arm', blk_dragon:'Dragon sweeps the clouds', blk_hook:'Mantis hook',
  blk_eagle:'Eagle’s grip', blk_taichi:'Roll back', blk_cup:'Cup of wine', blk_sway:'Drunken sway', blk_lean:'Leaning drunk',
  blk_drape:'Draped sleeve', blk_drunkfall:'The drunk falls', blk_duck:'Monkey ducks', blk_slaps:'Monkey slaps', blk_pluck:'Monkey plucks the peach',
  blk_cover:'Monkey hides', blk_hoproll:'Monkey rolls away', block_high:'High guard', block_low:'Low guard', parry_l:'Parry', parry_r:'Parry',
  // the rest
  jab:'Jab', cross:'Cross', hook_l:'Left hook', hook_r:'Right hook', uppercut:'Uppercut', palm:'Palm strike', heavy_hit:'Haymaker',
  elbow:'Elbow', knee:'Knee', kick_body:'Body kick', kick_front:'Front kick', kick_side:'Side kick', kick_back:'Back kick', kick_round:'Roundhouse',
  kick_spin_heel:'Spinning heel kick', kick_jump_spin:'Tornado kick', kick_jump_front:'Flying front kick', kick_axe:'Axe kick',
  kick_round_low:'Low roundhouse', teep:'Push kick', sweep:'Leg sweep', takedown:'Takedown', takedown_single:'Single leg takedown', hip_throw:'Hip throw',
  slam:'Slam'};

export function moveName(name, def){
  const n = String(name).replace(/_m$/, ''), d = def || {};
  if (!NAMES[n]) return null;
  return {name:NAMES[n], style:STYLE[d.style] || ''};
}
