// Fix: Added full content for the WeeklySummary component.
import React, { useState, useEffect } from 'react';
import { DailyLog, OKR, Task, TaskStatus, OkrProgress, WeeklyStats } from '../types';
import { generateWeeklySummary } from '../services/geminiService';
import { ArrowPathIcon, SparklesIcon } from './icons';

interface WeeklySummaryProps {
    dailyLogs: DailyLog[];
    tasks: Task[];
    okrs: OKR[];
}

const GlassPanel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={`bg-gray-900/40 backdrop-blur-2xl border border-white/10 rounded-xl shadow-lg p-6 ${className}`}>
        {children}
    </div>
);

export const WeeklySummary: React.FC<WeeklySummaryProps> = ({ dailyLogs, tasks, okrs }) => {
    const [stats, setStats] = useState<WeeklyStats | null>(null);
    const [aiSummary, setAiSummary] = useState<string>('');
    const [isLoadingSummary, setIsLoadingSummary] = useState(false);

    useEffect(() => {
        // This function calculates stats for the past 7 days
        const calculateWeeklyStats = () => {
            const today = new Date();
            const sevenDaysAgo = new Date(today);
            sevenDaysAgo.setDate(today.getDate() - 7);

            // Combine today's tasks with tasks from daily logs within the last 7 days
            const recentLogs = dailyLogs.filter(log => new Date(log.date) >= sevenDaysAgo);
            const weeklyTasks = [...tasks, ...recentLogs.flatMap(log => log.tasks)];
            
            const totalTasks = weeklyTasks.length;
            const completedTasks = weeklyTasks.filter(t => t.status === TaskStatus.DONE).length;
            const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
            
            const effortDistribution = weeklyTasks.reduce((acc, task) => {
                acc[task.effort] = (acc[task.effort] || 0) + 1;
                return acc;
            }, { S: 0, M: 0, L: 0 });

            const okrProgress: OkrProgress[] = okrs.map(okr => {
                const linkedTasks = weeklyTasks.filter(t => t.linkedOkrId === okr.id);
                const completedLinkedTasks = linkedTasks.filter(t => t.status === TaskStatus.DONE).length;
                return {
                    okrId: okr.id,
                    objective: okr.objective,
                    totalLinkedTasks: linkedTasks.length,
                    completedLinkedTasks: completedLinkedTasks,
                };
            });

            setStats({
                totalTasks,
                completedTasks,
                completionRate,
                effortDistribution,
                okrProgress,
                startDate: sevenDaysAgo.toISOString().split('T')[0],
                endDate: today.toISOString().split('T')[0],
            });
        };

        calculateWeeklyStats();
    }, [dailyLogs, tasks, okrs]);

    const handleGenerateSummary = async () => {
        if (!stats) return;
        setIsLoadingSummary(true);
        try {
            const tasksForSummary = [...tasks, ...dailyLogs.flatMap(log => log.tasks)];
            const summaryText = await generateWeeklySummary(tasksForSummary, okrs);
            setAiSummary(summaryText);
        } catch (error) {
            console.error("Failed to generate AI summary", error);
            setAiSummary("Sorry, I couldn't generate a summary. Please try again.");
        } finally {
            setIsLoadingSummary(false);
        }
    };

    if (!stats) {
        return <GlassPanel><p className="text-center text-gray-300">Calculating weekly stats...</p></GlassPanel>;
    }

    return (
        <div className="space-y-6">
            <GlassPanel>
                <h2 className="text-2xl font-bold mb-4 text-white">Weekly Summary ({stats.startDate} to {stats.endDate})</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <div className="bg-black/20 p-4 rounded-lg">
                        <p className="text-3xl font-bold text-indigo-400">{stats.completedTasks} / {stats.totalTasks}</p>
                        <p className="text-sm text-gray-300">Tasks Completed</p>
                    </div>
                    <div className="bg-black/20 p-4 rounded-lg">
                        <p className="text-3xl font-bold text-teal-400">{stats.completionRate}%</p>
                        <p className="text-sm text-gray-300">Completion Rate</p>
                    </div>
                     <div className="bg-black/20 p-4 rounded-lg">
                        <p className="text-sm text-gray-300 mb-2">Effort Distribution</p>
                        <div className="flex justify-center gap-4">
                            <span className="font-bold text-green-400">S: {stats.effortDistribution.S}</span>
                            <span className="font-bold text-yellow-400">M: {stats.effortDistribution.M}</span>
                            <span className="font-bold text-red-400">L: {stats.effortDistribution.L}</span>
                        </div>
                    </div>
                </div>
            </GlassPanel>

             <GlassPanel>
                <h3 className="text-xl font-semibold mb-4 text-white">OKR Progress</h3>
                {stats.okrProgress.length > 0 ? (
                    <div className="space-y-4">
                        {stats.okrProgress.map(progress => (
                            <div key={progress.okrId}>
                                <p className="text-gray-100 font-medium">{progress.objective}</p>
                                <p className="text-sm text-gray-400 mb-2">
                                    {progress.completedLinkedTasks} of {progress.totalLinkedTasks} linked tasks completed this week.
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-gray-300">No OKRs to track progress against.</p>
                )}
            </GlassPanel>

            <GlassPanel>
                 <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-white">AI-Powered Reflection</h3>
                    <button
                        onClick={handleGenerateSummary}
                        disabled={isLoadingSummary}
                        className="flex items-center gap-2 px-3 py-1.5 bg-indigo-500/80 text-white text-sm font-semibold rounded-lg hover:brightness-110 disabled:opacity-50"
                    >
                        {isLoadingSummary ? (
                            <ArrowPathIcon className="h-4 w-4 animate-spin" />
                        ) : (
                            <SparklesIcon className="h-4 w-4" />
                        )}
                        {aiSummary ? 'Regenerate' : 'Generate'}
                    </button>
                </div>
                {isLoadingSummary && !aiSummary ? (
                    <div className="text-center text-gray-300 p-4">Generating your weekly reflection...</div>
                ) : (
                    <div className="text-gray-200 whitespace-pre-wrap leading-relaxed">
                        {aiSummary || 'Click "Generate" to get an AI-powered summary of your week.'}
                    </div>
                )}
            </GlassPanel>
        </div>
    );
};
