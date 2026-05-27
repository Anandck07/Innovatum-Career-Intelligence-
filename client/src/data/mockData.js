/* ──────────────────────────────────────────────────────
   Mock data store — replace with MongoDB collections later
   ────────────────────────────────────────────────────── */

export const assessments = [
  {
    id: "a1",
    title: "JavaScript Fundamentals",
    category: "Frontend",
    difficulty: "Beginner",
    questions: 20,
    duration: 30,
    candidates: [
      { id: "c1", name: "Riya Sharma", email: "riya@example.com", status: "completed", score: 85 },
      { id: "c2", name: "Arjun Patel", email: "arjun@example.com", status: "completed", score: 72 },
      { id: "c3", name: "Sara Lee", email: "sara@example.com", status: "invited", score: null },
    ],
    createdAt: "2026-02-10",
  },
  {
    id: "a2",
    title: "React & State Management",
    category: "Frontend",
    difficulty: "Intermediate",
    questions: 25,
    duration: 45,
    candidates: [
      { id: "c4", name: "Karan Singh", email: "karan@example.com", status: "completed", score: 91 },
    ],
    createdAt: "2026-02-18",
  },
  {
    id: "a3",
    title: "Data Structures & Algorithms",
    category: "CS Core",
    difficulty: "Advanced",
    questions: 15,
    duration: 60,
    candidates: [],
    createdAt: "2026-03-01",
  },
];

export const careers = [];


export const successStories = [
  {
    id: "s1",
    name: "Priya Verma",
    role: "SDE-2 at Amazon",
    image: null,
    quote:
      "Innoovatum's structured assessments helped me identify my weak areas. Within 3 months of consistent practice, I cleared Amazon's bar-raiser round.",
    rating: 5,
  },
  {
    id: "s2",
    name: "Rahul Deshmukh",
    role: "Frontend Lead at Flipkart",
    image: null,
    quote:
      "The React & JS assessments were incredibly close to real interview questions. The instant feedback loop accelerated my prep like nothing else.",
    rating: 5,
  },
  {
    id: "s3",
    name: "Ananya Iyer",
    role: "Data Analyst at Google",
    image: null,
    quote:
      "Career Intelligence matched me with roles I hadn't even considered. I landed my dream job within 6 weeks of using the platform.",
    rating: 4,
  },
  {
    id: "s4",
    name: "Vikram Joshi",
    role: "DevOps Engineer at Microsoft",
    image: null,
    quote:
      "The gamified learning path kept me motivated. I went from basic Linux knowledge to deploying production containers in 2 months.",
    rating: 5,
  },
];

export const faqItems = [
  {
    q: "What is Innoovatum LMS?",
    a: "Innoovatum is a next-generation Learning Management System that combines AI-proctored assessments, career intelligence, and gamified learning to help students and professionals upskill and land their dream roles.",
  },
  {
    q: "Do I need to pay to use the platform?",
    a: "The core assessment and learning features are free for students. Premium courses, advanced analytics, and enterprise features are available on paid plans.",
  },
  {
    q: "How are assessments proctored?",
    a: "We use AI-based proctoring that monitors tab switches, camera activity, and typing patterns to ensure assessment integrity — no manual proctors needed.",
  },
  {
    q: "Can companies use Innoovatum for hiring?",
    a: "Absolutely. Companies can create custom assessments, invite candidates, and get instant results with detailed analytics and ranking dashboards.",
  },
  {
    q: "What tech stack does the platform use?",
    a: "React + Tailwind on the frontend, Node.js + Express + MongoDB on the backend, with WebSocket support for real-time features.",
  },
  {
    q: "How do I report a bug or suggest a feature?",
    a: "Use the Contact page or email us at support@innoovatum.dev. We review every submission weekly.",
  },
];

export const whyInnoovatum = [
  {
    icon: "🎯",
    title: "AI-Powered Assessments",
    desc: "Intelligent question generation, adaptive difficulty, and real-time proctoring — all automated.",
  },
  {
    icon: "⚡",
    title: "Instant Evaluation",
    desc: "Results within seconds of submission. No waiting, no manual grading, no bias.",
  },
  {
    icon: "📊",
    title: "Deep Analytics",
    desc: "Skill-gap analysis, percentile rankings, and performance trends for candidates and hiring teams.",
  },
  {
    icon: "🌐",
    title: "Scale to 5,000+ Users",
    desc: "Built for concurrency. WebSocket-backed real-time updates ensure smooth experience at scale.",
  },
  {
    icon: "🔒",
    title: "Enterprise Security",
    desc: "SOC-2 ready design, encrypted data at rest, role-based access control, and audit logging.",
  },
  {
    icon: "🎮",
    title: "Gamified Learning",
    desc: "Code Universe and learning games keep motivation high throughout the journey.",
  },
];

