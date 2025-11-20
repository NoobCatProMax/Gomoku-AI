import React from 'react';
import { BoardState, Move } from '../types';
import { BOARD_SIZE } from '../services/gameLogic';
import Cell from './Cell';

interface BoardProps {
  board: BoardState;
  lastMove: Move | null;
  winningLine: Move[] | null;
  onCellClick: (row: number, col: number) => void;
  disabled: boolean;
}

const Board: React.FC<BoardProps> = ({ board, lastMove, winningLine, onCellClick, disabled }) => {
  
  const isWinningCell = (r: number, c: number) => {
    if (!winningLine) return false;
    return winningLine.some(move => move.row === r && move.col === c);
  };

  const isLastMove = (r: number, c: number) => {
    return lastMove?.row === r && lastMove?.col === c;
  };

  // SVG Grid generation logic
  // Coordinate system: 0 to 1500. 
  // Each cell is 100 units. 
  // Lines are at centers: 50, 150, 250 ... 1450.
  const gridSize = BOARD_SIZE * 100;
  const lines = [];
  for (let i = 0; i < BOARD_SIZE; i++) {
    const pos = 50 + i * 100;
    // Horizontal line
    lines.push(
        <line key={`h-${i}`} x1="50" y1={pos} x2={gridSize - 50} y2={pos} stroke="#44403c" strokeWidth="2" />
    );
    // Vertical line
    lines.push(
        <line key={`v-${i}`} x1={pos} y1="50" x2={pos} y2={gridSize - 50} stroke="#44403c" strokeWidth="2" />
    );
  }

  // Star points (Hoshi) at 3,3; 3,11; 7,7; 11,3; 11,11 (indices)
  // Coordinates: index * 100 + 50
  const starPoints = [
      {r: 3, c: 3}, {r: 3, c: 11},
      {r: 7, c: 7},
      {r: 11, c: 3}, {r: 11, c: 11}
  ].map((p, i) => (
      <circle 
        key={`star-${i}`} 
        cx={50 + p.c * 100} 
        cy={50 + p.r * 100} 
        r="8" 
        fill="#44403c" 
      />
  ));

  return (
    <div className="relative flex flex-col items-center justify-center">
        {/* Main Board Body */}
        <div className="wood-texture p-2 sm:p-3 rounded shadow-2xl border-b-[6px] border-r-[6px] border-[#704828] relative select-none">
            
            {/* Inner container for Grid + Cells */}
            <div 
                className="relative mx-auto"
                style={{ 
                    width: 'min(92vw, calc(100vh - 220px))',
                    maxWidth: '1200px',
                    aspectRatio: '1/1',
                }}
            >
                {/* 1. SVG Grid Layer (Behind stones) */}
                <svg 
                    viewBox={`0 0 ${gridSize} ${gridSize}`} 
                    className="absolute top-0 left-0 w-full h-full z-0 pointer-events-none"
                >
                    {lines}
                    {starPoints}
                </svg>

                {/* 2. Cell Grid Layer (Stones & Interaction) */}
                <div 
                    className="grid w-full h-full relative z-10"
                    style={{ 
                        gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)`,
                    }}
                >
                    {board.map((row, rowIndex) => (
                        row.map((cellValue, colIndex) => (
                            <Cell
                                key={`${rowIndex}-${colIndex}`}
                                row={rowIndex}
                                col={colIndex}
                                value={cellValue}
                                isLastMove={isLastMove(rowIndex, colIndex)}
                                isWinningCell={isWinningCell(rowIndex, colIndex)}
                                onClick={() => onCellClick(rowIndex, colIndex)}
                                disabled={disabled}
                            />
                        ))
                    ))}
                </div>
            </div>
        </div>
    </div>
  );
};

export default Board;