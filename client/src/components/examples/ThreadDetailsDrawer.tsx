import { useState } from 'react';
import ThreadDetailsDrawer from '../ThreadDetailsDrawer';
import { Button } from '@/components/ui/button';

export default function ThreadDetailsDrawerExample() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="p-4">
      <Button onClick={() => setIsOpen(true)} data-testid="button-open-drawer">
        Open Thread Drawer
      </Button>
      {isOpen && (
        <ThreadDetailsDrawer 
          threadId="1" 
          onClose={() => setIsOpen(false)} 
        />
      )}
    </div>
  );
}
