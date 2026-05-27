import React, { useState, useEffect, useRef } from "react";
import "./game.css";

/* ═══════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════ */
const LearningGames = () => {
  const [activeGame, setActiveGame] = useState(null);
  const [score, setScore] = useState(0);

  const games = [
    { name: "Flashcards", icon: "🃏" },
    { name: "Bug Hunt",   icon: "🐛" },
    { name: "Type Racer", icon: "⌨️" },
    { name: "True/False", icon: "✅" },
    { name: "Fill Blank", icon: "✏️" },
    { name: "Anagram",    icon: "🔤" },
    { name: "Memory",     icon: "🧠" },
    { name: "Big-O",      icon: "📊" },
    { name: "Brackets",   icon: "🔗" },
    { name: "Color Guess",icon: "🎨" },
  ];

  return (
    <div className="games-page">
      <h1 className="games-page-title">🎮 Learning Games</h1>
      <p className="games-page-subtitle">Pick a game and sharpen your dev skills</p>

      {score > 0 && !activeGame && (
        <div className="game-score-pill">🏆 Total Score: {score}</div>
      )}

      {!activeGame && (
        <div className="games-grid">
          {games.map((g) => (
            <button key={g.name} className="game-tile" onClick={() => setActiveGame(g.name)}>
              <div style={{ fontSize: "1.5rem", marginBottom: "0.3rem" }}>{g.icon}</div>
              {g.name}
            </button>
          ))}
        </div>
      )}

      {activeGame && (
        <button className="game-back-btn" onClick={() => setActiveGame(null)}>
          ⬅ Back to Games
        </button>
      )}

      {activeGame === "Flashcards"  && <Flashcards />}
      {activeGame === "Bug Hunt"    && <BugHunt    setScore={setScore} />}
      {activeGame === "Type Racer"  && <TypeRacer />}
      {activeGame === "True/False"  && <TrueFalse  setScore={setScore} />}
      {activeGame === "Fill Blank"  && <FillBlank  setScore={setScore} />}
      {activeGame === "Anagram"     && <Anagram    setScore={setScore} />}
      {activeGame === "Memory"      && <MemoryGame setScore={setScore} />}
      {activeGame === "Big-O"       && <BigO       setScore={setScore} />}
      {activeGame === "Brackets"    && <Brackets />}
      {activeGame === "Color Guess" && <ColorGuess setScore={setScore} />}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   FLASHCARDS
   ═══════════════════════════════════════════════ */
const Flashcards = () => {
  const cards = [
    { q: "What is a closure?",          a: "A function that retains access to its outer scope" },
    { q: "let vs var?",                 a: "let is block-scoped; var is function-scoped" },
    { q: "What is a Promise?",          a: "An object representing eventual completion or failure" },
    { q: "What does === check?",        a: "Strict equality — value AND type" },
    { q: "What is the event loop?",     a: "Mechanism that handles async callbacks in JS" },
  ];

  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const next = (e) => {
    e.stopPropagation();
    setI((i + 1) % cards.length);
    setFlipped(false);
  };

  const prev = (e) => {
    e.stopPropagation();
    setI((i - 1 + cards.length) % cards.length);
    setFlipped(false);
  };

  return (
    <div className="game-card">
      <div className="game-card-title">🃏 Flashcards</div>
      <p className="flashcard-hint">Click the card to reveal the answer</p>

      <div className="flashcard-wrapper" onClick={() => setFlipped(!flipped)}>
        <div className={`flashcard-inner ${flipped ? "flipped" : ""}`}>
          <div className="flashcard-front">{cards[i].q}</div>
          <div className="flashcard-back">{cards[i].a}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
        <button className="game-btn" onClick={prev}>← Prev</button>
        <button className="game-btn" onClick={next}>Next →</button>
        <span style={{ marginLeft: "auto", fontSize: "0.8rem", color: "#94a3b8", alignSelf: "center" }}>
          {i + 1} / {cards.length}
        </span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   BUG HUNT
   ═══════════════════════════════════════════════ */
const BugHunt = ({ setScore }) => {
  const questions = [
    { code: "console.log(x);\nlet x = 5;",              answer: "referenceerror",  label: "ReferenceError" },
    { code: "const obj = null;\nconsole.log(obj.name);", answer: "typeerror",       label: "TypeError" },
    { code: "eval('2 +* 3');",                           answer: "syntaxerror",     label: "SyntaxError" },
  ];

  const [qi, setQi]       = useState(0);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [done, setDone]   = useState(false);

  const check = () => {
    const correct = input.trim().toLowerCase().includes(questions[qi].answer);
    setFeedback(correct ? "success" : "error");
    if (correct) setScore((s) => s + 1);
    setTimeout(() => {
      setFeedback(null);
      setInput("");
      if (qi + 1 < questions.length) setQi(qi + 1);
      else setDone(true);
    }, 1200);
  };

  if (done) return (
    <div className="game-card">
      <div className="game-result-banner">
        <span className="result-icon">🎉</span> Bug Hunt complete!
      </div>
    </div>
  );

  return (
    <div className="game-card">
      <div className="game-card-title">🐛 Bug Hunt — Q{qi + 1}/{questions.length}</div>
      <p className="game-question">What error does this code throw?</p>
      <pre className="game-code">{questions[qi].code}</pre>
      <input
        className="game-input"
        placeholder={`e.g. ${questions[qi].label}`}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && check()}
      />
      <button className="game-btn" onClick={check}>Submit</button>
      {feedback && (
        <div className={`game-feedback ${feedback}`}>
          {feedback === "success" ? "✅ Correct!" : `❌ Expected: ${questions[qi].label}`}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   TYPE RACER
   ═══════════════════════════════════════════════ */
const TypeRacer = () => {
  const snippets = [
    "const sum = (a, b) => a + b;",
    "const arr = [1, 2, 3].map(x => x * 2);",
    "async function fetchData() { return await api(); }",
  ];

  const [si, setSi]       = useState(0);
  const [input, setInput] = useState("");
  const [done, setDone]   = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [wpm, setWpm]     = useState(null);

  const target = snippets[si];
  const progress = Math.round((input.length / target.length) * 100);

  const handleChange = (e) => {
    const val = e.target.value;
    if (!startTime) setStartTime(Date.now());
    setInput(val);
    if (val === target) {
      const mins = (Date.now() - startTime) / 60000;
      setWpm(Math.round((target.split(" ").length / mins)));
      setDone(true);
    }
  };

  const next = () => {
    setSi((si + 1) % snippets.length);
    setInput("");
    setDone(false);
    setStartTime(null);
    setWpm(null);
  };

  return (
    <div className="game-card">
      <div className="game-card-title">⌨️ Type Racer</div>
      <div className="game-progress-bar">
        <div className="game-progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <pre className="game-code">{target}</pre>
      <textarea
        className="game-textarea"
        placeholder="Start typing..."
        value={input}
        onChange={handleChange}
        disabled={done}
      />
      {done && (
        <div className="game-result-banner">
          <span className="result-icon">🔥</span>
          Perfect! {wpm} WPM
          <button className="game-btn" style={{ marginLeft: "auto" }} onClick={next}>Next →</button>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   TRUE / FALSE
   ═══════════════════════════════════════════════ */
const TrueFalse = ({ setScore }) => {
  const questions = [
    { q: "JavaScript is single-threaded",          a: true  },
    { q: "typeof null === 'object'",               a: true  },
    { q: "=== checks value only, not type",        a: false },
    { q: "Arrow functions have their own `this`",  a: false },
    { q: "NaN === NaN evaluates to true",          a: false },
  ];

  const [qi, setQi]         = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [done, setDone]     = useState(false);

  const answer = (choice) => {
    if (answered) return;
    setAnswered(true);
    const correct = choice === questions[qi].a;
    setFeedback(correct ? "success" : "error");
    if (correct) setScore((s) => s + 1);
    setTimeout(() => {
      setFeedback(null);
      setAnswered(false);
      if (qi + 1 < questions.length) setQi(qi + 1);
      else setDone(true);
    }, 1000);
  };

  if (done) return (
    <div className="game-card">
      <div className="game-result-banner"><span className="result-icon">🎉</span> All done!</div>
    </div>
  );

  return (
    <div className="game-card">
      <div className="game-card-title">✅ True / False — Q{qi + 1}/{questions.length}</div>
      <p className="game-question">{questions[qi].q}</p>
      <div className="game-options">
        <button
          className={`game-option-btn ${feedback && questions[qi].a === true ? "correct" : feedback && !questions[qi].a ? "wrong" : ""}`}
          onClick={() => answer(true)}
        >
          ✅ True
        </button>
        <button
          className={`game-option-btn ${feedback && questions[qi].a === false ? "correct" : feedback && questions[qi].a ? "wrong" : ""}`}
          onClick={() => answer(false)}
        >
          ❌ False
        </button>
      </div>
      {feedback && (
        <div className={`game-feedback ${feedback}`}>
          {feedback === "success" ? "✅ Correct!" : `❌ Answer: ${questions[qi].a ? "True" : "False"}`}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   FILL IN THE BLANK
   ═══════════════════════════════════════════════ */
const FillBlank = ({ setScore }) => {
  const questions = [
    { q: "const x = ___ + 5; // x is 15",  answer: "10" },
    { q: "___ is used to declare a block-scoped variable", answer: "let" },
    { q: "typeof ___ === 'undefined'",      answer: "undefined" },
  ];

  const [qi, setQi]         = useState(0);
  const [input, setInput]   = useState("");
  const [feedback, setFeedback] = useState(null);

  const check = () => {
    const correct = input.trim().toLowerCase() === questions[qi].answer.toLowerCase();
    setFeedback(correct ? "success" : "error");
    if (correct) setScore((s) => s + 1);
    setTimeout(() => {
      setFeedback(null);
      setInput("");
      if (qi + 1 < questions.length) setQi(qi + 1);
    }, 1100);
  };

  return (
    <div className="game-card">
      <div className="game-card-title">✏️ Fill in the Blank — Q{qi + 1}/{questions.length}</div>
      <p className="game-question">{questions[qi].q}</p>
      <input
        className="game-input"
        placeholder="Your answer..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && check()}
      />
      <button className="game-btn" onClick={check}>Check</button>
      {feedback && (
        <div className={`game-feedback ${feedback}`}>
          {feedback === "success" ? "✅ Correct!" : `❌ Answer: ${questions[qi].answer}`}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   ANAGRAM
   ═══════════════════════════════════════════════ */
const Anagram = ({ setScore }) => {
  const words = ["react", "closure", "promise", "async", "module"];

  const [wi, setWi]         = useState(0);
  const [input, setInput]   = useState("");
  const [feedback, setFeedback] = useState(null);
  const [shuffled, setShuffled] = useState(() => shuffle(words[0]));

  function shuffle(w) {
    let arr = w.split("");
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.join("") === w ? shuffle(w) : arr.join("");
  }

  const check = () => {
    const correct = input.trim().toLowerCase() === words[wi];
    setFeedback(correct ? "success" : "error");
    if (correct) setScore((s) => s + 1);
    setTimeout(() => {
      setFeedback(null);
      setInput("");
      const next = (wi + 1) % words.length;
      setWi(next);
      setShuffled(shuffle(words[next]));
    }, 1100);
  };

  return (
    <div className="game-card">
      <div className="game-card-title">🔤 Anagram</div>
      <p className="game-question">Unscramble this word:</p>
      <div className="anagram-letters">
        {shuffled.split("").map((ch, i) => (
          <div key={i} className="anagram-letter" style={{ animationDelay: `${i * 50}ms` }}>{ch.toUpperCase()}</div>
        ))}
      </div>
      <input
        className="game-input"
        placeholder="Your answer..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && check()}
      />
      <button className="game-btn" onClick={check}>Submit</button>
      {feedback && (
        <div className={`game-feedback ${feedback}`}>
          {feedback === "success" ? "✅ Correct!" : `❌ Answer: ${words[wi]}`}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   MEMORY GAME
   ═══════════════════════════════════════════════ */
const MemoryGame = ({ setScore }) => {
  const pairs = [
    { id: 1, value: "Closure" },    { id: 1, value: "Preserved scope" },
    { id: 2, value: "Promise" },    { id: 2, value: "Async result" },
    { id: 3, value: "let" },        { id: 3, value: "Block scope" },
    { id: 4, value: "Array.map" },  { id: 4, value: "Returns new array" },
  ];

  const [cards]    = useState(() => [...pairs].sort(() => Math.random() - 0.5));
  const [selected, setSelected] = useState([]);
  const [matched,  setMatched]  = useState([]);
  const [feedback, setFeedback] = useState(null);

  const handleClick = (card, idx) => {
    if (selected.length === 2 || selected.find((s) => s.idx === idx) || matched.includes(card.id)) return;
    const next = [...selected, { ...card, idx }];
    setSelected(next);
    if (next.length === 2) {
      if (next[0].id === next[1].id) {
        setMatched((m) => [...m, next[0].id]);
        setScore((s) => s + 1);
        setFeedback("success");
      } else {
        setFeedback("error");
      }
      setTimeout(() => { setSelected([]); setFeedback(null); }, 900);
    }
  };

  const done = matched.length === pairs.length / 2;

  return (
    <div className="game-card">
      <div className="game-card-title">🧠 Memory Match</div>
      {done ? (
        <div className="game-result-banner"><span className="result-icon">🎉</span> All pairs matched!</div>
      ) : (
        <>
          <div className="memory-grid">
            {cards.map((card, idx) => {
              const isSelected = selected.find((s) => s.idx === idx);
              const isMatched  = matched.includes(card.id);
              return (
                <div
                  key={idx}
                  className={`memory-card ${isSelected || isMatched ? "selected" : ""}`}
                  onClick={() => handleClick(card, idx)}
                >
                  {isSelected || isMatched ? card.value : "?"}
                </div>
              );
            })}
          </div>
          {feedback && (
            <div className={`game-feedback ${feedback}`}>
              {feedback === "success" ? "✅ Match!" : "❌ No match, try again"}
            </div>
          )}
        </>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   BIG-O NOTATION
   ═══════════════════════════════════════════════ */
const BigO = ({ setScore }) => {
  const questions = [
    { q: "Binary Search",          a: "O(log n)" },
    { q: "Bubble Sort",            a: "O(n²)" },
    { q: "Hash table lookup",      a: "O(1)" },
    { q: "Merge Sort",             a: "O(n log n)" },
    { q: "Linear Search",          a: "O(n)" },
  ];

  const [qi, setQi]         = useState(0);
  const [input, setInput]   = useState("");
  const [feedback, setFeedback] = useState(null);

  const check = () => {
    const correct = input.trim().replace(/\s/g, "").toLowerCase() ===
                    questions[qi].a.replace(/\s/g, "").toLowerCase();
    setFeedback(correct ? "success" : "error");
    if (correct) setScore((s) => s + 1);
    setTimeout(() => {
      setFeedback(null);
      setInput("");
      if (qi + 1 < questions.length) setQi(qi + 1);
    }, 1100);
  };

  return (
    <div className="game-card">
      <div className="game-card-title">📊 Big-O Notation — Q{qi + 1}/{questions.length}</div>
      <p className="game-question">What is the time complexity of: <strong>{questions[qi].q}</strong>?</p>
      <input
        className="game-input"
        placeholder="e.g. O(n log n)"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && check()}
      />
      <button className="game-btn" onClick={check}>Submit</button>
      {feedback && (
        <div className={`game-feedback ${feedback}`}>
          {feedback === "success" ? "✅ Correct!" : `❌ Answer: ${questions[qi].a}`}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   BRACKETS VALIDATOR
   ═══════════════════════════════════════════════ */
const Brackets = () => {
  const examples = ["({[]})", "([)]", "{{}}", "((()"];
  const [input, setInput]   = useState("");
  const [result, setResult] = useState(null);

  const isValid = (s) => {
    const stack = [];
    const map = { ")": "(", "}": "{", "]": "[" };
    for (let c of s) {
      if ("({[".includes(c)) stack.push(c);
      else if (stack.pop() !== map[c]) return false;
    }
    return stack.length === 0;
  };

  const check = () => setResult(isValid(input));

  return (
    <div className="game-card">
      <div className="game-card-title">🔗 Bracket Validator</div>
      <p className="game-question">Enter a bracket sequence — is it valid?</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.875rem" }}>
        {examples.map((ex) => (
          <button key={ex} className="game-option-btn" style={{ fontSize: "0.8rem", padding: "0.3rem 0.7rem" }}
            onClick={() => { setInput(ex); setResult(null); }}>
            {ex}
          </button>
        ))}
      </div>
      <input
        className="game-input"
        placeholder="e.g. {[()]}"
        value={input}
        onChange={(e) => { setInput(e.target.value); setResult(null); }}
        onKeyDown={(e) => e.key === "Enter" && check()}
      />
      <button className="game-btn" onClick={check}>Validate</button>
      {result !== null && (
        <div className={`game-feedback ${result ? "success" : "error"}`}>
          {result ? "✅ Valid brackets!" : "❌ Invalid brackets!"}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   COLOR GUESS
   ═══════════════════════════════════════════════ */
const ColorGuess = ({ setScore }) => {
  const questions = [
    { hex: "#FF0000", name: "Red",    options: ["Red",    "Blue",   "Green"]  },
    { hex: "#00FF00", name: "Green",  options: ["Yellow", "Green",  "Purple"] },
    { hex: "#0000FF", name: "Blue",   options: ["Blue",   "Orange", "Pink"]   },
    { hex: "#FFFF00", name: "Yellow", options: ["White",  "Yellow", "Cyan"]   },
    { hex: "#FF00FF", name: "Magenta",options: ["Magenta","Teal",   "Brown"]  },
  ];

  const [qi, setQi]         = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [chosen, setChosen] = useState(null);

  const answer = (opt) => {
    if (chosen) return;
    setChosen(opt);
    const correct = opt === questions[qi].name;
    setFeedback(correct ? "success" : "error");
    if (correct) setScore((s) => s + 1);
    setTimeout(() => {
      setFeedback(null);
      setChosen(null);
      if (qi + 1 < questions.length) setQi(qi + 1);
    }, 1000);
  };

  return (
    <div className="game-card">
      <div className="game-card-title">🎨 Color Guess — Q{qi + 1}/{questions.length}</div>
      <p className="game-question">What color is this?</p>
      <div className="color-swatch" style={{ background: questions[qi].hex }} />
      <div className="game-options">
        {questions[qi].options.map((opt) => (
          <button
            key={opt}
            className={`game-option-btn ${chosen === opt ? (opt === questions[qi].name ? "correct" : "wrong") : ""}`}
            onClick={() => answer(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
      {feedback && (
        <div className={`game-feedback ${feedback}`}>
          {feedback === "success" ? "✅ Correct!" : `❌ It was ${questions[qi].name}`}
        </div>
      )}
    </div>
  );
};

export default LearningGames;