export const quickLaunchItems = [
  {
    id: "ql1",
    title: "Code Universe",
    icon: "🚀",
    desc: "In-browser coding challenges with real-time compilation, test cases, and leaderboards.",
    color: "from-sky-500 to-blue-600",
    status: "active",
    path: "/code-universe",
  },
  {
    id: "ql2",
    title: "Learning Games",
    icon: "🎮",
    desc: "Gamified micro-lessons: flashcards, speed rounds, and coding puzzles to sharpen skills.",
    color: "from-emerald-500 to-teal-600",
    status: "active",
    path: "/learning-games",
  },
  {
    id: "ql3",
    title: "Interview Prep",
    icon: "🎯",
    desc: "Focused interview workflow with topic drills and practical preparation resources.",
    color: "from-amber-500 to-orange-600",
    status: "active",
    path: "/interview-prep",
  },
];

export const sideNavSections = [
  { label: "Dashboard", path: "/dashboard", icon: "📊", auth: true },
  { label: "Courses", path: "/courses", icon: "📚", auth: true },
  { label: "Assignments", path: "/assignments", icon: "📋", auth: true },
  { label: "Workshops", path: "/workshops", icon: "🏢", auth: true },
  { label: "Careers", path: "/careers", icon: "💼", auth: true },
  { label: "Interview Prep", path: "/interview-prep", icon: "🎯", auth: true },
  { type: "divider" },
  { label: "Code Universe", path: "/code-universe", icon: "🚀", auth: true },
  { label: "Learning Games", path: "/learning-games", icon: "🎮", auth: true },
  { type: "divider" },
  { label: "Admin Panel", path: "/admin", icon: "🛡️", auth: true, adminOnly: true },
  { type: "divider" },
  { label: "FAQ", path: "/faq", icon: "❓", auth: true },
  { label: "Contact", path: "/contact", icon: "✉️", auth: true },
  { label: "Why Innoovatum", path: "/why-innoovatum", icon: "🏆", auth: true },
];

