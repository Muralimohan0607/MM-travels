import React from 'react';
import { PackingAssistantScreen } from '../screens/PackingAssistantScreen';
import { Destination } from '../types/travel';

interface PackingChecklistViewProps {
  onNavigateToTab?: (tab: string) => void;
  initialDestination?: Destination | string;
}

export const PackingChecklistView: React.FC<PackingChecklistViewProps> = ({
  onNavigateToTab,
  initialDestination = 'Coorg (Kodagu)',
}) => {
  return (
    <PackingAssistantScreen
      initialDestination={initialDestination}
      onBack={() => {
        if (onNavigateToTab) onNavigateToTab('home');
      }}
      onNavigateTo={(screen) => {
        if (onNavigateToTab) onNavigateToTab(screen);
      }}
    />
  );
};
