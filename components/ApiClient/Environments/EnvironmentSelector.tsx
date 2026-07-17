'use client';

import { useState } from 'react';
import { ChevronDown, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useEnvironmentsStore } from '@/stores/environmentsStore';
import { ManageEnvironmentsDialog } from './ManageEnvironmentsDialog';

export function EnvironmentSelector() {
  const {
    environments,
    activeEnvironmentId,
    setActiveEnvironment,
    getActiveEnvironment,
  } = useEnvironmentsStore();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const activeEnv = getActiveEnvironment();
  const displayName = activeEnv?.name || 'No Environment';

  return (
    <>
      <div className="flex items-center gap-2">
        <Select
          value={activeEnvironmentId || 'none'}
          onValueChange={(value) => {
            setActiveEnvironment(value === 'none' ? null : value);
          }}
        >
          <SelectTrigger className="w-40 bg-zinc-800 border-zinc-700 text-zinc-200">
            <SelectValue placeholder="No Environment" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-800 border-zinc-700">
            <SelectItem value="none" className="text-zinc-300">
              No Environment
            </SelectItem>
            {environments.map((env) => (
              <SelectItem key={env.id} value={env.id} className="text-zinc-300">
                {env.name}
              </SelectItem>
            ))}
            <div className="border-t border-zinc-700 my-1" />
            <button
              onClick={() => setIsDialogOpen(true)}
              className="w-full text-left px-2 py-1.5 text-sm text-api-orange hover:bg-zinc-700 cursor-pointer flex items-center gap-2"
            >
              <Settings size={14} />
              Manage Environments
            </button>
          </SelectContent>
        </Select>
      </div>

      <ManageEnvironmentsDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
    </>
  );
}
