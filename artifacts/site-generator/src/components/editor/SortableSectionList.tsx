import React from 'react';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { SiteSection } from '@workspace/api-client-react';

interface SortableItemProps {
  section: SiteSection;
  onToggleVisibility: (id: string) => void;
  onRegenerate: (id: string) => void;
}

function SortableItem({ section, onToggleVisibility, onRegenerate }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      className={`
        flex items-center gap-3 p-3 mb-2 rounded-xl border bg-card shadow-sm
        ${isDragging ? 'shadow-lg border-primary/50 opacity-90 scale-[1.02]' : 'border-border'}
        transition-shadow
      `}
    >
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground p-1">
        <GripVertical className="w-4 h-4" />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm truncate capitalize">{section.type}</div>
        <div className="text-xs text-muted-foreground truncate">{section.title}</div>
      </div>

      <div className="flex items-center gap-1">
        <button 
          onClick={() => onRegenerate(section.id)}
          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
          title="Regenerate Section"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
        <button 
          onClick={() => onToggleVisibility(section.id)}
          className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
          title="Toggle Visibility"
        >
          {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-50" />}
        </button>
      </div>
    </div>
  );
}

interface SortableSectionListProps {
  sections: SiteSection[];
  onChange: (sections: SiteSection[]) => void;
  onRegenerate: (id: string) => void;
}

export function SortableSectionList({ sections, onChange, onRegenerate }: SortableSectionListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      const oldIndex = sections.findIndex(s => s.id === active.id);
      const newIndex = sections.findIndex(s => s.id === over.id);
      
      const newSections = arrayMove(sections, oldIndex, newIndex).map((s, index) => ({
        ...s,
        order: index
      }));
      
      onChange(newSections);
    }
  };

  const handleToggleVisibility = (id: string) => {
    const newSections = sections.map(s => 
      s.id === id ? { ...s, visible: !s.visible } : s
    );
    onChange(newSections);
  };

  return (
    <DndContext 
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext 
        items={sections.map(s => s.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col">
          {sections.map((section) => (
            <SortableItem 
              key={section.id} 
              section={section} 
              onToggleVisibility={handleToggleVisibility}
              onRegenerate={onRegenerate}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
