import React, { useState, useEffect, useCallback } from 'react';
import { auth, db } from './firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut 
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, arrayUnion, increment } from "firebase/firestore";
import { CURRICULUM } from './Curriculum';

const NEXT_IDS = { "1.1": "1.2", "1.2": "2.4", "2.4": "2.6", "2.6": null };

const TOPIC_ICONS = {
  "1.1": "📜", "1.2": "⚓", "2.4": "🗺️", "2.6": "💀"
};

const VICTORY_QUOTES = [
  "The seas bow to yer logic, Captain!",
  "Another island claimed for the Guild!",
  "Treasure secured — the Fleet grows stronger!",
  "Yer mind is sharper than any cutlass!"
];

function HeartIcon({ filled }) {
  return <span style={{ fontSize: 18, opacity: filled ? 1 : 0.2 }}>❤️</span>;
}

export default function App() {
  // --- AUTH STATE ---
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState("");

  // --- GAME STATE ---
  const [user, setUser] = useState(null);
  const [progression, setProgression] = useState({ xp: 0, unlocked: ["1.1"] });
  const [screen, setScreen] = useState("LOADING");
  const [activeTopic, setActiveTopic] = useState(null);

  const [feedback, setFeedback] = useState(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [lives, setLives] = useState(3);
  const [bossHP, setBossHP] = useState(1);
  const [bossMaxHP, setBossMaxHP] = useState(1);
  const [leaderboard, setLeaderboard] = useState([]);
  const [earnedXP, setEarnedXP] = useState(0);

  const [sortedSteps, setSortedSteps] = useState([]);
  const [dragIdx, setDragIdx] = useState(null);

  const correctSound = new Audio("https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg");
  const wrongSound   = new Audio("https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg");

  // --- AUTH LOGIC ---
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const d = await loadData(u.uid);
        setUser(u);
        setProgression(d);
        setScreen("MAP");
        loadLeaderboard();
      } else {
        setScreen("AUTH"); // Changed from anonymous sign-in to Auth Screen
      }
    });
    return unsub;
  }, []);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setAuthError(err.message.replace("Firebase: ", ""));
    }
  };

  // --- EXISTING GAME LOGIC ---
  useEffect(() => {
    if (screen !== "QUEST") return;
    setTimeLeft(15);
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { loseLife(); clearInterval(timer); return 15; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [screen]);

  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 1500);
    return () => clearTimeout(t);
  }, [feedback]);

  const loadData = async (uid) => {
    const ref = doc(db, "players", uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data();
    const init = { xp: 0, unlocked: ["1.1"] };
    await setDoc(ref, init);
    return init;
  };

  const loadLeaderboard = async () => {
    setLeaderboard([
      { name: "Cap'n Silverlock", xp: 850 },
      { name: "The Ironjaw", xp: 600 },
      { name: "Mad Morrigan", xp: 450 },
    ]);
  };

  const startQuest = (topic) => {
    const maxHP = topic.xp >= 250 ? 3 : topic.xp >= 150 ? 2 : 1;
    setActiveTopic(topic);
    setLives(3);
    setBossHP(maxHP);
    setBossMaxHP(maxHP);
    if (topic.type === "SORTER") {
      setSortedSteps([...topic.steps].sort(() => Math.random() - 0.5));
    }
    setScreen("QUEST");
  };

  const loseLife = useCallback(() => {
    wrongSound.play();
    setFeedback("wrong");
    setLives(l => {
      if (l <= 1) { setScreen("MAP"); return 3; }
      return l - 1;
    });
  }, []);

  const handleCorrect = () => {
    correctSound.play();
    setFeedback("correct");
    if (bossHP > 1) {
      setBossHP(hp => hp - 1);
    } else {
      setTimeout(() => completeQuest(), 600);
    }
  };

  const completeQuest = async () => {
    const next = NEXT_IDS[activeTopic.id];
    const ref = doc(db, "players", user.uid);
    const updates = { xp: increment(activeTopic.xp) };
    if (next) updates.unlocked = arrayUnion(next);
    await updateDoc(ref, updates);
    setProgression(prev => ({
      xp: prev.xp + activeTopic.xp,
      unlocked: next ? [...prev.unlocked, next] : prev.unlocked,
    }));
    setEarnedXP(activeTopic.xp);
    setScreen("VICTORY");
  };

  const checkSorterOrder = () => {
    const correct = activeTopic.steps.every((s, i) => s === sortedSteps[i]);
    if (correct) handleCorrect();
    else loseLife();
  };

  const handleDragStart = (idx) => setDragIdx(idx);
  const handleDragOver = (e, idx) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    const newSteps = [...sortedSteps];
    const [moved] = newSteps.splice(dragIdx, 1);
    newSteps.splice(idx, 0, moved);
    setSortedSteps(newSteps);
    setDragIdx(idx);
  };
  const handleDragEnd = () => setDragIdx(null);

  // ── AUTH SCREEN ──────────────────────────────────────────
  if (screen === "AUTH") return (
    <div className="container auth-screen">
      <div className="auth-card card">
        <div className="victory-icon">🏴‍☠️</div>
        <h1 className="victory-title">Logic Guild Quest</h1>
        <p className="victory-subtitle">Enter yer credentials to board the fleet</p>
        
        <form onSubmit={handleAuthSubmit} className="options-grid" style={{marginTop: '20px'}}>
          <input 
            className="option" style={{textAlign: 'left', cursor: 'text'}}
            type="email" placeholder="Pirate Email" 
            onChange={(e) => setEmail(e.target.value)} required 
          />
          <input 
            className="option" style={{textAlign: 'left', cursor: 'text'}}
            type="password" placeholder="Secret Code" 
            onChange={(e) => setPassword(e.target.value)} required 
          />
          
          {authError && <p style={{color: '#e05252', fontSize: '12px'}}>{authError}</p>}
          
          <button type="submit" className="option primary">
            {isRegistering ? "📜 Join the Crew" : "⚓ Board Ship"}
          </button>
        </form>

        <button 
          onClick={() => setIsRegistering(!isRegistering)}
          style={{marginTop: '15px', background: 'none', border: 'none', color: '#6ab0de', cursor: 'pointer', fontSize: '14px'}}
        >
          {isRegistering ? "Already have a crew? Log in" : "New Initiate? Sign up for the voyage"}
        </button>
      </div>
    </div>
  );

  // ── LOADING ──────────────────────────────────────────────
  if (screen === "LOADING") return (
    <div className="container loading-screen">
      <div className="loading-ship">⛵</div>
      <div className="loading-text">CHARTING THE SEAS…</div>
    </div>
  );

  // ── MAP ──────────────────────────────────────────────────
  if (screen === "MAP") {
    const totalTopics = Object.keys(CURRICULUM).length;
    const completedCount = Object.keys(CURRICULUM).filter(id => {
      const nextId = NEXT_IDS[id];
      return nextId ? progression.unlocked.includes(nextId) : (progression.xp > 0 && progression.unlocked.includes(id));
    }).length;

    return (
      <div className="container">
        <div className="hud">
          <div className="hud-box">🏴‍☠️ {user?.email?.split('@')[0].toUpperCase()}</div>
          <div className="hud-box">💰 {progression.xp} XP</div>
          <button onClick={() => signOut(auth)} className="hud-box" style={{background: '#45322e', cursor: 'pointer'}}>🚪 Leave</button>
        </div>
        <div className="progress">
          <div className="progress-fill" style={{ width: `${(progression.xp % 500) / 5}%` }} />
        </div>

        <div className="map-header">
          <h1>⚓ The Logic Guild Charts</h1>
          <p>Chart yer course through the seas of reason, Captain</p>
        </div>

        <div className="map">
          {Object.keys(CURRICULUM).map((id) => {
            const topic = CURRICULUM[id];
            const isUnlocked = progression.unlocked.includes(id);
            const isCompleted = NEXT_IDS[id] ? progression.unlocked.includes(NEXT_IDS[id]) : false;

            return (
              <div
                key={id}
                onClick={() => isUnlocked && startQuest(topic)}
                className={`node ${!isUnlocked ? "locked" : ""}`}
              >
                <div className="node-icon">{TOPIC_ICONS[id] || "🏝️"}</div>
                <div className="node-text">
                  <div className="node-id">VOYAGE {id}</div>
                  <div className="node-title">{topic.title}</div>
                </div>
                <div className="node-xp">{topic.xp} XP</div>
                <div className="node-status">{isCompleted ? "✅" : isUnlocked ? "⚔️" : "🔒"}</div>
              </div>
            );
          })}
        </div>
        <hr className="wave-divider" />
        {/* ... (Leaderboard code remains the same) */}
        <div className="leaderboard">
          <h3>🏆 Pirate Leaderboard</h3>
          {[{ name: `Crew ${user?.email?.split('@')[0].toUpperCase()}`, xp: progression.xp }, ...leaderboard]
            .sort((a, b) => b.xp - a.xp)
            .slice(0, 4)
            .map((p, i) => (
              <div key={i} className="leaderboard-row">
                <div className={`leaderboard-rank ${i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : ""}`}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                </div>
                <div className="leaderboard-name">{p.name}</div>
                <div className="leaderboard-xp">{p.xp} XP</div>
              </div>
            ))}
        </div>
      </div>
    );
  }

  // ... (QUEST and VICTORY screens remain exactly the same as your code)
  
  if (screen === "QUEST") return (
    <div className="container">
      {feedback && (
        <div className={`feedback-banner ${feedback}`}>
          {feedback === "correct"
            ? (bossHP > 1 ? `⚔️ HIT! ${bossHP - 1} HP remaining…` : "⚔️ Foe vanquished!")
            : "💀 A foul blow! Brace yerself!"}
        </div>
      )}

      <div className="quest-container">
        <div className="quest-hud">
          <div className="timer" style={timeLeft <= 5 ? { color: '#e05252' } : {}}>
            ⏳ {timeLeft}s
          </div>
          <div className="lives-display">
            {[1,2,3].map(i => <HeartIcon key={i} filled={i <= lives} />)}
          </div>
          <div className="boss-hp-bar">
            <div className="boss-hp-label">FOE HP</div>
            <div className="boss-hp-pips">
              {Array.from({ length: bossMaxHP }).map((_, i) => (
                <div key={i} className={`hp-pip ${i < bossHP ? "filled" : ""}`} />
              ))}
            </div>
          </div>
        </div>

        <div className={`card ${feedback === "wrong" ? "wrong" : feedback === "correct" ? "correct-flash" : ""}`}>
          <div className="card-chapter">VOYAGE {activeTopic.id} · {activeTopic.type}</div>
          <h2 className="card-title">{activeTopic.title}</h2>
          <div className="card-story">"{activeTopic.story}"</div>
          <p className="card-instruction">{activeTopic.instruction}</p>

          {activeTopic.type === "QUIZ" && (
            <div className="options-grid">
              {activeTopic.options.map((opt, i) => (
                <button
                  key={i}
                  className="option"
                  onClick={() => {
                    if (i === activeTopic.answer) handleCorrect();
                    else loseLife();
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {activeTopic.type === "SORTER" && (
            <>
              <div className="sorter-steps">
                {sortedSteps.map((step, i) => (
                  <div
                    key={step}
                    className="sorter-step"
                    draggable
                    onDragStart={() => handleDragStart(i)}
                    onDragOver={(e) => handleDragOver(e, i)}
                    onDragEnd={handleDragEnd}
                  >
                    <span className="sorter-handle">☰</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
              <button className="option primary" style={{ marginTop: 16 }} onClick={checkSorterOrder}>
                ⚔️ Submit the Proof
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (screen === "VICTORY") {
    const quote = VICTORY_QUOTES[Math.floor(Math.random() * VICTORY_QUOTES.length)];
    return (
      <div className="container">
        <div className="victory-screen">
          <div className="victory-icon">🏴‍☠️</div>
          <h1 className="victory-title">Treasure Claimed!</h1>
          <p className="victory-subtitle">"{quote}"</p>
          <div className="xp-badge">
            <span className="xp-badge-label">SPOILS OF VICTORY</span>
            <div className="xp-badge-value">+{earnedXP} XP</div>
          </div>
          <button className="option primary" onClick={() => setScreen("MAP")}>
            ⛵ Continue Sailing
          </button>
        </div>
      </div>
    );
  }

  return <div className="container loading-screen"><div className="loading-ship">⛵</div></div>;
}