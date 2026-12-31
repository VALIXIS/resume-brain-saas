import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function verifyFirebaseToken(
  idToken: string,
  firebaseApiKey: string,
): Promise<{ uid: string; email?: string }> {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({ idToken }),
    },
  );
  if (!res.ok) {
    throw new Error(`Invalid Firebase token (${res.status})`);
  }
  const data = await res.json();
  const user = data?.users?.[0];
  if (!user?.localId) {
    throw new Error("Firebase user not found");
  }
  return { uid: String(user.localId), email: user.email };
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ success: false, message: "Method not allowed" }, 405);
  }

  const keyId = Deno.env.get("RAZORPAY_KEY_ID")?.trim() ?? "";
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")?.trim() ?? "";
  const firebaseApiKey = Deno.env.get("FIREBASE_WEB_API_KEY")?.trim() ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim() ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() ?? "";

  if (!keyId || !keySecret || !supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { success: false, message: "Razorpay payment secrets not configured" },
      503,
    );
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();
    let callerUid = "anonymous_web";
    if (idToken && firebaseApiKey) {
      const fbUser = await verifyFirebaseToken(idToken, firebaseApiKey);
      callerUid = fbUser.uid;
    }

    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    if (action === "razorpay_create_order") {
      const credits = Math.max(1, Math.min(20, Number(body.credits ?? 1)));
      const amountInr = credits === 5 ? 200 : credits * 50;
      const amountPaise = amountInr * 100;

      const basicAuth = btoa(`${keyId}:${keySecret}`);
      const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: `rb_${Date.now()}`,
          notes: {
            firebase_uid: callerUid,
            credits: String(credits),
          },
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.id) {
        return jsonResponse(
          { success: false, message: orderData?.error?.description || "Order creation failed" },
          502,
        );
      }

      await supabase.from("payment_orders").upsert(
        {
          order_id: String(orderData.id),
          firebase_uid: callerUid,
          amount_inr: amountInr,
          credits,
          status: "created",
        },
        { onConflict: "order_id" },
      );

      return jsonResponse({
        success: true,
        keyId,
        orderId: orderData.id,
        amountPaise,
        amountInr,
        currency: "INR",
        credits,
      });
    }

    if (action === "razorpay_verify") {
      const orderId = String(body.razorpay_order_id ?? "").trim();
      const paymentId = String(body.razorpay_payment_id ?? "").trim();
      const signature = String(body.razorpay_signature ?? "").trim();
      const credits = Math.max(1, Math.min(20, Number(body.credits ?? 1)));

      if (!orderId || !paymentId || !signature) {
        return jsonResponse({ success: false, message: "Missing Razorpay verification fields" }, 400);
      }

      const expectedSig = await hmacSha256Hex(keySecret, `${orderId}|${paymentId}`);
      if (!timingSafeEqual(expectedSig, signature)) {
        return jsonResponse({ success: false, message: "Invalid payment signature" }, 400);
      }

      // Idempotency: check if payment_id was already processed
      const { data: existingOrder } = await supabase
        .from("payment_orders")
        .select("status, credits")
        .eq("order_id", orderId)
        .maybeSingle();

      if (existingOrder?.status === "paid") {
        const { data: creditRow } = await supabase
          .from("export_credits")
          .select("credits")
          .eq("firebase_uid", callerUid)
          .maybeSingle();

        return jsonResponse({
          success: true,
          alreadyProcessed: true,
          credits: creditRow?.credits ?? existingOrder.credits ?? credits,
        });
      }

      await supabase.from("payment_orders").upsert(
        {
          order_id: orderId,
          payment_id: paymentId,
          firebase_uid: callerUid,
          credits,
          status: "paid",
          paid_at: new Date().toISOString(),
        },
        { onConflict: "order_id" },
      );

      const { data: currentCredits } = await supabase
        .from("export_credits")
        .select("credits")
        .eq("firebase_uid", callerUid)
        .maybeSingle();

      const nextCredits = Number(currentCredits?.credits ?? 0) + credits;
      await supabase.from("export_credits").upsert(
        {
          firebase_uid: callerUid,
          credits: nextCredits,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "firebase_uid" },
      );

      await supabase.from("usage_logs").insert({
        firebase_uid: callerUid,
        event_type: "razorpay_payment_verified",
        metadata: { order_id: orderId, payment_id: paymentId, credits },
      });

      return jsonResponse({
        success: true,
        alreadyProcessed: false,
        credits: nextCredits,
        paymentId,
      });
    }

    return jsonResponse({ success: false, message: `Unsupported action: ${action}` }, 400);
  } catch (err) {
    return jsonResponse(
      { success: false, message: err instanceof Error ? err.message : String(err) },
      500,
    );
  }
});