export const codeUniverseProblems = [
  {
    id: "cu1",
    title: "Two Sum",
    difficulty: "Easy",
    tags: ["Array", "Hash Map"],
    description: `Given an array of integers \`nums\` and an integer \`target\`, return indices of the two numbers that add up to \`target\`.\n\nYou may assume each input has exactly one solution.`,
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]" },
      { input: "nums = [3,2,4], target = 6", output: "[1,2]" },
    ],
    starterCode: {
      javascript: `function twoSum(nums, target) {\n  // your code here\n}`,
      typescript: `function twoSum(nums: number[], target: number) {\n  // your code here\n}`,
      python: `def two_sum(nums, target):\n    # your code here\n    pass`,
    },
    testCases: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
    ],
    fnName: "twoSum",
  },
  {
    id: "cu2",
    title: "Reverse a String",
    difficulty: "Easy",
    tags: ["String"],
    description: `Write a function that reverses a string. The input string is given as an array of characters \`s\`.\n\nDo it in-place with O(1) extra memory.`,
    examples: [
      { input: 'str = "hello"', output: '"olleh"' },
      { input: 'str = "Hannah"', output: '"hannaH"' },
    ],
    starterCode: {
      javascript: `function reverseString(s) {\n  // your code here\n}`,
      typescript: `function reverseString(s: string) {\n  // your code here\n}`,
      python: `def reverse_string(s):\n    # your code here\n    pass`,
    },
    testCases: [
      { args: ["hello"], expected: "olleh" },
      { args: ["world"], expected: "dlrow" },
      { args: ["a"], expected: "a" },
    ],
    fnName: "reverseString",
  },
  {
    id: "cu3",
    title: "FizzBuzz",
    difficulty: "Easy",
    tags: ["Math", "String"],
    description: `Given an integer \`n\`, return a string array where:\n- \`answer[i] == "FizzBuzz"\` if i is divisible by 3 and 5\n- \`answer[i] == "Fizz"\` if divisible by 3\n- \`answer[i] == "Buzz"\` if divisible by 5\n- \`answer[i] == i\` (as string) otherwise\n\n(1-indexed, i from 1 to n)`,
    examples: [
      { input: "n = 5", output: '["1","2","Fizz","4","Buzz"]' },
      { input: "n = 3", output: '["1","2","Fizz"]' },
    ],
    starterCode: {
      javascript: `function fizzBuzz(n) {\n  // your code here\n}`,
      typescript: `function fizzBuzz(n: number) {\n  // your code here\n}`,
      python: `def fizz_buzz(n):\n    # your code here\n    pass`,
    },
    testCases: [
      { args: [5], expected: ["1", "2", "Fizz", "4", "Buzz"] },
      { args: [3], expected: ["1", "2", "Fizz"] },
      { args: [15], expected: ["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"] },
    ],
    fnName: "fizzBuzz",
  },
  {
    id: "cu4",
    title: "Valid Palindrome",
    difficulty: "Easy",
    tags: ["String", "Two Pointers"],
    description: `A phrase is a palindrome if, after converting all uppercase letters to lowercase and removing all non-alphanumeric characters, it reads the same forward and backward.\n\nGiven a string \`s\`, return \`true\` if it is a palindrome, or \`false\` otherwise.`,
    examples: [
      { input: 's = "A man, a plan, a canal: Panama"', output: "true" },
      { input: 's = "race a car"', output: "false" },
    ],
    starterCode: {
      javascript: `function isPalindrome(s) {\n  // your code here\n}`,
      typescript: `function isPalindrome(s: string) {\n  // your code here\n}`,
      python: `def is_palindrome(s):\n    # your code here\n    pass`,
    },
    testCases: [
      { args: ["A man, a plan, a canal: Panama"], expected: true },
      { args: ["race a car"], expected: false },
      { args: [" "], expected: true },
    ],
    fnName: "isPalindrome",
  },
  {
    id: "cu5",
    title: "Maximum Subarray",
    difficulty: "Medium",
    tags: ["Array", "Dynamic Programming"],
    description: `Given an integer array \`nums\`, find the subarray with the largest sum, and return its sum.`,
    examples: [
      { input: "nums = [-2,1,-3,4,-1,2,1,-5,4]", output: "6" },
      { input: "nums = [1]", output: "1" },
    ],
    starterCode: {
      javascript: `function maxSubArray(nums) {\n  // your code here\n}`,
      typescript: `function maxSubArray(nums: number[]) {\n  // your code here\n}`,
      python: `def max_sub_array(nums):\n    # your code here\n    pass`,
    },
    testCases: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
    ],
    fnName: "maxSubArray",
  },
  {
    id: "cu6",
    title: "Climbing Stairs",
    difficulty: "Medium",
    tags: ["Dynamic Programming", "Math"],
    description: `You are climbing a staircase. It takes \`n\` steps to reach the top.\n\nEach time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?`,
    examples: [
      { input: "n = 2", output: "2" },
      { input: "n = 3", output: "3" },
    ],
    starterCode: {
      javascript: `function climbStairs(n) {\n  // your code here\n}`,
      typescript: `function climbStairs(n: number) {\n  // your code here\n}`,
      python: `def climb_stairs(n):\n    # your code here\n    pass`,
    },
    testCases: [
      { args: [2], expected: 2 },
      { args: [3], expected: 3 },
      { args: [5], expected: 8 },
    ],
    fnName: "climbStairs",
  },
];

