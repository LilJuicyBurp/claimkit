import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, MessageSquare, Trash2, Pencil, Phone, Mail, User, ArrowUpRight, ArrowDownLeft, AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { CommunicationLog } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  contactName: z.string().min(1, "Contact name is required"),
  contactRole: z.string().optional(),
  contactMethod: z.string().optional(),
  direction: z.string().optional(),
  subject: z.string().optional(),
  notes: z.string().optional(),
  communicationDate: z.string().min(1, "Date is required"),
  followUpDate: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const methodIcons: Record<string, typeof Phone> = {
  phone: Phone,
  email: Mail,
  in_person: User,
};

export default function Communications() {
  const params = useParams<{ id: string }>();
  const claimId = params.id;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CommunicationLog | null>(null);
  const [roleFilter, setRoleFilter] = useState("all");

  const { data: logs, isLoading } = useQuery<CommunicationLog[]>({
    queryKey: ["/api/claims", claimId, "communications"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/communications`);
      return res.json();
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { contactName: "", contactRole: "adjuster", contactMethod: "phone", direction: "outgoing", subject: "", notes: "", communicationDate: "", followUpDate: "" },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const res = await apiRequest("POST", `/api/claims/${claimId}/communications`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "communications"] });
      form.reset();
      setOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: FormValues }) => {
      const res = await apiRequest("PATCH", `/api/claims/${claimId}/communications/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "communications"] });
      setEditing(null);
      setOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/claims/${claimId}/communications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "communications"] });
    },
  });

  const onSubmit = (values: FormValues) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const openEdit = (log: CommunicationLog) => {
    setEditing(log);
    form.reset({
      contactName: log.contactName,
      contactRole: log.contactRole,
      contactMethod: log.contactMethod,
      direction: log.direction,
      subject: log.subject,
      notes: log.notes,
      communicationDate: log.communicationDate,
      followUpDate: log.followUpDate,
    });
    setOpen(true);
  };

  const openNew = () => {
    setEditing(null);
    form.reset({ contactName: "", contactRole: "adjuster", contactMethod: "phone", direction: "outgoing", subject: "", notes: "", communicationDate: "", followUpDate: "" });
    setOpen(true);
  };

  const filtered = (logs || []).filter((log) => {
    if (roleFilter === "all") return true;
    return log.contactRole === roleFilter;
  });

  const isOverdue = (followUp: string) => {
    if (!followUp) return false;
    return new Date(followUp) < new Date();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Communications</h1>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}>
          <DialogTrigger asChild>
            <Button onClick={openNew} data-testid="add-comm-btn">
              <Plus className="mr-2 h-4 w-4" />
              Log Communication
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Communication" : "Log Communication"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="contactName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Name</FormLabel>
                      <FormControl><Input placeholder="Who did you speak with?" {...field} data-testid="comm-contact" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="contactRole" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger data-testid="comm-role"><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="adjuster">Adjuster</SelectItem>
                          <SelectItem value="contractor">Contractor</SelectItem>
                          <SelectItem value="agent">Agent</SelectItem>
                          <SelectItem value="insurer">Insurer</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField control={form.control} name="contactMethod" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Method</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger data-testid="comm-method"><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="phone">Phone</SelectItem>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="in_person">In Person</SelectItem>
                          <SelectItem value="letter">Letter</SelectItem>
                          <SelectItem value="portal">Portal</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="direction" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Direction</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger data-testid="comm-direction"><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="outgoing">Outgoing</SelectItem>
                          <SelectItem value="incoming">Incoming</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="communicationDate" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl><Input type="date" {...field} data-testid="comm-date" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="subject" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <FormControl><Input placeholder="Topic of conversation" {...field} data-testid="comm-subject" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl><Textarea rows={3} placeholder="Key points discussed..." {...field} data-testid="comm-notes" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="followUpDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Follow-up Date</FormLabel>
                    <FormControl><Input type="date" {...field} data-testid="comm-followup" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending} data-testid="comm-submit">
                  {editing ? "Update" : "Log Communication"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Select value={roleFilter} onValueChange={setRoleFilter}>
        <SelectTrigger className="w-[180px]" data-testid="role-filter">
          <SelectValue placeholder="All roles" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All roles</SelectItem>
          <SelectItem value="adjuster">Adjuster</SelectItem>
          <SelectItem value="contractor">Contractor</SelectItem>
          <SelectItem value="agent">Agent</SelectItem>
          <SelectItem value="insurer">Insurer</SelectItem>
          <SelectItem value="other">Other</SelectItem>
        </SelectContent>
      </Select>

      {isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="mb-2 text-lg font-medium">No communications logged</p>
            <p className="text-sm text-muted-foreground">Keep a record of all conversations about your claim.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((log) => {
            const MethodIcon = methodIcons[log.contactMethod] || MessageSquare;
            const DirectionIcon = log.direction === "incoming" ? ArrowDownLeft : ArrowUpRight;
            return (
              <Card key={log.id} data-testid={`comm-card-${log.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted">
                        <MethodIcon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{log.contactName}</p>
                          <Badge variant="outline" className="text-xs">{log.contactRole}</Badge>
                          <DirectionIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                        {log.subject && <p className="text-sm">{log.subject}</p>}
                        <p className="text-xs text-muted-foreground">{log.communicationDate} via {log.contactMethod}</p>
                        {log.notes && <p className="mt-1 text-sm text-muted-foreground">{log.notes}</p>}
                        {log.followUpDate && (
                          <p className={`mt-1 flex items-center gap-1 text-xs ${isOverdue(log.followUpDate) ? "text-destructive" : "text-muted-foreground"}`}>
                            {isOverdue(log.followUpDate) && <AlertTriangle className="h-3 w-3" />}
                            Follow-up: {log.followUpDate}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(log)} data-testid={`edit-comm-${log.id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(log.id)} data-testid={`delete-comm-${log.id}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
