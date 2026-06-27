import { useState, useRef, useCallback } from "react";

// ─── Persistent Leaderboard via localStorage ───────────────────────────────
const LS_KEY = "boulder_leaderboard_v1";
const getLeaderboard = () => {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
  catch { return []; }
};
const saveLeaderboard = (entries) => {
  localStorage.setItem(LS_KEY, JSON.stringify(entries.slice(0, 50)));
};
const addLeaderboardEntry = (entry) => {
  const board = getLeaderboard();
  board.unshift({ ...entry, id: Date.now() });
  saveLeaderboard(board);
};

// ─── Chalk palette ──────────────────────────────────────────────────────────
const C = {
  bg: "#111214",
  surface: "#1C1E22",
  surfaceHigh: "#26292E",
  border: "#2E3138",
  chalk: "#F0EDE8",
  chalkDim: "#9A9690",
  blue: "#4FC3F7",
  blueDark: "#0288D1",
  orange: "#FF7043",
  green: "#8BC34A",
  yellow: "#FFD54F",
  red: "#EF5350",
};

// ─── Global Styles (injected once) ─────────────────────────────────────────
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${C.bg}; color: ${C.chalk}; font-family: 'Inter', sans-serif; min-height: 100vh; }
  .app-wrap { max-width: 480px; margin: 0 auto; min-height: 100vh; padding: 0 0 80px; }
  .bebas { font-family: 'Bebas Neue', sans-serif; letter-spacing: 0.04em; }
  button { cursor: pointer; border: none; outline: none; font-family: inherit; }
  input { font-family: inherit; }

  /* Chalk texture overlay on headings */
  .chalk-text {
    background: linear-gradient(135deg, #F0EDE8 60%, #C8C5C0 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Nav bar */
  .nav-bar {
    position: sticky; top: 0; z-index: 100;
    background: ${C.bg}cc; backdrop-filter: blur(12px);
    border-bottom: 1px solid ${C.border};
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 20px;
  }
  .nav-logo { font-family: 'Bebas Neue', sans-serif; font-size: 22px; letter-spacing: 0.08em; color: ${C.blue}; }
  .nav-back {
    background: ${C.surfaceHigh}; color: ${C.chalk}; border: 1px solid ${C.border};
    padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 500;
    display: flex; align-items: center; gap: 6px; transition: background 0.15s;
  }
  .nav-back:hover { background: ${C.border}; }

  /* Dashboard */
  .dashboard-header { padding: 28px 20px 8px; }
  .dashboard-title { font-family: 'Bebas Neue', sans-serif; font-size: 52px; line-height: 1; letter-spacing: 0.04em; }
  .dashboard-sub { color: ${C.chalkDim}; font-size: 14px; margin-top: 6px; }
  .game-grid { padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; }

  .game-card {
    background: ${C.surface};
    border: 1px solid ${C.border};
    border-radius: 16px;
    padding: 20px;
    cursor: pointer;
    transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s;
    position: relative; overflow: hidden;
  }
  .game-card::before {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(135deg, transparent 60%, var(--card-accent) 200%);
    opacity: 0.07; transition: opacity 0.2s;
  }
  .game-card:hover { transform: translateY(-2px); border-color: var(--card-accent); box-shadow: 0 8px 24px #0006; }
  .game-card:hover::before { opacity: 0.14; }
  .card-emoji { font-size: 32px; margin-bottom: 10px; }
  .card-title { font-family: 'Bebas Neue', sans-serif; font-size: 28px; letter-spacing: 0.04em; color: ${C.chalk}; }
  .card-desc { font-size: 13px; color: ${C.chalkDim}; margin-top: 4px; line-height: 1.5; }
  .card-players { font-size: 11px; color: var(--card-accent); margin-top: 10px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; }
  .card-arrow { position: absolute; right: 20px; top: 50%; transform: translateY(-50%); font-size: 22px; opacity: 0.3; }

  /* Leaderboard strip on dashboard */
  .lb-section { padding: 0 20px; margin-top: 4px; }
  .lb-title { font-family: 'Bebas Neue', sans-serif; font-size: 22px; color: ${C.yellow}; margin-bottom: 10px; letter-spacing: 0.06em; }
  .lb-empty { color: ${C.chalkDim}; font-size: 13px; padding: 12px 0; }
  .lb-row {
    display: flex; align-items: center; gap: 10px;
    padding: 9px 12px; border-radius: 10px;
    background: ${C.surface}; border: 1px solid ${C.border};
    margin-bottom: 6px; font-size: 13px;
  }
  .lb-rank { font-family: 'Bebas Neue', sans-serif; font-size: 18px; color: ${C.chalkDim}; width: 24px; text-align: center; }
  .lb-rank.gold { color: ${C.yellow}; }
  .lb-player { flex: 1; font-weight: 600; }
  .lb-game { color: ${C.chalkDim}; font-size: 11px; }
  .lb-score { font-family: 'Bebas Neue', sans-serif; font-size: 20px; color: ${C.blue}; }

  /* Game page setup */
  .game-page { padding: 20px; }
  .game-page-title { font-family: 'Bebas Neue', sans-serif; font-size: 42px; letter-spacing: 0.04em; }
  .game-rules {
    background: ${C.surface}; border: 1px solid ${C.border};
    border-radius: 12px; padding: 14px 16px; margin: 14px 0;
    font-size: 13px; color: ${C.chalkDim}; line-height: 1.65;
  }
  .game-rules strong { color: ${C.chalk}; }
  .section-label { font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${C.chalkDim}; margin-bottom: 8px; }

  /* Player inputs */
  .player-inputs { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
  .player-row { display: flex; align-items: center; gap: 10px; }
  .player-num { width: 28px; height: 28px; border-radius: 50%; background: ${C.surfaceHigh}; border: 1px solid ${C.border}; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; color: var(--p-color); flex-shrink: 0; }
  .player-input {
    flex: 1; background: ${C.surfaceHigh}; border: 1px solid ${C.border};
    border-radius: 10px; padding: 10px 14px; color: ${C.chalk}; font-size: 14px;
    transition: border-color 0.15s;
  }
  .player-input:focus { outline: none; border-color: var(--p-color, ${C.blue}); }
  .player-input::placeholder { color: ${C.chalkDim}; }
  .add-player-btn {
    background: transparent; border: 1px dashed ${C.border}; border-radius: 10px;
    color: ${C.chalkDim}; padding: 10px; font-size: 13px; width: 100%;
    transition: border-color 0.15s, color 0.15s;
  }
  .add-player-btn:hover { border-color: ${C.blue}; color: ${C.blue}; }
  .remove-player-btn { background: transparent; color: ${C.chalkDim}; font-size: 18px; padding: 4px 8px; border-radius: 6px; }
  .remove-player-btn:hover { color: ${C.red}; }

  /* Primary button */
  .btn-primary {
    width: 100%; background: ${C.blue}; color: #fff;
    border-radius: 12px; padding: 14px; font-size: 16px; font-weight: 700;
    letter-spacing: 0.03em; transition: background 0.15s, transform 0.1s;
  }
  .btn-primary:hover { background: ${C.blueDark}; }
  .btn-primary:active { transform: scale(0.98); }
  .btn-primary:disabled { background: ${C.surfaceHigh}; color: ${C.chalkDim}; cursor: not-allowed; }
  .btn-secondary {
    background: ${C.surfaceHigh}; color: ${C.chalk}; border: 1px solid ${C.border};
    border-radius: 12px; padding: 12px; font-size: 14px; font-weight: 600;
    transition: background 0.15s;
  }
  .btn-secondary:hover { background: ${C.border}; }
  .btn-danger {
    background: transparent; color: ${C.red}; border: 1px solid ${C.red}55;
    border-radius: 12px; padding: 12px; font-size: 14px; font-weight: 600;
  }

  /* Input number */
  .num-input {
    background: ${C.surfaceHigh}; border: 1px solid ${C.border};
    border-radius: 10px; padding: 10px 14px; color: ${C.chalk}; font-size: 14px;
    width: 100%;
  }
  .num-input:focus { outline: none; border-color: ${C.blue}; }

  /* Score board */
  .scoreboard { display: flex; flex-direction: column; gap: 10px; margin: 14px 0; }
  .score-row {
    display: flex; align-items: center;
    background: ${C.surface}; border: 1px solid ${C.border};
    border-radius: 12px; padding: 12px 14px; gap: 12px;
  }
  .score-row.active-player { border-color: ${C.blue}; background: ${C.blue}11; }
  .score-name { flex: 1; font-weight: 600; font-size: 15px; }
  .score-val { font-family: 'Bebas Neue', sans-serif; font-size: 28px; }
  .score-btns { display: flex; gap: 6px; }
  .score-btn {
    width: 36px; height: 36px; border-radius: 8px; font-size: 18px; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    transition: background 0.1s, transform 0.1s;
  }
  .score-btn:active { transform: scale(0.9); }
  .score-btn.plus { background: ${C.green}22; color: ${C.green}; border: 1px solid ${C.green}44; }
  .score-btn.minus { background: ${C.red}22; color: ${C.red}; border: 1px solid ${C.red}44; }
  .score-btn.plus:hover { background: ${C.green}44; }
  .score-btn.minus:hover { background: ${C.red}44; }

  /* HORSE letters */
  .horse-letters { display: flex; gap: 4px; }
  .horse-letter {
    width: 28px; height: 28px; border-radius: 6px; display: flex; align-items: center;
    justify-content: center; font-family: 'Bebas Neue', sans-serif; font-size: 18px;
    border: 2px solid ${C.border};
  }
  .horse-letter.earned { background: ${C.red}; border-color: ${C.red}; color: #fff; }
  .horse-letter.empty { color: ${C.border}; }

  /* Round badge */
  .round-badge {
    display: inline-flex; align-items: center; gap: 8px;
    background: ${C.surfaceHigh}; border: 1px solid ${C.border};
    border-radius: 20px; padding: 6px 14px; font-size: 13px; font-weight: 600;
    margin-bottom: 14px;
  }
  .round-dot { width: 8px; height: 8px; border-radius: 50%; background: ${C.blue}; }

  /* Current climb card */
  .climb-card {
    background: ${C.surface}; border: 1px solid ${C.blue}44;
    border-radius: 14px; padding: 16px; margin-bottom: 14px;
  }
  .climb-grade { font-family: 'Bebas Neue', sans-serif; font-size: 36px; color: ${C.blue}; }
  .climb-name { font-size: 14px; color: ${C.chalkDim}; margin-top: 2px; }

  /* Winner screen */
  .winner-screen { text-align: center; padding: 40px 20px; }
  .winner-trophy { font-size: 64px; margin-bottom: 16px; }
  .winner-name { font-family: 'Bebas Neue', sans-serif; font-size: 48px; color: ${C.yellow}; }
  .winner-sub { color: ${C.chalkDim}; font-size: 15px; margin-top: 6px; }
  .winner-final { display: flex; flex-direction: column; gap: 8px; margin: 24px 0; }
  .winner-row {
    display: flex; align-items: center; justify-content: space-between;
    background: ${C.surface}; border: 1px solid ${C.border};
    border-radius: 10px; padding: 10px 14px;
  }
  .winner-row.top { border-color: ${C.yellow}; background: ${C.yellow}11; }

  /* Canvas for Add-On */
  .canvas-wrap { position: relative; border-radius: 12px; overflow: hidden; border: 1px solid ${C.border}; margin: 14px 0; background: ${C.surfaceHigh}; }
  .draw-canvas { display: block; width: 100%; touch-action: none; }
  .canvas-placeholder { height: 220px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: ${C.chalkDim}; font-size: 14px; }
  .tool-row { display: flex; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
  .tool-btn {
    padding: 7px 14px; border-radius: 20px; font-size: 12px; font-weight: 700;
    border: 1.5px solid ${C.border}; background: ${C.surfaceHigh}; color: ${C.chalkDim};
    letter-spacing: 0.05em; transition: all 0.15s;
  }
  .tool-btn.active-tool { border-color: var(--tool-color); color: var(--tool-color); background: color-mix(in srgb, var(--tool-color) 15%, transparent); }

  /* Par input row */
  .par-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
  .par-row label { flex: 1; font-size: 14px; color: ${C.chalkDim}; }
  .par-row input { width: 64px; background: ${C.surfaceHigh}; border: 1px solid ${C.border}; border-radius: 8px; padding: 7px 10px; color: ${C.chalk}; font-size: 14px; text-align: center; }
  .par-row input:focus { outline: none; border-color: ${C.blue}; }

  /* Tab row */
  .tab-row { display: flex; gap: 6px; margin-bottom: 16px; }
  .tab-btn {
    flex: 1; padding: 9px; border-radius: 10px; font-size: 13px; font-weight: 600;
    background: ${C.surfaceHigh}; border: 1px solid ${C.border}; color: ${C.chalkDim};
    transition: all 0.15s;
  }
  .tab-btn.active-tab { background: ${C.blue}22; border-color: ${C.blue}; color: ${C.chalk}; }

  /* Divider */
  .divider { border: none; border-top: 1px solid ${C.border}; margin: 16px 0; }
`;

// ─── Player colors ─────────────────────────────────────────────────────────
const PLAYER_COLORS = [C.blue, C.orange, C.green, C.yellow];
const WORD = "HORSE";

// ─── Helper: Player setup form ─────────────────────────────────────────────
function PlayerSetup({ players, setPlayers, min = 2, max = 4 }) {
  return (
    <div className="player-inputs">
      {players.map((p, i) => (
        <div className="player-row" key={i} style={{ "--p-color": PLAYER_COLORS[i] }}>
          <div className="player-num">{i + 1}</div>
          <input
            className="player-input"
            placeholder={`Player ${i + 1} name`}
            value={p}
            onChange={e => setPlayers(pl => pl.map((v, j) => j === i ? e.target.value : v))}
            maxLength={20}
          />
          {players.length > min && (
            <button className="remove-player-btn" onClick={() => setPlayers(pl => pl.filter((_, j) => j !== i))}>×</button>
          )}
        </div>
      ))}
      {players.length < max && (
        <button className="add-player-btn" onClick={() => setPlayers(pl => [...pl, ""])}>
          + Add Player
        </button>
      )}
    </div>
  );
}

// ─── Leaderboard Page ───────────────────────────────────────────────────────
function LeaderboardPage({ onBack }) {
  const entries = getLeaderboard();
  return (
    <div>
      <div className="nav-bar">
        <span className="nav-logo">🧗 BLOC</span>
        <button className="nav-back" onClick={onBack}>← Dashboard</button>
      </div>
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">🏆 Leaderboard</div>
        <div style={{ color: C.chalkDim, fontSize: 13, marginBottom: 16 }}>All-time best scores across games</div>
        {entries.length === 0
          ? <div className="lb-empty">No scores yet — finish a game to appear here!</div>
          : entries.map((e, i) => (
            <div className="lb-row" key={e.id}>
              <div className={`lb-rank${i < 3 ? " gold" : ""}`}>{i + 1}</div>
              <div>
                <div className="lb-player">{e.player}</div>
                <div className="lb-game">{e.game}</div>
              </div>
              <div className="lb-score">{e.score}</div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: GOLF
// ════════════════════════════════════════════════════════════════════════════
// Standard competition ranking: ties share the same rank, next rank skips
function assignRanks(sorted) {
  // sorted: array of { name, total, time }
  const ranked = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    // find all tied at this score
    while (j < sorted.length && sorted[j].total === sorted[i].total) j++;
    const rank = i + 1; // 1-indexed position
    for (let k = i; k < j; k++) ranked.push({ ...sorted[k], rank });
    i = j;
  }
  return ranked;
}

function GolfGame({ onBack }) {
  const [phase, setPhase] = useState("setup"); // setup | config | play | tiebreak | done
  const [players, setPlayers] = useState(["", ""]);
  const [numClimbs, setNumClimbs] = useState(9);
  const [climbs, setClimbs] = useState([]);
  const [scores, setScores] = useState([]);
  const [currentClimb, setCurrentClimb] = useState(0);
  // tiebreaker: { tiedGroups: [[pi,...], ...], times: { pi: seconds } }
  const [tiebreaker, setTiebreaker] = useState(null);
  const [timerRunning, setTimerRunning] = useState({});
  const [timerStart, setTimerStart] = useState({});
  const [elapsedTimes, setElapsedTimes] = useState({});
  const timerRef = useRef({});

  const startConfig = () => {
    const valid = players.filter(p => p.trim());
    if (valid.length < 2) return;
    const n = Math.max(1, Math.min(18, numClimbs));
    setClimbs(Array.from({ length: n }, (_, i) => ({ name: `Climb ${i + 1}`, par: 3 })));
    setPhase("config");
  };

  const startPlay = () => {
    setScores(Array(players.filter(p => p.trim()).length).fill(null).map(() => Array(climbs.length).fill(null)));
    setCurrentClimb(0);
    setPhase("play");
  };

  const adjScore = (pi, delta) => {
    setScores(s => s.map((row, ri) => ri !== pi ? row : row.map((v, ci) => ci !== currentClimb ? v : Math.max(0, (v ?? climbs[ci].par) + delta))));
  };

  const markDNF = (pi) => {
    setScores(s => s.map((row, ri) => ri !== pi ? row : row.map((v, ci) => ci !== currentClimb ? v : climbs[ci].par + 3)));
  };

  const allScored = () => {
    const validPlayers = players.filter(p => p.trim());
    return validPlayers.every((_, pi) => scores[pi]?.[currentClimb] !== null && scores[pi]?.[currentClimb] !== undefined);
  };

  // Start/stop timer for a player in tiebreaker
  const startTimer = (pi) => {
    const now = Date.now();
    setTimerStart(t => ({ ...t, [pi]: now }));
    setTimerRunning(r => ({ ...r, [pi]: true }));
    timerRef.current[pi] = setInterval(() => {
      setElapsedTimes(e => ({ ...e, [pi]: ((Date.now() - now) / 1000).toFixed(2) }));
    }, 50);
  };

  const stopTimer = (pi) => {
    clearInterval(timerRef.current[pi]);
    setTimerRunning(r => ({ ...r, [pi]: false }));
    const elapsed = (Date.now() - timerStart[pi]) / 1000;
    setElapsedTimes(e => ({ ...e, [pi]: elapsed.toFixed(2) }));
    setTiebreaker(tb => tb ? { ...tb, times: { ...tb.times, [pi]: elapsed } } : tb);
  };

  const finish = () => {
    const validPlayers = players.filter(p => p.trim());
    const totals = validPlayers.map((_, pi) => scores[pi].reduce((a, b) => a + (b ?? 0), 0));

    // Check for ties
    const scoreGroups = {};
    totals.forEach((t, pi) => { scoreGroups[t] = [...(scoreGroups[t] || []), pi]; });
    const tiedGroups = Object.values(scoreGroups).filter(g => g.length > 1);

    if (tiedGroups.length > 0) {
      setTiebreaker({ tiedGroups, times: {} });
      setElapsedTimes({});
      setTimerRunning({});
      setPhase("tiebreak");
    } else {
      saveFinalResults(validPlayers, totals, {});
    }
  };

  const saveFinalResults = (validPlayers, totals, times) => {
    const totalPar = climbs.reduce((a, c) => a + c.par, 0);
    validPlayers.forEach((name, pi) => {
      addLeaderboardEntry({ player: name, game: "Golf", score: `${totals[pi] - totalPar >= 0 ? "+" : ""}${totals[pi] - totalPar}` });
    });
    setPhase("done");
  };

  const finishTiebreak = () => {
    const validPlayers = players.filter(p => p.trim());
    const totals = validPlayers.map((_, pi) => scores[pi].reduce((a, b) => a + (b ?? 0), 0));
    saveFinalResults(validPlayers, totals, tiebreaker?.times || {});
  };

  const validPlayers = players.filter(p => p.trim());

  if (phase === "tiebreak") {
    const totals = validPlayers.map((_, pi) => scores[pi].reduce((a, b) => a + (b ?? 0), 0));
    const tiedPIs = (tiebreaker?.tiedGroups || []).flat();
    const allTimed = tiedPIs.every(pi => tiebreaker?.times?.[pi] !== undefined);
    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="game-page">
          <div className="game-page-title bebas chalk-text">⏱ Tiebreaker</div>
          <div className="game-rules">
            <strong>Tied scores detected!</strong> Time each tied player on the same climb — fastest time wins the higher position. Press Start when they begin, Stop when they top out.
          </div>
          {(tiebreaker?.tiedGroups || []).map((group, gi) => (
            <div key={gi} style={{ marginBottom: 20 }}>
              <div className="section-label">Tied at {totals[group[0]] - climbs.reduce((a,c)=>a+c.par,0) >= 0 ? "+" : ""}{totals[group[0]] - climbs.reduce((a,c)=>a+c.par,0)}</div>
              {group.map(pi => {
                const running = timerRunning[pi];
                const elapsed = elapsedTimes[pi];
                const done = tiebreaker?.times?.[pi] !== undefined;
                return (
                  <div key={pi} style={{ background: C.surface, border: `1px solid ${done ? C.green : PLAYER_COLORS[pi]}44`, borderRadius: 12, padding: "12px 14px", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: PLAYER_COLORS[pi] }} />
                      <div style={{ flex: 1, fontWeight: 600 }}>{validPlayers[pi]}</div>
                      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, color: done ? C.green : running ? C.yellow : C.chalkDim, minWidth: 70, textAlign: "right" }}>
                        {elapsed ? `${elapsed}s` : "—"}
                      </div>
                    </div>
                    {!done && (
                      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                        <button className="btn-secondary" style={{ flex: 1, opacity: running ? 0.4 : 1 }} disabled={running} onClick={() => startTimer(pi)}>▶ Start</button>
                        <button className="btn-primary" style={{ flex: 1, background: C.orange, opacity: !running ? 0.4 : 1 }} disabled={!running} onClick={() => stopTimer(pi)}>■ Stop</button>
                      </div>
                    )}
                    {done && <div style={{ marginTop: 6, fontSize: 12, color: C.green }}>✓ Time recorded</div>}
                  </div>
                );
              })}
            </div>
          ))}
          <button className="btn-primary" disabled={!allTimed} onClick={finishTiebreak} style={{ background: C.green }}>See Final Results 🏁</button>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const totals = validPlayers.map((_, pi) => scores[pi].reduce((a, b) => a + (b ?? 0), 0));
    const totalPar = climbs.reduce((a, c) => a + c.par, 0);
    const times = tiebreaker?.times || {};

    // Sort: first by total score, then by tiebreaker time (lower = better)
    const withMeta = validPlayers.map((name, pi) => ({ name, total: totals[pi], time: times[pi] ?? Infinity }));
    const sorted = [...withMeta].sort((a, b) => a.total !== b.total ? a.total - b.total : a.time - b.time);
    const ranked = assignRanks(sorted);
    const medalMap = { 1: "🥇", 2: "🥈", 3: "🥉" };

    // Find all rank-1 winners
    const winners = ranked.filter(r => r.rank === 1);
    const winnerLabel = winners.map(w => w.name).join(" & ");

    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="winner-screen">
          <div className="winner-trophy">🏆</div>
          <div className="winner-name">{winnerLabel}</div>
          <div className="winner-sub">
            {winners.length > 1 ? "Tied for 1st!" : "Wins!"} · Score {winners[0].total - totalPar >= 0 ? "+" : ""}{winners[0].total - totalPar} (par {totalPar})
          </div>
          <div className="winner-final">
            {ranked.map((s) => (
              <div className={`winner-row${s.rank === 1 ? " top" : ""}`} key={s.name}>
                <span>{medalMap[s.rank] || `#${s.rank}`} {s.name}</span>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22 }}>
                    {s.total - totalPar >= 0 ? "+" : ""}{s.total - totalPar}
                  </div>
                  {times[validPlayers.indexOf(s.name)] !== undefined && (
                    <div style={{ fontSize: 11, color: C.chalkDim }}>⏱ {times[validPlayers.indexOf(s.name)].toFixed(2)}s</div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <button className="btn-primary" onClick={onBack}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  if (phase === "setup") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">⛳ Golf</div>
        <div className="game-rules">
          <strong>How to play:</strong> Each climb has a par (target attempts). Score under par to win.<br />
          The player with the lowest total score (fewest attempts vs par) wins. DNF = +3 penalty.
        </div>
        <div className="section-label">Players (2–4)</div>
        <PlayerSetup players={players} setPlayers={setPlayers} />
        <div className="section-label">Number of Climbs</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {[3, 6, 9, 12].map(n => (
            <button key={n} className={`tool-btn${numClimbs === n ? " active-tool" : ""}`}
              style={{ "--tool-color": C.blue, flex: 1 }}
              onClick={() => setNumClimbs(n)}>{n}</button>
          ))}
        </div>
        <button className="btn-primary" disabled={players.filter(p => p.trim()).length < 2} onClick={startConfig}>
          Set Up Climbs →
        </button>
      </div>
    </div>
  );

  if (phase === "config") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">⛳ Set Par</div>
        <div style={{ color: C.chalkDim, fontSize: 13, marginBottom: 14 }}>Name each climb and set its par (expected attempts).</div>
        {climbs.map((c, i) => (
          <div key={i} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 8 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: C.blue, minWidth: 28 }}>#{i + 1}</span>
              <input className="player-input" style={{ "--p-color": C.blue }} placeholder={`Climb ${i + 1} name`} value={c.name}
                onChange={e => setClimbs(cl => cl.map((v, j) => j !== i ? v : { ...v, name: e.target.value }))} />
            </div>
            <div className="par-row">
              <label>Par (attempts)</label>
              <input type="number" min={1} max={10} value={c.par}
                onChange={e => setClimbs(cl => cl.map((v, j) => j !== i ? v : { ...v, par: Math.max(1, parseInt(e.target.value) || 1) }))} />
            </div>
          </div>
        ))}
        <div style={{ height: 12 }} />
        <button className="btn-primary" onClick={startPlay}>Start Round →</button>
      </div>
    </div>
  );

  // play phase
  const climb = climbs[currentClimb];
  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="round-badge"><div className="round-dot" /> Climb {currentClimb + 1} of {climbs.length}</div>
        <div className="climb-card">
          <div className="climb-grade">{climb.name}</div>
          <div className="climb-name">Par {climb.par} · set your attempts below</div>
        </div>
        <div className="scoreboard">
          {validPlayers.map((name, pi) => {
            const val = scores[pi]?.[currentClimb];
            const par = climb.par;
            const diff = val !== null && val !== undefined ? val - par : null;
            const color = diff === null ? C.chalk : diff < 0 ? C.green : diff > 0 ? C.red : C.chalk;
            return (
              <div className="score-row" key={pi} style={{ borderColor: PLAYER_COLORS[pi] + "44" }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: PLAYER_COLORS[pi], flexShrink: 0 }} />
                <div className="score-name">{name}</div>
                <div className="score-val" style={{ color }}>
                  {val !== null && val !== undefined ? val : "–"}
                  {diff !== null && <span style={{ fontSize: 14, marginLeft: 4 }}>{diff > 0 ? `+${diff}` : diff}</span>}
                </div>
                <div className="score-btns">
                  <button className="score-btn minus" onClick={() => adjScore(pi, -1)}>–</button>
                  <button className="score-btn plus" onClick={() => adjScore(pi, 1)}>+</button>
                </div>
                <button className="tool-btn" style={{ fontSize: 11, padding: "4px 8px", "--tool-color": C.red }} onClick={() => markDNF(pi)}>DNF</button>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {currentClimb < climbs.length - 1
            ? <button className="btn-primary" disabled={!allScored()} onClick={() => setCurrentClimb(c => c + 1)}>Next Climb →</button>
            : <button className="btn-primary" disabled={!allScored()} onClick={finish} style={{ background: C.green }}>Finish Round 🏁</button>
          }
        </div>
        <hr className="divider" />
        <div className="section-label">Running Totals</div>
        {validPlayers.map((name, pi) => {
          const total = scores[pi].reduce((a, b) => a + (b ?? 0), 0);
          const totalPar = climbs.reduce((a, c) => a + c.par, 0);
          const diff = total - totalPar;
          return (
            <div className="score-row" key={pi} style={{ marginBottom: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: PLAYER_COLORS[pi] }} />
              <div className="score-name" style={{ fontSize: 13 }}>{name}</div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: diff <= 0 ? C.green : C.red }}>
                {diff >= 0 ? "+" : ""}{diff}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: HORSE
// ════════════════════════════════════════════════════════════════════════════
function HorseGame({ onBack }) {
  const [phase, setPhase] = useState("setup");
  const [players, setPlayers] = useState(["", ""]);
  const [letters, setLetters] = useState([]);
  const [setterIdx, setSetterIdx] = useState(0);
  const [round, setRound] = useState(1);
  const [pendingFlash, setPendingFlash] = useState({}); // pi -> true/false

  const validPlayers = players.filter(p => p.trim());

  const start = () => {
    if (validPlayers.length < 2) return;
    setLetters(validPlayers.map(() => 0));
    setSetterIdx(0);
    setRound(1);
    setPendingFlash({});
    setPhase("play");
  };

  const recordFlash = (pi, flashed) => {
    setPendingFlash(f => ({ ...f, [pi]: flashed }));
  };

  const submitRound = () => {
    const setter = setterIdx;
    const setterFlashed = pendingFlash[setter] === true;
    const newLetters = [...letters];

    if (!setterFlashed) {
      // setter didn't flash — they get a letter
      newLetters[setter] = Math.min(5, newLetters[setter] + 1);
    } else {
      // all others who didn't flash get a letter
      validPlayers.forEach((_, pi) => {
        if (pi !== setter && pendingFlash[pi] !== true) {
          newLetters[pi] = Math.min(5, newLetters[pi] + 1);
        }
      });
    }
    setLetters(newLetters);
    setPendingFlash({});

    // check eliminated
    const alive = validPlayers.filter((_, pi) => newLetters[pi] < 5);
    if (alive.length <= 1) { setLetters(newLetters); setPhase("done"); return; }

    // next setter (next player still in game)
    let next = (setter + 1) % validPlayers.length;
    while (newLetters[next] >= 5) next = (next + 1) % validPlayers.length;
    setSetterIdx(next);
    setRound(r => r + 1);
    setLetters(newLetters);
  };

  const allResponded = validPlayers.every((_, pi) => pi === setterIdx || pendingFlash[pi] !== undefined);
  const setterResponded = pendingFlash[setterIdx] !== undefined;

  if (phase === "done") {
    const winner = validPlayers.find((_, pi) => letters[pi] < 5) || validPlayers[0];
    addLeaderboardEntry({ player: winner, game: "HORSE", score: `Winner` });
    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="winner-screen">
          <div className="winner-trophy">🐴</div>
          <div className="winner-name">{winner}</div>
          <div className="winner-sub">Wins HORSE! Others spelled out.</div>
          <div className="winner-final">
            {validPlayers.map((name, pi) => (
              <div className={`winner-row${letters[pi] < 5 ? " top" : ""}`} key={pi}>
                <span>{name}</span>
                <HorseLetters count={letters[pi]} />
              </div>
            ))}
          </div>
          <button className="btn-primary" onClick={onBack}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  if (phase === "setup") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">🐴 HORSE</div>
        <div className="game-rules">
          <strong>How to play:</strong> The setter picks a climb and tries to flash it. If they flash it, all others must also flash it or earn a letter. If the setter doesn't flash, <em>they</em> get the letter. Spell H-O-R-S-E and you're out!
        </div>
        <div className="section-label">Players (2–4)</div>
        <PlayerSetup players={players} setPlayers={setPlayers} />
        <button className="btn-primary" disabled={validPlayers.length < 2} onClick={start}>Start Game →</button>
      </div>
    </div>
  );

  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="round-badge"><div className="round-dot" />Round {round}</div>
        <div className="climb-card">
          <div style={{ fontSize: 13, color: C.chalkDim, marginBottom: 4 }}>Setter this round</div>
          <div className="climb-grade" style={{ color: PLAYER_COLORS[setterIdx] }}>{validPlayers[setterIdx]}</div>
          <div className="climb-name">Pick any climb · Did you flash it?</div>
        </div>

        <div className="section-label">Step 1 — Setter's attempt</div>
        <div className="score-row" style={{ marginBottom: 14, borderColor: PLAYER_COLORS[setterIdx] + "66" }}>
          <div style={{ flex: 1, fontWeight: 600 }}>{validPlayers[setterIdx]} (setter)</div>
          <button className={`tool-btn${pendingFlash[setterIdx] === true ? " active-tool" : ""}`}
            style={{ "--tool-color": C.green }} onClick={() => recordFlash(setterIdx, true)}>✓ Flashed</button>
          <button className={`tool-btn${pendingFlash[setterIdx] === false ? " active-tool" : ""}`}
            style={{ "--tool-color": C.red }} onClick={() => recordFlash(setterIdx, false)}>✗ Fell</button>
        </div>

        {setterResponded && pendingFlash[setterIdx] === true && (
          <>
            <div className="section-label">Step 2 — Others must match</div>
            {validPlayers.map((name, pi) => pi === setterIdx || letters[pi] >= 5 ? null : (
              <div className="score-row" key={pi} style={{ marginBottom: 8, borderColor: PLAYER_COLORS[pi] + "44" }}>
                <div style={{ flex: 1, fontWeight: 600 }}>{name}</div>
                <div><HorseLetters count={letters[pi]} /></div>
                <button className={`tool-btn${pendingFlash[pi] === true ? " active-tool" : ""}`}
                  style={{ "--tool-color": C.green }} onClick={() => recordFlash(pi, true)}>✓ Flashed</button>
                <button className={`tool-btn${pendingFlash[pi] === false ? " active-tool" : ""}`}
                  style={{ "--tool-color": C.red }} onClick={() => recordFlash(pi, false)}>✗ Fell</button>
              </div>
            ))}
          </>
        )}

        {setterResponded && pendingFlash[setterIdx] === false && (
          <div style={{ background: C.red + "22", border: `1px solid ${C.red}44`, borderRadius: 12, padding: "12px 14px", marginBottom: 14, fontSize: 14, color: C.red }}>
            {validPlayers[setterIdx]} didn't flash — they earn a letter!
          </div>
        )}

        <div style={{ marginTop: 8 }}>
          {validPlayers.map((name, pi) => (
            <div className="score-row" key={pi} style={{ marginBottom: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: PLAYER_COLORS[pi], flexShrink: 0 }} />
              <div style={{ flex: 1, fontSize: 13 }}>{name}{letters[pi] >= 5 ? " 💀" : ""}</div>
              <HorseLetters count={letters[pi]} />
            </div>
          ))}
        </div>

        <div style={{ height: 12 }} />
        <button className="btn-primary"
          disabled={!setterResponded || (pendingFlash[setterIdx] === true && !allResponded)}
          onClick={submitRound}>
          Next Round →
        </button>
      </div>
    </div>
  );
}

function HorseLetters({ count }) {
  return (
    <div className="horse-letters">
      {WORD.split("").map((l, i) => (
        <div key={i} className={`horse-letter ${i < count ? "earned" : "empty"}`}>{l}</div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: ADD-ON / ELIMINATION (with canvas drawing)
// ════════════════════════════════════════════════════════════════════════════
function AddOnGame({ onBack }) {
  const [phase, setPhase] = useState("setup");
  const [players, setPlayers] = useState(["", ""]);
  const [mode, setMode] = useState("addon"); // addon | elimination
  const [tool, setTool] = useState("circle"); // circle | eliminate | erase
  const [image, setImage] = useState(null);
  const canvasRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const drawing = useRef(false);
  const startPt = useRef(null);
  const [round, setRound] = useState(1);
  const [activeIdx, setActiveIdx] = useState(0);
  const [scores, setScores] = useState([]);
  const [moves, setMoves] = useState([]); // for Add-On sequence
  const fileRef = useRef();

  const validPlayers = players.filter(p => p.trim());

  const start = () => {
    setScores(validPlayers.map(() => 0));
    setActiveIdx(0);
    setRound(1);
    setMoves([]);
    setPhase("play");
  };

  const loadImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImage(url);
  };

  // Canvas drawing helpers
  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - rect.left) * scaleX, y: (src.clientY - rect.top) * scaleY };
  };

  const onPointerDown = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    drawing.current = true;
    startPt.current = getPos(e, canvas);
  }, []);

  const onPointerUp = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas || !drawing.current || !startPt.current) return;
    drawing.current = false;
    const ctx = canvas.getContext("2d");
    const end = getPos(e, canvas);
    const cx = (startPt.current.x + end.x) / 2;
    const cy = (startPt.current.y + end.y) / 2;
    const rx = Math.abs(end.x - startPt.current.x) / 2;
    const ry = Math.abs(end.y - startPt.current.y) / 2;

    if (tool === "circle") {
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(rx, 10), Math.max(ry, 10), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tool === "eliminate") {
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(rx, 10), Math.max(ry, 10), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // X in center
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 8); ctx.lineTo(cx + 8, cy + 8);
      ctx.moveTo(cx + 8, cy - 8); ctx.lineTo(cx - 8, cy + 8);
      ctx.stroke();
    } else if (tool === "erase") {
      ctx.clearRect(cx - 30, cy - 30, 60, 60);
    }
    startPt.current = null;
  }, [tool]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  };

  // Add-On: record move
  const recordMove = (success) => {
    const newMoves = [...moves, { player: validPlayers[activeIdx], success }];
    setMoves(newMoves);
    const newScores = [...scores];
    if (success) newScores[activeIdx] += 1;
    setScores(newScores);
    setActiveIdx(i => (i + 1) % validPlayers.length);
    if ((activeIdx + 1) % validPlayers.length === 0) setRound(r => r + 1);
  };

  if (phase === "done") {
    const sorted = validPlayers.map((name, pi) => ({ name, score: scores[pi] })).sort((a, b) => b.score - a.score);
    sorted.forEach(s => addLeaderboardEntry({ player: s.name, game: mode === "addon" ? "Add-On" : "Elimination", score: `${s.score} pts` }));
    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="winner-screen">
          <div className="winner-trophy">{mode === "addon" ? "🧩" : "❌"}</div>
          <div className="winner-name">{sorted[0].name}</div>
          <div className="winner-sub">{mode === "addon" ? "Most moves completed!" : "Last one standing!"}</div>
          <div className="winner-final">
            {sorted.map((s, i) => (
              <div className={`winner-row${i === 0 ? " top" : ""}`} key={s.name}>
                <span>{["🥇", "🥈", "🥉"][i] || ""} {s.name}</span>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: C.blue }}>{s.score} pts</span>
              </div>
            ))}
          </div>
          <button className="btn-primary" onClick={onBack}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  if (phase === "setup") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">🧩 Add-On / Elimination</div>
        <div className="tab-row">
          <button className={`tab-btn${mode === "addon" ? " active-tab" : ""}`} onClick={() => setMode("addon")}>🧩 Add-On</button>
          <button className={`tab-btn${mode === "elimination" ? " active-tab" : ""}`} onClick={() => setMode("elimination")}>❌ Elimination</button>
        </div>
        <div className="game-rules">
          {mode === "addon"
            ? <><strong>Add-On:</strong> Players take turns adding one move to a sequence on the wall. Each player must repeat all previous moves <em>plus</em> add one new move. Miss the sequence and you're out! Circle holds on the photo to track the sequence.</>
            : <><strong>Elimination:</strong> Mark holds that are eliminated (can't be used) on the wall photo. Climb the problem using only legal holds. Last person to complete it wins.</>
          }
        </div>
        <div className="section-label">Players (2–4)</div>
        <PlayerSetup players={players} setPlayers={setPlayers} />
        <button className="btn-primary" disabled={validPlayers.length < 2} onClick={start}>Start Game →</button>
      </div>
    </div>
  );

  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="round-badge"><div className="round-dot" />Round {round}</div>

        {/* Wall photo + canvas */}
        <div className="section-label">Wall Photo (optional)</div>
        <div className="canvas-wrap">
          {image
            ? <div style={{ position: "relative" }}>
              <img src={image} alt="wall" style={{ width: "100%", display: "block", borderRadius: 12 }} />
              <canvas
                ref={canvasRef} width={800} height={600}
                className="draw-canvas"
                style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
                onMouseDown={onPointerDown} onMouseUp={onPointerUp}
                onTouchStart={onPointerDown} onTouchEnd={onPointerUp}
              />
            </div>
            : <div>
              <canvas ref={canvasRef} width={800} height={400} className="draw-canvas"
                style={{ background: C.surfaceHigh }}
                onMouseDown={onPointerDown} onMouseUp={onPointerUp}
                onTouchStart={onPointerDown} onTouchEnd={onPointerUp}
              />
            </div>
          }
        </div>

        <div className="tool-row">
          {[
            { id: "circle", label: "○ Add Hold", color: C.blue },
            { id: "eliminate", label: "✕ Eliminate", color: C.red },
            { id: "erase", label: "⌫ Erase", color: C.chalkDim },
          ].map(t => (
            <button key={t.id} className={`tool-btn${tool === t.id ? " active-tool" : ""}`}
              style={{ "--tool-color": t.color }} onClick={() => setTool(t.id)}>{t.label}</button>
          ))}
          <button className="tool-btn" style={{ "--tool-color": C.orange }} onClick={clearCanvas}>Clear All</button>
          <button className="tool-btn" style={{ "--tool-color": C.chalkDim }} onClick={() => fileRef.current?.click()}>📷 Photo</button>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={loadImage} />
        </div>

        <hr className="divider" />

        <div style={{ background: C.surface, border: `1px solid ${PLAYER_COLORS[activeIdx]}44`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: C.chalkDim, marginBottom: 4 }}>Current player</div>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 32, color: PLAYER_COLORS[activeIdx] }}>
            {validPlayers[activeIdx]}
          </div>
          <div style={{ fontSize: 13, color: C.chalkDim }}>
            {mode === "addon" ? "Complete the sequence + add your move" : "Complete the climb with only legal holds"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          <button className="btn-secondary" style={{ flex: 1, fontSize: 15 }} onClick={() => recordMove(false)}>✗ Failed</button>
          <button className="btn-primary" style={{ flex: 1, fontSize: 15, background: C.green }} onClick={() => recordMove(true)}>✓ Completed</button>
        </div>

        <div className="section-label">Scores</div>
        {validPlayers.map((name, pi) => (
          <div className="score-row" key={pi} style={{ marginBottom: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: PLAYER_COLORS[pi] }} />
            <div style={{ flex: 1, fontSize: 13 }}>{name}</div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: PLAYER_COLORS[pi] }}>{scores[pi]}</div>
          </div>
        ))}

        <hr className="divider" />
        <button className="btn-danger" style={{ width: "100%" }} onClick={() => setPhase("done")}>End Game & See Results</button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: DARTS
