import { useState, useCallback, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { codeUniverseProblems } from "../data/mockData";
import { useTheme } from "../context/ThemeContext";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import { transform } from "sucrase";
import api from "../services/api";

const DIFF_COLOR = {
  Easy: "success",
  Medium: "warning",
  Hard: "danger",
};

const jsLikeLangs = new Set(["javascript", "typescript"]);

const transpileTypeScriptToJavaScript = (source) => {
  try {
    const result = transform(source, { transforms: ["typescript"] });
    return { ok: true, code: result.code };
  } catch (err) {
    return {
      ok: false,
      error: err?.message ? String(err.message) : String(err),
    };
  }
};

const getRunnableJavaScript = (source, lang) => {
  if (lang === "typescript") {
    return transpileTypeScriptToJavaScript(source);
  }
  return { ok: true, code: source };
};

let pyodideLoaderPromise = null;

const loadPyodideRuntime = async () => {
  if (window.pyodide) return window.pyodide;

  if (!window.loadPyodide) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Failed to load Python runtime."));
      document.head.appendChild(script);
    });
  }

  if (!pyodideLoaderPromise) {
    pyodideLoaderPromise = window.loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/",
    }).then((pyodide) => {
      window.pyodide = pyodide;
      return pyodide;
    });
  }

  return pyodideLoaderPromise;
};

const runFunctionStyleJavaScriptCase = (code, problem, tc) => {
  // eslint-disable-next-line no-new-func
  const fn = new Function(`${code}; return ${problem.fnName};`)();
  const result = fn(...tc.args);
  const pass = JSON.stringify(result) === JSON.stringify(tc.expected);
  return {
    status: pass ? "pass" : "fail",
    input: JSON.stringify(tc.args),
    expected: JSON.stringify(tc.expected),
    got: JSON.stringify(result),
  };
};

const runStdinJavaScriptCase = (code, tc) => {
  const logs = [];
  const fakeConsole = {
    log: (...args) => logs.push(args.join(" ")),
    error: (...args) => logs.push(args.join(" ")),
  };
  const fakeRequire = (mod) => {
    if (mod === "fs") {
      return {
        readFileSync: () => String(tc.input ?? ""),
      };
    }
    throw new Error(`Unsupported module: ${mod}`);
  };

  // eslint-disable-next-line no-new-func
  const runner = new Function("require", "console", code);
  runner(fakeRequire, fakeConsole);

  const actual = logs.join("\n").trim();
  const expected = String(tc.expected ?? "").trim();
  const pass = actual === expected;

  return {
    status: pass ? "pass" : "fail",
    input: String(tc.input ?? ""),
    expected,
    got: actual,
  };
};

const executeStdinJavaScript = (code, input) => {
  const logs = [];
  const fakeConsole = {
    log: (...args) => logs.push(args.join(" ")),
    error: (...args) => logs.push(args.join(" ")),
  };
  const fakeRequire = (mod) => {
    if (mod === "fs") {
      return {
        readFileSync: () => String(input ?? ""),
      };
    }
    throw new Error(`Unsupported module: ${mod}`);
  };

  // eslint-disable-next-line no-new-func
  const runner = new Function("require", "console", code);
  runner(fakeRequire, fakeConsole);

  return logs.join("\n");
};

const runStdinPythonCase = async (code, tc) => {
  const pyodide = await loadPyodideRuntime();
  const runner = `
import sys, io, traceback
__input__ = ${JSON.stringify(String(tc.input ?? ""))}
__code__ = ${JSON.stringify(code)}
__output__ = ''
__error__ = ''
_old_stdin = sys.stdin
_old_stdout = sys.stdout
_old_stderr = sys.stderr
_capture_out = io.StringIO()
_capture_err = io.StringIO()
sys.stdin = io.StringIO(__input__)
sys.stdout = _capture_out
sys.stderr = _capture_err
try:
    exec(__code__, {})
except Exception:
    __error__ = traceback.format_exc()
finally:
    __output__ = _capture_out.getvalue()
    sys.stdin = _old_stdin
    sys.stdout = _old_stdout
    sys.stderr = _old_stderr
`;

  await pyodide.runPythonAsync(runner);

  const outputProxy = pyodide.globals.get("__output__");
  const errorProxy = pyodide.globals.get("__error__");
  const actual = (outputProxy?.toJs ? String(outputProxy.toJs()) : String(outputProxy || "")).trim();
  const error = (errorProxy?.toJs ? String(errorProxy.toJs()) : String(errorProxy || "")).trim();
  const expected = String(tc.expected ?? "").trim();

  if (error) {
    return { status: "error", message: error };
  }

  const pass = actual === expected;
  return {
    status: pass ? "pass" : "fail",
    input: String(tc.input ?? ""),
    expected,
    got: actual,
  };
};

