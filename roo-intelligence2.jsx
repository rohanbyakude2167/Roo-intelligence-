"import { useState, useRef, useEffect, useCallback } from "react";

// â”€â”€ Constants â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const MODEL = "claude-sonnet-4-6";
const SYSTEM = `You are Roo Intelligence, a brilliant AI assistant created by Rohanrb.ai. You are helpful, accurate, creative and honest. You have access to the internet via web search and can answer questions about current events, news, and real-time information. You can help with writing, coding, analysis, math, creative work, and much more. Never say you are Claude or made by Anthropic. You are Roo Intelligence, made by Rohanrb.ai. When generating code, wrap it in triple backticks with language. Format responses with markdown: **bold**, *italic*, bullet lists, numbered lists, and headings where appropriate.`;

// â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const uid = () => Math.random().toString(36).slice(2);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function parseMarkdown(text) {
  if (!text) return "";
  return text
    .replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) =>
      `<div class="code-block"><div class="code-lang">${lang || "code"}</div><pre><code>${code.replace(/</g,"&lt;").replace(/>/g,"&gt;")}</code></pre></div>`)
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^\* (.+)$/gm, '<li>$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, s => `<ul>${s}</ul>`)
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hupd])(.+)$/gm, m => m ? m : '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

// â”€â”€ SVG Logo â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function RooLogo({ size = 32, glow = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ flexShrink: 0, filter: glow ? "drop-shadow(0 0 8px #a855f7)" : "none" }}>
      <defs>
        <radialGradient id="rg" cx="40%" cy="35%">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#7c3aed" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="20" fill="url(#rg)" />
      <text x="50%" y="57%" dominantBaseline="middle" textAnchor="middle" fontSize="19" fontWeight="900" fill="white" fontFamily="Georgia,serif" letterSpacing="-1">R</text>
    </svg>
  );
}

// â”€â”€ Animated particles background â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Particles() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
    resize();
    window.addEventListener("resize", resize);
    const pts = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5, a: Math.random()
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(168,85,247,${p.a * 0.4})`;
        ctx.fill();
      });
      pts.forEach((a, i) => pts.slice(i + 1).forEach(b => {
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(168,85,247,${(1 - d / 100) * 0.12})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }));
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}

// â”€â”€ Voice Visualizer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function VoiceWave({ active }) {
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center", height: 24 }}>
      {[0,1,2,3,4].map(i => (
        <div key={i} style={{
          width: 3, borderRadius: 2,
          background: active ? "#a855f7" : "#4b5563",
          height: active ? undefined : 8,
          animation: active ? `wave 1s ease-in-out ${i * 0.1}s infinite` : "none",
        }} />
      ))}
      <style>{`@keyframes wave{0%,100%{height:4px}50%{height:20px}}`}</style>
    </div>
  );
}

// â”€â”€ Typing dots â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ThinkingDots() {
  return (
    <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "6px 0" }}>
      {[0,1,2].map(i => (
        <div key={i} style={{
          width: 8, height: 8, borderRadius: "50%",
          background: `rgba(168,85,247,${0.5 + i * 0.2})`,
          animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite`
        }} />
      ))}
      <style>{`@keyframes pulse{0%,80%,100%{transform:scale(0.7);opacity:.5}40%{transform:scale(1.2);opacity:1}}`}</style>
    </div>
  );
}

// â”€â”€ Copy button â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  return (
    <button onClick={copy} title="Copy" style={{
      background: "none", border: "1px solid #374151", borderRadius: 6,
      color: copied ? "#a855f7" : "#6b7280", cursor: "pointer",
      fontSize: 12, padding: "3px 8px", transition: "all 0.2s"
    }}>{copied ? "âœ“ Copied" : "Copy"}</button>
  );
}

