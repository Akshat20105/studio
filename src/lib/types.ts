export type Role = 'mafia' | 'doctor' | 'cop' | 'civilian';

export interface Player {
  id: string;
  name: string;
  role: Role | null;
  isAlive: boolean;
  isHost: boolean;
  votes: number;
}

export interface GameMessage {
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export type GamePhase =
  | 'lobby'
  | 'opening'
  | 'day'
  | 'voting'
  | 'night'
  | 'ended';

export interface NightAction {
  sourceId: string;
  targetId: string;
}

export interface GameState {
  gameId: string;
  players: Player[];
  phase: GamePhase;
  narration: string;
  messages: GameMessage[];
  dayNumber: number;
  winner: 'mafia' | 'civilians' | null;
  nightActions: {
    mafia: NightAction[];
    doctor: NightAction | null;
    cop: NightAction | null;
  };
  votes: { [voterId: string]: string };
}

export interface PlayerInfo {
    playerId: string;
    playerName: string;
}
