import { useState, useEffect, useRef, useCallback } from "react";

const GREETINGS = [
  "good to see you again 🌿",
  "Luma missed you! ready to focus?",
  "welcome back ✨ let's do this",
  "hey, you came back 🌸 that's everything",
  "a new day, a fresh start 💛",
  "Luma's been waiting for you 🌥",
];

const MESSAGES = [
  "you're doing great 🌿",
  "one step at a time ✨",
  "I'm right here with you",
  "take a breath. you've got this",
  "small progress is still progress",
  "proud of you for showing up today",
  "it's okay to go slow",
  "you don't have to be perfect",
  "I believe in you 🌸",
  "we're in this together",
  "this moment counts 🍃",
  "you showed up. that matters",
  "Luma believes in you 💛",
  "one page, one problem, one breath",
];

const SESSION_PRESETS = [
  { label: "15 min", work: 15, break: 5 },
  { label: "25 min", work: 25, break: 5 },
  { label: "50 min", work: 50, break: 10 },
];

export default function StudyCompanion() {
  const [mood, setMood]                 = useState("idle");
  const [message, setMessage]           = useState(null);
  const [timerActive, setTimerActive]   = useState(false);
  const [selectedPreset, setSelectedPreset] = useState(1);
  const [timerSeconds, setTimerSeconds] = useState(SESSION_PRESETS[1].work * 60);
  const [isBreak, setIsBreak]           = useState(false);
  const [tapCount, setTapCount]         = useState(0);
  const [blink, setBlink]               = useState(false);
  const [blinkSquint, setBlinkSquint]   = useState(false);
  const [float, setFloat]               = useState(0);
  const [view, setView]                 = useState("main");
  const [journalEntries, setJournalEntries] = useState([]);
  const [journalInput, setJournalInput] = useState("");

  const [bouncing, setBouncing]         = useState(false);
  const bouncePos    = useRef({ x: 0, y: 0 });
  const bounceVel    = useRef({ x: 0.6, y: 0.5 });
  const bounceRaf    = useRef(null);
  const [bounceRender, setBounceRender] = useState({ x: 0, y: 0 });
  const cloudSize    = 220;

  // Dark mode
  const [darkMode, setDarkMode] = useState(false);

  // Interaction refs
  const tapCountRef      = useRef(0);

  const intervalRef    = useRef(null);
  const messageTimeout = useRef(null);

  // ── Storage / greeting ──────────────────────────────────────
  useEffect(() => {
    async function init() {
      try {
        const j = await window.storage.get("luma-journal");
        if (j?.value) setJournalEntries(JSON.parse(j.value));
        const today = new Date().toDateString();
        let lastVisit = null;
        try { const lv = await window.storage.get("luma-last-visit"); if (lv) lastVisit = lv.value; } catch (_) {}
        if (lastVisit !== today) {
          await window.storage.set("luma-last-visit", today);
          setTimeout(() => showMessage(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]), 700);
        }
      } catch (_) {}
    }
    init();
  }, []);

  const saveJournal = useCallback(async entries => {
    try { await window.storage.set("luma-journal", JSON.stringify(entries)); } catch (_) {}
  }, []);

  // ── Float ────────────────────────────────────────────────────
  useEffect(() => {
    if (bouncing) return;
    let t = 0;
    const id = setInterval(() => { t += 0.04; setFloat(Math.sin(t) * 8); }, 50);
    return () => clearInterval(id);
  }, [bouncing]);

  // ── Blink ────────────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      setBlinkSquint(true);
      setTimeout(() => { if (alive) { setBlink(true); setBlinkSquint(false); } }, 90);
      setTimeout(() => { if (alive) setBlink(false); }, 250);
      setTimeout(loop, 5000 + Math.random() * 4000);
    };
    const t = setTimeout(loop, 2000);
    return () => { alive = false; clearTimeout(t); };
  }, []);

  // ── Timer ────────────────────────────────────────────────────
  useEffect(() => {
    if (!timerActive) return;
    intervalRef.current = setInterval(() => {
      setTimerSeconds(s => {
        if (s <= 1) {
          clearInterval(intervalRef.current); setTimerActive(false);
          const p = SESSION_PRESETS[selectedPreset];
          if (!isBreak) { setIsBreak(true); setTimerSeconds(p.break * 60); setMood("excited"); showMessage("well done! take a little break 🌼"); }
          else { setIsBreak(false); setTimerSeconds(p.work * 60); setMood("happy"); showMessage("ready when you are 💛"); }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [timerActive, isBreak, selectedPreset]);

  // ── Bounce ───────────────────────────────────────────────────
  useEffect(() => {
    if (!bouncing) { cancelAnimationFrame(bounceRaf.current); return; }
    const W = window.innerWidth, H = window.innerHeight;
    bouncePos.current = { x: W / 2 - cloudSize / 2, y: H / 2 - cloudSize * 0.4 };
    bounceVel.current = { x: (Math.random() > .5 ? 1 : -1) * 0.6, y: (Math.random() > .5 ? 1 : -1) * 0.5 };
    const tick = () => {
      const W = window.innerWidth, H = window.innerHeight;
      const maxX = W - cloudSize, maxY = H - cloudSize * 0.8;
      let { x, y } = bouncePos.current, { x: vx, y: vy } = bounceVel.current;
      x += vx; y += vy;
      if (x <= 0)    { x = 0;    vx =  Math.abs(vx); setMood("happy"); }
      if (x >= maxX) { x = maxX; vx = -Math.abs(vx); setMood("happy"); }
      if (y <= 0)    { y = 0;    vy =  Math.abs(vy); setMood("happy"); }
      if (y >= maxY) { y = maxY; vy = -Math.abs(vy); setMood("happy"); }
      bouncePos.current = { x, y }; bounceVel.current = { x: vx, y: vy };
      setBounceRender({ x, y });
      bounceRaf.current = requestAnimationFrame(tick);
    };
    bounceRaf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(bounceRaf.current);
  }, [bouncing]);

  // ── Helpers ──────────────────────────────────────────────────
  const showMessage = msg => {
    clearTimeout(messageTimeout.current);
    setMessage(msg);
    messageTimeout.current = setTimeout(() => setMessage(null), 3500);
  };

  const triggerMessage = () => {
    tapCountRef.current += 1;
    setTapCount(tapCountRef.current);
    setMood("happy");
    showMessage(MESSAGES[tapCountRef.current % MESSAGES.length]);
    setTimeout(() => setMood("idle"), 1800);
  };

  const triggerBounce = () => {
    setBouncing(b => {
      if (!b) { showMessage("wheeee! 🌀 tap anywhere to stop"); setMood("excited"); }
      else    { showMessage("back to it 🌿"); setMood("happy"); setTimeout(() => setMood("idle"), 1500); }
      return !b;
    });
  };

  const handleTimer = () => {
    if (timerActive) { setTimerActive(false); setMood("idle"); showMessage("that's okay, rest when you need 🌙"); }
    else { setTimerActive(true); setIsBreak(false); setTimerSeconds(SESSION_PRESETS[selectedPreset].work * 60); setMood("happy"); showMessage("let's focus together 🌿"); }
  };

  const handlePreset = idx => {
    if (timerActive) return;
    setSelectedPreset(idx); setIsBreak(false); setTimerSeconds(SESSION_PRESETS[idx].work * 60);
  };

  const handleJournalSubmit = () => {
    if (!journalInput.trim()) return;
    const entry = { text: journalInput.trim(), time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), id: Date.now() };
    const updated = [entry, ...journalEntries];
    setJournalEntries(updated); saveJournal(updated); setJournalInput("");
    showMessage("noted 🌿 Luma heard you");
  };

  const handleDeleteEntry = id => {
    const updated = journalEntries.filter(e => e.id !== id);
    setJournalEntries(updated); saveJournal(updated);
  };

  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const preset   = SESSION_PRESETS[selectedPreset];
  const progress = isBreak ? 1 - timerSeconds / (preset.break * 60) : 1 - timerSeconds / (preset.work * 60);
  const bg       = darkMode ? "linear-gradient(160deg,#1a1a2e 0%,#16213e 50%,#0f1419 100%)" : "linear-gradient(160deg,#c8e0d8 0%,#d8c8e0 50%,#e0d8c8 100%)";
  const pill     = { borderRadius: 30, border: "none", cursor: "pointer", fontFamily: "'Georgia',serif", transition: "all 0.2s" };

  // ── Face ─────────────────────────────────────────────────────
  const isSleepy  = mood === "sleepy";
  const EYE_LX    = 67, EYE_RX = 83;
  const EYE_Y     = 60;
  const EYE_RXS   = 3.5;
  const eyeRY     = isSleepy ? 0.4 : blink ? 0.3 : blinkSquint ? 1.5 : 3.2;
  const eyeY      = EYE_Y + (isSleepy || blink ? 1 : 0);
  const eyeColor  = isSleepy ? "#a0c4b8" : "#2d2d2d";
  const showShine = !isSleepy && !blink && !blinkSquint;

  const moodMouth = {
    idle:    "M 67 70 Q 75 76 83 70",
    happy:   "M 65 69 Q 75 79 85 69",
    sleepy:  "M 69 71 Q 75 74 81 71",
    excited: "M 63 68 Q 75 80 87 68",
  };

  // ── Cloud — symmetric around cx=75 ───────────────────────────
  const Cloud = ({ size = 240, darkMode = false, interactive = true }) => {
    const midFill = darkMode ? "#a0b8b0" : "#c0d8d0";
    const frontFill = darkMode ? "#b0c8c0" : "#d0e0d8";
    const solidFill = darkMode ? "#b0c8c0" : "#d0e0d8";
    return (
      <div style={{ display: "block", cursor: "default" }}>
        <svg
          width={size} height={size * 0.85} viewBox="0 0 150 125"
          style={{ pointerEvents: "none" }}
        >
          <ellipse cx="75" cy="118" rx="46" ry="5" fill="rgba(0,0,0,0.05)"/>
          {/* mid layer */}
          <circle cx="75"  cy="62"  r="22" fill={midFill}/>
          <circle cx="53"  cy="70"  r="20" fill={midFill}/>
          <circle cx="97"  cy="70"  r="20" fill={midFill}/>
          <circle cx="34"  cy="80"  r="17" fill={midFill}/>
          <circle cx="116" cy="80"  r="17" fill={midFill}/>
          <circle cx="63"  cy="54"  r="13" fill={midFill}/>
          <circle cx="87"  cy="54"  r="13" fill={midFill}/>
          <circle cx="75"  cy="50"  r="10" fill={midFill}/>
          {/* front bright layer */}
          <circle cx="75"  cy="60"  r="22" fill={frontFill}/>
          <circle cx="54"  cy="68"  r="20" fill={frontFill}/>
          <circle cx="96"  cy="68"  r="20" fill={frontFill}/>
          <circle cx="35"  cy="78"  r="16" fill={frontFill}/>
          <circle cx="115" cy="78"  r="16" fill={frontFill}/>
          <circle cx="64"  cy="52"  r="12" fill={frontFill}/>
          <circle cx="86"  cy="52"  r="12" fill={frontFill}/>
          <circle cx="75"  cy="48"  r="9"  fill={frontFill}/>
          {/* solid fill */}
          <rect x="33" y="65" width="84" height="28" fill={solidFill} rx="3"/>
          {/* blush */}
          <ellipse cx="61" cy="72" rx="7" ry="4" fill={darkMode ? "rgba(255,180,170,0.6)" : "rgba(255,180,170,0.3)"}/>
          <ellipse cx="89" cy="72" rx="7" ry="4" fill={darkMode ? "rgba(255,180,170,0.6)" : "rgba(255,180,170,0.3)"}/>
          {/* eyes */}
          <ellipse cx={EYE_LX} cy={eyeY} rx={EYE_RXS} ry={eyeRY} fill={eyeColor}/>
          <ellipse cx={EYE_RX} cy={eyeY} rx={EYE_RXS} ry={eyeRY} fill={eyeColor}/>
          {/* sleepy lashes */}
          {isSleepy && <>
            <path d={`M ${EYE_LX-4} ${eyeY-4} Q ${EYE_LX} ${eyeY-7} ${EYE_LX+4} ${eyeY-4}`} stroke="#a0c4b8" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
            <path d={`M ${EYE_RX-4} ${eyeY-4} Q ${EYE_RX} ${eyeY-7} ${EYE_RX+4} ${eyeY-4}`} stroke="#a0c4b8" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
          </>}
          {/* shine */}
          {showShine && <>
            <circle cx={EYE_LX + 1} cy={eyeY - 1.5} r="1" fill="white"/>
            <circle cx={EYE_RX + 1} cy={eyeY - 1.5} r="1" fill="white"/>
          </>}
          {/* mouth */}
          <path d={moodMouth[mood]} stroke={darkMode ? "#5a9a8a" : "#7abfb0"} strokeWidth="2" fill="none" strokeLinecap="round"/>
          {isSleepy && <text x="90" y="52" fontSize="9" fill="#a0c4b8" opacity="0.65">z</text>}
          {bouncing && <text x="75" y="112" fontSize="8" fill="#a0c4b8" opacity="0.5" textAnchor="middle">wheee</text>}
        </svg>
      </div>
    );
  };

  // ── Journal view ─────────────────────────────────────────────
  if (view === "journal") return (
    <div style={{minHeight:"100vh",background:bg,display:"flex",flexDirection:"column",alignItems:"center",padding:"32px 20px",fontFamily:"'Georgia',serif"}}>
      {[...Array(10)].map((_,i)=>(
        <div key={i} style={{position:"fixed",borderRadius:"50%",width:5,height:5,background:"rgba(160,196,184,0.2)",left:`${(i*83)%100}%`,top:`${(i*67+10)%100}%`}}/>
      ))}
      <div style={{width:"100%",maxWidth:420}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:24}}>
          <button onClick={()=>setView("main")} style={{...pill,background:"rgba(255,255,255,0.6)",padding:"8px 16px",fontSize:12,color:"#7a9e96",letterSpacing:1}}>← back</button>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{transform:`translateY(${float*0.4}px)`}}><Cloud size={52} darkMode={darkMode} interactive={false}/></div>
            <div>
              <div style={{fontSize:15,color:"#5a7a72"}}>Luma's journal</div>
              <div style={{fontSize:10,color:"#b0c8c0",letterSpacing:1}}>your quiet space</div>
            </div>
          </div>
        </div>
        <div style={{background:"rgba(255,255,255,0.65)",borderRadius:20,padding:16,marginBottom:16,boxShadow:"0 2px 20px rgba(0,0,0,0.05)"}}>
          <textarea value={journalInput} onChange={e=>setJournalInput(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();handleJournalSubmit();}}}
            placeholder="what's on your mind? a thought, a worry, a small win..."
            style={{width:"100%",border:"none",outline:"none",background:"transparent",fontFamily:"'Georgia',serif",fontSize:14,color:"#5a7a72",resize:"none",minHeight:80,lineHeight:1.7,boxSizing:"border-box"}}/>
          <div style={{display:"flex",justifyContent:"flex-end",marginTop:8}}>
            <button onClick={handleJournalSubmit} style={{...pill,background:"rgba(160,196,184,0.35)",border:"1.5px solid rgba(160,196,184,0.5)",padding:"7px 20px",fontSize:12,color:"#4a8078",letterSpacing:1}}>save note</button>
          </div>
        </div>
        {journalEntries.length===0 && <div style={{textAlign:"center",color:"#b8ccc8",fontSize:13,fontStyle:"italic",marginTop:32}}>your notes will appear here 🌿</div>}
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {journalEntries.map(entry=>(
            <div key={entry.id} style={{background:"rgba(255,255,255,0.55)",borderRadius:16,padding:"12px 16px",boxShadow:"0 1px 12px rgba(0,0,0,0.04)",position:"relative"}}>
              <div style={{fontSize:13,color:"#5a7a72",lineHeight:1.6,marginBottom:6,paddingRight:24}}>{entry.text}</div>
              <div style={{fontSize:10,color:"#b0c8c0",letterSpacing:1}}>{entry.time}</div>
              <button onClick={()=>handleDeleteEntry(entry.id)} style={{position:"absolute",top:10,right:12,background:"none",border:"none",cursor:"pointer",fontSize:14,color:"#c8b8b8",opacity:0.6,padding:2}}>×</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ── Main view ─────────────────────────────────────────────────
  return (
    <div style={{minHeight:"100vh",background:bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:"'Georgia',serif",userSelect:"none",padding:"20px",position:"relative",overflow:"hidden"}}>
      {[...Array(14)].map((_,i)=>(
        <div key={i} style={{position:"absolute",borderRadius:"50%",width:i%3===0?6:4,height:i%3===0?6:4,background: darkMode ? "rgba(160,196,184,0.05)" : "rgba(160,196,184,0.25)",left:`${(i*83)%100}%`,top:`${(i*67+10)%100}%`}}/>
      ))}

      <div style={{marginBottom:2,fontSize:22,color: darkMode ? "#ffffff" : "#7abfb0",letterSpacing:2}}>Luma</div>
      <div style={{marginBottom:10,opacity:0.4,fontSize:10,letterSpacing:3,color: darkMode ? "#cccccc" : "#7a9e96",textTransform:"uppercase"}}>your study companion</div>

      {/* Message bubble */}
      <div style={{height:52,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:6,transition:"opacity 0.5s",opacity:message?1:0}}>
        <div style={{background: darkMode ? "rgba(0,0,0,0.7)" : "white",borderRadius:20,padding:"10px 22px",fontSize:14,color: darkMode ? "#ffffff" : "#5a7a72",boxShadow:"0 2px 16px rgba(0,0,0,0.07)",fontStyle:"italic",maxWidth:270,textAlign:"center"}}>{message||"​"}</div>
      </div>

      {/* Cloud */}
      {bouncing ? (
        <>
          <div
            onClick={triggerBounce}
            onTouchEnd={triggerBounce}
            style={{position:"fixed",inset:0,zIndex:10,cursor:"pointer"}}
          />
          <div style={{position:"fixed",left:bounceRender.x,top:bounceRender.y,zIndex:11}}>
            <Cloud size={cloudSize} darkMode={darkMode} interactive={false}/>
          </div>
        </>
      ) : (
        <div style={{transform:`translateY(${float}px)`,marginBottom:16}}>
          <Cloud size={240} darkMode={darkMode} interactive={false}/>
        </div>
      )}
      {bouncing && <div style={{width:240,height:200,marginBottom:16}}/>}

      {/* Interaction buttons */}
      <div style={{display:"flex",gap:12,marginBottom:16,justifyContent:"center"}}>
        <button onClick={triggerMessage} style={{...pill,background:"rgba(160,196,184,0.3)",border:"1.5px solid rgba(160,196,184,0.5)",padding:"8px 20px",fontSize:12,color:"#4a8078",letterSpacing:1}}>
          💬 message
        </button>
        <button onClick={triggerBounce} style={{...pill,background:"rgba(200,180,210,0.3)",border:"1.5px solid rgba(200,180,210,0.5)",padding:"8px 20px",fontSize:12,color:"#8a72a0",letterSpacing:1}}>
          🌀 bounce
        </button>
      </div>

      {/* Session presets */}
      <div style={{display:"flex",gap:8,marginBottom:16,justifyContent:"center"}}>
        {SESSION_PRESETS.map((p,idx)=>(
          <button key={idx} onClick={()=>handlePreset(idx)} style={{...pill,background:selectedPreset===idx?"rgba(160,196,184,0.45)":"rgba(255,255,255,0.5)",border:`1.5px solid ${selectedPreset===idx?"rgba(160,196,184,0.7)":"rgba(160,196,184,0.2)"}`,padding:"6px 14px",fontSize:12,color:selectedPreset===idx?"#4a8078":"#9ab8b0",opacity:timerActive?0.5:1}}>
            {p.label}
          </button>
        ))}
      </div>

      {/* Timer */}
      <div style={{textAlign:"center",marginBottom:24}}>
        <div style={{position:"relative",width:90,height:90,margin:"0 auto 14px"}}>
          <svg width="90" height="90" style={{transform:"rotate(-90deg)"}}>
            <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(160,196,184,0.2)" strokeWidth="5"/>
            <circle cx="45" cy="45" r="38" fill="none" stroke={isBreak?"#c4b8e8":"#a0c4b8"} strokeWidth="5"
              strokeDasharray={`${2*Math.PI*38}`} strokeDashoffset={`${2*Math.PI*38*(1-progress)}`}
              strokeLinecap="round" style={{transition:"stroke-dashoffset 1s linear"}}/>
          </svg>
          <div style={{position:"absolute",top:0,left:0,right:0,bottom:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
            <div style={{fontSize:20,color: darkMode ? "#ffffff" : "#5a7a72",letterSpacing:1}}>{fmt(timerSeconds)}</div>
            <div style={{fontSize:9,color: darkMode ? "#cccccc" : "#9ab8b0",marginTop:2,letterSpacing:1}}>{isBreak?"BREAK":"FOCUS"}</div>
          </div>
        </div>
        <button onClick={handleTimer} style={{...pill,background:timerActive?"rgba(200,180,210,0.3)":"rgba(160,196,184,0.3)",border:`1.5px solid ${timerActive?"rgba(200,180,210,0.5)":"rgba(160,196,184,0.5)"}`,padding:"9px 28px",fontSize:13,color:timerActive?(darkMode?"#d8c0e8":"#8a72a0"):"#4a8078",letterSpacing:1.5}}>
          {timerActive?"pause":"start focusing"}
        </button>
      </div>

      {/* Journal */}
      <button onClick={()=>setView("journal")} style={{...pill,background:"rgba(255,255,255,0.5)",border:"1.5px solid rgba(160,196,184,0.3)",padding:"8px 22px",fontSize:12,color: darkMode ? "#a0c4d8" : "#7a9e96",letterSpacing:1.5,marginBottom:12}}>
        📓 journal{journalEntries.length>0?` · ${journalEntries.length}`:""}
      </button>

      {/* Dark Mode Toggle */}
      <button onClick={() => setDarkMode(!darkMode)} style={{...pill, background: darkMode ? "rgba(160,196,184,0.45)" : "rgba(255,255,255,0.5)", border: `1.5px solid rgba(160,196,184,0.3)`, padding: "8px 22px", fontSize: 12, color: darkMode ? "#a0c4d8" : "#7a9e96", letterSpacing: 1.5, marginBottom: 12}}>
        {darkMode ? "Light Mode" : "Dark Mode"}
      </button>

      <div style={{fontSize:10,color: darkMode ? "#cccccc" : "#b8ccc8",letterSpacing:1.5}}>use the buttons above to interact with Luma 🌥</div>

    </div>
  );
}