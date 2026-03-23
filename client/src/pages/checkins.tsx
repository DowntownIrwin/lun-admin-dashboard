import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState, useEffect } from "react";
import { RefreshCw, CheckCircle2, Users, Store, Clock, AlertCircle } from "lucide-react";
import type { Checkin } from "@shared/schema";

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  } catch {
    return dateString;
  }
}

function CheckinItem({ checkin }: { checkin: Checkin }) {
  return (
    <div 
      className="flex items-center gap-4 p-4 rounded-lg bg-card border hover-elevate"
      data-testid={`item-checkin-${checkin.id}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
        {checkin.type === "participant" ? (
          <Users className="h-5 w-5 text-primary" />
        ) : (
          <Store className="h-5 w-5 text-primary" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{checkin.name}</p>
        <p className="text-sm text-muted-foreground truncate">{checkin.email || "No email"}</p>
      </div>
      <div className="flex items-center gap-2">
        <Badge 
          variant="secondary" 
          className="no-default-hover-elevate no-default-active-elevate capitalize"
        >
          {checkin.type}
        </Badge>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{formatRelativeTime(checkin.checkinTime)}</span>
        </div>
      </div>
    </div>
  );
}

export default function CheckinsPage() {
  const [autoRefresh, setAutoRefresh] = useState(false);

  const { data: checkins = [], isLoading, isError, refetch, isFetching } = useQuery<Checkin[]>({
    queryKey: ["/api/checkins/latest"],
    refetchInterval: autoRefresh ? 10000 : false,
  });

  useEffect(() => {
    return () => setAutoRefresh(false);
  }, []);

  const participantCount = checkins.filter((c) => c.type === "participant").length;
  const vendorCount = checkins.filter((c) => c.type === "vendor").length;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Check-In Monitor</h1>
          <p className="text-muted-foreground">
            Real-time view of recent check-ins
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
            data-testid="button-toggle-auto-refresh"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${autoRefresh || isFetching ? 'animate-spin' : ''}`} />
            {autoRefresh ? "Auto-Refresh On" : "Auto-Refresh Off"}
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => refetch()}
            disabled={isLoading || isFetching}
            data-testid="button-refresh-checkins"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Check-Ins</p>
                <div className="text-2xl font-bold" data-testid="text-total-checkins">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : checkins.length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Participants</p>
                <div className="text-2xl font-bold" data-testid="text-participant-checkins">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : participantCount}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                <Store className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Vendors</p>
                <div className="text-2xl font-bold" data-testid="text-vendor-checkins">
                  {isLoading ? <Skeleton className="h-8 w-12" /> : vendorCount}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="flex-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Recent Check-Ins
          </CardTitle>
          <CardDescription>
            Showing the latest check-ins in chronological order
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isError ? (
            <div className="flex items-center justify-center gap-3 py-8 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <span>Failed to load check-ins. Please try again.</span>
            </div>
          ) : isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : checkins.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <CheckCircle2 className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-lg font-medium">No check-ins yet</p>
              <p className="text-sm">Check-ins will appear here as they happen</p>
            </div>
          ) : (
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-3">
                {checkins.map((checkin) => (
                  <CheckinItem key={checkin.id} checkin={checkin} />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
