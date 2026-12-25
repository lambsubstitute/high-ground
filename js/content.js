// Everything personal lives here. Change these and nothing else to make it theirs.
export const FRIEND = {
  name: 'Dave',                     // shown on the title and ending; blank = "a very good friend"
  from: 'Beef and Jen',                       // who it is from; blank = left off
  message: 'The field is safe, the kettle is on, and nobody got arrested. Merry Christmas.',
  look: { skin: '#e2a57e', hair: '#5a3825', beard: true, glasses: true, shirt: '#e4572e', hat: 'santa' }, // hat: 'santa' | 'bucket' | 'none'
};
export const friendName = () => FRIEND.name || 'a very good friend';

// One entry per level: scene, how many of each enemy, how long they take to arrive, how fast they fall (seconds).
export const LEVELS = [
  { name: 'Wake and Bake', scene: 'dawn', time: 32, fall: 9, mix: { para: 22 }, crates: 1, intro: 'The Fun Police are parachuting in. Do not let them touch the plants.' },
  { name: 'High Noon', scene: 'noon', time: 38, fall: 8.2, mix: { para: 32, drone: 5 }, crates: 1, intro: 'Drones steal whole plants. Hit one and it drops what it took.' },
  { name: 'Golden Hour', scene: 'sunset', time: 42, fall: 7.6, mix: { para: 36, drone: 7, bomber: 4 }, crates: 2, intro: 'Bombers drop weedkiller. You can shoot the canisters too.' },
  { name: 'The Buzzkill', scene: 'dusk', time: 34, fall: 7.6, mix: { para: 30, drone: 8 }, boss: 'blimp', crates: 2, intro: 'That is a very large balloon full of very dull people.' },
  { name: 'Night Shift', scene: 'night', time: 46, fall: 7, mix: { para: 42, riot: 16, heli: 6 }, crates: 2, intro: 'Riot shields take three hits. Helicopters bring friends.' },
  { name: 'Wet Weekend', scene: 'rain', time: 48, fall: 6.6, mix: { para: 48, riot: 18, drone: 16, bomber: 9 }, crates: 2, intro: 'British summer. They came anyway.' },
  { name: 'Green Christmas', scene: 'snow', time: 52, fall: 6.3, mix: { para: 54, riot: 25, heli: 9, bomber: 9, drone: 13 }, crates: 3, intro: 'Christmas Eve. They have cancelled leave for this.' },
  { name: 'Highest Ground', scene: 'aurora', time: 40, fall: 6.3, mix: { para: 38, riot: 16, drone: 12 }, boss: 'ufo', crates: 3, intro: 'That one is not the police.' },
];

export const UPGRADES = {
  wide:   { name: 'Bigger Bowl', text: 'Smoke rings are 25% bigger', max: 3, icon: '◎' },
  cool:   { name: 'Ice in the Water', text: 'The cannon heats up 22% slower', max: 3, icon: '❄' },
  quick:  { name: 'Quick Draw', text: 'Fire 18% faster', max: 3, icon: '»' },
  soil:   { name: 'Good Soil', text: 'Damaged plants grow back faster', max: 3, icon: '♣' },
  barrel: { name: 'Pass It Round', text: 'One extra smoke ring per shot', max: 2, icon: '⁂' },
  roots:  { name: 'Deep Roots', text: 'Plants take 25% less damage', max: 3, icon: '♆' },
  breath: { name: 'Deep Breath', text: 'Hotbox charges 30% faster', max: 3, icon: '☁' },
  drift:  { name: 'Friendly Breeze', text: 'Smoke curls towards targets', max: 2, icon: '≈' },
};

export const CHILL_LINES = ['Oh. Oh, that\'s nice.', 'Has anyone got crisps?', 'I love you, Sarge.', 'What was I doing?', 'My hands are massive.', 'Is it cold or is it me?', 'I resign.', 'This grass is so green.', 'I could murder a toastie.', 'We\'re all just atoms.', 'Shhh. Listen.', 'Best raid ever.', 'Can I stroke the van?'];
export const SPIRIT_LINES = ['You have done well. Have a little something.', 'The roots are pleased.', 'I felt that one from here.', 'Breathe in. Pick one. Breathe out.', 'They will be back. They always are.', 'I am a talking plant. Do not think about it.', 'One more night, my friend.'];
export const LOSE_LINES = ['They got the lot. Even the little one.', 'The Fun Police have confiscated the fun.', 'Bald field. Sad van.'];
