import { PublicFooter } from "@/components/PublicFooter";
import { PublicHeader } from "@/components/PublicHeader";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { getSiteProfile } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getSiteProfile(false);

  return (
    <SmoothScrollProvider>
      <div className="fantasy-page-bg min-h-screen flex flex-col text-[#172342] relative overflow-x-clip">
        <PublicHeader
          ownerName={profile.owner_name}
          avatarUrl={profile.avatar_media?.public_url ?? null}
        />
        <main className="flex-1 relative z-10">{children}</main>
        <PublicFooter profile={profile} />
      </div>
    </SmoothScrollProvider>
  );
}
