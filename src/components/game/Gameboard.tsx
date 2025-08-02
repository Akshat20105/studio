'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type {
  GameState,
  Player,
  PlayerInfo,
  Role,
  GameMessage,
} from '@/lib/types';
import {
  generateOpeningRemarks,
  narrateGameEvent,
} from '@/app/game/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { RoleIcon } from './icons';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Copy, Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 10;

// Gameboard component and its sub-components
export function Gameboard({ gameId }: { gameId: string }) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerInfo, setPlayerInfo] = useState<PlayerInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  const updateGameState = useCallback(
    (newState: GameState | ((prevState: GameState | null) => GameState | null)) => {
      const getNewState = () => {
        if (typeof newState === 'function') {
          let result: GameState | null = null;
          setGameState(prev => {
            result = newState(prev);
            return result;
          });
          return result;
        }
        setGameState(newState);
        return newState;
      }
      
      const updatedState = getNewState();

      if (updatedState) {
        localStorage.setItem(
          `gameState-${gameId}`,
          JSON.stringify(updatedState)
        );
        // Dispatch storage event to notify other tabs
        window.dispatchEvent(new Event('storage'));
      }
    },
    [gameId]
  );

  useEffect(() => {
    try {
      const storedPlayerInfo = localStorage.getItem(`playerInfo-${gameId}`);
      if (!storedPlayerInfo) {
        toast({
          title: 'Error',
          description: 'Player information not found. Returning to home.',
          variant: 'destructive',
        });
        router.push('/');
        return;
      }
      const pInfo = JSON.parse(storedPlayerInfo);
      setPlayerInfo(pInfo);

      const storedGameState = localStorage.getItem(`gameState-${gameId}`);
      if (storedGameState) {
        const state: GameState = JSON.parse(storedGameState);
        if (!state.players.some((p: Player) => p.id === pInfo.playerId)) {
          if (state.players.length >= MAX_PLAYERS) {
            toast({
              title: 'Game Full',
              description: 'This game has reached the maximum number of players.',
              variant: 'destructive',
            });
            router.push('/');
            return;
          }
           if (state.phase !== 'lobby') {
            toast({
              title: 'Game in Progress',
              description: 'Cannot join a game that has already started.',
              variant: 'destructive',
            });
            router.push('/');
            return;
          }
          const newPlayer: Player = {
            id: pInfo.playerId,
            name: pInfo.playerName,
            role: null,
            isAlive: true,
            isHost: false,
            votes: 0,
          };
          const newState = {...state, players: [...state.players, newPlayer]};
          localStorage.setItem(`gameState-${gameId}`, JSON.stringify(newState));
          setGameState(newState);
          window.dispatchEvent(new Event('storage'));
        } else {
          setGameState(state);
        }
      } else {
        const newPlayer: Player = {
          id: pInfo.playerId,
          name: pInfo.playerName,
          role: null,
          isAlive: true,
          isHost: true,
          votes: 0,
        };
        const initialGameState: GameState = {
          gameId,
          players: [newPlayer],
          phase: 'lobby',
          narration: 'Waiting for players to join...',
          messages: [],
          dayNumber: 0,
          winner: null,
          nightActions: { mafia: [], doctor: null, cop: null },
          votes: {},
        };
        localStorage.setItem(`gameState-${gameId}`, JSON.stringify(initialGameState));
        setGameState(initialGameState);
        window.dispatchEvent(new Event('storage'));
      }
    } catch (error) {
      console.error('Failed to initialize game state:', error);
      toast({
        title: 'Error',
        description: 'Could not load game. Data might be corrupted.',
        variant: 'destructive',
      });
      router.push('/');
    } finally {
      setIsLoading(false);
    }

    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === `gameState-${gameId}`) {
            const storedState = localStorage.getItem(`gameState-${gameId}`);
            if (storedState) {
                setGameState(JSON.parse(storedState));
            }
        }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [gameId, router, toast]);
  
  const currentPlayer = useMemo(() => {
    return gameState?.players.find((p) => p.id === playerInfo?.playerId) ?? null;
  }, [gameState, playerInfo]);
  
  if (isLoading || !gameState || !currentPlayer) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="font-headline text-2xl">Loading Shadow Syndicate...</div>
        <div className="w-64 h-2 mt-4 bg-primary/20 rounded-full overflow-hidden">
            <div className="w-full h-full bg-primary animate-pulse"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("min-h-screen w-full p-4 md:p-8 phase-transition", gameState.phase === 'night' ? 'bg-night' : 'bg-day')}>
      <AnimatePresence mode="wait">
        {gameState.phase === 'lobby' && (
          <Lobby
            gameState={gameState}
            updateGameState={updateGameState}
            currentPlayer={currentPlayer}
          />
        )}
        {(gameState.phase !== 'lobby' && gameState.phase !== 'ended') && (
          <GameView
            gameState={gameState}
            updateGameState={updateGameState}
            currentPlayer={currentPlayer}
          />
        )}
        {gameState.phase === 'ended' && (
           <EndScreen gameState={gameState} router={useRouter()} />
        )}
      </AnimatePresence>
    </div>
  );
}

