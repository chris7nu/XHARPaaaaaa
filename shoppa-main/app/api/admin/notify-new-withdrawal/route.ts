import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { createClient } from "../../../../utils/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { withdrawalId } = await request.json();

    if (!withdrawalId || typeof withdrawalId !== "string") {
      return NextResponse.json(
        { error: "Invalid withdrawal ID." },
        { status: 400 }
      );
    }

    const adminClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );

    // Confirm this withdrawal belongs to the logged-in investor
    const { data: withdrawal, error: withdrawalError } =
      await adminClient
        .from("withdrawal_requests")
        .select("id, requested_amount, status")
        .eq("id", withdrawalId)
        .eq("user_id", user.id)
        .single();

    if (
      withdrawalError ||
      !withdrawal ||
      withdrawal.status !== "pending"
    ) {
      return NextResponse.json(
        { error: "Pending withdrawal request not found." },
        { status: 404 }
      );
    }

    // Prevent duplicate notifications for the same request
    const { error: eventError } = await adminClient
      .from("admin_push_events")
      .insert({
        user_id: user.id,
        event_type: `new_withdrawal:${withdrawal.id}`,
      });

    if (eventError?.code === "23505") {
      return NextResponse.json({ success: true });
    }

    if (eventError) throw eventError;

    const { data: subscriptions, error: subscriptionError } =
      await adminClient
        .from("admin_push_subscriptions")
        .select("subscription");

    if (subscriptionError) throw subscriptionError;

    if (!subscriptions?.length) {
      return NextResponse.json({ success: true });
    }

    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT!,
      process.env.VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!
    );

    const results = await Promise.allSettled(
      subscriptions.map((record) =>
        webpush.sendNotification(
          record.subscription,
          JSON.stringify({
            title: "New SHOPPA Withdrawal Request",
            body: `An investor has requested a withdrawal of GH₵ ${Number(
              withdrawal.requested_amount
            ).toFixed(2)}.`,
            url: "/admin",
          })
        )
      )
    );

    if (results.every((result) => result.status === "rejected")) {
      throw new Error("Unable to deliver withdrawal notification.");
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Withdrawal notification error:", error);

    return NextResponse.json(
      { error: "Unable to send withdrawal notification." },
      { status: 500 }
    );
  }
}
