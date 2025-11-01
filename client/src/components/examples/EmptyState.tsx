import EmptyState from '../EmptyState';
import { Inbox } from 'lucide-react';

export default function EmptyStateExample() {
  return (
    <div className="p-4">
      <EmptyState
        icon={Inbox}
        title="No threads yet"
        description="When you receive emails to your AgentMail inboxes, they'll appear here. Connect an inbox to get started."
        actionLabel="Create Inbox"
        onAction={() => console.log('Create inbox clicked')}
      />
    </div>
  );
}
