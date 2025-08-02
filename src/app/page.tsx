import { HomePage } from '@/components/game/HomePage';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-gradient-to-br from-background to-[#110f19] p-4">
      <div className="flex flex-col items-center text-center">
        <h1 className="font-headline text-5xl font-bold tracking-tighter md:text-7xl">
          Shadow Syndicate
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          A game of deception and deduction. Unmask the mafia before it&apos;s
          too late.
        </p>
      </div>
      <div className="mt-8 w-full max-w-md">
        <HomePage />
      </div>
    </main>
  );
}