const executeStdinPython = async (code, input) => {
  const pyodide = await loadPyodideRuntime();
  const runner = `
import sys, io, traceback
__input__ = ${JSON.stringify(String(input ?? ""))}
__code__ = ${JSON.stringify(code)}
__output__ = ''
__error__ = ''
_old_stdin = sys.stdin
_old_stdout = sys.stdout
_old_stderr = sys.stderr
_capture_out = io.StringIO()
_capture_err = io.StringIO()
sys.stdin = io.StringIO(__input__)
sys.stdout = _capture_out
sys.stderr = _capture_err
try:
    exec(__code__, {})
except Exception:
    __error__ = traceback.format_exc()
finally:
    __output__ = _capture_out.getvalue()
    sys.stdin = _old_stdin
    sys.stdout = _old_stdout
    sys.stderr = _old_stderr
`;

  await pyodide.runPythonAsync(runner);

  const outputProxy = pyodide.globals.get("__output__");
  const errorProxy = pyodide.globals.get("__error__");

  const output = (outputProxy?.toJs
    ? String(outputProxy.toJs())
    : String(outputProxy || "")
  ).trimEnd();
  const error = (errorProxy?.toJs
    ? String(errorProxy.toJs())
    : String(errorProxy || "")
  ).trim();

  return { output, error };
};

const runTests = async (code, problem, lang) => {
  const testCases = problem?.testCases || [];
  if (!testCases.length) {
    return [{ status: "skipped", message: "No test cases available for this problem." }];
  }

  const isFunctionStyle = Boolean(problem.fnName) && Array.isArray(testCases[0]?.args);
  const isJsLike = jsLikeLangs.has(lang);

  if (isFunctionStyle) {
    if (!isJsLike) {
      return testCases.map(() => ({
        status: "skipped",
        message: "Function-style execution is currently enabled for JavaScript/TypeScript only.",
      }));
    }

    const runnable = getRunnableJavaScript(code, lang);
    if (!runnable.ok) {
      return [{ status: "error", message: `TypeScript compile error: ${runnable.error}` }];
    }

    return testCases.map((tc) => {
      try {
        return runFunctionStyleJavaScriptCase(runnable.code, problem, tc);
      } catch (e) {
        return { status: "error", message: e.message };
      }
    });
  }

  if (isJsLike) {
    const runnable = getRunnableJavaScript(code, lang);
    if (!runnable.ok) {
      return [{ status: "error", message: `TypeScript compile error: ${runnable.error}` }];
    }

    return testCases.map((tc) => {
      try {
        return runStdinJavaScriptCase(runnable.code, tc);
      } catch (e) {
        return { status: "error", message: e.message };
      }
    });
  }

  if (lang === "python") {
    const results = [];
    for (const tc of testCases) {
      try {
        const result = await runStdinPythonCase(code, tc);
        results.push(result);
      } catch (e) {
        results.push({ status: "error", message: e.message });
      }
    }
    return results;
  }

  return testCases.map(() => ({
    status: "skipped",
    message: "This language is not supported for in-browser execution.",
  }));
};

