import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Upload, FileImage, Trash2, File, Film, Receipt, Mail } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { ClaimFile } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

const categories = [
  { value: "photo", label: "Photos", icon: FileImage },
  { value: "video", label: "Videos", icon: Film },
  { value: "receipt", label: "Receipts", icon: Receipt },
  { value: "pdf", label: "PDFs", icon: File },
  { value: "email_note", label: "Email/Notes", icon: Mail },
];

const rooms = [
  { value: "", label: "No room" },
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

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Evidence() {
  const params = useParams<{ id: string }>();
  const claimId = params.id;
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [uploadCategory, setUploadCategory] = useState("photo");
  const [uploadRoom, setUploadRoom] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");

  const { data: files, isLoading } = useQuery<ClaimFile[]>({
    queryKey: ["/api/claims", claimId, "files"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/claims/${claimId}/files`);
      return res.json();
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", uploadCategory);
      formData.append("room", uploadRoom);
      formData.append("description", uploadDescription);
      const res = await fetch(`/api/claims/${claimId}/files`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "files"] });
      setUploadDescription("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (fileId: number) => {
      await apiRequest("DELETE", `/api/claims/${claimId}/files/${fileId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/claims", claimId, "files"] });
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
    }
    e.target.value = "";
  };

  const filtered = (files || []).filter((f) => {
    if (categoryFilter === "all") return true;
    return f.category === categoryFilter;
  });

  const categoryIcon = (cat: string) => {
    const found = categories.find((c) => c.value === cat);
    return found ? found.icon : File;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Evidence</h1>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid gap-4 md:grid-cols-5">
            <Select value={uploadCategory} onValueChange={setUploadCategory}>
              <SelectTrigger data-testid="upload-category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={uploadRoom} onValueChange={setUploadRoom}>
              <SelectTrigger data-testid="upload-room">
                <SelectValue placeholder="Room (optional)" />
              </SelectTrigger>
              <SelectContent>
                {rooms.map((r) => (
                  <SelectItem key={r.value || "none"} value={r.value || "none"}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Description (optional)"
              value={uploadDescription}
              onChange={(e) => setUploadDescription(e.target.value)}
              className="col-span-2"
              data-testid="upload-description"
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadMutation.isPending}
              data-testid="upload-btn"
            >
              <Upload className="mr-2 h-4 w-4" />
              {uploadMutation.isPending ? "Uploading..." : "Upload File"}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileSelect}
              data-testid="file-input"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button
          variant={categoryFilter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setCategoryFilter("all")}
          data-testid="filter-all"
        >
          All
        </Button>
        {categories.map((c) => (
          <Button
            key={c.value}
            variant={categoryFilter === c.value ? "default" : "outline"}
            size="sm"
            onClick={() => setCategoryFilter(c.value)}
            data-testid={`filter-${c.value}`}
          >
            <c.icon className="mr-1 h-3.5 w-3.5" />
            {c.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileImage className="mb-4 h-12 w-12 text-muted-foreground" />
            <p className="mb-2 text-lg font-medium">No evidence files</p>
            <p className="text-sm text-muted-foreground">Upload photos, videos, receipts, or documents to build your evidence packet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((file) => {
            const Icon = categoryIcon(file.category);
            return (
              <Card key={file.id} data-testid={`file-card-${file.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-muted">
                      <Icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{file.originalName}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge variant="outline" className="text-xs">{file.category}</Badge>
                        {file.room && <Badge variant="outline" className="text-xs">{file.room.replace("_", " ")}</Badge>}
                        <span className="text-xs text-muted-foreground">{formatFileSize(file.fileSize)}</span>
                      </div>
                      {file.description && (
                        <p className="mt-1 truncate text-xs text-muted-foreground">{file.description}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteMutation.mutate(file.id)}
                      data-testid={`delete-file-${file.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
