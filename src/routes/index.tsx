import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LiveFreeAuditFlow } from "@/components/free-audit-flow";
import {
  HomeBenefits,
  HomeClose,
  HomeFirstScreen,
  HomeFooter,
  HomeSampleSection,
  SampleReportCard,
} from "@/components/home-landing";
import { HomeDefinition, HomeFaq } from "@/components/home-seo";
import { HomeIntro } from "@/components/product-clarity";
import { saveAccessToken, saveAudit } from "@/lib/audit-store";
import { demoAudit } from "@/lib/demo-data";
import { indexableRouteHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => indexableRouteHead("/"),
  component: InputPage,
});

function InputPage() {
  const nav = useNavigate();

  function loadDemo() {
    saveAudit(demoAudit());
    nav({ to: "/results" });
  }

  return (
    <main id="top" className="home-canvas">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <HomeFirstScreen
          copy={<HomeIntro />}
          check={
            <LiveFreeAuditFlow
              onFinished={(result) => {
                saveAudit(result.audit);
                if (result.accessToken) saveAccessToken(result.accessToken);
                nav({ to: "/results" });
              }}
            />
          }
        />
        <HomeSampleSection />
        <HomeBenefits />
        <SampleReportCard onDemo={loadDemo} />
        <HomeClose />
        <HomeDefinition />
        <HomeFaq />
        <HomeFooter />
      </div>
    </main>
  );
}
