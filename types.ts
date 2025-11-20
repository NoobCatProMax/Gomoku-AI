export type Player = 'black' | 'white';
export type CellValue = Player | null;
export type BoardState = CellValue[][];

export interface Move {
  row: number;
  col: number;
}

export interface GameState {
  board: BoardState;
  currentPlayer: Player;
  winner: Player | 'draw' | null;
  winningLine: Move[] | null;
  lastMove: Move | null;
  history: Move[];
}

export interface AIResponse {
  row: number;
  col: number;
  reasoning: string;
}
