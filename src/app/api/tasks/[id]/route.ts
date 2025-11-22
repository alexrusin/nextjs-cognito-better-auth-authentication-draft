import { connectToDatabase } from "@/lib/mongodb";
import Task from "@/models/Task";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/tasks/[id]
 * Fetch a specific task
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    await connectToDatabase();

    const resolvedParams = await Promise.resolve(params);
    const taskId = resolvedParams.id;

    const userId = request.headers.get("x-user-id");

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized - User ID not found" },
        { status: 401 },
      );
    }

    const task = await Task.findOne({
      _id: taskId,
      createdBy: userId,
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: task });
  } catch (error) {
    console.error("Error fetching task:", error);
    return NextResponse.json(
      { error: "Failed to fetch task" },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/tasks/[id]
 * Update a task
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    await connectToDatabase();

    const resolvedParams = await Promise.resolve(params);
    const taskId = resolvedParams.id;

    const userId = request.headers.get("x-user-id");

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized - User ID not found" },
        { status: 401 },
      );
    }

    const body = await request.json();
    const { name, description, dueDate, completed } = body;

    // Verify user owns this task
    const task = await Task.findOne({
      _id: taskId,
      createdBy: userId,
    });

    if (!task) {
      return NextResponse.json(
        { error: "Task not found or unauthorized" },
        { status: 404 },
      );
    }

    // Update fields
    if (name !== undefined) task.name = name.trim();
    if (description !== undefined)
      task.description = description?.trim() || undefined;
    if (dueDate !== undefined) task.dueDate = dueDate || undefined;
    if (completed !== undefined) task.completed = completed;

    await task.save();

    return NextResponse.json({ success: true, data: task });
  } catch (error) {
    console.error("Error updating task:", error);
    return NextResponse.json(
      { error: "Failed to update task" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/tasks/[id]
 * Delete a task
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    await connectToDatabase();

    const resolvedParams = await Promise.resolve(params);
    const taskId = resolvedParams.id;

    const userId = request.headers.get("x-user-id");

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized - User ID not found" },
        { status: 401 },
      );
    }

    // Verify user owns this task before deleting
    const task = await Task.findOne({
      _id: taskId,
      createdBy: userId,
    });

    if (!task) {
      return NextResponse.json(
        { error: "Task not found or unauthorized" },
        { status: 404 },
      );
    }

    await Task.deleteOne({ _id: taskId, createdBy: userId });

    return NextResponse.json({ success: true, message: "Task deleted" });
  } catch (error) {
    console.error("Error deleting task:", error);
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 },
    );
  }
}
