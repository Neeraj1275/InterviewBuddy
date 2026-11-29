import { NextResponse } from "next/server";
import { redis } from "@/lib/store";

export async function GET() {
  // This temporary test endpoint must only work locally.
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const key = `test:redis:${crypto.randomUUID()}`;
  const value = "Redis connection successful";

  try {
    // 1. Write a value (automatically expires after 60 seconds)
    await redis.set(key, value, { ex: 60 });

    // 2. Read it back
    const result = await redis.get<string>(key);

    // 3. Delete the test key
    await redis.del(key);

    if (result !== value) {
      throw new Error("Redis read/write verification failed");
    }

    return NextResponse.json({
      success: true,
      message: result,
    });
  } catch (error) {
    console.error("Redis test failed:", error);

    return NextResponse.json(
      { success: false, message: "Redis connection failed" },
      { status: 500 },
    );
  }
}
