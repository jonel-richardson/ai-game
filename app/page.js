"use client";

import { useState } from "react";
import demoCache from "../lib/cache/demo.json";

const MIN_PLAYERS = 3;
const MAX_PLAYERS = 6;

const initialState = () => ({
  phase: "setup",
  mode: "family",
  players: ["Alex", "Sam", "Riley"],
  demoMode: false,
  scene: null,
  roles: [],
  challenge1: null,
  twist: null,
  challenge2: null,
  reveal: null,
  vote: null,
  seen: {},
  revealOpen: null,
  loading: false,
  notice: null,
});

export default function Page() {
  const [s, setS] = useState(initialState);
  const update = (patch) => setS((prev) => ({ ...prev, ...patch }));

  async function callApi(kind, extra = {}) {
    if (s.demoMode) return cacheSliceFor(kind, extra);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          mode: s.mode,
          players: s.players,
          scene: s.scene,
          roles: s.roles,
          ...extra,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.data) {
        update({ notice: "Game master glitched. Switched to cached game." });
        return cacheSliceFor(kind, extra);
      }
      return json.data;
    } catch {
      update({ notice: "Network down. Switched to cached game." });
      return cacheSliceFor(kind, extra);
    }
  }

  function cacheSliceFor(kind, extra) {
    if (kind === "setup") {
      const n = s.players.length;
      const cachedRoles = demoCache.roles.slice(0, n).map((r, i) => ({
        ...r,
        player: s.players[i] ?? r.player,
      }));
      return { scene: demoCache.scene, roles: cachedRoles };
    }
    if (kind === "challenge") {
      return extra.beat === 2 ? demoCache.challenge2 : demoCache.challenge1;
    }
    if (kind === "twist") return demoCache.twist;
    if (kind === "reveal") {
      const traitor = s.roles.find((r) => /traitor|thief|culprit|saboteur|impostor|villain/i.test(r.role))?.player ?? s.players[0];
      return { ...demoCache.reveal, traitor };
    }
    return null;
  }

  async function start() {
    if (s.players.some((p) => !p.trim())) {
      update({ notice: "Every player needs a name." });
      return;
    }
    update({ loading: true, notice: null });
    const data = await callApi("setup");
    update({
      phase: "roleReveal",
      scene: data.scene,
      roles: data.roles,
      seen: {},
      loading: false,
    });
  }

  async function advanceFromRoleReveal() {
    update({ loading: true });
    const c1 = await callApi("challenge", { beat: 1 });
    update({ phase: "challenge1", challenge1: c1, loading: false });
  }

  async function advanceFromChallenge1() {
    update({ loading: true });
    const t = await callApi("twist");
    update({ phase: "twist", twist: t, loading: false });
  }

  async function advanceFromTwist() {
    update({ loading: true });
    const c2 = await callApi("challenge", { beat: 2 });
    update({ phase: "challenge2", challenge2: c2, loading: false });
  }

  function goToVote() {
    update({ phase: "vote" });
  }

  async function castVote(player) {
    update({ loading: true, vote: player });
    const r = await callApi("reveal", { vote: player });
    update({ phase: "result", reveal: r, loading: false });
  }

  function reset() {
    setS(initialState());
  }

  const allSeen = s.roles.length > 0 && s.players.every((p) => s.seen[p]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-zinc-950 via-zinc-900 to-black text-zinc-100 flex flex-col">
      <div className="flex-1 w-full max-w-md mx-auto px-5 py-8 flex flex-col">
        <Header mode={s.mode} demoMode={s.demoMode} />

        {s.notice && (
          <div className="mb-4 rounded-lg bg-amber-500/10 border border-amber-500/40 px-4 py-3 text-sm text-amber-200">
            {s.notice}
          </div>
        )}

        {s.phase === "setup" && (
          <Setup
            players={s.players}
            mode={s.mode}
            demoMode={s.demoMode}
            loading={s.loading}
            onChangePlayers={(players) => update({ players })}
            onChangeMode={(mode) => update({ mode })}
            onChangeDemo={(demoMode) => update({ demoMode })}
            onStart={start}
          />
        )}

        {s.phase === "roleReveal" && (
          <RoleReveal
            scene={s.scene}
            roles={s.roles}
            players={s.players}
            seen={s.seen}
            revealOpen={s.revealOpen}
            allSeen={allSeen}
            loading={s.loading}
            onOpen={(player) => update({ revealOpen: player })}
            onClose={(player) =>
              update({ revealOpen: null, seen: { ...s.seen, [player]: true } })
            }
            onAdvance={advanceFromRoleReveal}
          />
        )}

        {s.phase === "challenge1" && (
          <BeatScreen
            tag="Challenge 1"
            beat={s.challenge1}
            ctaLabel="Drop the twist"
            onAdvance={advanceFromChallenge1}
            loading={s.loading}
          />
        )}

        {s.phase === "twist" && (
          <BeatScreen
            tag="Twist"
            beat={{ title: s.twist?.title, prompt: s.twist?.reveal }}
            ctaLabel="Second challenge"
            onAdvance={advanceFromTwist}
            loading={s.loading}
          />
        )}

        {s.phase === "challenge2" && (
          <BeatScreen
            tag="Challenge 2"
            beat={s.challenge2}
            ctaLabel="Vote the Traitor"
            onAdvance={goToVote}
            loading={s.loading}
          />
        )}

        {s.phase === "vote" && (
          <Vote players={s.players} loading={s.loading} onVote={castVote} />
        )}

        {s.phase === "result" && (
          <Result reveal={s.reveal} vote={s.vote} onPlayAgain={reset} />
        )}
      </div>
    </main>
  );
}

