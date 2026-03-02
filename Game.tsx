import { useState, useCallback, useRef, useEffect } from "react";

const COLS = 60, ROWS = 20, WIN = 5;
const DIRS = [[1,0],[0,1],[1,1],[1,-1]];
const CELL = 22;

function createBoard() { return Array(ROWS * COLS).fill(null); }
function idx(r: number, c: number) { return r * COLS + c; }

function checkWin(board: (string | null)[], pos: number) {
    const player = board[pos];
    if (!player) return null;
    const r0 = Math.floor(pos / COLS), c0 = pos % COLS;
    for (const [dr, dc] of DIRS) {
        const cells = [pos];
        for (const s of [-1, 1]) {
            let r = r0 + s * dr, c = c0 + s * dc;
            while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[idx(r, c)] === player) {
                cells.push(idx(r, c));
                r += s * dr; c += s * dc;
            }
        }
        if (cells.length >= WIN) return cells;
    }
    return null;
}

export default function App() {
    const [history, setHistory] = useState([{ board: createBoard(), move: null as number | null, player: "X" }]);
    const [step, setStep] = useState(0);
    const [winCells, setWinCells] = useState<Set<number> | null>(null);
    const [winner, setWinner] = useState<string | null>(null);

    const boardRef = useRef<HTMLDivElement>(null);
    const histRef = useRef<HTMLDivElement>(null);

    const current = history[step];
    const board = current.board;

    // ====================== CLICK (Event Delegation - fix perf) ======================
    const handleClick = useCallback((pos: number) => {
        if (winner || board[pos]) return;

        const newBoard = board.slice();
        newBoard[pos] = current.player;

        const win = checkWin(newBoard, pos);
        const nextPlayer = current.player === "X" ? "O" : "X";

        setHistory(prev => {
            const newH = prev.slice(0, step + 1);
            newH.push({ board: newBoard, move: pos, player: nextPlayer });
            return newH;
        });
        setStep(step + 1);

        if (win) {
            setWinCells(new Set(win));
            setWinner(current.player);
        } else {
            setWinCells(null);
            setWinner(null);
        }
    }, [board, current.player, step, winner]);

    const jumpTo = useCallback((s: number) => {
        setStep(s);
        const h = history[s];
        if (h.move !== null) {
            const win = checkWin(h.board, h.move);
            if (win) {
                setWinCells(new Set(win));
                setWinner(h.board[h.move]!);
                return;
            }
        }
        setWinCells(null);
        setWinner(null);
    }, [history]);

    const reset = () => {
        if (history.length > 1 && !window.confirm("🔄 Chơi lại từ đầu?")) return;
        setHistory([{ board: createBoard(), move: null, player: "X" }]);
        setStep(0);
        setWinCells(null);
        setWinner(null);
    };

    // Scroll history smooth
    useEffect(() => {
        histRef.current?.scrollTo({ top: histRef.current.scrollHeight, behavior: "smooth" });
    }, [history.length]);

    // Center last move + clamp + smooth
    useEffect(() => {
        if (current.move === null || !boardRef.current) return;
        const r = Math.floor(current.move / COLS);
        const c = current.move % COLS;
        const el = boardRef.current;

        const targetX = c * CELL + CELL / 2;
        const targetY = r * CELL + CELL / 2;

        const maxLeft = el.scrollWidth - el.clientWidth;
        const maxTop = el.scrollHeight - el.clientHeight;

        el.scrollTo({
            left: Math.max(0, Math.min(maxLeft, targetX - el.clientWidth / 2)),
            top: Math.max(0, Math.min(maxTop, targetY - el.clientHeight / 2)),
            behavior: "smooth"
        });
    },  [step, current.move]);

    const statusText = winner
        ? `🏆 Người chơi ${winner} thắng!`
        : board.every(v => v !== null)
            ? "🤝 Hòa!"
            : `Đến Lượt: ${current.player === "X" ? "❌ X" : "⭕ O"}`;

    return (
        <div className="flex flex-col h-screen bg-gray-950 text-white select-none">
            {/* Header giữ nguyên */}
            <div className="flex items-center justify-between px-6 py-3 bg-gray-900 border-b border-gray-700 shrink-0">
                <div className="flex items-center gap-3">
          <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            Game Tic‑Tac‑Toe 60×30 được code bằng React.
          </span>
                    <span className="text-xs bg-gray-700 rounded px-2 py-0.5 text-gray-300"> 5 ô liên tiếp là win</span>
                </div>
                <div className="flex items-center gap-4">
          <span className={`font-bold text-lg px-4 py-1 rounded-full ${winner ? "bg-yellow-500 text-black animate-pulse" : "bg-gray-700 text-white"}`}>
            {statusText}
          </span>
                    <button onClick={reset} className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-1.5 rounded-lg transition">
                        🔄 Chơi lại
                    </button>
                </div>
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Board - Event Delegation */}
                <div ref={boardRef} className="flex-1 overflow-auto bg-gray-950 p-4">
                    <div
                        style={{ width: COLS * CELL, height: ROWS * CELL, position: "relative" }}
                        className="border border-gray-600"
                        onClick={(e) => {
                            if (winner) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const x = e.clientX - rect.left;
                            const y = e.clientY - rect.top;
                            const c = Math.floor(x / CELL);
                            const r = Math.floor(y / CELL);
                            if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
                                handleClick(idx(r, c));
                            }
                        }}
                    >
                        {/* Grid lines */}
                        <svg style={{ position: "absolute", inset: 0, pointerEvents: "none" }} width="100%" height="100%">
                            {Array.from({ length: ROWS + 1 }, (_, i) => (
                                <line key={`h${i}`} x1="0" y1={i * CELL} x2={COLS * CELL} y2={i * CELL} stroke="#1f2937" strokeWidth="0.5" />
                            ))}
                            {Array.from({ length: COLS + 1 }, (_, i) => (
                                <line key={`v${i}`} x1={i * CELL} y1="0" x2={i * CELL} y2={ROWS * CELL} stroke="#1f2937" strokeWidth="0.5" />
                            ))}
                        </svg>

                        {/* Cells - đã fix render kép + cursor + hover */}
                        {board.map((val, i) => {
                            const r = Math.floor(i / COLS);
                            const c = i % COLS;
                            const isWin = winCells?.has(i) ?? false;
                            const isLast = current.move === i;

                            return (
                                <div
                                    key={i}
                                    style={{
                                        position: "absolute",
                                        left: c * CELL,
                                        top: r * CELL,
                                        width: CELL,
                                        height: CELL,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: 15,
                                        fontWeight: 900,
                                        background: isWin
                                            ? (val === "X" ? "#7c3aed" : "#0891b2")
                                            : isLast ? "#1e293b" : "transparent",
                                        color: val === "X"
                                            ? (isWin ? "#f0abfc" : "#a78bfa")
                                            : val === "O"
                                                ? (isWin ? "#67e8f9" : "#38bdf8")
                                                : "transparent",
                                        cursor: val || winner ? "default" : "pointer",
                                        transition: "all 0.2s",
                                        zIndex: 1,
                                    }}
                                    className={!val && !winner ? "hover:bg-gray-800" : ""}
                                >
                                    {val}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* History Panel - giữ nguyên + smooth scroll đã fix */}
                <div className="w-52 shrink-0 flex flex-col bg-gray-900 border-l border-gray-700">
                    <div className="px-4 py-3 border-b border-gray-700 font-bold text-sm text-gray-300 flex items-center gap-2">
                        📜 Lịch sử nước đi:
                        <span className="ml-auto text-xs bg-gray-700 rounded px-1.5"> {history.length - 1}</span>
                    </div>
                    <div ref={histRef} className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
                        {history.map((h, s) => {
                            const isCurrent = s === step;
                            const r = h.move !== null ? Math.floor(h.move / COLS) + 1 : null;
                            const c = h.move !== null ? (h.move % COLS) + 1 : null;
                            const prevPlayer = s === 0 ? null : history[s - 1].player;

                            return (
                                <button
                                    key={s}
                                    onClick={() => jumpTo(s)}
                                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-mono transition ${
                                        isCurrent ? "bg-cyan-700 text-white font-bold" : "bg-gray-800 hover:bg-gray-700 text-gray-300"
                                    }`}
                                >
                                    {s === 0 ? (
                                        <span>🚀 Bắt đầu</span>
                                    ) : (
                                        <span>
                      <span className={prevPlayer === "X" ? "text-purple-400" : "text-cyan-400"}>
                        {prevPlayer}
                      </span>
                                            {" "}→ ({c}, {r})
                    </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                    <div className="px-3 py-3 border-t border-gray-700">
                        <div className="text-xs text-gray-500 text-center">
                            Nhấn vào nước đi để quay lại
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}