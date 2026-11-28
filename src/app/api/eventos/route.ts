import { NextResponse } from "next/server";
import { getEventsByIds } from "@/lib/data";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") || "")
    .split(",")
    .filter((x) => /^[0-9a-f-]{36}$/i.test(x))
    .slice(0, 200);
  const events = (await getEventsByIds(ids)).filter((e) => e.status !== "hidden");
  return NextResponse.json(events);
}
