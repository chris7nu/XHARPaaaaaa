
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { createClient } from "../../../../utils/supabase/server";

export async function POST() {
  try {
    // Verify the newly registered investor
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

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT;

    if (!supabaseUrl || !serviceKey || !publicKey || !privateKey || !subject) {
      throw new Error("Notification server configuration is incomplete.");
    }

    // Secure server-side Supabase client
    const adminClient = createSupabaseClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // Prevent duplicate registration alerts
    const { error: eventError } = await adminClient
      .from("admin_push_events")
      .insert({
        user_id: user.id,
        event_type: "new_investor",
      });

    if (eventError?.code === "23505") {
      return NextResponse.json({
        success: true,
        message: "Registration notification already processed.",
      });
    }

    if (eventError) {
      throw eventError;
    }

    // Retrieve registered administrator phones
    const { data: subscriptions, error: subscriptionError } =
      await adminClient
        .from("admin_push_subscriptions")
        .select("subscription");

    if (subscriptionError) {
      throw subscriptionError;
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No administrator subscriptions found.",
      });
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    const results = await Promise.allSettled(
      subscriptions.map((record) =>
        webpush.sendNotification(
          record.subscription,
          JSON.stringify({
            title: "New SHOPPA Investor",
            body: `${user.user_metadata?.full_name || "A new investor"} has registered.`,
            url: "/admin",
          })
        )
      )
    );

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    if (failed.length === results.length) {
      throw new Error("Unable to deliver the notification to any administrator.");
    }

    return NextResponse.json({
      success: true,
      message: "New investor notification processed.",
    });

  } catch (error) {
    console.error("New investor notification error:", error);

    return NextResponse.json(
      { error: "Unable to process registration notification." },
      { status: 500 }
    );
  }
}
