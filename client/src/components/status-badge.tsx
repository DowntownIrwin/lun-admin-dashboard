import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type ParticipantStatus = "registered" | "confirmed" | "checked-in" | "no-show";
type VendorStatus = "pending" | "approved" | "rejected";

interface StatusBadgeProps {
  status: ParticipantStatus | VendorStatus;
  className?: string;
}

const statusStyles: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; className: string }> = {
  "registered": { variant: "secondary", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  "confirmed": { variant: "secondary", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  "checked-in": { variant: "default", className: "bg-primary/20 text-primary dark:bg-primary/30" },
  "no-show": { variant: "secondary", className: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400" },
  "pending": { variant: "secondary", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  "approved": { variant: "default", className: "bg-primary/20 text-primary dark:bg-primary/30" },
  "rejected": { variant: "destructive", className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
};

const statusLabels: Record<string, string> = {
  "registered": "Registered",
  "confirmed": "Confirmed",
  "checked-in": "Checked In",
  "no-show": "No Show",
  "pending": "Pending",
  "approved": "Approved",
  "rejected": "Rejected",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = statusStyles[status] || statusStyles["registered"];
  
  return (
    <Badge 
      variant={style.variant} 
      className={cn("no-default-hover-elevate no-default-active-elevate", style.className, className)}
      data-testid={`badge-status-${status}`}
    >
      {statusLabels[status] || status}
    </Badge>
  );
}
