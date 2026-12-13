import { useState } from 'react';
import { Calendar, ChevronDown, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

export type TimeFilterType = 'last7days' | 'last30days' | 'thisyear' | 'custom';

interface TimeFilterProps {
  selectedFilter: TimeFilterType;
  onFilterChange: (filter: TimeFilterType) => void;
  customDateRange: { from: Date | null; to: Date | null };
  onCustomDateRangeChange: (range: { from: Date | null; to: Date | null }) => void;
}

const filterOptions = [
  { value: 'last7days' as TimeFilterType, label: 'Last 7 Days' },
  { value: 'last30days' as TimeFilterType, label: 'Last 30 Days' },
  { value: 'thisyear' as TimeFilterType, label: 'This Year' },
  { value: 'custom' as TimeFilterType, label: 'Custom Range' },
];

export const TimeFilter = ({ 
  selectedFilter, 
  onFilterChange, 
  customDateRange, 
  onCustomDateRangeChange 
}: TimeFilterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const getFilterLabel = () => {
    const option = filterOptions.find(opt => opt.value === selectedFilter);
    if (selectedFilter === 'custom' && customDateRange.from && customDateRange.to) {
      return `${formatDate(customDateRange.from, 'DD/MM')} - ${formatDate(customDateRange.to, 'DD/MM')}`;
    }
    return option?.label || 'Select Period';
  };

  const handleFilterSelect = (filter: TimeFilterType) => {
    onFilterChange(filter);
    setIsOpen(false);
    if (filter !== 'custom') {
      setDatePickerOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Time Period:
        </span>
      </div>
      
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="justify-between min-w-[160px] bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200/50 dark:border-slate-700/50 text-slate-900 dark:text-slate-100"
          >
            {getFilterLabel()}
            <ChevronDown className="w-4 h-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-0" align="start">
          <div className="p-2">
            {filterOptions.map((option) => (
              <Button
                key={option.value}
                variant="ghost"
                className={cn(
                  "w-full justify-start text-slate-900 dark:text-slate-100",
                  selectedFilter === option.value && "bg-slate-100 dark:bg-slate-700"
                )}
                onClick={() => handleFilterSelect(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {selectedFilter === 'custom' && (
        <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-slate-200/50 dark:border-slate-700/50 text-slate-900 dark:text-slate-100"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Select Dates
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-2 block">
                      From Date
                    </label>
                    <CalendarComponent
                      mode="single"
                      selected={customDateRange.from || undefined}
                      onSelect={(date) => onCustomDateRangeChange({ 
                        ...customDateRange, 
                        from: date || null 
                      })}
                      className="pointer-events-auto"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-2 block">
                      To Date
                    </label>
                    <CalendarComponent
                      mode="single"
                      selected={customDateRange.to || undefined}
                      onSelect={(date) => onCustomDateRangeChange({ 
                        ...customDateRange, 
                        to: date || null 
                      })}
                      disabled={(date) => 
                        customDateRange.from ? date < customDateRange.from : false
                      }
                      className="pointer-events-auto"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
};
