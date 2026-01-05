"use client";

import React, { useState, useMemo } from "react";
import { ChevronDown, ChevronRight, X, Filter, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { FilterGroup, FilterCondition } from "@/types";
import { useQueryBuilder } from "./QueryBuilderContext";
import { QueryBuilderCondition } from "./QueryBuilderCondition";
import {
  SortableItem,
  SortableGroup,
  DragHandle,
  DroppableEmptyZone,
  useDndState,
} from "./DndComponents";

interface QueryBuilderGroupProps {
  group: FilterGroup;
  depth: number;
  isRoot?: boolean;
  dragHandleProps?: Record<string, Function>;
  isDragging?: boolean;
}

// Check if node is a FilterGroup
function isFilterGroup(node: FilterCondition | FilterGroup): node is FilterGroup {
  return "logicalOperator" in node && "children" in node;
}

export function QueryBuilderGroup({
  group,
  depth,
  isRoot = false,
  dragHandleProps,
  isDragging: isDraggingProp,
}: QueryBuilderGroupProps) {
  const { toggleGroupOperator, removeNode, addGroup, canMoveNode } = useQueryBuilder();
  const { activeId, overGroupId, isDragging: isAnyDragging } = useDndState();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isAnd = group.logicalOperator === "AND";
  const hasChildren = group.children.length > 0;
  const maxDepth = 4;
  const showDepthWarning = depth >= maxDepth;

  // Check if this group can receive drops
  const canReceiveDrop = useMemo(() => {
    if (!activeId) return false;
    return canMoveNode(String(activeId), group.id);
  }, [activeId, group.id, canMoveNode]);

  const isDropTarget = overGroupId === group.id && canReceiveDrop;

  // Get sortable item IDs
  const sortableIds = useMemo(
    () => group.children.map((child) => child.id),
    [group.children]
  );

  // Styles based on operator and depth
  const borderColor = isAnd ? "border-blue-400" : "border-purple-400";
  const bgColor = isAnd ? "bg-blue-50/50" : "bg-purple-50/50";
  const operatorBgColor = isAnd
    ? "bg-blue-100 text-blue-700 hover:bg-blue-200"
    : "bg-purple-100 text-purple-700 hover:bg-purple-200";

  return (
    <div
      className={cn(
        "relative rounded-lg transition-all duration-200",
        !isRoot && "border-l-4 ml-4 mt-3",
        !isRoot && borderColor,
        !isRoot && bgColor,
        isDraggingProp && "opacity-50",
        isDropTarget && "ring-2 ring-primary ring-offset-2 bg-primary-light/20"
      )}
    >
      {/* Group header */}
      <div
        className={cn(
          "flex items-center gap-2 px-3 py-2",
          isRoot && hasChildren && "mb-2"
        )}
      >
        {/* Drag handle for non-root groups */}
        {!isRoot && (
          <DragHandle listeners={dragHandleProps} className="shrink-0" />
        )}

        {/* Collapse toggle (only if has children) */}
        {hasChildren && !isRoot && (
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-0.5 rounded hover:bg-white/50 transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4 text-text-muted" />
            ) : (
              <ChevronDown className="h-4 w-4 text-text-muted" />
            )}
          </button>
        )}

        {/* Operator toggle button */}
        <button
          onClick={() => toggleGroupOperator(group.id)}
          className={cn(
            "px-2.5 py-1 text-xs font-semibold rounded-md transition-colors",
            operatorBgColor
          )}
          title={`Cambiar a ${isAnd ? "OR" : "AND"}`}
        >
          {group.logicalOperator}
        </button>

        {/* Group label */}
        {!isRoot && (
          <span className="text-xs text-text-muted">
            {hasChildren
              ? `${group.children.length} ${
                  group.children.length === 1 ? "condicion" : "condiciones"
                }`
              : "Grupo vacio"}
          </span>
        )}

        {/* Remove group button (not for root) */}
        {!isRoot && (
          <button
            onClick={() => removeNode(group.id)}
            className="ml-auto p-1 rounded hover:bg-white/70 text-text-muted hover:text-state-negative transition-colors"
            title="Eliminar grupo"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Children */}
      {!isCollapsed && (
        <div className={cn("space-y-2", isRoot ? "" : "px-3 pb-3")}>
          {/* Empty state message for root */}
          {isRoot && !hasChildren && (
            <>
              {!isAnyDragging ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-light to-secondary-light flex items-center justify-center mb-4 shadow-sm">
                    <Filter className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-base font-medium text-text-primary mb-2">
                    Sin filtros aplicados
                  </h3>
                  <p className="text-sm text-text-muted max-w-xs leading-relaxed">
                    Selecciona filtros del panel central para construir tu consulta
                  </p>
                </div>
              ) : (
                <DroppableEmptyZone groupId={group.id} className="min-h-[120px]" />
              )}
            </>
          )}

          {/* Sortable children */}
          {hasChildren && (
            <SortableGroup groupId={group.id} items={sortableIds}>
              {group.children.map((child, index) => (
                <React.Fragment key={child.id}>
                  {/* Separator label between items */}
                  {index > 0 && (
                    <div className="flex items-center gap-2 py-1">
                      <div className="flex-1 border-t border-border-light" />
                      <span
                        className={cn(
                          "text-xs font-medium px-2",
                          isAnd ? "text-blue-500" : "text-purple-500"
                        )}
                      >
                        {group.logicalOperator}
                      </span>
                      <div className="flex-1 border-t border-border-light" />
                    </div>
                  )}

                  {/* Render child: either a group or a condition */}
                  <SortableItem id={child.id}>
                    {isFilterGroup(child) ? (
                      <QueryBuilderGroup group={child} depth={depth + 1} />
                    ) : (
                      <QueryBuilderCondition
                        condition={child}
                        parentId={group.id}
                      />
                    )}
                  </SortableItem>
                </React.Fragment>
              ))}
            </SortableGroup>
          )}

          {/* Droppable zone for empty non-root groups */}
          {!isRoot && !hasChildren && (
            <DroppableEmptyZone groupId={group.id} className="mx-3 mb-3" />
          )}

          {/* Add group button - available for all groups with children */}
          {hasChildren && !showDepthWarning && (
            <div
              className={cn(
                "flex items-center gap-2 pt-3 mt-3",
                isRoot
                  ? "border-t border-border-light"
                  : "border-t border-white/50"
              )}
            >
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "h-8",
                  isRoot
                    ? "text-text-muted hover:text-primary"
                    : "text-text-muted/80 hover:text-primary text-xs"
                )}
                onClick={() => addGroup(group.id, isAnd ? "OR" : "AND")}
                title="Añadir grupo anidado"
              >
                <Layers className="h-4 w-4 mr-1.5" />
                Añadir grupo
              </Button>
            </div>
          )}

          {/* Depth warning */}
          {showDepthWarning && hasChildren && (
            <div className="pt-2">
              <span className="text-xs text-state-warning">
                Maximo nivel de anidacion alcanzado
              </span>
            </div>
          )}
        </div>
      )}

      {/* Collapsed indicator */}
      {isCollapsed && hasChildren && (
        <div className="px-3 pb-2">
          <span className="text-xs text-text-muted italic">
            {group.children.length} elementos ocultos
          </span>
        </div>
      )}
    </div>
  );
}
