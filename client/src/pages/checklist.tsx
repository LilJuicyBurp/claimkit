import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, CheckSquare, Trash2, ListChecks } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { ChecklistItem } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const priorityColors: Record<string, string> = {
  high: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  low: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
};

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  priority: z.string().optional(),
  category: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const suggestedItems = [
  { title: "Take photos of all damaged areas", description: "Document every room and item with clear, well-lit photos", priority: "high", category: "photo" },
  { title: "File police report (if applicable)", description: "Required for theft or vandalism claims", priority: "medium", category: "form" },
  { title: "Gather purchase receipts for damaged items", description: "Check email, bank statements, and filing cabinet", priority: "high", category: "receipt" },
  { title: "Get contractor repair estimates", description: "Obtain at least 2-3 written estimates", priority: "high", category: "documentation" },
  { title: "Complete Proof of Loss form", description: "Formal sworn statement of the facts of the loss", priority: "medium", category: "form" },
  { title: "Record video walkthrough of damage", description: "Narrated video tour of all affected areas", priority: "medium", category: "photo" },
  { title: "Notify mortgage company", description: "Required if there is an outstanding mortgage on the property", priority: "low", category: "documentation" },
  { title: "Save all communication records", description: "Keep copies of all emails, letters, and call notes", priority: "medium", category: "documentation" },
];

export default function Checklist() {
  const params = useParams<{ id: string }>();
  const claimId = params.id;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: items, isLoading } = useQuery<ChecklistItem[]>({
    queryKey: ["/api/claims", claimId, "checklist"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/checklist`);
      return res.json();
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", description: "", priority: "medium", category: "documentation" },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const res = await apiRequest("POST", `/api/claims/${claimId}/checklist`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "checklist"] });
      form.reset();
      setOpen(false);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isCompleted }: { id: number; isCompleted: number }) => {
      const res = await apiRequest("PATCH", `/api/claims/${claimId}/checklist/${id}`, { isCompleted });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "checklist"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/claims/${claimId}/checklist/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "checklist"] });
    },
  });

  const addSuggestedMutation = useMutation({
    mutationFn: async () => {
      for (const item of suggestedItems) {
        await apiRequest("POST", `/api/claims/${claimId}/checklist`, item);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "checklist"] });
    },
  });

  const completed = (items || []).filter((i) => i.isCompleted).length;
  const total = (items || []).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Checklist</h1>
        <div className="flex gap-2">
          {(items || []).length === 0 && (
            <Button
              variant="outline"
              onClick={() => addSuggestedMutation.mutate()}
              disabled={addSuggestedMutation.isPending}
              data-testid="add-suggested-btn"
            >
              <ListChecks className="mr-2 h-4 w-4" />
              {addSuggestedMutation.isPending ? "Adding..." : "Add Suggested Items"}
            </Button>
          )}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-checklist-btn">
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Checklist Item</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl><Input placeholder="What needs to be done?" {...field} data-testid="checklist-title" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl><Textarea rows={2} placeholder="Additional details..." {...field} data-testid="checklist-desc" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="priority" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Priority</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger data-testid="checklist-priority"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="category" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger data-testid="checklist-category"><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="documentation">Documentation</SelectItem>
                            <SelectItem value="photo">Photo</SelectItem>
                            <SelectItem value="receipt">Receipt</SelectItem>
                            <SelectItem value="form">Form</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="checklist-submit">
                    Add Item
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {total > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{completed} of {total} ({pct}%)</span>
            </div>
            <Progress value={pct} className="h-2" />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : (items || []).length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckSquare className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="mb-2 text-lg font-medium">No checklist items</p>
            <p className="mb-4 text-sm text-muted-foreground">Track what documentation and evidence you still need to gather.</p>
            <Button
              variant="outline"
              onClick={() => addSuggestedMutation.mutate()}
              disabled={addSuggestedMutation.isPending}
              data-testid="empty-add-suggested"
            >
              <ListChecks className="mr-2 h-4 w-4" />
              Add Suggested Items
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {(items || []).map((item) => (
            <Card key={item.id} data-testid={`checklist-item-${item.id}`}>
              <CardContent className="flex items-start gap-3 p-4">
                <Checkbox
                  checked={!!item.isCompleted}
                  onCheckedChange={(checked) => toggleMutation.mutate({ id: item.id, isCompleted: checked ? 1 : 0 })}
                  className="mt-0.5"
                  data-testid={`check-${item.id}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className={`text-sm font-medium ${item.isCompleted ? "text-muted-foreground line-through" : ""}`}>{item.title}</p>
                    <Badge variant="secondary" className={`text-xs ${priorityColors[item.priority] || ""}`}>
                      {item.priority}
                    </Badge>
                    <Badge variant="outline" className="text-xs">{item.category}</Badge>
                  </div>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                  )}
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(item.id)} data-testid={`delete-checklist-${item.id}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
