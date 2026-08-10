import React, { useState, useEffect } from 'react';

type Category = 'tech' | 'projects' | 'ai' | 'experience' | 'requirements' | 'keywords';

interface GraphFilterToolbarProps {
  filters: Record<Category, boolean>;
  onChange: (newFilters: Record<Category, boolean>) => void;
}

export const GraphFilterToolbar: React.FC<GraphFilterToolbarProps> = ({ filters, onChange }) => {
  const categories: Category[] = ['tech', 'projects', 'ai', 'experience', 'requirements', 'keywords'];

  const toggleCategory = (cat: Category) => {
    onChange({ ...filters, [cat]: !filters[cat] });
  };

  const allSelected = categories.every((cat) => filters[cat]);
  const toggleAll = () => {
    const newValue = !allSelected;
    const newFilters: Record<Category, boolean> = {} as any;
    categories.forEach((cat) => (newFilters[cat] = newValue));
    onChange(newFilters);
  };

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggleAll}
        className={`rounded px-2 py-1 text-sm ${allSelected ? 'bg-violet-600 text-white' : 'bg-zinc-800 text-zinc-300'} transition`}
      >
        All
      </button>
      {categories.map((cat) => (
        <label key={cat} className="inline-flex items-center gap-1 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={filters[cat] ?? true}
            onChange={() => toggleCategory(cat)}
            className="h-3 w-3 rounded"
          />
          {cat.charAt(0).toUpperCase() + cat.slice(1)}
        </label>
      ))}
    </div>
  );
};
