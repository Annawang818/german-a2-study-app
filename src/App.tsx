import {
  BookOpen,
  Brain,
  CalendarCheck,
  Check,
  ChevronRight,
  Clock3,
  Flame,
  Gamepad2,
  GraduationCap,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  contentCounts,
  grammarLessons,
  listeningExercises,
  mockExams,
  publicSourceReferences,
  readingExercises,
  topicLabels,
  vocabularyCards,
} from "./data";
import type { GrammarLesson, ListeningExercise, MockExam, ProgressState, Question, ReadingExercise, Skill, VocabCard } from "./types";

type View = "dashboard" | "listening" | "reading" | "vocab" | "grammar" | "exam" | "game";
type AnswerMap = Record<string, string>;

const todayKey = () => new Date().toISOString().slice(0, 10);

const emptyProgress = (): ProgressState => ({
  startedOn: todayKey(),
  streak: 1,
  minutesToday: 0,
  skillAttempts: {
    listening: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    vocabulary: { correct: 0, total: 0 },
    grammar: { correct: 0, total: 0 },
  },
  completedExerciseIds: [],
  vocabBoxes: {},
  collectedGameWords: [],
  lastView: "dashboard",
  lastExerciseBySkill: {},
  exerciseMemory: {},
  studyLog: [],
});

function normalizeProgress(progress: Partial<ProgressState>): ProgressState {
  const fallback = emptyProgress();
  return {
    ...fallback,
    ...progress,
    skillAttempts: { ...fallback.skillAttempts, ...progress.skillAttempts },
    completedExerciseIds: progress.completedExerciseIds ?? [],
    vocabBoxes: progress.vocabBoxes ?? {},
    collectedGameWords: progress.collectedGameWords ?? [],
    lastView: progress.lastView ?? "dashboard",
    lastExerciseBySkill: progress.lastExerciseBySkill ?? {},
    exerciseMemory: progress.exerciseMemory ?? {},
    studyLog: progress.studyLog ?? [],
  };
}

function loadProgress(): ProgressState {
  try {
    const saved = localStorage.getItem("a2-kompass-progress");
    const parsed = saved ? normalizeProgress(JSON.parse(saved) as Partial<ProgressState>) : emptyProgress();
    if (parsed.startedOn !== todayKey()) {
      return { ...parsed, startedOn: todayKey(), streak: parsed.streak + 1, minutesToday: 0 };
    }
    return parsed;
  } catch {
    return emptyProgress();
  }
}

function speak(text: string, rate = 0.92) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text.replaceAll("ue", "ü").replaceAll("ae", "ä").replaceAll("oe", "ö"));
  utterance.lang = "de-DE";
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}

function accuracy(attempts: { correct: number; total: number }) {
  return attempts.total ? Math.round((attempts.correct / attempts.total) * 100) : 0;
}

