import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Package, Trash2, Pencil, DollarSign } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { InventoryItem } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

const roomOptions = [
  { value: "living_room", label: "Living Room" },
  { value: "kitchen", label: "Kitchen" },
  { value: "bedroom", label: "Bedroom" },
  { value: "bathroom", label: "Bathroom" },
  { value: "garage", label: "Garage" },
  { value: "basement", label: "Basement" },
  { value: "exterior", label: "Exterior" },
  { value: "attic", label: "Attic" },
  { value: "office", label: "Office" },
  { value: "dining_room", label: "Dining Room" },
  { value: "other", label: "Other" },
];

const categoryOptions = [
  { value: "furniture", label: "Furniture" },
  { value: "electronics", label: "Electronics" },
  { value: "appliances", label: "Appliances" },
  { value: "clothing", label: "Clothing" },
  { value: "structural", label: "Structural" },
  { value: "other", label: "Other" },
];

const conditionColors: Record<string, string> = {
  destroyed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  damaged: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  repairable: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  missing: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
};

const formSchema = z.object({
  itemName: z.string().min(1, "Item name is required"),
  room: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  quantity: z.number().min(1).optional(),
  estimatedValue: z.string().optional(),
  condition: z.string().optional(),
  receiptAvailable: z.boolean().optional(),
  photoAttached: z.boolean().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function Inventory() {
  const params = useParams<{ id: string }>();
  const claimId = params.id;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [roomFilter, setRoomFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const { data: items, isLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/claims", claimId, "inventory"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/inventory`);
      return res.json();
    },
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { itemName: "", room: "", category: "", description: "", quantity: 1, estimatedValue: "0", condition: "damaged", receiptAvailable: false, photoAttached: false },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const res = await apiRequest("POST", `/api/claims/${claimId}/inventory`, {
        ...data,
        receiptAvailable: data.receiptAvailable ? 1 : 0,
        photoAttached: data.photoAttached ? 1 : 0,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "inventory"] });
      form.reset();
      setOpen(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: FormValues }) => {
      const res = await apiRequest("PATCH", `/api/claims/${claimId}/inventory/${id}`, {
        ...data,
        receiptAvailable: data.receiptAvailable ? 1 : 0,
        photoAttached: data.photoAttached ? 1 : 0,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "inventory"] });
      setEditing(null);
      setOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/claims/${claimId}/inventory/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "inventory"] });
    },
  });

  const onSubmit = (values: FormValues) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    form.reset({
      itemName: item.itemName,
      room: item.room,
      category: item.category,
      description: item.description,
      quantity: item.quantity,
      estimatedValue: item.estimatedValue,
      condition: item.condition,
      receiptAvailable: item.receiptAvailable === 1,
      photoAttached: item.photoAttached === 1,
    });
    setOpen(true);
  };

  const openNew = () => {
    setEditing(null);
    form.reset({ itemName: "", room: "", category: "", description: "", quantity: 1, estimatedValue: "0", condition: "damaged", receiptAvailable: false, photoAttached: false });
    setOpen(true);
  };

  const filtered = (items || []).filter((item) => {
    const matchRoom = roomFilter === "all" || item.room === roomFilter;
    const matchCat = categoryFilter === "all" || item.category === categoryFilter;
    return matchRoom && matchCat;
  });

  const totalValue = filtered.reduce((sum, item) => sum + parseFloat(item.estimatedValue || "0") * item.quantity, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Damage Inventory</h1>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}>
          <DialogTrigger asChild>
            <Button onClick={openNew} data-testid="add-item-btn">
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Item" : "Add Inventory Item"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="itemName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Item Name</FormLabel>
                    <FormControl><Input placeholder="e.g., Sectional Sofa" {...field} data-testid="item-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="room" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Room</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger data-testid="item-room"><SelectValue placeholder="Select room" /></SelectTrigger></FormControl>
                        <SelectContent>{roomOptions.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="category" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger data-testid="item-category"><SelectValue placeholder="Select category" /></SelectTrigger></FormControl>
                        <SelectContent>{categoryOptions.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <FormField control={form.control} name="quantity" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantity</FormLabel>
                      <FormControl><Input type="number" min={1} {...field} onChange={(e) => field.onChange(parseInt(e.target.value) || 1)} data-testid="item-quantity" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="estimatedValue" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Est. Value ($)</FormLabel>
                      <FormControl><Input placeholder="0" {...field} data-testid="item-value" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="condition" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condition</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger data-testid="item-condition"><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="destroyed">Destroyed</SelectItem>
                          <SelectItem value="damaged">Damaged</SelectItem>
                          <SelectItem value="repairable">Repairable</SelectItem>
                          <SelectItem value="missing">Missing</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea rows={2} placeholder="Details..." {...field} data-testid="item-description" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="flex gap-6">
                  <FormField control={form.control} name="receiptAvailable" render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} data-testid="item-receipt" /></FormControl>
                      <FormLabel className="font-normal">Receipt available</FormLabel>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="photoAttached" render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} data-testid="item-photo" /></FormControl>
                      <FormLabel className="font-normal">Photo attached</FormLabel>
                    </FormItem>
                  )} />
                </div>
                <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending} data-testid="item-submit">
                  {editing ? "Update Item" : "Add Item"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="flex items-center gap-3 p-4">
          <DollarSign className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium">Total Estimated Value:</span>
          <span className="text-lg font-semibold">${totalValue.toLocaleString()}</span>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Select value={roomFilter} onValueChange={setRoomFilter}>
          <SelectTrigger className="w-[160px]" data-testid="room-filter">
            <SelectValue placeholder="All rooms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All rooms</SelectItem>
            {roomOptions.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[160px]" data-testid="category-filter">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categoryOptions.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="mb-2 text-lg font-medium">No inventory items</p>
            <p className="text-sm text-muted-foreground">Track damaged or lost items to support your claim.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Room</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Est. Value</TableHead>
                <TableHead>Condition</TableHead>
                <TableHead className="text-center">Receipt</TableHead>
                <TableHead className="text-center">Photo</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id} data-testid={`inventory-row-${item.id}`}>
                  <TableCell className="font-medium">{item.itemName}</TableCell>
                  <TableCell className="text-sm">{item.room ? item.room.replace("_", " ") : "-"}</TableCell>
                  <TableCell className="text-sm">{item.category || "-"}</TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">${parseFloat(item.estimatedValue || "0").toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={`text-xs ${conditionColors[item.condition] || ""}`}>
                      {item.condition}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">{item.receiptAvailable ? "Yes" : "No"}</TableCell>
                  <TableCell className="text-center">{item.photoAttached ? "Yes" : "No"}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(item)} data-testid={`edit-item-${item.id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteMutation.mutate(item.id)} data-testid={`delete-item-${item.id}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
