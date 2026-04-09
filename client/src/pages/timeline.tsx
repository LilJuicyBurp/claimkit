import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Clock, Trash2, Pencil, AlertCircle, Wrench, Eye, MessageSquare, DollarSign, HelpCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { TimelineEvent } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";

const eventTypeIcons: Record<string, typeof AlertCircle> = {
  incident: AlertCircle,
  repair: Wrench,
  inspection: Eye,
  communication: MessageSquare,
  payment: DollarSign,
  other: HelpCircle,
};

const eventTypeColors: Record<string, string> = {
  incident: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  repair: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  inspection: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  communication: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
  payment: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  other: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
};

const formSchema = z.object({
  eventDate: z.string().min(1, "Date is required"),
  eventTime: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  eventType: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function Timeline() {
  const params = useParams<{ id: string }>();
  const claimId = params.id;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TimelineEvent | null>(null);

  const { data: events, isLoading } = useQuery<TimelineEvent[]>({
    queryKey: ["/api/claims", claimId, "timeline"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/timeline`);
      return res.json();
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { eventDate: "", eventTime: "", title: "", description: "", eventType: "incident" },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const res = await apiRequest("POST", `/api/claims/${claimId}/timeline`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "timeline"] });
      form.reset();
      setOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: FormValues }) => {
      const res = await apiRequest("PATCH", `/api/claims/${claimId}/timeline/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "timeline"] });
      setEditing(null);
      setOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/claims/${claimId}/timeline/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "timeline"] });
    },
  });

  const onSubmit = (values: FormValues) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const openEdit = (event: TimelineEvent) => {
    setEditing(event);
    form.reset({
      eventDate: event.eventDate,
      eventTime: event.eventTime,
      title: event.title,
      description: event.description,
      eventType: event.eventType,
    });
    setOpen(true);
  };

  const openNew = () => {
    setEditing(null);
    form.reset({ eventDate: "", eventTime: "", title: "", description: "", eventType: "incident" });
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Timeline</h1>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}>
          <DialogTrigger asChild>
            <Button onClick={openNew} data-testid="add-event-btn">
              <Plus className="mr-2 h-4 w-4" />
              Add Event
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Event" : "Add Timeline Event"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="eventDate" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl><Input type="date" {...field} data-testid="event-date" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="eventTime" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Time</FormLabel>
                      <FormControl><Input type="time" {...field} data-testid="event-time" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="title" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl><Input placeholder="What happened?" {...field} data-testid="event-title" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="eventType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="event-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="incident">Incident</SelectItem>
                        <SelectItem value="repair">Repair</SelectItem>
                        <SelectItem value="inspection">Inspection</SelectItem>
                        <SelectItem value="communication">Communication</SelectItem>
                        <SelectItem value="payment">Payment</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea rows={3} placeholder="Details..." {...field} data-testid="event-description" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending} data-testid="event-submit">
                  {editing ? "Update Event" : "Add Event"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : (events || []).length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Clock className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="mb-2 text-lg font-medium">No timeline events</p>
            <p className="text-sm text-muted-foreground">Document the sequence of events related to your claim.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="relative ml-4 border-l-2 border-border pl-6">
          {(events || []).map((event) => {
            const Icon = eventTypeIcons[event.eventType] || HelpCircle;
            return (
              <div key={event.id} className="relative mb-6 last:mb-0" data-testid={`timeline-event-${event.id}`}>
                <div className="absolute -left-[calc(1.5rem+1px)] top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-primary/10">
                  <Icon className="h-3 w-3 text-primary" />
                </div>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{event.title}</p>
                      <Badge variant="secondary" className={`text-xs ${eventTypeColors[event.eventType] || ""}`}>
                        {event.eventType}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {event.eventDate}{event.eventTime ? ` at ${event.eventTime}` : ""}
                    </p>
                    {event.description && (
                      <p className="mt-1 text-sm text-muted-foreground">{event.description}</p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(event)} data-testid={`edit-event-${event.id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(event.id)} data-testid={`delete-event-${event.id}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
