"use client";

import React, { createContext, useContext, useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
  UniqueIdentifier,
  MeasuringStrategy,
} from "@dnd-kit/core";
import {
  useSortable,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FilterCondition, FilterGroup } from "@/types";
import { useQueryBuilder } from "./QueryBuilderContext";

// DnD State Context
interface DndStateContextValue {
  activeId: UniqueIdentifier | null;
  overId: UniqueIdentifier | null;
  overGroupId: string | null;
  isDragging: boolean;
}

const defaultDndState: DndStateContextValue = {
  activeId: null,
  overId: null,
  overGroupId: null,
  isDragging: false,
};

const DndStateContext = createContext<DndStateContextValue>(defaultDndState);

export function useDndState(): DndStateContextValue {
  const context = useContext(DndStateContext);
  // Return default state if used outside provider (safe fallback)
  return context || defaultDndState;
}

// Helper to check if node is a FilterGroup
function isFilterGroup(node: FilterCondition | FilterGroup): node is FilterGroup {
  return "logicalOperator" in node && "children" in node;
}

// Props for DndProvider
interface QueryBuilderDndProviderProps {
  children: React.ReactNode;
}

// Main DnD Provider
export function QueryBuilderDndProvider({ children }: QueryBuilderDndProviderProps) {
  const { moveNode, canMoveNode, findNodeById, filters } = useQueryBuilder();
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const [overId, setOverId] = useState<UniqueIdentifier | null>(null);
  const [overGroupId, setOverGroupId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Wait for client-side mount for portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Configure sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Find the group containing a node
  const findParentGroupId = (nodeId: string): string | null => {
    function findInGroup(group: FilterGroup): string | null {
      for (const child of group.children) {
        if (child.id === nodeId) return group.id;
        if (isFilterGroup(child)) {
          const found = findInGroup(child);
          if (found) return found;
        }
      }
      return null;
    }
    return findInGroup(filters);
  };

  // Find index of node in parent
  const findNodeIndex = (nodeId: string, parentId: string): number => {
    function findInGroup(group: FilterGroup): number {
      if (group.id === parentId) {
        return group.children.findIndex((c) => c.id === nodeId);
      }
      for (const child of group.children) {
        if (isFilterGroup(child)) {
          const idx = findInGroup(child);
          if (idx !== -1) return idx;
        }
      }
      return -1;
    }
    return findInGroup(filters);
  };

  // Handle drag start
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id);
  };

  // Handle drag over
  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    setOverId(over?.id ?? null);

    if (over) {
      // Check if hovering over a group or an item
      const overNode = findNodeById(String(over.id));
      if (overNode && isFilterGroup(overNode)) {
        setOverGroupId(String(over.id));
      } else {
        // Find the parent group of the item we're over
        const parentId = findParentGroupId(String(over.id));
        setOverGroupId(parentId);
      }
    } else {
      setOverGroupId(null);
    }
  };

  // Handle drag end
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveId(null);
    setOverId(null);
    setOverGroupId(null);

    if (!over || active.id === over.id) return;

    const activeIdStr = String(active.id);
    const overIdStr = String(over.id);

    // Check if dropping on an empty zone (droppable-{groupId})
    if (overIdStr.startsWith("droppable-")) {
      const targetGroupId = overIdStr.replace("droppable-", "");
      if (canMoveNode(activeIdStr, targetGroupId)) {
        const targetGroup = findNodeById(targetGroupId);
        const targetIndex = targetGroup && isFilterGroup(targetGroup)
          ? targetGroup.children.length
          : 0;
        moveNode(activeIdStr, targetGroupId, targetIndex);
      }
      return;
    }

    // Determine target parent and index
    const overNode = findNodeById(overIdStr);

    let targetParentId: string;
    let targetIndex: number;

    if (overNode && isFilterGroup(overNode)) {
      // Dropping directly onto a group - add at end
      targetParentId = overIdStr;
      targetIndex = overNode.children.length;
    } else {
      // Dropping onto another item - insert at that position
      const parentId = findParentGroupId(overIdStr);
      if (!parentId) return;

      targetParentId = parentId;
      targetIndex = findNodeIndex(overIdStr, parentId);
      if (targetIndex === -1) targetIndex = 0;
    }

    // Validate and move
    if (canMoveNode(activeIdStr, targetParentId)) {
      moveNode(activeIdStr, targetParentId, targetIndex);
    }
  };

  // Handle drag cancel
  const handleDragCancel = () => {
    setActiveId(null);
    setOverId(null);
    setOverGroupId(null);
  };

  // Context value
  const dndState = useMemo<DndStateContextValue>(
    () => ({
      activeId,
      overId,
      overGroupId,
      isDragging: activeId !== null,
    }),
    [activeId, overId, overGroupId]
  );

  // Get active node for overlay
  const activeNode = activeId ? findNodeById(String(activeId)) : null;

  // Measuring configuration to handle transforms from parent containers (like Dialog)
  const measuringConfig = {
    droppable: {
      strategy: MeasuringStrategy.Always,
    },
  };

  return (
    <DndStateContext.Provider value={dndState}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        measuring={measuringConfig}
      >
        {children}
        {/* Portal DragOverlay to body to avoid transform issues from Dialog */}
        {mounted &&
          createPortal(
            <DragOverlay
              dropAnimation={{
                duration: 200,
                easing: "ease",
              }}
              style={{
                cursor: "grabbing",
                zIndex: 99999,
              }}
            >
              {activeNode && <DragOverlayContent node={activeNode} />}
            </DragOverlay>,
            document.body
          )}
      </DndContext>
    </DndStateContext.Provider>
  );
}

