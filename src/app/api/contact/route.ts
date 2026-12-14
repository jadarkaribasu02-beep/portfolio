import { NextResponse } from "next/server";
import { getSiteProfile } from "@/lib/cms-data";
import { normalizeEnvValue } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      message?: string;
    };

    const name = body.name?.trim() ?? "";
    const senderEmail = body.email?.trim() ?? "";
    const message = body.message?.trim() ?? "";

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    }
    if (!senderEmail || !senderEmail.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!message || message.length < 5) {
      return NextResponse.json(
        { error: "Please enter a short message (at least 5 characters)." },
        { status: 400 }
      );
    }

    const profile = await getSiteProfile(false);
    const recipientEmail =
      profile.email?.trim() || normalizeEnvValue(process.env.ADMIN_EMAIL);

    const resendApiKey = normalizeEnvValue(process.env.RESEND_API_KEY);
    const webhookUrl = normalizeEnvValue(process.env.CONTACT_WEBHOOK_URL);

    if (resendApiKey && recipientEmail) {
      const fromAddress =
        normalizeEnvValue(process.env.CONTACT_FROM_EMAIL) || "Portfolio <onboarding@resend.dev>";

      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [recipientEmail],
          reply_to: senderEmail,
          subject: `Portfolio message from ${name}`,
          text: `From: ${name} <${senderEmail}>\n\n${message}`,
        }),
      });

      if (!resendRes.ok) {
        const errText = await resendRes.text().catch(() => "");
        return NextResponse.json(
          {
            delivered: false,
            configured: true,
            error: `Email delivery provider returned ${resendRes.status}. ${errText}`.trim(),
          },
          { status: 502 }
        );
      }

      return NextResponse.json({ delivered: true, configured: true });
    }

    if (webhookUrl) {
      const hookRes = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: senderEmail,
          message,
          recipientEmail,
          sentAt: new Date().toISOString(),
        }),
      });

      if (!hookRes.ok) {
        return NextResponse.json(
          {
            delivered: false,
            configured: true,
            error: `Webhook delivery returned ${hookRes.status}.`,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({ delivered: true, configured: true });
    }

    return NextResponse.json(
      {
        delivered: false,
        configured: false,
        fallbackEmail: recipientEmail || null,
        error:
          "Server email transport is not configured (set RESEND_API_KEY or CONTACT_WEBHOOK_URL in .env.local).",
      },
      { status: 503 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        delivered: false,
        error: error instanceof Error ? error.message : "Failed to process message.",
      },
      { status: 500 }
    );
  }
}
