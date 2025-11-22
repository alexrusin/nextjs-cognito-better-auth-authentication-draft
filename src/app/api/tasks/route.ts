import { connectToDatabase } from "@/lib/mongodb";
import Task from "@/models/Task";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/tasks
 * Fetch all tasks for the authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    // Get user ID from the request (from session)
    const userId = request.headers.get("x-user-id");

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized - User ID not found" },
        { status: 401 },
      );
    }

    // Fetch tasks created by the user
    const tasks = await Task.find({ createdBy: userId }).sort({
      createdAt: -1,
    });

    return NextResponse.json({ success: true, data: tasks });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/tasks
 * Create a new task
 */
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const userId = request.headers.get("x-user-id");

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized - User ID not found" },
        { status: 401 },
      );
    }

    const body = await request.json();
    const { name, description, dueDate } = body;

    // Validate input
    if (!name || name.trim() === "") {
      return NextResponse.json(
        { error: "Task name is required" },
        { status: 400 },
      );
    }

    // Create new task
    const task = new Task({
      name: name.trim(),
      description: description?.trim() || undefined,
      dueDate: dueDate || undefined,
      createdBy: userId,
      completed: false,
    });

    await task.save();

    return NextResponse.json({ success: true, data: task }, { status: 201 });
  } catch (error) {
    console.error("Error creating task:", error);
    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 },
    );
  }
}
