import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  /** Optional back link rendered above the title. */
  backLink?: string;
  className?: string;
  /** Optional actions rendered at the right of the title row. */
  children?: React.ReactNode;
}

/**
 * Compact admin page header: small (24px) left-aligned title, muted
 * description below, work starts immediately. Admin-only counterpart of
 * the public PageHeader (which keeps its large centered display style).
 */
export const AdminPageHeader = ({
  title,
  description,
  backLink,
  className,
  children,
}: AdminPageHeaderProps) => (
  <div className={cn("space-y-2", className)}>
    {backLink && (
      <Link
        to={backLink}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour
      </Link>
    )}
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </div>
  </div>
);
