import { MineExternalShowcaseCard } from "@/components/mine/MineExternalShowcaseCard";
import { MineFavoritesBoard } from "@/components/mine/MineFavoritesBoard";
import { MineHeroSection } from "@/components/mine/MineHeroSection";
import { MinePageShell } from "@/components/mine/MinePageShell";
import { MinePersonaSection } from "@/components/mine/MinePersonaSection";
import { MineScopeRadarSection } from "@/components/mine/MineScopeRadarSection";
import { MineSharePolicyPanel } from "@/components/mine/MineSharePolicyPanel";
import { MineSharePreviewCard } from "@/components/mine/MineSharePreviewCard";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";

export default async function MinePage() {
  const vm = await getMineVmForPage();

  return (
    <MinePageShell
      sections={[
        { id: "hero", label: "身份资料" },
        { id: "persona", label: "身份标签" },
        { id: "favorites", label: "收藏偏好" },
        { id: "scope", label: "内容范围" },
        { id: "share", label: "对外展示" }
      ]}
      aside={
        <>
          <MineSharePreviewCard />
          <MineSharePolicyPanel enabled={vm.share.enabled} publicSections={vm.share.publicSections} />
          <MineExternalShowcaseCard
            title={vm.externalShowcase.title}
            url={vm.externalShowcase.url}
            note={vm.externalShowcase.note}
          />
        </>
      }
    >
      <MineHeroSection displayName={vm.displayName} avatarUrl={vm.avatarUrl} headline={vm.headline} bio={vm.bio} />
      <MinePersonaSection tags={vm.identityTags} />
      <MineFavoritesBoard
        characters={vm.favorites.characters}
        ips={vm.favorites.ips}
        genres={vm.favorites.genres}
      />
      <MineScopeRadarSection radarScores={vm.scope.radarScores} scopeTags={vm.scope.scopeTags} />
    </MinePageShell>
  );
}
