import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import EmptyState from "@/components/EmptyState";
import { Plus, MapPin, Briefcase, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Job } from "@shared/schema";

const ORGANIZATION_ID = "621ee8a7-f075-45fb-8105-3daedf180787";

export default function JobDescriptionsPage() {
  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
    queryFn: async () => {
      const response = await fetch("/api/jobs", {
        headers: { "X-Organization-Id": ORGANIZATION_ID }
      });
      return response.json();
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">Job Descriptions</h1>
          <p className="text-muted-foreground">Manage your open positions</p>
        </div>
        <Button data-testid="button-add-job">
          <Plus className="w-4 h-4 mr-2" />
          Add Job
        </Button>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-muted-foreground">
          Loading jobs...
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job descriptions yet"
          description="Create your first job posting to start receiving applications"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {jobs.map(job => (
            <Card key={job.id} data-testid={`card-job-${job.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="mb-2">{job.title}</CardTitle>
                    {job.location && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <MapPin className="w-4 h-4" />
                        {job.location}
                      </div>
                    )}
                  </div>
                  {job.isActive ? (
                    <Badge variant="default" className="flex-shrink-0">Active</Badge>
                  ) : (
                    <Badge variant="secondary" className="flex-shrink-0">Inactive</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                  {job.description}
                </p>
                {job.requirements && job.requirements.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Key Requirements:</p>
                    <div className="flex flex-wrap gap-2">
                      {job.requirements.slice(0, 3).map((req, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {req}
                        </Badge>
                      ))}
                      {job.requirements.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{job.requirements.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="gap-2 flex-wrap">
                <Button variant="outline" size="sm" className="flex-1" data-testid={`button-edit-job-${job.id}`}>
                  Edit
                </Button>
                <Button variant="outline" size="sm" className="flex-1" data-testid={`button-view-candidates-${job.id}`}>
                  <Users className="w-4 h-4 mr-2" />
                  View Candidates
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
