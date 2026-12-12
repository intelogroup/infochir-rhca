import * as React from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
}

/**
 * Admin empty state: small icon, one line, and the relevant action when
 * one exists. Replaces bare centered muted text.
 */
export const EmptyState = ({
  icon: Icon,
  message,
  actionLabel,
  onAction,
  actionHref,
}: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
    <Icon className="h-8 w-8 text-muted-foreground/60" />
    <p className="text-sm text-muted-foreground">{message}</p>
    {actionLabel && actionHref && (
      <Button asChild size="sm" className="mt-2">
        <Link to={actionHref}>{actionLabel}</Link>
      </Button>
    )}
    {actionLabel && !actionHref && onAction && (
      <Button size="sm" className="mt-2" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);
