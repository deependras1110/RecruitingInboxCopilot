import { useState } from "react";
import CandidateCard from "@/components/CandidateCard";
import EmptyState from "@/components/EmptyState";
import { Input } from "@/components/ui/input";
import { Search, Users } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import type { Candidate } from "@shared/schema";

const ORGANIZATION_ID = "621ee8a7-f075-45fb-8105-3daedf180787";

export default function CandidatesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("score");

  const { data: candidates = [], isLoading } = useQuery<Candidate[]>({
    queryKey: ["/api/candidates"],
    queryFn: async () => {
      const response = await fetch("/api/candidates", {
        headers: { "X-Organization-Id": ORGANIZATION_ID }
      });
      return response.json();
    }
  });

  const filteredCandidates = candidates
    .filter(candidate => 
      !searchQuery ||
      candidate.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "score") return (b.score || 0) - (a.score || 0);
      if (sortBy === "name") return (a.name || "").localeCompare(b.name || "");
      return 0;
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2">Candidates</h1>
        <p className="text-muted-foreground">Browse and manage candidate profiles</p>
      </div>

      <div className="flex gap-4 items-start flex-wrap">
        <div className="relative flex-1 min-w-[300px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-candidates"
          />
        </div>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[180px]" data-testid="select-sort-candidates">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="score">Highest Score</SelectItem>
            <SelectItem value="name">Name (A-Z)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-muted-foreground">
          Loading candidates...
        </div>
      ) : filteredCandidates.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searchQuery ? "No candidates found" : "No candidates yet"}
          description={searchQuery ? "Try a different search term" : "Candidates will appear here as they apply"}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredCandidates.map(candidate => (
            <CandidateCard
              key={candidate.id}
              id={candidate.id}
              name={candidate.name || "Unknown"}
              email={candidate.email}
              phone={candidate.phone}
              score={candidate.score}
              status={candidate.status}
            />
          ))}
        </div>
      )}
    </div>
  );
}