const TestResult = ({ results }) => (
  <div className="space-y-2 mt-3 max-h-64 overflow-y-auto pr-1">
    {results.map((r, i) => (
      <div
        key={i}
        className={`rounded-lg px-3 py-2 text-sm font-mono border leading-relaxed break-words whitespace-pre-wrap ${
          r.status === "pass"
            ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
            : r.status === "fail"
            ? "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
            : r.status === "skipped"
            ? "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500"
            : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
        }`}
      >
        <div className="font-semibold">
          Test #{i + 1}: {r.status === "pass" ? "✅ PASS" : r.status === "fail" ? "❌ FAIL" : r.status === "skipped" ? "⏭ SKIPPED" : "⚠️ ERROR"}
        </div>

        {(r.status === "fail" || (r.status === "pass" && r.showDetails)) && (
          <div className="mt-1 opacity-90">
            {r.input !== undefined && (
              <div>
                <span className="font-semibold">Input:</span> {r.input}
              </div>
            )}
            {r.expected !== undefined && (
              <div>
                <span className="font-semibold">Expected:</span> {r.expected}
              </div>
            )}
            {r.got !== undefined && (
              <div>
                <span className="font-semibold">Got:</span> {r.got}
              </div>
            )}
          </div>
        )}

        {(r.status === "error" || r.status === "skipped") && (
          <div className="mt-1 opacity-90">{r.message || "Execution failed."}</div>
        )}
      </div>
    ))}
  </div>
);