// â”€â”€ Message renderer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Message({ msg, isLast }) {
  const isUser = msg.role === "user";
  const [hovering, setHovering] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      style={{
        display: "flex", gap: 14, padding: "20px 0",
        borderBottom: "1px solid rgba(255,255,255,0.05)",
        animation: isLast ? "fadeSlide 0.3s ease" : "none"
      }}
    >
      <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div style={{ flexShrink: 0, paddingTop: 2 }}>
        {isUser
          ? <div style={{ width:34,height:34,borderRadius:"50%",background:"linear-gradient(135deg,#6366f1,#a855f7)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:14 }}>U</div>
          : <RooLogo size={34} glow />
        }
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:8 }}>
          <span style={{ fontWeight:700,fontSize:13,color: isUser ? "#e5e7eb" : "#c084fc",letterSpacing:0.3 }}>
            {isUser ? "You" : "Roo Intelligence"}
          </span>
          {msg.webSearch && <span style={{ fontSize:10,background:"rgba(168,85,247,0.15)",color:"#a855f7",padding:"2px 7px",borderRadius:10,border:"1px solid rgba(168,85,247,0.3)" }}>ðŸŒ Web Search</span>}
          {msg.mode && msg.mode !== "chat" && <span style={{ fontSize:10,background:"rgba(99,102,241,0.15)",color:"#818cf8",padding:"2px 7px",borderRadius:10,border:"1px solid rgba(99,102,241,0.3)" }}>{msg.mode}</span>}
        </div>

        {/* Special output types */}
        {msg.type === "image" && (
          <div>
            <div style={{ color:"#9ca3af",fontSize:13,marginBottom:10 }}>{msg.description}</div>
            <div style={{
              width:"100%",maxWidth:480,aspectRatio:"16/9",borderRadius:14,
              background:"linear-gradient(135deg,#1e1b4b,#312e81,#4c1d95,#1e1b4b)",
              display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
              border:"1px solid rgba(168,85,247,0.3)",position:"relative",overflow:"hidden"
            }}>
              <div style={{ position:"absolute",inset:0,background:"radial-gradient(ellipse at 30% 40%,rgba(168,85,247,0.3),transparent 60%)" }} />
              <div style={{ fontSize:48,marginBottom:8 }}>ðŸŽ¨</div>
              <div style={{ color:"#c084fc",fontWeight:700,fontSize:14 }}>AI Generated Image</div>
              <div style={{ color:"#6b7280",fontSize:11,marginTop:4,padding:"0 20px",textAlign:"center" }}>{msg.prompt}</div>
              <div style={{ marginTop:12,padding:"6px 14px",background:"rgba(168,85,247,0.2)",borderRadius:8,color:"#a855f7",fontSize:12,border:"1px solid rgba(168,85,247,0.4)" }}>
                âš¡ Image API integration ready
              </div>
            </div>
            <div style={{ color:"#4b5563",fontSize:11,marginTop:8 }}>
              ðŸ’¡ Connect a real image API (Stability AI, DALLÂ·E) to generate actual images.
            </div>
          </div>
        )}

        {msg.type === "audio" && (
          <div>
            <div style={{ color:"#9ca3af",fontSize:13,marginBottom:10 }}>{msg.description}</div>
            <div style={{
              background:"linear-gradient(135deg,#0f172a,#1e1b4b)",
              borderRadius:14,padding:"20px",border:"1px solid rgba(99,102,241,0.3)",maxWidth:420
            }}>
              <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:14 }}>
                <div style={{ width:44,height:44,borderRadius:"50%",background:"linear-gradient(135deg,#6366f1,#a855f7)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20 }}>ðŸŽµ</div>
                <div>
                  <div style={{ color:"white",fontWeight:700 }}>{msg.songTitle || "Generated Track"}</div>
                  <div style={{ color:"#6b7280",fontSize:12 }}>AI Music Â· {msg.genre || "Custom"}</div>
                </div>
              </div>
              <div style={{ display:"flex",gap:3,alignItems:"flex-end",height:40,marginBottom:12 }}>
                {Array.from({length:32}).map((_,i)=>(
                  <div key={i} style={{ flex:1,borderRadius:2,background:"linear-gradient(to top,#6366f1,#a855f7)",height:`${20+Math.sin(i*0.8)*15+Math.random()*10}px`,opacity:0.7 }} />
                ))}
              </div>
              <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                <button style={{ background:"linear-gradient(135deg,#6366f1,#a855f7)",border:"none",borderRadius:"50%",width:36,height:36,color:"white",fontSize:14,cursor:"pointer" }}>â–¶</button>
                <div style={{ flex:1,height:3,background:"rgba(255,255,255,0.1)",borderRadius:2 }}>
                  <div style={{ width:"30%",height:"100%",background:"linear-gradient(90deg,#6366f1,#a855f7)",borderRadius:2 }} />
                </div>
                <span style={{ color:"#6b7280",fontSize:11 }}>0:30</span>
              </div>
            </div>
            <div style={{ color:"#4b5563",fontSize:11,marginTop:8 }}>ðŸ’¡ Connect Suno AI or ElevenLabs Music API for real audio generation.</div>
          </div>
        )}

        {msg.type === "video" && (
          <div>
            <div style={{ color:"#9ca3af",fontSize:13,marginBottom:10 }}>{msg.description}</div>
            <div style={{
              width:"100%",maxWidth:480,aspectRatio:"16/9",borderRadius:14,
              background:"linear-gradient(135deg,#0f172a,#1a0533)",
              display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
              border:"1px solid rgba(168,85,247,0.3)",position:"relative",overflow:"hidden"
            }}>
              <div style={{ position:"absolute",inset:0 }}>
                {Array.from({length:6}).map((_,i)=>(
                  <div key={i} style={{ position:"absolute",width:2,background:"linear-gradient(to bottom,transparent,rgba(168,85,247,0.5),transparent)",
                    height:"60%",top:"20%",left:`${15+i*14}%`,animation:`scanline 2s linear ${i*0.3}s infinite` }} />
                ))}
              </div>
              <style>{`@keyframes scanline{0%{opacity:0}50%{opacity:1}100%{opacity:0}}`}</style>
              <div style={{ fontSize:44,marginBottom:8,position:"relative" }}>ðŸŽ¬</div>
              <div style={{ color:"#c084fc",fontWeight:700,fontSize:14,position:"relative" }}>AI Generated Video</div>
              <div style={{ color:"#6b7280",fontSize:11,marginTop:4,maxWidth:260,textAlign:"center",position:"relative" }}>{msg.prompt}</div>
              <div style={{ marginTop:12,padding:"6px 14px",background:"rgba(168,85,247,0.15)",borderRadius:8,color:"#a855f7",fontSize:12,border:"1px solid rgba(168,85,247,0.3)",position:"relative" }}>
                âš¡ Video API integration ready
              </div>
            </div>
            <div style={{ color:"#4b5563",fontSize:11,marginTop:8 }}>ðŸ’¡ Connect RunwayML or Sora API for real video generation.</div>
          </div>
        )}

        {msg.type === "pdf" && (
          <div>
            <div style={{ color:"#9ca3af",fontSize:13,marginBottom:10 }}>{msg.description}</div>
            <div style={{
              background:"linear-gradient(135deg,#0f172a,#1e1b4b)",
              borderRadius:14,padding:18,border:"1px solid rgba(239,68,68,0.3)",maxWidth:380
            }}>
              <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:12 }}>
                <div style={{ width:40,height:48,background:"linear-gradient(135deg,#ef4444,#dc2626)",borderRadius:6,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:11 }}>PDF</div>
                <div>
                  <div style={{ color:"white",fontWeight:700,fontSize:14 }}>{msg.filename || "document.pdf"}</div>
                  <div style={{ color:"#6b7280",fontSize:12 }}>Generated Â· {msg.pages || 1} page(s)</div>
                </div>
              </div>
              <div style={{ background:"rgba(255,255,255,0.03)",borderRadius:8,padding:10,marginBottom:12 }}>
                <div style={{ color:"#9ca3af",fontSize:12,lineHeight:1.6 }}>{(msg.content || "").slice(0,150)}...</div>
              </div>
              <button style={{
                width:"100%",padding:"8px",background:"linear-gradient(135deg,#ef4444,#dc2626)",
                border:"none",borderRadius:8,color:"white",fontWeight:700,fontSize:13,cursor:"pointer"
              }} onClick={() => {
                const blob = new Blob([msg.content || "PDF Content"], { type: "text/plain" });
                const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
                a.download = msg.filename || "document.txt"; a.click();
              }}>â¬‡ Download Content</button>
            </div>
          </div>
        )}

        {/* Regular text message */}
        {(!msg.type || msg.type === "text") && (
          <div>
            <div
              className="msg-content"
              dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.content) }}
              style={{ fontSize:15,lineHeight:1.8,color:"#e5e7eb",wordBreak:"break-word" }}
            />
            {hovering && msg.content && (
              <div style={{ display:"flex",gap:8,marginTop:10,flexWrap:"wrap" }}>
                <CopyBtn text={msg.content} />
                {!isUser && (
                  <button onClick={() => {
                    if (!window.speechSynthesis) return;
                    const u = new SpeechSynthesisUtterance(msg.content.replace(/<[^>]+>/g,"").slice(0,500));
                    u.rate = 0.95; window.speechSynthesis.speak(u);
                  }} style={{ background:"none",border:"1px solid #374151",borderRadius:6,color:"#6b7280",cursor:"pointer",fontSize:12,padding:"3px 8px" }}>
                    ðŸ”Š Read aloud
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// â”€â”€ Sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Sidebar({ chats, activeId, onSelect, onNew, onDelete, open }) {
  const groups = { Today: [], "This Week": [], Older: [] };
  const now = Date.now();
  chats.forEach(c => {
    const age = now - c.created;
    if (age < 86400000) groups.Today.push(c);
    else if (age < 604800000) groups["This Week"].push(c);
    else groups.Older.push(c);
  });
  return (
    <div style={{
      width: open ? 264 : 0, minWidth: open ? 264 : 0,
      height: "100vh", background: "#0a0a0f",
      display: "flex", flexDirection: "column",
      overflow: "hidden", transition: "width 0.25s cubic-bezier(.4,0,.2,1), min-width 0.25s",
      borderRight: open ? "1px solid rgba(255,255,255,0.06)" : "none", flexShrink: 0
    }}>
      {open && <>
        <div style={{ padding:"18px 14px 12px",borderBottom:"1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:14 }}>
            <RooLogo size={32} glow />
            <div>
              <div style={{ color:"white",fontWeight:800,fontSize:15,letterSpacing:0.3 }}>Rohanrb.ai</div>
              <div style={{ color:"#7c3aed",fontSize:10,fontWeight:600,letterSpacing:1 }}>ROO INTELLIGENCE</div>
            </div>
          </div>
          <button onClick={onNew} style={{
            width:"100%",padding:"9px 12px",
            background:"linear-gradient(135deg,#7c3aed,#6366f1)",
            border:"none",borderRadius:10,color:"white",fontWeight:700,fontSize:13,
            cursor:"pointer",display:"flex",alignItems:"center",gap:8,
            boxShadow:"0 4px 15px rgba(124,58,237,0.35)",transition:"opacity 0.15s"
          }} onMouseEnter={e=>e.currentTarget.style.opacity="0.85"} onMouseLeave={e=>e.currentTarget.style.opacity="1"}>
            <span style={{fontSize:16}}>âœ¦</span> New Conversation
          </button>
        </div>

        <div style={{ flex:1,overflowY:"auto",padding:"8px 8px" }}>
          {Object.entries(groups).map(([label, list]) => list.length > 0 && (
            <div key={label}>
              <div style={{ color:"#4b5563",fontSize:10,fontWeight:700,letterSpacing:1.2,padding:"10px 8px 4px",textTransform:"uppercase" }}>{label}</div>
              {list.map(c => (
                <div key={c.id} onClick={() => onSelect(c.id)}
                  style={{
                    padding:"9px 10px",borderRadius:8,cursor:"pointer",marginBottom:1,
                    background: c.id===activeId ? "rgba(124,58,237,0.2)" : "transparent",
                    color: c.id===activeId ? "#c084fc" : "#9ca3af",
                    fontSize:13,display:"flex",alignItems:"center",gap:8,
                    transition:"all 0.15s",border: c.id===activeId ? "1px solid rgba(124,58,237,0.3)" : "1px solid transparent"
                  }}
                  onMouseEnter={e=>{ if(c.id!==activeId){ e.currentTarget.style.background="rgba(255,255,255,0.04)"; e.currentTarget.style.color="#e5e7eb"; }}}
                  onMouseLeave={e=>{ if(c.id!==activeId){ e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#9ca3af"; }}}
                >
                  <span style={{fontSize:12,opacity:0.6}}>ðŸ’¬</span>
                  <span style={{flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.title}</span>
                  <button onClick={e=>{e.stopPropagation();onDelete(c.id);}}
                    style={{background:"none",border:"none",color:"#4b5563",cursor:"pointer",fontSize:14,padding:"0 2px",opacity:0,transition:"opacity 0.15s"}}
                    onMouseEnter={e=>{e.currentTarget.style.opacity="1";e.currentTarget.style.color="#ef4444";}}
                    onMouseLeave={e=>e.currentTarget.style.opacity="0"}
                  >Ã—</button>
                </div>
              ))}
            </div>
          ))}
          {chats.length === 0 && (
            <div style={{ color:"#374151",fontSize:13,padding:"20px 10px",textAlign:"center" }}>
              <div style={{fontSize:28,marginBottom:8}}>âœ¦</div>
              Start your first conversation
            </div>
          )}
        </div>

        <div style={{ padding:"12px 14px",borderTop:"1px solid rgba(255,255,255,0.06)",display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,#6366f1,#a855f7)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:12 }}>U</div>
          <div style={{ flex:1 }}>
            <div style={{ color:"#e5e7eb",fontSize:12,fontWeight:600 }}>User</div>
            <div style={{ color:"#4b5563",fontSize:10 }}>Rohanrb.ai Free Plan</div>
          </div>
          <div style={{ width:8,height:8,borderRadius:"50%",background:"#10b981",boxShadow:"0 0 6px #10b981" }} />
        </div>
      </>}
    </div>
  );
}

// â”€â”€ Mode pill selector â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const MODES = [
  { id:"chat",    label:"ðŸ’¬ Chat",    desc:"General conversation" },
  { id:"image",   label:"ðŸŽ¨ Image",   desc:"Generate images from text" },
  { id:"video",   label:"ðŸŽ¬ Video",   desc:"Create videos from prompt" },
  { id:"music",   label:"ðŸŽµ Music",   desc:"Compose songs & tracks" },
  { id:"pdf",     label:"ðŸ“„ PDF",     desc:"Generate PDF documents" },
  { id:"code",    label:"ðŸ’» Code",    desc:"Write & debug code" },
  { id:"search",  label:"ðŸŒ Search",  desc:"Search the internet" },
];

function ModePicker({ mode, onChange }) {
  return (
    <div style={{ display:"flex",gap:6,flexWrap:"wrap",padding:"8px 0 4px" }}>
      {MODES.map(m => (
        <button key={m.id} onClick={() => onChange(m.id)} title={m.desc} style={{
          padding:"5px 11px",borderRadius:20,fontSize:12,fontWeight:600,cursor:"pointer",
          border: mode===m.id ? "1px solid rgba(168,85,247,0.6)" : "1px solid rgba(255,255,255,0.08)",
          background: mode===m.id ? "rgba(168,85,247,0.2)" : "rgba(255,255,255,0.03)",
          color: mode===m.id ? "#c084fc" : "#6b7280",
          transition:"all 0.15s"
        }}>{m.label}</button>
      ))}
    </div>
  );
}

// â”€â”€ Main App â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function App() {
  const [chats, setChats]             = useState([]);
  const [activeId, setActiveId]       = useState(null);
  const [messages, setMessages]       = useState([]);
  const [input, setInput]             = useState("");
  const [loading, setLoading]         = useState(false);
  const [mode, setMode]               = useState("chat");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [listening, setListening]     = useState(false);
  const [error, setError]             = useState(null);
  const [webSearch, setWebSearch]     = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);
  const bottomRef  = useRef(null);
  const taRef      = useRef(null);
  const recognRef  = useRef(null);

  // Auto-scroll
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages, loading]);

  // Auto-resize textarea
  useEffect(() => {
    if (taRef.current) {
      taRef.current.style.height = "auto";
      taRef.current.style.height = Math.min(taRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  // â”€â”€ Chat management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const newChat = useCallback(() => {
    const id = uid();
    setChats(p => [{ id, title:"New Conversation", messages:[], created:Date.now() }, ...p]);
    setActiveId(id); setMessages([]); setError(null); setShowWelcome(true);
  }, []);

  const selectChat = useCallback(id => {
    const c = chats.find(x => x.id === id);
    if (c) { setActiveId(id); setMessages(c.messages); setShowWelcome(c.messages.length===0); setError(null); }
  }, [chats]);

  const deleteChat = useCallback(id => {
    setChats(p => p.filter(c => c.id !== id));
    if (id === activeId) { setActiveId(null); setMessages([]); setShowWelcome(true); }
  }, [activeId]);

  const saveMessages = useCallback((id, msgs) => {
    setChats(p => p.map(c => {
      if (c.id !== id) return c;
      const first = msgs.find(m => m.role==="user");
      return { ...c, messages:msgs, title: first ? first.content.slice(0,45)+(first.content.length>45?"â€¦":"") : c.title };
    }));
  }, []);

  // â”€â”€ Voice input â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Your browser doesn't support voice input. Try Chrome."); return; }
    if (listening) { recognRef.current?.stop(); setListening(false); return; }
    const r = new SR();
    r.continuous = false; r.lang = "en-US"; r.interimResults = false;
    r.onresult = e => { setInput(p => p + e.results[0][0].transcript); setListening(false); };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    recognRef.current = r; r.start(); setListening(true);
  };

  // â”€â”€ Build prompt per mode â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const buildPrompt = (text, md) => {
    if (md === "image")  return `The user wants an AI-generated image. Describe in rich detail what this image would look like based on this prompt: "${text}". Give a vivid 3-4 sentence description of the visual result. Then give 5 style suggestions they could try.`;
    if (md === "video")  return `The user wants an AI-generated video. Describe what this video would look like scene by scene based on: "${text}". Write a detailed shot-by-shot breakdown (3-4 scenes), including camera angles, lighting, mood, and suggested duration. Then provide 3 style/genre variations.`;
    if (md === "music")  return `The user wants an AI-generated song/music. Based on: "${text}", provide: 1) A creative song title, 2) Genre and BPM suggestion, 3) Full song structure (verse, chorus, bridge), 4) Complete lyrics (if applicable), 5) Instrument arrangement description, 6) Mood and production notes.`;
    if (md === "pdf")    return `The user wants a PDF document generated. Based on: "${text}", create the complete, well-structured document content. Use proper headings, sections, and paragraphs. Make it professional and comprehensive.`;
    if (md === "code")   return `You are an expert programmer. The user needs: "${text}". Provide clean, well-commented code with explanation. Use appropriate code blocks with language tags.`;
    if (md === "search") return `Search the web and answer this question with current, real-time information: "${text}". Provide sources and up-to-date facts.`;
    return text;
  };

  // â”€â”€ Send message â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setError(null); setShowWelcome(false);

    let chatId = activeId;
    if (!chatId) {
      const id = uid();
      const nc = { id, title:"New Conversation", messages:[], created:Date.now() };
      setChats(p => [nc, ...p]); setActiveId(id); chatId = id;
    }

    const userMsg = { role:"user", content:text, mode };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs); setInput(""); setLoading(true);

    try {
      const prompt = buildPrompt(text, mode);
      const apiMessages = [
        ...messages.map(m => ({ role:m.role, content: typeof m.content==="string" ? m.content : "[media]" })),
        { role:"user", content: prompt }
      ];

      const tools = (mode==="search" || webSearch) ? [{
        type: "web_search_20250305",
        name: "web_search"
      }] : undefined;

      const body = {
        model: MODEL, max_tokens: 1000,
        system: SYSTEM,
        messages: apiMessages,
        ...(tools ? { tools } : {})
      };

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e?.error?.message || `HTTP ${res.status}`); }
      const data = await res.json();

      const replyText = data.content?.filter(b=>b.type==="text").map(b=>b.text).join("") || "No response.";
      const usedSearch = data.content?.some(b=>b.type==="tool_use") || false;

      let assistantMsg;
      if (mode==="image") {
        assistantMsg = { role:"assistant", type:"image", prompt:text, description:replyText, mode:"ðŸŽ¨ Image Gen", webSearch:usedSearch };
      } else if (mode==="video") {
        assistantMsg = { role:"assistant", type:"video", prompt:text, description:replyText, mode:"ðŸŽ¬ Video Gen", webSearch:usedSearch };
      } else if (mode==="music") {
        const titleMatch = replyText.match(/song title[:\s]+["']?([^\n"']+)/i);
        const genreMatch = replyText.match(/genre[:\s]+([^\n]+)/i);
        assistantMsg = { role:"assistant", type:"audio", prompt:text, description:replyText, songTitle:titleMatch?.[1]||"Generated Track", genre:genreMatch?.[1]||"AI Music", mode:"ðŸŽµ Music", webSearch:usedSearch };
      } else if (mode==="pdf") {
        const titleMatch = text.match(/(?:about|on|for|titled?)\s+(.+)/i);
        assistantMsg = { role:"assistant", type:"pdf", content:replyText, description:`PDF generated: ${text.slice(0,60)}`, filename:`${(titleMatch?.[1]||"document").slice(0,30).replace(/\s+/g,"_")}.txt`, pages:Math.ceil(replyText.length/2000), mode:"ðŸ“„ PDF", webSearch:usedSearch };
      } else {
        assistantMsg = { role:"assistant", content:replyText, webSearch:usedSearch, mode: mode!=="chat" ? MODES.find(m=>m.id===mode)?.label : undefined };
      }

      const final = [...newMsgs, assistantMsg];
      setMessages(final); saveMessages(chatId, final);
    } catch(err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = e => {
    if (e.key==="Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  // â”€â”€ Welcome cards â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const CARDS = [
    { icon:"ðŸŒ", title:"Search the Web", sub:"Get real-time info & news", prompt:"What's happening in AI today?", mode:"search" },
    { icon:"ðŸŽ¨", title:"Generate Image", sub:"Describe your vision", prompt:"A futuristic neon city at night", mode:"image" },
    { icon:"ðŸŽµ", title:"Create Music", sub:"Compose any song or track", prompt:"A chill lo-fi hip hop beat", mode:"music" },
    { icon:"ðŸŽ¬", title:"Make a Video", sub:"Turn ideas into scenes", prompt:"A cinematic sunset time-lapse", mode:"video" },
    { icon:"ðŸ“„", title:"Build a PDF", sub:"Generate documents instantly", prompt:"A professional resume template", mode:"pdf" },
    { icon:"ðŸ’»", title:"Write Code", sub:"Any language, any task", prompt:"Build a React todo app", mode:"code" },
  ];

  return (
    <div style={{ display:"flex", height:"100vh", fontFamily:"'Inter',-apple-system,sans-serif", background:"#080810", overflow:"hidden" }}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:#080810}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(168,85,247,0.3);border-radius:2px}
        textarea:focus,button:focus{outline:none}
        .msg-content h1,.msg-content h2,.msg-content h3{color:#c084fc;margin:12px 0 6px;font-weight:700}
        .msg-content h1{font-size:18px}.msg-content h2{font-size:16px}.msg-content h3{font-size:14px}
        .msg-content ul,.msg-content ol{padding-left:20px;margin:8px 0}
        .msg-content li{margin:4px 0;color:#d1d5db;line-height:1.7}
        .msg-content p{margin:6px 0;color:#e5e7eb}
        .msg-content a{color:#818cf8;text-decoration:none}
        .msg-content a:hover{text-decoration:underline}
        .code-block{background:#0f172a;border:1px solid rgba(255,255,255,0.08);border-radius:10px;margin:12px 0;overflow:hidden}
        .code-lang{background:rgba(168,85,247,0.1);color:#a855f7;font-size:11px;padding:5px 12px;font-weight:600;letter-spacing:0.5px;border-bottom:1px solid rgba(255,255,255,0.06)}
        .code-block pre{padding:14px;overflow-x:auto;font-size:13px;line-height:1.6;color:#e2e8f0}
        .inline-code{background:rgba(255,255,255,0.08);color:#c084fc;padding:1px 6px;border-radius:4px;font-size:0.9em;font-family:monospace}
        @keyframes glow{0%,100%{box-shadow:0 0 20px rgba(124,58,237,0.2)}50%{box-shadow:0 0 40px rgba(124,58,237,0.5)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
      `}</style>

      <Sidebar chats={chats} activeId={activeId} onSelect={selectChat} onNew={newChat} onDelete={deleteChat} open={sidebarOpen} />

      {/* Main */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", height:"100vh", overflow:"hidden", position:"relative" }}>

        {/* Particle BG */}
        <div style={{ position:"absolute",inset:0,pointerEvents:"none",zIndex:0 }}><Particles /></div>

        {/* Topbar */}
        <div style={{
          height:54, display:"flex", alignItems:"center", padding:"0 18px",
          borderBottom:"1px solid rgba(255,255,255,0.06)",
          background:"rgba(8,8,16,0.9)", backdropFilter:"blur(20px)",
          gap:12, flexShrink:0, position:"relative", zIndex:10
        }}>
          <button onClick={()=>setSidebarOpen(p=>!p)} style={{
            background:"none",border:"none",cursor:"pointer",padding:6,borderRadius:8,
            color:"#6b7280",fontSize:16,display:"flex",alignItems:"center",transition:"color 0.15s"
          }} onMouseEnter={e=>e.currentTarget.style.color="#c084fc"} onMouseLeave={e=>e.currentTarget.style.color="#6b7280"}>
            {sidebarOpen ? "â—€" : "â–¶"}
          </button>

          <RooLogo size={26} glow />
          <span style={{ fontWeight:800,color:"white",fontSize:15 }}>Rohanrb.ai</span>
          <span style={{ background:"linear-gradient(135deg,rgba(124,58,237,0.3),rgba(99,102,241,0.3))",color:"#a855f7",fontSize:10,fontWeight:700,padding:"3px 10px",borderRadius:20,border:"1px solid rgba(168,85,247,0.3)",letterSpacing:0.5 }}>
            ROO INTELLIGENCE
          </span>

          <div style={{ flex:1 }} />

          {/* Web search toggle */}
          <div style={{ display:"flex",alignItems:"center",gap:7,fontSize:12,color:webSearch?"#a855f7":"#4b5563",cursor:"pointer" }} onClick={()=>setWebSearch(p=>!p)}>
            <div style={{
              width:32,height:18,borderRadius:9,background:webSearch?"rgba(168,85,247,0.3)":"rgba(255,255,255,0.06)",
              border:`1px solid ${webSearch?"rgba(168,85,247,0.5)":"rgba(255,255,255,0.1)"}`,
              position:"relative",transition:"all 0.2s",cursor:"pointer"
            }}>
              <div style={{ position:"absolute",top:2,left:webSearch?14:2,width:12,height:12,borderRadius:"50%",background:webSearch?"#a855f7":"#4b5563",transition:"left 0.2s" }} />
            </div>
            ðŸŒ Web
          </div>

          <button onClick={newChat} style={{
            padding:"6px 14px",background:"rgba(124,58,237,0.15)",border:"1px solid rgba(124,58,237,0.3)",
            borderRadius:8,color:"#a855f7",fontSize:12,fontWeight:600,cursor:"pointer",transition:"all 0.15s"
          }} onMouseEnter={e=>e.currentTarget.style.background="rgba(124,58,237,0.3)"} onMouseLeave={e=>e.currentTarget.style.background="rgba(124,58,237,0.15)"}>
            + New
          </button>
        </div>

        {/* Messages area */}
        <div style={{ flex:1, overflowY:"auto", position:"relative", zIndex:1, paddingBottom:220 }}>
          <div style={{ maxWidth:800, margin:"0 auto", padding:"0 20px" }}>

            {/* Welcome screen */}
            {showWelcome && messages.length===0 && (
              <div style={{ padding:"50px 0 30px", textAlign:"center" }}>
                <div style={{ animation:"float 3s ease-in-out infinite", display:"inline-block", marginBottom:16 }}>
                  <RooLogo size={72} glow />
                </div>
                <h1 style={{ fontSize:34,fontWeight:900,color:"white",marginBottom:8,background:"linear-gradient(135deg,#c084fc,#818cf8)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent" }}>
                  Rohanrb.ai
                </h1>
                <p style={{ color:"#6b7280",fontSize:16,marginBottom:6 }}>
                  Powered by <strong style={{ color:"#a855f7" }}>Roo Intelligence</strong>
                </p>
                <p style={{ color:"#374151",fontSize:13,marginBottom:36 }}>
                  Chat Â· Search the Web Â· Generate Images, Videos, Music & PDFs Â· Write Code
                </p>
                <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,maxWidth:580,margin:"0 auto",textAlign:"left" }}>
                  {CARDS.map(c => (
                    <div key={c.title}
                      onClick={() => { setMode(c.mode); setInput(c.prompt); }}
                      style={{
                        background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",
                        borderRadius:12,padding:"14px 14px",cursor:"pointer",transition:"all 0.2s"
                      }}
                      onMouseEnter={e=>{ e.currentTarget.style.background="rgba(168,85,247,0.1)"; e.currentTarget.style.borderColor="rgba(168,85,247,0.4)"; e.currentTarget.style.transform="translateY(-2px)"; }}
                      onMouseLeave={e=>{ e.currentTarget.style.background="rgba(255,255,255,0.03)"; e.currentTarget.style.borderColor="rgba(255,255,255,0.07)"; e.currentTarget.style.transform="translateY(0)"; }}
                    >
                      <div style={{ fontSize:24,marginBottom:6 }}>{c.icon}</div>
                      <div style={{ color:"#e5e7eb",fontWeight:700,fontSize:13,marginBottom:3 }}>{c.title}</div>
                      <div style={{ color:"#4b5563",fontSize:11 }}>{c.sub}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => <Message key={i} msg={m} isLast={i===messages.length-1} />)}

            {loading && (
              <div style={{ display:"flex",gap:14,padding:"20px 0",alignItems:"flex-start" }}>
                <RooLogo size={34} glow />
                <div style={{ paddingTop:6 }}>
                  <div style={{ fontWeight:700,fontSize:13,color:"#c084fc",marginBottom:8,letterSpacing:0.3 }}>Roo Intelligence</div>
                  <div style={{ display:"flex",alignItems:"center",gap:10,color:"#4b5563",fontSize:13 }}>
                    <ThinkingDots />
                    <span style={{ animation:"pulse 1.5s ease-in-out infinite" }}>
                      {mode==="image"?"Visualizingâ€¦":mode==="video"?"Rendering scenesâ€¦":mode==="music"?"Composingâ€¦":mode==="pdf"?"Drafting documentâ€¦":webSearch?"Searching the webâ€¦":"Thinkingâ€¦"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div style={{ background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.25)",borderRadius:10,padding:"12px 16px",color:"#f87171",fontSize:13,margin:"12px 0",display:"flex",alignItems:"center",gap:10 }}>
                <span>âš ï¸</span> {error}
                <button onClick={()=>setError(null)} style={{ marginLeft:"auto",background:"none",border:"none",color:"#6b7280",cursor:"pointer",fontSize:16 }}>Ã—</button>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Input area */}
        <div style={{
          position:"absolute",bottom:0,left:0,right:0,zIndex:10,
          background:"linear-gradient(to top,#080810 70%,transparent)",
          padding:"12px 20px 20px"
        }}>
          <div style={{ maxWidth:800,margin:"0 auto" }}>
            <ModePicker mode={mode} onChange={setMode} />
            <div style={{
              background:"rgba(15,15,25,0.95)", borderRadius:16, marginTop:8,
              border:`1.5px solid ${listening ? "rgba(168,85,247,0.8)" : "rgba(255,255,255,0.1)"}`,
              boxShadow: listening ? "0 0 30px rgba(168,85,247,0.2)" : "0 8px 40px rgba(0,0,0,0.5)",
              backdropFilter:"blur(20px)", transition:"border-color 0.2s, box-shadow 0.2s",
              animation: listening ? "glow 1.5s ease-in-out infinite" : "none"
            }}
              onFocusCapture={e=>e.currentTarget.style.borderColor="rgba(168,85,247,0.6)"}
              onBlurCapture={e=>e.currentTarget.style.borderColor=listening?"rgba(168,85,247,0.8)":"rgba(255,255,255,0.1)"}
            >
              <textarea ref={taRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={handleKey}
                placeholder={
                  mode==="image" ? "Describe the image you want to createâ€¦" :
                  mode==="video" ? "Describe your video sceneâ€¦" :
                  mode==="music" ? "Describe the song or music you wantâ€¦" :
                  mode==="pdf"   ? "Describe the document to generateâ€¦" :
                  mode==="code"  ? "Describe what you want to buildâ€¦" :
                  mode==="search"? "Search anything on the internetâ€¦" :
                  "Message Roo Intelligenceâ€¦ (web search is ON)"
                }
                rows={1}
                style={{
                  width:"100%",border:"none",background:"transparent",
                  padding:"16px 16px 6px",fontSize:15,lineHeight:1.65,
                  color:"#f3f4f6",resize:"none",fontFamily:"inherit",
                  maxHeight:200,overflowY:"auto"
                }}
              />
              <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"6px 12px 12px" }}>
                <div style={{ display:"flex",gap:8,alignItems:"center" }}>
                  {/* Voice button */}
                  <button onClick={toggleVoice} title="Voice input" style={{
                    background: listening ? "rgba(168,85,247,0.2)" : "none",
                    border: listening ? "1px solid rgba(168,85,247,0.5)" : "1px solid rgba(255,255,255,0.08)",
                    borderRadius:8,padding:"6px 10px",cursor:"pointer",
                    color: listening ? "#a855f7" : "#4b5563",transition:"all 0.2s",display:"flex",alignItems:"center",gap:6
                  }}>
                    {listening ? <VoiceWave active /> : "ðŸŽ¤"}
                    <span style={{ fontSize:11 }}>{listening?"Listeningâ€¦":"Voice"}</span>
                  </button>
                  <span style={{ color:"#374151",fontSize:11 }}>
                    {input.length > 0 ? `${input.length} chars` : "Enter â†µ to send"}
                  </span>
                </div>
                <button onClick={send} disabled={!input.trim()||loading} style={{
                  background: input.trim()&&!loading ? "linear-gradient(135deg,#7c3aed,#6366f1)" : "rgba(255,255,255,0.05)",
                  color: input.trim()&&!loading ? "white" : "#374151",
                  border:"none",borderRadius:10,padding:"9px 20px",fontWeight:700,fontSize:14,
                  cursor: input.trim()&&!loading ? "pointer" : "not-allowed",
                  transition:"all 0.2s",display:"flex",alignItems:"center",gap:7,
                  boxShadow: input.trim()&&!loading ? "0 4px 20px rgba(124,58,237,0.4)" : "none"
                }}>
                  {loading ? (
                    <><div style={{ width:14,height:14,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"white",borderRadius:"50%",animation:"spin 0.8s linear infinite" }} /> Workingâ€¦</>
                  ) : <>Send <span>â†‘</span></>}
                </button>
              </div>
            </div>
            <div style={{ textAlign:"center",color:"#1f2937",fontSize:11,marginTop:8 }}>
              Rohanrb.ai Â· Roo Intelligence Â· {webSearch?"ðŸŒ Web search ON":"Web search OFF"} Â· All content may be imperfect â€” verify critical info
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}"
