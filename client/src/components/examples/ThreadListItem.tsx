import ThreadListItem from '../ThreadListItem';

export default function ThreadListItemExample() {
  return (
    <div className="space-y-2 p-4 max-w-4xl">
      <ThreadListItem
        id="1"
        subject="Interested in Senior React Developer position"
        from="jane.doe@example.com"
        preview="Hi, I saw your job posting and I'm very interested in the Senior React Developer role..."
        labels={["candidate", "unreplied", "screened"]}
        lastUpdate={new Date(Date.now() - 1000 * 60 * 30)}
        inboxName="jobs@company.com"
        score={85}
        onClick={() => console.log('Thread clicked')}
      />
      <ThreadListItem
        id="2"
        subject="Partnership Opportunity"
        from="sales@vendor.com"
        preview="We'd love to discuss how our recruiting software can help your team..."
        labels={["vendor", "replied"]}
        lastUpdate={new Date(Date.now() - 1000 * 60 * 60 * 2)}
        inboxName="info@company.com"
        onClick={() => console.log('Thread clicked')}
      />
    </div>
  );
}
