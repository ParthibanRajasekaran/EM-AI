import { useState, useEffect, useRef, useCallback } from 'react';

// Add type definitions for Web Speech API to the global window object
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

/**
 * A custom hook for handling non-continuous speech recognition.
 * It provides state for listening status, the transcript, and any errors.
 * It gracefully handles the common "not-allowed" microphone permission error.
 */
export const useSpeechRecognition = () => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [error, setError] = useState<string | null>(null);
    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        if (!SpeechRecognition) {
            setError('Speech recognition is not supported in this browser.');
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = false; // We want to capture single inputs, not a continuous stream
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
            const newTranscript = event.results[0][0].transcript;
            setTranscript(newTranscript); // Set the final transcript
        };
        
        recognition.onend = () => {
            setIsListening(false);
        };
        
        recognition.onerror = (event: any) => {
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                 setError('Microphone permission denied. Please allow microphone access in your browser settings to use this feature.');
            } else {
                setError(`Speech recognition error: ${event.error}`);
            }
            setIsListening(false);
        };

        recognitionRef.current = recognition;
        
        // Cleanup function to stop recognition if the component unmounts
        return () => {
            recognitionRef.current?.stop();
        };
    }, []);

    const startListening = useCallback(() => {
        if (recognitionRef.current && !isListening) {
            setError(null); // Clear previous errors
            setTranscript(''); // Clear previous transcript before starting
            try {
                recognitionRef.current.start();
                setIsListening(true);
            } catch (err) {
                 setError('Speech recognition could not be started.');
                 setIsListening(false);
            }
        }
    }, [isListening]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current && isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        }
    }, [isListening]);

    return {
        isListening,
        transcript,
        error,
        startListening,
        stopListening,
        hasRecognitionSupport: !!SpeechRecognition,
    };
};
