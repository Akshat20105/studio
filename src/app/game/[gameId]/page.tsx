import { Gameboard } from '@/components/game/Gameboard';

export default function GamePage({ params }: { params: { gameId: string } }) {
  return <Gameboard gameId={params.gameId} />;
}