function App() {
  const [view, setView] = useState<View>("dashboard");
  const [progress, setProgress] = useState<ProgressState>(loadProgress);

  useEffect(() => {
    localStorage.setItem("a2-kompass-progress", JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    if (view === "dashboard" || progress.lastView === view) return;
    setProgress((current) => ({ ...current, lastView: view }));
  }, [progress.lastView, view]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((current) => ({ ...current, minutesToday: current.minutesToday + 1 }));
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  const recordAttempt = (skill: Skill, correct: boolean, id?: string) => {
    const at = new Date().toISOString();
    setProgress((current) => ({
      ...current,
      lastView: skill === "listening" || skill === "reading" ? skill : current.lastView,
      skillAttempts: {
        ...current.skillAttempts,
        [skill]: {
          correct: current.skillAttempts[skill].correct + (correct ? 1 : 0),
          total: current.skillAttempts[skill].total + 1,
        },
      },
      lastExerciseBySkill: id && (skill === "listening" || skill === "reading") ? { ...current.lastExerciseBySkill, [skill]: id } : current.lastExerciseBySkill,
      exerciseMemory: id
        ? {
            ...current.exerciseMemory,
            [id]: {
              attempts: (current.exerciseMemory[id]?.attempts ?? 0) + 1,
              correct: (current.exerciseMemory[id]?.correct ?? 0) + (correct ? 1 : 0),
              lastAnswer: correct ? "correct" : "needs review",
              lastSeen: at,
            },
          }
        : current.exerciseMemory,
      studyLog: [...current.studyLog.slice(-59), { at, skill, correct, itemId: id }],
      completedExerciseIds: id && !current.completedExerciseIds.includes(id) ? [...current.completedExerciseIds, id] : current.completedExerciseIds,
    }));
  };

  const readiness = Math.round(
    (accuracy(progress.skillAttempts.listening) * 0.32 +
      accuracy(progress.skillAttempts.reading) * 0.32 +
      accuracy(progress.skillAttempts.vocabulary) * 0.18 +
      accuracy(progress.skillAttempts.grammar) * 0.18 || 42) +
      Math.min(progress.completedExerciseIds.length * 0.7, 18),
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setView("dashboard")}>
          <span className="brand-mark">A2</span>
          <span>
            <strong>Kompass</strong>
            <small>Deutsch exam trainer</small>
          </span>
        </button>
        <nav>
          <NavButton active={view === "dashboard"} icon={<Sparkles />} label="Dashboard" onClick={() => setView("dashboard")} />
          <NavButton active={view === "listening"} icon={<Headphones />} label="Hören" onClick={() => setView("listening")} />
          <NavButton active={view === "reading"} icon={<BookOpen />} label="Lesen" onClick={() => setView("reading")} />
          <NavButton active={view === "vocab"} icon={<Brain />} label="Wortschatz" onClick={() => setView("vocab")} />
          <NavButton active={view === "grammar"} icon={<GraduationCap />} label="Grammatik" onClick={() => setView("grammar")} />
          <NavButton active={view === "exam"} icon={<Clock3 />} label="Exam mode" onClick={() => setView("exam")} />
          <NavButton active={view === "game"} icon={<Gamepad2 />} label="Game" onClick={() => setView("game")} />
        </nav>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <p className="eyebrow">Chinese-English learner path</p>
            <h1>{viewTitle(view)}</h1>
          </div>
          <div className="top-actions">
            <span className="pill"><Flame size={16} /> {progress.streak} day streak</span>
            <span className="pill"><Trophy size={16} /> {Math.min(readiness, 100)} readiness</span>
          </div>
        </header>

        {view === "dashboard" && <Dashboard progress={progress} readiness={Math.min(readiness, 100)} setView={setView} />}
        {view === "listening" && <ExerciseTrainer mode="listening" exercises={listeningExercises} progress={progress} setProgress={setProgress} recordAttempt={recordAttempt} />}
        {view === "reading" && <ExerciseTrainer mode="reading" exercises={readingExercises} progress={progress} setProgress={setProgress} recordAttempt={recordAttempt} />}
        {view === "vocab" && <Vocabulary progress={progress} setProgress={setProgress} recordAttempt={recordAttempt} />}
        {view === "grammar" && <Grammar recordAttempt={recordAttempt} />}
        {view === "exam" && <ExamMode recordAttempt={recordAttempt} />}
        {view === "game" && <MouseCheeseGame progress={progress} setProgress={setProgress} recordAttempt={recordAttempt} />}
      </main>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button className={`nav-button ${active ? "active" : ""}`} onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function viewTitle(view: View) {
  return {
    dashboard: "A2 readiness studio",
    listening: "Hören practice",
    reading: "Lesen practice",
    vocab: "Smart flashcards",
    grammar: "A2 grammar mini-lessons",
    exam: "Timed mock exams",
    game: "Mouse & Cheese words",
  }[view];
}

function asView(value: string): View {
  return ["dashboard", "listening", "reading", "vocab", "grammar", "exam", "game"].includes(value) ? (value as View) : "dashboard";
}

function Dashboard({ progress, readiness, setView }: { progress: ProgressState; readiness: number; setView: (view: View) => void }) {
  const done = progress.completedExerciseIds.length;
  const dueVocab = Object.values(progress.vocabBoxes).filter((item) => new Date(item.due).getTime() <= Date.now()).length;
  const masteredVocab = Object.values(progress.vocabBoxes).filter((item) => item.box >= 4).length;
  const lastLog = progress.studyLog.at(-1);
  const weakItems = Object.entries(progress.exerciseMemory)
    .filter(([, item]) => item.attempts > item.correct)
    .slice(-3)
    .reverse();
  return (
    <section className="dashboard-grid">
      <div className="panel focus-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Today</p>
            <h2>Build calm exam reflexes</h2>
          </div>
          <CalendarCheck />
        </div>
        <div className="daily-ring" style={{ "--value": `${readiness * 3.6}deg` } as React.CSSProperties}>
          <span>{readiness}</span>
          <small>readiness</small>
        </div>
        <div className="quick-row">
          <button onClick={() => setView(asView(progress.lastView))}><Undo2 /> Continue</button>
          <button onClick={() => setView("listening")}><Headphones /> Start Hören</button>
          <button onClick={() => setView("reading")}><BookOpen /> Start Lesen</button>
        </div>
      </div>

      <Metric icon={<Flame />} label="Streak" value={`${progress.streak} days`} sub="local storage tracker" />
      <Metric icon={<Clock3 />} label="Time today" value={`${progress.minutesToday} min`} sub="auto-tracked while open" />
      <Metric icon={<Check />} label="Items completed" value={`${done}`} sub={`${(contentCounts.listening + contentCounts.reading) * 3} question tasks ready`} />

      <div className="panel skill-panel">
        <h2>Accuracy by skill</h2>
        {(["listening", "reading", "vocabulary", "grammar"] as Skill[]).map((skill) => (
          <ProgressLine key={skill} label={skill} value={accuracy(progress.skillAttempts[skill])} detail={`${progress.skillAttempts[skill].total} tries`} />
        ))}
      </div>

      <div className="panel memory-panel">
        <h2>Learning memory</h2>
        <div className="memory-grid">
          <div>
            <span>Last session</span>
            <strong>{lastLog ? `${lastLog.skill} · ${new Date(lastLog.at).toLocaleDateString()}` : "No record yet"}</strong>
          </div>
          <div>
            <span>Due words</span>
            <strong>{dueVocab}</strong>
          </div>
          <div>
            <span>Stable words</span>
            <strong>{masteredVocab}</strong>
          </div>
        </div>
        <div className="memory-list">
          {weakItems.length ? weakItems.map(([id, item]) => (
            <button key={id} onClick={() => setView(id.startsWith("listening") ? "listening" : "reading")}>
              <span>{id}</span>
              <small>{item.correct}/{item.attempts} correct · tap to review</small>
            </button>
          )) : <p>After a few answers, review items that need more attention will appear here.</p>}
        </div>
      </div>

      <div className="panel source-panel">
        <h2>Legal source policy</h2>
        <p>All built-in tasks are original A2 practice. Official providers are stored only as public reference metadata for future legal imports.</p>
        <div className="source-list">
          {publicSourceReferences.map((item) => (
            <a key={item.provider} href={item.url} target="_blank" rel="noreferrer">
              {item.provider}<ChevronRight size={15} />
            </a>
          ))}
        </div>
      </div>

      <div className="panel counts-panel">
        <h2>Content library</h2>
        <div className="count-grid">
          <strong>{contentCounts.listening}<span>Hören</span></strong>
          <strong>{contentCounts.reading}<span>Lesen</span></strong>
          <strong>{contentCounts.vocabulary}<span>Cards</span></strong>
          <strong>{contentCounts.grammar}<span>Grammar</span></strong>
          <strong>{contentCounts.exams}<span>Mocks</span></strong>
        </div>
      </div>
    </section>
  );
}

function Metric({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="panel metric">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{sub}</small>
    </div>
  );
}

function ProgressLine({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="progress-line">
      <div><span>{label}</span><small>{detail}</small></div>
      <div className="bar"><span style={{ width: `${value}%` }} /></div>
      <strong>{value}%</strong>
    </div>
  );
}

function ExerciseTrainer({
  mode,
  exercises,
  progress,
  setProgress,
  recordAttempt,
}: {
  mode: "listening" | "reading";
  exercises: ListeningExercise[] | ReadingExercise[];
  progress: ProgressState;
  setProgress: React.Dispatch<React.SetStateAction<ProgressState>>;
  recordAttempt: (skill: Skill, correct: boolean, id?: string) => void;
}) {
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const rememberedId = progress.lastExerciseBySkill[mode];
  const rememberedIndex = rememberedId ? Math.max(0, exercises.findIndex((exercise) => exercise.id === rememberedId)) : 0;
  const [index, setIndex] = useState(rememberedIndex);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [speed, setSpeed] = useState(0.92);
  const [showTranscript, setShowTranscript] = useState(mode === "reading");

  const filtered = useMemo(
    () => exercises.filter((exercise) => selectedTopic === "all" || exercise.topic === selectedTopic),
    [exercises, selectedTopic],
  );
  const current = filtered[index % filtered.length];

  useEffect(() => {
    setIndex(0);
  }, [selectedTopic, mode]);

  const submit = (question: Question, option: string) => {
    if (answers[question.id]) return;
    setAnswers((currentAnswers) => ({ ...currentAnswers, [question.id]: option }));
    recordAttempt(mode, option === question.answer, `${current.id}:${question.id}`);
  };

  const chooseExercise = (itemIndex: number, id: string) => {
    setIndex(itemIndex);
    setShowTranscript(mode === "reading");
    setProgress((currentProgress) => ({
      ...currentProgress,
      lastView: mode,
      lastExerciseBySkill: { ...currentProgress.lastExerciseBySkill, [mode]: id },
    }));
  };

  return (
    <section className="trainer-layout">
      <div className="panel list-panel">
        <div className="search-box"><Search size={16} /><select value={selectedTopic} onChange={(event) => setSelectedTopic(event.target.value)}>
          <option value="all">All topics</option>
          {Object.entries(topicLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></div>
        <div className="exercise-list">
          {filtered.map((exercise, itemIndex) => (
            <button key={exercise.id} className={itemIndex === index ? "active" : ""} onClick={() => chooseExercise(itemIndex, exercise.id)}>
              <span>{exercise.title}</span>
              <small>{topicLabels[exercise.topic]} {progress.exerciseMemory[exercise.id] ? `· ${progress.exerciseMemory[exercise.id].attempts}x` : ""}</small>
            </button>
          ))}
        </div>
      </div>

      <article className="panel exercise-card">
        <div className="exercise-header">
          <div>
            <p className="eyebrow">{mode === "listening" ? (current as ListeningExercise).format : (current as ReadingExercise).textType} · {topicLabels[current.topic]}</p>
            <h2>{current.title}</h2>
          </div>
          {mode === "listening" && (
            <div className="audio-controls">
              <button title="Play audio" onClick={() => speak((current as ListeningExercise).transcript, speed)}><Play /></button>
              <button title="Stop audio" onClick={() => window.speechSynthesis?.cancel()}><Pause /></button>
              <button title="Replay audio" onClick={() => speak((current as ListeningExercise).transcript, speed)}><RotateCcw /></button>
              <label>Speed <input type="range" min="0.65" max="1.15" step="0.05" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} /></label>
            </div>
          )}
        </div>

        {mode === "listening" ? (
          <div className="listening-stage">
            <Headphones size={52} />
            <p>Listen first, then choose the best answer.</p>
            <button className="ghost" onClick={() => setShowTranscript((state) => !state)}>{showTranscript ? "Hide transcript" : "Reveal transcript"}</button>
          </div>
        ) : null}

        {(showTranscript || mode === "reading") && (
          <div className="text-box">
            {highlightText(mode === "listening" ? (current as ListeningExercise).transcript : (current as ReadingExercise).text, mode === "listening" ? (current as ListeningExercise).keyPhrases : (current as ReadingExercise).markedVocabulary)}
          </div>
        )}

        <div className="question-set">
          {current.questions.map((question, questionIndex) => {
            const answered = answers[question.id];
            const correct = answered === question.answer;
            return (
              <div className="question-card" key={question.id}>
                <QuestionBlock question={question} number={questionIndex + 1} answered={answered} submit={(option) => submit(question, option)} />
                {answered && (
                  <div className={`feedback ${correct ? "correct" : "wrong"}`}>
                    <strong>{correct ? "Correct" : "Not quite"} · {question.answer}</strong>
                    <p>{question.explanationZh}</p>
                    <p>{question.explanationEn}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="vocab-strip">
          {(mode === "listening" ? (current as ListeningExercise).vocabulary : (current as ReadingExercise).markedVocabulary).map((word) => (
            <button key={word} onClick={() => speak(word)}><Volume2 size={14} /> {word}</button>
          ))}
        </div>
      </article>
    </section>
  );
}

function highlightText(text: string, phrases: string[]) {
  let parts: React.ReactNode[] = [text];
  phrases.filter(Boolean).forEach((phrase) => {
    parts = parts.flatMap((part, index) => {
      if (typeof part !== "string") return part;
      return part.split(phrase).flatMap((chunk, chunkIndex, chunks) => {
        const nodes: React.ReactNode[] = [chunk];
        if (chunkIndex < chunks.length - 1) nodes.push(<mark key={`${phrase}-${index}-${chunkIndex}`}>{phrase}</mark>);
        return nodes;
      });
    });
  });
  return parts;
}

function QuestionBlock({ question, number, answered, submit }: { question: Question; number?: number; answered?: string; submit: (option: string) => void }) {
  return (
    <div className="question-block">
      <p className="question-type">{number ? `Task ${number} · ` : ""}{question.type.replace("-", " ")}</p>
      <h3>{question.prompt}</h3>
      <div className="option-grid">
        {question.options.map((option) => (
          <button key={option} className={answered === option ? "selected" : ""} onClick={() => submit(option)}>
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function Vocabulary({
  progress,
  setProgress,
  recordAttempt,
}: {
  progress: ProgressState;
  setProgress: React.Dispatch<React.SetStateAction<ProgressState>>;
  recordAttempt: (skill: Skill, correct: boolean) => void;
}) {
  const [tag, setTag] = useState<string>("all");
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const cards = vocabularyCards
    .filter((card) => tag === "all" || card.tags.includes(tag as VocabCard["tags"][number]))
    .sort((a, b) => {
      const aDue = progress.vocabBoxes[a.id]?.due ? new Date(progress.vocabBoxes[a.id].due).getTime() : 0;
      const bDue = progress.vocabBoxes[b.id]?.due ? new Date(progress.vocabBoxes[b.id].due).getTime() : 0;
      return aDue - bDue;
    });
  const card = cards[cardIndex % cards.length];
  const box = progress.vocabBoxes[card.id]?.box ?? 1;
  const cardMemory = progress.vocabBoxes[card.id];

  const grade = (known: boolean) => {
    const reviewedAt = new Date().toISOString();
    recordAttempt("vocabulary", known);
    setProgress((current) => ({
      ...current,
      lastView: "vocab",
      vocabBoxes: {
        ...current.vocabBoxes,
        [card.id]: {
          box: Math.min(5, Math.max(1, box + (known ? 1 : -1))),
          due: new Date(Date.now() + (known ? box + 1 : 1) * 86400000).toISOString(),
          lastReviewed: reviewedAt,
          correct: (current.vocabBoxes[card.id]?.correct ?? 0) + (known ? 1 : 0),
          total: (current.vocabBoxes[card.id]?.total ?? 0) + 1,
        },
      },
    }));
    setFlipped(false);
    setCardIndex((value) => value + 1);
  };

  return (
    <section className="vocab-layout">
      <div className="panel controls-panel">
        <h2>Spaced repetition</h2>
        <select value={tag} onChange={(event) => { setTag(event.target.value); setCardIndex(0); }}>
          <option value="all">All tags</option>
          {Object.keys(topicLabels).map((key) => <option key={key} value={key}>{topicLabels[key as keyof typeof topicLabels]}</option>)}
        </select>
        <ProgressLine label="Current box" value={box * 20} detail={`SRS box ${box}/5`} />
        <p>Cards move up when you know them and down when they feel shaky.</p>
        <div className="memory-grid mini">
          <div><span>Seen</span><strong>{cardMemory?.total ?? 0}</strong></div>
          <div><span>Known</span><strong>{cardMemory?.correct ?? 0}</strong></div>
        </div>
      </div>
      <div className={`flashcard ${flipped ? "flipped" : ""}`} onClick={() => setFlipped((state) => !state)}>
        <div className="flash-inner">
          <div className="flash-face">
            <small>{card.tags.map((item) => topicLabels[item]).join(" · ")}</small>
            <h2>{card.word}</h2>
            <button onClick={(event) => { event.stopPropagation(); speak(card.pronunciation); }}><Volume2 /> Pronounce</button>
          </div>
          <div className="flash-face back">
            <h3>{card.meaningZh}</h3>
            <p>{card.meaningEn}</p>
            <blockquote>{card.example}</blockquote>
          </div>
        </div>
      </div>
      <div className="card-actions">
        <button onClick={() => grade(false)}>Still learning</button>
        <button onClick={() => grade(true)}>I know it</button>
      </div>
    </section>
  );
}

function Grammar({ recordAttempt }: { recordAttempt: (skill: Skill, correct: boolean) => void }) {
  const [lesson, setLesson] = useState(grammarLessons[0]);
  const [answer, setAnswer] = useState("");
  const question = lesson.quiz[0];
  const answered = answer.length > 0;

  const choose = (option: string) => {
    if (answered) return;
    setAnswer(option);
    recordAttempt("grammar", option === question.answer);
  };

  return (
    <section className="grammar-grid">
      <div className="panel list-panel">
        {grammarLessons.map((item) => (
          <button key={item.id} className={item.id === lesson.id ? "active" : ""} onClick={() => { setLesson(item); setAnswer(""); }}>
            <span>{item.title}</span>
            <small>{item.focus}</small>
          </button>
        ))}
      </div>
      <article className="panel lesson-panel">
        <p className="eyebrow">{lesson.focus}</p>
        <h2>{lesson.title}</h2>
        <p className="zh-note">{lesson.explanationZh}</p>
        <div className="example-list">
          {lesson.examples.map((example) => <button key={example} onClick={() => speak(example)}><Volume2 size={15} /> {example}</button>)}
        </div>
        <QuestionBlock question={question} answered={answer} submit={choose} />
        {answered && <div className={`feedback ${answer === question.answer ? "correct" : "wrong"}`}><p>{question.explanationZh}</p><p>{question.explanationEn}</p></div>}
      </article>
    </section>
  );
}

function ExamMode({ recordAttempt }: { recordAttempt: (skill: Skill, correct: boolean, id?: string) => void }) {
  const [exam, setExam] = useState<MockExam>(mockExams[0]);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(exam.durationMinutes * 60);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const items = useMemo(() => [
    ...exam.sections[0].exerciseIds.map((id) => listeningExercises.find((item) => item.id === id)!),
    ...exam.sections[1].exerciseIds.map((id) => readingExercises.find((item) => item.id === id)!),
  ], [exam]);
  const finished = running && (seconds <= 0 || Object.keys(answers).length === items.length);

  useEffect(() => {
    setSeconds(exam.durationMinutes * 60);
    setAnswers({});
    setRunning(false);
  }, [exam]);

  useEffect(() => {
    if (!running || finished) return;
    const timer = window.setInterval(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearInterval(timer);
  }, [running, finished]);

  const score = items.reduce((sum, item) => sum + (answers[item.questions[0].id] === item.questions[0].answer ? 1 : 0), 0);
  const percent = Math.round((score / items.length) * 100);
  const weak = items
    .filter((item) => answers[item.questions[0].id] && answers[item.questions[0].id] !== item.questions[0].answer)
    .map((item) => item.questions[0].diagnosis);

  const choose = (item: ListeningExercise | ReadingExercise, option: string) => {
    const question = item.questions[0];
    if (!running || answers[question.id]) return;
    setAnswers((current) => ({ ...current, [question.id]: option }));
    recordAttempt(item.skill, option === question.answer, item.id);
  };

  return (
    <section className="exam-layout">
      <div className="panel exam-sidebar">
        <h2>Mock set</h2>
        {mockExams.map((item) => <button key={item.id} className={exam.id === item.id ? "active" : ""} onClick={() => setExam(item)}>{item.title}</button>)}
        <div className="timer">{Math.max(0, Math.floor(seconds / 60))}:{String(Math.max(0, seconds % 60)).padStart(2, "0")}</div>
        <button className="primary" onClick={() => setRunning(true)}>Start exam</button>
      </div>
      <div className="panel exam-paper">
        {!running ? <div className="empty-state"><Clock3 /><h2>No hints in exam mode</h2><p>Start the timer when you are ready.</p></div> : null}
        {running && items.map((item, itemIndex) => {
          const q = item.questions[0];
          return (
            <div key={item.id} className="exam-item">
              <p className="eyebrow">{item.skill} · {item.title}</p>
              {item.skill === "listening" ? <button className="small-play" onClick={() => speak((item as ListeningExercise).transcript)}><Play size={15} /> Play</button> : <p>{(item as ReadingExercise).text}</p>}
              <h3>{itemIndex + 1}. {q.prompt}</h3>
              <div className="option-grid compact">
                {q.options.map((option) => <button key={option} className={answers[q.id] === option ? "selected" : ""} onClick={() => choose(item, option)}>{option}</button>)}
              </div>
            </div>
          );
        })}
        {finished && (
          <div className="result-card">
            <h2>{percent}% · {percent >= 85 ? "Sehr bereit" : percent >= 70 ? "Gut vorbereitet" : percent >= 60 ? "A2 likely reachable" : "Needs focused practice"}</h2>
            <p>Score: {score}/{items.length}. Weakness diagnosis: {weak.length ? [...new Set(weak)].join(", ") : "no clear weakness in this set"}.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function MouseCheeseGame({
  progress,
  setProgress,
  recordAttempt,
}: {
  progress: ProgressState;
  setProgress: React.Dispatch<React.SetStateAction<ProgressState>>;
  recordAttempt: (skill: Skill, correct: boolean) => void;
}) {
  const size = 12;
  const [mouse, setMouse] = useState({ x: 4, y: 4 });
  const [trail, setTrail] = useState([{ x: 4, y: 4 }]);
  const [cheese, setCheese] = useState({ x: 8, y: 6 });
  const [direction, setDirection] = useState({ x: 1, y: 0 });
  const [running, setRunning] = useState(false);
  const [collected, setCollected] = useState<VocabCard[]>([]);
  const [quiz, setQuiz] = useState<{ card: VocabCard; picked?: string } | null>(null);
  const dirRef = useRef(direction);

  useEffect(() => {
    dirRef.current = direction;
  }, [direction]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const next = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
      }[event.key];
      if (next) {
        event.preventDefault();
        setDirection(next);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setMouse((position) => {
        const next = { x: (position.x + dirRef.current.x + size) % size, y: (position.y + dirRef.current.y + size) % size };
        setTrail((current) => [next, ...current].slice(0, Math.min(8, 2 + collected.length)));
        if (next.x === cheese.x && next.y === cheese.y) {
          const word = vocabularyCards[(collected.length * 7 + 12) % vocabularyCards.length];
          setCollected((items) => [...items, word]);
          setProgress((current) => ({ ...current, collectedGameWords: [...current.collectedGameWords, word.id] }));
          speak(`${word.word}. ${word.example}`);
          setCheese({ x: Math.floor(Math.random() * size), y: Math.floor(Math.random() * size) });
        }
        return next;
      });
    }, 220);
    return () => window.clearInterval(timer);
  }, [running, cheese, collected.length, setProgress]);

  const finish = () => {
    setRunning(false);
    if (collected[0]) setQuiz({ card: collected[0] });
  };

  const answerQuiz = (option: string) => {
    if (!quiz) return;
    recordAttempt("vocabulary", option === quiz.card.meaningEn);
    setQuiz({ ...quiz, picked: option });
  };

  const quizOptions = quiz
    ? [quiz.card.meaningEn, vocabularyCards[14].meaningEn, vocabularyCards[42].meaningEn].sort(() => 0.5 - Math.random())
    : [];

  return (
    <section className="game-layout">
      <div className="panel game-panel">
        <div className="game-toolbar">
          <button onClick={() => setRunning((state) => !state)}>{running ? <Pause /> : <Play />} {running ? "Pause" : "Start"}</button>
          <button onClick={finish}><Trophy /> Finish + quiz</button>
        </div>
        <div className="board" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
          {Array.from({ length: size * size }, (_, cell) => {
            const x = cell % size;
            const y = Math.floor(cell / size);
            const isMouse = mouse.x === x && mouse.y === y;
            const isTrail = trail.some((part) => part.x === x && part.y === y);
            const isCheese = cheese.x === x && cheese.y === y;
            return <div key={cell} className={`cell ${isTrail ? "trail" : ""} ${isMouse ? "mouse" : ""} ${isCheese ? "cheese" : ""}`}>{isMouse ? "m" : isCheese ? "c" : ""}</div>;
          })}
        </div>
        <div className="touch-pad" aria-label="Touch direction controls">
          <span />
          <button onClick={() => setDirection({ x: 0, y: -1 })}>↑</button>
          <span />
          <button onClick={() => setDirection({ x: -1, y: 0 })}>←</button>
          <button onClick={() => setRunning((state) => !state)}>{running ? "Ⅱ" : "▶"}</button>
          <button onClick={() => setDirection({ x: 1, y: 0 })}>→</button>
          <span />
          <button onClick={() => setDirection({ x: 0, y: 1 })}>↓</button>
          <span />
        </div>
      </div>
      <div className="panel collected-panel">
        <h2>Collected words</h2>
        <div className="word-stack">
          {collected.map((card) => <button key={card.id} onClick={() => speak(card.word)}>{card.word}<small>{card.meaningZh}</small></button>)}
          {!collected.length && <p>Use arrow keys. Each cheese unlocks one A2 word with pronunciation.</p>}
        </div>
        <small>Total saved words: {progress.collectedGameWords.length}</small>
      </div>
      {quiz && (
        <div className="panel quiz-panel">
          <h2>After-game quiz</h2>
          <p>What does <strong>{quiz.card.word}</strong> mean?</p>
          <div className="option-grid">
            {quizOptions.map((option) => <button key={option} className={quiz.picked === option ? "selected" : ""} onClick={() => answerQuiz(option)}>{option}</button>)}
          </div>
          {quiz.picked && <p className={quiz.picked === quiz.card.meaningEn ? "good-text" : "bad-text"}>{quiz.card.meaningZh} · {quiz.card.meaningEn}</p>}
        </div>
      )}
    </section>
  );
}

export default App;
