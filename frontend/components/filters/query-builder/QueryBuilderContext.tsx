"use client";

import React, { createContext, useContext, useCallback, useMemo } from "react";
import { generateId } from "@/lib/utils";
import type { FilterCondition, FilterGroup, FilterOperator } from "@/types";
import type { ExtendedFilterDefinition, FilterOption } from "../filter-types";
import { FILTER_CATEGORIES, findFilterById } from "../filter-config";

// Maximum nesting depth
const MAX_DEPTH = 4;

// Context value interface
interface QueryBuilderContextValue {
  // Filter configuration
  categories: typeof FILTER_CATEGORIES;

  // Working filters state
  filters: FilterGroup;

  // Exposure options cache (type -> options)
  exposureOptions: Record<string, FilterOption[]>;
  loadingExposureOptions: Record<string, boolean>;

  // Tree manipulation actions
  addCondition: (parentId: string, filterDef: ExtendedFilterDefinition) => void;
  addGroup: (parentId: string, operator?: "AND" | "OR") => void;
  removeNode: (nodeId: string) => void;
  updateCondition: (nodeId: string, updates: Partial<FilterCondition>) => void;
  toggleGroupOperator: (groupId: string) => void;
  clearAll: () => void;

  // Drag and drop actions
  moveNode: (nodeId: string, targetParentId: string, targetIndex: number) => void;
  canMoveNode: (nodeId: string, targetParentId: string) => boolean;
  findNodeById: (nodeId: string) => FilterCondition | FilterGroup | null;
  getNodeDepth: (nodeId: string) => number;

  // Exposure options loading
  loadExposureOptions: (exposureType: string, endpoint: string) => Promise<void>;
}

const QueryBuilderContext = createContext<QueryBuilderContextValue | null>(null);

// Hook to use context
export function useQueryBuilder() {
  const context = useContext(QueryBuilderContext);
  if (!context) {
    throw new Error("useQueryBuilder must be used within a QueryBuilderProvider");
  }
  return context;
}

// Provider props
interface QueryBuilderProviderProps {
  children: React.ReactNode;
  filters: FilterGroup;
  onFiltersChange: (filters: FilterGroup) => void;
}

// Helper to check if a node is a FilterGroup
function isFilterGroup(node: FilterCondition | FilterGroup): node is FilterGroup {
  return "logicalOperator" in node && "children" in node;
}

// Helper to deep clone a filter tree
function cloneFilterTree(node: FilterGroup): FilterGroup {
  return {
    ...node,
    children: node.children.map((child) =>
      isFilterGroup(child) ? cloneFilterTree(child) : { ...child }
    ),
  };
}

