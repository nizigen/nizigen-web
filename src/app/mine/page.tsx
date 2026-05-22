import { MineExternalShowcaseCard } from "@/components/mine/MineExternalShowcaseCard";
import { MineFavoritesBoard } from "@/components/mine/MineFavoritesBoard";
import { MineHeroSection } from "@/components/mine/MineHeroSection";
import { MinePageShell } from "@/components/mine/MinePageShell";
import { MinePersonaSection } from "@/components/mine/MinePersonaSection";
import { MineRightRail } from "@/components/mine/MineRightRail";
import { MineScopeRadarSection } from "@/components/mine/MineScopeRadarSection";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";

export default async function MinePage() {
  const vm = await getMineVmForPage();

  return (
    <MinePageShell
      initialPreview={vm}
      sections={[
        { id: "hero", label: "身份资料" },
        { id: "persona", label: "身份标签" },
        { id: "external", label: "外部展示" },
        { id: "favorites", label: "收藏偏好" },
        { id: "scope", label: "内容范围" },
        { id: "share", label: "对外展示" }
      ]}
      aside={
        <MineRightRail
            displayName={vm.displayName}
            avatarUrl={vm.avatarUrl}
            headline={vm.headline}
            bio={vm.bio}
            identityTags={vm.identityTags}
            showcaseCards={vm.showcaseCards}
            favorites={vm.favorites}
            scope={vm.scope}
            share={vm.share}
          />
      }
    >
      <MineHeroSection displayName={vm.displayName} avatarUrl={vm.avatarUrl} headline={vm.headline} bio={vm.bio} />
      <MineExternalShowcaseCard cards={vm.showcaseCards} />
      <MineFavoritesBoard
        characters={vm.favorites.characters}
        ips={vm.favorites.ips}
      />
      <MineScopeRadarSection radarScores={vm.scope.radarScores} scopeTags={vm.scope.scopeTags} />
      <MinePersonaSection tags={vm.identityTags} />
    </MinePageShell>
  );
}
