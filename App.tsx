import React, { useState, useEffect, useRef } from "react";
import { Chess } from "chess.js";
import { PixelPiece, ShatterExplosion } from "./components/PixelPieces";
import { getBestMoveLocal } from "./utils/chessAI";
import { retroAudio } from "./utils/audio";
import {
  Volume2,
  VolumeX,
  RefreshCw,
  Cpu,
  AlertTriangle,
  CheckCircle,
  Wifi,
  WifiOff,
  Terminal,
  Settings,
  RotateCcw,
  Info,
  Sliders,
  Dices,
  Power,
  Coins,
  Shield,
  Trash2,
  Trophy,
  HelpCircle,
  Sparkles,
  Zap,
  Flame,
  ArrowLeft,
  Skull
} from "lucide-react";

const THEMES = {
  forest: {
    name: "🌲 Forest Knight",
    lightSquare: "bg-[#F5DEB3]", // light beige
    darkSquare: "bg-[#006400]", // Forest Green base
    accent: "#00FF41", // retro green
    appBg: "bg-[#0a0a0a]", // charcoal black
    accentText: "text-[#00FF41]",
    accentBorder: "border-[#00FF41]",
    desc: "CGA Forest and Cream"
  },
  gameboy: {
    name: "🎮 GameBoy Grey",
    lightSquare: "bg-[#c5c9c0]", // GameBoy light gray
    darkSquare: "bg-[#545a4b]", // GameBoy dark olive
    accent: "#306230", // olive-drab
    appBg: "bg-[#141812]", // greenish gray LCD tone
    accentText: "text-[#9bbc0f]",
    accentBorder: "border-[#306230]",
    desc: "Muted 1989 handheld LCD"
  },
  cyberpunk: {
    name: "🌌 Cosmic Neon",
    lightSquare: "bg-[#3d0c5a]", // deep laser violet
    darkSquare: "bg-[#120024]", // high-contrast cosmic black
    accent: "#ff007f", // laser pink
    appBg: "bg-[#060010]", // cyber pitch black
    accentText: "text-[#ff007f]",
    accentBorder: "border-[#ff007f]",
    desc: "Synthwave grid glow"
  },
  amber: {
    name: "🍂 Retro Amber",
    lightSquare: "bg-[#e29c32]", // warm golden amber
    darkSquare: "bg-[#4e2206]", // dark chocolate brown
    accent: "#ff9f00", // warm glowing amber
    appBg: "bg-[#150a02]", // pitch amber outline shadow
    accentText: "text-[#ff9f00]",
    accentBorder: "border-[#ff9f00]",
    desc: "Warm terminal glass glow"
  },
  gothic: {
    name: "🧛 Dracula Crypt",
    lightSquare: "bg-[#64748b]", // stone storm gray
    darkSquare: "bg-[#1e1e2f]", // dark gothic crypt navy
    accent: "#ff3333", // blood red
    appBg: "bg-[#08070c]", // crypt shadow pitch black
    accentText: "text-[#ff3333]",
    accentBorder: "border-[#ff3333]",
    desc: "Vampire castle gothic metal"
  },
  oceanic: {
    name: "🌊 Deep Oceanic",
    lightSquare: "bg-[#1e3a8a]", // cobalt blue
    darkSquare: "bg-[#1e1b4b]", // midnight indigo
    accent: "#38bdf8", // cyber cyan
    appBg: "bg-[#020617]", // deep abyssal black
    accentText: "text-[#38bdf8]",
    accentBorder: "border-[#38bdf8]",
    desc: "Subaquatic terminal HUD"
  }
};

