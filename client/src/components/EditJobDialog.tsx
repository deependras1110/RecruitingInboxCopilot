import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertJobSchema, type Job } from "@shared/schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const editJobSchema = insertJobSchema.partial().extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  requirements: z.array(z.string()).optional(),
  location: z.string().optional(),
  hiringManagerEmail: z.string().email("Please enter a valid email").optional().or(z.literal("")),
  technicalContactEmails: z.array(z.string()).optional(),
  isActive: z.boolean(),
});

type EditJobForm = z.infer<typeof editJobSchema>;

interface EditJobDialogProps {
  job: Job;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function EditJobDialog({ job, open, onOpenChange }: EditJobDialogProps) {
  const { toast } = useToast();
  const [requirementInput, setRequirementInput] = useState("");
  const [technicalEmailInput, setTechnicalEmailInput] = useState("");

  const form = useForm<EditJobForm>({
    resolver: zodResolver(editJobSchema),
    defaultValues: {
      title: job.title,
      description: job.description,
      requirements: job.requirements || [],
      location: job.location || "",
      hiringManagerEmail: job.hiringManagerEmail || "",
      technicalContactEmails: job.technicalContactEmails || [],
      isActive: job.isActive,
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: EditJobForm) => {
      const cleanedData = {
        ...data,
        location: data.location || null,
        hiringManagerEmail: data.hiringManagerEmail || null,
      };
      return apiRequest("PATCH", `/api/jobs/${job.id}`, cleanedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({
        title: "Success",
        description: "Job updated successfully",
      });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update job",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditJobForm) => {
    updateMutation.mutate(data);
  };

  const addRequirement = () => {
    if (requirementInput.trim()) {
      const currentRequirements = form.getValues("requirements") || [];
      form.setValue("requirements", [...currentRequirements, requirementInput.trim()]);
      setRequirementInput("");
    }
  };

  const removeRequirement = (index: number) => {
    const currentRequirements = form.getValues("requirements") || [];
    form.setValue("requirements", currentRequirements.filter((_, i) => i !== index));
  };

  const addTechnicalEmail = () => {
    if (technicalEmailInput.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(technicalEmailInput.trim())) {
      const currentEmails = form.getValues("technicalContactEmails") || [];
      if (!currentEmails.includes(technicalEmailInput.trim())) {
        form.setValue("technicalContactEmails", [...currentEmails, technicalEmailInput.trim()]);
        setTechnicalEmailInput("");
      }
    }
  };

  const removeTechnicalEmail = (index: number) => {
    const currentEmails = form.getValues("technicalContactEmails") || [];
    form.setValue("technicalContactEmails", currentEmails.filter((_, i) => i !== index));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Job</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Job Title</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Senior React Developer" data-testid="input-job-title" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="We are seeking an experienced React developer..." rows={4} data-testid="input-job-description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="San Francisco, CA (Remote)" data-testid="input-job-location" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="requirements"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Requirements</FormLabel>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        value={requirementInput}
                        onChange={(e) => setRequirementInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addRequirement();
                          }
                        }}
                        placeholder="Add a requirement..."
                        data-testid="input-add-requirement"
                      />
                      <Button type="button" onClick={addRequirement} variant="outline" data-testid="button-add-requirement">
                        Add
                      </Button>
                    </div>
                    {field.value && field.value.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {field.value.map((req, index) => (
                          <Badge key={index} variant="secondary" className="gap-1">
                            {req}
                            <X
                              className="w-3 h-3 cursor-pointer hover-elevate active-elevate-2"
                              onClick={() => removeRequirement(index)}
                              data-testid={`button-remove-requirement-${index}`}
                            />
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hiringManagerEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hiring Manager Email</FormLabel>
                  <FormControl>
                    <Input {...field} type="email" placeholder="manager@company.com" data-testid="input-hiring-manager-email" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="technicalContactEmails"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Technical Contact Emails</FormLabel>
                  <FormDescription>
                    These contacts will be notified about strong candidates
                  </FormDescription>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        value={technicalEmailInput}
                        onChange={(e) => setTechnicalEmailInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTechnicalEmail();
                          }
                        }}
                        type="email"
                        placeholder="tech-lead@company.com"
                        data-testid="input-add-technical-email"
                      />
                      <Button type="button" onClick={addTechnicalEmail} variant="outline" data-testid="button-add-technical-email">
                        Add
                      </Button>
                    </div>
                    {field.value && field.value.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {field.value.map((email, index) => (
                          <Badge key={index} variant="secondary" className="gap-1">
                            {email}
                            <X
                              className="w-3 h-3 cursor-pointer hover-elevate active-elevate-2"
                              onClick={() => removeTechnicalEmail(index)}
                              data-testid={`button-remove-technical-email-${index}`}
                            />
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-md border p-4">
                  <div className="space-y-0.5">
                    <FormLabel>Active Status</FormLabel>
                    <FormDescription>
                      Inactive jobs won't be used for candidate screening
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-job-active" />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-edit-job">
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-job">
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
