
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

    const { depositId } = await request.json();

    if (!depositId || typeof depositId !== "string") {
      return NextResponse.json(
        { error: "Invalid deposit ID." },
        { status: 400 }
      );
    }

    const adminClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );

    // Confirm that this deposit belongs to the logged-in investor
    const { data: deposit, error: depositError } = await adminClient
      .from("deposit_requests")
      .select("id, amount, status")
      .eq("id", depositId)
      .eq("user_id", user.id)
      .single();

    if (depositError || !deposit || deposit.status !== "pending") {
      return NextResponse.json(
        { error: "Pending deposit request not found." },
        { status: 404 }
      );
    }

    // Each deposit gets its own notification event
    const { error: eventError } = await adminClient
      .from("admin_push_events")
      .insert({
        user_id: user.id,
        event_type: `new_deposit:${deposit.id}`,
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

    const publicKey = process.env.VAPID_PUBLIC_KEY!;
    const privateKey = process.env.VAPID_PRIVATE_KEY!;
    const subject = process.env.VAPID_SUBJECT!;

    webpush.setVapidDetails(subject, publicKey, privateKey);

    const results = await Promise.allSettled(
      subscriptions.map((record) =>
        webpush.sendNotification(
          record.subscription,
          JSON.stringify({
            title: "New SHOPPA Deposit Request",
            body: `A new deposit request of GH₵ ${Number(deposit.amount).toFixed(2)} has been submitted.`,
            url: "/admin",
          })
        )
      )
    );

    if (results.every((result) => result.status === "rejected")) {
      throw new Error("Unable to deliver deposit notification.");
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Deposit notification error:", error);

    return NextResponse.json(
      { error: "Unable to send deposit notification." },
      { status: 500 }
    );
  }
}
