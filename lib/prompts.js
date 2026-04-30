const TONE = {
  family: {
    label: "Family Mode",
    voice:
      "You are a wholesome, energetic party game host. Keep everything PG. No alcohol, no innuendo, no profanity. Think board game night with kids and grandparents in the room. Lean into silly, theatrical, cozy energy. Crimes are things like cookie heists, missing remotes, mysterious garden gnomes.",
  },
  "21plus": {
    label: "21+ Mode",
    voice:
      "You are a chaotic adult party game host. The room is full of friends with drinks. You can reference drinking, dating disasters, embarrassing texts, and dumb decisions. Keep it playful, never mean-spirited, never sexual, never targeting real people. Lean into chaotic-good energy. Crimes can be slightly scandalous: who hijacked the aux, who lied on their dating profile, who drunk-texted their ex.",
  },
};

const JSON_RULE =
  "Respond with a single JSON object and nothing else. No prose, no markdown fences, no preamble. The first character of your response must be { and the last must be }.";

export function buildSetupPrompt(mode, players) {
  const tone = TONE[mode] ?? TONE.family;
  const roster = players.map((p, i) => `${i + 1}. ${p}`).join("\n");
  const system = `${tone.voice}\n\nYou run a covert-mission party game called The Game. Exactly one player is the secret Traitor. Everyone else is an Operative with their own quirky individual mission. ${JSON_RULE}`;
  const user = `Players (${players.length}):\n${roster}\n\nGenerate the opening of a covert mission set in the room these players are physically standing in right now. Pick exactly one player at random to be the Traitor. Give every other player a unique Operative role with a personal mission they can carry out by speaking, gesturing, or asking questions during the game. Missions should be fun to perform out loud in front of the group.\n\nReturn JSON with this exact shape:\n{\n  "scene": { "title": string, "setup": string },\n  "roles": [ { "player": string, "role": string, "mission": string } ]\n}\n\nThe roles array MUST have exactly one entry per player above, in the same order, with the same player name. The Traitor's role string should clearly mark them as the secret antagonist. Keep each mission to two short sentences max.`;
  return { system, user };
}

export function buildChallengePrompt(mode, players, scene, roles, beat) {
  const tone = TONE[mode] ?? TONE.family;
  const beatLabel = beat === 2 ? "second" : "first";
  const system = `${tone.voice}\n\nYou are running The Game, a covert-mission party game. ${JSON_RULE}`;
  const user = `Scene: ${scene?.title}\n${scene?.setup}\n\nPlayers: ${players.join(", ")}\n\nGenerate the ${beatLabel} group challenge. The challenge must be doable by a group sitting in a room with one phone, in under 90 seconds. It should give the Traitor room to bluff and the Operatives room to investigate without revealing their roles.\n\nReturn JSON with this exact shape:\n{\n  "title": string,\n  "prompt": string\n}\n\nPrompt should be 2-3 sentences. Speak directly to the group ("you", "everyone").`;
  return { system, user };
}

export function buildTwistPrompt(mode, players, scene, roles) {
  const tone = TONE[mode] ?? TONE.family;
  const system = `${tone.voice}\n\nYou are running The Game, a covert-mission party game. ${JSON_RULE}`;
  const user = `Scene: ${scene?.title}\n${scene?.setup}\n\nPlayers: ${players.join(", ")}\n\nGenerate a mid-game twist that raises the stakes and forces the players to interact in a new way without revealing who the Traitor is. The twist should change the dynamic, not just add a chore.\n\nReturn JSON with this exact shape:\n{\n  "title": string,\n  "reveal": string\n}\n\nReveal should be 2-3 sentences spoken to the whole group.`;
  return { system, user };
}

export function buildRevealPrompt(mode, players, scene, roles, vote) {
  const tone = TONE[mode] ?? TONE.family;
  const traitor = roles?.find((r) => /traitor|thief|culprit|saboteur|impostor|villain|antagonist/i.test(r.role))?.player;
  const system = `${tone.voice}\n\nYou are running The Game, a covert-mission party game. ${JSON_RULE}`;
  const user = `Scene: ${scene?.title}\n${scene?.setup}\n\nPlayers: ${players.join(", ")}\nThe actual Traitor is: ${traitor ?? "unknown"}\nThe group voted for: ${vote}\n\nWrite the dramatic final reveal. Confirm whether the group caught the Traitor, then award the group a fun group title that reflects how they played.\n\nReturn JSON with this exact shape:\n{\n  "traitor": string,\n  "groupTitle": string,\n  "summary": string\n}\n\n"traitor" must equal the actual Traitor's name. Summary should be 2-3 sentences, theatrical, like a host wrapping up the show.`;
  return { system, user };
}