const CodeUniverse = () => {
  const { dark } = useTheme();
  const [problems, setProblems] = useState(codeUniverseProblems);
  const [selected, setSelected] = useState(codeUniverseProblems[0]);
  const [lang, setLang] = useState("javascript");
  const [code, setCode] = useState(codeUniverseProblems[0].starterCode.javascript);
  const [results, setResults] = useState(null);
  const [solved, setSolved] = useState({});
  const [attempts, setAttempts] = useState({});
  const [loadingProblems, setLoadingProblems] = useState(false);
  const [problemLoadError, setProblemLoadError] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const [leftTab, setLeftTab] = useState("description");
  const [panelTab, setPanelTab] = useState("sample");
  const [sampleCaseIndex, setSampleCaseIndex] = useState(0);
  const [testCaseIndex, setTestCaseIndex] = useState(0);
  const [customInput, setCustomInput] = useState("");
  const [customExpected, setCustomExpected] = useState("");

  useEffect(() => {
    const loadAllCodingProblems = async () => {
      setLoadingProblems(true);
      setProblemLoadError("");
      try {
        const { data } = await api.get("/interview-prep/coding-problems");
        const items = data?.items || [];

        const normalized = items.map((item) => ({
          id: item.id,
          title: item.title,
          difficulty: (item.difficulty || "Easy").replace(/^./, (s) => s.toUpperCase()),
          tags: item.tags || [],
          description: "Loading problem details...",
          examples: [],
          starterCode: {
            javascript: "// Open this problem to load starter code",
            typescript: "// Open this problem to load starter code",
            python: "# Open this problem to load starter code",
          },
          testCases: [],
          fnName: "",
          _isApiProblem: true,
          _detailsLoaded: false,
        }));

        if (normalized.length > 0) {
          setProblems(normalized);
          setSelected(normalized[0]);
          setCode(normalized[0].starterCode.javascript);
        }
      } catch {
        setProblemLoadError("Unable to load coding practice list from server. Showing default list.");
      } finally {
        setLoadingProblems(false);
      }
    };

    loadAllCodingProblems();
  }, []);

  const fetchProblemDetailsIfNeeded = useCallback(async (problem) => {
    if (!problem?._isApiProblem || problem._detailsLoaded) return problem;

    const { data } = await api.get(`/interview-prep/coding-problems/${problem.id}`);

    return {
      ...problem,
      description: data.description || "No description available",
      examples: data.examples || [],
      starterCode: {
        javascript:
          data.boilerplates?.javascript ||
          "function solve(input) {\n  // write your code\n}",
        typescript:
          data.boilerplates?.typescript ||
          data.boilerplates?.javascript ||
          "function solve(input: string) {\n  // write your code\n}\n",
        python:
          data.boilerplates?.python ||
          "def solve(input_data):\n    # write your code\n    pass",
      },
      testCases: (data.testCases || []).map((tc) => ({
        input: tc.input,
        expected: tc.expected,
      })),
      _detailsLoaded: true,
    };
  }, []);

  const selectProblem = useCallback(
    async (p) => {
      let nextProblem = p;
      try {
        nextProblem = await fetchProblemDetailsIfNeeded(p);
        if (nextProblem !== p) {
          setProblems((prev) =>
            prev.map((item) => (item.id === nextProblem.id ? nextProblem : item))
          );
        }
      } catch {
        // Ignore detail fetch error and continue with summary data.
      }

      setSelected(nextProblem);
      setCode(nextProblem.starterCode[lang] ?? nextProblem.starterCode.javascript);
      setResults(null);
      setLeftTab("description");
      setPanelTab("sample");
      setSampleCaseIndex(0);
      setTestCaseIndex(0);
      setCustomInput("");
      setCustomExpected("");
    },
    [fetchProblemDetailsIfNeeded, lang]
  );

  const openProblem = useCallback(
    async (p) => {
      setViewMode("solve");
      await selectProblem(p);
    },
    [selectProblem]
  );

  const changeLang = (l) => {
    setLang(l);
    setCode(selected.starterCode[l] ?? selected.starterCode.javascript);
    setResults(null);
  };

  const blockCopy = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const blockEditorPaste = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const blockEditorKeyDown = useCallback((e) => {
    const key = String(e.key || "").toLowerCase();
    const isPaste =
      ((e.ctrlKey || e.metaKey) && key === "v") ||
      (e.shiftKey && key === "insert");

    if (isPaste) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const handleRun = async () => {
    setIsRunning(true);
    try {
      if (panelTab === "custom") {
        const isFunctionStyle =
          Boolean(selected?.fnName) && Array.isArray(selected?.testCases?.[0]?.args);

        if (isFunctionStyle) {
          setResults([
            {
              status: "skipped",
              message:
                "Custom input is available for stdin-style problems only.",
            },
          ]);
          setPanelTab("results");
          return;
        }

        if (!customInput.trim()) {
          setResults([
            {
              status: "skipped",
              message: "Enter custom input to run.",
            },
          ]);
          setPanelTab("results");
          return;
        }

        if (lang === "javascript" || lang === "typescript") {
          const runnable = getRunnableJavaScript(code, lang);
          if (!runnable.ok) {
            setResults([
              {
                status: "error",
                message: `TypeScript compile error: ${runnable.error}`,
              },
            ]);
            setPanelTab("results");
            return;
          }

          const output = executeStdinJavaScript(runnable.code, customInput).trim();
          const expected = customExpected.trim();
          const pass = expected ? output === expected : true;
          setResults([
            {
              status: pass ? "pass" : "fail",
              input: customInput,
              expected: expected || undefined,
              got: output,
              showDetails: true,
            },
          ]);
          setPanelTab("results");
          return;
        }

        if (lang === "python") {
          const { output, error } = await executeStdinPython(code, customInput);
          if (error) {
            setResults([{ status: "error", message: error }]);
            setPanelTab("results");
            return;
          }
          const actual = output.trim();
          const expected = customExpected.trim();
          const pass = expected ? actual === expected : true;
          setResults([
            {
              status: pass ? "pass" : "fail",
              input: customInput,
              expected: expected || undefined,
              got: actual,
              showDetails: true,
            },
          ]);
          setPanelTab("results");
          return;
        }

        setResults([
          {
            status: "skipped",
            message: "This language is not supported for in-browser execution.",
          },
        ]);
        setPanelTab("results");
        return;
      }

      const res = await runTests(code, selected, lang);
      setResults(res);
      setPanelTab("results");
    } catch (err) {
      setResults([
        {
          status: "error",
          message: err?.message || "Execution failed.",
        },
      ]);
      setPanelTab("results");
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    setIsRunning(true);
    try {
      setAttempts((prev) => ({
        ...prev,
        [selected.id]: (prev[selected.id] || 0) + 1,
      }));
      const res = await runTests(code, selected, lang);
      setResults(res);
      setPanelTab("results");
      if (res.every((r) => r.status === "pass")) {
        setSolved((s) => ({ ...s, [selected.id]: true }));
      }
    } catch (err) {
      setResults([
        {
          status: "error",
          message: err?.message || "Execution failed.",
        },
      ]);
      setPanelTab("results");
    } finally {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    setCode(selected.starterCode[lang] ?? selected.starterCode.javascript);
    setResults(null);
  };

  const allPass = results && results.every((r) => r.status === "pass");
  const solvedCount = Object.keys(solved).length;
  const attemptedCount = Object.keys(attempts).filter((id) => (attempts[id] || 0) > 0).length;
  const marksScored = solvedCount * 10;
  const marksTotal = problems.length * 10;
  const sampleCases = selected?.examples || [];
  const testCases = selected?.testCases || [];
  const sampleCount = sampleCases.length;
  const testCount = testCases.length;

  const getTestCaseDisplay = (tc) => {
    if (Array.isArray(tc?.args)) {
      return {
        input: JSON.stringify(tc.args, null, 2),
        expected: JSON.stringify(tc.expected, null, 2),
      };
    }

    return {
      input: String(tc?.input ?? ""),
      expected: String(tc?.expected ?? ""),
    };
  };

  return (
    <div className="animate-fade-up flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            🚀 Code Universe
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Solve coding challenges in your browser — no setup needed.
          </p>
        </div>

        {viewMode === "solve" ? (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setViewMode("list")}
            >
              ← Back to Problems
            </Button>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {solvedCount}/{problems.length} solved
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-300">
              <div>
                <span className="font-semibold">Attempted</span> {attemptedCount}/{problems.length}
              </div>
              <div>
                <span className="font-semibold">Solved</span> {solvedCount}/{problems.length}
              </div>
              <div>
                <span className="font-semibold">Marks</span> {marksScored}/{marksTotal}
              </div>
            </div>
          </div>
        )}
      </div>

      {problemLoadError && (
        <div className="text-sm px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300">
          {problemLoadError}
        </div>
      )}


      {viewMode === "list" ? (
        <Card>
          <Card.Header className="px-6 py-4">
            <div className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Problems
            </div>
          </Card.Header>
          <div className="px-6 py-2">
            <div className="hidden md:grid grid-cols-[1fr_160px_160px] gap-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <div>Question</div>
              <div>Difficulty</div>
              <div className="text-right">Action</div>
            </div>
            <div className="divide-y divide-border dark:divide-border-dark">
              {problems.map((p) => (
                <div
                  key={p.id}
                  className="grid grid-cols-1 md:grid-cols-[1fr_160px_160px] gap-3 md:gap-4 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {p.title}
                      </p>
                      {solved[p.id] && (
                        <span className="text-emerald-600 dark:text-emerald-400">✓</span>
                      )}
                    </div>
                    <div className="mt-2 flex gap-2 flex-wrap">
                      <Badge color="secondary">Code</Badge>
                      <Badge color="secondary">Attempts: {attempts[p.id] || 0}</Badge>
                      {solved[p.id] && <Badge color="success">Score: 10 / 10</Badge>}
                    </div>
                  </div>

                  <div className="flex items-start md:items-center">
                    <Badge color={DIFF_COLOR[p.difficulty]}>{p.difficulty}</Badge>
                  </div>

                  <div className="flex items-start md:items-center md:justify-end">
                    <Button
                      size="sm"
                      variant={solved[p.id] ? "secondary" : "primary"}
                      onClick={() => openProblem(p)}
                      className="px-6"
                    >
                      {solved[p.id] ? "Solved" : "Solve"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      ) : (
        /* IDE Layout */
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.25fr] gap-4 min-h-[calc(100vh-12rem)]">
          {/* Left: Description */}
          <Card className="min-h-0 flex flex-col overflow-hidden">
            <Card.Header className="px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLeftTab("description")}
                  className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
                    leftTab === "description"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  Description
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab("submissions")}
                  className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
                    leftTab === "submissions"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  Submissions
                </button>
              </div>
            </Card.Header>

            <div className="flex-1 min-h-0 overflow-y-auto">
              {leftTab === "submissions" ? (
                <div className="px-6 py-6 text-sm text-slate-600 dark:text-slate-300">
                  Submissions view is coming soon.
                </div>
              ) : (
                <div
                  className="px-6 py-6 space-y-5 select-none"
                  onCopyCapture={blockCopy}
                  onCutCapture={blockCopy}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                          {selected.title}
                        </h2>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          <Badge color={DIFF_COLOR[selected.difficulty]}>
                            {selected.difficulty}
                          </Badge>
                          {selected.tags.map((t) => (
                            <Badge key={t} color="secondary">
                              {t}
                            </Badge>
                          ))}
                          {solved[selected.id] && (
                            <Badge color="success">Solved</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Description
                      </p>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                        {loadingProblems
                          ? "Loading coding problems..."
                          : selected.description}
                      </p>
                    </div>
                  </div>

                  {sampleCount > 0 && (
                    <div className="space-y-4">
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Sample Cases
                      </p>

                      {sampleCases.map((ex, i) => (
                        <div key={i} className="space-y-2">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            Sample Case {i + 1}
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark p-4">
                              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Input
                              </p>
                              <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-sm text-slate-900 dark:text-slate-100">
                                {ex.input}
                              </pre>
                            </div>
                            <div className="rounded-xl border border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark p-4">
                              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Output
                              </p>
                              <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-sm text-slate-900 dark:text-slate-100">
                                {ex.output}
                              </pre>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* Right: Editor + Bottom Panel */}
          <div className="min-h-0 flex flex-col gap-4">
            {/* Editor */}
            <Card className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <Card.Header className="px-4 py-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Code
                  </div>
                  <div className="w-full sm:w-56">
                    <Input
                      value={lang}
                      options={[
                        { value: "javascript", label: "JavaScript" },
                        { value: "typescript", label: "TypeScript" },
                        { value: "python", label: "Python" },
                      ]}
                      onChange={(e) => changeLang(e.target.value)}
                      className="py-2"
                    />
                  </div>
                </div>
              </Card.Header>

                <div
                  className="flex-1 min-h-0"
                  onPasteCapture={blockEditorPaste}
                  onDropCapture={blockEditorPaste}
                  onKeyDownCapture={blockEditorKeyDown}
                  onContextMenu={(e) => e.preventDefault()}
                >
                <Editor
                  height="100%"
                  language={lang === "python" ? "python" : lang}
                  value={code}
                  onChange={(v) => setCode(v ?? "")}
                  theme={dark ? "vs-dark" : "light"}
                  options={{
                    fontSize: 16,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    lineNumbers: "on",
                    tabSize: 2,
                    wordWrap: "on",
                      contextmenu: false,
                    padding: { top: 12 },
                  }}
                />
              </div>

              <div className="border-t border-border dark:border-border-dark px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                <Button onClick={handleReset} variant="secondary" size="sm">
                  Reset
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleRun}
                    disabled={isRunning}
                    size="sm"
                    className="px-6"
                  >
                    {isRunning ? "⏳ Running..." : "Run"}
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={isRunning}
                    variant="outline"
                    size="sm"
                    className="px-6"
                  >
                    Submit
                  </Button>
                </div>
              </div>
            </Card>

            {/* Bottom panel */}
            <Card className="h-80 min-h-0 flex flex-col overflow-hidden">
              <Card.Header className="px-4 py-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { id: "sample", label: "Sample Cases" },
                    { id: "tests", label: "Test Cases" },
                    { id: "custom", label: "Custom Cases" },
                    { id: "results", label: "Test Results" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPanelTab(t.id)}
                      className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
                        panelTab === t.id
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                          : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </Card.Header>

              <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
                {panelTab === "sample" && (
                  <div className="space-y-4">
                    {sampleCount === 0 ? (
                      <div className="text-sm text-slate-600 dark:text-slate-300">
                        No sample cases available.
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 flex-wrap">
                          {sampleCases.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSampleCaseIndex(idx)}
                              className={`px-3 py-1.5 text-sm font-semibold rounded-lg border transition-colors ${
                                sampleCaseIndex === idx
                                  ? "border-primary/40 bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light"
                                  : "border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              Case {idx + 1}
                            </button>
                          ))}
                        </div>

                        <div className="grid gap-4 lg:grid-cols-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                              Input
                            </p>
                            <div className="mt-2 rounded-xl border border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark p-4">
                              <pre
                                className="whitespace-pre-wrap break-words font-mono text-sm text-slate-900 dark:text-slate-100 select-none"
                                onCopyCapture={blockCopy}
                                onCutCapture={blockCopy}
                                onContextMenu={(e) => e.preventDefault()}
                              >
                                {sampleCases[sampleCaseIndex]?.input ?? ""}
                              </pre>
                            </div>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                              Expected Output
                            </p>
                            <div className="mt-2 rounded-xl border border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark p-4">
                              <pre
                                className="whitespace-pre-wrap break-words font-mono text-sm text-slate-900 dark:text-slate-100 select-none"
                                onCopyCapture={blockCopy}
                                onCutCapture={blockCopy}
                                onContextMenu={(e) => e.preventDefault()}
                              >
                                {sampleCases[sampleCaseIndex]?.output ?? ""}
                              </pre>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {panelTab === "tests" && (
                  <div className="space-y-4">
                    {testCount === 0 ? (
                      <div className="text-sm text-slate-600 dark:text-slate-300">
                        No test cases available.
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 flex-wrap">
                          {testCases.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setTestCaseIndex(idx)}
                              className={`px-3 py-1.5 text-sm font-semibold rounded-lg border transition-colors ${
                                testCaseIndex === idx
                                  ? "border-primary/40 bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light"
                                  : "border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              }`}
                            >
                              Case {idx + 1}
                            </button>
                          ))}
                        </div>

                        {(() => {
                          const tc = testCases[testCaseIndex];
                          const view = getTestCaseDisplay(tc);
                          return (
                            <div className="grid gap-4 lg:grid-cols-2">
                              <div>
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                  Input
                                </p>
                                <div className="mt-2 rounded-xl border border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark p-4">
                                  <pre
                                    className="whitespace-pre-wrap break-words font-mono text-sm text-slate-900 dark:text-slate-100 select-none"
                                    onCopyCapture={blockCopy}
                                    onCutCapture={blockCopy}
                                    onContextMenu={(e) => e.preventDefault()}
                                  >
                                    {view.input}
                                  </pre>
                                </div>
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                  Expected Output
                                </p>
                                <div className="mt-2 rounded-xl border border-border dark:border-border-dark bg-surface-raised dark:bg-surface-raised-dark p-4">
                                  <pre
                                    className="whitespace-pre-wrap break-words font-mono text-sm text-slate-900 dark:text-slate-100 select-none"
                                    onCopyCapture={blockCopy}
                                    onCutCapture={blockCopy}
                                    onContextMenu={(e) => e.preventDefault()}
                                  >
                                    {view.expected}
                                  </pre>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                )}

                {panelTab === "custom" && (
                  <div className="space-y-4">
                    <div className="grid gap-4 lg:grid-cols-2">
                      <Input
                        label="Input"
                        rows={6}
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Type custom input here..."
                      />
                      <Input
                        label="Expected Output (optional)"
                        rows={6}
                        value={customExpected}
                        onChange={(e) => setCustomExpected(e.target.value)}
                        placeholder="Optional — used to mark PASS/FAIL"
                      />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Tip: Click <span className="font-semibold">Run</span> to execute with this input.
                    </p>
                  </div>
                )}

                {panelTab === "results" && (
                  <div>
                    {!results ? (
                      <div className="text-sm text-slate-600 dark:text-slate-300">
                        No results yet. Click <span className="font-semibold">Submit</span> to run official tests.
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Test Results (
                            {results.filter((r) => r.status === "pass").length}/
                            {results.length} Passed)
                          </span>
                          {allPass && (
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                              🎉 All tests passed!
                            </span>
                          )}
                        </div>
                        <TestResult results={results} />
                      </>
                    )}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default CodeUniverse;