'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Environment, EnvironmentVariable, EnvironmentsStore } from '@/types/api';

const STORAGE_KEY = 'api-client-environments';

interface EnvironmentsStoreState extends EnvironmentsStore {
  // Environment management
  addEnvironment: (name: string) => void;
  importEnvironment: (environment: Environment) => void;
  deleteEnvironment: (id: string) => void;
  renameEnvironment: (id: string, newName: string) => void;
  setActiveEnvironment: (id: string | null) => void;
  getActiveEnvironment: () => Environment | null;
  
  // Variable management
  addVariable: (environmentId: string, name: string, initialValue: string) => void;
  updateVariable: (environmentId: string, variableId: string, updates: Partial<EnvironmentVariable>) => void;
  deleteVariable: (environmentId: string, variableId: string) => void;
  
  // Current value management
  setCurrentValue: (environmentId: string, variableId: string, value: string) => void;
  resetCurrentValues: (environmentId: string) => void;
}

export const useEnvironmentsStore = create<EnvironmentsStoreState>()(
  persist(
    (set, get) => ({
      environments: [],
      activeEnvironmentId: null,

      addEnvironment: (name: string) => {
        const newEnvironment: Environment = {
          id: Math.random().toString(36).substring(2) + Date.now().toString(36),
          name,
          variables: [],
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          environments: [...state.environments, newEnvironment],
        }));
      },

      importEnvironment: (environment: Environment) => {
        set((state) => ({
          environments: [...state.environments, environment],
        }));
      },

      deleteEnvironment: (id: string) => {
        set((state) => {
          const newEnvironments = state.environments.filter((env) => env.id !== id);
          const newActiveId = state.activeEnvironmentId === id ? null : state.activeEnvironmentId;
          return {
            environments: newEnvironments,
            activeEnvironmentId: newActiveId,
          };
        });
      },

      renameEnvironment: (id: string, newName: string) => {
        set((state) => ({
          environments: state.environments.map((env) =>
            env.id === id ? { ...env, name: newName } : env
          ),
        }));
      },

      setActiveEnvironment: (id: string | null) => {
        set({ activeEnvironmentId: id });
      },

      getActiveEnvironment: () => {
        const state = get();
        return state.activeEnvironmentId
          ? state.environments.find((env) => env.id === state.activeEnvironmentId) || null
          : null;
      },

      addVariable: (environmentId: string, name: string, initialValue: string) => {
        set((state) => ({
          environments: state.environments.map((env) => {
            if (env.id === environmentId) {
              const newVariable: EnvironmentVariable = {
                id: Math.random().toString(36).substring(2) + Date.now().toString(36),
                name,
                initialValue,
                currentValue: initialValue,
              };
              return {
                ...env,
                variables: [...env.variables, newVariable],
              };
            }
            return env;
          }),
        }));
      },

      updateVariable: (environmentId: string, variableId: string, updates: Partial<EnvironmentVariable>) => {
        set((state) => ({
          environments: state.environments.map((env) => {
            if (env.id === environmentId) {
              return {
                ...env,
                variables: env.variables.map((v) =>
                  v.id === variableId ? { ...v, ...updates } : v
                ),
              };
            }
            return env;
          }),
        }));
      },

      deleteVariable: (environmentId: string, variableId: string) => {
        set((state) => ({
          environments: state.environments.map((env) => {
            if (env.id === environmentId) {
              return {
                ...env,
                variables: env.variables.filter((v) => v.id !== variableId),
              };
            }
            return env;
          }),
        }));
      },

      setCurrentValue: (environmentId: string, variableId: string, value: string) => {
        set((state) => ({
          environments: state.environments.map((env) => {
            if (env.id === environmentId) {
              return {
                ...env,
                variables: env.variables.map((v) =>
                  v.id === variableId ? { ...v, currentValue: value } : v
                ),
              };
            }
            return env;
          }),
        }));
      },

      resetCurrentValues: (environmentId: string) => {
        set((state) => ({
          environments: state.environments.map((env) => {
            if (env.id === environmentId) {
              return {
                ...env,
                variables: env.variables.map((v) => ({
                  ...v,
                  currentValue: v.initialValue,
                })),
              };
            }
            return env;
          }),
        }));
      },
    }),
    {
      name: STORAGE_KEY,
    }
  )
);
