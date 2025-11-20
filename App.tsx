import React, { useState, useCallback, useEffect, useRef } from 'react';
import { BoardState, Player, Move } from './types';
import { createEmptyBoard, isValidMove, checkWinner, checkDraw } from './services/gameLogic';
import { getBestMove } from './services/geminiService';
import Board from './components/Board';
import { RotateCcw, User, Bot, Trophy, BrainCircuit, AlertCircle } from 'lucide-react';

const App: React.FC = () => {
  const [gameMode, setGameMode] = useState<'PvP' | 'PvAI'>('PvAI');
  const [board, setBoard] = useState<BoardState>(createEmptyBoard());
  const [currentPlayer, setCurrentPlayer] = useState<Player>('black');
  const [winner, setWinner] = useState<Player | 'draw' | null>(null);
  const [winningLine, setWinningLine] = useState<Move[] | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiReasoning, setAiReasoning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Ref to prevent double-firing effects in strict mode or race conditions
  const gameInProgress = useRef(true);

  const resetGame = useCallback(() => {
    setBoard(createEmptyBoard());
    setCurrentPlayer('black');
    setWinner(null);
    setWinningLine(null);
    setLastMove(null);
    setAiReasoning(null);
    setError(null);
    gameInProgress.current = true;
  }, []);

  const handleModeChange = (mode: 'PvP' | 'PvAI') => {
    setGameMode(mode);
    resetGame();
  };

  const makeMove = useCallback((row: number, col: number) => {
    if (winner || !gameInProgress.current) return;
    
    setBoard(prev => {
      const newBoard = prev.map(r => [...r]);
      newBoard[row][col] = currentPlayer;
      
      // Check win condition immediately after state update calculation would be cleaner
      // but we need the new board for logic.
      const { winner: newWinner, line } = checkWinner(newBoard, { row, col }, currentPlayer);
      
      if (newWinner) {
        setWinner(newWinner);
        setWinningLine(line);
        gameInProgress.current = false;
      } else if (checkDraw(newBoard)) {
        setWinner('draw');
        gameInProgress.current = false;
      } else {
        setCurrentPlayer(prevPlayer => prevPlayer === 'black' ? 'white' : 'black');
      }
      
      return newBoard;
    });
    
    setLastMove({ row, col });
    setError(null);
  }, [currentPlayer, winner]);

  const handleCellClick = useCallback((row: number, col: number) => {
    if (winner || isAiThinking) return;
    if (!isValidMove(board, row, col)) return;

    makeMove(row, col);
  }, [board, winner, isAiThinking, makeMove]);

  // AI Turn Effect
  useEffect(() => {
    const runAiTurn = async () => {
      if (gameMode === 'PvAI' && currentPlayer === 'white' && !winner && gameInProgress.current) {
        setIsAiThinking(true);
        try {
          const aiMove = await getBestMove(board, 'white');
          
          if (aiMove) {
            // Artificial delay for better UX if API is too fast (rare, but feels better)
            // And checks if the game is still going (user hasn't reset)
            if (gameInProgress.current) {
               setAiReasoning(aiMove.reasoning);
               if (isValidMove(board, aiMove.row, aiMove.col)) {
                   makeMove(aiMove.row, aiMove.col);
               } else {
                   // Fallback: Find first empty spot if AI hallucinates (should utilize robust fallback in prod)
                   setError("AI suggested an invalid move. Please reset or try again.");
               }
            }
          } else {
             setError("AI failed to respond. Please check API key or connection.");
          }
        } catch (e) {
           setError("Something went wrong with the AI.");
        } finally {
          setIsAiThinking(false);
        }
      }
    };

    runAiTurn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPlayer, gameMode, winner]); // Only trigger when player changes to white

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col items-center py-2 px-2 font-sans text-stone-800">
      
      {/* Compact Header */}
      <header className="mb-2 text-center flex items-center gap-3">
        <div className="flex items-center gap-2">
            <BrainCircuit className="w-6 h-6 text-amber-600" />
            <h1 className="text-xl font-bold tracking-tight text-stone-800">
            Zen Gomoku
            </h1>
        </div>
        <div className="text-stone-400 text-sm">|</div>
        <p className="text-stone-500 text-xs">
          {gameMode === 'PvAI' ? "vs Gemini AI" : "PvP Local"}
        </p>
      </header>

      {/* Compact Controls & Status Bar */}
      <div className="w-full max-w-[800px] flex gap-2 mb-2 items-stretch">
        
        {/* Status Card */}
        <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-stone-200 flex-1 flex items-center justify-between">
           <div className="flex items-center gap-4">
              {winner ? (
                  <div className="flex items-center gap-2 text-amber-600">
                     <Trophy className="w-5 h-5" />
                     <span className="font-bold text-sm sm:text-base">
                        {winner === 'draw' ? "Draw!" : `${winner === 'black' ? 'Black' : 'White'} Wins!`}
                     </span>
                  </div>
              ) : (
                  <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full border ${currentPlayer === 'black' ? 'bg-black border-black' : 'bg-white border-stone-300'}`}></div>
                          <span className="text-sm font-semibold capitalize">{currentPlayer}</span>
                          {isAiThinking && (
                             <span className="ml-2 text-xs text-amber-600 flex items-center gap-1 animate-pulse">
                               <BrainCircuit size={12} /> Thinking...
                             </span>
                          )}
                      </div>
                  </div>
              )}
           </div>

           <div className="flex items-center gap-2">
                {/* Mode Switcher - Mini */}
                <div className="flex bg-stone-100 rounded p-0.5">
                    <button
                        onClick={() => handleModeChange('PvAI')}
                        className={`p-1.5 rounded transition-all ${gameMode === 'PvAI' ? 'bg-white shadow text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
                        title="Play vs AI"
                    >
                        <Bot size={16} />
                    </button>
                    <button
                        onClick={() => handleModeChange('PvP')}
                        className={`p-1.5 rounded transition-all ${gameMode === 'PvP' ? 'bg-white shadow text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
                        title="Local PvP"
                    >
                        <User size={16} />
                    </button>
                </div>

                <button 
                    onClick={resetGame}
                    className="p-1.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors"
                    title="Reset Game"
                >
                    <RotateCcw size={16} />
                </button>
           </div>
        </div>
      </div>

      {/* AI Reasoning Display (Overlay or compact) */}
      {aiReasoning && gameMode === 'PvAI' && !winner && (
        <div className="w-full max-w-[800px] mb-2 text-xs text-amber-800 text-center px-2 truncate">
            <span className="font-bold">Gemini:</span> {aiReasoning}
        </div>
      )}

      {/* Game Board Container - Grows to fill space */}
      <div className="w-full flex justify-center flex-1 items-center overflow-hidden">
        <Board 
            board={board} 
            lastMove={lastMove}
            winningLine={winningLine}
            onCellClick={handleCellClick}
            disabled={!!winner || isAiThinking}
        />
      </div>

    </div>
  );
};

export default App;