// Drag overlay content
function DragOverlayContent({ node }: { node: FilterCondition | FilterGroup }) {
  if (isFilterGroup(node)) {
    return (
      <div className="px-4 py-3 rounded-lg bg-white border-2 border-primary shadow-lg opacity-90">
        <div className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-text-muted" />
          <span className="text-xs font-semibold text-primary">
            {node.logicalOperator}
          </span>
          <span className="text-sm text-text-secondary">
            {node.children.length} {node.children.length === 1 ? "condición" : "condiciones"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-3 rounded-lg bg-white border-2 border-primary shadow-lg opacity-90">
      <div className="flex items-center gap-2">
        <GripVertical className="h-4 w-4 text-text-muted" />
        <span className="text-sm font-medium text-text-primary">
          {node.displayLabel || node.column || "Filtro"}
        </span>
      </div>
    </div>
  );
}

// Sortable wrapper for items
interface SortableItemProps {
  id: string;
  children: React.ReactNode;
  disabled?: boolean;
}

export function SortableItem({ id, children, disabled = false }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    disabled,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      {React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<any>, {
            dragHandleProps: listeners,
            isDragging,
          })
        : children}
    </div>
  );
}

// Drag handle component
interface DragHandleProps {
  listeners?: Record<string, Function>;
  className?: string;
}

export function DragHandle({ listeners, className }: DragHandleProps) {
  return (
    <button
      type="button"
      className={cn(
        "p-1 rounded cursor-grab active:cursor-grabbing",
        "text-text-muted hover:text-text-secondary hover:bg-background-sidebar",
        "transition-colors touch-none",
        className
      )}
      {...listeners}
    >
      <GripVertical className="h-4 w-4" />
    </button>
  );
}

// Sortable context wrapper for a group's children
interface SortableGroupProps {
  groupId: string;
  children: React.ReactNode;
  items: string[];
}

export function SortableGroup({ groupId, children, items }: SortableGroupProps) {
  const { canMoveNode } = useQueryBuilder();
  const { activeId, overGroupId } = useDndState();

  // Check if this group can receive the dragged item
  const canReceiveDrop = activeId && canMoveNode(String(activeId), groupId);
  const isHovering = overGroupId === groupId && canReceiveDrop;

  return (
    <SortableContext items={items} strategy={verticalListSortingStrategy}>
      <div
        className={cn(
          "transition-all duration-200 rounded-lg",
          isHovering && "ring-2 ring-primary/30 ring-offset-2 bg-primary-light/10"
        )}
      >
        {children}
      </div>
    </SortableContext>
  );
}

// Droppable zone for empty groups
interface DroppableEmptyZoneProps {
  groupId: string;
  className?: string;
}

export function DroppableEmptyZone({ groupId, className }: DroppableEmptyZoneProps) {
  const { canMoveNode } = useQueryBuilder();
  const { activeId, isDragging } = useDndState();

  const { setNodeRef, isOver } = useDroppable({
    id: `droppable-${groupId}`,
    data: { groupId, isEmptyZone: true },
  });

  const canReceiveDrop = activeId && canMoveNode(String(activeId), groupId);

  if (!isDragging) return null;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "min-h-[60px] rounded-lg border-2 border-dashed transition-all duration-200",
        canReceiveDrop
          ? isOver
            ? "border-primary bg-primary-light/40"
            : "border-primary/40 bg-primary-light/20"
          : "border-gray-300 bg-gray-50",
        "flex items-center justify-center text-sm",
        canReceiveDrop ? "text-primary/60" : "text-gray-400",
        className
      )}
    >
      {canReceiveDrop ? "Suelta aquí" : "No se puede soltar aquí"}
    </div>
  );
}

// Drop zone indicator
interface DropZoneIndicatorProps {
  isOver: boolean;
  className?: string;
}

export function DropZoneIndicator({ isOver, className }: DropZoneIndicatorProps) {
  if (!isOver) return null;

  return (
    <div
      className={cn(
        "h-0.5 bg-primary rounded-full my-1 animate-pulse",
        className
      )}
    />
  );
}
