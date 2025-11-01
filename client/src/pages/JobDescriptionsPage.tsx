import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Star } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import { Briefcase } from "lucide-react";

interface JobDescription {
  id: string;
  title: string;
  description: string;
  mustHave: string[];
  niceToHave: string[];
  isDefault: boolean;
}

const mockJobs: JobDescription[] = [
  {
    id: "1",
    title: "Senior React Developer",
    description: "Looking for an experienced React developer to join our frontend team",
    mustHave: ["React", "TypeScript", "Node.js"],
    niceToHave: ["GraphQL", "AWS", "Docker"],
    isDefault: true,
  },
  {
    id: "2",
    title: "Backend Engineer",
    description: "Seeking a skilled backend engineer with strong API development experience",
    mustHave: ["Python", "PostgreSQL", "REST APIs"],
    niceToHave: ["Django", "Redis", "Kubernetes"],
    isDefault: false,
  },
];

export default function JobDescriptionsPage() {
  const [jobs] = useState<JobDescription[]>(mockJobs);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">Job Descriptions</h1>
          <p className="text-muted-foreground">Manage job descriptions for candidate screening</p>
        </div>
        <Button data-testid="button-create-job">
          <Plus className="w-4 h-4 mr-2" />
          Create Job Description
        </Button>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job descriptions yet"
          description="Create job descriptions to enable automatic candidate screening and scoring"
          actionLabel="Create Job Description"
          onAction={() => console.log('Create JD')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map(job => (
            <Card key={job.id} className="p-6 space-y-4" data-testid={`job-card-${job.id}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold">{job.title}</h3>
                    {job.isDefault && (
                      <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{job.description}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Must Have</p>
                <div className="flex flex-wrap gap-2">
                  {job.mustHave.map((skill, idx) => (
                    <Badge key={idx} variant="default" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Nice to Have</p>
                <div className="flex flex-wrap gap-2">
                  {job.niceToHave.map((skill, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1" data-testid={`button-edit-job-${job.id}`}>
                  <Edit className="w-3 h-3 mr-1" />
                  Edit
                </Button>
                <Button variant="ghost" size="sm" data-testid={`button-delete-job-${job.id}`}>
                  <Trash2 className="w-3 h-3 text-destructive" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
