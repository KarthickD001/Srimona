
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sparkles, Mic, Loader2, User, Bot, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { runAssistant } from '@/ai/flows/assistant-flow';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';


interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function AIAssistantWidget() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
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
        // We can toast here, but it might be annoying on every page load for non-Chrome users.
        // Consider a more subtle notification if this becomes an issue.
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
        if (event.error !== 'no-speech') {
            console.error('Speech recognition error', event.error);
        }
        setIsListening(false);
        setInterimTranscript('');
    };

    return () => {
        recognition.stop();
    }
  }, [processTranscript]);
  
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
  
  const handleWidgetClick = () => {
    if (!isChatOpen) {
        setMessages([]); // Clear messages when opening
    }
    setIsChatOpen(prev => !prev);
  }

  return (
    <>
        <Button
            size="icon"
            onClick={handleWidgetClick}
            className={cn("fixed bottom-6 right-6 rounded-full w-16 h-16 transition-all duration-300 z-50", isChatOpen ? 'bg-destructive hover:bg-destructive/90 scale-110' : 'bg-primary hover:bg-primary/90')}
        >
            {isChatOpen ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
        </Button>
        <Dialog open={isChatOpen} onOpenChange={setIsChatOpen}>
            <DialogContent className="sm:max-w-lg h-[70vh] flex flex-col p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle className="flex items-center gap-2"><Sparkles className="text-primary"/> AI Assistant "Mas"</DialogTitle>
                    <DialogDescription>Use your voice to manage the pharmacy.</DialogDescription>
                </DialogHeader>
                <Card className="h-full flex flex-col border-0 shadow-none">
                    <CardContent className="flex-grow overflow-hidden flex flex-col pt-4">
                        <ScrollArea className="flex-grow pr-4 -mr-4" ref={scrollAreaRef}>
                        <div className="space-y-6 pr-4">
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
                    <DialogFooter className="p-4 border-t">
                        <Button
                            size="icon"
                            onClick={toggleListening}
                            className={cn("rounded-full w-16 h-16 transition-all duration-300 mx-auto", isListening ? 'bg-destructive hover:bg-destructive/90 scale-110' : 'bg-primary hover:bg-primary/90')}
                            disabled={isProcessing}
                        >
                            {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : <Mic className="h-6 w-6" />}
                        </Button>
                    </DialogFooter>
                </Card>
            </DialogContent>
        </Dialog>
    </>
  );
}
