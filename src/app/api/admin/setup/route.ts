import { NextResponse } from "next/server";
import { getSetupDiagnostics } from "@/lib/auth";
import {
  getAdminEmailRestriction,
  getSafeEnvDiagnostics,
  STORAGE_BUCKET,
} from "@/lib/env";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const diagnostics = await getSetupDiagnostics();
  return NextResponse.json(diagnostics);
}

export async function POST(request: Request) {
  try {
    console.info("[api/admin/setup] POST env check:", getSafeEnvDiagnostics());
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      ownerName?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const ownerName = body.ownerName?.trim() ?? "";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const restrictedEmail = getAdminEmailRestriction();
    if (restrictedEmail && email !== restrictedEmail) {
      return NextResponse.json(
        { error: `Admin setup is restricted to ${restrictedEmail}.` },
        { status: 403 }
      );
    }

    const serviceClient = createSupabaseServiceClient();
    if (!serviceClient) {
      return NextResponse.json(
        {
          error:
            "SUPABASE_SERVICE_ROLE_KEY is required in .env.local for first-time admin account creation.",
        },
        { status: 400 }
      );
    }

    const diagnostics = await getSetupDiagnostics();
    if (!diagnostics.databaseReady) {
      return NextResponse.json(
        {
          error:
            "Database tables are not created yet. Run supabase/setup.sql in your Supabase SQL Editor first.",
          missingTables: diagnostics.missingTables,
        },
        { status: 400 }
      );
    }

    if (diagnostics.hasAdmin) {
      return NextResponse.json(
        { error: "An authorized admin account already exists. Please sign in instead." },
        { status: 403 }
      );
    }

    // Ensure storage bucket exists if service role is available
    const { data: bucket } = await serviceClient.storage.getBucket(STORAGE_BUCKET);
    if (!bucket) {
      await serviceClient.storage.createBucket(STORAGE_BUCKET, {
        public: true,
        fileSizeLimit: 262144000,
      });
    }

    // Create or find Auth user
    const { data: existingList } = await serviceClient.auth.admin.listUsers({
      page: 1,
      perPage: 100,
    });
    const existingUser = existingList?.users.find(
      (u) => u.email?.toLowerCase() === email
    );

    let userId: string;
    if (existingUser) {
      const { error: updateErr } = await serviceClient.auth.admin.updateUserById(
        existingUser.id,
        { password, email_confirm: true }
      );
      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 400 });
      }
      userId = existingUser.id;
    } else {
      const { data: created, error: createErr } =
        await serviceClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        });
      if (createErr || !created.user) {
        return NextResponse.json(
          { error: createErr?.message ?? "Failed to create auth user." },
          { status: 400 }
        );
      }
      userId = created.user.id;
    }

    const { error: adminInsertErr } = await serviceClient
      .from("admin_users")
      .insert({ user_id: userId, email });

    if (adminInsertErr) {
      return NextResponse.json({ error: adminInsertErr.message }, { status: 500 });
    }

    if (ownerName) {
      await serviceClient
        .from("site_profile")
        .upsert({ id: true, owner_name: ownerName, email }, { onConflict: "id" });
    }

    // Sign into session cookie immediately so the user enters /admin directly
    const serverClient = await createSupabaseServerClient();
    if (serverClient) {
      await serverClient.auth.signInWithPassword({ email, password });
    }

    return NextResponse.json({ ok: true, email });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to complete admin setup." },
      { status: 500 }
    );
  }
}
