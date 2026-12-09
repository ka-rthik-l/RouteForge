import { useId } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2, Plus } from "lucide-react";
import { Stop } from "../types";

interface SortableStopRowProps {
  stop: Stop;
  index: number;
  onRemove: (id: string) => void;
}

function SortableStopRow({ stop, index, onRemove }: SortableStopRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: stop.id,
    disabled: stop.isDepot,
  });

  const dynamicStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={dynamicStyle}
      className={`group h-[44px] px-2 rounded-[6px] border border-[var(--rf-line,var(--rf-border))] flex items-center gap-2 mb-1.5 transition-colors ${
        isDragging
          ? "z-10 bg-[var(--rf-accent-soft)] shadow-[0_4px_16px_rgba(15,23,42,0.08)]"
          : "bg-[var(--rf-panel,var(--rf-surface))]"
      }`}
    >
      {stop.isDepot ? (
        <div className="w-5 flex-shrink-0" />
      ) : (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${stop.name}`}
          className="w-5 flex items-center justify-center text-[var(--rf-muted)] hover:text-[var(--rf-ink,var(--rf-text))] cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] rounded-[4px] flex-shrink-0"
        >
          <GripVertical size={16} strokeWidth={1.75} />
        </button>
      )}

      {stop.isDepot ? (
        <div className="w-[22px] h-[22px] rounded-[4px] bg-[var(--rf-accent)] text-white num text-[12px] font-semibold flex items-center justify-center flex-shrink-0">
          D
        </div>
      ) : (
        <div className="w-[22px] h-[22px] rounded-full bg-[var(--rf-panel,var(--rf-surface))] border-2 border-[var(--rf-accent)] text-[var(--rf-accent)] num text-[12px] font-semibold flex items-center justify-center flex-shrink-0">
          {index}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-[var(--rf-ink,var(--rf-text))] truncate leading-tight m-0">
          {stop.name}
        </p>
        <p className="text-[12px] text-[var(--rf-muted)] truncate leading-tight m-0">
          {stop.isDepot ? "Depot" : stop.address}
        </p>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0">
        <span className="num text-[12px] text-[var(--rf-muted)] whitespace-nowrap">
          {stop.eta || "—"}
        </span>

        {!stop.isDepot && (
          <button
            type="button"
            onClick={() => onRemove(stop.id)}
            aria-label={`Remove ${stop.name}`}
            className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 rounded-[6px] text-[var(--rf-danger)] hover:bg-[var(--rf-danger)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-1 transition-all cursor-pointer"
          >
            <Trash2 size={16} strokeWidth={1.75} />
          </button>
        )}
      </div>
    </div>
  );
}

interface StopListProps {
  stops: Stop[];
  onReorder: (stops: Stop[]) => void;
  onRemoveStop: (id: string) => void;
  onAddStop: () => void;
}

export function StopList({ stops, onReorder, onRemoveStop, onAddStop }: StopListProps) {
  const dndContextId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = stops.findIndex((stop) => stop.id === active.id);
      const newIndex = stops.findIndex((stop) => stop.id === over.id);

      const newStops = arrayMove(stops, oldIndex, newIndex);
      onReorder(newStops);
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[13px] font-semibold text-[var(--rf-ink,var(--rf-text))]">Stops</span>
        <span className="num text-[12px] font-medium bg-[var(--rf-subtle,var(--rf-bg))] text-[var(--rf-muted)] px-1.5 py-0.5 rounded-[4px]">
          {stops.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto pr-0.5">
        <DndContext
          id={dndContextId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={stops.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            {stops.map((stop, index) => (
              <SortableStopRow key={stop.id} stop={stop} index={index} onRemove={onRemoveStop} />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      <button
        type="button"
        onClick={onAddStop}
        className="mt-3 h-8 w-full inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-[var(--rf-panel,var(--rf-surface))] border border-[var(--rf-line-strong,var(--rf-border))] text-[13px] font-medium text-[var(--rf-ink,var(--rf-text))] hover:bg-[var(--rf-subtle,var(--rf-bg))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--rf-accent)] focus-visible:ring-offset-2 cursor-pointer transition-colors"
      >
        <Plus size={16} strokeWidth={1.75} />
        Add stop
      </button>
    </div>
  );
}
