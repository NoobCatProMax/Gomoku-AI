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

  return (
    <div className="relative flex flex-col items-center justify-center">
        {/* Main Board Body */}
        <div className="wood-texture p-1 sm:p-3 rounded shadow-2xl border-b-[6px] border-r-[6px] border-[#704828] relative select-none">
            
            {/* Inner border for detail */}
            <div className="border border-amber-900/20">
                <div 
                    className="grid gap-0 mx-auto"
                    style={{ 
                        gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
                        width: 'min(92vw, calc(100vh - 220px))',
                        maxWidth: '1200px',
                        aspectRatio: '1/1',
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