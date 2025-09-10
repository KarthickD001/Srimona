
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sparkles, Mic, Loader2, User, Bot } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { runAssistant } from '@/ai/flows/assistant-flow';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const processTranscript = useCallback(async (transcript: string) => {
    if (!transcript) return;
    
    setMessages(prev => [...prev, { role: 'user', content: transcript }]);
    setIsProcessing(true);

    try {
        const assistantResponse = await runAssistant({ query: transcript });
        setMessages(prev => [...prev, { role: 'assistant', content: assistantResponse.response }]);
    } catch (error) {
        console.error("AI Assistant Error:", error);
        toast({
            variant: "destructive",
            title: "AI Error",
            description: "Sorry, I couldn't process that request."
        });
        setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error. Please try again." }]);
    } finally {
        setIsProcessing(false);
    }
  }, [toast]);


  useEffect(() => {
    if (typeof window === 'undefined' || !('webkitSpeechRecognition' in window)) {
        toast({
            variant: "destructive",
            title: "Browser Not Supported",
            description: "Speech recognition is not supported in this browser. Please use Google Chrome."
        });
        return;
    }

    const SpeechRecognition = window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    const recognition = recognitionRef.current;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setInterimTranscript(interim);
      if (finalTranscript.trim()) {
        processTranscript(finalTranscript.trim());
      }
    };
    
    recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
    }

    recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
        setInterimTranscript('');
    };

    return () => {
        recognition.stop();
    }
  }, [processTranscript, toast]);
  
  useEffect(() => {
    if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
            behavior: 'smooth'
        });
    }
  }, [messages]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
    }
    setIsListening(!isListening);
  };

  return (
    <Card className="h-[calc(100vh-10rem)] flex flex-col">
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle className="flex items-center gap-2"><Sparkles className="text-primary"/> AI Assistant "Mas"</CardTitle>
                <CardDescription>Use your voice to manage the pharmacy. Try "Add customer John Doe, mobile 9876543210."</CardDescription>
            </div>
             <Button
                size="icon"
                onClick={toggleListening}
                className={cn("rounded-full w-16 h-16 transition-all duration-300", isListening ? 'bg-destructive hover:bg-destructive/90 scale-110' : 'bg-primary hover:bg-primary/90')}
                disabled={isProcessing}
            >
                {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : <Mic className="h-6 w-6" />}
            </Button>
        </CardHeader>
      <CardContent className="flex-grow overflow-hidden flex flex-col">
        <ScrollArea className="flex-grow pr-4" ref={scrollAreaRef}>
          <div className="space-y-6">
            {messages.map((message, index) => (
              <div key={index} className={cn("flex items-start gap-4", message.role === 'user' ? 'justify-end' : 'justify-start')}>
                {message.role === 'assistant' && (
                    <Avatar className="h-8 w-8 border-2 border-primary">
                        <AvatarFallback><Bot size={18} /></AvatarFallback>
                    </Avatar>
                )}
                 <div className={cn("max-w-[75%] rounded-xl px-4 py-3 text-sm", message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                    <p>{message.content}</p>
                 </div>
                {message.role === 'user' && (
                    <Avatar className="h-8 w-8">
                        <AvatarFallback><User size={18} /></AvatarFallback>
                    </Avatar>
                )}
              </div>
            ))}
             {(isListening || isProcessing) && (
                <div className="flex items-start gap-4 justify-start">
                     <Avatar className="h-8 w-8 border-2 border-primary">
                        <AvatarFallback><Bot size={18}/></AvatarFallback>
                    </Avatar>
                    <div className="bg-muted rounded-xl px-4 py-3 text-sm">
                        {isProcessing ? (
                             <p className="flex items-center gap-2">Processing... <Loader2 className="animate-spin h-4 w-4" /></p>
                        ) : (
                             <p className="text-muted-foreground">{interimTranscript || "Listening..."}</p>
                        )}
                    </div>
                </div>
            )}

          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
