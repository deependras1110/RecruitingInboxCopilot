import KPICard from '../KPICard';
import { Mail, Users, Filter, Reply } from 'lucide-react';

export default function KPICardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-4">
      <KPICard 
        title="Inbound Today" 
        value={42} 
        icon={Mail}
        trend={{ value: 12, isPositive: true }}
      />
      <KPICard 
        title="Candidates" 
        value={28} 
        icon={Users}
        description="7-day total"
      />
      <KPICard 
        title="Vendors Filtered" 
        value={8} 
        icon={Filter}
        trend={{ value: 5, isPositive: false }}
      />
      <KPICard 
        title="Auto-Replies" 
        value={35} 
        icon={Reply}
        description="Last 7 days"
      />
    </div>
  );
}
