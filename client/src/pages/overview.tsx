import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ActionDialog } from "@/components/action-dialog";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { 
  Users, 
  Store, 
  CheckCircle2, 
  Clock,
  Send,
  FileText,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import type { Overview, ActionResponse } from "@shared/schema";

interface ActionButton {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  endpoint?: string;
  externalUrl?: string;
  variant?: "default" | "destructive";
}

const actionButtons: ActionButton[] = [
  {
    id: "sendParticipantCheckinLinks",
    label: "Send Participant Check-In Links",
    description: "This will send check-in links to all registered participants via email.",
    icon: <Send className="h-4 w-4" />,
    endpoint: "/api/actions/sendParticipantCheckinLinks",
  },
  {
    id: "sendVendorCheckinLinks",
    label: "Send Vendor Check-In Links",
    description: "This will send check-in links to all approved vendors via email.",
    icon: <Send className="h-4 w-4" />,
    endpoint: "/api/actions/sendVendorCheckinLinks",
  },
  {
    id: "viewPlacards",
    label: "View Participant Placards",
    description: "Opens the Google Drive folder containing participant placards.",
    icon: <FileText className="h-4 w-4" />,
    externalUrl: "https://drive.google.com/drive/u/3/folders/1DWmC9N8Afx_3K1ZwKgDf1I09y6JKoU-I",
  },
];

function StatCard({ 
  title, 
  value, 
  description, 
  icon, 
  isLoading 
}: { 
  title: string; 
  value: number | string; 
  description?: string; 
  icon: React.ReactNode;
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="text-muted-foreground">{icon}</div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold" data-testid={`text-stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {value}
          </div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function OverviewPage() {
  const { toast } = useToast();
  const [activeAction, setActiveAction] = useState<ActionButton | null>(null);

  const { data: overview, isLoading, isError, refetch } = useQuery<Overview>({
    queryKey: ["/api/overview"],
  });

  const actionMutation = useMutation({
    mutationFn: async (endpoint: string) => {
      const res = await apiRequest("POST", endpoint);
      return res.json() as Promise<ActionResponse>;
    },
    onSuccess: (data) => {
      toast({
        title: "Action Completed",
        description: data.message || "The action was executed successfully.",
      });
      setActiveAction(null);
      queryClient.invalidateQueries({ queryKey: ["/api/overview"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Action Failed",
        description: error.message || "There was an error executing the action.",
        variant: "destructive",
      });
      setActiveAction(null);
    },
  });

  const handleActionConfirm = () => {
    if (activeAction?.endpoint) {
      actionMutation.mutate(activeAction.endpoint);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Overview</h1>
          <p className="text-muted-foreground">
            Light Up Norwin event dashboard
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => refetch()}
          disabled={isLoading}
          data-testid="button-refresh-overview"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {isError && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <div>
              <p className="font-medium text-destructive">Failed to load overview data</p>
              <p className="text-sm text-muted-foreground">
                Please check your API connection and try again.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Participants"
          value={overview?.totalParticipants ?? 0}
          icon={<Users className="h-4 w-4" />}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Vendors"
          value={overview?.totalVendors ?? 0}
          description={`${overview?.pendingVendors ?? 0} pending approval`}
          icon={<Store className="h-4 w-4" />}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Check-Ins"
          value={overview?.totalCheckins ?? 0}
          description={`${overview?.participantCheckins ?? 0} participants, ${overview?.vendorCheckins ?? 0} vendors`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          isLoading={isLoading}
        />
        <StatCard
          title="Pending Vendors"
          value={overview?.pendingVendors ?? 0}
          icon={<Clock className="h-4 w-4" />}
          isLoading={isLoading}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Approved Vendors"
          value={overview?.approvedVendors ?? 0}
          icon={<CheckCircle2 className="h-4 w-4 text-primary" />}
          isLoading={isLoading}
        />
        <StatCard
          title="Rejected Vendors"
          value={overview?.rejectedVendors ?? 0}
          icon={<AlertCircle className="h-4 w-4 text-destructive" />}
          isLoading={isLoading}
        />
        <StatCard
          title="Participant Check-Ins"
          value={overview?.participantCheckins ?? 0}
          icon={<Users className="h-4 w-4" />}
          isLoading={isLoading}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Execute administrative actions on your event data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {actionButtons.map((action) => 
              action.externalUrl ? (
                <Button
                  key={action.id}
                  variant="outline"
                  className="justify-start h-auto py-3 px-4"
                  onClick={() => window.open(action.externalUrl, "_blank", "noopener,noreferrer")}
                  data-testid={`button-action-${action.id}`}
                >
                  <div className="flex items-center gap-3">
                    {action.icon}
                    <span className="text-left">{action.label}</span>
                  </div>
                </Button>
              ) : (
                <Button
                  key={action.id}
                  variant="outline"
                  className="justify-start h-auto py-3 px-4"
                  onClick={() => setActiveAction(action)}
                  disabled={actionMutation.isPending}
                  data-testid={`button-action-${action.id}`}
                >
                  <div className="flex items-center gap-3">
                    {action.icon}
                    <span className="text-left">{action.label}</span>
                  </div>
                </Button>
              )
            )}
          </div>
        </CardContent>
      </Card>

      <ActionDialog
        open={!!activeAction}
        onOpenChange={(open) => !open && setActiveAction(null)}
        title={activeAction?.label || "Confirm Action"}
        description={activeAction?.description || "Are you sure you want to proceed?"}
        confirmText="Execute"
        onConfirm={handleActionConfirm}
        isLoading={actionMutation.isPending}
        variant={activeAction?.variant}
      />
    </div>
  );
}