// Provider component
export function QueryBuilderProvider({
  children,
  filters,
  onFiltersChange,
}: QueryBuilderProviderProps) {
  // State for exposure options
  const [exposureOptions, setExposureOptions] = React.useState<Record<string, FilterOption[]>>({});
  const [loadingExposureOptions, setLoadingExposureOptions] = React.useState<Record<string, boolean>>({});

  // Find a group by ID in the tree
  const findGroup = useCallback(
    (tree: FilterGroup, groupId: string): FilterGroup | null => {
      if (tree.id === groupId) return tree;

      for (const child of tree.children) {
        if (isFilterGroup(child)) {
          const found = findGroup(child, groupId);
          if (found) return found;
        }
      }

      return null;
    },
    []
  );

  // Find parent of a node
  const findParent = useCallback(
    (tree: FilterGroup, nodeId: string): FilterGroup | null => {
      for (const child of tree.children) {
        if (child.id === nodeId) return tree;
        if (isFilterGroup(child)) {
          const found = findParent(child, nodeId);
          if (found) return found;
        }
      }
      return null;
    },
    []
  );

  // Find any node by ID (condition or group)
  const findNodeById = useCallback(
    (nodeId: string): FilterCondition | FilterGroup | null => {
      function find(group: FilterGroup): FilterCondition | FilterGroup | null {
        if (group.id === nodeId) return group;
        for (const child of group.children) {
          if (child.id === nodeId) return child;
          if (isFilterGroup(child)) {
            const found = find(child);
            if (found) return found;
          }
        }
        return null;
      }
      return find(filters);
    },
    [filters]
  );

  // Check if nodeId is a descendant of ancestorId
  const isDescendant = useCallback(
    (nodeId: string, ancestorId: string): boolean => {
      const ancestor = findGroup(filters, ancestorId);
      if (!ancestor) return false;

      function checkDescendants(group: FilterGroup): boolean {
        for (const child of group.children) {
          if (child.id === nodeId) return true;
          if (isFilterGroup(child) && checkDescendants(child)) return true;
        }
        return false;
      }
      return checkDescendants(ancestor);
    },
    [filters, findGroup]
  );

  // Get depth of a node in the tree
  const getNodeDepth = useCallback(
    (nodeId: string): number => {
      function findDepth(group: FilterGroup, currentDepth: number): number {
        if (group.id === nodeId) return currentDepth;
        for (const child of group.children) {
          if (child.id === nodeId) return currentDepth + 1;
          if (isFilterGroup(child)) {
            const depth = findDepth(child, currentDepth + 1);
            if (depth !== -1) return depth;
          }
        }
        return -1;
      }
      return findDepth(filters, 0);
    },
    [filters]
  );

  // Get max depth of a subtree (for validating moves)
  const getSubtreeDepth = useCallback(
    (node: FilterCondition | FilterGroup): number => {
      if (!isFilterGroup(node)) return 0;
      if (node.children.length === 0) return 0;
      let maxChildDepth = 0;
      for (const child of node.children) {
        const childDepth = getSubtreeDepth(child);
        maxChildDepth = Math.max(maxChildDepth, childDepth);
      }
      return 1 + maxChildDepth;
    },
    []
  );

  // Check if a node can be moved to a target parent
  const canMoveNode = useCallback(
    (nodeId: string, targetParentId: string): boolean => {
      // Cannot move root
      if (nodeId === filters.id) return false;

      // Cannot move to itself
      if (nodeId === targetParentId) return false;

      // Target must be a group
      const targetGroup = findGroup(filters, targetParentId);
      if (!targetGroup) return false;

      // Cannot move a group into its own descendants (would create cycle)
      if (isDescendant(targetParentId, nodeId)) return false;

      // Check depth constraints for groups
      const node = findNodeById(nodeId);
      if (!node) return false;

      if (isFilterGroup(node)) {
        const targetDepth = getNodeDepth(targetParentId);
        const subtreeDepth = getSubtreeDepth(node);
        // New depth would be: targetDepth + 1 (for the moved node) + subtreeDepth
        if (targetDepth + 1 + subtreeDepth > MAX_DEPTH) return false;
      }

      return true;
    },
    [filters, findGroup, findNodeById, getNodeDepth, getSubtreeDepth, isDescendant]
  );

  // Move a node to a new parent at a specific index
  const moveNode = useCallback(
    (nodeId: string, targetParentId: string, targetIndex: number) => {
      if (!canMoveNode(nodeId, targetParentId)) {
        console.warn(`Cannot move node ${nodeId} to ${targetParentId}`);
        return;
      }

      const newTree = cloneFilterTree(filters);

      // Find and remove node from current parent
      const currentParent = findParent(newTree, nodeId);
      if (!currentParent) {
        console.warn(`Current parent of ${nodeId} not found`);
        return;
      }

      const nodeIndex = currentParent.children.findIndex((c) => c.id === nodeId);
      if (nodeIndex === -1) {
        console.warn(`Node ${nodeId} not found in parent`);
        return;
      }

      // Remove from current position
      const [movedNode] = currentParent.children.splice(nodeIndex, 1);

      // Find target parent and insert at target index
      const targetParent = findGroup(newTree, targetParentId);
      if (!targetParent) {
        console.warn(`Target parent ${targetParentId} not found`);
        return;
      }

      // Adjust target index if moving within same parent and removing affected the index
      let adjustedIndex = targetIndex;
      if (currentParent.id === targetParent.id && nodeIndex < targetIndex) {
        adjustedIndex = Math.max(0, targetIndex - 1);
      }

      // Clamp index to valid range
      adjustedIndex = Math.max(0, Math.min(adjustedIndex, targetParent.children.length));

      // Insert at new position
      targetParent.children.splice(adjustedIndex, 0, movedNode);

      onFiltersChange(newTree);
    },
    [filters, canMoveNode, findParent, findGroup, onFiltersChange]
  );

  // Add a new condition to a group
  const addCondition = useCallback(
    (parentId: string, filterDef: ExtendedFilterDefinition) => {
      const newTree = cloneFilterTree(filters);
      const parent = findGroup(newTree, parentId);

      if (!parent) {
        console.warn(`Parent group ${parentId} not found`);
        return;
      }

      // Create new condition based on filter definition
      const defaultOperator = filterDef.operators[0];
      const newCondition: FilterCondition = {
        id: generateId(),
        type: filterDef.exposureType ? "exposure" : "column",
        column: filterDef.column,
        exposureType: filterDef.exposureType,
        operator: defaultOperator,
        value: null,
        displayLabel: filterDef.label,
      };

      parent.children.push(newCondition);
      onFiltersChange(newTree);
    },
    [filters, findGroup, onFiltersChange]
  );

  // Add a new group
  const addGroup = useCallback(
    (parentId: string, operator: "AND" | "OR" = "AND") => {
      const newTree = cloneFilterTree(filters);
      const parent = findGroup(newTree, parentId);

      if (!parent) {
        console.warn(`Parent group ${parentId} not found`);
        return;
      }

      const newGroup: FilterGroup = {
        id: generateId(),
        logicalOperator: operator,
        children: [],
      };

      parent.children.push(newGroup);
      onFiltersChange(newTree);
    },
    [filters, findGroup, onFiltersChange]
  );

  // Remove a node (condition or group)
  const removeNode = useCallback(
    (nodeId: string) => {
      const newTree = cloneFilterTree(filters);

      // Cannot remove root
      if (nodeId === newTree.id) {
        console.warn("Cannot remove root group");
        return;
      }

      const parent = findParent(newTree, nodeId);
      if (!parent) {
        console.warn(`Node ${nodeId} not found`);
        return;
      }

      parent.children = parent.children.filter((child) => child.id !== nodeId);
      onFiltersChange(newTree);
    },
    [filters, findParent, onFiltersChange]
  );

  // Update a condition
  const updateCondition = useCallback(
    (nodeId: string, updates: Partial<FilterCondition>) => {
      const newTree = cloneFilterTree(filters);

      function findAndUpdate(group: FilterGroup): boolean {
        for (let i = 0; i < group.children.length; i++) {
          const child = group.children[i];
          if (child.id === nodeId && !isFilterGroup(child)) {
            group.children[i] = { ...child, ...updates } as FilterCondition;
            return true;
          }
          if (isFilterGroup(child) && findAndUpdate(child)) {
            return true;
          }
        }
        return false;
      }

      if (findAndUpdate(newTree)) {
        onFiltersChange(newTree);
      }
    },
    [filters, onFiltersChange]
  );

  // Toggle group operator (AND <-> OR)
  const toggleGroupOperator = useCallback(
    (groupId: string) => {
      const newTree = cloneFilterTree(filters);
      const group = findGroup(newTree, groupId);

      if (!group) {
        console.warn(`Group ${groupId} not found`);
        return;
      }

      group.logicalOperator = group.logicalOperator === "AND" ? "OR" : "AND";
      onFiltersChange(newTree);
    },
    [filters, findGroup, onFiltersChange]
  );

  // Clear all filters
  const clearAll = useCallback(() => {
    onFiltersChange({
      id: filters.id,
      logicalOperator: "AND",
      children: [],
    });
  }, [filters.id, onFiltersChange]);

  // Load exposure options from API
  const loadExposureOptions = useCallback(
    async (exposureType: string, endpoint: string) => {
      // Already loaded or loading
      if (exposureOptions[exposureType] || loadingExposureOptions[exposureType]) {
        return;
      }

      setLoadingExposureOptions((prev) => ({ ...prev, [exposureType]: true }));

      try {
        const response = await fetch(endpoint);
        if (!response.ok) {
          throw new Error(`Failed to load options: ${response.status}`);
        }

        const data = await response.json();
        const options: FilterOption[] = data.options || data || [];

        setExposureOptions((prev) => ({ ...prev, [exposureType]: options }));
      } catch (error) {
        console.error(`Error loading exposure options for ${exposureType}:`, error);
        setExposureOptions((prev) => ({ ...prev, [exposureType]: [] }));
      } finally {
        setLoadingExposureOptions((prev) => ({ ...prev, [exposureType]: false }));
      }
    },
    [exposureOptions, loadingExposureOptions]
  );

  // Memoized context value
  const value = useMemo<QueryBuilderContextValue>(
    () => ({
      categories: FILTER_CATEGORIES,
      filters,
      exposureOptions,
      loadingExposureOptions,
      addCondition,
      addGroup,
      removeNode,
      updateCondition,
      toggleGroupOperator,
      clearAll,
      moveNode,
      canMoveNode,
      findNodeById,
      getNodeDepth,
      loadExposureOptions,
    }),
    [
      filters,
      exposureOptions,
      loadingExposureOptions,
      addCondition,
      addGroup,
      removeNode,
      updateCondition,
      toggleGroupOperator,
      clearAll,
      moveNode,
      canMoveNode,
      findNodeById,
      getNodeDepth,
      loadExposureOptions,
    ]
  );

  return (
    <QueryBuilderContext.Provider value={value}>
      {children}
    </QueryBuilderContext.Provider>
  );
}

// Helper hook to get filter definition for a condition
export function useFilterDefinition(condition: FilterCondition): ExtendedFilterDefinition | null {
  // For column filters, find by column
  if (condition.type === "column" && condition.column) {
    const allFilters = useMemo(() => {
      const result: ExtendedFilterDefinition[] = [];

      function traverse(cats: typeof FILTER_CATEGORIES) {
        for (const cat of cats) {
          if (cat.filters) result.push(...cat.filters);
          if (cat.children) traverse(cat.children);
        }
      }

      traverse(FILTER_CATEGORIES);
      return result;
    }, []);

    return allFilters.find((f) => f.column === condition.column) || null;
  }

  // For exposure filters, find by exposure type
  if (condition.type === "exposure" && condition.exposureType) {
    const allFilters = useMemo(() => {
      const result: ExtendedFilterDefinition[] = [];

      function traverse(cats: typeof FILTER_CATEGORIES) {
        for (const cat of cats) {
          if (cat.filters) result.push(...cat.filters);
          if (cat.children) traverse(cat.children);
        }
      }

      traverse(FILTER_CATEGORIES);
      return result;
    }, []);

    return allFilters.find((f) => f.exposureType === condition.exposureType) || null;
  }

  return null;
}
