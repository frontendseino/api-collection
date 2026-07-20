'use client';

import { useState, useRef } from 'react';
import { X, Upload, Loader2, FileJson, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCollectionsStore } from '@/stores/collectionsStore';
import { useEnvironmentsStore } from '@/stores/environmentsStore';
import { convertPostmanToInternal } from '@/lib/postman-converter';
import { parseOpenAPI3, ParseResult } from '@/lib/openapi-converter';

interface ImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ImportDialog({ isOpen, onClose }: ImportDialogProps) {
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'paste' | 'upload'>('paste');
  const [format, setFormat] = useState<'postman' | 'openapi'>('postman');
  const [isLoading, setIsLoading] = useState(false);
  const [parsedData, setParsedData] = useState<ParseResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { importCollection } = useCollectionsStore();
  const { importEnvironment, setActiveEnvironment, activeEnvironmentId } = useEnvironmentsStore();

  const handleParse = async (jsonData: string) => {
    try {
      setIsLoading(true);
      setError('');
      
      // Yield to main thread for UI state update
      await new Promise((resolve) => setTimeout(resolve, 50));
      
      const parsed = JSON.parse(jsonData);
      
      if (format === 'openapi') {
        const result = await parseOpenAPI3(parsed);
        setParsedData(result);
      } else {
        const collection = convertPostmanToInternal(parsed);
        
        // Count folders and requests
        const countItems = (folders: any[]): { folders: number; requests: number } => {
          let fCount = folders.length;
          let rCount = 0;
          folders.forEach((f) => {
            rCount += f.requests?.length || 0;
            if (f.folders) {
              const nested = countItems(f.folders);
              fCount += nested.folders;
              rCount += nested.requests;
            }
          });
          return { folders: fCount, requests: rCount };
        };
        
        const nestedCounts = countItems(collection.folders);
        const totalRequests = (collection.requests?.length || 0) + nestedCounts.requests;
        
        setParsedData({
          collection,
          environments: [],
          summary: {
            foldersCount: nestedCounts.folders,
            requestsCount: totalRequests,
            docsCount: 0,
            environmentsCount: 0,
          },
        });
      }
    } catch (err) {
      setError(`Failed to parse: ${err instanceof Error ? err.message : 'Invalid JSON format'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImportSubmit = () => {
    if (mode === 'paste') {
      if (!jsonText.trim()) {
        setError('Please paste JSON content');
        return;
      }
      handleParse(jsonText);
    } else {
      setError('Please upload a valid JSON file');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setError('');
      const text = await file.text();
      handleParse(text);
    } catch (err) {
      setError(`Failed to read file: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedData) return;
    
    importCollection(parsedData.collection);
    parsedData.environments.forEach((env) => {
      importEnvironment(env);
    });
    if (parsedData.environments.length > 0 && !activeEnvironmentId) {
      setActiveEnvironment(parsedData.environments[0].id);
    }
    
    setParsedData(null);
    setJsonText('');
    onClose();
  };

  const handleCancelSummary = () => {
    setParsedData(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-zinc-900 rounded-lg p-6 w-full max-w-md border border-zinc-800 shadow-xl text-zinc-100">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            {parsedData ? 'Import Summary' : 'Import Collection'}
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="animate-spin text-api-orange" size={32} />
            <p className="text-xs text-zinc-400">Parsing and preparing data...</p>
          </div>
        ) : parsedData ? (
          /* Summary View */
          <div className="space-y-4">
            <div className="bg-zinc-850 p-4 rounded border border-zinc-800 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-api-orange mb-1">
                <CheckCircle size={18} />
                <span className="text-xs font-semibold">Ready to Import</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div className="text-zinc-400">Collection Name:</div>
                <div className="font-semibold text-zinc-200 truncate">{parsedData.collection.name}</div>

                <div className="text-zinc-400">Total Folders:</div>
                <div className="font-semibold text-zinc-200">{parsedData.summary.foldersCount}</div>

                <div className="text-zinc-400">Total Requests:</div>
                <div className="font-semibold text-zinc-200">{parsedData.summary.requestsCount}</div>

                <div className="text-zinc-400">Total Docs:</div>
                <div className="font-semibold text-zinc-200">{parsedData.summary.docsCount}</div>

                <div className="text-zinc-400">Total Environments:</div>
                <div className="font-semibold text-zinc-200">{parsedData.summary.environmentsCount}</div>
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <Button variant="outline" onClick={handleCancelSummary} className="flex-1 text-xs border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                Back
              </Button>
              <Button
                onClick={handleConfirmImport}
                className="flex-1 text-xs bg-api-orange hover:bg-api-orange/80 text-white font-semibold"
              >
                Import
              </Button>
            </div>
          </div>
        ) : (
          /* Input Form View */
          <>
            {/* Format Selector */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Import Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as any)}
                className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-xs text-zinc-200 outline-none focus:border-api-orange focus:ring-1 focus:ring-api-orange/20"
              >
                <option value="postman">Postman Collection v2.1</option>
                <option value="openapi">EchoAPI / OpenAPI 3.0 JSON</option>
              </select>
            </div>

            {/* Mode Selector */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => {
                  setMode('paste');
                  setError('');
                }}
                className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  mode === 'paste'
                    ? 'bg-api-orange text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-850'
                }`}
              >
                Paste JSON
              </button>
              <button
                onClick={() => {
                  setMode('upload');
                  setError('');
                }}
                className={`flex-1 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  mode === 'upload'
                    ? 'bg-api-orange text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-850'
                }`}
              >
                Upload File
              </button>
            </div>

            {/* Content */}
            {mode === 'paste' ? (
              <textarea
                value={jsonText}
                onChange={(e) => {
                  setJsonText(e.target.value);
                  setError('');
                }}
                placeholder={
                  format === 'openapi'
                    ? "Paste OpenAPI 3.0 / EchoAPI JSON here..."
                    : "Paste Postman Collection v2.1 JSON here..."
                }
                className="w-full h-64 p-3 bg-zinc-800 border border-zinc-700 rounded font-mono text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-api-orange focus:ring-1 focus:ring-api-orange/20"
              />
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-750 rounded-lg p-8 text-center cursor-pointer hover:border-api-orange/50 transition-colors bg-zinc-850/50"
              >
                <Upload className="mx-auto mb-2 text-zinc-500" size={32} />
                <p className="text-xs text-zinc-400 mb-1">Click to upload JSON file</p>
                <p className="text-[10px] text-zinc-500">or drag and drop here</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            )}

            {/* Error */}
            {error && <p className="text-xs text-red-400 mt-3">{error}</p>}

            {/* Actions */}
            <div className="flex gap-2 mt-6">
              <Button variant="outline" onClick={onClose} className="flex-1 text-xs border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                Cancel
              </Button>
              <Button
                onClick={handleImportSubmit}
                className="flex-1 text-xs bg-api-orange hover:bg-api-orange/80 text-white font-semibold"
                disabled={mode === 'paste' && !jsonText.trim()}
              >
                Continue
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
