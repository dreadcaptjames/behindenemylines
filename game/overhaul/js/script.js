'use strict';
// The script: every scene, radio exchange and record in the game.
//
// Voices, for anyone writing more of it:
//   Helldiver        says little. Starts on borrowed slogans and ends on their own words.
//   Captain Rourke   a tired officer who hides behind procedure, then uses it as a weapon.
//   Mission Control  always courteous, always "please". It is the voice on the evacuation trains.
//   Ilse Marren      a furnace hand. Blunt, funny, and naming things out loud so as not to lose them.
//   Dr. Oda Fenn     speaks in the passive voice until she cannot any more.
//   Mara Sol         teaches eight-year-olds. Jokes when frightened.
//   Nell Marren      counts things. Checks.

Object.assign(LOGS, {
  l1: ['COLONY BLACK BOX 01', 'Kitchen channel, Block C. "One bag each, they say. Ilse says bring the good knife anyway." Eleven seconds of laughter. End of recording.'],
  l2: ['FOUNDRY SHIFT LOG', 'New moulds came down today, no drawings with them. Ilse put one on the bench and laid her own hand in it. It fitted.'],
  l3: ['MAINTENANCE DIRECTIVE 03', 'The arc cutter has been moved to the lower works. Staff kept using it on the archive door. Staff are reminded there is nothing behind the archive door.'],
  l4: ['DELTA-9 FAULT REPORT', 'Relay cut from the inside at 04:17. Engineer: T. Reyk. Under "cause of fault" he has written: IT WAS TALKING TO THEM.'],
  l5: ['EMERGENCY BROADCAST 07', 'All evacuation shuttles recalled. Passengers will continue by rail. Passengers will be told this is an upgrade.'],
  l6: ['UNSENT MESSAGE', 'To whoever they send. They will ask you to mend the relay. You will be good at it. Please be bad at it, just this once. M. Sol, Class Three.'],
  b1: ['PROJECT SILENCE // SUMMARY', 'Soldiers who do not tire, doubt or write home. Fit recovered Automaton parts throughout. Anyone who destroys one should feel they did the right thing.'],
  b2: ['CONTAINMENT NOTES', 'Day nine is the last day they use their names. Staff have begun staying late on day eight. This should be discouraged. O. Fenn.'],
  b3: ['REACTOR AUDIT 06', 'Output raised again, to carry the voice deeper. Query from night shift: if they are volunteers, why do the doors lock on this side? Query closed.'],
  b4: ['SCRATCHED INTO THE PLATFORM', 'T. REYK WAS HERE, ON THE WAY UP. IF THE QUIET LASTS, TELL MARA IT WAS WORTH THE CLIMB.'],
  c1: ['CARGO MANIFEST 09', 'Car one, 212 persons. Car two, 198. Car three, 205 and a dog. Somebody in loading has written down the dog. Button. It is the only name on the sheet.'],
  c2: ['NOTE TAPED TO A VALVE', 'We are going to flood the hall. If this is the wrong valve, I am sorry. If it is the right valve, it was the children\'s idea. M. Sol.'],
  c3: ['CONVERSION SCHEDULE', 'Play the recordings at walking pace. They board faster for the slow version. Credit to Control, who insists on doing every take in person.'],
  c4: ['CENSORED TRANSMISSION 13', 'To the commanding officer: the shelter is to remain sealed. The people inside are not in danger. They are witnesses.'],
  c5: ['CLASS THREE, SPELLING', 'Today\'s words: rescue, engine, patience. Nell M. got all three. She asked when we get to the word after patience.']
});