function Header({ mode, demoMode }) {
  return (
    <div className="mb-6 flex items-center justify-between">
      <div>
        <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">
          The Game
        </div>
        <div className="text-2xl font-semibold tracking-tight">
          AI Game Master
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-[10px] uppercase tracking-widest rounded-full px-2 py-1 bg-zinc-800 text-zinc-300">
          {mode === "21plus" ? "21+ Mode" : "Family Mode"}
        </span>
        {demoMode && (
          <span className="text-[10px] uppercase tracking-widest rounded-full px-2 py-1 bg-emerald-500/20 text-emerald-300">
            Demo
          </span>
        )}
      </div>
    </div>
  );
}

function Setup({
  players,
  mode,
  demoMode,
  loading,
  onChangePlayers,
  onChangeMode,
  onChangeDemo,
  onStart,
}) {
  function setName(i, value) {
    const next = [...players];
    next[i] = value;
    onChangePlayers(next);
  }
  function addPlayer() {
    if (players.length >= MAX_PLAYERS) return;
    onChangePlayers([...players, ""]);
  }
  function removePlayer(i) {
    if (players.length <= MIN_PLAYERS) return;
    onChangePlayers(players.filter((_, idx) => idx !== i));
  }

  return (
    <div className="flex flex-col gap-6 flex-1">
      <section>
        <Label>Tone</Label>
        <div className="grid grid-cols-2 gap-2">
          <ToggleButton
            active={mode === "family"}
            onClick={() => onChangeMode("family")}
          >
            Family
          </ToggleButton>
          <ToggleButton
            active={mode === "21plus"}
            onClick={() => onChangeMode("21plus")}
          >
            21+
          </ToggleButton>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-2">
          <Label className="!mb-0">Players ({players.length})</Label>
          <button
            type="button"
            onClick={addPlayer}
            disabled={players.length >= MAX_PLAYERS}
            className="text-xs uppercase tracking-widest text-emerald-300 disabled:text-zinc-600"
          >
            + Add
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {players.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={p}
                onChange={(e) => setName(i, e.target.value)}
                placeholder={`Player ${i + 1}`}
                className="flex-1 rounded-lg bg-zinc-800/70 border border-zinc-700 px-4 py-3 text-base outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={() => removePlayer(i)}
                disabled={players.length <= MIN_PLAYERS}
                className="px-3 py-3 text-zinc-500 disabled:text-zinc-700"
                aria-label="Remove player"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <Label>Safety net</Label>
        <button
          type="button"
          onClick={() => onChangeDemo(!demoMode)}
          className={`w-full rounded-lg px-4 py-3 text-sm border transition ${
            demoMode
              ? "bg-emerald-500/15 border-emerald-400 text-emerald-200"
              : "bg-zinc-800/40 border-zinc-700 text-zinc-300"
          }`}
        >
          Demo Mode {demoMode ? "ON" : "OFF"}
          <span className="block text-xs text-zinc-500 mt-1">
            Skip the API and play the cached game.
          </span>
        </button>
      </section>

      <div className="mt-auto pt-4">
        <PrimaryButton onClick={onStart} loading={loading}>
          Start the mission
        </PrimaryButton>
      </div>
    </div>
  );
}

function RoleReveal({
  scene,
  roles,
  players,
  seen,
  revealOpen,
  allSeen,
  loading,
  onOpen,
  onClose,
  onAdvance,
}) {
  const openRole = revealOpen
    ? roles.find((r) => r.player === revealOpen)
    : null;

  return (
    <div className="flex flex-col gap-6 flex-1">
      <SceneCard scene={scene} />

      <div>
        <Label>Pass the phone</Label>
        <p className="text-sm text-zinc-400 mb-3">
          Each player taps their name, reads their role privately, and passes
          on.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {players.map((p) => (
            <button
              key={p}
              onClick={() => onOpen(p)}
              className={`rounded-lg px-4 py-4 text-base font-medium border transition ${
                seen[p]
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
                  : "bg-zinc-800/60 border-zinc-700 hover:border-emerald-400"
              }`}
            >
              {p}
              {seen[p] && (
                <span className="block text-[10px] uppercase tracking-widest text-emerald-400 mt-1">
                  Seen
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-4">
        <PrimaryButton
          disabled={!allSeen}
          loading={loading}
          onClick={onAdvance}
        >
          {allSeen ? "Begin the mission" : "Everyone must see their role"}
        </PrimaryButton>
      </div>

      {openRole && (
        <Modal onClose={() => onClose(openRole.player)}>
          <div className="text-xs uppercase tracking-widest text-zinc-500">
            For {openRole.player}'s eyes only
          </div>
          <div className="text-2xl font-semibold mt-2">{openRole.role}</div>
          <p className="mt-4 text-zinc-300 leading-relaxed">
            {openRole.mission}
          </p>
          <button
            onClick={() => onClose(openRole.player)}
            className="mt-6 w-full rounded-lg bg-emerald-500 text-black font-semibold py-3"
          >
            I've got it
          </button>
        </Modal>
      )}
    </div>
  );
}

function BeatScreen({ tag, beat, ctaLabel, onAdvance, loading }) {
  return (
    <div className="flex flex-col gap-6 flex-1">
      <div>
        <div className="text-xs uppercase tracking-[0.25em] text-emerald-300 mb-2">
          {tag}
        </div>
        <h2 className="text-2xl font-semibold">{beat?.title}</h2>
      </div>
      <div className="rounded-xl bg-zinc-800/60 border border-zinc-700 p-5 text-zinc-200 leading-relaxed">
        {beat?.prompt}
      </div>
      <div className="mt-auto pt-4">
        <PrimaryButton onClick={onAdvance} loading={loading}>
          {ctaLabel}
        </PrimaryButton>
      </div>
    </div>
  );
}

function Vote({ players, loading, onVote }) {
  return (
    <div className="flex flex-col gap-6 flex-1">
      <div>
        <div className="text-xs uppercase tracking-[0.25em] text-emerald-300 mb-2">
          Vote
        </div>
        <h2 className="text-2xl font-semibold">Who's the Traitor?</h2>
        <p className="text-sm text-zinc-400 mt-2">
          Tap one name. The group has to agree out loud first.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {players.map((p) => (
          <button
            key={p}
            onClick={() => onVote(p)}
            disabled={loading}
            className="rounded-lg px-4 py-4 text-lg font-medium bg-zinc-800/60 border border-zinc-700 hover:border-rose-400 disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

function Result({ reveal, vote, onPlayAgain }) {
  const correct = reveal?.traitor === vote;
  return (
    <div className="flex flex-col gap-6 flex-1">
      <div>
        <div className="text-xs uppercase tracking-[0.25em] text-emerald-300 mb-2">
          Reveal
        </div>
        <h2 className="text-3xl font-semibold">{reveal?.groupTitle}</h2>
      </div>

      <div
        className={`rounded-xl p-5 border ${
          correct
            ? "bg-emerald-500/10 border-emerald-500/40"
            : "bg-rose-500/10 border-rose-500/40"
        }`}
      >
        <div className="text-xs uppercase tracking-widest text-zinc-400">
          The Traitor was
        </div>
        <div className="text-2xl font-semibold mt-1">{reveal?.traitor}</div>
        <div className="text-sm text-zinc-400 mt-2">
          You voted for {vote}. {correct ? "You caught them." : "They got away."}
        </div>
      </div>

      <p className="text-zinc-200 leading-relaxed">{reveal?.summary}</p>

      <div className="mt-auto pt-4">
        <PrimaryButton onClick={onPlayAgain}>Run another mission</PrimaryButton>
      </div>
    </div>
  );
}

function SceneCard({ scene }) {
  if (!scene) return null;
  return (
    <div className="rounded-xl bg-zinc-900/80 border border-zinc-700 p-5">
      <div className="text-xs uppercase tracking-[0.25em] text-emerald-300 mb-2">
        Scene
      </div>
      <h2 className="text-xl font-semibold">{scene.title}</h2>
      <p className="text-zinc-300 mt-2 leading-relaxed text-sm">
        {scene.setup}
      </p>
    </div>
  );
}

function Label({ children, className = "" }) {
  return (
    <div
      className={`text-xs uppercase tracking-[0.25em] text-zinc-400 mb-2 ${className}`}
    >
      {children}
    </div>
  );
}

function ToggleButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-4 py-3 text-base border transition ${
        active
          ? "bg-emerald-500/15 border-emerald-400 text-emerald-200"
          : "bg-zinc-800/40 border-zinc-700 text-zinc-300"
      }`}
    >
      {children}
    </button>
  );
}

function PrimaryButton({ onClick, loading, disabled, children }) {
  return (
    <button
      onClick={onClick}
      disabled={loading || disabled}
      className="w-full rounded-lg bg-emerald-500 text-black font-semibold py-4 text-base disabled:bg-zinc-700 disabled:text-zinc-400"
    >
      {loading ? "The game master is thinking..." : children}
    </button>
  );
}

function Modal({ children, onClose }) {
  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center p-5 z-50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-700 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
