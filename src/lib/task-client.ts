import { ITask } from "@/models/Task";

export interface TaskInput {
  name: string;
  description?: string;
  dueDate?: string;
}

/**
 * Fetch all tasks for the current user
 */
export async function getTasks(userId: string): Promise<ITask[]> {
  try {
    const response = await fetch("/api/tasks", {
      method: "GET",
      headers: {
        "x-user-id": userId,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Failed to fetch tasks");
    }

    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error("Error fetching tasks:", error);
    throw error;
  }
}

/**
 * Create a new task
 */
export async function createTask(
  taskData: TaskInput,
  userId: string,
): Promise<ITask> {
  try {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: {
        "x-user-id": userId,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(taskData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to create task");
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error creating task:", error);
    throw error;
  }
}

/**
 * Update an existing task
 */
export async function updateTask(
  taskId: string,
  updates: Partial<TaskInput> & { completed?: boolean },
  userId: string,
): Promise<ITask> {
  try {
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: {
        "x-user-id": userId,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to update task");
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error updating task:", error);
    throw error;
  }
}

/**
 * Delete a task
 */
export async function deleteTask(
  taskId: string,
  userId: string,
): Promise<void> {
  try {
    const response = await fetch(`/api/tasks/${taskId}`, {
      method: "DELETE",
      headers: {
        "x-user-id": userId,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to delete task");
    }
  } catch (error) {
    console.error("Error deleting task:", error);
    throw error;
  }
}

/**
 * Toggle task completion status
 */
export async function toggleTaskCompletion(
  taskId: string,
  currentStatus: boolean,
  userId: string,
): Promise<ITask> {
  return updateTask(taskId, { completed: !currentStatus }, userId);
}
