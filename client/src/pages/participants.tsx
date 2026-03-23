import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useMemo } from "react";
import { Search, RefreshCw, Users, AlertCircle } from "lucide-react";
import type { Participant } from "@shared/schema";
import { getParticipantName, getParticipantStatus } from "@shared/schema";

type StatusFilter = "all" | "registered" | "confirmed" | "checked-in" | "no-show";

export default function ParticipantsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const { data: participants = [], isLoading, isError, refetch } = useQuery<Participant[]>({
    queryKey: ["/api/participants"],
  });

  const filteredParticipants = useMemo(() => {
    return participants.filter((participant) => {
      const name = getParticipantName(participant);
      const matchesSearch =
        name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        participant.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (participant.orgName?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

      const status = getParticipantStatus(participant);
      const matchesStatus = statusFilter === "all" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [participants, searchQuery, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts = { registered: 0, confirmed: 0, "checked-in": 0, "no-show": 0 };
    participants.forEach((p) => {
      const status = getParticipantStatus(p);
      if (status in counts) {
        counts[status as keyof typeof counts]++;
      }
    });
    return counts;
  }, [participants]);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Participants</h1>
          <p className="text-muted-foreground">
            View and search registered participants
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => refetch()}
          disabled={isLoading}
          data-testid="button-refresh-participants"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="hover-elevate cursor-pointer" onClick={() => setStatusFilter("registered")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Registered</span>
              <StatusBadge status="registered" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-count-registered">
              {isLoading ? <Skeleton className="h-8 w-12" /> : statusCounts.registered}
            </div>
          </CardContent>
        </Card>
        <Card className="hover-elevate cursor-pointer" onClick={() => setStatusFilter("confirmed")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Confirmed</span>
              <StatusBadge status="confirmed" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-count-confirmed">
              {isLoading ? <Skeleton className="h-8 w-12" /> : statusCounts.confirmed}
            </div>
          </CardContent>
        </Card>
        <Card className="hover-elevate cursor-pointer" onClick={() => setStatusFilter("checked-in")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Checked In</span>
              <StatusBadge status="checked-in" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-count-checked-in">
              {isLoading ? <Skeleton className="h-8 w-12" /> : statusCounts["checked-in"]}
            </div>
          </CardContent>
        </Card>
        <Card className="hover-elevate cursor-pointer" onClick={() => setStatusFilter("no-show")}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">No Show</span>
              <StatusBadge status="no-show" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-count-no-show">
              {isLoading ? <Skeleton className="h-8 w-12" /> : statusCounts["no-show"]}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Participant List
              </CardTitle>
              <CardDescription>
                {filteredParticipants.length} of {participants.length} participants
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, or organization..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-full sm:w-64"
                  data-testid="input-search-participants"
                />
              </div>
              <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val as StatusFilter)}>
                <SelectTrigger className="w-full sm:w-40" data-testid="select-status-filter">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="registered">Registered</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="checked-in">Checked In</SelectItem>
                  <SelectItem value="no-show">No Show</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isError ? (
            <div className="flex items-center justify-center gap-3 py-8 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <span>Failed to load participants. Please try again.</span>
            </div>
          ) : isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredParticipants.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Users className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-lg font-medium">No participants found</p>
              <p className="text-sm">Try adjusting your search or filter criteria</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredParticipants.map((participant, index) => (
                    <TableRow key={participant.submissionId || index} data-testid={`row-participant-${participant.submissionId || index}`}>
                      <TableCell className="font-medium">{getParticipantName(participant)}</TableCell>
                      <TableCell className="text-muted-foreground">{participant.orgName || "-"}</TableCell>
                      <TableCell className="text-muted-foreground">{participant.email}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {participant.city && participant.state ? `${participant.city}, ${participant.state}` : "-"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={getParticipantStatus(participant)} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {participant.paymentStatus || (participant.paymentNeeded === "Yes" ? "Pending" : "-")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