// A scene is a list of lines. { ask } offers a reply, { when } includes lines only if they apply.
const SCENES = {
  lift: { act: 1, when: (p, F) => F.warden && p.x > 249 * T && p.y > 40 * T, at: [253, 42], lines: [
    [...HD, 'The lift keeps a count. Two thousand, one hundred and fourteen down.'],
    [...CAP, 'And up?'],
    [...HD, 'It has a column for up. Nobody ever used it.'],
    [...CAP, 'I signed for those people. The report had a photograph. Families on a shuttle ramp, waving.'],
    [...HD, 'Did you count them?'],
    [...CAP, 'No. No, I did not count them.'],
    [...CTL, 'Helldiver, your task is complete and your shuttle is on its way. Please step back from the lift. You are in good hands.'],
    { ask: [
      { say: 'What is at the bottom, Control?', lines: [[...HD, 'What is at the bottom, Control?'], [...CTL, 'Storage.'], [...HD, 'For two thousand people?'], [...CTL, 'For two thousand people.']] },
      { say: 'Say nothing. Press the button.', lines: [[...CTL, 'Helldiver? Please respond. Helldiver.'], [...CAP, 'Their radio seems to be failing, Control. It is a shame. They were very reliable up to now.']] }] },
    [...HD, 'Captain. If I lose your signal down there.'],
    [...CAP, 'Then I will come down and shout. Go on.']] },

  cells: { act: 2, when: (p, F) => F.ev_cells && p.x > 90 * T && p.x < 126 * T && p.y < 24 * T, at: [101, 19], by: 'ilse', gap: 44, lines: [
    [...ILSE, 'Do not shoot. I am nearly sure I am me.'],
    [...HD, 'You can talk. The others could not talk.'],
    [...ILSE, 'The others stopped practising. You have to keep saying things. Ladle. Tap hole. Slag. Tuesday.'],
    [...ILSE, 'We had eleven good days. It was quiet, and people started to remember what their hands were for. Then the voice came back on.'],
    { ask: [
      { say: 'That was me. I mended the relay.', flag: 'told', lines: [[...HD, 'That was me. I mended the relay.'], [...ILSE, 'You did.'], [...ILSE, 'Did they say please?'], [...HD, 'They said thank you.'], [...ILSE, 'They always do.']] },
      { say: 'Do you know who switched it on?', flag: 'hid', lines: [[...HD, 'Do you know who switched it on?'], [...ILSE, 'Some soldier, I suppose. Somebody who was told it mattered.'], [...ILSE, 'I hope nobody ever tells them. It would be a hard thing to carry about.'], [...HD, 'Yes. It would.']] }] },
    [...HD, 'Who put you in here?'],
    [...ILSE, 'People with clipboards. Ours. They apologised about the wait. They gave my girl a biscuit.'],
    [...ILSE, 'They do the arm first. It is off one of the machines, the arm. That way, when you find us, you see a machine. It is easier to shoot. I watched you. It is easier, isn\'t it?'],
    [...HD, 'I did not know.'],
    [...ILSE, 'No. Nobody is asking you to have known. I am asking you to listen, because I have got about a minute.'],
    [...ILSE, 'Ilse Marren. Second shift, number four furnace. Say it back.'],
    [...HD, 'Ilse Marren. Second shift, number four furnace.'],
    [...ILSE, 'Good. I have a daughter. Nell. She is eight and she counts trains. She got to the shelter, I saw her go. She will ask how many you saw. Do not guess. She checks.'],
    [...CAP, 'Control, this is Rourke. I am listening to one of your Automatons talk about her daughter. Explain that to me.'],
    [...CTL, 'They are volunteers, Captain.'],
    [...ILSE, 'That is it. That is the voice. Turn it off. Turn it off, that is the one that says sit down.'],
    [...HD, 'That is Mission Control.'],
    [...ILSE, 'It is nice, isn\'t it? It is such a nice voice. Ladle. Tap hole. Sl... it was hot, the... it was...'],
    [...HD, 'Ilse.'],
    [...ILSE, 'Please remain seated. You are being taken to safety.'],
    [...HD, 'Ilse Marren. Second shift. Number four furnace.']] },

  doctor: { act: 2, when: (p, F) => !F.pb && p.x > 136.5 * T && p.x < 149 * T && p.y > 35 * T && p.y < 39 * T, at: [141, 34], by: 'doctor', gap: 58, lines: [
    [...DOC, 'Please do not break the glass. It is the only thing in this wing that still works, and it locks from my side.'],
    [...HD, 'You are not a prisoner.'],
    [...DOC, 'No. I was a physician. Then I was a consultant. There was no particular day.'],
    [...DOC, 'You will want to know whether they feel it. The answer that was reported was no.'],
    { ask: [
      { say: 'What is the true answer?', lines: [[...HD, 'What is the true answer?'], [...DOC, 'For nine days, yes. On the tenth they say they feel nothing. They all say it in the same words, at the same moment.'], [...DOC, 'I used to go home after that. I had a garden.']] },
      { say: 'I met Ilse Marren.', lines: [[...HD, 'I met Ilse Marren.'], [...DOC, 'Eighty-eight. She used to correct my spelling of the furnace parts.'], [...HD, 'Her name is Ilse.'], [...DOC, 'Yes. We were advised against names. I can see now that the advice was for us.']] }] },
    [...DOC, 'It was going to end the war, you understand. Nobody\'s child would ever have to be sent again. That is what was said.'],
    [...DOC, 'I was so tired, and it was such a good sentence.'],
    [...HD, 'Can it be undone?'],
    [...DOC, 'No. It can be made quieter. The relay carries the voice, but the reactor is what makes it loud. Stop the reactor and some of them may hear themselves think.'],
    [...DOC, 'The reactor doors need this junction, and the junction needs a hand on my side of the glass. I have kept it switched off for eleven days.'],
    [...DOC, 'It is the one brave thing I have done, and it was mostly sitting down.'],
    [...HD, 'Then stand up.'],
    [...DOC, 'Yes. All right.'],
    [...DOC, 'There is a teacher in the shelter. Mara. Tell her I kept the register. Every name that came through here, not the numbers. I am putting it in your suit now.'],
    [...HD, 'You could tell her yourself.'],
    [...DOC, 'I do not think she would like me to. Go on. Alpha and Beta, and then down.']] },

  booth: { act: 3, when: p => p.x > 218.5 * T && p.x < 226 * T && p.y > 47 * T, at: [222, 48], lines: [
    [...HD, 'A chair. A microphone. A script with the word "safety" underlined.'],
    ['speaker', 'EVACUATION SERVICE // TAKE 31', 'Welcome aboard. Please remain seated. You are being taken to safety.'],
    ['speaker', 'EVACUATION SERVICE // TAKE 32', 'Welcome aboard. Please remain... no. Warmer. They can tell. How many cars are left? Then we will go again.'],
    [...HD, 'She knew you. Ilse. She heard you on my radio, and she knew you.'],
    [...CTL, 'Most of them find it a comfort.'],
    [...HD, 'You did the voice yourself.'],
    [...CTL, 'One does not ask somebody else to do a thing like that.'],
    { ask: [
      { say: 'Why?', lines: [[...HD, 'Why?'], [...CTL, 'Because we are losing. Forty thousand a week, and every one of them believed in it. I wanted to see what could be done with people who did not have to.']] },
      { say: 'There were children on those trains.', lines: [[...HD, 'There were children on those trains.'], [...CTL, 'There were. That is why I read it slowly.']] }] },
    [...CTL, 'The machines only came here for their dead. We had been using the parts. It was a gift, really. Nobody looks closely at a colony the enemy is already burning.'],
    { when: F => F.hid, lines: [[...CTL, 'You never told her, did you? The one in the cells. You let her go on hoping it was somebody else. I thought that was kind.']] },
    { when: F => F.told, lines: [[...CTL, 'You told her it was you. In the cells. I thought that was brave. It made no difference, but it was brave.']] },
    [...CTL, 'Nine more colonies are ready, and the relay is carrying, because I was sent one good soldier who does as they are asked.'],
    [...HD, 'I did as I was asked.'],
    [...CTL, 'You did. Thank you.'],
    [...CAP, 'Control, this is Rourke. You have been on the open deck channel for four minutes. I have six hundred crew up here, and not one of them has said a word.'],
    [...CTL, 'Then please ask them to remain seated.'],
    [...CTL, 'The Overseer will be at the shelter by now. You are in good hands, Helldiver.']] },

  end: { act: 3, at: [316, 49], stand: 310, gap: 20, lines: [
    [...MARA, 'Fourteen of us. I did the register this morning. I do it every morning, even now that it is short.'],
    [...NELL, 'How many trains did you see?'],
    [...HD, 'One. It was the last one.'],
    [...NELL, 'One is right. I only heard one. Was my mum on it? She pours steel.'],
    { ask: [
      { say: 'She asked me to find you.', lines: [[...HD, 'She asked me to find you. Ilse Marren. Second shift, number four furnace.'], [...NELL, 'She told you the furnace.'], [...NELL, 'She only tells people the furnace if she likes them.']] },
      { say: 'She is not coming, Nell.', lines: [[...HD, 'She is not coming, Nell. She knew that. She had one minute left, and she used it to tell me about you.'], [...NELL, 'Did she say I check?'], [...HD, 'She said you check.']] }] },
    [...HD, 'Dr. Fenn sent you something. She kept the register. All of them.'],
    [...MARA, 'Did she. Well. That is... give me a moment. That is very good handwriting.'],
    [...MARA, 'The transmitter works. It reaches everything the relay does. I have had it ready for a week, and I did not know what to say. I teach spelling.'],
    ['helldiver', 'HELLDIVER // ALL SHIPS, ALL CHANNELS', 'They give you a speech for this. It is on a card. I am not going to read it.'],
    ['helldiver', 'HELLDIVER // ALL SHIPS, ALL CHANNELS', 'I am on Delta-9. These people were not evacuated. We took them. Somebody switched it off, and I switched it back on, because I was asked nicely.'],
    ['helldiver', 'HELLDIVER // ALL SHIPS, ALL CHANNELS', 'I have their names here. I am going to read them out. It will take a while. Please do not remain seated.'],
    [...CTL, 'Captain Rourke, you will fire on that shelter. Captain. That is an... Captain, please.'],
    [...CAP, 'No, I do not believe I will. All ships, this is Judgment of Dawn. We are going to be quiet now, and listen to the names. You are welcome to join us.'],
    ['helldiver', 'HELLDIVER // ALL SHIPS, ALL CHANNELS', 'Aaltonen, Pia. Abara, Chidi. Abbott, Rosalind. Abbott, Samuel.'],
    [...CAP, 'Every ship in the sector has gone silent, Helldiver. Not one of them has signed off.'],
    [...NELL, 'Miss Sol? There are engines. Two. No, wait. Three.'],
    [...MARA, 'Three. All right, Class Three. Coats on.']],
    world(g, t) { if (!/ALL SHIPS/.test(Scene.lines[Scene.i]?.[1] || '') && !Scene.sent) return; Scene.sent = true; const x = 311 * T, y = 46 * T; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const u = (t * .5 + i / 6) % 1; g.strokeStyle = `rgba(255,220,130,${(1 - u) * .5})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, u * 300, 0, 7); g.stroke(); } g.restore(); Light.add(x, y, 260, '255,220,140', .6); },
    then: () => Epilogue.start() }
};
SCENES.lift.world = (g, t) => { const x = 253 * T, y = 38 * T + Math.sin(t * 2); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(80,220,200,.13)'; g.beginPath(); g.moveTo(x + 28, 41 * T); g.lineTo(x + 40, 41 * T); g.lineTo(x + 46, y + 14); g.lineTo(x - 46, y + 14); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(6,30,34,.9)'; g.fillRect(x - 48, y - 30, 96, 44); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(150,255,235,.95)'; g.fillRect(x - 48, y - 30, 96, 1); g.font = '700 9px Arial'; g.textAlign = 'center'; g.fillText('DOWN  2114', x, y - 14); g.fillStyle = 'rgba(255,120,90,.95)'; g.fillText('UP  0', x, y - 1); g.restore(); };

// Radio exchanges that happen as places are reached. They wait for a lull, and nobody has to stop for them.
const BEATS = [
  { id: 'table', act: 1, when: p => p.x > 54 * T && p.x < 76 * T && p.y < 36.5 * T && p.y > 29 * T, lines: [[...HD, 'The table is laid. Somebody cut the bread and never sat down.'], [...CAP, 'My report says it was an orderly evacuation.'], [...HD, 'They left their coats.']] },
  { id: 'moulds', act: 1, when: p => p.x > 106 * T && p.x < 129 * T && p.y < 45 * T, lines: [[...HD, 'The foundry is still pouring. Nobody is on shift.'], [...CAP, 'Machines do not pour steel for the pleasure of it. What are they making?'], [...HD, 'The moulds are hands, Captain.']] },
  { id: 'axe', act: 1, when: (p, F) => !F.comms && p.x > 139 * T && p.x < 157 * T && p.y < 21 * T, lines: [[...HD, 'The feed line has been cut with an axe. From the inside.'], [...CTL, 'People behave strangely when they are frightened. Please repair it, Helldiver, and thank you for your patience.']] },
  { id: 'guns', act: 1, when: (p, F) => F.comms && p.x > 184 * T && p.x < 212 * T && p.y < 45 * T, lines: [[...HD, 'Captain, the Automatons are dug in around the eastern lift. Their guns are not facing out.'], [...CAP, 'Which way are they facing?'], [...HD, 'Down.']] },
  { id: 'posters', act: 2, when: (p, F) => F.bore && p.x > 51 * T && p.x < 78 * T, lines: [[...HD, 'There is an evacuation shuttle hung from the ceiling. It still has the luggage in it.'], [...LOST, 'Hello? Is there somebody on this frequency? If you are one of them, you will not answer. So. Please answer.'], [...HD, 'This is a Helldiver.'], [...LOST, 'Oh. Goodness. We thought you only came in posters.']] },
  { id: 'glass', act: 2, when: (p, F) => !F.emp && p.x > 90 * T && p.x < 107 * T && p.y < 23 * T, lines: [[...HD, 'Glass cells. There are people in them.'], [...CAP, 'Alive?'], [...HD, 'Standing up. They are all facing the same way.'], [...CAP, 'Toward you?'], [...HD, 'Toward the loudspeaker.']] },
  { id: 'dropped', act: 2, when: (p, F) => F.sc_cells, lines: [[...HD, 'Shelter Twelve, if you can hear this. I have just met Ilse Marren.'], [...MARA, 'Ilse? Is she... no. No, do not tell me on an open channel. Her girl is sitting right here.'], [...MARA, 'I am going to say that you broke up. You are breaking up, Helldiver! What a pity. Thank you. Thank you for finding her.']] },
  { id: 'lesson', act: 2, when: (p, F) => F.sc_cells && F.bt_dropped && p.x > 88 * T && p.x < 133 * T && p.y > 30 * T, lines: [[...MARA, 'I am Mara, by the way. Mara Sol. I teach Class Three. Taught. Teach. There are six of them and they are being very good, which is how I know they are terrified.'], [...HD, 'What have you told them?'], [...MARA, 'That somebody is coming. I had been saying it for days before it was true. You have saved me a good deal of embarrassment.']] },
  { id: 'tomas', act: 2, when: (p, F) => F.grip, lines: [[...MARA, 'You have found his gloves. Those are Tomas\'s. He wore them up the relay tower, with an axe in his belt.'], [...HD, 'He cut the relay.'], [...MARA, 'He said it might buy us two days. It was eleven. He was always bad at estimates.'], [...MARA, 'He did not come back down. I think of him still up there, being insufferable about it.']] },
  { id: 'flood', act: 3, when: p => p.x > 119 * T && p.x < 160 * T && p.y < 38 * T, lines: [[...HD, 'The pump hall is under water.'], [...MARA, 'Yes, that was us. It kept them off the door. I had never flooded anything before.'], [...HD, 'It is electrified.'], [...MARA, 'That part was the eight-year-olds.']] },
  { id: 'works', act: 3, when: p => p.x > 181 * T && p.x < 214 * T && p.y > 39 * T, lines: [[...HD, 'I have found where they do it.'], [...MARA, 'You do not have to describe it.'], [...HD, 'I was not going to.'], [...MARA, 'No. Thank you.']] },
  { id: 'stomp', act: 3, when: (p, F) => !F.shelter && p.x > 229 * T && p.x < 252 * T, lines: [[...NELL, 'Miss Sol says I can have one go on the radio. Are you the loud walking? Stomp two times.'], [...HD, 'Stomping.'], [...NELL, 'That is them! Miss Sol, that is really them!']] }
];
const checkBeats = () => { if (Scene.id || game.radio.length || game.lull < .7 || game.p.dead > 0) return; for (const b of BEATS) if (b.act === game.act && !game.flags['bt_' + b.id] && b.when(game.p, game.flags)) { game.flags['bt_' + b.id] = true; say(b.lines); game.radio.forEach(r => r.chat = true); return; } };
