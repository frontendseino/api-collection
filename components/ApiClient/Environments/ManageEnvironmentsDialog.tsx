'use client';

import { useState } from 'react';
import { Trash2, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEnvironmentsStore } from '@/stores/environmentsStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ManageEnvironmentsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ManageEnvironmentsDialog({
  isOpen,
  onClose,
}: ManageEnvironmentsDialogProps) {
  const {
    environments,
    addEnvironment,
    deleteEnvironment,
    renameEnvironment,
    addVariable,
    updateVariable,
    deleteVariable,
    setCurrentValue,
  } = useEnvironmentsStore();

  const [selectedEnvId, setSelectedEnvId] = useState<string | null>(
    environments.length > 0 ? environments[0].id : null
  );
  const [newEnvName, setNewEnvName] = useState('');
  const [newVarName, setNewVarName] = useState('');
  const [newVarValue, setNewVarValue] = useState('');
  const [editingEnvName, setEditingEnvName] = useState<string | null>(null);

  const selectedEnv = environments.find((e) => e.id === selectedEnvId);

  const handleAddEnvironment = () => {
    if (newEnvName.trim()) {
      addEnvironment(newEnvName);
      setNewEnvName('');
    }
  };

  const handleDeleteEnvironment = (envId: string) => {
    deleteEnvironment(envId);
    if (selectedEnvId === envId) {
      setSelectedEnvId(environments.length > 0 ? environments[0].id : null);
    }
  };

  const handleAddVariable = () => {
    if (selectedEnvId && newVarName.trim()) {
      addVariable(selectedEnvId, newVarName, newVarValue);
      setNewVarName('');
      setNewVarValue('');
    }
  };

  const handleRenameEnvironment = (envId: string, newName: string) => {
    if (newName.trim()) {
      renameEnvironment(envId, newName);
      setEditingEnvName(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl bg-zinc-900 border-zinc-700 text-zinc-100">
        <DialogHeader>
          <DialogTitle>Manage Environments</DialogTitle>
        </DialogHeader>

        <div className="flex gap-6 max-h-96 overflow-hidden">
          {/* Left Panel: Environments List */}
          <div className="w-48 border-r border-zinc-700 pr-4 overflow-y-auto">
            <div className="space-y-2">
              {environments.map((env) => (
                <div
                  key={env.id}
                  onClick={() => setSelectedEnvId(env.id)}
                  className={`p-2 rounded cursor-pointer transition-colors ${
                    selectedEnvId === env.id
                      ? 'bg-api-orange/20 border border-api-orange'
                      : 'hover:bg-zinc-800 border border-transparent'
                  }`}
                >
                  {editingEnvName === env.id ? (
                    <input
                      autoFocus
                      value={env.name}
                      onChange={(e) =>
                        renameEnvironment(env.id, e.target.value)
                      }
                      onBlur={() => setEditingEnvName(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setEditingEnvName(null);
                      }}
                      className="w-full bg-zinc-700 border border-zinc-600 rounded px-2 py-1 text-sm text-zinc-100"
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <div className="flex items-center justify-between">
                      <span
                        onDoubleClick={() => setEditingEnvName(env.id)}
                        className="flex-1 text-sm truncate"
                      >
                        {env.name}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteEnvironment(env.id);
                        }}
                        className="text-red-400 hover:text-red-300 ml-2"
                        title="Delete environment"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              <input
                value={newEnvName}
                onChange={(e) => setNewEnvName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddEnvironment();
                }}
                placeholder="Environment name"
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-sm text-zinc-100 placeholder-zinc-500"
              />
              <Button
                onClick={handleAddEnvironment}
                className="w-full bg-api-orange hover:bg-api-orange/80 text-white text-sm"
              >
                <Plus size={14} className="mr-1" />
                Add Environment
              </Button>
            </div>
          </div>

          {/* Right Panel: Variables */}
          <div className="flex-1 overflow-y-auto">
            {selectedEnv ? (
              <div className="space-y-4">
                <h3 className="font-semibold text-sm">
                  {selectedEnv.name} - Variables
                </h3>

                {/* Variables Table */}
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedEnv.variables.length === 0 ? (
                    <p className="text-xs text-zinc-500">No variables yet</p>
                  ) : (
                    selectedEnv.variables.map((variable) => (
                      <div
                        key={variable.id}
                        className="grid grid-cols-3 gap-2 bg-zinc-800 p-2 rounded text-xs items-center"
                      >
                        <div className="truncate font-mono text-zinc-300">
                          {variable.name}
                        </div>
                        <div className="truncate text-zinc-500">
                          {variable.initialValue}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            value={variable.currentValue}
                            onChange={(e) =>
                              setCurrentValue(
                                selectedEnv.id,
                                variable.id,
                                e.target.value
                              )
                            }
                            className="flex-1 bg-zinc-700 border border-zinc-600 rounded px-1 py-0.5 text-zinc-100 font-mono"
                            placeholder="Current value"
                          />
                          <button
                            onClick={() =>
                              deleteVariable(selectedEnv.id, variable.id)
                            }
                            className="text-red-400 hover:text-red-300"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Add Variable Section */}
                <div className="border-t border-zinc-700 pt-4 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={newVarName}
                      onChange={(e) => setNewVarName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddVariable();
                      }}
                      placeholder="Variable name"
                      className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-sm text-zinc-100 placeholder-zinc-500 font-mono"
                    />
                    <input
                      value={newVarValue}
                      onChange={(e) => setNewVarValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddVariable();
                      }}
                      placeholder="Initial value"
                      className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-sm text-zinc-100 placeholder-zinc-500"
                    />
                    <Button
                      onClick={handleAddVariable}
                      className="bg-api-orange hover:bg-api-orange/80 text-white text-sm h-9"
                    >
                      <Plus size={14} className="mr-1" />
                      Add Variable
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-zinc-500">Create an environment first</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