export const assignmentQuestions = [
  /* ── Frontend ── */
  {
    id: "aq1", domain: "frontend", languages: ["JavaScript", "TypeScript"],
    title: "Debounce Function", difficulty: "Medium",
    description: "Implement a `debounce(fn, delay)` function that delays invoking `fn` until after `delay` ms have elapsed since the last call.\n\nReturn the debounced function.",
    examples: [
      { input: "debounce(fn, 300) — called 5 times rapidly", output: "fn fires once, 300ms after last call" },
    ],
    constraints: ["delay is a positive integer", "fn can receive any arguments"],
    starterCode: {
      javascript: `function debounce(fn, delay) {\n  // your code here\n}`,
      typescript: `function debounce(fn: (...args: unknown[]) => void, delay: number) {\n  // your code here\n}`,
    },
  },
  {
    id: "aq2", domain: "frontend", languages: ["JavaScript", "TypeScript"],
    title: "Flatten Nested Array", difficulty: "Easy",
    description: "Write a function `flatten(arr)` that takes a deeply nested array and returns a single flat array.\n\nDo not use Array.prototype.flat().",
    examples: [
      { input: "[1, [2, [3, [4]]]]" , output: "[1, 2, 3, 4]" },
      { input: "[[1, 2], [3, [4, 5]]]" , output: "[1, 2, 3, 4, 5]" },
    ],
    constraints: ["Elements are numbers", "Nesting can be arbitrary depth"],
    starterCode: {
      javascript: `function flatten(arr) {\n  // your code here\n}`,
      typescript: `function flatten(arr: unknown[]): number[] {\n  // your code here\n}`,
    },
  },
  /* ── Backend ── */
  {
    id: "aq3", domain: "backend", languages: ["JavaScript", "Python", "Java"],
    title: "Rate Limiter Logic", difficulty: "Medium",
    description: "Implement a simple in-memory rate limiter class `RateLimiter(limit, windowMs)`.\n\nIt should expose a method `isAllowed(userId)` that returns `true` if the user has made fewer than `limit` requests in the last `windowMs` milliseconds, otherwise `false`.",
    examples: [
      { input: "limit=3, windowMs=1000 — 3 calls within 1s", output: "true, true, true" },
      { input: "4th call within same window", output: "false" },
    ],
    constraints: ["Use timestamps, not counters that reset on a fixed clock"],
    starterCode: {
      javascript: `class RateLimiter {\n  constructor(limit, windowMs) {\n    // your code here\n  }\n  isAllowed(userId) {\n    // your code here\n  }\n}`,
      python: `class RateLimiter:\n    def __init__(self, limit, window_ms):\n        pass  # your code here\n\n    def is_allowed(self, user_id):\n        pass  # your code here`,
      java: `import java.util.*;\npublic class RateLimiter {\n    public RateLimiter(int limit, long windowMs) {\n        // your code here\n    }\n    public boolean isAllowed(String userId) {\n        // your code here\n        return false;\n    }\n}`,
    },
  },
  {
    id: "aq4", domain: "backend", languages: ["JavaScript", "Python"],
    title: "Deep Clone Object", difficulty: "Easy",
    description: "Write a function `deepClone(obj)` that returns a deep copy of a plain JavaScript/Python object (no circular references, no functions).\n\nDo not use JSON.parse/JSON.stringify.",
    examples: [
      { input: "{ a: 1, b: { c: 2 } }", output: "New object — mutating clone doesn't affect original" },
    ],
    constraints: ["Values are primitives, arrays, or plain objects"],
    starterCode: {
      javascript: `function deepClone(obj) {\n  // your code here\n}`,
      python: `def deep_clone(obj):\n    # your code here\n    pass`,
    },
  },
  /* ── DSA ── */
  {
    id: "aq5", domain: "dsa", languages: ["JavaScript", "Python", "Java", "C++"],
    title: "Longest Substring Without Repeating Characters", difficulty: "Medium",
    description: "Given a string `s`, find the length of the longest substring without repeating characters.",
    examples: [
      { input: 's = "abcabcbb"', output: "3", note: 'Substring "abc"' },
      { input: 's = "bbbbb"', output: "1" },
      { input: 's = "pwwkew"', output: "3", note: 'Substring "wke"' },
    ],
    constraints: ["0 ≤ s.length ≤ 5×10⁴", "s consists of English letters, digits, symbols and spaces"],
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {\n  // your code here\n}`,
      python: `def length_of_longest_substring(s: str) -> int:\n    # your code here\n    pass`,
      java: `public class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        // your code here\n        return 0;\n    }\n}`,
      "c++": `#include <string>\n#include <unordered_map>\nusing namespace std;\nint lengthOfLongestSubstring(string s) {\n    // your code here\n    return 0;\n}`,
    },
  },
  {
    id: "aq6", domain: "dsa", languages: ["JavaScript", "Python", "Java", "C++"],
    title: "Binary Search", difficulty: "Easy",
    description: "Given a sorted array of integers `nums` and a target value, return the index of `target` if found, otherwise return -1.\n\nYou must write an O(log n) algorithm.",
    examples: [
      { input: "nums = [-1,0,3,5,9,12], target = 9", output: "4" },
      { input: "nums = [-1,0,3,5,9,12], target = 2", output: "-1" },
    ],
    constraints: ["1 ≤ nums.length ≤ 10⁴", "All values are unique", "nums is sorted ascending"],
    starterCode: {
      javascript: `function search(nums, target) {\n  // your code here\n}`,
      python: `def search(nums: list[int], target: int) -> int:\n    # your code here\n    pass`,
      java: `public class Solution {\n    public int search(int[] nums, int target) {\n        // your code here\n        return -1;\n    }\n}`,
      "c++": `#include <vector>\nusing namespace std;\nint search(vector<int>& nums, int target) {\n    // your code here\n    return -1;\n}`,
    },
  },
  /* ── Database / SQL ── */
  {
    id: "aq7", domain: "database", languages: ["SQL"],
    title: "Top 3 Salaries per Department", difficulty: "Hard",
    description: "Write a SQL query to find the top 3 highest salaries in each department from the `Employee` table.\n\nTable: Employee(id, name, salary, departmentId)\nTable: Department(id, name)",
    examples: [
      { input: "Employee has rows across 3 departments", output: "Rows with department name, employee name, salary — max 3 per dept" },
    ],
    constraints: ["If a department has fewer than 3 employees, return all of them"],
    starterCode: {
      sql: `SELECT d.name AS Department, e.name AS Employee, e.salary AS Salary\nFROM Employee e\nJOIN Department d ON e.departmentId = d.id\nWHERE (\n  -- your code here\n);`,
    },
  },
  {
    id: "aq8", domain: "database", languages: ["SQL"],
    title: "Second Highest Salary", difficulty: "Medium",
    description: "Write a SQL query to get the second highest salary from the `Employee` table.\n\nIf there is no second highest salary, return `null`.",
    examples: [
      { input: "Salaries: 100, 200, 300", output: "200" },
      { input: "Salaries: 100", output: "null" },
    ],
    constraints: ["Table: Employee(id, salary)"],
    starterCode: {
      sql: `SELECT\n  -- your code here\nAS SecondHighestSalary;`,
    },
  },
  /* ── Python / ML ── */
  {
    id: "aq9", domain: "python", languages: ["Python"],
    title: "Normalize a Dataset", difficulty: "Easy",
    description: "Write a function `normalize(data)` that takes a list of numbers and returns a new list where each value is scaled to the range [0, 1] using min-max normalization.\n\nFormula: (x - min) / (max - min)",
    examples: [
      { input: "[10, 20, 30, 40, 50]", output: "[0.0, 0.25, 0.5, 0.75, 1.0]" },
    ],
    constraints: ["All values are floats or ints", "List has at least 2 elements", "min ≠ max"],
    starterCode: {
      python: `def normalize(data: list[float]) -> list[float]:\n    # your code here\n    pass`,
    },
  },
  {
    id: "aq10", domain: "python", languages: ["Python"],
    title: "Word Frequency Counter", difficulty: "Easy",
    description: "Write a function `word_frequency(text)` that takes a string and returns a dictionary with each word (lowercased, stripped of punctuation) as a key and its frequency as the value.",
    examples: [
      { input: '"Hello world hello"', output: "{'hello': 2, 'world': 1}" },
    ],
    constraints: ["Ignore punctuation", "Case-insensitive"],
    starterCode: {
      python: `def word_frequency(text: str) -> dict:\n    # your code here\n    pass`,
    },
  },
  /* ── DevOps / Cloud ── */
  {
    id: "aq11", domain: "devops", languages: ["Bash"],
    title: "Log Error Counter", difficulty: "Easy",
    description: "Write a Bash script that reads a log file passed as the first argument and prints the count of lines containing the word ERROR (case-insensitive).",
    examples: [
      { input: "./count_errors.sh app.log", output: "12" },
    ],
    constraints: ["Use grep and wc", "File path is $1"],
    starterCode: {
      bash: `#!/bin/bash\n# your code here`,
    },
  },
  {
    id: "aq12", domain: "devops", languages: ["Python"],
    title: "Parse JSON Config", difficulty: "Easy",
    description: "Write a Python function `get_db_url(config_path)` that reads a JSON config file and returns the database URL string in the format:\n\n`postgresql://user:password@host:port/dbname`",
    examples: [
      { input: '{ "db": { "user": "admin", "password": "secret", "host": "localhost", "port": 5432, "name": "mydb" } }', output: '"postgresql://admin:secret@localhost:5432/mydb"' },
    ],
    constraints: ["Use the json module", "Config always has the db key"],
    starterCode: {
      python: `import json\n\ndef get_db_url(config_path: str) -> str:\n    # your code here\n    pass`,
    },
  },
];

/* ── Future MongoDB schema outlines ──────────────────── */
export const mongoSchemaOutlines = {
  Assessment: `{
    title: String,
    category: String,
    difficulty: { type: String, enum: ["Beginner","Intermediate","Advanced"] },
    questions: [{ type: ObjectId, ref: "Question" }],
    duration: Number, // minutes
    createdBy: { type: ObjectId, ref: "User" },
    createdAt: Date
  }`,
  Candidate: `{
    assessmentId: { type: ObjectId, ref: "Assessment" },
    userId: { type: ObjectId, ref: "User" },
    status: { type: String, enum: ["invited","in-progress","completed"] },
    score: Number,
    startedAt: Date,
    completedAt: Date
  }`,
  Career: `{
    title: String,
    company: String,
    location: String,
    type: { type: String, enum: ["Full-time","Part-time","Internship","Contract"] },
    tags: [String],
    postedBy: { type: ObjectId, ref: "User" },
    postedAt: Date,
    active: Boolean
  }`,
};
