
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pill } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

export default function SplashPage() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    // Animate the progress bar
    const progressTimer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) {
          clearInterval(progressTimer);
          return 100;
        }
        return prev + 5;
      });
    }, 100);

    // Set timeout to start fading out before redirecting
    const fadeOutTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 2500);

    // Redirect after fade out animation
    const redirectTimer = setTimeout(() => {
      router.push('/dashboard');
    }, 3000); // 2.5s for load + 0.5s for fade

    return () => {
      clearInterval(progressTimer);
      clearTimeout(fadeOutTimer);
      clearTimeout(redirectTimer);
    };
  }, [router]);

  return (
    <main
      className={cn(
        'flex h-screen w-full flex-col items-center justify-center bg-background transition-opacity duration-500 ease-in-out',
        isFadingOut ? 'opacity-0' : 'opacity-100'
      )}
    >
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex items-center gap-3 text-primary animate-in fade-in zoom-in-95 duration-1000">
          <Pill className="h-12 w-12 animate-pulse" />
          <h1 className="text-4xl font-bold tracking-tight animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300">
            Srimona Medsoft
          </h1>
        </div>
        <div className="w-64 animate-in fade-in duration-1000 delay-500">
           <Progress value={progress} className="h-2" />
           <p className="mt-2 text-center text-xs text-muted-foreground">Initializing...</p>
        </div>
      </div>
    </main>
  );
}
