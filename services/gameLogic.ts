import { BoardState, Move, Player } from '../types';

export const BOARD_SIZE = 15;

export const createEmptyBoard = (): BoardState => {
  return Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
};

export const isValidMove = (board: BoardState, row: number, col: number): boolean => {
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return false;
  return board[row][col] === null;
};

export const checkWinner = (board: BoardState, lastMove: Move, player: Player): { winner: Player | null; line: Move[] | null } => {
  const { row, col } = lastMove;
  const directions = [
    [0, 1],  // Horizontal
    [1, 0],  // Vertical
    [1, 1],  // Diagonal \
    [1, -1], // Diagonal /
  ];

  for (const [dr, dc] of directions) {
    let count = 1;
    const line: Move[] = [{ row, col }];

    // Check forward
    for (let i = 1; i < 5; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
        count++;
        line.push({ row: r, col: c });
      } else {
        break;
      }
    }

    // Check backward
    for (let i = 1; i < 5; i++) {
      const r = row - dr * i;
      const c = col - dc * i;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
        count++;
        line.push({ row: r, col: c });
      } else {
        break;
      }
    }

    if (count >= 5) {
      return { winner: player, line };
    }
  }

  return { winner: null, line: null };
};

export const checkDraw = (board: BoardState): boolean => {
  return board.every(row => row.every(cell => cell !== null));
};

// --- Advanced Pattern Recognition ---

interface MoveImpact {
  isWin: boolean;
  open4s: number;      // "Live 4"
  dead4s: number;      // "Dead 4" (requires block)
  open3s: number;      // "Live 3"
}

// Helper to get a string representation of a line centered at (row,col)
// 1 = self, 2 = opponent, 0 = empty, 3 = out of bounds
const getLineString = (board: BoardState, row: number, col: number, dr: number, dc: number, player: Player): string => {
  let str = "";
  const opponent = player === 'black' ? 'white' : 'black';
  
  // Look 4 steps back and 4 steps forward (total 9 cells window)
  for (let i = -4; i <= 4; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
      str += "3";
    } else if (r === row && c === col) {
      str += "1"; // The move itself is always "self" for pattern matching
    } else {
      const cell = board[r][c];
      if (cell === player) str += "1";
      else if (cell === opponent) str += "2";
      else str += "0";
    }
  }
  return str;
};

const evaluateMove = (board: BoardState, row: number, col: number, player: Player): MoveImpact => {
  let isWin = false;
  let open4s = 0;
  let dead4s = 0;
  let open3s = 0;

  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (const [dr, dc] of directions) {
    const line = getLineString(board, row, col, dr, dc, player);

    // 1. Check WIN (5 in a row)
    if (line.includes("11111")) {
      isWin = true;
      break; // No need to check other lines if we won
    }

    // 2. Check Open 4 (Live 4) - "011110"
    if (line.includes("011110")) {
      open4s++;
      continue;
    }

    // 3. Check Dead 4 (Blocked on one side or split)
    // Basic Dead 4: 211110, 011112, 311110 (wall), etc.
    // Split 4: 10111, 11011, 11101
    // Note: We use regex to find variations. '1' is our stone.
    const dead4Regex = /((?<!1)(11110|01111)(?!1))|((?<!1)(10111|11011|11101)(?!1))/;
    if (dead4Regex.test(line)) {
      dead4s++;
      continue;
    }

    // 4. Check Open 3 (Live 3)
    // Patterns: 01110 (and able to grow), 010110, 011010
    // Must be surrounded by empty space roughly
    // Strict Open 3: 001110, 011100, 010110, 011010
    const open3Regex = /011100|001110|010110|011010/;
    if (open3Regex.test(line)) {
      open3s++;
    }
  }

  return { isWin, open4s, dead4s, open3s };
};

export type CriticalMoveType = 
  | 'win' 
  | 'blockWin' 
  | 'winNext' // Create Open 4
  | 'blockOpen4' 
  | 'blockDouble4' 
  | 'block43' // Block 4 and 3
  | 'blockDouble3' 
  | 'strategicDouble3';

export const findCriticalMove = (board: BoardState, player: Player): { move: Move, type: CriticalMoveType } | null => {
  const opponent: Player = player === 'black' ? 'white' : 'black';
  
  // Candidates
  let winMove: Move | null = null;
  let blockWinMove: Move | null = null;
  let createOpen4Move: Move | null = null;
  let blockOpen4Move: Move | null = null;
  let blockDouble4Move: Move | null = null;
  let block43Move: Move | null = null;
  let blockDouble3Move: Move | null = null;
  let createDouble3Move: Move | null = null;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === null) {
        // Analyze SELF moves (Attack)
        const myStats = evaluateMove(board, r, c, player);
        
        if (myStats.isWin) winMove = { row: r, col: c };
        else if (myStats.open4s > 0 && !createOpen4Move) createOpen4Move = { row: r, col: c };
        else if (myStats.open3s >= 2 && !createDouble3Move) createDouble3Move = { row: r, col: c };

        // Analyze OPPONENT moves (Defense)
        // We pretend the opponent plays here to see what they would get
        const oppStats = evaluateMove(board, r, c, opponent);
        
        if (oppStats.isWin) blockWinMove = { row: r, col: c };
        else if (oppStats.open4s > 0) blockOpen4Move = { row: r, col: c };
        else {
           // Complex threats
           const total4s = oppStats.open4s + oppStats.dead4s;
           
           // Double 4 (two 4s of any kind is deadly)
           if (total4s >= 2 && !blockDouble4Move) blockDouble4Move = { row: r, col: c };
           
           // 4-3 (One 4 and One Open 3)
           else if (total4s >= 1 && oppStats.open3s >= 1 && !block43Move) block43Move = { row: r, col: c };
           
           // Double 3
           else if (oppStats.open3s >= 2 && !blockDouble3Move) blockDouble3Move = { row: r, col: c };
        }
      }
    }
  }

  // --- Priority Hierarchy (Strict) ---

  // 1. Win Immediately
  if (winMove) return { move: winMove, type: 'win' };

  // 2. Block Opponent Win (Opponent has 4)
  if (blockWinMove) return { move: blockWinMove, type: 'blockWin' };

  // 3. Create Open 4 (Guaranteed Win Next Turn)
  if (createOpen4Move) return { move: createOpen4Move, type: 'winNext' };

  // 4. Block Opponent Open 4 (Prevent their guaranteed win)
  if (blockOpen4Move) return { move: blockOpen4Move, type: 'blockOpen4' };

  // 5. Block Double 4 (Prevent 4-4 tactic)
  if (blockDouble4Move) return { move: blockDouble4Move, type: 'blockDouble4' };

  // 6. Block 4-3 (Prevent 4-3 tactic)
  if (block43Move) return { move: block43Move, type: 'block43' };

  // 7. Block Double 3 (Prevent 3-3 tactic)
  if (blockDouble3Move) return { move: blockDouble3Move, type: 'blockDouble3' };

  // 8. Create Strategic Double 3 (Attack)
  if (createDouble3Move) return { move: createDouble3Move, type: 'strategicDouble3' };

  return null;
};