// ════════════════════════════════════════════════════════════════════════════
const CIRCUITS = [
  { id: "yellow",  label: "Yellow",  pts: 10,  color: "#FFD600", dot: "#FFD600" },
  { id: "green",   label: "Green",   pts: 20,  color: "#66BB6A", dot: "#66BB6A" },
  { id: "blue",    label: "Blue",    pts: 30,  color: "#42A5F5", dot: "#42A5F5" },
  { id: "red",     label: "Red",     pts: 50,  color: "#EF5350", dot: "#EF5350" },
  { id: "orange",  label: "Orange",  pts: 75,  color: "#FFA726", dot: "#FFA726" },
  { id: "purple",  label: "Purple",  pts: 100, color: "#AB47BC", dot: "#AB47BC" },
  { id: "black",   label: "Black",   pts: 150, color: "#E0E0E0", dot: "#333" },
];

function DartsGame({ onBack }) {
  const [phase, setPhase] = useState("setup"); // setup | play | done
  const [players, setPlayers] = useState(["", ""]);
  const [startScore, setStartScore] = useState(301);
  // remaining[pi] = current score remaining
  const [remaining, setRemaining] = useState([]);
  // turn state
  const [activeIdx, setActiveIdx] = useState(0);
  const [turnAttempts, setTurnAttempts] = useState([]); // [{circuit, result}] up to 3
  const [turnStartScore, setTurnStartScore] = useState(0);
  const [winner, setWinner] = useState(null);

  const validPlayers = players.filter(p => p.trim());

  const start = () => {
    if (validPlayers.length < 2) return;
    const init = validPlayers.map(() => startScore);
    setRemaining(init);
    setActiveIdx(0);
    setTurnAttempts([]);
    setTurnStartScore(startScore);
    setWinner(null);
    setPhase("play");
  };

  // Record result of one attempt (circuit chosen, hit or miss)
  const recordAttempt = (circuit, hit) => {
    if (turnAttempts.length >= 3) return;
    const pts = hit ? circuit.pts : 0;
    const newAttempts = [...turnAttempts, { circuit, hit, pts }];
    setTurnAttempts(newAttempts);

    // Tentatively apply points earned so far this turn
    const earned = newAttempts.reduce((a, b) => a + b.pts, 0);
    const newRemaining = turnStartScore - earned;

    if (newRemaining === 0) {
      // Exact finish — win!
      const updated = remaining.map((r, i) => i === activeIdx ? 0 : r);
      setRemaining(updated);
      setWinner(validPlayers[activeIdx]);
      validPlayers.forEach((name, pi) => {
        addLeaderboardEntry({ player: name, game: "Darts", score: pi === activeIdx ? "Winner 🎯" : `${updated[pi]} left` });
      });
      setPhase("done");
    } else if (newRemaining < 0) {
      // Bust — this attempt wasted, end turn immediately, reset to turn start
      setRemaining(r => r.map((v, i) => i === activeIdx ? turnStartScore : v));
      endTurn(newAttempts, true);
    }
    // else: continue, more attempts available
  };

  const endTurn = (attempts = turnAttempts, busted = false) => {
    let newRemaining = [...remaining];
    if (!busted) {
      const earned = attempts.reduce((a, b) => a + b.pts, 0);
      const result = turnStartScore - earned;
      if (result < 0) {
        // bust on manual end (shouldn't normally happen but safety net)
        newRemaining[activeIdx] = turnStartScore;
      } else {
        newRemaining[activeIdx] = result;
      }
      setRemaining(newRemaining);
    }
    const next = (activeIdx + 1) % validPlayers.length;
    setActiveIdx(next);
    setTurnStartScore(newRemaining[next] ?? remaining[next]);
    setTurnAttempts([]);
  };

  const canEndTurn = turnAttempts.length > 0 && turnAttempts.length < 3;
  const turnFull = turnAttempts.length >= 3;

  // Projected remaining after this turn
  const earned = turnAttempts.reduce((a, b) => a + b.pts, 0);
  const projected = turnStartScore - earned;
  const isBust = projected < 0;

  if (phase === "done") {
    const sorted = validPlayers.map((name, pi) => ({ name, rem: remaining[pi] })).sort((a, b) => a.rem - b.rem);
    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="winner-screen">
          <div className="winner-trophy">🎯</div>
          <div className="winner-name">{winner}</div>
          <div className="winner-sub">Hit exactly zero — bullseye!</div>
          <div className="winner-final">
            {sorted.map((s, i) => (
              <div className={`winner-row${s.rem === 0 ? " top" : ""}`} key={s.name}>
                <span>{s.rem === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i+1}`} {s.name}</span>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: s.rem === 0 ? C.green : C.chalkDim }}>
                  {s.rem === 0 ? "OUT" : `${s.rem} left`}
                </span>
              </div>
            ))}
          </div>
          <button className="btn-primary" onClick={onBack}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  if (phase === "setup") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">🎯 Darts</div>
        <div className="game-rules">
          <strong>How to play:</strong> Count down from your starting score to exactly zero. Each turn you get <strong>3 attempts</strong> — pick any circuit colour for each. Complete the climb = earn its points. Fall = zero for that attempt. If your score would go below zero, the whole turn is a <strong>bust</strong> and resets. First to hit exactly zero wins!
        </div>

        <div className="section-label">Circuit Points</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
          {CIRCUITS.map(c => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 5, background: C.surfaceHigh, border: `1px solid ${C.border}`, borderRadius: 20, padding: "5px 10px" }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: c.color, border: c.id === "black" ? `1px solid ${C.border}` : "none" }} />
              <span style={{ fontSize: 12, fontWeight: 600 }}>{c.label}</span>
              <span style={{ fontSize: 12, color: C.chalkDim }}>{c.pts}pts</span>
            </div>
          ))}
        </div>

        <div className="section-label">Starting Score</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {[201, 301, 501].map(n => (
            <button key={n} className={`tool-btn${startScore === n ? " active-tool" : ""}`}
              style={{ "--tool-color": C.blue, flex: 1 }} onClick={() => setStartScore(n)}>{n}</button>
          ))}
        </div>

        <div className="section-label">Players (2–4)</div>
        <PlayerSetup players={players} setPlayers={setPlayers} />
        <button className="btn-primary" disabled={validPlayers.length < 2} onClick={start}>Start Game →</button>
      </div>
    </div>
  );

  // ── Play phase ──
  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">

        {/* Active player card */}
        <div style={{ background: C.surface, border: `1px solid ${PLAYER_COLORS[activeIdx]}55`, borderRadius: 14, padding: "16px", marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: C.chalkDim, marginBottom: 2 }}>Your turn</div>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 30, color: PLAYER_COLORS[activeIdx], marginBottom: 6 }}>
            {validPlayers[activeIdx]}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 52, lineHeight: 1, color: isBust ? C.red : C.chalk }}>
              {isBust ? "BUST" : projected}
            </div>
            {!isBust && earned > 0 && (
              <div style={{ fontSize: 14, color: C.green }}>−{earned} this turn</div>
            )}
          </div>
          {isBust && (
            <div style={{ fontSize: 13, color: C.red, marginTop: 4 }}>Score resets to {turnStartScore}</div>
          )}
        </div>

        {/* Attempt slots */}
        <div className="section-label">Attempts this turn ({turnAttempts.length}/3)</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {[0,1,2].map(i => {
            const a = turnAttempts[i];
            return (
              <div key={i} style={{
                flex: 1, borderRadius: 10, padding: "10px 8px", textAlign: "center",
                background: a ? (a.hit ? C.green + "22" : C.red + "22") : C.surfaceHigh,
                border: `1px solid ${a ? (a.hit ? C.green : C.red) : C.border}`,
                fontSize: 12,
              }}>
                {a ? (
                  <>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, marginBottom: 3 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: a.circuit.color, border: a.circuit.id === "black" ? `1px solid ${C.border}` : "none" }} />
                      <span style={{ fontWeight: 600 }}>{a.circuit.label}</span>
                    </div>
                    <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: a.hit ? C.green : C.red }}>
                      {a.hit ? `+${a.pts}` : "0"}
                    </div>
                  </>
                ) : (
                  <div style={{ color: C.border, fontFamily: "'Bebas Neue', sans-serif", fontSize: 22 }}>—</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Circuit selector — only show if turn not full and not bust */}
        {!turnFull && !isBust && (
          <>
            <div className="section-label">Pick a circuit to attempt</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
              {CIRCUITS.map(c => {
                const wouldBust = projected - c.pts < 0;
                return (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, background: C.surfaceHigh, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ width: 12, height: 12, borderRadius: "50%", background: c.color, border: c.id === "black" ? `1px solid ${C.chalkDim}` : "none", flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{c.label}</span>
                      <span style={{ color: C.chalkDim, fontSize: 12, marginLeft: 8 }}>{c.pts} pts</span>
                      {wouldBust && <span style={{ color: C.red, fontSize: 11, marginLeft: 6 }}>· would bust</span>}
                    </div>
                    <button className="score-btn minus" style={{ width: "auto", padding: "0 10px", fontSize: 12, fontWeight: 700 }}
                      onClick={() => recordAttempt(c, false)}>✗ Fell</button>
                    <button className="score-btn plus" style={{ width: "auto", padding: "0 10px", fontSize: 12, fontWeight: 700 }}
                      onClick={() => recordAttempt(c, true)}>✓ Sent</button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* End turn / next player */}
        {(turnFull || isBust) && (
          <button className="btn-primary" style={{ marginBottom: 14 }} onClick={() => endTurn(turnAttempts, isBust)}>
            Next Player →
          </button>
        )}
        {canEndTurn && !isBust && (
          <button className="btn-secondary" style={{ width: "100%", marginBottom: 14 }} onClick={() => endTurn()}>
            End Turn Early (used {turnAttempts.length}/3)
          </button>
        )}

        <hr className="divider" />

        {/* Scoreboard */}
        <div className="section-label">Remaining</div>
        {validPlayers.map((name, pi) => {
          const rem = pi === activeIdx ? (isBust ? turnStartScore : projected) : remaining[pi];
          const pct = Math.max(0, Math.min(100, (rem / startScore) * 100));
          return (
            <div key={pi} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: PLAYER_COLORS[pi] }} />
                  <span style={{ fontSize: 13, fontWeight: pi === activeIdx ? 700 : 400 }}>{name}</span>
                  {pi === activeIdx && <span style={{ fontSize: 11, color: PLAYER_COLORS[pi], fontWeight: 700 }}>← playing</span>}
                </div>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: PLAYER_COLORS[pi] }}>{rem}</span>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: C.surfaceHigh, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: PLAYER_COLORS[pi], borderRadius: 3, transition: "width 0.3s" }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: MAKE YOUR OWN CLIMB
// ════════════════════════════════════════════════════════════════════════════

// Inverse scoring: attempts → points earned from circuit base value
function calcPoints(basePoints, attempts) {
  if (!attempts || attempts === 0) return 0;
  if (attempts === 1) return basePoints;           // flash = full
  if (attempts === 2) return Math.round(basePoints * 0.6);
  if (attempts === 3) return Math.round(basePoints * 0.35);
  if (attempts === 4) return Math.round(basePoints * 0.2);
  if (attempts === 5) return Math.round(basePoints * 0.1);
  return Math.round(basePoints * 0.05);           // 6+ = consolation
}

// Draw tool config
const DRAW_TOOLS = [
  { id: "start",  label: "🟢 Start",  color: "#66BB6A", lineColor: "#66BB6A", dash: [],     desc: "Start holds" },
  { id: "finish", label: "🔴 Finish", color: "#EF5350", lineColor: "#EF5350", dash: [],     desc: "Finish hold" },
  { id: "hold",   label: "🔵 Hold",   color: "#42A5F5", lineColor: "#42A5F5", dash: [],     desc: "Other holds" },
  { id: "erase",  label: "⌫ Erase",  color: C.chalkDim, lineColor: null,    dash: [],     desc: "Erase marks" },
];

function MakeYourOwnGame({ onBack }) {
  const [phase, setPhase] = useState("setup");   // setup | draw | play | done
  const [players, setPlayers] = useState(["", ""]);
  const [circuit, setCircuit] = useState(null);
  const [climbName, setClimbName] = useState("");
  const [image, setImage] = useState(null);
  const [drawTool, setDrawTool] = useState("start");
  // per-player: { attempts, topped, dnf }
  const [results, setResults] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [attemptInput, setAttemptInput] = useState("");

  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const drawing = useRef(false);
  const startPt = useRef(null);

  const validPlayers = players.filter(p => p.trim());

  // ── Canvas helpers ──
  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - rect.left) * scaleX, y: (src.clientY - rect.top) * scaleY };
  };

  const onPointerDown = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    drawing.current = true;
    startPt.current = getPos(e, canvas);
  }, []);

  const onPointerUp = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas || !drawing.current || !startPt.current) return;
    drawing.current = false;
    const ctx = canvas.getContext("2d");
    const end = getPos(e, canvas);
    const cx = (startPt.current.x + end.x) / 2;
    const cy = (startPt.current.y + end.y) / 2;
    const rx = Math.max(Math.abs(end.x - startPt.current.x) / 2, 12);
    const ry = Math.max(Math.abs(end.y - startPt.current.y) / 2, 12);

    const tool = DRAW_TOOLS.find(t => t.id === drawTool);

    if (drawTool === "erase") {
      ctx.clearRect(cx - 40, cy - 40, 80, 80);
    } else {
      ctx.strokeStyle = tool.lineColor;
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Label badge
      const label = drawTool === "start" ? "S" : drawTool === "finish" ? "F" : "";
      if (label) {
        ctx.fillStyle = tool.lineColor;
        ctx.beginPath();
        ctx.arc(cx + rx - 6, cy - ry + 6, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx + rx - 6, cy - ry + 6);
      }
    }
    startPt.current = null;
  }, [drawTool]);

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (c) c.getContext("2d").clearRect(0, 0, c.width, c.height);
  };

  const loadImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(URL.createObjectURL(file));
  };

  const startPlay = () => {
    setResults(validPlayers.map(() => ({ attempts: null, topped: false, dnf: false })));
    setActiveIdx(0);
    setAttemptInput("");
    setPhase("play");
  };

  const submitResult = (dnf = false) => {
    const attempts = dnf ? 0 : Math.max(1, parseInt(attemptInput) || 1);
    const newResults = results.map((r, i) =>
      i !== activeIdx ? r : { attempts: dnf ? 0 : attempts, topped: !dnf, dnf }
    );
    setResults(newResults);
    setAttemptInput("");

    if (activeIdx < validPlayers.length - 1) {
      setActiveIdx(i => i + 1);
    } else {
      // all done — save leaderboard
      const base = circuit?.pts ?? 0;
      newResults.forEach((r, pi) => {
        const pts = r.dnf ? 0 : calcPoints(base, r.attempts);
        addLeaderboardEntry({ player: validPlayers[pi], game: "Make Your Own", score: `${pts} pts` });
      });
      setPhase("done");
    }
  };

  // ── DONE screen ──
  if (phase === "done") {
    const base = circuit?.pts ?? 0;
    const scored = validPlayers.map((name, pi) => ({
      name,
      attempts: results[pi].attempts,
      dnf: results[pi].dnf,
      pts: results[pi].dnf ? 0 : calcPoints(base, results[pi].attempts),
    })).sort((a, b) => b.pts - a.pts || (a.attempts ?? 99) - (b.attempts ?? 99));
    const ranked = assignRanks(scored.map(s => ({ ...s, total: -s.pts })));

    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="winner-screen">
          <div className="winner-trophy">🏔️</div>
          <div className="winner-name">{scored[0].name}</div>
          <div className="winner-sub">
            {scored[0].dnf ? "Everyone DNF'd — impressive problem!" : `Topped in ${scored[0].attempts} ${scored[0].attempts === 1 ? "attempt" : "attempts"} · ${scored[0].pts} pts`}
          </div>
          <div className="winner-final">
            {ranked.map((s, i) => (
              <div className={`winner-row${i === 0 ? " top" : ""}`} key={s.name}>
                <div>
                  <div>{["🥇","🥈","🥉"][i] || `#${i+1}`} {s.name}</div>
                  <div style={{ fontSize: 11, color: C.chalkDim, marginTop: 2 }}>
                    {s.dnf ? "DNF" : `${s.attempts} ${s.attempts === 1 ? "attempt" : "attempts"}`}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: s.pts > 0 ? C.blue : C.chalkDim }}>{s.pts} pts</div>
                  {!s.dnf && s.attempts === 1 && <div style={{ fontSize: 11, color: C.green }}>⚡ Flash!</div>}
                </div>
              </div>
            ))}
          </div>
          {/* Points reference */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 16, textAlign: "left" }}>
            <div className="section-label" style={{ marginBottom: 8 }}>Points breakdown ({circuit?.label} · {circuit?.pts}pt base)</div>
            {[1,2,3,4,5,6].map(n => (
              <div key={n} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.chalkDim, marginBottom: 3 }}>
                <span>{n === 1 ? "Flash (1 attempt)" : `${n} attempts`}</span>
                <span style={{ color: C.chalk, fontWeight: 600 }}>{calcPoints(circuit?.pts ?? 0, n)} pts</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.chalkDim, marginTop: 2 }}>
              <span>DNF</span><span style={{ color: C.red, fontWeight: 600 }}>0 pts</span>
            </div>
          </div>
          <button className="btn-primary" onClick={onBack}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  // ── PLAY screen ──
  if (phase === "play") {
    const base = circuit?.pts ?? 0;
    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="game-page">
          {/* Climb summary */}
          <div style={{ background: C.surface, border: `1px solid ${circuit?.color ?? C.border}44`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: circuit?.color, border: circuit?.id === "black" ? `1px solid ${C.chalkDim}` : "none" }} />
              <span style={{ fontSize: 12, color: C.chalkDim, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{circuit?.label} Circuit · {base} pts base</span>
            </div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, color: C.chalk }}>{climbName || "Custom Climb"}</div>
          </div>

          {/* Points scale */}
          <div style={{ display: "flex", gap: 4, marginBottom: 16, overflowX: "auto", paddingBottom: 4 }}>
            {[1,2,3,4,5].map(n => (
              <div key={n} style={{ flex: "0 0 auto", background: C.surfaceHigh, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 10px", textAlign: "center", minWidth: 52 }}>
                <div style={{ fontSize: 10, color: C.chalkDim }}>{n === 1 ? "Flash" : `${n} tries`}</div>
                <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: n === 1 ? C.green : C.chalk }}>{calcPoints(base, n)}</div>
              </div>
            ))}
            <div style={{ flex: "0 0 auto", background: C.surfaceHigh, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 10px", textAlign: "center", minWidth: 52 }}>
              <div style={{ fontSize: 10, color: C.chalkDim }}>DNF</div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: C.red }}>0</div>
            </div>
          </div>

          {/* Active player */}
          <div style={{ background: C.surface, border: `1px solid ${PLAYER_COLORS[activeIdx]}55`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: C.chalkDim, marginBottom: 4 }}>Now attempting</div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 32, color: PLAYER_COLORS[activeIdx], marginBottom: 12 }}>
              {validPlayers[activeIdx]}
            </div>
            <div className="section-label">How many attempts to top?</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="number" min={1} max={99}
                className="num-input"
                style={{ width: 90, fontSize: 22, textAlign: "center", fontFamily: "'Bebas Neue', sans-serif" }}
                placeholder="—"
                value={attemptInput}
                onChange={e => setAttemptInput(e.target.value)}
              />
              <button className="btn-primary" style={{ flex: 1 }}
                disabled={!attemptInput || parseInt(attemptInput) < 1}
                onClick={() => submitResult(false)}>
                ✓ Topped
              </button>
            </div>
            <button className="btn-danger" style={{ width: "100%", marginTop: 10 }} onClick={() => submitResult(true)}>
              DNF — couldn't top it
            </button>
          </div>

          {/* Previous results */}
          {results.some(r => r.attempts !== null) && (
            <>
              <div className="section-label">Results so far</div>
              {validPlayers.map((name, pi) => {
                const r = results[pi];
                if (r.attempts === null) return null;
                const pts = r.dnf ? 0 : calcPoints(base, r.attempts);
                return (
                  <div className="score-row" key={pi} style={{ marginBottom: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: PLAYER_COLORS[pi] }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{name}</div>
                      <div style={{ fontSize: 11, color: C.chalkDim }}>{r.dnf ? "DNF" : `${r.attempts} ${r.attempts === 1 ? "attempt" : "attempts"}`}</div>
                    </div>
                    <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: pts > 0 ? C.blue : C.chalkDim }}>{pts} pts</div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    );
  }

  // ── DRAW screen ──
  if (phase === "draw") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text" style={{ fontSize: 32, marginBottom: 4 }}>Mark the Holds</div>
        <div style={{ fontSize: 13, color: C.chalkDim, marginBottom: 12 }}>
          Circle each hold — use green for starts, red for finish, blue for everything else.
        </div>

        {/* Legend */}
        <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
          {DRAW_TOOLS.filter(t => t.id !== "erase").map(t => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: C.chalkDim }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", border: `2px solid ${t.color}` }} />
              {t.desc}
            </div>
          ))}
        </div>

        {/* Tool selector */}
        <div className="tool-row">
          {DRAW_TOOLS.map(t => (
            <button key={t.id} className={`tool-btn${drawTool === t.id ? " active-tool" : ""}`}
              style={{ "--tool-color": t.color }} onClick={() => setDrawTool(t.id)}>{t.label}</button>
          ))}
          <button className="tool-btn" style={{ "--tool-color": C.orange }} onClick={clearCanvas}>Clear</button>
          <button className="tool-btn" style={{ "--tool-color": C.chalkDim }} onClick={() => fileRef.current?.click()}>📷 Photo</button>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={loadImage} />
        </div>

        {/* Canvas */}
        <div className="canvas-wrap">
          {image
            ? <div style={{ position: "relative" }}>
                <img src={image} alt="wall" style={{ width: "100%", display: "block" }} />
                <canvas ref={canvasRef} width={800} height={600}
                  className="draw-canvas"
                  style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
                  onMouseDown={onPointerDown} onMouseUp={onPointerUp}
                  onTouchStart={onPointerDown} onTouchEnd={onPointerUp}
                />
              </div>
            : <div>
                <canvas ref={canvasRef} width={800} height={400}
                  className="draw-canvas" style={{ background: C.surfaceHigh }}
                  onMouseDown={onPointerDown} onMouseUp={onPointerUp}
                  onTouchStart={onPointerDown} onTouchEnd={onPointerUp}
                />
                <div style={{ textAlign: "center", padding: "12px 0 16px", fontSize: 13, color: C.chalkDim }}>
                  Tap 📷 Photo to load a wall photo, or draw on the blank canvas
                </div>
              </div>
          }
        </div>

        <button className="btn-primary" style={{ marginTop: 8 }} onClick={startPlay}>
          Holds Marked — Start Climbing →
        </button>
      </div>
    </div>
  );

  // ── SETUP screen ──
  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">🎨 Make Your Own</div>
        <div className="game-rules">
          <strong>How to play:</strong> Set a custom climb by circling holds on a wall photo — mark start holds (green), finish hold (red), and all other holds (blue). Then everyone attempts it. Fewer attempts = more points. Flash it for full circuit value!
        </div>

        <div className="section-label">Climb Name (optional)</div>
        <input className="player-input" style={{ "--p-color": C.blue, width: "100%", marginBottom: 16 }}
          placeholder="e.g. The Overhang Problem"
          value={climbName} onChange={e => setClimbName(e.target.value)} maxLength={40} />

        <div className="section-label">Circuit Colour (difficulty & point value)</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
          {CIRCUITS.map(c => (
            <button key={c.id}
              onClick={() => setCircuit(c)}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                background: circuit?.id === c.id ? c.color + "22" : C.surfaceHigh,
                border: `1.5px solid ${circuit?.id === c.id ? c.color : C.border}`,
                borderRadius: 10, padding: "10px 14px", cursor: "pointer",
                transition: "all 0.15s",
              }}>
              <div style={{ width: 14, height: 14, borderRadius: "50%", background: c.color, border: c.id === "black" ? `1px solid ${C.chalkDim}` : "none", flexShrink: 0 }} />
              <span style={{ flex: 1, fontWeight: 600, fontSize: 14, color: C.chalk, textAlign: "left" }}>{c.label}</span>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, color: c.color }}>{c.pts} pts</div>
                <div style={{ fontSize: 10, color: C.chalkDim }}>flash = {c.pts} · 2nd = {Math.round(c.pts*0.6)} · 3rd = {Math.round(c.pts*0.35)}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="section-label">Players (2–4)</div>
        <PlayerSetup players={players} setPlayers={setPlayers} />

        <button className="btn-primary"
          disabled={!circuit || validPlayers.length < 2}
          onClick={() => setPhase("draw")}>
          Next — Mark the Holds →
        </button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: RAINBOW
