import React from 'react';
import { Task, TaskStatus } from '../types';
import { TrashIcon, PencilIcon, CubeIcon } from './icons';

interface TaskItemProps {
  task: Task;
  onUpdate: (updatedTask: Task) => void;
  onDelete: (taskId: string) => void;
  onSelect: (task: Task) => void;
}

const statusConfig = {
    [TaskStatus.TODO]: { label: 'To Do', color: 'bg-gray-500' },
    [TaskStatus.IN_PROGRESS]: { label: 'In Progress', color: 'bg-blue-500' },
    [TaskStatus.DONE]: { label: 'Done', color: 'bg-green-500' },
    [TaskStatus.BLOCKED]: { label: 'Blocked', color: 'bg-red-500' },
};

// Define the order for cycling through statuses
const statusCycle = [
    TaskStatus.TODO,
    TaskStatus.IN_PROGRESS,
    TaskStatus.DONE,
    TaskStatus.BLOCKED,
];

const priorityConfig = {
    1: { label: 'High', color: 'text-red-400' },
    2: { label: 'Medium', color: 'text-yellow-400' },
    3: { label: 'Low', color: 'text-green-400' },
};

export const TaskItem: React.FC<TaskItemProps> = ({ task, onUpdate, onDelete, onSelect }) => {
    const handleStatusChange = () => {
        const currentStatusIndex = statusCycle.indexOf(task.status);
        const nextStatusIndex = (currentStatusIndex + 1) % statusCycle.length;
        const nextStatus = statusCycle[nextStatusIndex];
        onUpdate({ ...task, status: nextStatus, updatedAt: new Date().toISOString() });
    };

    return (
        <div className="bg-black/20 p-4 rounded-lg flex items-center justify-between gap-4 animate-fade-in-up transition-transform transform hover:scale-[1.02]">
            <div className="flex items-center gap-4 flex-grow min-w-0">
                <button
                    onClick={handleStatusChange}
                    className={`w-24 flex-shrink-0 text-center px-2 py-1 text-xs font-bold text-white rounded-full transition-colors ${statusConfig[task.status].color}`}
                >
                    {statusConfig[task.status].label}
                </button>
                <div className="flex-grow min-w-0">
                    <p className={`text-gray-100 truncate ${task.status === TaskStatus.DONE ? 'line-through text-gray-400' : ''}`}>
                        {task.text}
                    </p>
                    <div className="flex items-center flex-wrap gap-4 text-xs text-gray-400 mt-1">
                        <span className={priorityConfig[task.priority as keyof typeof priorityConfig].color}>
                            {priorityConfig[task.priority as keyof typeof priorityConfig].label} Priority
                        </span>
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/30 border border-white/10">
                            <CubeIcon className="h-3 w-3" />
                            <span>Effort: {task.effort}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
                 <button onClick={() => onSelect(task)} className="text-gray-400 hover:text-indigo-400 p-2 rounded-full hover:bg-white/10">
                    <PencilIcon className="w-5 h-5" />
                </button>
                <button onClick={() => onDelete(task.id)} className="text-gray-400 hover:text-red-400 p-2 rounded-full hover:bg-white/10">
                    <TrashIcon className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};
