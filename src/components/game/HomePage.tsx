'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { PlayerInfo } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const createFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.').max(50),
});

const joinFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.').max(50),
  gameId: z
    .string()
    .length(6, 'Game ID must be 6 characters.')
    .regex(/^[A-Z0-9]+$/, 'Game ID must be uppercase letters and numbers.'),
});

export function HomePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const createForm = useForm<z.infer<typeof createFormSchema>>({
    resolver: zodResolver(createFormSchema),
    defaultValues: {
      name: '',
    },
  });

  const joinForm = useForm<z.infer<typeof joinFormSchema>>({
    resolver: zodResolver(joinFormSchema),
    defaultValues: {
      name: '',
      gameId: '',
    },
  });

  function handleCreateGame(values: z.infer<typeof createFormSchema>) {
    if (!isClient) return;
    setIsCreating(true);
    try {
      const gameId = crypto.randomUUID().slice(0, 6).toUpperCase();
      const playerId = crypto.randomUUID();

      const playerInfo: PlayerInfo = { playerId, playerName: values.name };
      localStorage.setItem(`playerInfo-${gameId}`, JSON.stringify(playerInfo));

      router.push(`/game/${gameId}`);
    } catch (error) {
      console.error('Failed to create game:', error);
      toast({
        title: 'Error',
        description: 'Failed to create game. Please try again.',
        variant: 'destructive',
      });
      setIsCreating(false);
    }
  }

  function handleJoinGame(values: z.infer<typeof joinFormSchema>) {
    if (!isClient) return;
    setIsJoining(true);
    try {
      const gameId = values.gameId.toUpperCase();
      const playerId = crypto.randomUUID();

      const playerInfo: PlayerInfo = { playerId, playerName: values.name };
      localStorage.setItem(`playerInfo-${gameId}`, JSON.stringify(playerInfo));

      router.push(`/game/${gameId}`);
    } catch (error) {
        console.error('Failed to join game:', error);
        toast({
            title: 'Error',
            description: 'Failed to join game. Please check the Game ID and try again.',
            variant: 'destructive',
        });
        setIsJoining(false);
    }
  }

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-white/10">
      <CardContent className="p-0">
        <Tabs defaultValue="create" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="create">Create Game</TabsTrigger>
            <TabsTrigger value="join">Join Game</TabsTrigger>
          </TabsList>
          <TabsContent value="create" className="p-6">
            <Form {...createForm}>
              <form
                onSubmit={createForm.handleSubmit(handleCreateGame)}
                className="space-y-6"
              >
                <FormField
                  control={createForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter your name"
                          {...field}
                          className="text-base"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isCreating || !isClient}>
                  {isCreating ? 'Creating...' : 'Create Game'}
                </Button>
              </form>
            </Form>
          </TabsContent>
          <TabsContent value="join" className="p-6">
            <Form {...joinForm}>
              <form
                onSubmit={joinForm.handleSubmit(handleJoinGame)}
                className="space-y-6"
              >
                <FormField
                  control={joinForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter your name"
                          {...field}
                          className="text-base"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={joinForm.control}
                  name="gameId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Game ID</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="ABC123"
                          {...field}
                          onChange={(e) =>
                            field.onChange(e.target.value.toUpperCase())
                          }
                          className="font-mono text-base tracking-widest"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isJoining || !isClient}>
                  {isJoining ? 'Joining...' : 'Join Game'}
                </Button>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
