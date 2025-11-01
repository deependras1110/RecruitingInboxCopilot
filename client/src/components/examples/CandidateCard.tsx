import CandidateCard from '../CandidateCard';

export default function CandidateCardExample() {
  return (
    <div className="p-4 max-w-4xl">
      <CandidateCard
        name="Jane Doe"
        email="jane.doe@example.com"
        phone="+1 (555) 123-4567"
        linkedin="https://linkedin.com/in/janedoe"
        github="https://github.com/janedoe"
        location="San Francisco, CA"
        skills={["React", "TypeScript", "Node.js", "GraphQL", "AWS", "Docker", "PostgreSQL", "Redis"]}
        yearsExp={5}
        currentRole="Senior Frontend Developer"
        score={85}
      />
    </div>
  );
}
