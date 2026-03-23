import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useMemo, useState } from "react";
import { DollarSign, Award, Users, Store, Search, Calendar, ChevronRight, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Link, useRoute } from "wouter";

interface SquareRow {
  date: string;
  customerName: string;
  item: string;
  qty: number;
  gross: number;
  net: number;
}

interface PurposeSummary {
  purpose: string;
  qty: number;
  gross: number;
  net: number;
  rows: number;
}

interface PaymentSummary {
  filters: { from: string; to: string; dateMin: string | null; dateMax: string | null };
  totals: { gross: number; net: number; rows: number };
  byPurpose: PurposeSummary[];
  byItem: { item: string; qty: number; gross: number; net: number; rows: number }[];
  purposeTotals: Record<string, { gross: number; net: number; rows: number }>;
  rowsByPurpose: {
    Sponsors: SquareRow[];
    Participants: SquareRow[];
    Vendors: SquareRow[];
    Other: SquareRow[];
  };
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function getTierBadge(item: string) {
  const lower = item.toLowerCase();
  if (lower.includes("ruby")) return <Badge variant="destructive">Ruby</Badge>;
  if (lower.includes("gold")) return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30">Gold</Badge>;
  if (lower.includes("silver")) return <Badge variant="secondary">Silver</Badge>;
  if (lower.includes("bronze")) return <Badge variant="outline" className="bg-orange-700/10 text-orange-700 dark:text-orange-400 border-orange-700/30">Bronze</Badge>;
  return null;
}

function PaymentTable({
  rows,
  qtyLabel,
  showTier,
  searchQuery,
}: {
  rows: SquareRow[];
  qtyLabel: string;
  showTier?: boolean;
  searchQuery: string;
}) {
  const filtered = useMemo(() => {
    if (!searchQuery) return rows;
    const lower = searchQuery.toLowerCase();
    return rows.filter(
      (r) =>
        r.customerName.toLowerCase().includes(lower) ||
        r.item.toLowerCase().includes(lower)
    );
  }, [rows, searchQuery]);

  const totalGross = useMemo(() => filtered.reduce((s, r) => s + r.gross, 0), [filtered]);
  const totalQty = useMemo(() => filtered.reduce((s, r) => s + r.qty, 0), [filtered]);

  if (rows.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No payment data yet for this category.
      </div>
    );
  }

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer Name</TableHead>
            {showTier && <TableHead>Tier</TableHead>}
            <TableHead>Item</TableHead>
            <TableHead className="text-center">{qtyLabel}</TableHead>
            <TableHead className="text-right">Gross Sales</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((row, index) => (
            <TableRow key={`${row.customerName}-${index}`} data-testid={`row-payment-${index}`}>
              <TableCell className="font-medium">{row.customerName || "—"}</TableCell>
              {showTier && <TableCell>{getTierBadge(row.item)}</TableCell>}
              <TableCell className="text-muted-foreground text-sm">{row.item}</TableCell>
              <TableCell className="text-center">{row.qty}</TableCell>
              <TableCell className="text-right font-medium">{formatCurrency(row.gross)}</TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-muted/50 font-bold">
            <TableCell colSpan={showTier ? 3 : 2}>Total ({filtered.length} entries)</TableCell>
            <TableCell className="text-center">{totalQty}</TableCell>
            <TableCell className="text-right">{formatCurrency(totalGross)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

function YearView({ year }: { year: string }) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading, isError, error } = useQuery<PaymentSummary>({
    queryKey: ["/api/payments/summary", year],
    queryFn: async () => {
      const res = await fetch(`/api/payments/summary?year=${year}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
      return res.json();
    },
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-48 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <p className="font-medium">Failed to load payment data</p>
          <p className="text-sm">{error instanceof Error ? error.message : "Unknown error"}</p>
        </CardContent>
      </Card>
    );
  }

  const sponsors = data?.rowsByPurpose?.Sponsors ?? [];
  const participants = data?.rowsByPurpose?.Participants ?? [];
  const vendors = data?.rowsByPurpose?.Vendors ?? [];
  const other = data?.rowsByPurpose?.Other ?? [];

  const purposeTotals = data?.purposeTotals ?? {};
  const sponsorTotal = purposeTotals["Sponsors"]?.gross ?? sponsors.reduce((s, r) => s + r.gross, 0);
  const participantTotal = purposeTotals["Participants"]?.gross ?? participants.reduce((s, r) => s + r.gross, 0);
  const vendorTotal = purposeTotals["Vendors"]?.gross ?? vendors.reduce((s, r) => s + r.gross, 0);
  const grandTotal = data?.totals?.gross ?? (sponsorTotal + participantTotal + vendorTotal);

  const hasData = sponsors.length > 0 || participants.length > 0 || vendors.length > 0 || other.length > 0;

  const sponsorCount = purposeTotals["Sponsors"]?.rows ?? sponsors.length;
  const participantCount = purposeTotals["Participants"]?.rows ?? participants.length;
  const vendorCount = purposeTotals["Vendors"]?.rows ?? vendors.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Total Revenue</span>
              <DollarSign className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-total-revenue">
              {formatCurrency(grandTotal)}
            </div>
            {data?.totals?.rows ? (
              <p className="text-xs text-muted-foreground mt-1">{data.totals.rows} transactions</p>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Sponsors</span>
              <Award className="h-4 w-4 text-yellow-500" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-sponsor-total">
              {formatCurrency(sponsorTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{sponsorCount} sponsors</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Participants</span>
              <Users className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-participant-total">
              {formatCurrency(participantTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{participantCount} payments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Vendors</span>
              <Store className="h-4 w-4 text-green-500" />
            </div>
            <div className="text-2xl font-bold mt-1" data-testid="text-vendor-total">
              {formatCurrency(vendorTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{vendorCount} vendors</p>
          </CardContent>
        </Card>
      </div>

      {!hasData ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Calendar className="h-12 w-12 mb-4 opacity-50" />
            <p className="text-lg font-medium">No payment data yet for {year}</p>
            <p className="text-sm">Payment records will appear here as they come in from Square.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-payments"
            />
          </div>

          {sponsors.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-500" />
                  Sponsors
                </CardTitle>
                <CardDescription>{sponsorCount} sponsors — {formatCurrency(sponsorTotal)}</CardDescription>
              </CardHeader>
              <CardContent>
                <PaymentTable rows={sponsors} qtyLabel="Qty" showTier searchQuery={searchQuery} />
              </CardContent>
            </Card>
          )}

          {participants.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-500" />
                  Participants
                </CardTitle>
                <CardDescription>{participantCount} payments — {formatCurrency(participantTotal)}</CardDescription>
              </CardHeader>
              <CardContent>
                <PaymentTable rows={participants} qtyLabel="Vehicles" searchQuery={searchQuery} />
              </CardContent>
            </Card>
          )}

          {vendors.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Store className="h-5 w-5 text-green-500" />
                  Vendors
                </CardTitle>
                <CardDescription>{vendorCount} vendors — {formatCurrency(vendorTotal)}</CardDescription>
              </CardHeader>
              <CardContent>
                <PaymentTable rows={vendors} qtyLabel="Qty" searchQuery={searchQuery} />
              </CardContent>
            </Card>
          )}

          {other.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-muted-foreground" />
                  Other
                </CardTitle>
                <CardDescription>{other.length} entries</CardDescription>
              </CardHeader>
              <CardContent>
                <PaymentTable rows={other} qtyLabel="Qty" searchQuery={searchQuery} />
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export function PaymentsIndex() {
  const years = ["2026", "2025"];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Payments</h1>
        <p className="text-muted-foreground">
          Square payment summaries by year
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {years.map((year) => (
          <Link key={year} href={`/payments/${year}`}>
            <Card className="hover-elevate cursor-pointer" data-testid={`card-year-${year}`}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    {year}
                    {year === "2026" && <Badge variant="default">Current</Badge>}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </CardTitle>
                <CardDescription>
                  Click to view Square payment details
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function PaymentsYearPage() {
  const [, params] = useRoute("/payments/:year");
  const year = params?.year || "2026";

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-4">
        <Link href="/payments">
          <Button variant="ghost" size="sm" data-testid="button-back-payments">
            <ChevronRight className="h-4 w-4 rotate-180 mr-1" />
            All Years
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">
            {year} Payments
          </h1>
          <p className="text-muted-foreground">
            Square payment summary for Light Up Norwin {year}
          </p>
        </div>
      </div>

      <YearView year={year} />
    </div>
  );
}

export default PaymentsIndex;