// ════════════════════════════════════════════════════════════════════════════

// Rainbow arc SVG component
function RainbowArc({ sequence, results, currentIdx }) {
  // sequence: array of CIRCUITS entries in order (up then down)
  // results: array of { sent: bool|null, attempts: number } per step
  const W = 340, H = 200;
  const cx = W / 2, cy = H + 10;
  const totalBands = sequence.length;
  const bandWidth = 14;
  const gap = 1;

  // Build arcs from outermost (first circuit) to innermost (peak)
  // Each step in the sequence gets a band
  const arcs = sequence.map((circ, i) => {
    // radius: outermost band = largest radius
    const outerR = H - 10 - i * (bandWidth + gap);
    const innerR = outerR - bandWidth;
    if (innerR < 10) return null;

    const result = results[i];
    const isCurrent = i === currentIdx;
    const sent = result?.sent === true;
    const failed = result?.sent === false;

    const color = sent ? circ.color
      : failed ? "#333"
      : isCurrent ? circ.color + "55"
      : C.surfaceHigh;

    const stroke = isCurrent ? circ.color : sent ? circ.color : C.border;

    // SVG arc: semicircle from left to right
    const outerLeft  = `${cx - outerR},${cy}`;
    const outerRight = `${cx + outerR},${cy}`;
    const innerLeft  = `${cx - innerR},${cy}`;
    const innerRight = `${cx + innerR},${cy}`;

    const d = [
      `M ${outerLeft}`,
      `A ${outerR} ${outerR} 0 0 1 ${outerRight}`,
      `L ${innerRight}`,
      `A ${innerR} ${innerR} 0 0 0 ${innerLeft}`,
      "Z"
    ].join(" ");

    return { d, color, stroke, isCurrent, sent, failed, circ, i };
  }).filter(Boolean);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", marginBottom: 4 }}>
      {/* Ground line */}
      <line x1={20} y1={H - 2} x2={W - 20} y2={H - 2} stroke={C.border} strokeWidth={1} />

      {/* Bands — draw outermost first */}
      {[...arcs].reverse().map(arc => (
        <g key={arc.i}>
          <path d={arc.d} fill={arc.color} stroke={arc.stroke} strokeWidth={arc.isCurrent ? 2 : 0.5} />
          {/* Pulse ring on current */}
          {arc.isCurrent && !arc.sent && (
            <path d={arc.d} fill="none" stroke={arc.circ.color} strokeWidth={2} opacity={0.4}>
              <animate attributeName="opacity" values="0.4;0.9;0.4" dur="1.4s" repeatCount="indefinite" />
            </path>
          )}
          {/* ✓ on sent bands */}
          {arc.sent && (() => {
            const midR = (H - 10 - arc.i * (bandWidth + gap)) - bandWidth / 2;
            return (
              <text
                x={cx + midR * Math.cos(Math.PI * 0.25)}
                y={cy - midR * Math.sin(Math.PI * 0.25)}
                textAnchor="middle" dominantBaseline="middle"
                fontSize={9} fill="#fff" fontWeight="bold" opacity={0.9}
              >✓</text>
            );
          })()}
          {/* ✗ on failed bands */}
          {arc.failed && (() => {
            const midR = (H - 10 - arc.i * (bandWidth + gap)) - bandWidth / 2;
            return (
              <text
                x={cx + midR * Math.cos(Math.PI * 0.25)}
                y={cy - midR * Math.sin(Math.PI * 0.25)}
                textAnchor="middle" dominantBaseline="middle"
                fontSize={9} fill={C.red} fontWeight="bold"
              >✗</text>
            );
          })()}
        </g>
      ))}

      {/* Circuit colour dots legend along base */}
      {arcs.map(arc => {
        const outerR = H - 10 - arc.i * (bandWidth + gap);
        const innerR = outerR - bandWidth;
        const midR = (outerR + innerR) / 2;
        return (
          <text key={`lbl-${arc.i}`}
            x={cx - midR - 2} y={cy + 0}
            textAnchor="end" dominantBaseline="hanging"
            fontSize={7} fill={arc.sent ? arc.circ.color : C.chalkDim}
            fontFamily="Inter, sans-serif" fontWeight={arc.isCurrent ? "700" : "400"}
          >{arc.circ.label[0]}</text>
        );
      })}
    </svg>
  );
}

