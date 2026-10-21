import { createFileRoute, redirect } from "@tanstack/react-router";
import { sampleIndexHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample-report")({
  ...sampleIndexHead(),
  beforeLoad: () => {
    throw redirect({ to: "/sample/overview" });
  },
});
