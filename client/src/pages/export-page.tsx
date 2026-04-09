import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Download, FileImage, Clock, Package, MessageSquare, CheckSquare, AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Claim, ClaimFile, TimelineEvent, InventoryItem, CommunicationLog, ChecklistItem } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { StatCard } from "@/components/stat-card";

export default function ExportPage() {
  const params = useParams<{ id: string }>();
  const claimId = params.id;

  const { data: claim } = useQuery<Claim>({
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

  const { data: timeline } = useQuery<TimelineEvent[]>({
    queryKey: ["/api/claims", claimId, "timeline"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/timeline`);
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

  const { data: communications } = useQuery<CommunicationLog[]>({
    queryKey: ["/api/claims", claimId, "communications"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/communications`);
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

  const handleDownload = async () => {
    const res = await apiRequest("GET", `/api/claims/${claimId}/export`);
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `claim-${claimId}-export.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  if (!claim) {
    return <Skeleton className="h-64" />;
  }

  const totalValue = (inventory || []).reduce((sum, i) => sum + parseFloat(i.estimatedValue || "0") * i.quantity, 0);
  const completedChecklist = (checklist || []).filter((c) => c.isCompleted).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Export Evidence Packet</h1>
        <Button onClick={handleDownload} data-testid="download-export">
          <Download className="mr-2 h-4 w-4" />
          Download JSON
        </Button>
      </div>

      <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
        <CardContent className="flex items-start gap-3 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Important Disclaimer</p>
            <p className="text-sm text-amber-700 dark:text-amber-300">
              ClaimKit helps organize claim evidence. It does not provide legal or insurance advice. This export does not guarantee claim approval. Consult a licensed professional for guidance on your specific situation.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Evidence Files" value={(files || []).length} icon={FileImage} />
        <StatCard label="Timeline Events" value={(timeline || []).length} icon={Clock} />
        <StatCard label="Inventory Items" value={(inventory || []).length} icon={Package} />
        <StatCard label="Communications" value={(communications || []).length} icon={MessageSquare} />
        <StatCard label="Checklist Done" value={`${completedChecklist}/${(checklist || []).length}`} icon={CheckSquare} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Export Preview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium">Claim: {claim.title}</p>
            {claim.claimNumber && <p className="text-sm text-muted-foreground">Claim #{claim.claimNumber}</p>}
            {claim.insurerName && <p className="text-sm text-muted-foreground">Insurer: {claim.insurerName}</p>}
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium">Total Estimated Damage</p>
              <p className="text-lg font-semibold">${totalValue.toLocaleString()}</p>
            </div>
            <div>
              <p className="font-medium">Incident Date</p>
              <p>{claim.incidentDate || "Not specified"}</p>
            </div>
          </div>
          <Separator />
          <p className="text-xs text-muted-foreground">
            The export includes all claim details, evidence file metadata, timeline events, inventory items, communication logs, and checklist items. Files themselves are not included in the JSON export.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