function RainbowGame({ onBack }) {
  const [phase, setPhase] = useState("setup"); // setup | play | done
  const [playerName, setPlayerName] = useState("");
  const [startIdx, setStartIdx] = useState(0);   // index into CIRCUITS
  const [endIdx, setEndIdx] = useState(5);         // index into CIRCUITS (inclusive)
  const [direction, setDirection] = useState("up-down"); // "up" | "up-down"

  // Sequence of circuit steps (up leg + optional down leg)
  const [sequence, setSequence] = useState([]);
  // results[i] = { sent: bool|null, attempts: number, attemptsUsed: number }
  const [results, setResults] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const MAX_ATTEMPTS = 3;

  const buildSequence = () => {
    const up = CIRCUITS.slice(startIdx, endIdx + 1);
    const down = direction === "up-down" ? CIRCUITS.slice(startIdx, endIdx).reverse() : [];
    return [...up, ...down];
  };

  const start = () => {
    if (!playerName.trim()) return;
    const seq = buildSequence();
    setSequence(seq);
    setResults(seq.map(() => ({ sent: null, attempts: 0 })));
    setCurrentIdx(0);
    setAttemptsUsed(0);
    setPhase("play");
  };

  const recordAttempt = (sent) => {
    const newUsed = attemptsUsed + 1;
    if (sent) {
      // Sent — mark and advance
      const newResults = results.map((r, i) =>
        i === currentIdx ? { sent: true, attemptsUsed: newUsed } : r
      );
      setResults(newResults);
      if (currentIdx + 1 >= sequence.length) {
        // Finished all steps!
        finishGame(newResults);
      } else {
        setCurrentIdx(i => i + 1);
        setAttemptsUsed(0);
      }
    } else {
      // Failed attempt
      if (newUsed >= MAX_ATTEMPTS) {
        // Out of attempts — mark failed, end run
        const newResults = results.map((r, i) =>
          i === currentIdx ? { sent: false, attemptsUsed: newUsed } : r
        );
        setResults(newResults);
        finishGame(newResults);
      } else {
        setAttemptsUsed(newUsed);
      }
    }
  };

  const finishGame = (finalResults) => {
    const sentCount = finalResults.filter(r => r.sent === true).length;
    const totalPts = finalResults.reduce((acc, r, i) => {
      if (!r.sent) return acc;
      return acc + calcPoints(sequence[i]?.pts ?? 0, r.attemptsUsed);
    }, 0);
    addLeaderboardEntry({ player: playerName.trim(), game: "Rainbow", score: `${sentCount}/${finalResults.length} · ${totalPts}pts` });
    setPhase("done");
  };

  // Derived
  const sentCount = results.filter(r => r.sent === true).length;
  const totalPossible = sequence.length;
  const totalPts = results.reduce((acc, r, i) => {
    if (!r.sent) return acc;
    return acc + calcPoints(sequence[i]?.pts ?? 0, r.attemptsUsed);
  }, 0);
  const currentCircuit = sequence[currentIdx];
  const isUpLeg = sequence.length > 0 && currentIdx <= (endIdx - startIdx);
  const peakLabel = CIRCUITS[endIdx]?.label;

  // ── DONE ──
  if (phase === "done") {
    const complete = results.every(r => r.sent === true);
    const stoppedAt = results.findIndex(r => r.sent === false);
    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="winner-screen">
          <div className="winner-trophy">{complete ? "🌈" : "⛅"}</div>
          <div className="winner-name" style={{ fontSize: 36 }}>{playerName.trim()}</div>
          <div className="winner-sub" style={{ marginBottom: 20 }}>
            {complete
              ? "Full rainbow complete! 🌈"
              : `Rainbow broke at ${sequence[stoppedAt]?.label ?? ""} · ${sentCount}/${totalPossible} sends`
            }
          </div>

          {/* Final arc */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "16px 16px 8px", marginBottom: 16 }}>
            <RainbowArc sequence={sequence} results={results} currentIdx={-1} />
          </div>

          {/* Score breakdown */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 16, textAlign: "left" }}>
            {results.map((r, i) => {
              if (r.sent === null) return null;
              const pts = r.sent ? calcPoints(sequence[i]?.pts ?? 0, r.attemptsUsed) : 0;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: sequence[i]?.color, flexShrink: 0 }} />
                  <div style={{ flex: 1, fontSize: 13 }}>
                    {sequence[i]?.label}
                    {i > (endIdx - startIdx) && <span style={{ fontSize: 11, color: C.chalkDim }}> ↓</span>}
                  </div>
                  <div style={{ fontSize: 12, color: C.chalkDim }}>
                    {r.sent ? `${r.attemptsUsed} ${r.attemptsUsed === 1 ? "try" : "tries"}` : "failed"}
                  </div>
                  <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, color: r.sent ? sequence[i]?.color : C.red, minWidth: 40, textAlign: "right" }}>
                    {r.sent ? `${pts}` : "—"}
                  </div>
                </div>
              );
            })}
            <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 8, paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Total</span>
              <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, color: C.blue }}>{totalPts} pts</span>
            </div>
          </div>

          <button className="btn-primary" onClick={onBack}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  // ── PLAY ──
  if (phase === "play") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">

        {/* Rainbow arc */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "16px 16px 8px", marginBottom: 14 }}>
          <RainbowArc sequence={sequence} results={results} currentIdx={currentIdx} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.chalkDim, paddingTop: 4 }}>
            <span>{CIRCUITS[startIdx]?.label}</span>
            <span style={{ color: C.chalk, fontWeight: 700 }}>↑ {peakLabel} ↑</span>
            {direction === "up-down" && <span>{CIRCUITS[startIdx]?.label}</span>}
          </div>
        </div>

        {/* Current step */}
        <div style={{ background: C.surface, border: `1.5px solid ${currentCircuit?.color}66`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: C.chalkDim, marginBottom: 2 }}>
            Step {currentIdx + 1} of {totalPossible} · {isUpLeg && currentIdx < endIdx - startIdx ? "↑ Going up" : currentIdx === endIdx - startIdx ? `↑ Peak` : "↓ Coming down"}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <div style={{ width: 18, height: 18, borderRadius: "50%", background: currentCircuit?.color, border: currentCircuit?.id === "black" ? `1px solid ${C.chalkDim}` : "none", flexShrink: 0 }} />
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 34, color: currentCircuit?.color }}>{currentCircuit?.label}</div>
            <div style={{ fontSize: 13, color: C.chalkDim, marginLeft: "auto" }}>{currentCircuit?.pts} pt base</div>
          </div>

          {/* Attempt pips */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
            <span style={{ fontSize: 12, color: C.chalkDim, marginRight: 4 }}>Attempts:</span>
            {[0,1,2].map(i => (
              <div key={i} style={{
                width: 28, height: 28, borderRadius: "50%",
                background: i < attemptsUsed ? C.red + "33" : C.surfaceHigh,
                border: `2px solid ${i < attemptsUsed ? C.red : C.border}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 13, color: i < attemptsUsed ? C.red : C.chalkDim, fontWeight: 700,
              }}>{i < attemptsUsed ? "✗" : i + 1}</div>
            ))}
            <span style={{ fontSize: 12, color: C.chalkDim, marginLeft: 4 }}>
              {MAX_ATTEMPTS - attemptsUsed} left
            </span>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={() => recordAttempt(false)}>✗ Fell</button>
            <button className="btn-primary" style={{ flex: 1, background: currentCircuit?.color }} onClick={() => recordAttempt(true)}>✓ Sent!</button>
          </div>

          {attemptsUsed > 0 && (
            <div style={{ fontSize: 12, color: C.chalkDim, textAlign: "center", marginTop: 8 }}>
              {attemptsUsed === 2 ? "⚠️ Last attempt — send it!" : `${attemptsUsed} attempt${attemptsUsed > 1 ? "s" : ""} used`}
            </div>
          )}
        </div>

        {/* Running score */}
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 11, color: C.chalkDim, marginBottom: 2 }}>Sends</div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: C.green }}>{sentCount}/{totalPossible}</div>
          </div>
          <div style={{ flex: 1, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px", textAlign: "center" }}>
            <div style={{ fontSize: 11, color: C.chalkDim, marginBottom: 2 }}>Points</div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: C.blue }}>{totalPts}</div>
          </div>
        </div>

        <hr className="divider" />
        <button className="btn-danger" style={{ width: "100%" }} onClick={() => finishGame(results)}>End Run Early</button>
      </div>
    </div>
  );

  // ── SETUP ──
  const validStart = startIdx < endIdx;
  const previewSeq = (() => {
    const up = CIRCUITS.slice(startIdx, endIdx + 1);
    const down = direction === "up-down" ? CIRCUITS.slice(startIdx, endIdx).reverse() : [];
    return [...up, ...down];
  })();

  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">🌈 Rainbow</div>
        <div className="game-rules">
          <strong>How to play:</strong> Climb through circuits in order, one at a time. You get <strong>3 attempts</strong> per circuit. Send it and move on — fall 3 times and your rainbow breaks there. Choose to go up only or up and back down for the full arc!
        </div>

        <div className="section-label">Your Name</div>
        <input className="player-input" style={{ "--p-color": C.blue, width: "100%", marginBottom: 16 }}
          placeholder="Enter your name"
          value={playerName} onChange={e => setPlayerName(e.target.value)} maxLength={20} />

        <div className="section-label">Direction</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button className={`tool-btn${direction === "up" ? " active-tool" : ""}`}
            style={{ "--tool-color": C.blue, flex: 1 }} onClick={() => setDirection("up")}>↑ Up only</button>
          <button className={`tool-btn${direction === "up-down" ? " active-tool" : ""}`}
            style={{ "--tool-color": C.blue, flex: 1 }} onClick={() => setDirection("up-down")}>↑↓ Up & back down</button>
        </div>

        <div className="section-label">Start Circuit</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          {CIRCUITS.map((c, i) => (
            <button key={c.id}
              className={`tool-btn${startIdx === i ? " active-tool" : ""}`}
              style={{ "--tool-color": c.color }}
              onClick={() => { setStartIdx(i); if (endIdx <= i) setEndIdx(Math.min(i + 1, CIRCUITS.length - 1)); }}>
              <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: c.color, marginRight: 5, border: c.id === "black" ? `1px solid ${C.chalkDim}` : "none" }} />
              {c.label}
            </button>
          ))}
        </div>

        <div className="section-label">Peak Circuit (top of rainbow)</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
          {CIRCUITS.map((c, i) => (
            <button key={c.id}
              className={`tool-btn${endIdx === i ? " active-tool" : ""}`}
              style={{ "--tool-color": c.color, opacity: i <= startIdx ? 0.3 : 1 }}
              disabled={i <= startIdx}
              onClick={() => setEndIdx(i)}>
              <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: c.color, marginRight: 5, border: c.id === "black" ? `1px solid ${C.chalkDim}` : "none" }} />
              {c.label}
            </button>
          ))}
        </div>

        {/* Live preview arc */}
        {validStart && (
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "16px 16px 8px", marginBottom: 16 }}>
            <div className="section-label" style={{ marginBottom: 8 }}>Preview — {previewSeq.length} climbs</div>
            <RainbowArc sequence={previewSeq} results={previewSeq.map(() => ({ sent: null }))} currentIdx={-1} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.chalkDim, paddingTop: 4 }}>
              <span>{CIRCUITS[startIdx]?.label}</span>
              <span>{CIRCUITS[endIdx]?.label} (peak)</span>
              {direction === "up-down" && <span>{CIRCUITS[startIdx]?.label}</span>}
            </div>
          </div>
        )}

        <button className="btn-primary" disabled={!validStart || !playerName.trim()} onClick={start}>
          Start Climbing 🌈
        </button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: SUMMIT
// ════════════════════════════════════════════════════════════════════════════
function SummitGame({ onBack }) {
  const [phase, setPhase] = useState("setup"); // setup | play | done
  const [players, setPlayers] = useState(["", ""]);
  const [winTarget, setWinTarget] = useState(5); // defences needed to win

  // Game state
  const [summitIdx, setSummitIdx] = useState(0);      // who holds the summit
  const [points, setPoints] = useState([]);            // defence points per player
  const [round, setRound] = useState(1);
  const [history, setHistory] = useState([]);          // log of events

  // Per-round tracking
  // phase: "summit-pick" → summit picks climb
  //        "challengers" → record each challenger's flash attempt
  //        "summit-defend" → if any challenger flashed, summit must respond
  const [roundPhase, setRoundPhase] = useState("summit-pick");
  const [climbLabel, setClimbLabel] = useState("");
  // challengerResults[pi] = true (flashed) | false (fell) | null (pending)
  const [challengerResults, setChallengerResults] = useState([]);
  // which challengers flashed this round
  const [flashers, setFlashers] = useState([]);
  const [summitDefended, setSummitDefended] = useState(null); // null | true | false

  const validPlayers = players.filter(p => p.trim());

  const start = () => {
    if (validPlayers.length < 2) return;
    setPoints(validPlayers.map(() => 0));
    setSummitIdx(0);
    setRound(1);
    setHistory([]);
    setRoundPhase("summit-pick");
    setClimbLabel("");
    setChallengerResults(validPlayers.map(() => null));
    setFlashers([]);
    setSummitDefended(null);
    setPhase("play");
  };

  const confirmClimb = () => {
    setChallengerResults(validPlayers.map(() => null));
    setFlashers([]);
    setSummitDefended(null);
    setRoundPhase("challengers");
  };

  const recordChallenger = (pi, flashed) => {
    setChallengerResults(r => r.map((v, i) => i === pi ? flashed : v));
  };

  const allChallengersRecorded = () =>
    validPlayers.every((_, pi) => pi === summitIdx || challengerResults[pi] !== null);

  const submitChallengerRound = () => {
    const newFlashers = validPlayers
      .map((_, pi) => pi)
      .filter(pi => pi !== summitIdx && challengerResults[pi] === true);
    setFlashers(newFlashers);

    if (newFlashers.length === 0) {
      // Nobody flashed — summit defends by default, earns a point
      const newPoints = points.map((p, i) => i === summitIdx ? p + 1 : p);
      setPoints(newPoints);
      setHistory(h => [...h, {
        round, summit: validPlayers[summitIdx], climb: climbLabel || "unnamed",
        result: "No challengers flashed — summit holds! +1 defence",
        newSummit: validPlayers[summitIdx],
      }]);
      checkWin(newPoints, summitIdx);
    } else {
      // Summit must defend
      setRoundPhase("summit-defend");
    }
  };

  const submitSummitDefence = (defended) => {
    setSummitDefended(defended);
    let newPoints = [...points];
    let newSummitIdx = summitIdx;

    if (defended) {
      // Summit held — earn a point per flasher beaten
      newPoints[summitIdx] += flashers.length;
      setHistory(h => [...h, {
        round, summit: validPlayers[summitIdx], climb: climbLabel || "unnamed",
        result: `Defended against ${flashers.length} challenger${flashers.length > 1 ? "s" : ""}! +${flashers.length} pts`,
        newSummit: validPlayers[summitIdx],
      }]);
    } else {
      // Summit falls — crown passes to first flasher
      newSummitIdx = flashers[0];
      setHistory(h => [...h, {
        round, summit: validPlayers[summitIdx], climb: climbLabel || "unnamed",
        result: `Summit fell! Crown passes to ${validPlayers[newSummitIdx]}`,
        newSummit: validPlayers[newSummitIdx],
      }]);
    }

    setPoints(newPoints);
    checkWin(newPoints, newSummitIdx, defended ? summitIdx : newSummitIdx);
  };

  const checkWin = (newPoints, nextSummitIdx, overrideSummit) => {
    const winner = newPoints.findIndex(p => p >= winTarget);
    if (winner >= 0) {
      addLeaderboardEntry({ player: validPlayers[winner], game: "Summit", score: `${newPoints[winner]} defences` });
      validPlayers.forEach((name, pi) => {
        if (pi !== winner) addLeaderboardEntry({ player: name, game: "Summit", score: `${newPoints[pi]} defences` });
      });
      setPhase("done");
      return;
    }
    // Next round
    setSummitIdx(overrideSummit ?? nextSummitIdx);
    setRound(r => r + 1);
    setRoundPhase("summit-pick");
    setClimbLabel("");
    setChallengerResults(validPlayers.map(() => null));
    setFlashers([]);
    setSummitDefended(null);
  };

  const summitColor = PLAYER_COLORS[summitIdx] ?? C.blue;

  // ── DONE ──
  if (phase === "done") {
    const sorted = validPlayers.map((name, pi) => ({ name, pts: points[pi] })).sort((a, b) => b.pts - a.pts);
    return (
      <div>
        <NavBar onBack={onBack} />
        <div className="winner-screen">
          <div className="winner-trophy">🏔️</div>
          <div className="winner-name">{sorted[0].name}</div>
          <div className="winner-sub">{sorted[0].pts} defences — reaches the Summit!</div>
          <div className="winner-final">
            {sorted.map((s, i) => (
              <div className={`winner-row${i === 0 ? " top" : ""}`} key={s.name}>
                <span>{["🥇","🥈","🥉"][i] || `#${i+1}`} {s.name}</span>
                <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: i === 0 ? C.yellow : C.chalkDim }}>
                  {s.pts} pts
                </span>
              </div>
            ))}
          </div>
          {/* History log */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 16, textAlign: "left", maxHeight: 200, overflowY: "auto" }}>
            <div className="section-label" style={{ marginBottom: 8 }}>Round History</div>
            {history.map((h, i) => (
              <div key={i} style={{ fontSize: 12, color: C.chalkDim, marginBottom: 6, paddingBottom: 6, borderBottom: i < history.length - 1 ? `1px solid ${C.border}` : "none" }}>
                <span style={{ color: C.chalk, fontWeight: 600 }}>R{h.round} · {h.summit}</span> set "{h.climb}"
                <div style={{ marginTop: 2 }}>{h.result}</div>
              </div>
            ))}
          </div>
          <button className="btn-primary" onClick={onBack}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  // ── PLAY ──
  if (phase === "play") return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">

        {/* Summit holder banner */}
        <div style={{ background: `linear-gradient(135deg, ${summitColor}22, transparent)`, border: `1.5px solid ${summitColor}55`, borderRadius: 14, padding: "12px 16px", marginBottom: 14, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 28 }}>🏔️</div>
          <div>
            <div style={{ fontSize: 11, color: C.chalkDim, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>At the Summit</div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: summitColor, lineHeight: 1.1 }}>{validPlayers[summitIdx]}</div>
          </div>
          <div style={{ marginLeft: "auto", textAlign: "right" }}>
            <div style={{ fontSize: 11, color: C.chalkDim }}>Round</div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: C.chalk }}>{round}</div>
          </div>
        </div>

        {/* Points row */}
        <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
          {validPlayers.map((name, pi) => (
            <div key={pi} style={{
              flex: 1, background: C.surface,
              border: `1px solid ${pi === summitIdx ? PLAYER_COLORS[pi] : C.border}`,
              borderRadius: 10, padding: "8px 6px", textAlign: "center",
            }}>
              <div style={{ fontSize: 10, color: PLAYER_COLORS[pi], fontWeight: 700, marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {pi === summitIdx ? "👑 " : ""}{name.split(" ")[0]}
              </div>
              {/* Progress bar toward win target */}
              <div style={{ height: 4, borderRadius: 2, background: C.surfaceHigh, margin: "4px 0", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.min(100, (points[pi] / winTarget) * 100)}%`, background: PLAYER_COLORS[pi], borderRadius: 2, transition: "width 0.3s" }} />
              </div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: PLAYER_COLORS[pi] }}>{points[pi]}</div>
              <div style={{ fontSize: 9, color: C.chalkDim }}>of {winTarget}</div>
            </div>
          ))}
        </div>

        {/* ── Phase: Summit picks climb ── */}
        {roundPhase === "summit-pick" && (
          <div style={{ background: C.surface, border: `1px solid ${summitColor}44`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: C.chalkDim, marginBottom: 8 }}>
              <strong style={{ color: summitColor }}>{validPlayers[summitIdx]}</strong>, you hold the Summit — pick any climb to defend it.
            </div>
            <div className="section-label">Name the climb (optional)</div>
            <input className="player-input" style={{ "--p-color": summitColor, width: "100%", marginBottom: 12 }}
              placeholder="e.g. The Slab, Red #4…"
              value={climbLabel} onChange={e => setClimbLabel(e.target.value)} maxLength={40} />
            <button className="btn-primary" style={{ background: summitColor }} onClick={confirmClimb}>
              Climb Set — Let the Challengers Go →
            </button>
          </div>
        )}

        {/* ── Phase: Challengers attempt ── */}
        {roundPhase === "challengers" && (
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: C.chalkDim, marginBottom: 12 }}>
              Challengers: attempt <strong style={{ color: C.chalk }}>"{climbLabel || "the climb"}"</strong> — did you flash it?
            </div>
            {validPlayers.map((name, pi) => {
              if (pi === summitIdx) return null;
              const result = challengerResults[pi];
              return (
                <div key={pi} className="score-row" style={{ marginBottom: 8, borderColor: PLAYER_COLORS[pi] + "44" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: PLAYER_COLORS[pi], flexShrink: 0 }} />
                  <div style={{ flex: 1, fontWeight: 600 }}>{name}</div>
                  <button className={`tool-btn${result === true ? " active-tool" : ""}`}
                    style={{ "--tool-color": C.green }} onClick={() => recordChallenger(pi, true)}>✓ Flashed</button>
                  <button className={`tool-btn${result === false ? " active-tool" : ""}`}
                    style={{ "--tool-color": C.red }} onClick={() => recordChallenger(pi, false)}>✗ Fell</button>
                </div>
              );
            })}
            <button className="btn-primary" disabled={!allChallengersRecorded()} onClick={submitChallengerRound} style={{ marginTop: 8 }}>
              Submit Results →
            </button>
          </div>
        )}

        {/* ── Phase: Summit defends ── */}
        {roundPhase === "summit-defend" && (
          <div style={{ background: C.surface, border: `1.5px solid ${summitColor}66`, borderRadius: 14, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 13, color: C.chalkDim, marginBottom: 4 }}>
              {flashers.length === 1
                ? <><strong style={{ color: PLAYER_COLORS[flashers[0]] }}>{validPlayers[flashers[0]]}</strong> flashed it!</>
                : <><strong style={{ color: C.yellow }}>{flashers.length} challengers</strong> flashed it!</>
              } <strong style={{ color: summitColor }}>{validPlayers[summitIdx]}</strong>, defend your Summit.
            </div>
            <div style={{ background: C.surfaceHigh, borderRadius: 10, padding: "10px 12px", marginBottom: 14, fontSize: 13 }}>
              <span style={{ color: C.chalkDim }}>Climb: </span>
              <span style={{ fontWeight: 600 }}>{climbLabel || "unnamed"}</span>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn-secondary" style={{ flex: 1 }} onClick={() => submitSummitDefence(false)}>✗ Fell — Crown passes</button>
              <button className="btn-primary" style={{ flex: 1, background: summitColor }} onClick={() => submitSummitDefence(true)}>✓ Defended!</button>
            </div>
          </div>
        )}

        {/* Recent history */}
        {history.length > 0 && (
          <>
            <div className="section-label">Recent</div>
            {[...history].reverse().slice(0, 3).map((h, i) => (
              <div key={i} style={{ fontSize: 12, color: C.chalkDim, marginBottom: 6, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px" }}>
                <span style={{ color: C.chalk, fontWeight: 600 }}>R{h.round}</span> · {h.result}
              </div>
            ))}
          </>
        )}

        <hr className="divider" />
        <button className="btn-danger" style={{ width: "100%" }} onClick={() => setPhase("done")}>End Game & See Results</button>
      </div>
    </div>
  );

  // ── SETUP ──
  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        <div className="game-page-title bebas chalk-text">🏔️ Summit</div>
        <div className="game-rules">
          <strong>How to play:</strong> The Summit holder picks a climb. Challengers each attempt to flash it. If any challenger flashes, the Summit holder must match it to defend — fail and the crown passes. Every successful defence earns a point. First to <strong>{winTarget} defences</strong> wins.
        </div>

        <div className="section-label">Win Target (defences needed)</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {[3, 5, 7, 10].map(n => (
            <button key={n} className={`tool-btn${winTarget === n ? " active-tool" : ""}`}
              style={{ "--tool-color": C.blue, flex: 1 }} onClick={() => setWinTarget(n)}>{n}</button>
          ))}
        </div>

        <div className="section-label">Players (2–4)</div>
        <PlayerSetup players={players} setPlayers={setPlayers} />

        <div style={{ background: C.surfaceHigh, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: C.chalkDim }}>
          💡 The first player listed starts at the Summit for round 1.
        </div>

        <button className="btn-primary" disabled={validPlayers.length < 2} onClick={start}>
          Start Game →
        </button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// GAME: SEND (Kids Bingo)
// ════════════════════════════════════════════════════════════════════════════

const HOLD_COLOURS = [
  { label: "yellow",  hex: "#FFD600" },
  { label: "green",   hex: "#66BB6A" },
  { label: "blue",    hex: "#42A5F5" },
  { label: "red",     hex: "#EF5350" },
  { label: "orange",  hex: "#FFA726" },
  { label: "pink",    hex: "#F06292" },
  { label: "purple",  hex: "#AB47BC" },
  { label: "white",   hex: "#F0EDE8" },
  { label: "black",   hex: "#555"    },
];

// Base pool of achievements
const BASE_ACHIEVEMENTS = [
  { id: "halfway",    emoji: "⬆️",  label: "Halfway!",           desc: "Got halfway up a climb" },
  { id: "top",        emoji: "🙌",  label: "Reached the top!",   desc: "Made it all the way up" },
  { id: "friend",     emoji: "🤝",  label: "New friend!",        desc: "Made a new friend at the gym" },
  { id: "highfive",   emoji: "✋",  label: "High five!",         desc: "Got a high five" },
  { id: "fivecolours",emoji: "🌈",  label: "5 colours!",         desc: "Found 5 different coloured holds" },
  { id: "autobelay",  emoji: "🪝",  label: "Auto-belay!",        desc: "Used an auto-belay" },
  { id: "tall",       emoji: "📏",  label: "Taller than me!",    desc: "Climbed higher than you are tall" },
  { id: "grade4",     emoji: "4️⃣",  label: "Climbed a 4!",       desc: "Completed a grade 4 climb" },
  { id: "grade5",     emoji: "5️⃣",  label: "Climbed a 5!",       desc: "Completed a grade 5 climb" },
  { id: "traverse",   emoji: "↔️",  label: "Traverse!",          desc: "Crossed the traverse wall" },
  { id: "chalk",      emoji: "🤌",  label: "Used chalk!",        desc: "Chalked up like a real climber" },
  { id: "rest",       emoji: "💪",  label: "Shook it out!",      desc: "Rested on the wall and kept going" },
  { id: "fell",       emoji: "😄",  label: "Fell & smiled!",     desc: "Fell off and laughed about it" },
  { id: "cheered",    emoji: "📣",  label: "Cheered someone!",   desc: "Cheered on another climber" },
];

// Colour-hold achievements (weighted to appear more often — 3 slots)
function buildColourAchievements(count) {
  const shuffled = [...HOLD_COLOURS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map(c => ({
    id: `colour_${c.label}`,
    emoji: "🔵",
    label: `${c.label} hold!`,
    desc: `Climbed something with a ${c.label} hold`,
    holdColour: c.hex,
    holdLabel: c.label,
  }));
}

function buildSendCard() {
  // 4x4 = 16 squares. Reserve 3 for colour achievements, fill rest from base pool
  const colourSquares = buildColourAchievements(3);
  const baseShuffled = [...BASE_ACHIEVEMENTS].sort(() => Math.random() - 0.5).slice(0, 13);
  const all = [...colourSquares, ...baseShuffled].sort(() => Math.random() - 0.5);
  return all.slice(0, 16);
}

// Check if any row or column is complete (win condition)
function checkSendWin(completed) {
  // completed: Set of indices (0–15) in a 4x4 grid
  for (let r = 0; r < 4; r++) {
    if ([0,1,2,3].every(c => completed.has(r * 4 + c))) return true; // row
    if ([0,1,2,3].every(c => completed.has(c * 4 + r))) return true; // col
  }
  return false;
}

// Confetti burst component
function ConfettiBurst({ active }) {
  if (!active) return null;
  const pieces = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    color: ["#FFD600","#66BB6A","#42A5F5","#EF5350","#FFA726","#F06292","#AB47BC"][i % 7],
    x: (Math.random() - 0.5) * 160,
    y: -(40 + Math.random() * 80),
    r: Math.random() * 360,
    size: 6 + Math.random() * 6,
  }));
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {pieces.map(p => (
        <div key={p.id} style={{
          position: "absolute",
          width: p.size, height: p.size,
          background: p.color,
          borderRadius: Math.random() > 0.5 ? "50%" : 2,
          transform: `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg)`,
          animation: `confetti-fall 0.9s ease-out forwards`,
          animationDelay: `${Math.random() * 0.2}s`,
        }} />
      ))}
      <style>{`
        @keyframes confetti-fall {
          0%   { opacity: 1; transform: translate(0,0) rotate(0deg) scale(1); }
          100% { opacity: 0; transform: translate(var(--tx,40px), 120px) rotate(720deg) scale(0.3); }
        }
      `}</style>
    </div>
  );
}

// Star burst stamp for completed squares
function StampStar({ colour }) {
  return (
    <div style={{
      position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
      background: colour ? colour + "cc" : "#FFD600cc",
      borderRadius: 12,
      animation: "stamp-in 0.35s cubic-bezier(0.34,1.56,0.64,1) forwards",
      zIndex: 2,
    }}>
      <div style={{ fontSize: 32, filter: "drop-shadow(0 2px 4px #0006)" }}>⭐</div>
      <style>{`
        @keyframes stamp-in {
          0%   { opacity: 0; transform: scale(2.2) rotate(-15deg); }
          60%  { opacity: 1; transform: scale(0.9) rotate(4deg); }
          100% { opacity: 1; transform: scale(1) rotate(0deg); }
        }
      `}</style>
    </div>
  );
}

function SendGame({ onBack }) {
  const [phase, setPhase] = useState("setup");
  const [playerName, setPlayerName] = useState("");
  const [card, setCard] = useState([]);
  const [completed, setCompleted] = useState(new Set());
  const [justStamped, setJustStamped] = useState(null); // index of last stamped
  const [showConfetti, setShowConfetti] = useState(false);
  const [won, setWon] = useState(false);
  const [winLine, setWinLine] = useState(null); // "row-0", "col-2" etc.

  const start = () => {
    if (!playerName.trim()) return;
    setCard(buildSendCard());
    setCompleted(new Set());
    setJustStamped(null);
    setShowConfetti(false);
    setWon(false);
    setWinLine(null);
    setPhase("play");
  };

  const tapSquare = (idx) => {
    if (completed.has(idx)) return; // already done
    const newCompleted = new Set(completed);
    newCompleted.add(idx);
    setCompleted(newCompleted);
    setJustStamped(idx);

    // Trigger confetti
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 1200);

    // Check win
    if (checkSendWin(newCompleted)) {
      setTimeout(() => {
        setWon(true);
        addLeaderboardEntry({ player: playerName.trim(), game: "SEND", score: `${newCompleted.size}/16 squares` });
      }, 600);
    }
  };

  const SEND_LETTERS = ["S","E","N","D"];
  const completedInCol = (col) => [0,1,2,3].every(r => completed.has(r * 4 + col));
  const completedInRow = (row) => [0,1,2,3].every(c => completed.has(row * 4 + c));

  // ── DONE (won) overlay ──
  if (phase === "play" && won) {
    return (
      <div>
        <NavBar onBack={onBack} />
        <ConfettiBurst active={true} />
        <div className="winner-screen">
          <div style={{ fontSize: 80, marginBottom: 8, animation: "bounce-in 0.5s cubic-bezier(0.34,1.56,0.64,1)" }}>🌟</div>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 64, color: C.yellow, letterSpacing: "0.1em" }}>SEND!</div>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 28, color: C.chalk, marginBottom: 6 }}>{playerName}!</div>
          <div style={{ fontSize: 16, color: C.chalkDim, marginBottom: 24 }}>You got a line — you're a real climber! 🧗</div>

          {/* Mini completed card */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, marginBottom: 24, maxWidth: 260, margin: "0 auto 24px" }}>
            {card.map((sq, i) => (
              <div key={i} style={{
                aspectRatio: "1", borderRadius: 8,
                background: completed.has(i) ? (sq.holdColour || C.green) + "88" : C.surfaceHigh,
                border: `1px solid ${completed.has(i) ? (sq.holdColour || C.green) : C.border}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16,
              }}>{completed.has(i) ? "⭐" : sq.emoji}</div>
            ))}
          </div>

          <button className="btn-primary" style={{ background: C.yellow, color: "#111", fontWeight: 800, fontSize: 18, marginBottom: 10 }}
            onClick={() => { setPhase("setup"); setPlayerName(""); }}>
            Play Again! 🎉
          </button>
          <button className="btn-secondary" style={{ width: "100%" }} onClick={onBack}>Back to Dashboard</button>
        </div>
        <style>{`@keyframes bounce-in { 0%{transform:scale(0)} 70%{transform:scale(1.2)} 100%{transform:scale(1)} }`}</style>
      </div>
    );
  }

  // ── PLAY ──
  if (phase === "play") return (
    <div>
      <NavBar onBack={onBack} />
      <ConfettiBurst active={showConfetti} />

      <div style={{ padding: "12px 16px 0" }}>
        {/* SEND header letters */}
        <div style={{ display: "flex", justifyContent: "space-around", marginBottom: 8 }}>
          {SEND_LETTERS.map((l, ci) => (
            <div key={l} style={{
              fontFamily: "'Bebas Neue', sans-serif", fontSize: 28,
              color: completedInCol(ci) ? C.yellow : C.chalkDim,
              transition: "color 0.3s",
              textShadow: completedInCol(ci) ? `0 0 12px ${C.yellow}` : "none",
            }}>{l}</div>
          ))}
        </div>

        {/* 4x4 grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
          {card.map((sq, idx) => {
            const done = completed.has(idx);
            const isStamped = justStamped === idx;
            const accentColor = sq.holdColour || C.green;
            const rowComplete = completedInRow(Math.floor(idx / 4));

            return (
              <div
                key={idx}
                onClick={() => !done && tapSquare(idx)}
                style={{
                  position: "relative",
                  aspectRatio: "1",
                  borderRadius: 12,
                  background: done
                    ? accentColor + "33"
                    : rowComplete ? C.surfaceHigh : C.surface,
                  border: `2px solid ${done ? accentColor : C.border}`,
                  display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center",
                  padding: 4, cursor: done ? "default" : "pointer",
                  transition: "transform 0.1s, border-color 0.2s",
                  transform: done ? "scale(1)" : "scale(1)",
                  boxShadow: done ? `0 0 10px ${accentColor}44` : "none",
                  userSelect: "none",
                  WebkitUserSelect: "none",
                }}
              >
                {/* Colour dot for hold-colour squares */}
                {sq.holdColour && !done && (
                  <div style={{
                    position: "absolute", top: 5, right: 5,
                    width: 8, height: 8, borderRadius: "50%",
                    background: sq.holdColour,
                    border: sq.holdLabel === "white" ? "1px solid #666" : "none",
                  }} />
                )}

                {done
                  ? <StampStar colour={accentColor} />
                  : <>
                    <div style={{ fontSize: sq.holdColour ? 22 : 24, marginBottom: 2, lineHeight: 1 }}>
                      {sq.holdColour
                        ? <span style={{ fontSize: 22 }}>🪨</span>
                        : sq.emoji}
                    </div>
                    <div style={{
                      fontSize: 9, fontWeight: 700, textAlign: "center", lineHeight: 1.25,
                      color: C.chalk, padding: "0 2px",
                    }}>
                      {sq.holdColour
                        ? <><span style={{ color: sq.holdColour, fontWeight: 800 }}>{sq.holdLabel}</span>{"\n"}hold!</>
                        : sq.label}
                    </div>
                  </>
                }
              </div>
            );
          })}
        </div>

        {/* Progress — show best row or column completion */}
        {(() => {
          let best = 0;
          let bestLabel = "";
          for (let r = 0; r < 4; r++) {
            const rowCount = [0,1,2,3].filter(c => completed.has(r * 4 + c)).length;
            if (rowCount > best) { best = rowCount; bestLabel = `Row ${r + 1}`; }
          }
          for (let c = 0; c < 4; c++) {
            const colCount = [0,1,2,3].filter(r => completed.has(r * 4 + c)).length;
            if (colCount > best) { best = colCount; bestLabel = SEND_LETTERS[c]; }
          }
          return (
            <div style={{ marginTop: 12, marginBottom: 4 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ fontSize: 13, color: C.chalkDim }}>
                  Best line: <span style={{ color: C.chalk, fontWeight: 700 }}>{best} / 4</span>
                  {bestLabel ? <span style={{ color: C.chalkDim }}> ({bestLabel})</span> : ""}
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.yellow }}>{playerName} 🌟</div>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: C.surfaceHigh, overflow: "hidden", marginBottom: 16 }}>
                <div style={{ height: "100%", width: `${(best / 4) * 100}%`, background: `linear-gradient(90deg, ${C.blue}, ${C.yellow})`, borderRadius: 3, transition: "width 0.4s" }} />
              </div>
            </div>
          );
        })()}

        <div style={{ fontSize: 12, color: C.chalkDim, textAlign: "center", marginBottom: 16 }}>
          Tap a square when you've done it! ☝️
        </div>
      </div>
    </div>
  );

  // ── SETUP ──
  return (
    <div>
      <NavBar onBack={onBack} />
      <div className="game-page">
        {/* Big fun title */}
        <div style={{ textAlign: "center", marginBottom: 20, paddingTop: 8 }}>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 72, letterSpacing: "0.12em", lineHeight: 1,
            background: `linear-gradient(135deg, #FFD600, #FFA726, #EF5350, #AB47BC, #42A5F5, #66BB6A)`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
          }}>SEND</div>
          <div style={{ fontSize: 14, color: C.chalkDim, marginTop: 4 }}>A climbing adventure for kids! 🧗</div>
        </div>

        <div className="game-rules" style={{ fontSize: 14, lineHeight: 1.7 }}>
          Complete a row or column on your card to win! Tap each square when you've done the challenge. A new card every game!
        </div>

        <div style={{ marginTop: 20, marginBottom: 8 }} className="section-label">What's your name? 👇</div>
        <input
          className="player-input"
          style={{ "--p-color": C.yellow, width: "100%", fontSize: 20, padding: "14px 16px", textAlign: "center", fontWeight: 700, marginBottom: 20 }}
          placeholder="Type your name!"
          value={playerName}
          onChange={e => setPlayerName(e.target.value)}
          maxLength={16}
        />

        {/* Preview mini grid */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px", marginBottom: 20, textAlign: "center" }}>
          <div style={{ fontSize: 12, color: C.chalkDim, marginBottom: 10 }}>Here's what your card might look like!</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, maxWidth: 220, margin: "0 auto" }}>
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i} style={{ aspectRatio: "1", borderRadius: 8, background: C.surfaceHigh, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>
                {["🧗","🌈","✋","🤝","🙌","🤌","📏","4️⃣","5️⃣","↔️","🪝","💪","😄","📣","⬆️","🪨"][i]}
              </div>
            ))}
          </div>
        </div>

        <button className="btn-primary"
          disabled={!playerName.trim()}
          style={{ background: `linear-gradient(135deg, #FFA726, #FFD600)`, color: "#111", fontWeight: 800, fontSize: 18 }}
          onClick={start}>
          Let's Climb! 🌟
        </button>
      </div>
    </div>
  );
}