// Lobby Component
function Lobby({ gameState, updateGameState, currentPlayer }: { gameState: GameState; updateGameState: (gs: GameState | ((prevState: GameState | null) => GameState | null)) => void; currentPlayer: Player; }) {
  const { toast } = useToast();
  const [isStarting, setIsStarting] = useState(false);

  const handleCopyId = () => {
    navigator.clipboard.writeText(gameState.gameId);
    toast({ title: 'Copied!', description: 'Game ID copied to clipboard.' });
  };
  
  const assignRoles = (players: Player[]): Player[] => {
    const roles: Role[] = [];
    const numPlayers = players.length;

    if (numPlayers < MIN_PLAYERS) return players;

    // Example role distribution
    const numMafia = Math.floor(numPlayers / 4) || 1;
    const numDoctor = numPlayers >= 5 ? 1 : 0;
    const numCop = numPlayers >= 6 ? 1 : 0;

    for (let i = 0; i < numMafia; i++) roles.push('mafia');
    if (numDoctor) roles.push('doctor');
    if (numCop) roles.push('cop');
    while (roles.length < numPlayers) roles.push('civilian');

    // Shuffle roles
    for (let i = roles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [roles[i], roles[j]] = [roles[j], roles[i]];
    }

    return players.map((player, index) => ({ ...player, role: roles[index] }));
  };

  const handleStartGame = async () => {
    if (gameState.players.length < MIN_PLAYERS) {
      toast({ title: 'Not enough players', description: `You need at least ${MIN_PLAYERS} players to start.`, variant: 'destructive' });
      return;
    }
    setIsStarting(true);
    try {
      const playersWithRoles = assignRoles(gameState.players);
      const { openingRemarks } = await generateOpeningRemarks({ numberOfPlayers: playersWithRoles.length });
      
      updateGameState({
        ...gameState,
        players: playersWithRoles,
        phase: 'opening',
        narration: openingRemarks,
        messages: [{ senderId: 'GM', senderName: 'Game Master', text: openingRemarks, timestamp: Date.now() }],
        dayNumber: 1,
      });

    } catch (error) {
      console.error(error);
      toast({ title: 'Error starting game', description: 'Could not connect to the AI Game Master. Please try again.', variant: 'destructive' });
      setIsStarting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-4xl mx-auto flex flex-col items-center justify-center min-h-screen">
      <h1 className="font-headline text-6xl mb-4">Lobby</h1>
      <Card className="w-full mb-8 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-center">Game ID</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <div className="flex items-center justify-center gap-4">
            <p className="font-mono text-4xl tracking-widest text-primary">{gameState.gameId}</p>
            <Button variant="ghost" size="icon" onClick={handleCopyId}><Copy /></Button>
          </div>
          <p className="text-muted-foreground mt-2">Share this ID with other players to join.</p>
        </CardContent>
      </Card>

      <Card className="w-full bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle>Players ({gameState.players.length}/{MAX_PLAYERS})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {gameState.players.map(p => (
              <div key={p.id} className="p-4 bg-secondary rounded-lg text-center font-semibold">
                {p.name} {p.isHost && <Badge variant="outline" className="ml-2">Host</Badge>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      {currentPlayer.isHost && (
        <Button onClick={handleStartGame} disabled={isStarting || gameState.players.length < MIN_PLAYERS} className="mt-8 w-full max-w-xs text-lg py-6">
          {isStarting ? 'Starting...' : `Start Game (${gameState.players.length} Players)`}
        </Button>
      )}
    </motion.div>
  );
}

// Main Game View Component
function GameView({ gameState, updateGameState, currentPlayer }: { gameState: GameState; updateGameState: (gs: GameState | ((prevState: GameState | null) => GameState | null)) => void; currentPlayer: Player; }) {
  const [message, setMessage] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const newMessage: GameMessage = {
      senderId: currentPlayer.id,
      senderName: currentPlayer.name,
      text: message,
      timestamp: Date.now(),
    };
    updateGameState(s => s ? {...s, messages: [...s.messages, newMessage]} : s);
    setMessage('');
  };

  const handlePlayerClick = (playerId: string) => {
    const targetPlayer = gameState.players.find(p => p.id === playerId);
    if (!targetPlayer || !targetPlayer.isAlive || playerId === currentPlayer.id) return;

    if (gameState.phase === 'voting' || gameState.phase === 'night') {
        setSelectedPlayer(playerId);
    }
  };
  
  const confirmAction = async () => {
    if (!selectedPlayer) return;

    let newNightActions = { ...gameState.nightActions };
    
    if (gameState.phase === 'night') {
        const action = { sourceId: currentPlayer.id, targetId: selectedPlayer };
        if (currentPlayer.role === 'mafia') {
            newNightActions.mafia.push(action);
        } else if (currentPlayer.role === 'doctor') {
            newNightActions.doctor = action;
        } else if (currentPlayer.role === 'cop') {
            newNightActions.cop = action;
        }
    }
    
    let newVotes = { ...gameState.votes };
    if (gameState.phase === 'voting') {
        newVotes[currentPlayer.id] = selectedPlayer;
    }
    
    updateGameState(s => s ? {...s, nightActions: newNightActions, votes: newVotes } : s);
    setSelectedPlayer(null);
  }

  const selectedPlayerName = useMemo(() => {
    return gameState.players.find(p => p.id === selectedPlayer)?.name || '';
  }, [selectedPlayer, gameState.players]);
  
  const alivePlayers = useMemo(() => gameState.players.filter(p => p.isAlive), [gameState.players]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full max-w-7xl mx-auto">
      {/* Player Grid */}
      <div className="lg:col-span-2">
        <h2 className="font-headline text-3xl mb-4 capitalize">{gameState.phase} - Day {gameState.dayNumber}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {gameState.players.map(p => (
            <PlayerCard key={p.id} player={p} currentPlayer={currentPlayer} onPlayerClick={handlePlayerClick} selectedPlayer={selectedPlayer} gameState={gameState} />
          ))}
        </div>
        <GameMasterPanel narration={gameState.narration} />
      </div>

      {/* Chat and Actions */}
      <div className="flex flex-col gap-8">
        <Card className="flex-1 flex flex-col bg-card/50 backdrop-blur-sm">
            <CardHeader>
                <CardTitle>Comms</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
                <ScrollArea className="flex-grow pr-4 -mr-4 mb-4">
                   {gameState.messages.map((msg, i) => (
                       <div key={i} className={cn("mb-2 p-2 rounded-lg max-w-[90%]", msg.senderId === 'GM' ? 'bg-primary/20' : msg.senderId === currentPlayer.id ? 'bg-accent/80 text-accent-foreground ml-auto' : 'bg-secondary')}>
                           <p className="font-bold text-sm">{msg.senderName}</p>
                           <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                       </div>
                   ))}
                </ScrollArea>
                <form onSubmit={handleSendMessage} className="flex gap-2">
                    <Input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a message..." disabled={gameState.phase === 'night' && currentPlayer.role !== 'mafia'}/>
                    <Button type="submit" size="icon"><Send /></Button>
                </form>
            </CardContent>
        </Card>
      </div>
      
      <AlertDialog open={!!selectedPlayer} onOpenChange={(open) => !open && setSelectedPlayer(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Confirm Action</AlertDialogTitle>
                <AlertDialogDescription>
                    Are you sure you want to {gameState.phase === 'voting' ? 'vote for' : 'target'} {selectedPlayerName}?
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <Button variant="ghost" onClick={() => setSelectedPlayer(null)}>Cancel</Button>
                <Button onClick={confirmAction}>Confirm</Button>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </motion.div>
  );
}

function PlayerCard({ player, currentPlayer, onPlayerClick, selectedPlayer, gameState }: { player: Player, currentPlayer: Player, onPlayerClick: (id: string) => void, selectedPlayer: string | null, gameState: GameState }) {
    const isSelf = player.id === currentPlayer.id;
    const isVoted = Object.values(gameState.votes).includes(player.id);
    const hasVoted = !!gameState.votes[currentPlayer.id];
    
    const canPerformAction = useMemo(() => {
        if (!player.isAlive || isSelf) return false;
        if (gameState.phase === 'voting' && !hasVoted) return true;
        if (gameState.phase === 'night' && currentPlayer.isAlive) {
            if (currentPlayer.role === 'mafia' && !gameState.nightActions.mafia.some(a => a.sourceId === currentPlayer.id)) return true;
            if (currentPlayer.role === 'doctor' && !gameState.nightActions.doctor) return true;
            if (currentPlayer.role === 'cop' && !gameState.nightActions.cop) return true;
        }
        return false;
    }, [player, currentPlayer, isSelf, gameState]);


    return (
        <Card 
            className={cn(
                "p-4 text-center transition-all duration-300 relative overflow-hidden",
                !player.isAlive && "opacity-40 grayscale",
                canPerformAction && "cursor-pointer hover:ring-2 hover:ring-accent",
                selectedPlayer === player.id && "ring-2 ring-primary"
            )}
            onClick={() => onPlayerClick(player.id)}
        >
            {!player.isAlive && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><RoleIcon role={player.role} className="w-8 h-8 text-destructive" /></div>}
            <div className="flex justify-center mb-2">
                <AnimatePresence>
                {(isSelf || !player.isAlive) && 
                    <motion.div initial={{y: -20, opacity: 0}} animate={{y: 0, opacity: 1}} exit={{y: -20, opacity: 0}}>
                        <RoleIcon role={player.role} className="w-8 h-8" />
                    </motion.div>
                }
                {(!isSelf && player.isAlive) && <RoleIcon role={null} className="w-8 h-8 text-muted-foreground" />}
                </AnimatePresence>
            </div>
            <p className="font-bold truncate">{player.name}</p>
            {isVoted && <p className="text-xs text-destructive">Votes: {Object.values(gameState.votes).filter(v => v === player.id).length}</p>}
        </Card>
    );
}

function GameMasterPanel({ narration }: { narration: string }) {
    return (
        <Card className="mt-8 bg-card/30 backdrop-blur-sm font-code">
            <CardHeader><CardTitle className="font-headline text-accent">Game Master</CardTitle></CardHeader>
            <CardContent>
                <p className="whitespace-pre-wrap leading-relaxed">{narration}</p>
            </CardContent>
        </Card>
    )
}

function EndScreen({ gameState, router }: { gameState: GameState, router: any }) {
    return (
        <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center min-h-screen text-center">
            <h1 className="font-headline text-7xl mb-4">Game Over</h1>
            <p className="text-4xl text-primary mb-8 capitalize">{gameState.winner} win!</p>
            <Card className="mb-8 p-6 bg-card/50 backdrop-blur-sm">
                <p className="font-code whitespace-pre-wrap">{gameState.narration}</p>
            </Card>
            <Button onClick={() => router.push('/')} size="lg">Play Again</Button>
        </motion.div>
    )
}
