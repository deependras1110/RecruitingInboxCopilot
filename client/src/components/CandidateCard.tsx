import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Linkedin, Github, MapPin, Briefcase, Calendar } from "lucide-react";

interface CandidateCardProps {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  linkedin?: string | null;
  github?: string | null;
  location?: string | null;
  skills?: string[];
  yearsExp?: number | null;
  currentRole?: string | null;
  score?: number | null;
  status?: string;
}

export default function CandidateCard({
  id,
  name,
  email,
  phone,
  linkedin,
  github,
  location,
  skills = [],
  yearsExp,
  currentRole,
  score,
  status,
}: CandidateCardProps) {
  return (
    <Card className="p-6 border-l-4 border-l-primary" data-testid="candidate-card">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold mb-1">{name}</h3>
          <p className="text-sm text-muted-foreground font-mono">{email}</p>
          {phone && <p className="text-sm text-muted-foreground">{phone}</p>}
        </div>
        {score !== undefined && (
          <div className="text-center">
            <div className="text-4xl font-bold text-primary" data-testid="text-candidate-score">{score}</div>
            <p className="text-xs text-muted-foreground">out of 100</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {currentRole && (
          <div className="flex items-center gap-2 text-sm">
            <Briefcase className="w-4 h-4 text-muted-foreground" />
            <span>{currentRole}</span>
          </div>
        )}
        {yearsExp !== undefined && (
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span>{yearsExp} years experience</span>
          </div>
        )}
        {location && (
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <span>{location}</span>
          </div>
        )}
      </div>

      <div className="flex gap-3 mb-4">
        {linkedin && (
          <a 
            href={linkedin} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="flex items-center gap-2 text-sm text-primary hover-elevate px-3 py-1 rounded-lg"
            data-testid="link-linkedin"
          >
            <Linkedin className="w-4 h-4" />
            LinkedIn
          </a>
        )}
        {github && (
          <a 
            href={github} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="flex items-center gap-2 text-sm text-primary hover-elevate px-3 py-1 rounded-lg"
            data-testid="link-github"
          >
            <Github className="w-4 h-4" />
            GitHub
          </a>
        )}
      </div>

      <div>
        <p className="text-sm font-medium mb-2">Skills</p>
        <div className="flex flex-wrap gap-2">
          {skills.slice(0, 10).map((skill, idx) => (
            <Badge key={idx} variant="secondary" className="text-xs">
              {skill}
            </Badge>
          ))}
        </div>
      </div>
    </Card>
  );
}
