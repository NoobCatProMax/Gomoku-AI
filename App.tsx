import React, { useState, useCallback, useEffect, useRef } from 'react';
import { BoardState, Player, Move } from './types';
import { createEmptyBoard, isValidMove, checkWinner, checkDraw } from './services/gameLogic';
import { getBestMove } from './services/geminiService';
import Board from './components/Board';
import { RotateCcw, User, Bot, Trophy, BrainCircuit } from 'lucide-react';

const App: React.FC = () => {
  const [gameMode, setGameMode] = useState<'PvP' | 'PvAI'>('PvAI');
  const [userColor, setUserColor] = useState<Player>('black');
  const [board, setBoard] = useState<BoardState>(createEmptyBoard());
  const [currentPlayer, setCurrentPlayer] = useState<Player>('black');
  const [winner, setWinner] = useState<Player | 'draw' | null>(null);
  const [winningLine, setWinningLine] = useState<Move[] | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiReasoning, setAiReasoning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // AI plays the opposite color of the user
  const aiColor = userColor === 'black' ? 'white' : 'black';

  // Ref to prevent double-firing effects in strict mode or race conditions
  const gameInProgress = useRef(true);

  const resetGame = useCallback(() => {
    setBoard(createEmptyBoard());
    setCurrentPlayer('black'); // Black always moves first in Gomoku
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

  const handleColorChange = (color: Player) => {
    setUserColor(color);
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
    
    // In PvAI, only allow move if it's user's turn
    if (gameMode === 'PvAI' && currentPlayer !== userColor) return;
    
    if (!isValidMove(board, row, col)) return;

    // Clear reasoning when user moves to make it feel like a new turn
    setAiReasoning(null);
    makeMove(row, col);
  }, [board, winner, isAiThinking, makeMove, gameMode, currentPlayer, userColor]);

  // AI Turn Effect
  useEffect(() => {
    const runAiTurn = async () => {
      // Check if it is AI's turn: PvAI mode AND current player is the AI's color
      if (gameMode === 'PvAI' && currentPlayer === aiColor && !winner && gameInProgress.current) {
        setIsAiThinking(true);
        try {
          // Pass aiColor so the AI knows who it is playing as
          const aiMove = await getBestMove(board, aiColor);
          
          if (aiMove) {
            if (gameInProgress.current) {
               setAiReasoning(aiMove.reasoning);
               if (isValidMove(board, aiMove.row, aiMove.col)) {
                   makeMove(aiMove.row, aiMove.col);
               } else {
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
  }, [currentPlayer, gameMode, winner, aiColor]);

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
        <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-stone-200 flex-1 flex items-center justify-between min-h-[50px]">
           <div className="flex items-center gap-3 flex-1 min-w-0">
              {winner ? (
                  <div className="flex items-center gap-2 text-amber-600 whitespace-nowrap">
                     <Trophy className="w-5 h-5" />
                     <span className="font-bold text-sm sm:text-base">
                        {winner === 'draw' ? "Draw!" : `${winner === 'black' ? 'Black' : 'White'} Wins!`}
                     </span>
                  </div>
              ) : (
                  <div className="flex items-center gap-3 w-full overflow-hidden">
                      {/* Current Player Indicator */}
                      <div className="flex items-center gap-2 whitespace-nowrap flex-shrink-0">
                          <div className={`w-3 h-3 rounded-full border ${currentPlayer === 'black' ? 'bg-black border-black' : 'bg-white border-stone-300'}`}></div>
                          <span className="text-sm font-semibold capitalize hidden sm:inline">{currentPlayer}</span>
                      </div>

                      {/* AI Status / Reasoning Area */}
                      <div className="flex items-center gap-2 text-xs text-stone-600 border-l pl-3 ml-1 border-stone-200 overflow-hidden">
                          {isAiThinking ? (
                            <span className="flex items-center gap-1 text-amber-600 animate-pulse font-medium">
                               <BrainCircuit size={14} /> Thinking...
                            </span>
                          ) : aiReasoning && gameMode === 'PvAI' ? (
                            <span className="flex items-center gap-1 text-amber-700 truncate font-medium" title={aiReasoning}>
                               <BrainCircuit size={14} className="flex-shrink-0" /> {aiReasoning}
                            </span>
                          ) : (
                             <span className="text-stone-400 italic truncate">
                                {gameMode === 'PvAI' && currentPlayer === userColor ? "Your turn" : "Waiting..."}
                             </span>
                          )}
                      </div>
                  </div>
              )}
           </div>

           <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                {/* Color Picker (Only PvAI) */}
                {gameMode === 'PvAI' && !winner && (
                    <div className="flex bg-stone-100 rounded p-0.5 mr-2 items-center hidden sm:flex">
                         <span className="text-[10px] text-stone-400 px-1 uppercase font-bold tracking-wider select-none">You</span>
                         <button 
                            onClick={() => handleColorChange('black')}
                            className={`w-6 h-6 flex items-center justify-center rounded transition-all ${userColor === 'black' ? 'bg-white shadow ring-1 ring-black/5' : 'opacity-40 hover:opacity-100'}`}
                            title="Play as Black (Goes First)"
                         >
                            <div className="w-3 h-3 rounded-full bg-black border border-black"></div>
                         </button>
                         <button 
                            onClick={() => handleColorChange('white')}
                            className={`w-6 h-6 flex items-center justify-center rounded transition-all ${userColor === 'white' ? 'bg-white shadow ring-1 ring-black/5' : 'opacity-40 hover:opacity-100'}`}
                            title="Play as White (Goes Second)"
                         >
                            <div className="w-3 h-3 rounded-full bg-white border border-stone-300"></div>
                         </button>
                    </div>
                )}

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