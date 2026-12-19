import { DesktopCursorAccent } from "@/components/DesktopCursorAccent";
import { PublicFooter } from "@/components/PublicFooter";
import { PublicHeader } from "@/components/PublicHeader";
import { getSiteProfile } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getSiteProfile(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#faf8f5]">
      <PublicHeader
        ownerName={profile.owner_name}
        avatarUrl={profile.avatar_media?.public_url ?? null}
      />
      <DesktopCursorAccent />
      <main className="flex-1">{children}</main>
      <PublicFooter profile={profile} />
    </div>
  );
}
