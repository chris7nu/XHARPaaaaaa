
import { NextResponse } from "next/server";
import webpush from "web-push";
import { createClient } from "../../../../utils/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();

    // Verify logged-in user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401 }
      );
    }

    // Verify administrator
    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError || admin?.role !== "admin") {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      );
    }

    // Check existing VAPID environment variables
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT;

    if (!publicKey || !privateKey || !subject) {
      return NextResponse.json(
        { error: "Push notification configuration is incomplete." },
        { status: 500 }
      );
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    // Get this administrator's saved phone subscription
    const { data: records, error: subscriptionError } = await supabase
      .from("admin_push_subscriptions")
      .select("subscription")
      .eq("user_id", user.id);

    if (subscriptionError) {
      throw subscriptionError;
    }

    if (!records || records.length === 0) {
      return NextResponse.json(
        { error: "No saved push subscription found." },
        { status: 404 }
      );
    }

    // Send test notification
    await Promise.all(
      records.map((record) =>
        webpush.sendNotification(
          record.subscription,
          JSON.stringify({
            title: "SHOPPA Test Notification",
            body: "Success! SHOPPA push notifications are working.",
            url: "/admin",
          })
        )
      )
    );

    return NextResponse.json({
      success: true,
      message: "Test notification sent successfully.",
    });

  } catch (error: unknown) {
    console.error("SHOPPA push error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to send test notification.",
      },
      { status: 500 }
    );
  }
}