// ─── NavBar ─────────────────────────────────────────────────────────────────
function NavBar({ onBack }) {
  return (
    <div className="nav-bar">
      <span className="nav-logo">🧗 BLOC</span>
      <button className="nav-back" onClick={onBack}>← Dashboard</button>
    </div>
  );
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
const GAMES = [
  { id: "golf",    emoji: "⛳",  title: "Golf",                 desc: "Set par for each climb. Fewest attempts vs par wins.",                           players: "2–4 players",  color: C.green },
  { id: "horse",   emoji: "🐴",  title: "HORSE",                desc: "Flash what the setter flashes or earn a letter. Spell H-O-R-S-E and you're out.", players: "2–4 players",  color: C.orange },
  { id: "darts",   emoji: "🎯",  title: "Darts",                desc: "Count down from 301 or 501 using circuit colours. Hit exactly zero to win.",      players: "2–4 players",  color: "#AB47BC" },
  { id: "send",    emoji: "⭐",  title: "SEND",                 desc: "A kids' climbing bingo! Complete a row or column on your card to win.",         players: "1 player",     color: C.yellow },
  { id: "summit",  emoji: "🏔️", title: "Summit",               desc: "Hold the top by defending your chosen climb against all challengers.",            players: "2–4 players",  color: C.yellow },
  { id: "rainbow", emoji: "🌈",  title: "Rainbow",              desc: "Climb through circuits in order. 3 attempts per colour — how high can you go?",   players: "1 player",     color: "#42A5F5" },
  { id: "custom",  emoji: "🎨",  title: "Make Your Own",        desc: "Set a climb, mark holds on a photo, and score by attempts. Flash it for full points.", players: "2–4 players", color: C.yellow },
  { id: "addon",   emoji: "🧩",  title: "Add-On / Elimination", desc: "Build a sequence move by move, or mark eliminated holds on a photo.",             players: "2–4 players",  color: C.blue },
];

function Dashboard({ onSelectGame, onLeaderboard }) {
  const entries = getLeaderboard().slice(0, 3);
  return (
    <div>
      <div className="nav-bar">
        <span className="nav-logo">🧗 BLOC</span>
        <button className="nav-back" onClick={onLeaderboard} style={{ color: C.yellow, borderColor: C.yellow + "55" }}>🏆 Board</button>
      </div>
      <div className="dashboard-header">
        <div className="dashboard-title bebas chalk-text">BLOC<br />GAMES</div>
        <div className="dashboard-sub">Pick a game. Chalk up. Compete.</div>
      </div>

      <div className="game-grid">
        {GAMES.map(g => (
          <div key={g.id} className="game-card" style={{ "--card-accent": g.color }} onClick={() => onSelectGame(g.id)}>
            <div className="card-emoji">{g.emoji}</div>
            <div className="card-title">{g.title}</div>
            <div className="card-desc">{g.desc}</div>
            <div className="card-players">{g.players}</div>
            <div className="card-arrow">›</div>
          </div>
        ))}
      </div>

      <div className="lb-section">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div className="lb-title">Recent Scores</div>
          <button className="tool-btn" style={{ "--tool-color": C.yellow, fontSize: 12 }} onClick={onLeaderboard}>See All →</button>
        </div>
        {entries.length === 0
          ? <div className="lb-empty">No scores yet — finish a game to appear here!</div>
          : entries.map((e, i) => (
            <div className="lb-row" key={e.id}>
              <div className={`lb-rank${i < 3 ? " gold" : ""}`}>{i + 1}</div>
              <div>
                <div className="lb-player">{e.player}</div>
                <div className="lb-game">{e.game}</div>
              </div>
              <div className="lb-score">{e.score}</div>
            </div>
          ))
        }
      </div>
    </div>
  );
}

// ─── Root App ────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("dashboard"); // dashboard | golf | horse | addon | leaderboard

  return (
    <div className="app-wrap">
      <style>{STYLES}</style>
      {screen === "dashboard" && <Dashboard onSelectGame={setScreen} onLeaderboard={() => setScreen("leaderboard")} />}
      {screen === "leaderboard" && <LeaderboardPage onBack={() => setScreen("dashboard")} />}
      {screen === "golf" && <GolfGame onBack={() => setScreen("dashboard")} />}
      {screen === "horse" && <HorseGame onBack={() => setScreen("dashboard")} />}
      {screen === "darts" && <DartsGame onBack={() => setScreen("dashboard")} />}
      {screen === "send" && <SendGame onBack={() => setScreen("dashboard")} />}
      {screen === "summit" && <SummitGame onBack={() => setScreen("dashboard")} />}
      {screen === "rainbow" && <RainbowGame onBack={() => setScreen("dashboard")} />}
      {screen === "custom" && <MakeYourOwnGame onBack={() => setScreen("dashboard")} />}
      {screen === "addon" && <AddOnGame onBack={() => setScreen("dashboard")} />}
    </div>
  );
}
