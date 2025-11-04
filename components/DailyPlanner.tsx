import React, { useState, useEffect } from 'react';
import { Task, OKR, TaskStatus } from '../types';
import { planDayWithAI } from '../services/geminiService';
import { TaskItem } from './TaskItem';
import { TaskDetailModal } from './TaskDetailModal';
import { SparklesIcon, ArrowPathIcon, MicrophoneIcon } from './icons';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { speak } from '../utils/speech';


interface DailyPlannerProps {
    tasks: Task[];
    setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
    okrs: OKR[];
}

const GlassPanel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={`bg-gray-900/40 backdrop-blur-2xl border border-white/10 rounded-xl shadow-lg p-6 ${className}`}>
        {children}
    </div>
);

export const DailyPlanner: React.FC<DailyPlannerProps> = ({ tasks, setTasks, okrs }) => {
    const [brainDump, setBrainDump] = useState('');
    const [isPlanning, setIsPlanning] = useState(false);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);

    const {
        isListening,
        transcript,
        error: speechError,
        startListening,
        stopListening,
        hasRecognitionSupport,
    } = useSpeechRecognition();

    useEffect(() => {
        if (transcript) {
            setBrainDump(prev => prev ? `${prev.trim()} ${transcript}` : transcript);
        }
    }, [transcript]);

    const handleToggleListening = () => {
        if (isListening) {
            stopListening();
        } else {
            speak("Listening for your plan.");
            startListening();
        }
    };

    const handlePlanDay = async () => {
        if (!brainDump.trim()) return;
        setIsPlanning(true);
        try {
            const newTasks = await planDayWithAI(brainDump, okrs);
            setTasks(prevTasks => [...newTasks, ...prevTasks]);
            setBrainDump('');
        } catch (error) {
            console.error("Failed to plan day with AI", error);
            alert("Sorry, there was an issue planning your day. Please try again.");
        } finally {
            setIsPlanning(false);
        }
    };

    const handleUpdateTask = (updatedTask: Task) => {
        setTasks(tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
    };

    const handleDeleteTask = (taskId: string) => {
        setTasks(tasks.filter(t => t.id !== taskId));
    };
    
    const handleSaveTask = (updatedTask: Task) => {
        handleUpdateTask(updatedTask);
        setSelectedTask(null);
    };

    const tasksByStatus = tasks.reduce((acc, task) => {
        acc[task.status] = acc[task.status] || [];
        acc[task.status].push(task);
        return acc;
    }, {} as Record<TaskStatus, Task[]>);

    const statusOrder: TaskStatus[] = [TaskStatus.IN_PROGRESS, TaskStatus.TODO, TaskStatus.BLOCKED, TaskStatus.DONE];

    return (
        <div className="space-y-6">
            <GlassPanel>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                        <SparklesIcon className="h-6 w-6 text-indigo-400" />
                        Plan Your Day with AI
                    </h2>
                    {hasRecognitionSupport && (
                        <button
                            onClick={handleToggleListening}
                            disabled={isPlanning}
                            className={`p-2 rounded-full transition-colors ${isListening ? 'bg-red-500/50 text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}
                            aria-label="Use voice for daily plan"
                        >
                            <MicrophoneIcon className={`h-5 w-5 ${isListening ? 'animate-pulse' : ''}`} />
                        </button>
                    )}
                </div>
                 {speechError && <div className="mb-4 p-3 bg-red-500/20 text-red-300 border border-red-500/30 rounded-lg">{speechError}</div>}
                <textarea
                    value={brainDump}
                    onChange={(e) => setBrainDump(e.target.value)}
                    placeholder="Brain dump your thoughts, meetings, and to-dos here..."
                    className="w-full h-24 p-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-300 focus:ring-2 focus:ring-indigo-400"
                    disabled={isPlanning}
                />
                <button
                    onClick={handlePlanDay}
                    disabled={isPlanning || !brainDump.trim()}
                    className="w-full mt-3 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold rounded-lg hover:brightness-110 disabled:opacity-50 transition-all"
                >
                    {isPlanning ? <ArrowPathIcon className="h-5 w-5 animate-spin" /> : <SparklesIcon className="h-5 w-5" />}
                    {isPlanning ? 'Planning...' : 'Generate Task List'}
                </button>
            </GlassPanel>

            <GlassPanel>
                <h2 className="text-xl font-semibold mb-4 text-white">Today's Tasks</h2>
                <div className="space-y-4">
                    {tasks.length > 0 ? (
                        statusOrder.map(status => (
                            tasksByStatus[status] && tasksByStatus[status].length > 0 && (
                                <div key={status}>
                                    <h3 className="text-lg font-semibold text-gray-200 mb-2 capitalize">{status.replace('-', ' ')}</h3>
                                    <div className="space-y-2">
                                        {tasksByStatus[status]
                                            .sort((a,b) => a.priority - b.priority)
                                            .map(task => (
                                            <TaskItem
                                                key={task.id}
                                                task={task}
                                                onUpdate={handleUpdateTask}
                                                onDelete={handleDeleteTask}
                                                onSelect={setSelectedTask}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )
                        ))
                    ) : (
                        <p className="text-center text-gray-300 py-4">No tasks for today yet. Use the AI planner to get started!</p>
                    )}
                </div>
            </GlassPanel>

            {selectedTask && (
                <TaskDetailModal
                    isOpen={!!selectedTask}
                    task={selectedTask}
                    onSave={handleSaveTask}
                    onClose={() => setSelectedTask(null)}
                    okrs={okrs}
                />
            )}
        </div>
    );
};
