import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SlackConnectButton({
  className,
  label = "Connect Slack Workspace"
}: {
  className?: string;
  label?: string;
}) {
  return (
    <Link
      href="/api/slack/oauth?start=1"
      className={cn(buttonVariants({ variant: "default", size: "lg" }), className)}
    >
      {label}
    </Link>
  );
}
