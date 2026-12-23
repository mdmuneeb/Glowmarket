import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required"),
  customerEmail: z.string().trim().email("Valid email is required"),
  shippingAddress: z.string().trim().min(4, "Shipping address is required"),
  shippingCity: z.string().trim().min(2, "City is required"),
  shippingPostalCode: z.string().trim().min(3, "Postal code is required"),
  shippingCountry: z.string().trim().min(2).default("United States"),
  paymentMethod: z.string().trim().default("Simulated Card"),
  userConfirmed: z.literal(true, {
    errorMap: () => ({
      message: "Please confirm your order details before completing payment.",
    }),
  }),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to place an order." },
      { status: 401 }
    );
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    const firstErr =
      parsed.error.issues[0]?.message ?? "Please review your checkout details.";
    return NextResponse.json(
      { error: firstErr, details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const body = parsed.data;

  const { data, error } = await supabase.rpc("create_order_from_cart", {
    p_customer_name: body.customerName,
    p_customer_email: body.customerEmail,
    p_shipping_address: body.shippingAddress,
    p_shipping_city: body.shippingCity,
    p_shipping_postal_code: body.shippingPostalCode,
    p_shipping_country: body.shippingCountry,
    p_payment_method: body.paymentMethod,
    p_user_confirmed: body.userConfirmed,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Unable to complete checkout." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    order: data,
    message: "Order confirmed and paid successfully.",
  });
}
