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

const mockCandidates = [
  {
    id: "1",
    name: "Jane Doe",
    email: "jane.doe@example.com",
    phone: "+1 (555) 123-4567",
    linkedin: "https://linkedin.com/in/janedoe",
    github: "https://github.com/janedoe",
    location: "San Francisco, CA",
    skills: ["React", "TypeScript", "Node.js", "GraphQL", "AWS", "Docker", "PostgreSQL", "Redis"],
    yearsExp: 5,
    currentRole: "Senior Frontend Developer",
    score: 85,
  },
  {
    id: "2",
    name: "John Smith",
    email: "john.smith@example.com",
    linkedin: "https://linkedin.com/in/johnsmith",
    github: "https://github.com/johnsmith",
    location: "New York, NY",
    skills: ["Python", "Django", "PostgreSQL", "Redis", "Kubernetes", "Docker"],
    yearsExp: 7,
    currentRole: "Senior Backend Engineer",
    score: 92,
  },
  {
    id: "3",
    name: "Alice Johnson",
    email: "alice.j@example.com",
    phone: "+1 (555) 987-6543",
    linkedin: "https://linkedin.com/in/alicejohnson",
    location: "Austin, TX",
    skills: ["React", "Vue", "JavaScript", "CSS", "Figma"],
    yearsExp: 3,
    currentRole: "Frontend Developer",
    score: 68,
  },
];

export default function CandidatesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("score");

  const filteredCandidates = mockCandidates
    .filter(candidate => 
      !searchQuery ||
      candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.skills.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortBy === "score") return (b.score || 0) - (a.score || 0);
      if (sortBy === "name") return a.name.localeCompare(b.name);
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
            placeholder="Search by name, email, or skills..."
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

      {filteredCandidates.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searchQuery ? "No candidates found" : "No candidates yet"}
          description={searchQuery 
            ? "Try adjusting your search query"
            : "When candidates apply to your positions, their profiles will appear here"}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filteredCandidates.map(candidate => (
            <CandidateCard key={candidate.id} {...candidate} />
          ))}
        </div>
      )}
    </div>
  );
}
