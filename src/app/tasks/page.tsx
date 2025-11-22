"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Navigation from "@/components/Navigation";
import TaskForm from "@/components/TaskForm";
import TaskList from "@/components/TaskList";
import { authClient } from "@/lib/auth-client";
import { getTasks } from "@/lib/task-client";
import { ITask } from "@/models/Task";

export default function Tasks() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const userId = user?.id;

  const [tasks, setTasks] = useState<(ITask & { _id: string })[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);

  const fetchTasks = useCallback(async () => {
    if (!userId) return;
    setIsLoadingTasks(true);
    try {
      const fetchedTasks = await getTasks(userId);
      setTasks(fetchedTasks as (ITask & { _id: string })[]);
    } catch (error) {
      console.error("Failed to load tasks:", error);
    } finally {
      setIsLoadingTasks(false);
    }
  }, [userId]);

  // Fetch tasks when user is loaded
  useEffect(() => {
    if (userId && !isPending) {
      fetchTasks();
    }
  }, [userId, isPending, fetchTasks]);

  const handleTaskCreated = (newTask: ITask) => {
    setTasks((prev) => [newTask as ITask & { _id: string }, ...prev]);
    setIsFormOpen(false);
  };

  const handleTaskUpdated = (updatedTask: ITask) => {
    setTasks((prev) =>
      prev.map((task) => {
        const taskId = (task as unknown as Record<string, unknown>)._id;
        const updatedId = (updatedTask as unknown as Record<string, unknown>)
          ._id;
        return taskId === updatedId
          ? (updatedTask as ITask & { _id: string })
          : task;
      }),
    );
  };

  const handleTaskDeleted = (taskId: string) => {
    setTasks((prev) =>
      prev.filter((task) => {
        const id = (task as unknown as Record<string, unknown>)._id;
        return id !== taskId;
      }),
    );
  };

  if (isPending || isLoadingTasks) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black">
        <Navigation />
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="text-center">
            <p className="text-zinc-600 dark:text-zinc-400">Loading tasks...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black">
        <Navigation />
        <main className="max-w-7xl mx-auto px-6 py-8">
          <div className="text-center">
            <p className="text-zinc-600 dark:text-zinc-400">
              Please log in to view your tasks
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <Navigation />
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-zinc-900 dark:text-white mb-2">
                Tasks
              </h1>
              <p className="text-lg text-zinc-600 dark:text-zinc-400">
                Manage your tasks here
              </p>
            </div>
            <Link
              href="/dashboard"
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
            >
              Back to Dashboard
            </Link>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => setIsFormOpen(!isFormOpen)}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              {isFormOpen ? "Close Form" : "Add New Task"}
            </button>
          </div>

          {isFormOpen && (
            <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-white mb-4">
                Create New Task
              </h2>
              <TaskForm
                userId={user.id}
                onTaskCreated={handleTaskCreated}
                onClose={() => setIsFormOpen(false)}
              />
            </div>
          )}

          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6">
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-white mb-4">
              Your Tasks ({tasks.length})
            </h2>
            <TaskList
              tasks={tasks}
              userId={user.id}
              onTaskUpdated={handleTaskUpdated}
              onTaskDeleted={handleTaskDeleted}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
