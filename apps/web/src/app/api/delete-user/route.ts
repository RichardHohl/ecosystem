import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/api/auth";

export async function POST(req: NextRequest) {
  const auth = await requireRole(req, ["admin", "seller"]);
  if ("error" in auth) return auth.error;
  const { user, supabase, roles } = auth;

  const { userId } = await req.json();

  if (!userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  if (userId === user.id) {
    return NextResponse.json(
      { error: "You cannot delete your own account via this endpoint" },
      { status: 400 }
    );
  }

  // Sellers can only delete clients that belong to them
  if (!roles.includes("admin")) {
    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("id")
      .eq("id", userId)
      .eq("seller_id", user.id)
      .maybeSingle();

    if (clientError || !client) {
      return NextResponse.json(
        { error: "You do not have access to delete this user" },
        { status: 403 }
      );
    }
  }

  const { error } = await supabase.auth.admin.deleteUser(userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
