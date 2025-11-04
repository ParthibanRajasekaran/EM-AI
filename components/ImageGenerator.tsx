import React, { useState } from 'react';
import { generateImage } from '../services/geminiService';
import { ArrowPathIcon, PhotoIcon } from './icons';

type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';

export const ImageGenerator: React.FC = () => {
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = async () => {
        if (!prompt.trim()) return;
        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);
        try {
            const base64Image = await generateImage(prompt, aspectRatio);
            setGeneratedImage(`data:image/jpeg;base64,${base64Image}`);
        } catch (err) {
            console.error(err);
            setError('Failed to generate image. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const GlassPanel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
        <div className={`bg-black/25 backdrop-blur-xl border border-white/20 rounded-xl shadow-lg p-6 ${className}`}>
            {children}
        </div>
    );

    const AspectRatioButton: React.FC<{ value: AspectRatio }> = ({ value }) => (
        <button
            onClick={() => setAspectRatio(value)}
            className={`px-3 py-1 text-sm rounded-md transition-colors ${aspectRatio === value ? 'bg-indigo-500 text-white' : 'bg-white/10 hover:bg-white/20'}`}
        >
            {value}
        </button>
    );

    return (
        <GlassPanel className="space-y-6">
            <h2 className="text-xl font-semibold text-white">Image Generation</h2>
            <div className="space-y-4">
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe the image you want to create..."
                    className="w-full h-24 p-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-300 focus:ring-2 focus:ring-indigo-400"
                    disabled={isLoading}
                />
                <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-200">Aspect Ratio:</span>
                    <AspectRatioButton value="1:1" />
                    <AspectRatioButton value="16:9" />
                    <AspectRatioButton value="9:16" />
                    <AspectRatioButton value="4:3" />
                    <AspectRatioButton value="3:4" />
                </div>
                <button
                    onClick={handleGenerate}
                    disabled={isLoading || !prompt.trim()}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-500 text-white font-semibold rounded-lg hover:bg-indigo-600 disabled:bg-indigo-500/50"
                >
                    {isLoading ? <ArrowPathIcon className="h-5 w-5 animate-spin" /> : <PhotoIcon className="h-5 w-5" />}
                    {isLoading ? 'Generating...' : 'Generate Image'}
                </button>
            </div>
            
            {error && <p className="text-center text-red-400">{error}</p>}
            
            <div className="bg-black/20 p-4 rounded-lg min-h-[300px] flex items-center justify-center">
                {isLoading && <div className="text-gray-300">Conjuring pixels...</div>}
                {generatedImage && <img src={generatedImage} alt={prompt} className="max-w-full max-h-[50vh] rounded-md" />}
                {!isLoading && !generatedImage && <p className="text-gray-300">Your generated image will appear here.</p>}
            </div>
        </GlassPanel>
    );
};