import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import "./LearningGames.css";

/* ═══════════════════════════════════════════════
   MAIN PAGE: GAME SELECTION
   ═══════════════════════════════════════════════ */
const LearningGames = () => {
  const [activeGame, setActiveGame] = useState(null);
  const [score, setScore] = useState(() => {
    return parseInt(localStorage.getItem("unovatom_lg_score") || "0");
  });

  // Persist score
  useEffect(() => {
    localStorage.setItem("unovatom_lg_score", score.toString());
  }, [score]);

  const games = [
    {
      id: "css-master",
      title: "Flexbox Quest",
      icon: "⚡",
      desc: "Master CSS Layouts! Use Flexbox properties to align characters. No numbers, only logic.",
      color: "from-purple-600 to-indigo-800"
    },
    {
      id: "css-detective",
      title: "Selector Detective",
      icon: "🔍",
      desc: "Find and target specific items using CSS Selectors. From IDs to nth-child pseudo-classes.",
      color: "from-orange-500 to-red-700"
    },
    {
      id: "fix-code",
      title: "Fix the Code",
      icon: "🧩",
      desc: "Find and fix common errors in HTML/CSS. Sharpen your debugging skills.",
      color: "from-emerald-500 to-teal-700"
    },
    {
      id: "guess-output",
      title: "Guess Output",
      icon: "🧠",
      desc: "Predict what the code will show. Test your rendering knowledge with quizzes.",
      color: "from-blue-500 to-cyan-700"
    },
    {
      id: "box-builder",
      title: "Box Builder",
      icon: "🧱",
      desc: "Build complex layouts using skeleton HTML. Master the structure of the web.",
      color: "from-slate-600 to-slate-900"
    }
  ];

  if (activeGame === "css-master") {
    return createPortal(<CssMasterGame onClose={() => setActiveGame(null)} setGlobalScore={setScore} />, document.body);
  }
  if (activeGame === "css-detective") {
    return createPortal(<SelectorDetectiveGame onClose={() => setActiveGame(null)} setGlobalScore={setScore} />, document.body);
  }
  if (activeGame === "fix-code") {
    return createPortal(<FixCodeGame onClose={() => setActiveGame(null)} setGlobalScore={setScore} />, document.body);
  }
  if (activeGame === "guess-output") {
    return createPortal(<GuessOutputGame onClose={() => setActiveGame(null)} setGlobalScore={setScore} />, document.body);
  }
  if (activeGame === "box-builder") {
    return createPortal(<BoxBuilderGame onClose={() => setActiveGame(null)} setGlobalScore={setScore} />, document.body);
  }

  return (
    <div className="lg-page animate-fade-in">
      <div className="lg-header-section">
        <div className="lg-title-stack">
          <h1 className="lg-main-title">Dev Arena</h1>
          <p className="lg-subtitle">Master your craft through interactive coding challenges.</p>
        </div>
        <div className="lg-score-badge">
          <span>🏆</span>
          <span>Rank: Master Architect</span>
          <span style={{marginLeft: '15px', color: '#94a3b8'}}>|</span>
          <span style={{marginLeft: '15px'}}>{score} Points</span>
        </div>
      </div>

      <div className="lg-grid">
        {games.map((g) => (
          <div key={g.id} className="lg-game-card" onClick={() => setActiveGame(g.id)}>
            <div className="lg-card-icon-wrap">
              <div className={`lg-icon-circle bg-gradient-to-br ${g.color} text-white`}>
                {g.icon}
              </div>
            </div>

            <div className="lg-card-body">
              <div className="lg-card-stats">Training Module • Active</div>
              <h3 className="lg-card-title">{g.title}</h3>
              <p className="lg-card-desc">{g.desc}</p>
            </div>

            <div className="lg-card-hover-hint">
              Play Mission →
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   CSS LEGEND: FLEXBOX QUEST (Inspired by Froggy)
   ═══════════════════════════════════════════════ */
const CssMasterGame = ({ onClose, setGlobalScore }) => {
  const [lvl, setLvl] = useState(() => {
    return parseInt(localStorage.getItem("unovatom_lg_lvl") || "0");
  });
  const [userCss, setUserCss] = useState("");
  const [status, setStatus] = useState(null); // 'win', 'error'
  const [showSolution, setShowSolution] = useState(false);
  const iframeRef = useRef(null);

  // Persist current level
  useEffect(() => {
    localStorage.setItem("unovatom_lg_lvl", lvl.toString());
  }, [lvl]);

  const levels = [
    {
      id: 1,
      title: "Level 1: Justification",
      mission: "Bring the bunny 🐰 to the right side carrot 🥕 using `justify-content`.",
      theory: "The `justify-content` property aligns items horizontally along the main axis. Options: `flex-start`, `flex-end`, `center`, `space-between`, `space-around`.",
      goalHint: "Try `flex-end` to move items to the right.",
      solution: "justify-content: flex-end;",
      targetPosition: "flex-end",
      html: '<div class="pond"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    },
    {
      id: 2,
      title: "Level 2: Centering",
      mission: "Place the bunny precisely in the center of the island.",
      theory: "`justify-content: center` moves items to the middle of the container.",
      goalHint: "Simple: use `center`.",
      solution: "justify-content: center;",
      targetPosition: "center",
      html: '<div class="pond"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    },
    {
      id: 3,
      title: "Level 3: Vertical Alignment",
      mission: "The carrot is at the bottom! Use `align-items` to reach it.",
      theory: "`align-items` aligns items vertically along the cross axis. Options: `flex-start`, `flex-end`, `center`.",
      goalHint: "Use `flex-end` to sink to the bottom.",
      solution: "align-items: flex-end;",
      targetPosition: "flex-end",
      html: '<div class="pond vertical"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    },
    {
      id: 4,
      title: "Level 4: The Perfect Center",
      mission: "Center the bunny in BOTH directions (horizontal and vertical).",
      theory: "You can combine `justify-content` and `align-items` to center an element perfectly.",
      goalHint: "Use `center` for both properties.",
      solution: "justify-content: center;\nalign-items: center;",
      targetPosition: "center center",
      html: '<div class="pond both"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    },
    {
      id: 5,
      title: "Level 5: Column Layout",
      mission: "Items are currently in a row. Use `flex-direction` to stack them vertically.",
      theory: "`flex-direction` determines the main axis. `column` stacks items from top to bottom.",
      goalHint: "Set it to `column`.",
      solution: "flex-direction: column;",
      targetPosition: "column",
      html: '<div class="pond row-to-col"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    },
    {
      id: 6,
      title: "Level 6: Row Reverse",
      mission: "The bunny 🐰 is on the wrong side. Reverse the order of the items!",
      theory: "`row-reverse` swaps the start and end of the row.",
      goalHint: "Use `flex-direction: row-reverse;`",
      solution: "flex-direction: row-reverse;",
      targetPosition: "row-reverse",
      html: '<div class="pond row-rev"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    },
    {
      id: 7,
      title: "Level 7: Space Around",
      mission: "The bunnies need space! Distribute them evenly with space on both sides.",
      theory: "`justify-content: space-around` adds equal space around each item.",
      goalHint: "Try `space-around`.",
      solution: "justify-content: space-around;",
      targetPosition: "space-around",
      html: '<div class="pond spacing"><div class="rabbit">🐰</div><div class="rabbit">🐰</div><div class="goal">🥕</div><div class="goal" style="left:auto; right:0;">🥕</div></div>'
    },
    {
      id: 8,
      title: "Level 8: Wrapping Fun",
      mission: "Too many bunnies! Use `flex-wrap` to move them to the next line.",
      theory: "By default, items stay on one line. `flex-wrap: wrap` allows overflow to the next line.",
      goalHint: "Use `wrap`.",
      solution: "flex-wrap: wrap;",
      targetPosition: "wrap",
      html: '<div class="pond wrap-lvl"><div class="rabbit">🐰</div><div class="rabbit">🐰</div><div class="rabbit">🐰</div><div class="rabbit">🐰</div><div class="rabbit">🐰</div><div class="goal" style="top:150px;">🥕</div></div>'
    },
    {
      id: 9,
      title: "Level 9: Column Reverse",
      mission: "Flip the world vertically! Stack them from bottom to top.",
      theory: "`column-reverse` stacks items from the bottom up.",
      goalHint: "Use `column-reverse`.",
      solution: "flex-direction: column-reverse;",
      targetPosition: "column-reverse",
      html: '<div class="pond col-rev"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    },
    {
      id: 10,
      title: "Level 10: Ultimate Layout",
      mission: "Final Challenge: Center everything and reverse the row!",
      theory: "Combine multiple properties to achieve complex layout goals.",
      goalHint: "Combine center and row-reverse.",
      solution: "justify-content: center;\nflex-direction: row-reverse;",
      targetPosition: "center row-reverse",
      html: '<div class="pond final"><div class="rabbit">🐰</div><div class="goal">🥕</div></div>'
    }
  ];

  useEffect(() => {
    setUserCss("");
    setStatus(null);
    setShowSolution(false);
  }, [lvl]);

  useEffect(() => {
    updatePreview();
  }, [userCss, lvl]);

  const updatePreview = () => {
    if (!iframeRef.current) return;
    const doc = iframeRef.current.contentDocument;
    
    // Safety check for user CSS (prevent numbers for this game to force layout logic)
    const cleanedCss = userCss.replace(/\d+px/g, "/* no numbers allowed! */");

    const baseCss = `
      body { margin: 0; background: #e0f2fe; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; }
      .pond { 
        width: 500px; height: 400px; background: #38bdf8; border-radius: 20px; 
        display: flex; position: relative; padding: 20px; box-sizing: border-box;
        border: 10px solid #0369a1; box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        ${cleanedCss} 
      }
      .rabbit { font-size: 60px; z-index: 10; order: 0; transition: all 0.4s ease; }
      .goal { 
        font-size: 60px; position: absolute; opacity: 0.4; z-index: 5;
        ${lvl === 0 ? "right: 20px; top: 20px;" : ""}
        ${lvl === 1 ? "left: 50%; top: 20px; transform: translateX(-50%);" : ""}
        ${lvl === 2 ? "left: 20px; bottom: 20px;" : ""}
        ${lvl === 3 ? "left: 50%; top: 50%; transform: translate(-50%, -50%);" : ""}
        ${lvl === 4 ? "position: relative; margin: 0;" : ""}
        ${lvl === 5 ? "right: 20px; top: 20px; position: absolute;" : ""}
        ${lvl === 8 ? "position: relative; bottom: -100px;" : ""}
        ${lvl === 9 ? "position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);" : ""}
      }
      .col-rev .goal { position: absolute; bottom: 20px; left: 20px; }
      .row-rev .goal { left: 20px; top: 20px; position: absolute; }
      .final .goal { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); }
      /* Individual Level Goal Positioning */
      .vertical .goal { position: absolute; bottom: 20px; left: 20px; }
      .both .goal { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); }
      .row-to-col .goal { position: relative; display: flex; flex-direction: column; }
    `;

    doc.open();
    doc.write(`<html><head><style>${baseCss}</style></head><body>${levels[lvl].html}</body></html>`);
    doc.close();
  };

  const checkSolution = () => {
    if (!iframeRef.current) return;
    const doc = iframeRef.current.contentDocument;
    const pond = doc.querySelector(".pond");
    const rabbit = doc.querySelector(".rabbit");
    const goal = doc.querySelector(".goal");

    if (!rabbit || !goal || !pond) return;

    // Helper to handle win
    const win = () => {
      setStatus("win");
      setGlobalScore(s => s + 100);
    };

    // Special verification for Keyword-based levels
    const kwin = (keyword) => userCss.toLowerCase().includes(keyword.toLowerCase());

    if (lvl === 4 && kwin("column")) return win();
    if (lvl === 5 && kwin("row-reverse")) return win();
    if (lvl === 6 && kwin("space-around")) return win();
    if (lvl === 7 && kwin("wrap")) return win();
    if (lvl === 8 && kwin("column-reverse")) return win();
    if (lvl === 9 && kwin("center") && kwin("row-reverse")) return win();

    const rRect = rabbit.getBoundingClientRect();
    const gRect = goal.getBoundingClientRect();

    const diffX = Math.abs(rRect.left - gRect.left);
    const diffY = Math.abs(rRect.top - gRect.top);

    if (diffX < 20 && diffY < 20) {
      setStatus("win");
      setGlobalScore(s => s + 100);
    } else {
      setStatus("error");
    }
  };

  return (
    <div className="rg-full-overlay css-legend">
      <div className="rg-game-header">
        <div className="rg-title-stack">
          <h2>⚡ CSS Legend: Flexbox Quest</h2>
          <div className="rg-lvl-badge">Stage {levels[lvl].id}: {levels[lvl].title}</div>
        </div>
        <button className="rg-close-btn" onClick={onClose}>Exit Training</button>
      </div>

      <div className="rg-game-body">
        {/* INSTRUCTIONS & EDITOR */}
        <div className="rg-editor-panel">
          <div className="lvl-guide-box">
            <h4 className="mission-title">Objective</h4>
            <p className="mission-text">{levels[lvl].mission}</p>
            
            <div className="theory-box">
              <strong>Concept:</strong>
              <p>{levels[lvl].theory}</p>
            </div>
          </div>

          <div className="rg-editor-section">
            <div className="rg-editor-label">CSS Rules (.pond container)</div>
            <div className="editor-wrap">
              <pre className="code-static">.pond {'{'}</pre>
              <pre className="code-static">  display: flex;</pre>
              <textarea 
                className="rg-textarea css-only"
                value={userCss}
                onChange={(e) => setUserCss(e.target.value)}
                placeholder="e.g. justify-content: center;"
                spellCheck="false"
              />
              <pre className="code-static">{'}'}</pre>
            </div>
          </div>

          <div className="rg-action-btns">
            <button className="rg-btn check" onClick={checkSolution}>Submit Answer</button>
            <button className="rg-btn hint" onClick={() => setShowSolution(!showSolution)}>
              {showSolution ? "Hide Solution" : "Stuck? See Solution"}
            </button>
          </div>

          {showSolution && (
            <div className="solution-revealed">
              <strong>Correct Code:</strong>
              <code>{levels[lvl].solution}</code>
            </div>
          )}

          {status === "win" && (
            <div className="win-overlay">
              <div className="win-content">
                <h3>🎉 Level Mastered!</h3>
                <button className="rg-btn next" onClick={() => (lvl + 1 < levels.length ? setLvl(lvl + 1) : onClose())}>
                  {lvl + 1 < levels.length ? "Next Challenge ⏭" : "Complete Training 🏆"}
                </button>
              </div>
            </div>
          )}
          {status === "error" && <div className="rg-msg error">❌ Not quite aligned. Check your properties!</div>}
        </div>

        {/* WORLD PREVIEW */}
        <div className="rg-preview-panel">
          <div className="rg-editor-label">Flexbox Island (Simulation)</div>
          <iframe ref={iframeRef} className="rg-iframe pond-view" />
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   CSS SELECTOR DETECTIVE (Kitchen Theme)
   ═══════════════════════════════════════════════ */
const SelectorDetectiveGame = ({ onClose, setGlobalScore }) => {
  const [lvl, setLvl] = useState(() => {
    return parseInt(localStorage.getItem("unovatom_det_lvl") || "0");
  });
  const [selector, setSelector] = useState("");
  const [status, setStatus] = useState(null);
  const [showSolution, setShowSolution] = useState(false);
  const iframeRef = useRef(null);

  const levels = [
    {
      id: 1,
      title: "Targeting Tags",
      mission: "Select all the plates 🍽️ on the table.",
      theory: "Type the name of the tag (e.g., `div`, `p`, `h1`) to select all elements of that type.",
      solution: "plate",
      html: '<plate></plate><plate></plate><apple></apple>',
      targets: 'plate'
    },
    {
      id: 2,
      title: "The Fancy Plate",
      mission: "Select the plate with the ID 'fancy'.",
      theory: "Use `#` followed by the ID name to select a single unique element.",
      solution: "#fancy",
      html: '<plate></plate><plate id="fancy"></plate><plate></plate>',
      targets: '#fancy'
    },
    {
      id: 3,
      title: "Small Snacks",
      mission: "Select only the small apples 🍎.",
      theory: "Use `.` followed by the class name to select elements belonging to that category.",
      solution: ".small",
      html: '<apple></apple><apple class="small"></apple><plate><apple class="small"></apple></plate>',
      targets: '.small'
    },
    {
      id: 4,
      title: "Apple on a Plate",
      mission: "Select the apple 🍎 that is sitting on a plate 🍽️.",
      theory: "Use a space between selectors (A B) to select B that is inside A.",
      solution: "plate apple",
      html: '<apple></apple><plate><apple></apple></plate><plate></plate>',
      targets: 'plate apple'
    },
    {
      id: 5,
      title: "Fancy Apple",
      mission: "Select the apple sitting on the fancy plate.",
      theory: "Combine ID and descendant selectors for precision.",
      solution: "#fancy apple",
      html: '<plate><apple></apple></plate><plate id="fancy"><apple></apple></plate>',
      targets: '#fancy apple'
    },
    {
      id: 6,
      title: "The Universal Hunger",
      mission: "Select everything on the table!",
      theory: "The `*` selector targets every single element on the page.",
      solution: "*",
      html: '<plate></plate><apple></apple><pickle></pickle><box></box>',
      targets: 'plate, apple, pickle, box'
    },
    {
      id: 7,
      title: "Mixing It Up",
      mission: "Select all plates and all pickles.",
      theory: "Use a comma `,` to select multiple different types of elements at once.",
      solution: "plate, pickle",
      html: '<plate></plate><apple></apple><pickle></pickle><plate></plate><pickle></pickle>',
      targets: 'plate, pickle'
    },
    {
      id: 8,
      title: "Direct Children",
      mission: "Select the apple that is a direct child of the box.",
      theory: "Use `>` to select ONLY immediate children (not grand-children).",
      solution: "box > apple",
      html: '<box><apple></apple></box><box><plate><apple></apple></plate></box>',
      targets: 'box > apple'
    },
    {
      id: 9,
      title: "Specific Order",
      mission: "Select the second plate on the table.",
      theory: "`:nth-child(n)` selects the nth element in its parent container.",
      solution: "plate:nth-child(2)",
      html: '<plate></plate><plate></plate><plate></plate>',
      targets: 'plate:nth-child(2)'
    },
    {
      id: 10,
      title: "First of Class",
      mission: "Select the first apple with the class 'small'.",
      theory: "Use `:first-of-type` or combine class with nth-child.",
      solution: "apple.small:first-of-type",
      html: '<apple class="small"></apple><apple class="small"></apple><apple></apple>',
      targets: 'apple.small:first-of-type'
    }
  ];

  useEffect(() => {
    localStorage.setItem("unovatom_det_lvl", lvl.toString());
    updatePreview();
    setStatus(null);
    setShowSolution(false);
    setSelector("");
  }, [lvl]);

  useEffect(() => {
    updatePreview();
  }, [selector]);

  const updatePreview = () => {
    if (!iframeRef.current) return;
    const doc = iframeRef.current.contentDocument;

    const baseCss = `
      body { 
        margin: 0; background: #334155; height: 100vh; 
        display: flex; align-items: center; justify-content: center;
        perspective: 1000px;
      }
      .table { 
        width: 90%; max-width: 600px; height: 320px; background: #94a3b8; border-radius: 24px; 
        border-bottom: 15px solid #64748b; position: relative;
        display: flex; align-items: center; justify-content: center; gap: 20px;
        box-shadow: 0 40px 60px rgba(0,0,0,0.4);
        padding: 20px; box-sizing: border-box;
      }
      plate, apple, pickle, box { display: block; position: relative; transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
      plate { width: 100px; height: 100px; background: white; border-radius: 50%; box-shadow: 0 4px 0 #cbd5e1; display: flex; align-items: center; justify-content: center; }
      #fancy { background: #fef3c7; border: 4px solid #f59e0b; }
      apple { width: 40px; height: 40px; background: #ef4444; border-radius: 50%; box-shadow: inset -4px -4px 0 rgba(0,0,0,0.1); }
      apple.small { width: 25px; height: 25px; }
      apple::after { content: ""; position: absolute; top: -5px; left: 50%; width: 4px; height: 10px; background: #166534; border-radius: 2px; }
      pickle { width: 30px; height: 60px; background: #16a34a; border-radius: 15px; border: 2px solid #14532d; }
      box { width: 80px; height: 80px; background: #92400e; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
      
      /* THE MAGIC SELECTION STYLES */
      ${selector} { 
        transform: translateY(-20px) scale(1.1) rotate(5deg);
        filter: drop-shadow(0 20px 20px rgba(0,0,0,0.3));
        outline: 4px dashed #fbbf24;
        outline-offset: 10px;
      }
    `;

    doc.open();
    doc.write(`<html><head><style>${baseCss}</style></head><body><div class="table">${levels[lvl].html}</div></body></html>`);
    doc.close();
  };

  const check = () => {
    const doc = iframeRef.current.contentDocument;
    try {
      const selected = Array.from(doc.querySelectorAll(selector));
      const targetQuery = levels[lvl].targets;
      const actualTargets = Array.from(doc.querySelectorAll(targetQuery));
      
      const isCorrect = selected.length > 0 && 
                        selected.length === actualTargets.length && 
                        selected.every(el => actualTargets.includes(el));

      if (isCorrect) {
        setStatus("win");
        setGlobalScore(s => s + 100);
      } else {
        setStatus("error");
      }
    } catch(e) {
      setStatus("error");
    }
  };

  return (
    <div className="rg-full-overlay css-detective">
      <div className="rg-game-header">
        <div className="rg-title-stack">
          <h2>🔍 CSS Selector Detective</h2>
          <div className="rg-lvl-badge">Observation {lvl + 1}: {levels[lvl].title}</div>
        </div>
        <button className="rg-close-btn" onClick={onClose}>Finish Investigation</button>
      </div>

      <div className="rg-game-body">
        <div className="rg-editor-panel">
          <div className="lvl-guide-box" style={{ background: '#fff7ed', borderColor: '#fed7aa' }}>
            <h4 className="mission-title" style={{ color: '#9a3412' }}>Case Details</h4>
            <p className="mission-text">{levels[lvl].mission}</p>
            <div className="theory-box">
              <strong>Clue:</strong>
              <p>{levels[lvl].theory}</p>
            </div>
          </div>

          <div className="rg-editor-section">
            <div className="rg-editor-label" style={{ color: '#ea580c' }}>Search Command (Enter CSS Selector)</div>
            <div className="editor-wrap" style={{ background: '#1e1b4b' }}>
              <input 
                className="rg-selector-input"
                value={selector}
                onChange={(e) => setSelector(e.target.value)}
                placeholder="Type selector here... eg. #fancy"
              />
            </div>
          </div>

          <div className="rg-action-btns">
            <button className="rg-btn check" style={{ background: '#ea580c' }} onClick={check}>Run Search</button>
            <button className="rg-btn hint" onClick={() => setShowSolution(!showSolution)}>See Solution</button>
          </div>

          {showSolution && (
            <div className="solution-revealed" style={{ background: '#fff7ed', borderColor: '#f97316' }}>
              <strong>The Secret Code:</strong>
              <code>{levels[lvl].solution}</code>
            </div>
          )}

          {status === "win" && (
            <div className="win-overlay">
              <div className="win-content">
                <h3 style={{ color: '#9a3412' }}>🔍 Target Captured!</h3>
                <button className="rg-btn next" style={{ background: '#ea580c' }} onClick={() => (lvl + 1 < levels.length ? setLvl(lvl + 1) : onClose())}>
                  {lvl + 1 < levels.length ? "Next Case ⏭" : "Chief Detective Achievement 🏆"}
                </button>
              </div>
            </div>
          )}
          {status === "error" && <div className="rg-msg error">❌ Search returned wrong elements. Try again!</div>}
        </div>

        <div className="rg-preview-panel">
          <div className="rg-editor-label">Investigation Scene (The Table)</div>
          <iframe ref={iframeRef} className="rg-iframe table-view" />
        </div>
      </div>
    </div>
  );
};


/* ═══════════════════════════════════════════════
   GAME 3: FIX THE CODE (Debugging)
   ═══════════════════════════════════════════════ */
const FixCodeGame = ({ onClose, setGlobalScore }) => {
  const [lvl, setLvl] = useState(() => parseInt(localStorage.getItem("unovatom_fix_lvl") || "0"));
  const [code, setCode] = useState("");
  const [status, setStatus] = useState(null);
  const iframeRef = useRef(null);

  const levels = [
    {
      id: 1, title: "Broken Heading", mission: "Fix the broken H1 tag so it displays 'Hello World' correctly.",
      broken: "<h1 Hello World </h1",
      fix: "<h1>Hello World</h1>"
    },
    {
      id: 2, title: "Missing Source", mission: "The image is broken! Add the correct 'src' attribute. (Use: https://placehold.co/100)",
      broken: '<img "https://placehold.co/100">',
      fix: '<img src="https://placehold.co/100">'
    },
    {
      id: 3, title: "Style Error", mission: "The background should be red. Fix the 'background' property.",
      broken: '<button style="background:gren;">Red Button</button>',
      fix: '<button style="background:red;">Red Button</button>'
    }
  ];

  useEffect(() => {
    localStorage.setItem("unovatom_fix_lvl", lvl.toString());
    setCode(levels[lvl].broken);
    setStatus(null);
  }, [lvl]);

  useEffect(() => {
    if (iframeRef.current) {
        const doc = iframeRef.current.contentDocument;
        doc.open();
        doc.write(`<html><body>${code}</body></html>`);
        doc.close();
    }
  }, [code]);

  const check = () => {
    const clean = code.replace(/\s/g, '').toLowerCase();
    const target = levels[lvl].fix.replace(/\s/g, '').toLowerCase();
    
    if (clean === target) {
      setStatus("win");
      setGlobalScore(s => s + 100);
    } else {
      setStatus("error");
    }
  };

  return (
    <div className="rg-full-overlay fix-game">
      <div className="rg-game-header">
        <div className="rg-title-stack">
           <h2>🧩 Fix the Code</h2>
           <div className="rg-lvl-badge">Debug Session {lvl + 1}: {levels[lvl].title}</div>
        </div>
        <button className="rg-close-btn" onClick={onClose}>Exit</button>
      </div>
      <div className="rg-game-body">
        <div className="rg-editor-panel">
          <div className="lvl-guide-box">
            <h4 className="mission-title">Mission Log</h4>
            <p className="mission-text">{levels[lvl].mission}</p>
          </div>
          <div className="rg-editor-section">
            <div className="rg-editor-label">Debugger Input</div>
            <div className="editor-wrap">
              <textarea className="rg-textarea" value={code} onChange={(e) => setCode(e.target.value)} spellCheck="false" />
            </div>
          </div>
          <div className="rg-action-btns">
            <button className="rg-btn check" onClick={check}>Verify Fix</button>
          </div>

          {status === "win" && (
            <div className="win-overlay">
              <div className="win-content">
                <h3>🏆 Code Corrected!</h3>
                <button className="rg-btn next" onClick={() => (lvl+1 < levels.length ? setLvl(lvl+1) : onClose())}>
                   {lvl+1 < levels.length ? "Next Level ⏭" : "Debugging complete! 🏁"}
                </button>
              </div>
            </div>
          )}
          {status === "error" && <div className="rg-msg error">❌ Still has errors! Check your tags or attributes.</div>}
        </div>
        <div className="rg-preview-panel">
          <div className="rg-editor-label">Live Debugger Preview</div>
          <iframe ref={iframeRef} className="rg-iframe" style={{background: 'white'}} />
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   GAME 4: GUESS OUTPUT (MCQ Quiz)
   ═══════════════════════════════════════════════ */
const GuessOutputGame = ({ onClose, setGlobalScore }) => {
  const [lvl, setLvl] = useState(() => parseInt(localStorage.getItem("unovatom_guess_lvl") || "0"));
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState(null);

  const levels = [
    {
      code: '<h1 style="color:blue;">Blue Text</h1>',
      options: ["The text will be black", "The text will be blue", "The text will be red"],
      correct: 1
    },
    {
      code: '<p><b>Hello</b> World</p>',
      options: ["Only 'Hello' is bold", "All text is bold", "The text is italic"],
      correct: 0
    },
    {
      code: '<ul style="list-style-type:square;"><li>Fruit</li></ul>',
      options: ["Circles", "Squares", "Numbers"],
      correct: 1
    }
  ];

  useEffect(() => {
    localStorage.setItem("unovatom_guess_lvl", lvl.toString());
    setSelected(null);
    setStatus(null);
  }, [lvl]);

  const verify = () => {
    if (selected === levels[lvl].correct) {
      setStatus("win");
      setGlobalScore(s => s + 100);
    } else {
      setStatus("error");
    }
  };

  return (
    <div className="rg-full-overlay guess-game">
      <div className="rg-game-header">
        <div className="rg-title-stack">
          <h2>🧠 Guess Output</h2>
          <div className="rg-lvl-badge">Quiz {lvl + 1}: Modern Rendering</div>
        </div>
        <button className="rg-close-btn" onClick={onClose}>Exit Quiz</button>
      </div>
      <div className="rg-game-body" style={{gridTemplateColumns: '1fr'}}>
        <div className="rg-editor-panel" style={{maxWidth: '800px', margin: '0 auto', width: '100%'}}>
          <div className="rg-editor-label">What will this code render?</div>
          <pre className="editor-wrap" style={{color: '#fbbf24', padding: '30px', fontSize: '20px', borderRadius: '1.5rem'}}>{levels[lvl].code}</pre>
          
          <div className="options-grid" style={{marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '15px'}}>
            {levels[lvl].options.map((opt, i) => (
              <button 
                 key={i} 
                 className={`rg-btn ${selected === i ? 'active-opt' : ''}`}
                 style={{
                   background: selected === i ? '#3b82f6' : '#f1f5f9', 
                   color: selected === i ? 'white' : '#1e293b',
                   padding: '20px',
                   fontSize: '18px',
                   textAlign: 'left'
                 }}
                 onClick={() => setSelected(i)}
              >
                {selected === i ? "● " : "○ "} {opt}
              </button>
            ))}
          </div>

          <button className="rg-btn check" style={{marginTop: '30px', background: '#3b82f6'}} onClick={verify} disabled={selected === null}>Check Answer</button>
          
          {status === "win" && (
            <div className="win-overlay">
              <div className="win-content">
                <h3>✅ Correct!</h3>
                <button className="rg-btn next" onClick={() => (lvl+1 < levels.length ? setLvl(lvl+1) : onClose())}>
                   {lvl+1 < levels.length ? "Next Quiz ⏭" : "You are a rendering expert! 🎓"}
                </button>
              </div>
            </div>
          )}
          {status === "error" && <div className="rg-msg error" style={{marginTop: '20px'}}>❌ Not quite. Analyze the syntax again!</div>}
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   GAME 5: BOX BUILDER (Structure)
   ═══════════════════════════════════════════════ */
const BoxBuilderGame = ({ onClose, setGlobalScore }) => {
  const [lvl, setLvl] = useState(() => parseInt(localStorage.getItem("unovatom_box_lvl") || "0"));
  const [code, setCode] = useState("");
  const [status, setStatus] = useState(null);
  const [showSolution, setShowSolution] = useState(false);
  const iframeRef = useRef(null);

  const levels = [
    { title: "Hello Box", mission: "Create a single <div> that is 100px wide and 100px tall.", solution: '<div style="width:100px; height:100px; background:gray;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.offsetWidth === 100 && d.offsetHeight === 100;
    }},
    { title: "Crimson Square", mission: "Make a 100px square with background: red.", solution: '<div style="width:100px; height:100px; background:red;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.offsetWidth === 100 && d.style.backgroundColor === 'red';
    }},
    { title: "Big & Small", mission: "Create a 200px red div and a 50px blue div.", solution: '<div style="width:200px; height:200px; background:red;"></div>\n<div style="width:50px; height:50px; background:blue;"></div>', check: (doc) => {
      const divs = Array.from(doc.querySelectorAll('div'));
      const hasBig = divs.some(d => d.offsetWidth === 200 && d.style.backgroundColor === 'red');
      const hasSmall = divs.some(d => d.offsetWidth === 50 && d.style.backgroundColor === 'blue');
      return hasBig && hasSmall;
    }},
    { title: "The Rounded Edge", mission: "Create a 100px square with a border-radius of 20px.", solution: '<div style="width:100px; height:100px; background:orange; border-radius:20px;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.borderRadius && d.style.borderRadius.includes('20px');
    }},
    { title: "Perfect Circle", mission: "Create a 100px red square and turn it into a perfect circle (50% radius).", solution: '<div style="width:100px; height:100px; background:red; border-radius:50%;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && (d.style.borderRadius.includes('50%') || d.style.borderRadius.includes('50px'));
    }},
    { title: "Border Patrol", mission: "Create a 100px square with a 10px solid black border.", solution: '<div style="width:100px; height:100px; border:10px solid black;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.borderWidth.includes('10px') && d.style.borderStyle === 'solid';
    }},
    { title: "The Pillar", mission: "Create a rectangle that is 50px wide and 300px tall.", solution: '<div style="width:50px; height:300px; background:teal;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.offsetWidth === 50 && d.offsetHeight === 300;
    }},
    { title: "Golden Slab", mission: "Create a rectangle 300px wide and 100px tall with gold background.", solution: '<div style="width:300px; height:100px; background:gold;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.offsetWidth === 300 && d.style.backgroundColor === 'gold';
    }},
    { title: "Spacing Out", mission: "Create two 100px boxes with a margin-left of 50px on the second one.", solution: '<div style="width:100px; height:100px; background:red;"></div>\n<div style="width:100px; height:100px; background:blue; margin-left:50px;"></div>', check: (doc) => {
      const divs = Array.from(doc.querySelectorAll('div'));
      return divs.length >= 2 && divs[1].style.marginLeft.includes('50px');
    }},
    { title: "Inner Space", mission: "Create a 100px box with 50px of padding on all sides.", solution: '<div style="width:100px; height:100px; background:green; padding:50px;">Text</div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.padding.includes('50px');
    }},
    { title: "Invisible Shadow", mission: "Create a 100px box with a 10px blur box-shadow.", solution: '<div style="width:100px; height:100px; background:white; shadow: 0 0 10px black;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.boxShadow.includes('10px');
    }},
    { title: "Flex Line", mission: "Use display:flex on a 500px container to put three 100px boxes in a row.", solution: '<div style="display:flex; width:500px; border:1px solid gray;">\n  <div style="width:100px; height:100px; background:red;"></div>\n  <div style="width:100px; height:100px; background:blue;"></div>\n  <div style="width:100px; height:100px; background:green;"></div>\n</div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.display === 'flex' && d.querySelectorAll('div').length === 3;
    }},
    { title: "Tower Stack", mission: "Use display:flex and flex-direction:column to stack three boxes.", solution: '<div style="display:flex; flex-direction:column; gap:5px;">\n  <div style="width:100px; height:100px; background:red;"></div>\n  <div style="width:100px; height:100px; background:green;"></div>\n  <div style="width:100px; height:100px; background:blue;"></div>\n</div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.flexDirection.includes('column');
    }},
    { title: "Center Stage", mission: "Create a flex container and use justify-content:center to center a box.", solution: '<div style="display:flex; justify-content:center;">\n  <div style="width:100px; height:100px; background:red;"></div>\n</div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.justifyContent.includes('center');
    }},
    { title: "Dead Center", mission: "Center a box both vertically and horizontally using align-items and justify-content.", solution: '<div style="display:flex; align-items:center; justify-content:center; height:300px; background:#eee;">\n  <div style="width:100px; height:100px; background:purple;"></div>\n</div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.alignItems.includes('center') && d.style.justifyContent.includes('center');
    }},
    { title: "See Through", mission: "Create a box with 0.5 opacity.", solution: '<div style="width:100px; height:100px; background:red; opacity:0.5;"></div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.opacity === '0.5';
    }},
    { title: "Nested Nest", mission: "Place a 50px box INSIDE a 200px box.", solution: '<div style="width:200px; height:200px; background:gray; padding:20px;">\n  <div style="width:50px; height:50px; background:white;"></div>\n</div>', check: (doc) => {
      const outer = doc.querySelector('div');
      return outer && outer.querySelector('div') && outer.offsetWidth === 200;
    }},
    { title: "Window Frame", mission: "Create a 200px white box with a 20px padding and a nested black box inside.", solution: '<div style="width:200px; height:200px; background:white; padding:20px; border:1px solid black;">\n  <div style="width:100%; height:100%; background:black;"></div>\n</div>', check: (doc) => {
      const outer = doc.querySelector('div');
      return outer && outer.style.padding.includes('20px') && outer.querySelector('div');
    }},
    { title: "Color Grid", mission: "Create a flex container with 4 boxes (25% width each) to form a row.", solution: '<div style="display:flex;">\n  <div style="width:25%; height:100px; background:red;"></div>\n  <div style="width:25%; height:100px; background:blue;"></div>\n  <div style="width:25%; height:100px; background:green;"></div>\n  <div style="width:25%; height:100px; background:yellow;"></div>\n</div>', check: (doc) => {
      const c = doc.querySelector('div');
      return c && c.style.display === 'flex' && c.querySelectorAll('div').length === 4;
    }},
    { title: "The UI Artist", mission: "Final Boss: Create a 300px box with rounded corners, a shadow, and center a text \'DONE\' inside.", solution: '<div style="width:300px; height:300px; background:indigo; color:white; border-radius:24px; box-shadow:0 10px 30px black; display:flex; align-items:center; justify-content:center; font-size:40px;">\n  DONE\n</div>', check: (doc) => {
      const d = doc.querySelector('div');
      return d && d.style.borderRadius && d.style.boxShadow && d.innerText.includes('DONE');
    }}
  ];

  useEffect(() => {
    localStorage.setItem("unovatom_box_lvl", lvl.toString());
    setCode("");
    setStatus(null);
    setShowSolution(false);
  }, [lvl]);

  useEffect(() => {
    if (iframeRef.current) {
        const doc = iframeRef.current.contentDocument;
        doc.open();
        doc.write(`<html><head><style>body { margin: 0; padding: 20px; font-family: sans-serif; }</style></head><body>${code}</body></html>`);
        doc.close();
    }
  }, [code]);

  const verify = () => {
    const doc = iframeRef.current.contentDocument;
    if (levels[lvl].check(doc)) {
      setStatus("win");
      setGlobalScore(s => s + 100);
    } else {
      setStatus("error");
    }
  };

  return (
    <div className="rg-full-overlay box-game">
      <div className="rg-game-header">
        <div className="rg-title-stack">
          <h2>🧱 Box Builder</h2>
          <div className="rg-lvl-badge">Architectural Stage {lvl + 1}: {levels[lvl].title}</div>
        </div>
        <button className="rg-close-btn" onClick={onClose}>Exit Builder</button>
      </div>
      <div className="rg-game-body">
        <div className="rg-editor-panel">
          <div className="lvl-guide-box">
             <h4 className="mission-title">Construction Plan</h4>
             <p className="mission-text">{levels[lvl].mission}</p>
          </div>
          <div className="rg-editor-section">
            <div className="rg-editor-label">HTML Input</div>
            <div className="editor-wrap">
              <textarea className="rg-textarea" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Type structure here... eg: <div style=\'...\'></div>" />
            </div>
          </div>
          <div className="rg-action-btns">
            <button className="rg-btn check" onClick={verify}>Verify Structure</button>
            <button className="rg-btn hint" onClick={() => setShowSolution(!showSolution)}>
              {showSolution ? "Hide Hint" : "See Clue"}
            </button>
          </div>

          {showSolution && (
            <div className="solution-revealed" style={{ background: '#f0f9ff', borderColor: '#0ea5e9', marginTop: '15px', padding: '15px', border: '1px solid', borderRadius: '12px' }}>
              <strong>Architecture Hint:</strong>
              <pre style={{ fontSize: '12px', background: '#e0f2fe', padding: '10px', borderRadius: '8px', marginTop: '5px', overflowX: 'auto' }}>
                {levels[lvl].solution}
              </pre>
            </div>
          )}

          {status === "win" && (
            <div className="win-overlay">
              <div className="win-content">
                <h3>🧱 Construction Approved!</h3>
                <button className="rg-btn next" onClick={() => (lvl+1 < levels.length ? setLvl(lvl+1) : onClose())}>
                   {lvl+1 < levels.length ? "Next Blueprints ⏭" : "Master Architect! 🏗️"}
                </button>
              </div>
            </div>
          )}
          {status === "error" && <div className="rg-msg error">❌ Building failed. Check your tags or style attributes!</div>}
        </div>
        <div className="rg-preview-panel">
           <div className="rg-editor-label">Blueprint View</div>
           <iframe ref={iframeRef} className="rg-iframe" style={{background: '#f8fafc', borderRadius: '1.5rem'}} />
        </div>
      </div>
    </div>
  );
};

export default LearningGames;
