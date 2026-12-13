import { SlidersHorizontal } from 'lucide-react';
import { type ChangeEvent, useId, useState } from 'react';

import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Field';
import { categoryNames, eventCategories } from './event';
import { countFilters, type EventFilters } from './filters';
import type { useFilterDraft } from './useFilterDraft';

type FilterDraft = ReturnType<typeof useFilterDraft>;

/** The search field and the other filters. On a phone the others are behind a button. */
export function FilterForm({ draft }: { draft: FilterDraft }) {
  const { values, errors, change, applyNow } = draft;
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const hiddenCount = countFilters({ ...values, q: '' });

  const field = (name: keyof EventFilters) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      change(name, event.target.value),
  });

  return (
    <form
      role="search"
      noValidate
      className="grid gap-4 rounded-sheet bg-sheet p-5"
      onSubmit={(event) => {
        event.preventDefault();
        applyNow();
      }}
    >
      <Input
        label="Search by name"
        type="search"
        maxLength={200}
        autoComplete="off"
        data-testid="search-input"
        {...field('q')}
      />
      <Button
        variant="secondary"
        className="md:hidden"
        aria-expanded={isOpen}
        aria-controls={panelId}
        data-testid="filters-button"
        onClick={() => setIsOpen(!isOpen)}
      >
        <SlidersHorizontal aria-hidden="true" className="size-5" />
        {hiddenCount > 0 ? `Filters (${hiddenCount})` : 'Filters'}
      </Button>
      <div
        id={panelId}
        className={`${isOpen ? 'grid' : 'hidden'} grid-cols-2 items-start gap-4 md:grid md:grid-cols-3 xl:grid-cols-6`}
      >
        <Select label="Category" data-testid="filter-category" {...field('category')}>
          <option value="">All</option>
          {eventCategories.map((category) => (
            <option key={category} value={category}>
              {categoryNames[category]}
            </option>
          ))}
        </Select>
        <Input
          label="Venue"
          maxLength={200}
          autoComplete="off"
          data-testid="filter-venue"
          {...field('venue')}
        />
        <Input
          label="From"
          type="date"
          max="9999-12-30"
          data-testid="filter-from"
          {...field('from')}
        />
        <Input label="To" type="date" max="9999-12-30" data-testid="filter-to" {...field('to')} />
        <Input
          label="Lowest price"
          type="number"
          min="0"
          step="any"
          data-testid="filter-min-price"
          {...field('minPrice')}
        />
        <Input
          label="Highest price"
          type="number"
          min="0"
          step="any"
          data-testid="filter-max-price"
          {...field('maxPrice')}
        />
      </div>
    </form>
  );
}
