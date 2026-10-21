import { createFileRoute, redirect } from "@tanstack/react-router";
import { sampleIndexHead } from "@/lib/sample-report";

export const Route = createFileRoute("/sample/")({
  ...sampleIndexHead(),
  beforeLoad: () => {
    throw redirect({ to: "/sample/overview" });
  },
});