export default function App() {
  // Init chess logic
  const chessRef = useRef(new Chess());
  const [boardFen, setBoardFen] = useState(chessRef.current.fen());
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalDestinations, setLegalDestinations] = useState<string[]>([]);
  
  // Arcade Scoring & Combo System States
  const [score, setScore] = useState(0);
  const [playerCombo, setPlayerCombo] = useState(1);
  const [maxCombo, setMaxCombo] = useState(1);
  const [comboBanner, setComboBanner] = useState<string | null>(null);
  const [minusPointsBanner, setMinusPointsBanner] = useState<string | null>(null);
  const [earnedBanner, setEarnedBanner] = useState<string | null>(null);
  
  const [turnCount, setTurnCount] = useState(0);
  const [survivedEvents, setSurvivedEvents] = useState(0);
  const [aiCombo, setAiCombo] = useState(1);
  const [isAiOnFire, setIsAiOnFire] = useState(false);

  // Dynamic Board Events States
  const [activeEvent, setActiveEvent] = useState<string | null>(null);
  const [eventDuration, setEventDuration] = useState(0);
  const [scorchedSquares, setScorchedSquares] = useState<string[]>([]);
  const [floodedSquares, setFloodedSquares] = useState<string[]>([]);
  const [hiddenMines, setHiddenMines] = useState<string[]>([]);
  const [stunnedSquares, setStunnedSquares] = useState<Record<string, number>>({});
  
  // Event Warning State (2-sec warning animation)
  const [warningEvent, setWarningEvent] = useState<string | null>(null);
  const [isWarningActive, setIsWarningActive] = useState(false);
  
  // Hint token state
  const [hintTokens, setHintTokens] = useState(3);
  const [hintBlink, setHintBlink] = useState<string[]>([]);
  
  // Undo state
  const [undoTokens, setUndoTokens] = useState(1);
  const [isContinueScreen, setIsContinueScreen] = useState(false);
  const [continueTimer, setContinueTimer] = useState(9);

  // --- NEW ARCADE AND TIMER MECHANICS STATES ---
  const [showBriefing, setShowBriefing] = useState(true);
  const [briefingStep, setBriefingStep] = useState(0);
  const [timerMode, setTimerMode] = useState<"blitz" | "casual" | "classic" | "infinite">("casual");
  const [playerTimer, setPlayerTimer] = useState(600);
  const [aiTimer, setAiTimer] = useState(600);
  const [activeClockSpeaker, setActiveClockSpeaker] = useState<"player" | "ai" | null>(null);
  const [moveTimes, setMoveTimes] = useState<number[]>([]);
  const [clutchMovesCount, setClutchMovesCount] = useState(0);
  const [speedRunMultipliersLeft, setSpeedRunMultipliersLeft] = useState(0);
  const [aiSecondsThisTurn, setAiSecondsThisTurn] = useState(0);
  const [isWinner, setIsWinner] = useState<boolean | null>(null);
  const [finalStatBreakdown, setFinalStatBreakdown] = useState<{
    scoreBeforeEnd: number;
    finalScore: number;
    capturedCount: number;
    maxCombo: number;
    survivedEvents: number;
    playerTimerLeft: number;
    checkmateBonus: number;
    speedBonus: number;
    survivorBonus: number;
    whiteLostCount: number;
  } | null>(null);
  const [currentRevealedGrade, setCurrentRevealedGrade] = useState("D");
  const playerTurnStartTimeRef = useRef<number>(Date.now());
  
  // History stack for Undo
  const undoHistoryRef = useRef<{ 
    fen: string; 
    lastMove: { from: string; to: string } | null; 
    score: number; 
    combo: number;
    aiCombo: number;
    survivedEvents: number;
    activeEvent: string | null;
    eventDuration: number;
    scorchedSquares: string[];
    floodedSquares: string[];
    hiddenMines: string[];
    stunnedSquares: Record<string, number>;
    playerTimer: number;
    aiTimer: number;
  }[]>([]);

  // Game End Scoreboard Details
  const [isGameEnded, setIsGameEnded] = useState(false);
  const [endReason, setEndReason] = useState<string>("");

  // Game Configuration States
  const [engineChoice, setEngineChoice] = useState<"lm_studio" | "local_smart">("local_smart");
  const [lmStudioUrl, setLmStudioUrl] = useState("http://localhost:1234");
  const [lmStudioModel, setLmStudioModel] = useState("deepseek-coder");
  const [isLMSConnected, setIsLMSConnected] = useState<boolean | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [aiRetryCount, setAiRetryCount] = useState(0);
  
  // Game Status Details
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [announcement, setAnnouncement] = useState<string>("WELCOME, HERO! PREPARE FOR BATTLE!");
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  
  // Terminal logs for debugging payloads
  const [debugLogs, setDebugLogs] = useState<string[]>([
    "CRITICAL ENGINE LOADING...",
    "CHESS RULES ENFORCER [SUCCESS]",
    "ARCADE MODULE INITIALIZING...",
    "SOUND CHIP: STATUS OK",
    "DEEPSEEK CHALLENGE MODE READY."
  ]);
  
  const [isConfigExpanded, setIsConfigExpanded] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<"forest" | "gameboy" | "cyberpunk" | "amber" | "gothic" | "oceanic">("forest");
  const [captureExplosions, setCaptureExplosions] = useState<{ square: string; pieceType: string; pieceColor: "w" | "b"; startTime: number }[]>([]);

  // Automatically clean up ended shatter explosions
  useEffect(() => {
    if (captureExplosions.length > 0) {
      const interval = setInterval(() => {
        setCaptureExplosions(prev => prev.filter(exp => Date.now() - exp.startTime < 450));
      }, 100);
      return () => clearInterval(interval);
    }
  }, [captureExplosions.length]);

  // Sync sound setting to audio engine
  useEffect(() => {
    retroAudio.enabled = soundEnabled;
  }, [soundEnabled]);

  // Test LM Studio connectivity on mount and when URL is changed
  useEffect(() => {
    const checkLMS = async () => {
      try {
        const timeout = new Promise<Response>((_, reject) =>
          setTimeout(() => reject(new Error("Timeout")), 1500)
        );
        const fetchCall = fetch(`${lmStudioUrl}/v1/models`, { method: "GET" });
        const res = await Promise.race([fetchCall, timeout]);
        if (res.ok) {
          setIsLMSConnected(true);
          addLog(`LM STUDIO OK: REACHED ${lmStudioUrl}`);
        } else {
          setIsLMSConnected(false);
          addLog(`LM STUDIO FAIL: SERVER RETURNED ${res.status}`);
        }
      } catch (err) {
        setIsLMSConnected(false);
        addLog(`LM STUDIO OFFLINE: CONNECTION REFUSED ON ${lmStudioUrl}`);
      }
    };
    checkLMS();
  }, [lmStudioUrl]);

  // Helper to push diagnostics to our "8-bit CRT monitor logs"
  const addLog = (msg: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setDebugLogs((prev) => [...prev, `[${timestamp}] ${msg}`].slice(-40));
  };

  // Compute pieces captured from the differences in current board FEN vs starting pieces
  const getCapturedPieces = () => {
    const startCounts: Record<string, number> = {
      // White pieces
      P: 8, N: 2, B: 2, R: 2, Q: 1,
      // Black pieces
      p: 8, n: 2, b: 2, r: 2, q: 1
    };

    const currentCounts: Record<string, number> = {
      P: 0, N: 0, B: 0, R: 0, Q: 0,
      p: 0, n: 0, b: 0, r: 0, q: 0
    };

    // Parse current fen board setup
    const board = chessRef.current.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type !== 'k') {
          const pieceChar = p.color === 'w' ? p.type.toUpperCase() : p.type.toLowerCase();
          if (currentCounts[pieceChar] !== undefined) {
            currentCounts[pieceChar]++;
          }
        }
      }
    }

    const capturedByBlack: { type: string; color: "w" }[] = [];
    const capturedByWhite: { type: string; color: "b" }[] = [];

    // Diff White pieces (captured by Black)
    const whiteKeys = ["P", "N", "B", "R", "Q"];
    whiteKeys.forEach(k => {
      const diff = startCounts[k] - currentCounts[k];
      for (let i = 0; i < diff; i++) {
        capturedByBlack.push({ type: k.toLowerCase(), color: "w" });
      }
    });

    // Diff Black pieces (captured by White)
    const blackKeys = ["p", "n", "b", "r", "q"];
    blackKeys.forEach(k => {
      const diff = startCounts[k] - currentCounts[k];
      for (let i = 0; i < diff; i++) {
        capturedByWhite.push({ type: k, color: "b" });
      }
    });

    return { capturedByBlack, capturedByWhite };
  };

  const { capturedByBlack, capturedByWhite } = getCapturedPieces();

  // Helper score retriever
  const getCapturePoints = (pieceType: string): number => {
    switch (pieceType.toLowerCase()) {
      case "p": return 100;
      case "n":
      case "b": return 300;
      case "r": return 500;
      case "q": return 900;
      default: return 0;
    }
  };

  // Helper check if white king is under adjacent threat or pinned
  const isWhiteKingInDanger = (chess: Chess): boolean => {
    if (chess.isCheck()) return true;
    const board = chess.board();
    let kingPos: { r: number; c: number } | null = null;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === 'w') {
          kingPos = { r, c };
          break;
        }
      }
    }
    if (!kingPos) return false;

    const filesList = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const kingSquare = `${filesList[kingPos.c]}${8 - kingPos.r}`;

    // Find surrounding tiles
    const adjacentSquares: string[] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = kingPos.r + dr;
        const nc = kingPos.c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          adjacentSquares.push(`${filesList[nc]}${8 - nr}`);
        }
      }
    }

    const fen = chess.fen();
    const tempFen = fen.replace(" w ", " b ");
    try {
      const tempChess = new Chess(tempFen);
      const blackMoves = tempChess.moves({ verbose: true });
      const targetsAdjacent = blackMoves.some((m: any) => adjacentSquares.includes(m.to));

      let isPinned = false;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && p.color === 'w' && p.type !== 'k') {
            const tChess = new Chess(fen);
            tChess.remove(`${filesList[c]}${8 - r}` as any);
            const bFen = tChess.fen().replace(" w ", " b ");
            try {
              const bChess = new Chess(bFen);
              if (bChess.moves({ verbose: true }).some((m: any) => m.to === kingSquare)) {
                isPinned = true;
                break;
              }
            } catch (_) {}
          }
        }
      }
      return targetsAdjacent || isPinned;
    } catch (_) {
      return false;
    }
  };

  // Helper generator of local AI quotes
  const getRandomLocalAIQuote = (situation: "general" | "capture" | "check" | "event") => {
    const quotes = {
      general: [
        "Not bad, human… but can you survive the next logic wave?",
        "My 8-bit processors are spinning! Counter this if you can!",
        "A bold calculation. Let's see your real potential!",
        "SYSTEM ERROR: Player victory path not found.",
        "Your King looks incredibly fragile today, hero.",
        "A fascinating move! But mine is strictly superior!"
      ],
      capture: [
        "TARGET ACQUIRED AND ELIMINATED! 💥",
        "DEEPSEEK IS ON FIRE! Your assets are being deleted. 🔥",
        "A sacrifice that helps my mechanical conquest!",
        "Minus one component from your operations!"
      ],
      check: [
        "WARNING: King unit under immediate memory error!",
        "RETRO SYSTEM CHECK! Guard your crown!",
        "Retreat or face immediate logical termination!"
      ],
      event: [
        "Atmospheric anomaly activated! Adapt or freeze!",
        "Even nature itself respects my silicon directives!",
        "A cosmic flare hits the field! Protect your coordinates!"
      ]
    };
    const list = quotes[situation] || quotes.general;
    return list[Math.floor(Math.random() * list.length)];
  };

  // Save historical snapshot for UNDO Continue recovery
  const saveUndoState = () => {
    undoHistoryRef.current.push({
      fen: chessRef.current.fen(),
      lastMove: lastMove,
      score: score,
      combo: playerCombo,
      aiCombo: aiCombo,
      survivedEvents: survivedEvents,
      activeEvent: activeEvent,
      eventDuration: eventDuration,
      scorchedSquares: [...scorchedSquares],
      floodedSquares: [...floodedSquares],
      hiddenMines: [...hiddenMines],
      stunnedSquares: { ...stunnedSquares },
      playerTimer: playerTimer,
      aiTimer: aiTimer
    });
    addLog("SAVED MEMORY POINT FOR RECOVERY CONSOLE.");
  };

  // Trigger checkmate calculation and Grade Ranking
  const handleEndCalculations = (playerWon: boolean, reason: string) => {
    setIsGameEnded(true);
    setIsWinner(playerWon);
    setEndReason(reason);
    setActiveClockSpeaker(null); // Stop clocks

    let activeScore = score;
    let checkmateBonus = 0;
    let speedBonus = 0;
    let survivorBonus = 0;

    const { capturedByWhite, capturedByBlack } = getCapturedPieces();

    if (playerWon) {
      retroAudio.playGameOver(true);
      
      // Checkmate Bonus
      checkmateBonus = 2000;
      activeScore += checkmateBonus;

      // Speed Bonus (won in under 20 turns)
      if (turnCount <= 20) {
        speedBonus = 500;
        activeScore += speedBonus;
      }

      // Survivor Bonus (if no player pieces were captured)
      if (capturedByBlack.length === 0) {
        survivorBonus = 1000;
        activeScore += survivorBonus;
      }

      setScore(activeScore);
    } else {
      retroAudio.playGameOver(false);
    }

    // Set statistical scoreboard
    setFinalStatBreakdown({
      scoreBeforeEnd: score,
      finalScore: activeScore,
      capturedCount: capturedByWhite.length,
      maxCombo: maxCombo,
      survivedEvents: survivedEvents,
      playerTimerLeft: timerMode === "infinite" ? 999999 : playerTimer,
      checkmateBonus,
      speedBonus,
      survivorBonus,
      whiteLostCount: capturedByBlack.length
    });

    // Animate Letter Grade cycling (D -> C -> B -> A -> S)
    const targetGrade = activeScore >= 5000 ? "S" :
                      activeScore >= 3000 ? "A" :
                      activeScore >= 1500 ? "B" :
                      activeScore >= 800 ? "C" : "D";

    setCurrentRevealedGrade("D");
    const gradesList = ["D", "C", "B", "A", "S"];
    let idx = 0;
    const interval = setInterval(() => {
      if (gradesList[idx] === targetGrade || idx >= gradesList.length - 1) {
        setCurrentRevealedGrade(targetGrade);
        clearInterval(interval);
      } else {
        idx++;
        setCurrentRevealedGrade(gradesList[idx]);
        if (soundEnabled) {
          retroAudio.playTick(); // Tick on each letter flip!
        }
      }
    }, 450);
  };

  // Trigger dynamic warning and randomly seeds event squares on empty spaces
  const triggerWarningAndLaunchEvent = () => {
    const eventList = ["Lightning Strike", "Blizzard", "Fog of War", "Flood Tiles", "Mine Drop"];
    const chosen = eventList[Math.floor(Math.random() * eventList.length)];
    
    setWarningEvent(chosen);
    setIsWarningActive(true);
    addLog(`ATMOSPHERIC WARNING: ANOMALY DETECTED -> "${chosen.toUpperCase()}"!`);
    
    // Play hazard sound trigger
    retroAudio.playCheck();

    setTimeout(() => {
      setIsWarningActive(false);
      setWarningEvent(null);
      setActiveEvent(chosen);

      // Save previous event survivals and clean old event states
      let extraSurvivalCount = 0;
      if (activeEvent) {
        extraSurvivalCount = 1;
        setSurvivedEvents(prev => prev + 1);
        setScore(prev => prev + 250);
        setEarnedBanner("EVENT SURVIVED BONUS! +250 PTS 🌟");
        setTimeout(() => setEarnedBanner(null), 3500);
      }

      // Reset old states for next seed
      setScorchedSquares([]);
      setFloodedSquares([]);
      
      const filesList = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
      const emptySquares: string[] = [];
      const game = chessRef.current;
      
      for (let r = 1; r <= 8; r++) {
        for (const f of filesList) {
          const sq = `${f}${r}`;
          if (!game.get(sq as any)) {
            emptySquares.push(sq);
          }
        }
      }

      // Shuffle helper
      const shuffleArray = (arr: string[]) => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };

      const shuffled = shuffleArray(emptySquares);

      if (chosen === "Lightning Strike") {
        setEventDuration(2);
        if (shuffled.length > 0) {
          setScorchedSquares([shuffled[0]]);
          addLog(`LIGHTNING IMPACT PREDICTED ON CELL: ${shuffled[0].toUpperCase()}`);
          
          // Steal 30 seconds from active player
          if (activeClockSpeaker === "player") {
            setPlayerTimer(tPrev => Math.max(1, tPrev - 30));
            addLog("LIGHTNING ELECTRO-PULSE DEDUCTS 30 SECONDS FROM PLAYER!");
            if (soundEnabled) {
              retroAudio.playTimerHurt();
            }
            setMinusPointsBanner("LIGHTNING SCORCH PENALTY! -30s PLAYER TIME!");
            setTimeout(() => setMinusPointsBanner(null), 3000);
          } else if (activeClockSpeaker === "ai") {
            setAiTimer(aPrev => Math.max(1, aPrev - 30));
            addLog("LIGHTNING ELECTRO-PULSE DEDUCTS 30 SECONDS FROM DEEPSEEK CORE!");
            if (soundEnabled) {
              retroAudio.playTimerHurt();
            }
          }
        }
      } else if (chosen === "Flood Tiles") {
        setEventDuration(2);
        if (shuffled.length >= 3) {
          const selectedFloods = shuffled.slice(0, 3);
          setFloodedSquares(selectedFloods);
          addLog(`FLOOD INGRESS REPORTED ON SQUARES: ${selectedFloods.map(s => s.toUpperCase()).join(", ")}`);
        }
      } else if (chosen === "Mine Drop") {
        // Mine drops linger until triggered or reset
        setEventDuration(99); 
        if (shuffled.length >= 2) {
          const selectedMines = shuffled.slice(0, 2);
          setHiddenMines(prev => [...prev, ...selectedMines]);
          addLog("WARNING: 2 UNDERGROUND SEISMIC PATTERNS RECOGNIZED IN GRID ZONE!");
        }
      } else if (chosen === "Blizzard") {
        setEventDuration(1);
        addLog("BLIZZARD WARNING: LATERAL TEMPERATURE FALLING! COLUMNS A and H ARE FREEZING!");
      } else if (chosen === "Fog of War") {
        setEventDuration(1);
        addLog("FOG ENVELOPING MAIN CAMERA CHANNELS! SATELLITE BLOCKED FOR 1 TURN.");
      }

    }, 2000);
  };

  // Continue Timer logic
  useEffect(() => {
    let timer: any = null;
    if (isContinueScreen) {
      setContinueTimer(9);
      timer = setInterval(() => {
        setContinueTimer((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsContinueScreen(false);
            handleEndCalculations(false, "CONTINUE WINDOW ELAPSED.");
            return 0;
          }
          retroAudio.playSelect();
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isContinueScreen]);

  // Reset Game Trigger
  // Clocks ticker useEffect countdown
  useEffect(() => {
    let clockInterval: any = null;
    if (!showBriefing && !isGameEnded && !isContinueScreen && activeClockSpeaker && timerMode !== "infinite") {
      clockInterval = setInterval(() => {
        if (activeClockSpeaker === "player") {
          setPlayerTimer(prev => {
            if (prev <= 1) {
              clearInterval(clockInterval);
              handleEndCalculations(false, "DEFENDER EXPIRED! YOU RAN OUT OF TIME! ⏱️");
              return 0;
            }
            if (prev <= 31 && soundEnabled) {
              retroAudio.playTick();
            }
            return prev - 1;
          });
        } else if (activeClockSpeaker === "ai") {
          setAiSecondsThisTurn(sec => {
            const nextSec = sec + 1;
            // Cap AI thinking subtraction in Casual mode
            if (timerMode === "casual" && nextSec > 5) {
              return nextSec;
            }
            // Decrement AI clock
            setAiTimer(aiPrev => {
              if (aiPrev <= 1) {
                clearInterval(clockInterval);
                handleEndCalculations(true, "DEEPSEEK PROCESSOR BURNT OUT! DEALT TIME FAILURE! ⏱️");
                return 0;
              }
              return aiPrev - 1;
            });
            return nextSec;
          });
        }
      }, 1000);
    }
    return () => {
      if (clockInterval) clearInterval(clockInterval);
    };
  }, [showBriefing, isGameEnded, isContinueScreen, activeClockSpeaker, timerMode, soundEnabled]);

  const handleStartGame = (mode: "blitz" | "casual" | "classic" | "infinite") => {
    setTimerMode(mode);
    setBriefingStep(0);
    setShowBriefing(false);
    
    let secs = 600;
    if (mode === "blitz") secs = 180;
    else if (mode === "casual") secs = 600;
    else if (mode === "classic") secs = 900;
    else if (mode === "infinite") secs = 999999;
    
    setPlayerTimer(secs);
    setAiTimer(secs);
    
    if (soundEnabled) {
      retroAudio.playChime();
    }
    setActiveClockSpeaker("player");
    playerTurnStartTimeRef.current = Date.now();
    addLog(`ARCADE MODE ${mode.toUpperCase()} TRIGGERED. FIGHT!`);
  };

  const handleRetryGame = () => {
    chessRef.current = new Chess();
    setBoardFen(chessRef.current.fen());
    setSelectedSquare(null);
    setLegalDestinations([]);
    setLastMove(null);
    setAiWarning(null);
    setIsAiThinking(false);
    
    setScore(0);
    setPlayerCombo(1);
    setMaxCombo(1);
    setTurnCount(0);
    setSurvivedEvents(0);
    setAiCombo(1);
    setIsAiOnFire(false);
    
    setActiveEvent(null);
    setEventDuration(0);
    setScorchedSquares([]);
    setFloodedSquares([]);
    setHiddenMines([]);
    setStunnedSquares({});
    setWarningEvent(null);
    setIsWarningActive(false);
    setHintTokens(3);
    setHintBlink([]);
    setUndoTokens(1);
    setIsContinueScreen(false);
    setIsGameEnded(false);
    setEndReason("");
    undoHistoryRef.current = [];
    setMoveTimes([]);
    setClutchMovesCount(0);
    setSpeedRunMultipliersLeft(0);
    setAiSecondsThisTurn(0);

    let secs = 600;
    if (timerMode === "blitz") secs = 180;
    else if (timerMode === "casual") secs = 600;
    else if (timerMode === "classic") secs = 900;
    else if (timerMode === "infinite") secs = 999999;
    
    setPlayerTimer(secs);
    setAiTimer(secs);
    
    if (soundEnabled) {
      retroAudio.playChime();
    }
    setActiveClockSpeaker("player");
    playerTurnStartTimeRef.current = Date.now();
    setAnnouncement("NEW ROUND BEGUN! YOUR CHANCE TO FIGHT!");
    addLog("--- MAIN CABINET RELOADED ---");
  };

  const handleNewGame = () => {
    chessRef.current = new Chess();
    setBoardFen(chessRef.current.fen());
    setSelectedSquare(null);
    setLegalDestinations([]);
    setLastMove(null);
    setAiWarning(null);
    setIsAiThinking(false);
    
    setScore(0);
    setPlayerCombo(1);
    setMaxCombo(1);
    setTurnCount(0);
    setSurvivedEvents(0);
    setAiCombo(1);
    setIsAiOnFire(false);
    
    setActiveEvent(null);
    setEventDuration(0);
    setScorchedSquares([]);
    setFloodedSquares([]);
    setHiddenMines([]);
    setStunnedSquares({});
    setWarningEvent(null);
    setIsWarningActive(false);
    setHintTokens(3);
    setHintBlink([]);
    setUndoTokens(1);
    setIsContinueScreen(false);
    setIsGameEnded(false);
    setEndReason("");
    undoHistoryRef.current = [];
    setMoveTimes([]);
    setClutchMovesCount(0);
    setSpeedRunMultipliersLeft(0);
    setAiSecondsThisTurn(0);

    setShowBriefing(true);
    setBriefingStep(0);
    setActiveClockSpeaker(null);
    setAnnouncement("NEW CHALLENGE INITIATED! CHOOSE YOUR RETRO CLOCK.");
    addLog("--- BATTLE STATION INSTRUCT REVOLVING ---");
  };

  // Perform AI calculation
  const triggerAiTurn = async () => {
    setIsAiThinking(true);
    setAnnouncement("AI SEARCH PROTOCOLS RUNNING...");
    setAiWarning(null);

    const fState = chessRef.current.fen();
    const historyList = chessRef.current.history({ verbose: true });
    const movesStr = historyList.map(h => h.san).join(" ");
    
    addLog(`INITIATING AI MOVE REQUEST. ENGINE: ${engineChoice.toUpperCase()}`);

    if (engineChoice === "local_smart") {
      // Small artificial timeout to simulate old game processing speed! Very nostalgic.
      setTimeout(() => {
        try {
          const aiMove = getBestMoveLocal(fState, 3);
          if (aiMove) {
            applyAiMove(aiMove, "Retro Smart Engine");
          } else {
            fallbackRandomMove("No valid strategic path computed.");
          }
        } catch (e) {
          fallbackRandomMove("Local logic exception encountered.");
        }
      }, 700);
      return;
    }

    // LM Studio AI request flow
    try {
      addLog(`FETCHING DISPATCH TO LM STUDIO @ ${lmStudioUrl}`);
      
      const payload = {
        model: lmStudioModel || "deepseek-coder",
        messages: [
          {
            role: "system",
            content: "You are a casual DeepSeek retro arcade opponent playing chess against a human beginner. Play at roughly 65% strength. You should occasionally make interesting casual tactical moves. Generate a witty ONE-LINE retro arcade quote (trash talk or encouragement under 15 words) based on the board, your move, or active hazards. Respond ONLY with a single JSON object matching this schema: { \"move\": \"e7e5\", \"message\": \"Your short 8-bit quote here\" }."
          },
          {
            role: "user",
            content: `Board state (FEN): ${fState}\nActive Hazard Event: ${activeEvent || "None"}\nPlayer Score: ${score}\n\nMake your casual move and select a witty remark, returning in the exact JSON schema.`
          }
        ],
        temperature: 0.6,
        response_format: { type: "json_object" }
      };

      addLog(`PAYLOAD CONSOLE SENDING FEN: ${fState.substring(0, 30)}...`);

      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 6000); // 6 Sec timeout to prevent freeze

      const res = await fetch(`${lmStudioUrl}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(id);

      if (!res.ok) {
        throw new Error(`LM Studio server error: HTTP ${res.status}`);
      }

      const data = await res.json();
      const rawText = data.choices?.[0]?.message?.content || "";
      addLog(`RAW RESPONSE FROM DEEPSEEK: "${rawText.trim()}"`);

      // Parse JSON from output
      let matchedMove = "";
      let matchedQuote = "";
      try {
        const parsed = JSON.parse(rawText);
        matchedMove = parsed.move || "";
        matchedQuote = parsed.message || "";
      } catch (e) {
        // Fallback robust regex parsing for raw text outputs if JSON format failed
        const jsonMatch = rawText.match(/"move"\s*:\s*"([^"]+)"/);
        if (jsonMatch && jsonMatch[1]) {
          matchedMove = jsonMatch[1];
        } else {
          // Look for any 3-5 char string resembling UCI or SAN
          const wordMatch = rawText.match(/[a-h][1-8][a-h][1-8]|[O-O-O|O-O]|[Nkqrbp]?[a-h]?[1-8]?x?[a-h][1-8]=?[QRNB]?/i);
          if (wordMatch) {
            matchedMove = wordMatch[0];
          }
        }
      }

      const cleanedMoveName = matchedMove.trim();
      addLog(`PARSED MOVEMENT INTENT: "${cleanedMoveName}"`);

      if (!cleanedMoveName) {
        throw new Error("No parseable chess move detected in DeepSeek response.");
      }

      const applied = applyAiMove(cleanedMoveName, "DeepSeek AI [LM Studio]", matchedQuote);
      if (!applied) {
        // Retry once or trigger fallback
        addLog(`WARNING: MOVE "${cleanedMoveName}" IS ILLEGAL OR SYNTAX UNRECOGNIZED.`);
        handleAiErrorAndFallback(`DeepSeek intended "${cleanedMoveName}", but it is invalid.`);
      }

    } catch (err: any) {
      addLog(`ERROR COMMUNICATING WITH DEEPSEEK AI: ${err.message || err}`);
      handleAiErrorAndFallback(
        `LM Studio connection failed or timed out. Be sure LM Studio is running on ${lmStudioUrl} and the model is loaded.`
      );
    }
  };

  // Common handler to check if a piece stepped on a landmine after moving
  const checkMineCollision = (to: string, pieceColor: string, pieceType: string) => {
    if (hiddenMines.includes(to)) {
      // BOOM!
      retroAudio.playCapture();
      setCaptureExplosions(prev => [
        ...prev,
        {
          square: to,
          pieceType,
          pieceColor: pieceColor as "w" | "b",
          startTime: Date.now()
        }
      ]);
      chessRef.current.remove(to as any);
      setBoardFen(chessRef.current.fen());
      setHiddenMines(prev => prev.filter(m => m !== to));
      
      addLog(`[BOOM] MINE DETECTED! ANNIHILATION OF PIECE AT ${to.toUpperCase()}!`);
      
      // King check for instant catastrophic termination!
      if (pieceType.toLowerCase() === 'k') {
        if (pieceColor === 'w') {
          handleEndCalculations(false, "SATELLITE DISASTER: YOUR KING STEPPED ON A MINE! 💣");
        } else {
          handleEndCalculations(true, "VICTORY! DEEPSEEK'S KING COINCIDED WITH AIR-DROPPED MINE SHIELD! 💥");
        }
        return true;
      }

      if (pieceColor === 'w') {
        const penalty = 500;
        setScore(prev => Math.max(0, prev - penalty));
        setMinusPointsBanner(`MINE EXPLOSION! PLAYER LOST ${pieceType.toUpperCase()}! -${penalty} PTS 💣`);
        setTimeout(() => setMinusPointsBanner(null), 3000);
      } else {
        const bonus = 400;
        setScore(prev => prev + bonus);
        setEarnedBanner(`KABOOM! DEEPSEEK UNIT HIT A MINE! +${bonus} PTS 💣`);
        setTimeout(() => setEarnedBanner(null), 3000);
      }
      return true;
    }
    return false;
  };

  // Convert a move representation (such as "e7e5" or "Nf3") and apply it to chess.js
  const applyAiMove = (moveName: string, sourceName: string, matchedQuote?: string): boolean => {
    const game = chessRef.current;
    
    // 1. Try to parse as LAN/UCI move format (e.g. "e7e5")
    if (moveName.length >= 4) {
      const from = moveName.substring(0, 2).toLowerCase();
      const to = moveName.substring(2, 4).toLowerCase();
      const promo = moveName.length === 5 ? moveName.charAt(4).toLowerCase() : 'q';
      
      // Let's check if this LAN matches a legal move
      const legalMoves = game.moves({ verbose: true });
      const foundUci = legalMoves.find(m => m.from === from && m.to === to);
      if (foundUci) {
        const applied = game.move({ from, to, promotion: promo });
        if (applied) {
          triggerMoveStateAndSound(applied, from, to, sourceName, matchedQuote);
          return true;
        }
      }
    }

    // 2. Try applying as SAN (e.g. "Nf3", "exd5", "O-O")
    try {
      const applied = game.move(moveName);
      if (applied) {
        triggerMoveStateAndSound(applied, applied.from, applied.to, sourceName, matchedQuote);
        return true;
      }
    } catch (_) {}

    // 3. Try lowercase matching on SAN
    try {
      const applied = game.move(moveName.toLowerCase());
      if (applied) {
        triggerMoveStateAndSound(applied, applied.from, applied.to, sourceName, matchedQuote);
        return true;
      }
    } catch (_) {}

    return false;
  };

  // Trigger state updates and SFX once move succeeds
  const triggerMoveStateAndSound = (moveObj: any, from: string, to: string, sourceName: string, matchedQuote?: string) => {
    const game = chessRef.current;
    setBoardFen(game.fen());
    if (moveObj.captured) {
      setCaptureExplosions(prev => [
        ...prev,
        {
          square: to,
          pieceType: moveObj.captured,
          pieceColor: moveObj.color === "w" ? "b" : "w", // opposite of moving piece
          startTime: Date.now()
        }
      ]);
    }
    setLastMove({ from, to });
    setIsAiThinking(false);

    // Play retro sounds
    if (game.isCheck() || game.isCheckmate()) {
      retroAudio.playCheck();
    } else if (moveObj.captured) {
      retroAudio.playCapture();
    } else {
      retroAudio.playMove();
    }

    addLog(`MOVE CONFIRMED: ${moveObj.san} by ${sourceName}`);

    // Check if AI captured Player's Queen/Rook to issue Blunder Penalty
    if (moveObj.captured && (moveObj.captured === 'q' || moveObj.captured === 'r')) {
      setScore(prev => Math.max(0, prev - 200));
      setMinusPointsBanner(`OOPS! QUANTUM ASSET LOST! -200 PTS 💀`);
      setTimeout(() => setMinusPointsBanner(null), 3000);
      retroAudio.playCheck();
    }

    // Check AI captures for firing combo banner
    if (moveObj.captured) {
      const nextAiCombo = aiCombo + 1;
      setAiCombo(nextAiCombo);
      if (nextAiCombo > 1) {
        setIsAiOnFire(true);
      }
    } else {
      setAiCombo(1);
      setIsAiOnFire(false);
    }

    // Handle scorch, flood, mine landing reactions for AI pieces
    const landedPiece = game.get(to as any);
    if (landedPiece) {
      const blewUp = checkMineCollision(to, landedPiece.color, landedPiece.type);
      if (!blewUp) {
        if (scorchedSquares.includes(to)) {
          setStunnedSquares(prev => ({ ...prev, [to]: 2 }));
          addLog(`[HAZARD] DEEPSEEK UNIT STUNNED BY LANDING ON LIGHTNING RESIDUE AT ${to.toUpperCase()}!`);
        } else if (floodedSquares.includes(to) && landedPiece.type !== 'n') {
          setStunnedSquares(prev => ({ ...prev, [to]: 2 }));
          addLog(`[HAZARD] DEEPSEEK UNIT SINKING IN THE FLOOD ZONE AT ${to.toUpperCase()}!`);
        }
      }
    }

    // Event countdown logic at turn cycle completion (after AI finishes its round)
    if (activeEvent && eventDuration > 0 && activeEvent !== "Mine Drop") {
      const nextDur = eventDuration - 1;
      setEventDuration(nextDur);
      if (nextDur === 0) {
        addLog(`ATMOSPHERIC COOLDOWN MET: "${activeEvent.toUpperCase()}" DISSIPATING.`);
        setActiveEvent(null);
        
        // Award Event Survival Bonus
        setSurvivedEvents(prev => prev + 1);
        setScore(prev => prev + 250);
        setEarnedBanner("EVENT SURVIVED BONUS! +250 PTS 🌟");
        setTimeout(() => setEarnedBanner(null), 3500);
      }
    }

    // Check tournament checkmate
    if (game.isCheckmate() || game.isDraw() || game.isGameOver()) {
      const isPlayerWinner = (game.turn() === 'b'); // game.turn() returns the active side (b means White moved, creating mate!)
      handleEndCalculations(isPlayerWinner, isPlayerWinner ? "YOU DELIVERED CHECKMATE! CHESS CHAMPION LEVEL REACHED!" : "DEEPSEEK DELIVERED CHECKMATE! MACHINE CONQUEURED THE BOARD.");
    } else {
      // Normal dialog update with AI trash talk quote
      const quoteText = matchedQuote || getRandomLocalAIQuote(
        game.isCheck() ? "check" :
        moveObj.captured ? "capture" :
        activeEvent ? "event" : "general"
      );
      setAnnouncement(quoteText);

      // Trigger automatic warning for the next event if turn count reaches multiples of 5
      const nextTurn = turnCount + 1;
      setTurnCount(nextTurn);
      if (nextTurn > 0 && nextTurn % 5 === 0) {
        triggerWarningAndLaunchEvent();
      }

      // Swap clock back to player!
      setActiveClockSpeaker("player");
      playerTurnStartTimeRef.current = Date.now();
    }
  };

  // Error recovery: Switch to our offline smart engine evaluation fallback automatically so gameplay is preserved
  const handleAiErrorAndFallback = (reason: string) => {
    setAiWarning(reason);
    setTimeout(() => {
      addLog("SYSTEM EXECUTING LOCAL MINI-MAX ENHANCED OVERRIDE...");
      const fState = chessRef.current.fen();
      try {
        const localMove = getBestMoveLocal(fState, 3);
        if (localMove) {
          applyAiMove(localMove, "Heuristic Overlord Fallback");
        } else {
          fallbackRandomMove("No valid local paths found.");
        }
      } catch (err) {
        fallbackRandomMove("Local logic failure.");
      }
    }, 1200);
  };

  // Ultimate fallback to secure game continuity
  const fallbackRandomMove = (debugReason: string) => {
    const game = chessRef.current;
    const legalMoves = game.moves({ verbose: true });
    
    if (legalMoves.length > 0) {
      const randomMove = legalMoves[Math.floor(Math.random() * legalMoves.length)];
      game.move({ from: randomMove.from, to: randomMove.to, promotion: randomMove.promotion || undefined });
      setBoardFen(game.fen());
      setLastMove({ from: randomMove.from, to: randomMove.to });
      setIsAiThinking(false);
      retroAudio.playMove();
      addLog(`CRITICAL FALLBACK TO RANDOM MOVE: ${randomMove.san}. Reason: ${debugReason}`);
      
      const landed = game.get(randomMove.to as any);
      if (landed) {
        checkMineCollision(randomMove.to, landed.color, landed.type);
      }

      if (game.isGameOver()) {
        const isPlayerWinner = (game.turn() === 'b');
        handleEndCalculations(isPlayerWinner, "GAME OVER IN SECURE FALLBACK.");
      } else {
        setAnnouncement("CONTINUE PLAYING! LOCAL OVERRIDE APPLIED.");
        setActiveClockSpeaker("player");
        playerTurnStartTimeRef.current = Date.now();
      }
    } else {
      setIsAiThinking(false);
      addLog("GAME OVER: TERMINATED IN FALLBACK DISPATCH STATE.");
      handleEndCalculations(false, "TERMINATED STATE.");
    }
  };

  // Refresh status prompt based on game situation
  const updateAnnouncementAfterMove = () => {
    const game = chessRef.current;
    if (game.isCheckmate()) {
      setAnnouncement("CHECKMATE! THE DIGITAL UNIVERSE SHATTERS!");
      retroAudio.playGameOver(game.turn() === 'b'); // If turn is Black (human White won), trigger victory tune!
    } else if (game.isDraw()) {
      setAnnouncement("DRAW STATE LOADED (STALEMATE / REPETITION)");
      retroAudio.playGameOver(false);
    } else if (game.isCheck()) {
      setAnnouncement("WARNING: YOUR KING IS UNDER ACTIVE MEMORY CORRUPTION (CHECK)");
    } else {
      setAnnouncement(game.turn() === 'w' ? "YOUR TURN (PLAY WHITE PIECES)" : "AI COMPUTING OPTIONS...");
    }
  };

  // Keyboard/click-to-move square selection logic for White
  const handleSquareClick = (squareKey: string) => {
    if (isAiThinking || chessRef.current.isGameOver() || isContinueScreen || isGameEnded) return;
    if (chessRef.current.turn() !== 'w') return;

    // Check Blizzard state
    if (activeEvent === "Blizzard" && (squareKey.startsWith("a") || squareKey.startsWith("h"))) {
      setAnnouncement("OUTER FILES FROZEN! PIECES ON COLUMNS A & H ARE FROZEN! ❄️");
      retroAudio.playSelect();
      return;
    }

    // Check stunned state
    if (stunnedSquares[squareKey] > 0) {
      setAnnouncement(`THIS PIECE IS ELECTROCUTED/STUNNED FOR ${stunnedSquares[squareKey]} MORE CYCLE(S)! ⚡`);
      retroAudio.playSelect();
      return;
    }

    const game = chessRef.current;
    const piece = game.get(squareKey as any);

    // If a square is already selected, try to play the move
    if (selectedSquare) {
      if (selectedSquare === squareKey) {
        // Deselect
        setSelectedSquare(null);
        setLegalDestinations([]);
        retroAudio.playSelect();
        return;
      }

      // Check if clicked square is legal destination for the chosen piece
      const isLegal = legalDestinations.includes(squareKey);
      if (isLegal) {
        // Execute move
        try {
          // Save state BEFORE making player move so they can UNDO beautifully!
          saveUndoState();

          const targetPieceBefore = game.get(squareKey as any);

          const appliedMove = game.move({
            from: selectedSquare,
            to: squareKey,
            promotion: "q" // Auto queen on reach
          });

          if (appliedMove) {
            setBoardFen(game.fen());
            if (appliedMove.captured) {
              setCaptureExplosions(prev => [
                ...prev,
                {
                  square: squareKey,
                  pieceType: appliedMove.captured,
                  pieceColor: appliedMove.color === "w" ? "b" : "w", // opposite of player color
                  startTime: Date.now()
                }
              ]);
            }
            setLastMove({ from: selectedSquare, to: squareKey });
            setSelectedSquare(null);
            setLegalDestinations([]);

            // Trigger Move Audio
            if (game.isCheck()) {
              retroAudio.playCheck();
            } else if (appliedMove.captured) {
              retroAudio.playCapture();
            } else {
              retroAudio.playMove();
            }

            addLog(`PLAYER COMPLETED: ${appliedMove.san}`);

            // Keep track of average move time for Speed Run determination
            const elapsed = (Date.now() - playerTurnStartTimeRef.current) / 1000;
            const updatedTimes = [...moveTimes, elapsed];
            if (updatedTimes.length > 5) {
              updatedTimes.shift();
            }
            setMoveTimes(updatedTimes);

            let hasSpeedRunAwardedThisMove = false;
            if (updatedTimes.length === 5) {
              const movingAvg = updatedTimes.reduce((s, x) => s + x, 0) / 5;
              if (movingAvg < 5 && speedRunMultipliersLeft === 0) {
                setSpeedRunMultipliersLeft(3);
                hasSpeedRunAwardedThisMove = true;
                setEarnedBanner("🚀 SPEED RUN! AVERAGE TIME UNDER 5.0s: NEXT 3 CAPTURES x1.5! 🚀");
                addLog(`PRO-VELOCITY REGISTERED: ELAPSED MOVING AVG: ${movingAvg.toFixed(1)}s! SPEED RUN ENGAGED.`);
              }
            }

            // Scoring Calculation
            if (appliedMove.captured) {
              const baseReward = getCapturePoints(appliedMove.captured);
              const comboMultiplier = playerCombo;
              let pointsEarned = baseReward * comboMultiplier;

              // Speed Run Multiplier applies 1.5x points
              if (speedRunMultipliersLeft > 0 && !hasSpeedRunAwardedThisMove) {
                pointsEarned = Math.round(pointsEarned * 1.5);
                setSpeedRunMultipliersLeft(prev => Math.max(0, prev - 1));
              }

              setScore(prev => prev + pointsEarned);
              
              setComboBanner(`COMBO x${comboMultiplier}! PERFECT CAPTURE! +${pointsEarned} PTS! ${speedRunMultipliersLeft > 0 ? "🚀 SPEED!" : "🔥"}`);
              setTimeout(() => setComboBanner(null), 3000);

              const nextCombo = playerCombo + 1;
              setPlayerCombo(nextCombo);
              if (nextCombo > maxCombo) {
                setMaxCombo(nextCombo);
              }
            } else {
              setPlayerCombo(1);
            }

            // Check Clutch Bonus (move with <10 seconds remaining on player clock)
            if (timerMode !== "infinite" && playerTimer < 10) {
              setScore(prev => prev + 150);
              setClutchMovesCount(prev => prev + 1);
              setEarnedBanner("⚡ CLUTCH PLAY! UNMATCHED QUICK PRESSURE! +150 PTS ⚡");
              setTimeout(() => setEarnedBanner(null), 3500);
              if (soundEnabled) {
                retroAudio.playCheck(); // plays alert sound
              }
            }

            // Handle landing on Mine, Scorched, or Flooded grid
            const pieceType = appliedMove.piece;
            const blewUp = checkMineCollision(squareKey, 'w', pieceType);
            if (!blewUp) {
              if (scorchedSquares.includes(squareKey)) {
                setStunnedSquares(prev => ({ ...prev, [squareKey]: 2 }));
                addLog(`[HAZARD] PLAYER PIECE ELECTROCUTED AND STUNNED AT ${squareKey.toUpperCase()}!`);
                retroAudio.playCheck();
              } else if (floodedSquares.includes(squareKey) && pieceType !== 'n') {
                setStunnedSquares(prev => ({ ...prev, [squareKey]: 2 }));
                addLog(`[HAZARD] PLAYER PIECE SINKING AND STUNNED IN FLOOD ZONE AT ${squareKey.toUpperCase()}!`);
                retroAudio.playCheck();
              }
            }

            // Decrement active participant stuns
            setStunnedSquares(prev => {
              const updated = { ...prev };
              for (const k in updated) {
                if (updated[k] > 0) {
                  updated[k] = updated[k] - 1;
                }
              }
              return updated;
            });

            // Swap active clock speaker to computer
            setActiveClockSpeaker("ai");
            setAiSecondsThisTurn(0);

            // Check if game end after player's move
            if (game.isGameOver()) {
              const isPlayerWinner = (game.turn() === 'b');
              handleEndCalculations(isPlayerWinner, isPlayerWinner ? "CHECKMATE! THE DIGITAL UNIVERSE SHATTERS!" : "DEEPSEEK DELIVERED CHECKMATE!");
            } else {
              // Initiate AI Turn
              triggerAiTurn();
            }
          }
        } catch (err) {
          addLog("INVALID USER MOVE CHANNELS DETECTED.");
          setSelectedSquare(null);
          setLegalDestinations([]);
        }
      } else {
        // If clicked another white piece, select that instead!
        if (piece && piece.color === 'w') {
          selectWhitePiece(squareKey);
        } else {
          // Deselect
          setSelectedSquare(null);
          setLegalDestinations([]);
        }
      }
    } else {
      // If no selection yet, click on ours to select it
      if (piece && piece.color === 'w') {
        selectWhitePiece(squareKey);
      }
    }
  };

  const selectWhitePiece = (squareKey: string) => {
    const game = chessRef.current;
    
    // Validate Blizzard frozen selections
    if (activeEvent === "Blizzard" && (squareKey.startsWith("a") || squareKey.startsWith("h"))) {
      setAnnouncement("OUTER COLS FROZEN! CANNOT SELECT FROZEN PIECES! ❄️");
      retroAudio.playSelect();
      return;
    }

    // Validate stunned selections
    if (stunnedSquares[squareKey] > 0) {
      setAnnouncement(`SYSTEM CHECK: COMPONENT STUNNED FOR ${stunnedSquares[squareKey]} CYCLES! ⚡`);
      retroAudio.playSelect();
      return;
    }

    const movesOnSquare = game.moves({ square: squareKey as any, verbose: true });
    setSelectedSquare(squareKey);
    setLegalDestinations(movesOnSquare.map(m => m.to));
    retroAudio.playSelect();
  };

  // Trigger one-game-only Undo paradox roll-back
  const handleTriggerUndo = () => {
    if (undoTokens <= 0) {
      addLog("CHRONOS UNDO CAPACITY EXHAUSTED.");
      return;
    }
    if (undoHistoryRef.current.length === 0) {
      addLog("NO PRIOR RECORD TO RESTORE.");
      return;
    }

    const snap = undoHistoryRef.current.pop();
    if (snap) {
      chessRef.current = new Chess(snap.fen);
      setBoardFen(snap.fen);
      setLastMove(snap.lastMove);
      
      // Undo costs 500 pts!
      const nextScore = Math.max(0, snap.score - 500);
      setScore(nextScore);
      setPlayerCombo(snap.combo);
      setAiCombo(snap.aiCombo);
      setSurvivedEvents(snap.survivedEvents);
      setActiveEvent(snap.activeEvent);
      setEventDuration(snap.eventDuration);
      setScorchedSquares(snap.scorchedSquares);
      setFloodedSquares(snap.floodedSquares);
      setHiddenMines(snap.hiddenMines);
      setStunnedSquares(snap.stunnedSquares);
      
      // Undo costs 30 seconds!
      if (timerMode !== "infinite") {
        setPlayerTimer(Math.max(1, snap.playerTimer - 30));
        setAiTimer(snap.aiTimer);
      }
      
      setUndoTokens(prev => prev - 1);
      setIsContinueScreen(false);
      setIsGameEnded(false);
      setAnnouncement("PARADOX TRIPPED! SYSTEM RESTORE COMPLETE.");
      addLog("SYSTEM MEMORY RESET 1 TURN BACKWARD. COSTS -30s CLOCK / -500 PTS.");
      if (soundEnabled) {
        retroAudio.playSelect();
      }
    }
  };

  // Get Hint calculation using our minimax solver to blink the tiles
  const handleApplyHint = () => {
    if (hintTokens <= 0) {
      addLog("NO DIRECTIVES REMAIN IN INTEGRITY BUFFER.");
      return;
    }
    const bestMove = getBestMoveLocal(chessRef.current.fen(), 3);
    if (bestMove && bestMove.length >= 4) {
      const from = bestMove.substring(0, 2);
      const to = bestMove.substring(2, 4);
      setHintBlink([from, to]);
      setHintTokens(prev => prev - 1);
      addLog(`CHAMPION HINT SECURED: HIGHLIGHTED CELLS ON BOARD`);
      
      // Hint costs 15 seconds!
      if (timerMode !== "infinite") {
        setPlayerTimer(prev => Math.max(1, prev - 15));
        addLog("HINT DECREMENT PENALTY: SECURED FOR 15s OF CLOCK TIME.");
      }
      
      if (soundEnabled) {
        retroAudio.playSelect();
      }
      setTimeout(() => setHintBlink([]), 4000);
    } else {
      addLog("UNABLE TO CALCULATE A WINNING STRATEGY; DEFEND YOUR KING.");
    }
  };

  // Highlight checked King's position
  const getCheckedKingSquare = (): string | null => {
    const game = chessRef.current;
    if (!game.isCheck()) return null;
    const turn = game.turn();
    const board = game.board();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === 'k' && piece.color === turn) {
          const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
          return `${files[c]}${8 - r}`;
        }
      }
    }
    return null;
  };

  const checkedKingSquare = getCheckedKingSquare();

  // Rendering board rows from 8 down to 1, and columns a to h
  const ranks = [8, 7, 6, 5, 4, 3, 2, 1];
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  // Formatted algebraic move list history (e.g. "1. e4 e5", "2. Nf3 Nc6")
  const getAlgebraicMovePairs = () => {
    const history = chessRef.current.history();
    const pairs: { w: string; b?: string }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        w: history[i],
        b: history[i + 1] || ""
      });
    }
    return pairs;
  };

  const formatTime = (seconds: number): string => {
    if (seconds <= 0) return "00:00";
    if (seconds >= 999999) return "99:99";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const movePairs = getAlgebraicMovePairs();

  return (
    <div className={`min-h-screen ${THEMES[currentTheme].appBg} text-[#ffffff] font-mono p-4 md:p-6 lg:p-10 flex flex-col items-center justify-start retro-crt-screen selection:bg-yellow-400 selection:text-black border-[12px] border-[#1e1e1e]`}>
      {/* Top Retro Panel Header */}
      <header className="w-full max-w-6xl flex flex-col gap-4 mb-6 border-b-4 border-[#333] pb-4">
        <div className="flex items-center justify-between flex-col md:flex-row gap-4">
          {/* Title & Brand */}
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-[#e74c3c] flex items-center justify-center text-white font-bold border-4 border-white shrink-0 shadow-[2px_2px_0px_#1e1e1e]">
              <span className="text-xl font-press-start">👾</span>
            </div>
            <div className="flex flex-col text-left">
              <h1 className="text-xl md:text-2xl font-bold tracking-tighter leading-none uppercase font-press-start text-white" id="game-title">
                Chess vs DeepSeek
              </h1>
              <p className="text-[10px] text-[#00FF41] opacity-90 uppercase tracking-widest mt-1 font-mono flex items-center gap-2">
                RETRO-ARCADE BRAWLER EDITION <span className="bg-red-600 text-white px-1 text-[8px] animate-pulse">ARCADE</span>
              </p>
            </div>
          </div>

          {/* AI On Fire Indicator Banner */}
          {isAiOnFire && (
            <div className="bg-gradient-to-r from-red-600 via-orange-500 to-red-600 text-white font-bold px-4 py-1 border-2 border-white text-xs animate-bounce font-press-start flex items-center gap-2 shadow-[4px_4px_0px_rgba(231,76,60,1)]">
              <Flame className="w-4 h-4 animate-pulse" />
              <span>DEEPSEEK IS ON FIRE! 🔥</span>
            </div>
          )}

          {/* Global Action Tools */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-[#888] uppercase tracking-wide">LM Studio API</span>
              <span className="text-xs text-[#00FF41] font-mono font-bold flex items-center gap-1.5 cursor-pointer" id="lms-status-badge" onClick={() => setIsConfigExpanded(!isConfigExpanded)}>
                <span className="w-2 h-2 bg-[#00FF41] rounded-full status-pulse"></span>
                {engineChoice === "local_smart" ? "● LOCAL ACTIVE" : isLMSConnected ? "● CONNECTED:1234" : "● OFFLINE"}
              </span>
            </div>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 border-2 border-white active:translate-y-0.5 shadow-[2px_2px_0px_rgba(255,255,255,1)] hover:shadow-none hover:translate-x-0.5 hover:translate-y-0.5 ${
                soundEnabled ? "bg-[#00FF41] text-black border-black" : "bg-[#111] text-stone-500 border-neutral-700"
              }`}
              title="Toggle Sound FX"
              id="sound-toggle-btn"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* New Game Button */}
            <button
              onClick={handleNewGame}
              className="bg-white text-black px-4 py-2 text-xs font-bold uppercase border-b-4 border-r-4 border-gray-400 active:border-0 active:translate-y-1 active:translate-x-1 hover:bg-[#00FF41] font-mono"
              id="btn-restart"
            >
              RESET GAME
            </button>
          </div>
        </div>

        {/* Live Arcade HUD scoreboard */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-[#111] p-3 border-2 border-[#333] shadow-[4px_4px_0px_#1e1e1e]">
          
          {/* LED 1: Total score */}
          <div className="flex flex-col justify-center items-center p-2 bg-neutral-950 border border-stone-800 relative overflow-hidden group">
            <span className="text-[9px] text-[#888] uppercase tracking-widest font-mono">PLAYER SCORE</span>
            <div className="text-lg md:text-xl font-bold font-mono tracking-wider text-[#00FF41] mt-1 drop-shadow-[0_0_8px_#00FF41]">
              {score.toLocaleString()} PTS
            </div>
            {comboBanner && (
              <span className="absolute bottom-0 text-[8px] text-yellow-300 font-bold bg-[#111] px-1 z-10 animate-bounce">{comboBanner}</span>
            )}
          </div>

          {/* LED 2: Combo ratio */}
          <div className="flex flex-col justify-center items-center p-2 bg-neutral-950 border border-stone-800">
            <span className="text-[9px] text-[#888] uppercase tracking-widest font-mono">COMBO STATUS</span>
            <div className="text-lg md:text-xl font-bold font-mono text-yellow-400 mt-1 flex items-center gap-1">
              x{playerCombo} <Flame className="w-4 h-4 animate-pulse text-orange-500" />
            </div>
          </div>

          {/* LED 3: Active Event label */}
          <div className="flex flex-col justify-center items-center p-2 bg-neutral-950 border border-stone-800 text-center relative">
            <span className="text-[9px] text-[#888] uppercase tracking-widest font-mono">ACTIVE EVENT</span>
            <div className={`text-xs font-bold mt-1.5 uppercase ${activeEvent ? "text-amber-400 animate-pulse" : "text-stone-600"}`}>
              {activeEvent ? `${activeEvent} (${eventDuration})` : "UNSETAL / NONE"}
            </div>
          </div>

          {/* LED 4: Shielded Event survivals */}
          <div className="flex flex-col justify-center items-center p-2 bg-neutral-950 border border-stone-800">
            <span className="text-[9px] text-[#888] uppercase tracking-widest font-mono">EVENTS BEATEN</span>
            <div className="text-lg md:text-xl font-bold font-mono text-cyan-400 mt-1 flex items-center gap-1">
              {survivedEvents} <Shield className="w-4 h-4 text-cyan-400" />
            </div>
          </div>

          {/* LED 5: Current turn count */}
          <div className="flex flex-col justify-center items-center p-2 bg-neutral-950 border border-stone-800 col-span-2 md:col-span-1">
            <span className="text-[9px] text-[#888] uppercase tracking-widest font-mono">LEVEL TURNS</span>
            <div className="text-lg md:text-xl font-bold font-mono text-white mt-1">
              CYCLE #{turnCount}
            </div>
          </div>

        </div>
      </header>

      {/* Tactile System Skin Switcher Panel */}
      <div className="w-full max-w-6xl mb-6 bg-[#111] p-3 border-4 border-[#333] shadow-[4px_4px_0px_rgba(0,0,0,0.5)] flex flex-col sm:flex-row items-center justify-between gap-4 font-mono select-none">
        <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
          <span className="p-1 px-2 bg-red-600 text-white font-bold text-[9px] uppercase tracking-widest animate-pulse font-press-start">
            skin select
          </span>
          <div className="flex flex-col text-left">
            <span className="text-[10px] font-press-start text-stone-400 uppercase tracking-widest select-none">CABINET SKIN:</span>
            <span className="text-xs font-press-start font-bold uppercase animate-pulse" style={{ color: THEMES[currentTheme].accent }}>
              {THEMES[currentTheme].name}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full">
          {Object.entries(THEMES).map(([key, value]) => {
            const isSelected = currentTheme === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setCurrentTheme(key as any);
                  retroAudio.playMove();
                  addLog(`COSMETIC SYSTEM SKIN SHIFTED TO: ${value.name.toUpperCase()}`);
                }}
                className="p-2 px-3 border-2 text-[9px] font-press-start transition-all relative active:translate-y-0.5 hover:scale-105 cursor-pointer"
                style={{
                  backgroundColor: isSelected ? value.accent : "#222",
                  color: isSelected ? "#000" : "#bbb",
                  borderColor: isSelected ? "#fff" : "#444",
                  boxShadow: isSelected ? `0 0 10px ${value.accent}55` : "none"
                }}
                title={value.desc}
              >
                {value.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Promo Head-to-Head Cabinet Clock bar */}
      <div className="w-full max-w-6xl grid grid-cols-2 gap-4 mb-6">
        {/* Left: Player countdown clock */}
        <div 
          className={`p-3 border-4 text-center transition-all duration-300 relative ${activeClockSpeaker === "player" ? "" : "bg-neutral-950 border-stone-800 opacity-60"}`}
          style={activeClockSpeaker === "player" ? {
            backgroundColor: `${THEMES[currentTheme].accent}15`,
            borderColor: THEMES[currentTheme].accent,
            boxShadow: `0 0 12px ${THEMES[currentTheme].accent}35`
          } : {}}
        >
          <span className="block text-[8px] font-mono text-[#888] uppercase tracking-widest mb-1">DEFENDER COMPUTER [WHITE]</span>
          <div 
            className={`text-2xl md:text-3xl font-mono font-bold tracking-widest ${playerTimer <= 30 && timerMode !== "infinite" ? "text-red-500 animate-pulse" : ""}`}
            style={{ color: playerTimer <= 30 && timerMode !== "infinite" ? "#ef4444" : THEMES[currentTheme].accent }}
          >
            {timerMode === "infinite" ? "∞ INFINITE" : formatTime(playerTimer)}
          </div>
          <div className="text-[9px] font-mono flex items-center justify-center gap-1 mt-1" style={{ color: THEMES[currentTheme].accent }}>
            {activeClockSpeaker === "player" ? (
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: THEMES[currentTheme].accent }}></span> ACTIVE CPU
              </span>
            ) : (
              <span className="text-stone-500">STANDBY</span>
            )}
          </div>
        </div>

        {/* Right: AI countdown clock */}
        <div className={`p-3 border-4 text-center transition-all duration-300 relative ${activeClockSpeaker === "ai" ? "bg-[#2d1414] border-[#ef4444] shadow-[0_0_12px_rgba(239,68,68,0.4)]" : "bg-neutral-950 border-stone-800 opacity-60"}`}>
          <span className="block text-[8px] font-mono text-[#888] uppercase tracking-widest mb-1">DEEPSEEK PROCESSOR [BLACK]</span>
          <div className={`text-2xl md:text-3xl font-mono font-bold tracking-widest ${aiTimer <= 30 && timerMode !== "infinite" ? "text-red-500 animate-pulse" : "text-red-400"}`}>
            {timerMode === "infinite" ? "∞ INFINITE" : formatTime(aiTimer)}
          </div>
          <div className="text-[9px] text-red-500 font-mono flex items-center justify-center gap-1 mt-1">
            {activeClockSpeaker === "ai" ? (
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-red-600 rounded-full animate-ping"></span> CALCULATING</span>
            ) : (
              <span className="text-stone-500">STANDBY</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid Layout */}
      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Chessboard Panel (lg:col-span-7) */}
        <section className="lg:col-span-7 flex flex-col items-center">
          
          {/* Active Status Display Bar (dialogue box) */}
          <div className="w-full bg-[#333] p-3 border-l-8 border-white mb-4 flex items-center justify-between gap-3">
            <div className="flex-1 text-xs font-bold uppercase tracking-widest text-[#00FF41] leading-relaxed" id="announcement-msg">
              STATUS: {isAiThinking ? (
                <span className="text-[#00FF41] status-pulse">DEEPSEEK IS THINKING...</span>
              ) : (
                announcement
              )}
            </div>
            <div className="w-2 h-2 bg-[#00FF41] status-pulse shrink-0" />
          </div>

          {/* Chessboard frame container (RPG game style layout) */}
          <div className="p-2 bg-[#111] border-4 border-[#333] shadow-[8px_8px_0px_#1e1e1e] w-full max-w-[560px] aspect-square relative mb-4">
            <div className="grid grid-cols-8 grid-rows-8 w-full h-full border-2 border-white relative">
              {ranks.map((rank) =>
                files.map((file) => {
                  const squareKey = `${file}${rank}`;
                  const isLightSquare = (ranks.indexOf(rank) + files.indexOf(file)) % 2 === 0;
                  const piece = chessRef.current.get(squareKey as any);
                  const isSquareSelected = selectedSquare === squareKey;
                  const isValidDest = legalDestinations.includes(squareKey);
                  const isChecked = checkedKingSquare === squareKey;
                  const isFromOrToHighlight =
                    lastMove && (lastMove.from === squareKey || lastMove.to === squareKey);

                  // Theme-based board coloring
                  let squareBg = isLightSquare ? THEMES[currentTheme].lightSquare : THEMES[currentTheme].darkSquare;

                  return (
                    <div
                      key={squareKey}
                      onClick={() => handleSquareClick(squareKey)}
                      className={`relative aspect-square flex items-center justify-center cursor-pointer select-none ${squareBg} group`}
                      id={`cell-${squareKey}`}
                    >
                      {/* Subtly show the column file identifier inside rank 1 */}
                      {rank === 1 && (
                        <span className="absolute bottom-0.5 right-1 text-[9px] font-share font-bold text-stone-700 pointer-events-none uppercase">
                          {file}
                        </span>
                      )}

                      {/* Subtly show the rank number inside file 'a' */}
                      {file === "a" && (
                        <span className="absolute top-0.5 left-1 text-[9px] font-share font-bold text-stone-700 pointer-events-none">
                          {rank}
                        </span>
                      )}

                      {/* Last move background highlight (NES subtle orange-yellow blink) */}
                      {isFromOrToHighlight && (
                        <div className="absolute inset-0 bg-[#e67e22]/30 border-2 border-dotted border-[#e67e22]" />
                      )}

                      {/* Scorched lightning tile visual */}
                      {scorchedSquares.includes(squareKey) && (
                        <div className="absolute inset-0 bg-amber-500/20 border-2 border-amber-500 animate-pulse flex items-center justify-center z-10 pointer-events-none">
                          <span className="text-[10px] text-amber-300 font-bold font-share">⚡ SCORCH</span>
                        </div>
                      )}

                      {/* Flooded tile visual */}
                      {floodedSquares.includes(squareKey) && (
                        <div className="absolute inset-0 bg-blue-600/35 border-2 border-blue-400 flex items-center justify-center z-10 pointer-events-none">
                          <span className="text-[10px] text-blue-200 font-bold font-share">🌊 FLOOD</span>
                        </div>
                      )}

                      {/* Hidden mine sensory faint red cue for arcade safety */}
                      {hiddenMines.includes(squareKey) && (
                        <div className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-600 rounded-full animate-ping z-20 pointer-events-none" />
                      )}

                      {/* Hint blinking highlight */}
                      {hintBlink.includes(squareKey) && (
                        <div className="absolute inset-0 border-4 border-yellow-400 bg-yellow-400/40 animate-pulse z-30 pointer-events-none" />
                      )}

                      {/* Stunned overlay indicator */}
                      {stunnedSquares[squareKey] > 0 && (
                        <div className="absolute inset-0 border-4 border-cyan-400 bg-cyan-900/40 z-15 flex items-center justify-center pointer-events-none">
                          <span className="text-[9px] text-[#00FFFF] font-press-start leading-none uppercase tracking-tighter">STUNNED</span>
                        </div>
                      )}

                      {/* Selected square highlight overlay */}
                      {isSquareSelected && (
                        <div className="absolute inset-0 bg-yellow-400/20 border-4 border-yellow-400/40 z-10" />
                      )}

                      {/* King check warning alarm pulse */}
                      {(() => {
                        const isWhiteKing = piece && piece.type === 'k' && piece.color === 'w';
                        const isDangerKing = isWhiteKing && isWhiteKingInDanger(chessRef.current);
                        if (isChecked || isDangerKing) {
                          return <div className="absolute inset-0 bg-red-600/40 border-4 border-red-500 animate-pulse z-15 pointer-events-none" />;
                        }
                        return null;
                      })()}

                      {/* Destination Highlight Indicator */}
                      {isValidDest && (
                        <div className="absolute w-3.5 h-3.5 bg-yellow-400 opacity-80 border border-black rounded-none shadow-[1px_1px_0px_#000] z-20" />
                      )}

                      {/* Active Capture Shatter Explosion Animation Overlays */}
                      {(() => {
                        const activeExplosion = captureExplosions.find(exp => exp.square === squareKey);
                        if (activeExplosion) {
                          return (
                            <ShatterExplosion
                              type={activeExplosion.pieceType}
                              color={activeExplosion.pieceColor}
                              size={44}
                              accentColor={THEMES[currentTheme].accent}
                            />
                          );
                        }
                        return null;
                      })()}

                      {/* Chess piece sprite */}
                      {piece && (
                        <div className="z-10 pixel-move-snap transform active:scale-105">
                          {activeEvent === "Fog of War" && piece.color === 'b' ? (
                            <div className="w-10 h-10 bg-neutral-900 border-2 border-dashed border-red-500 flex items-center justify-center select-none shadow-[2px_2px_0px_#000] z-10">
                              <span className="text-sm font-bold text-red-500 animate-pulse font-press-start">?</span>
                            </div>
                          ) : (
                            <PixelPiece
                              type={piece.type}
                              color={piece.color}
                              size={44}
                              accentColor={THEMES[currentTheme].accent}
                              isSelected={isSquareSelected}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Sparking dynamic points alerts */}
          {(minusPointsBanner || earnedBanner) && (
            <div className="w-full max-w-[560px] mb-4 space-y-2 animate-pulse">
              {minusPointsBanner && (
                <div className="bg-red-950 border-2 border-red-500 text-red-300 p-2.5 text-xs text-center font-press-start tracking-tight">
                  🚨 {minusPointsBanner}
                </div>
              )}
              {earnedBanner && (
                <div className="bg-[#0f3d0f] border-2 border-emerald-500 text-emerald-300 p-2.5 text-xs text-center font-press-start tracking-tight">
                  🌟 {earnedBanner}
                </div>
              )}
            </div>
          )}

          {/* Beginner-friendly assist layers panel */}
          <div className="w-full max-w-[560px] bg-[#1a1a1a] border-4 border-double border-yellow-500 p-3 mb-4 shadow-[4px_4px_0px_#000]">
            <span className="block text-[9px] font-press-start text-yellow-400 mb-2 border-b border-yellow-800 pb-1 text-center uppercase tracking-wider">
              🛡️ BEGINNER ASSIST PROTOCOLS 🛡️
            </span>
            <div className="grid grid-cols-2 gap-3">
              {/* Hint Token trigger */}
              <button
                onClick={handleApplyHint}
                disabled={hintTokens <= 0 || isAiThinking || isContinueScreen || isGameEnded}
                className={`flex flex-col items-center justify-center p-2.5 border-2 text-center select-none cursor-pointer transition-all ${
                  hintTokens > 0
                    ? "bg-[#e67e22] hover:bg-amber-600 text-white border-white active:translate-y-0.5 shadow-[2px_2px_0px_#000]"
                    : "bg-neutral-800 text-stone-500 border-neutral-700 shadow-none cursor-not-allowed"
                }`}
              >
                <span className="text-[10px] font-press-start">GET BEST HINT</span>
                <div className="flex gap-1.5 mt-1.5">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <Sparkles key={idx} className={`w-3.5 h-3.5 ${idx < hintTokens ? "text-yellow-300 animate-pulse fill-yellow-300" : "text-stone-600"}`} />
                  ))}
                </div>
              </button>

              {/* Undo Once button */}
              <button
                onClick={handleTriggerUndo}
                disabled={undoTokens <= 0 || isAiThinking || isContinueScreen || isGameEnded || undoHistoryRef.current.length === 0}
                className={`flex flex-col items-center justify-center p-2.5 border-2 text-center select-none cursor-pointer transition-all ${
                  undoTokens > 0 && undoHistoryRef.current.length > 0
                    ? "bg-cyan-600 hover:bg-cyan-700 text-white border-white active:translate-y-0.5 shadow-[2px_2px_0px_#000]"
                    : "bg-neutral-800 text-stone-500 border-neutral-700 shadow-none cursor-not-allowed"
                }`}
              >
                <span className="text-[10px] font-press-start">UNDO PARADOX</span>
                <span className="text-[8px] font-mono mt-1 uppercase text-cyan-200">
                  {undoTokens > 0 ? `[ ${undoTokens} ACTIVE TOKEN ]` : "[ BUFFER DEPLEATED ]"}
                </span>
              </button>
            </div>
          </div>

          {/* Warning notice banner */}
          {aiWarning && (
            <div className="w-full max-w-[560px] p-3 bg-orange-950 border-2 border-amber-500 text-amber-300 flex items-start gap-2.5" id="engine-override-warning">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              <div className="text-xs leading-relaxed">
                <span className="font-press-start block text-[9px] text-amber-400 mb-1">SYSTEM OVERRIDE WARNING</span>
                <p className="font-share text-sm">{aiWarning}</p>
              </div>
            </div>
          )}
        </section>

        {/* Right Side: Game Logs, Settings & History Panel (lg:col-span-5) */}
        <section className="lg:col-span-5 flex flex-col gap-4 w-full">
          
          {/* Main Controls Drawer / Expansion Settings */}
          <div className="w-full border-4 border-white p-4 bg-[#111]">
            <button 
              onClick={() => setIsConfigExpanded(!isConfigExpanded)}
              className="w-full flex items-center justify-between text-left border-b-2 border-stone-800 pb-2 mb-3"
            >
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#00FF41]" />
                <span className="font-press-start text-[10px] text-[#00FF41] uppercase">BATTLE CONFIG</span>
              </div>
              <span className="font-mono text-[#888] text-xs">
                {isConfigExpanded ? "[ COLLAPSE - ]" : "[ EXPAND + ]"}
              </span>
            </button>

            {/* Config Content */}
            <div className={`${isConfigExpanded ? "block" : "hidden"} space-y-4 font-mono text-xs text-stone-300`}>
              <div className="space-y-2">
                <label className="block text-[10px] font-press-start text-stone-400 uppercase">AI ENGINE SELECT</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setEngineChoice("local_smart");
                      addLog("AI TYPE MODIFIED: HEURISTIC RETRO MULTI-LAYER SEARCH");
                    }}
                    className={`p-2 border-2 text-center text-[10px] font-press-start ${
                      engineChoice === "local_smart"
                        ? "bg-[#00FF41] text-black border-white font-extrabold"
                        : "bg-neutral-800 text-stone-500 border-stone-700"
                    }`}
                  >
                    8BIT ENGINE
                  </button>
                  <button
                    onClick={() => {
                      setEngineChoice("lm_studio");
                      addLog("AI TYPE MODIFIED: LM STUDIO COMPATIBLE DEEPSEEK");
                    }}
                    className={`p-2 border-2 text-center text-[10px] font-press-start ${
                      engineChoice === "lm_studio"
                        ? "bg-[#00FF41] text-black border-white font-extrabold"
                        : "bg-neutral-800 text-stone-500 border-stone-700"
                    }`}
                  >
                    LM STUDIO AI
                  </button>
                </div>
              </div>

              {/* Visual Cosmetic Theme System Selection */}
              <div className="space-y-2 pt-2 border-t border-neutral-800">
                <label className="block text-[10px] font-press-start text-stone-400 uppercase">VISUAL COSMETIC THEME</label>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(THEMES).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setCurrentTheme(key as any);
                        addLog(`COSMETIC SYSTEM SKIN SHIFTED TO: ${value.name.toUpperCase()}`);
                      }}
                      className={`p-2 border-2 text-center text-[9px] font-press-start transition-all ${
                        currentTheme === key
                          ? "bg-white text-black border-white font-extrabold"
                          : "bg-neutral-800 text-stone-400 border-stone-700 hover:bg-neutral-700"
                      }`}
                    >
                      {value.name}
                    </button>
                  ))}
                </div>
              </div>

              {engineChoice === "lm_studio" && (
                <div className="space-y-3 p-3 bg-neutral-950 border-2 border-neutral-800">
                  <div className="space-y-1">
                    <label className="block text-[9px] font-press-start text-stone-400 uppercase">API PATH</label>
                    <input
                      type="text"
                      value={lmStudioUrl}
                      onChange={(e) => setLmStudioUrl(e.target.value)}
                      className="w-full bg-[#111] border-2 border-stone-700 px-2 py-1.5 font-mono text-xs text-stone-200 focus:outline-none focus:border-[#00FF41]"
                      placeholder="http://localhost:1234"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[9px] font-press-start text-stone-400 uppercase">TARGET MODEL</label>
                    <input
                      type="text"
                      value={lmStudioModel}
                      onChange={(e) => setLmStudioModel(e.target.value)}
                      className="w-full bg-[#111] border-2 border-stone-700 px-2 py-1.5 font-mono text-xs text-stone-200 focus:outline-none focus:border-[#00FF41]"
                      placeholder="deepseek-coder"
                    />
                  </div>

                  {/* Troubleshooter instruction guide */}
                  <div className="border-t border-neutral-800 pt-2.5 text-[11px] leading-relaxed text-stone-400">
                    <p className="font-bold text-[#e67e22] mb-1">CABLE INTEGRATION GUIDE:</p>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Fire up LM Studio locally on your computer.</li>
                      <li>Download and load <span className="text-white font-semibold">DeepSeek</span> (or any coder LLM).</li>
                      <li>Toggle on the <span className="text-white font-semibold">Local Server</span> on port 1234.</li>
                      <li>The game client sends FEN payloads directly in your browser.</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Scoreboard, Captured Trophy Shelf, Move History */}
          <div className="w-full border-4 border-white p-4 bg-[#111] flex flex-col gap-4">
            
            {/* Captured Shelf Row */}
            <div className="grid grid-cols-2 gap-3 pb-3 border-b-2 border-stone-800">
              {/* White captured by Black */}
              <div className="p-2 bg-neutral-950 rounded-none border border-stone-800">
                <span className="block text-[9px] font-press-start text-stone-500 mb-1.5 uppercase">WHITE LOSSES</span>
                <div className="flex flex-wrap gap-1 min-h-[22px]">
                  {capturedByBlack.length === 0 ? (
                    <span className="text-[10px] font-share text-stone-600">NONE</span>
                  ) : (
                    capturedByBlack.map((p, idx) => (
                      <div key={idx} className="scale-75 origin-top-left -mr-1.5 -mb-1">
                        <PixelPiece type={p.type} color="w" size={20} accentColor={THEMES[currentTheme].accent} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Black captured by White */}
              <div className="p-2 bg-neutral-950 rounded-none border border-stone-800">
                <span className="block text-[9px] font-press-start text-stone-500 mb-1.5 uppercase">TAKEN PIECES</span>
                <div className="flex flex-wrap gap-1 min-h-[22px]">
                  {capturedByWhite.length === 0 ? (
                    <span className="text-[10px] font-share text-stone-600">NONE</span>
                  ) : (
                    capturedByWhite.map((p, idx) => (
                      <div key={idx} className="scale-75 origin-top-left -mr-1.5 -mb-1">
                        <PixelPiece type={p.type} color="b" size={20} accentColor={THEMES[currentTheme].accent} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Algebraic Move Record Window */}
            <div>
              <span className="block text-[10px] font-press-start text-stone-400 mb-2 uppercase border-b-2 border-[#333] pb-1">MOVE REGISTRY</span>
              <div 
                className="bg-neutral-950 border border-stone-800 p-3 h-40 overflow-y-auto font-mono text-xs text-stone-200 scrollbar-thin rounded-none"
                id="move-registry-box"
              >
                {movePairs.length === 0 ? (
                  <div className="text-center text-stone-600 py-6 font-share text-sm">
                    NO CYCLES DISPATCHED YET.<br />DRAG OR CLICK A PIECE TO BEGIN!
                  </div>
                ) : (
                  <table className="w-full border-collapse font-share text-sm">
                    <thead>
                      <tr className="border-b border-neutral-800 text-stone-500 text-left font-mono text-[10px] uppercase">
                        <th className="py-1 w-1/4">STEP</th>
                        <th className="py-1 w-3/8 text-white">PLAYER [W]</th>
                        <th className="py-1 w-3/8 text-[#00FF41]">DEEPSEEK [B]</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-900 text-stone-300">
                      {movePairs.map((pair, idx) => (
                        <tr key={idx} className="hover:bg-neutral-900/60 transition-colors">
                          <td className="py-1 font-mono text-stone-600 text-xs">{idx + 1}.</td>
                          <td className="py-1 font-medium font-mono text-stone-100">{pair.w}</td>
                          <td className="py-1 font-semibold text-[#00FF41] font-mono">{pair.b || <span className="text-stone-700 status-pulse">...</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
            
          </div>

          {/* Arcade Terminal Command Logger Box  */}
          <div className="w-full border-4 border-[#333] bg-[#000] text-[#00FF41] p-3">
            <div className="flex items-center gap-2 border-b border-emerald-950 pb-2 mb-2">
              <Terminal className="w-4 h-4 text-[#00FF41]" />
              <span className="font-press-start text-[9px] text-[#00FF41] uppercase tracking-widest opacity-80">
                DEBUGGING PAYLOAD MONITOR
              </span>
            </div>
            <div 
              className="font-mono text-[11px] leading-relaxed h-[110px] overflow-y-auto scrollbar-thin select-text"
              id="terminal-monitor"
            >
              {debugLogs.map((log, i) => (
                <div key={i} className="whitespace-pre-wrap">
                  {log}
                </div>
              ))}
            </div>
          </div>

        </section>
      </main>

      {/* Footer System Signature */}
      <footer className="w-full max-w-6xl mt-4 flex justify-between items-center text-[10px] text-[#444] font-bold uppercase font-mono">
        <span>COORD: FEN {boardFen.substring(0, 30)}...</span>
        <span>ENGINE: DEEPSEEK-V3-67B</span>
      </footer>

      {/* 1. Atmospheric Anomaly warning overlay */}
      {isWarningActive && warningEvent && (
        <div className="fixed inset-0 bg-black/85 z-50 flex flex-col items-center justify-center p-4">
          <div className="bg-[#111] border-[6px] border-yellow-500 max-w-md w-full p-6 text-center shadow-[0_0_30px_rgba(241,196,15,0.4)] animate-pulse">
            <span className="block text-3xl mb-4">🚨</span>
            <h2 className="text-[#f1c40f] text-lg font-press-start uppercase animate-bounce mb-3">ATMOSPHERIC ALERT</h2>
            <p className="text-white font-mono text-xs uppercase mb-4 leading-relaxed tracking-wider">
              DYNAMIC ANOMALY INCOMING:
            </p>
            <div className="bg-yellow-500 text-black font-press-start text-xs p-3 border-2 border-white tracking-tighter uppercase mb-4">
              {warningEvent}
            </div>
            <p className="text-[#888] font-mono text-[10px] uppercase">
              PREPARE COORDINATES FOR GRID EVENT IMPACT...
            </p>
          </div>
        </div>
      )}

      {/* 2. Continue? Retro NES Countdown Overlay */}
      {isContinueScreen && (
        <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4">
          <div className="bg-neutral-950 border-[6px] border-red-600 max-w-sm w-full p-6 text-center shadow-[0_0_40px_#e74c3c]">
            <Skull className="w-12 h-12 text-red-500 mx-auto mb-4 animate-bounce" />
            <h2 className="text-red-500 font-press-start text-sm uppercase mb-2">YOU HAVE FALLEN!</h2>
            <p className="text-[#888] font-mono text-xs uppercase mb-6 leading-relaxed">
              REWRITE DESTINY BEFORE TIMELOCK LOCKS?
            </p>
            
            {/* Countdown Clock */}
            <div className="text-6xl font-press-start text-yellow-400 font-extrabold animate-pulse mb-8">
              {continueTimer}
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleTriggerUndo}
                className="w-full bg-[#00FF41] text-black font-press-start text-xs p-3 border-2 border-white active:translate-y-0.5 shadow-[2px_2px_0px_#000] cursor-pointer"
              >
                YES! CONTINUE (1 LEFT)
              </button>
              <button
                onClick={() => {
                  setIsContinueScreen(false);
                  handleEndCalculations(false, "USER DECLINED TO CONTINUE.");
                }}
                className="w-full bg-neutral-900 text-[#888] hover:text-white font-press-start text-[10px] p-2 border border-neutral-700 cursor-pointer"
              >
                ACCEPT DEFEAT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Styles for Retro Arcade Animations */}
      <style>{`
        @keyframes rainbow-border-anim {
          0% { border-color: #ff0000; box-shadow: 0 0 15px #ff0000; }
          17% { border-color: #ff7f00; box-shadow: 0 0 15px #ff7f00; }
          33% { border-color: #ffff00; box-shadow: 0 0 15px #ffff00; }
          50% { border-color: #00ff00; box-shadow: 0 0 15px #00ff00; }
          67% { border-color: #0000ff; box-shadow: 0 0 15px #0000ff; }
          83% { border-color: #4b0082; box-shadow: 0 0 15px #4b0082; }
          100% { border-color: #8b00ff; box-shadow: 0 0 15px #8b00ff; }
        }
        .rainbow-box-border {
          animation: rainbow-border-anim 4s linear infinite;
          border-width: 8px !important;
        }
        @keyframes curs-blink {
          0%, 100% { opacity: 0; }
          50% { opacity: 1; }
        }
        .blinking-retro-cursor {
          animation: curs-blink 0.9s step-end infinite;
        }
      `}</style>

      {/* --- PRE-GAME BRIEFING SCREEN OVERLAY (PAGINATED PIXEL RPG STYLE) --- */}
      {showBriefing && (
        <div className="fixed inset-0 bg-black/98 z-50 flex flex-col items-center justify-center p-4 selection:bg-red-600 text-left selection:text-white family-press-start">
          <div className="bg-[#111] border-4 border-stone-600 shadow-[8px_8px_0px_rgba(255,255,255,0.1)] max-w-2xl w-full p-6 text-center text-white relative flex flex-col gap-4">
            
            {/* Old JRPG scanlines overlay decoration */}
            <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] opacity-70 z-10" />

            {/* Header info bar */}
            <div className="flex items-center justify-between border-b-2 border-stone-850 pb-2 mb-2 font-mono text-stone-500 text-[10px] uppercase">
              <span>SYSTEM DIRECTIVE: 0x8F9A</span>
              <span className="text-[#00FF41]">CARD {briefingStep + 1} / 6</span>
            </div>

            {/* Content box based onStep */}
            {(() => {
              const currentCard = [
                {
                  title: "WELCOME, CHALLENGER!",
                  character: "👾 OVERLORD DEEPSEEK",
                  text: "WELCOME, CHALLENGER! You are about to face DeepSeek, the ancient pixel overlord of chess. But this is no ordinary game… Prepare for atmospheric challenges and tactical adrenaline!"
                },
                {
                  title: "⚠️ DYNAMIC BOARD EVENTS",
                  character: "🛰️ WEATHER SYSTEM",
                  text: "BOARD EVENTS! Every 5 turns, the battlefield changes! Lightning strikes, blizzards freeze your outer columns, fog hides the enemy in shadows, floods slow your traversal, and MINES explode underfoot. Stay alert!"
                },
                {
                  title: "🎮 ARCADE SCORING ENGINE",
                  character: "🏅 DEFIANCE SCOREBOARD",
                  text: "SCORING METRICS: Capture lines to gain major points (Pawn: 100, Knight/Bishop: 300, Rook: 500, Queen: 900). Chain capture sequences back-to-back to establish a high COMBO MULTIPLIER! Survive event waves to obtain bonus credits."
                },
                {
                  title: "⏱️ HEAD-TO-HEAD SPEED CLOCK",
                  character: "⌛ CHRONOS WATCHER",
                  text: "THE DIRECTIVE TIMER: Each player operates on a strict countdown timer. If yours hits absolute zero — YOU TIMEOUT FORFEIT! Move in under 10 seconds for a CLUTCH bonus, or average under 5 seconds for a SPEED RUN multiplier!"
                },
                {
                  title: "💡 BEGINNER ASSIST TOKENS",
                  character: "🛡️ SHIELD COMMANDER",
                  text: "ASSIST LAYER ACTIVATED: You have 3 Hint Tokens (reveals best tactical moves, costs 15 seconds) and 1 UNDO PARADOX per battle (costs 30 seconds and -500 points). Use them to save your king from sudden disaster!"
                },
                {
                  title: "CHOOSE YOUR SPEED & FIGHT!",
                  character: "🛡️ CABINET CHANGER",
                  text: "The ancient pixel overlord awaits. Choose your countdown clock intensity below, then press START GAME to synchronize. Sound on is highly recommended!"
                }
              ][briefingStep];

              return (
                <div className="flex flex-col gap-4 text-left">
                  {/* JRPG Title block */}
                  <h3 className="text-sm font-bold text-yellow-400 font-mono tracking-widest uppercase">
                    {currentCard.title}
                  </h3>

                  {/* Character label */}
                  <div className="bg-stone-900 border border-stone-800 text-stone-300 font-bold px-2 py-1 text-[10px] w-fit rounded">
                    {currentCard.character}
                  </div>

                  {/* The RPG Dialogue screen text */}
                  <div className="bg-black border-2 border-stone-700 p-4 font-mono text-xs text-stone-200 min-h-[90px] leading-relaxed relative border-dashed">
                    {currentCard.text}
                    {briefingStep < 5 && <span className="absolute bottom-2 right-2 text-stone-400 animate-pulse">◀ TAPCARD TO RESPOND ▶</span>}
                    <span className="inline-block w-2.5 h-4 bg-[#00FF41] ml-1 blinking-retro-cursor align-middle" />
                  </div>
                </div>
              );
            })()}

            {/* Step selection on last Card */}
            {briefingStep === 5 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-2">
                {[
                  { mode: "blitz", label: "⚡ BLITZ (3m)", desc: "180s clock" },
                  { mode: "casual", label: "🧘 CASUAL (10m)", desc: "600s + AI safety" },
                  { mode: "classic", label: "⚜️ CLASSIC (15m)", desc: "900s battle" },
                  { mode: "infinite", label: "∞ INFINITE", desc: "No countdown" }
                ].map((item) => (
                  <button
                    key={item.mode}
                    onClick={() => setTimerMode(item.mode as any)}
                    className={`p-2 border-2 text-left cursor-pointer transition-all ${
                      timerMode === item.mode
                        ? "bg-[#142314] border-[#00FF41] text-[#00FF41]"
                        : "bg-stone-900 border-stone-800 text-stone-400 hover:border-stone-700"
                    }`}
                  >
                    <span className="block text-[10px] font-bold font-mono">{item.label}</span>
                    <span className="text-[8px] text-stone-500 block mt-0.5">{item.desc}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Pagination / Confirm buttons */}
            <div className="flex items-center justify-end gap-3 mt-4">
              {briefingStep > 0 && (
                <button
                  onClick={() => setBriefingStep(prev => prev - 1)}
                  className="bg-neutral-800 border border-stone-700 hover:bg-neutral-700 text-white font-mono text-xs px-4 py-2 cursor-pointer"
                >
                  PREVIOUS
                </button>
              )}

              {briefingStep < 5 ? (
                <button
                  onClick={() => setBriefingStep(prev => prev + 1)}
                  className="bg-[#00FF41] hover:bg-emerald-400 text-black font-bold font-mono text-xs px-5 py-2 hover:shadow-[0_0_8px_rgba(0,255,65,0.4)] cursor-pointer"
                >
                  CONTINUE [ ▶ ]
                </button>
              ) : (
                <button
                  onClick={() => handleStartGame(timerMode)}
                  className="bg-yellow-400 animate-pulse text-stone-950 font-press-start font-bold text-xs px-6 py-2 border-2 border-stone-950 hover:bg-yellow-300 hover:shadow-[0_0_12px_rgba(241,196,15,0.6)] active:translate-y-0.5 cursor-pointer"
                >
                  [ ▶ START CHALLENGE ]
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- ARCADE RETRO GAME-ENDED SCOREBOARD RESULTS OVERLAYS --- */}
      {isGameEnded && (
        <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4 text-left">
          
          {/* Include retro fireworks component on player victory! */}
          {isWinner && <RetroFireworks />}

          <div className={`bg-[#111] border-[8px] max-w-lg w-full p-6 text-center text-white relative overflow-hidden ${
            currentRevealedGrade === "S"
              ? "rainbow-box-border border-double"
              : isWinner ? "border-[#00FF41] shadow-[0_0_30px_rgba(0,255,65,0.3)]" : "border-[#e74c3c] shadow-[0_0_30px_rgba(231,76,60,0.3)]"
          }`}>
            
            {/* Retro scanline layer */}
            <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] opacity-40 z-10" />

            {isWinner ? (
              /* --- VICTORY SCREEN CONTENT --- */
              <div className="flex flex-col gap-3">
                <Trophy className="w-14 h-14 text-yellow-400 mx-auto mb-1 animate-bounce" />
                <h2 className="text-[#00FF41] font-mono text-xl md:text-2xl font-bold tracking-widest uppercase">
                  🏆 VICTORY ACHIEVED! 🏆
                </h2>
                <p className="text-stone-400 font-mono text-[10px] uppercase border-b border-stone-850 pb-2 mb-2">
                  {endReason}
                </p>

                {/* Overlord concedement dialogue popup */}
                <div className="bg-stone-950 border border-stone-800 p-3 italic text-stone-300 font-mono text-xs max-w-md mx-auto relative mb-2">
                  <div className="absolute -top-2.5 left-4 bg-stone-900 border border-stone-700 px-1.5 text-[8px] text-stone-500 rounded uppercase">DEEPSEEK DIALECT</div>
                  "Impossible… I have been defeated. Your human heuristics remain unpredictable. Until next time, challenger…"
                </div>

                {/* Score receipt break down */}
                <div className="space-y-2 font-mono text-xs text-stone-300 max-w-sm mx-auto mb-4 p-3 bg-neutral-950 border border-stone-900">
                  <div className="flex justify-between border-b border-stone-900 pb-1">
                    <span>MATCH REWARD CREDIT:</span>
                    <span className="text-[#00FF41]">+{finalStatBreakdown?.scoreBeforeEnd?.toLocaleString()} PTS</span>
                  </div>
                  {finalStatBreakdown?.checkmateBonus > 0 && (
                    <div className="flex justify-between border-b border-stone-900 pb-1">
                      <span>CHECKMATE BONUS:</span>
                      <span className="text-yellow-400">+{finalStatBreakdown.checkmateBonus} PTS</span>
                    </div>
                  )}
                  {finalStatBreakdown?.speedBonus > 0 && (
                    <div className="flex justify-between border-b border-stone-900 pb-1 text-[#00FF41]">
                      <span>🏎️ SPEED RUN VELOCITY BONUS:</span>
                      <span>+500 UNIT</span>
                    </div>
                  )}
                  {finalStatBreakdown?.survivorBonus > 0 && (
                    <div className="flex justify-between border-b border-stone-900 pb-1 text-cyan-400">
                      <span>🛡️ FLAWLESS SURVIVOR BONUS:</span>
                      <span>+1000 UNIT</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-stone-850 pt-2 font-bold text-sm">
                    <span>GRAND SCORE TOTAL CODE:</span>
                    <span className="text-[#00FF41] drop-shadow-[0_0_6px_#00FF41]">{finalStatBreakdown?.finalScore?.toLocaleString()} PTS</span>
                  </div>
                </div>
              </div>
            ) : (
              /* --- DEFEAT SCREEN CONTENT --- */
              <div className="flex flex-col gap-3">
                
                {/* 3-frame pixel-art animated skull box! */}
                <div className="mb-2">
                  <PixelSkull />
                </div>

                <h2 className="text-[#e74c3c] font-mono text-xl md:text-2xl font-bold tracking-widest uppercase">
                  💀 GAME OVER 💀
                </h2>
                <p className="text-stone-400 font-mono text-[10px] uppercase border-b border-stone-850 pb-2 mb-2">
                  {endReason}
                </p>

                {/* Overlord trash talk diálogo quote */}
                <div className="bg-stone-950 border border-stone-800 p-3 italic text-stone-300 font-mono text-xs max-w-md mx-auto relative mb-2">
                  <div className="absolute -top-2.5 left-4 bg-stone-900 border border-stone-700 px-1.5 text-[8px] text-stone-500 rounded uppercase">DEEPSEEK DIALECT</div>
                  "Did you really think you could defeat my deep logic cores, human? A superficial calculated strategy."
                </div>

                {/* Score receipt break down */}
                <div className="space-y-2 font-mono text-xs text-stone-300 max-w-sm mx-auto mb-4 p-3 bg-neutral-950 border border-stone-900">
                  <div className="flex justify-between border-b border-stone-900 pb-1">
                    <span>CAPTURERS REAPED:</span>
                    <span className="text-yellow-400 font-bold">{finalStatBreakdown?.capturedCount || 0} PIECES</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-900 pb-1">
                    <span>MAX MULTI COMBO HIT:</span>
                    <span className="text-orange-400 font-bold">x{finalStatBreakdown?.maxCombo || 1}</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-900 pb-1">
                    <span>EVENTS TRIUMPHED BEATEN:</span>
                    <span className="text-cyan-400 font-bold">{finalStatBreakdown?.survivedEvents || 0} SURVIVALS</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-900 pb-1">
                    <span>White Pieces Lost:</span>
                    <span className="text-red-400">{finalStatBreakdown?.whiteLostCount || 0} COMMITTED</span>
                  </div>
                  <div className="flex justify-between border-t border-stone-850 pt-2 font-bold text-sm">
                    <span>ACCUMULATED SCORE TOTAL:</span>
                    <span className="text-[#00FF41]">{finalStatBreakdown?.finalScore?.toLocaleString()} PTS</span>
                  </div>
                </div>

                {/* Context-aware tip generator based on what happened in the game session */}
                <div className="bg-neutral-900 p-2.5 border border-amber-900/60 text-amber-300 text-[10px] font-mono leading-relaxed text-center mb-3">
                  {(() => {
                    if (endReason.includes("TIME")) {
                      return "⚡ ARCADE TIP: Watch your ticking clock! Move in under 5 seconds to initiate SPEED RUN multipliers for +50% capture rewards!";
                    }
                    if (endReason.includes("MINE")) {
                      return "💣 ARCADE TIP: Ground event mines explode on landing! Make sure you step onto scanned grid blocks with caution!";
                    }
                    if (activeEvent === "Blizzard") {
                      return "❄️ ARCADE TIP: Blizzard files freeze column A and H pieces! Move valuable officers inward away from absolute freeze cols early!";
                    }
                    return "💡 ARCADE TIP: The computer is extremely aggressive. Use your UNDO PARADOX button or active HINT TOKENS in tight spots!";
                  })()}
                </div>
              </div>
            )}

            {/* --- CORE DRAMATIC FLIP LETTER GRADE REVEAL --- */}
            <div className="flex flex-col items-center justify-center p-3 mb-6 bg-black border-2 border-stone-850 relative rounded-md">
              <span className="text-[8px] text-stone-500 uppercase font-mono mb-1">GRADE MARK EVALUATION</span>
              <div className={`text-4xl md:text-5xl font-extrabold tracking-tight select-none transition-all duration-300 animate-pulse ${
                currentRevealedGrade === "S" ? "text-yellow-400 drop-shadow-[0_0_12px_rgba(241,196,15,0.7)]" :
                currentRevealedGrade === "A" ? "text-emerald-400" :
                currentRevealedGrade === "B" ? "text-cyan-400" :
                currentRevealedGrade === "C" ? "text-orange-400" : "text-stone-500"
              }`}>
                [ {currentRevealedGrade} GRADE ]
              </div>
            </div>

            {/* Cabinet Action Select interface buttons */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-center">
              <button
                onClick={handleRetryGame}
                className="w-full sm:w-auto bg-[#00FF41] hover:bg-emerald-400 text-black font-mono text-xs font-bold px-6 py-3 border-4 border-black active:translate-y-0.5 shadow-[4px_4px_0px_#fff] cursor-pointer"
              >
                [ 🔄 TRY AGAIN ]
              </button>
              <button
                onClick={handleNewGame}
                className="w-full sm:w-auto bg-neutral-900 border border-stone-800 hover:bg-neutral-800 text-stone-300 font-mono text-xs px-6 py-3 hover:border-stone-700 hover:text-white cursor-pointer"
              >
                [ 🏠 MAIN MENU ]
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* CGA RETRO SHREDDING FIREWORKSburstS SIMULATOR ELEMENT COMPONENTS */
const RetroFireworks = () => {
  const [dots, setDots] = useState<{ id: number; x: number; y: number; color: string; size: number; dx: number; dy: number }[]>([]);

  useEffect(() => {
    let idCounter = 0;
    const colors = ["#00FF41", "#f1c40f", "#3498db", "#e74c3c", "#9b59b6", "#e67e22"];
    const interval = setInterval(() => {
      const burstX = 20 + Math.random() * 60; 
      const burstY = 20 + Math.random() * 60; 
      const newDots = Array.from({ length: 12 }).map(() => {
        const angle = Math.random() * Math.PI * 2;
        const velocity = 5 + Math.random() * 15;
        return {
          id: idCounter++,
          x: burstX,
          y: burstY,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 3 + Math.random() * 4,
          dx: Math.cos(angle) * velocity,
          dy: Math.sin(angle) * velocity,
        };
      });
      setDots(prev => [...prev, ...newDots].slice(-60));
    }, 1200);

    const physicsInterval = setInterval(() => {
      setDots(prev => 
        prev.map(d => ({
          ...d,
          x: d.x + d.dx * 0.1,
          y: d.y + d.dy * 0.1,
          dy: d.dy + 0.5, 
        })).filter(d => d.x >= 0 && d.x <= 100 && d.y >= 0 && d.y <= 100)
      );
    }, 50);

    return () => {
      clearInterval(interval);
      clearInterval(physicsInterval);
    };
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-10 opacity-70">
      {dots.map(d => (
        <div
          key={d.id}
          className="absolute rounded-none shadow-[1px_1px_0px_#000]"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `${d.size}px`,
            height: `${d.size}px`,
            backgroundColor: d.color,
          }}
        />
      ))}
    </div>
  );
};

/* 8-BIT SKULL ANIMATED CHANGER PIXELS INTERFACES */
const PixelSkull = () => {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setFrame(f => (f + 1) % 3);
    }, 450);
    return () => clearInterval(timer);
  }, []);

  const frame0 = [
    [0,0,1,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,1,0],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,1,1,1,1,1,1,1,1],
    [0,1,1,1,0,0,1,1,1,0],
    [0,1,1,0,1,1,0,1,1,0],
    [0,0,1,1,1,1,1,1,0,0],
    [0,0,1,0,1,0,1,0,0,0],
    [0,0,0,0,0,0,0,0,0,0],
  ];
  
  const frame1 = [
    [0,0,1,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,1,0],
    [1,1,2,1,1,1,1,2,1,1], 
    [1,1,2,1,1,1,1,2,1,1],
    [1,1,1,1,1,1,1,1,1,1],
    [0,1,1,1,0,0,1,1,1,0],
    [0,1,1,1,1,1,1,1,1,0],
    [0,0,1,1,1,1,1,1,0,0],
    [0,0,1,1,0,1,1,0,0,0],
    [0,0,0,0,0,0,0,0,0,0],
  ];

  const frame2 = [
    [0,0,1,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,1,0],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,0,1,1,1,1,0,1,1],
    [1,1,1,1,1,1,1,1,1,1],
    [0,1,1,1,1,1,1,1,1,0],
    [0,1,1,1,0,0,1,1,1,0],
    [0,0,1,0,1,0,1,0,0,0],
    [0,0,1,1,1,1,1,1,0,0],
    [0,0,0,0,0,0,0,0,0,0],
  ];

  const currentGrid = frame === 0 ? frame0 : frame === 1 ? frame1 : frame2;

  return (
    <div className="grid grid-cols-10 gap-[1px] w-20 h-20 mx-auto bg-neutral-900 p-1 border-2 border-red-600 shadow-[0_0_8px_#ef4444]">
      {currentGrid.flat().map((pixelVal, idx) => (
        <div
          key={idx}
          className={`w-full h-full aspect-square ${
            pixelVal === 1 ? "bg-white" :
            pixelVal === 2 ? "bg-red-500 animate-pulse" : "bg-neutral-950"
          }`}
        />
      ))}
    </div>
  );
};
