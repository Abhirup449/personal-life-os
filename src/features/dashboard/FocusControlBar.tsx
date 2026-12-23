import React from 'react';
import { SegmentedControl } from '../../components/common/SegmentedControl';

interface FocusControlBarProps {
  activeView: 'day' | 'week' | 'month' | 'year';
  onSelectView: (view: 'day' | 'week' | 'month' | 'year') => void;
}

export const FocusControlBar: React.FC<FocusControlBarProps> = ({
  activeView,
  onSelectView,
}) => {
  return (
    <SegmentedControl
      ariaLabel="Temporal Horizon Switcher"
      roleType="tablist"
      value={activeView}
      onChange={onSelectView}
      options={[
        { id: 'day', label: 'Day' },
        { id: 'week', label: 'Week' },
        { id: 'month', label: 'Month' },
        { id: 'year', label: 'Year' },
      ]}
    />
  );
};
