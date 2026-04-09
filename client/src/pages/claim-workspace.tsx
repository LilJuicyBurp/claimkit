import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { FileImage, Package, CheckSquare, Clock, Pencil, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Claim, TimelineEvent, ClaimFile, InventoryItem, ChecklistItem } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { StatCard } from "@/components/stat-card";
import { ClaimForm } from "@/components/claim-form";

const statusColors: Record<string, string> = {
  open: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  in_progress: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  submitted: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
  resolved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  closed: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
};

const statusLabels: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  submitted: "Submitted",
  resolved: "Resolved",
  closed: "Closed",
};

export default function ClaimWorkspace() {
  const params = useParams<{ id: string }>();
  const claimId = params.id;
  const [editOpen, setEditOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: claim, isLoading } = useQuery<Claim>({
    queryKey: ["/api/claims", claimId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}`);
      return res.json();
    },
  });

  const { data: files } = useQuery<ClaimFile[]>({
    queryKey: ["/api/claims", claimId, "files"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/files`);
      return res.json();
    },
  });

  const { data: inventory } = useQuery<InventoryItem[]>({
    queryKey: ["/api/claims", claimId, "inventory"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/inventory`);
      return res.json();
    },
  });

  const { data: checklist } = useQuery<ChecklistItem[]>({
    queryKey: ["/api/claims", claimId, "checklist"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/checklist`);
      return res.json();
    },
  });

  const { data: timeline } = useQuery<TimelineEvent[]>({
    queryKey: ["/api/claims", claimId, "timeline"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/timeline`);
      return res.json();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("PATCH", `/api/claims/${claimId}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId] });
      setEditOpen(false);
    },
  });

  const seedMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/claims/${claimId}/seed`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId] });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20" />)}
        </div>
      </div>
    );
  }

  if (!claim) {
    return <p className="text-muted-foreground">Claim not found.</p>;
  }

  const completedChecklist = (checklist || []).filter((c) => c.isCompleted).length;
  const totalChecklist = (checklist || []).length;
  const checklistPct = totalChecklist > 0 ? Math.round((completedChecklist / totalChecklist) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">{claim.title}</h1>
            <Badge variant="secondary" className={statusColors[claim.status] || ""}>
              {statusLabels[claim.status] || claim.status}
            </Badge>
          </div>
          {claim.claimNumber && (
            <p className="mt-1 text-sm text-muted-foreground">{claim.claimNumber}</p>
          )}
          {claim.incidentDate && (
            <p className="text-sm text-muted-foreground">Incident: {claim.incidentDate}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => seedMutation.mutate()}
            disabled={seedMutation.isPending}
            data-testid="seed-data-btn"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            {seedMutation.isPending ? "Seeding..." : "Add Sample Data"}
          </Button>
          <Sheet open={editOpen} onOpenChange={setEditOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" data-testid="edit-claim-btn">
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Edit Claim</SheetTitle>
              </SheetHeader>
              <div className="mt-6">
                <ClaimForm
                  defaultValues={{
                    title: claim.title,
                    claimNumber: claim.claimNumber,
                    insurerName: claim.insurerName,
                    policyNumber: claim.policyNumber,
                    incidentDate: claim.incidentDate,
                    incidentType: claim.incidentType,
                    description: claim.description,
                    propertyAddress: claim.propertyAddress,
                  }}
                  onSubmit={(values) => updateMutation.mutate(values)}
                  isLoading={updateMutation.isPending}
                  submitLabel="Update Claim"
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {claim.description && (
        <p className="text-sm text-muted-foreground">{claim.description}</p>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Evidence Files" value={(files || []).length} icon={FileImage} />
        <StatCard label="Inventory Items" value={(inventory || []).length} icon={Package} />
        <StatCard label="Checklist" value={`${checklistPct}%`} icon={CheckSquare} />
        <StatCard label="Timeline Events" value={(timeline || []).length} icon={Clock} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {(timeline || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No timeline events yet. Add sample data or create events from the Timeline page.</p>
          ) : (
            <div className="space-y-3">
              {(timeline || []).slice(-5).reverse().map((event) => (
                <div key={event.id} className="flex items-start gap-3">
                  <div className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Clock className="h-3 w-3 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{event.title}</p>
                    <p className="text-xs text-muted-foreground">{event.eventDate}{event.eventTime ? ` at ${event.eventTime}` : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
