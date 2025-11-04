import React, { useState, useEffect, useRef } from 'react';
import { SparklesIcon } from './icons';
import { speak } from '../utils/speech';

interface VoiceAssistantProps {
  onCommand: (command: string) => void;
}

// Add type definitions for Web Speech API to the global window object
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ onCommand }) => {
  const [isActive, setIsActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [feedbackText, setFeedbackText] = useState("Click to activate.");
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!SpeechRecognition) {
      setFeedbackText("Voice input not supported.");
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0])
        .map((result) => result.transcript)
        .join('');
      
      if (transcript.toLowerCase().includes('hey buddy') && !isListening) {
          console.log("Wake word detected!");
          setIsListening(true);
          setFeedbackText("I'm listening...");
          speak("I'm listening.");
          // Stop and restart recognition to clear the buffer of the wake word
          recognition.stop();
      } else if (isListening) {
          // Once listening, the next final result is the command
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              const command = event.results[i][0].transcript.trim().toLowerCase();
              setFeedbackText(`Command: "${command}"`);
              processCommand(command);
              setIsListening(false); 
            }
          }
      }
    };
    
    recognition.onend = () => {
        // If it stops while we are in an active listening state, restart it to capture a command.
        // If it stops after a command, it will be restarted by the processCommand flow.
        if(isListening) {
            recognition.start();
        } else if (isActive) {
            // If active but not specifically listening for a command, keep listening for wake word.
            recognition.start();
        } else {
            setFeedbackText("Click to activate.");
        }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setFeedbackText('Microphone permission denied.');
      } else {
        setFeedbackText("Sorry, there was an error.");
      }
      setIsListening(false);
      setIsActive(false);
    };

    recognitionRef.current = recognition;
    
    return () => {
        recognitionRef.current?.stop();
    }
  }, [isListening, isActive]); // Rerun effect if isActive changes
  
  const processCommand = (command: string) => {
    onCommand(command);
    // After processing, reset to wake word listening if still active
    setTimeout(() => {
        if (isActive) {
            setFeedbackText("Say 'Hey Buddy' to start.");
            // Restart recognition to listen for the wake word again
            if (recognitionRef.current) {
                recognitionRef.current.start();
            }
        }
    }, 2000);
  };
  
  const toggleAssistant = () => {
      if (isActive) {
          recognitionRef.current?.stop();
          setIsActive(false);
          setIsListening(false);
      } else {
          try {
            recognitionRef.current?.start();
            setIsActive(true);
            setFeedbackText("Say 'Hey Buddy' to start.");
          } catch(e) {
            console.error("Could not start recognition", e);
            setFeedbackText("Voice input error.");
          }
      }
  };

  if (!SpeechRecognition) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50">
        <div className="relative group">
            <button
                onClick={toggleAssistant}
                className={`p-4 rounded-full shadow-lg transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-4 ${
                    isActive
                        ? 'bg-indigo-500 text-white focus:ring-indigo-400/50'
                        : 'bg-white/20 text-white focus:ring-white/50'
                }`}
                aria-label="Toggle Voice Assistant"
            >
                <div className="relative">
                    <SparklesIcon className={`h-6 w-6 transition-transform duration-300 ${isActive ? 'rotate-12' : ''}`} />
                    {isActive && (
                        <span className="absolute top-0 right-0 block h-3 w-3 rounded-full bg-green-400 ring-2 ring-indigo-500 animate-pulse"></span>
                    )}
                </div>
            </button>
            <div className={`absolute bottom-full right-0 mb-3 w-64 bg-black/50 backdrop-blur-md text-white text-center text-sm rounded-lg p-2 shadow-lg transition-all duration-300 origin-bottom-right ${isActive ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}`}>
                {feedbackText}
                <div className={`h-1 bg-indigo-400 rounded-full mt-2 transition-all duration-200 ${isListening ? 'w-full animate-pulse' : 'w-0'}`}></div>
            </div>
        </div>
    </div>
  );
};
