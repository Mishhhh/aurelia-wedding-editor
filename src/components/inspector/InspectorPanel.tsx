import React from 'react';
import {
  CalendarHeart,
  Download,
  Heart,
  Images,
  Palette,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type {
  AudioSettings,
  CoupleInfo,
  DeviceFrame,
  GalleryItem,
  InspectorTab,
  InvitationConfig,
  RsvpSettings,
  SceneSettings,
  ThemeTokens,
  WeddingEvent,
} from '../../types/schema';
import { ThemeColorsTab } from './ThemeColorsTab';
import { BackgroundMotionTab } from './BackgroundMotionTab';
import { TextCoupleTab } from './TextCoupleTab';
import { EventsTab } from './EventsTab';
import { MediaAudioTab } from './MediaAudioTab';
import { ExportTab } from './ExportTab';
import './controls.css';

export interface InspectorPanelProps {
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  config: InvitationConfig;
  deviceFrame: DeviceFrame;
  onUpdateTheme: (partial: Partial<ThemeTokens>) => void;
  onApplyPreset: (presetId: string) => void;
  onUpdateScene: (partial: Partial<SceneSettings>) => void;
  onUpdateCouple: (partial: Partial<CoupleInfo>) => void;
  onSetEvents: (events: WeddingEvent[]) => void;
  onSetGallery: (gallery: GalleryItem[]) => void;
  onUpdateRsvp: (partial: Partial<RsvpSettings>) => void;
  onUpdateAudio: (partial: Partial<AudioSettings>) => void;
  onImportConfig: (cfg: InvitationConfig) => void;
  onResetToPreset: () => void;
  onOpenStandalone: () => void;
  onCopyShareLink: () => Promise<boolean>;
  isPlaying: boolean;
  onTogglePlay: () => void;
  currentTime: number;
  onSeek: (t: number) => void;
  onRestart: () => void;
}

const TABS: {
  id: InspectorTab;
  label: string;
  fullLabel: string;
  Icon: LucideIcon;
}[] = [
  { id: 'theme', label: 'Theme', fullLabel: 'Theme & Colors', Icon: Palette },
  { id: 'background', label: 'Scene', fullLabel: 'Background & Motion', Icon: Sparkles },
  { id: 'couple', label: 'Couple', fullLabel: 'Text & Couple', Icon: Heart },
  { id: 'events', label: 'Events', fullLabel: 'Events', Icon: CalendarHeart },
  { id: 'media', label: 'Media', fullLabel: 'Media & Audio', Icon: Images },
  { id: 'export', label: 'Export', fullLabel: 'Export', Icon: Download },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  activeTab,
  onTabChange,
  config,
  deviceFrame,
  onUpdateTheme,
  onApplyPreset,
  onUpdateScene,
  onUpdateCouple,
  onSetEvents,
  onSetGallery,
  onUpdateRsvp,
  onUpdateAudio,
  onImportConfig,
  onResetToPreset,
  onOpenStandalone,
  onCopyShareLink,
  isPlaying,
  onTogglePlay,
  currentTime,
  onSeek,
  onRestart,
}) => {
  return (
    <aside className="ins-root" aria-label="Invitation customization inspector">
      <div className="ins-tablist" role="tablist" aria-label="Inspector sections">
        {TABS.map(({ id, label, fullLabel, Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              id={`ins-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`ins-tabpanel-${id}`}
              title={fullLabel}
              className="ins-tab"
              onClick={() => onTabChange(id)}
            >
              <Icon size={16} aria-hidden="true" />
              <span className="ins-tab-label">{label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`ins-tabpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`ins-tab-${activeTab}`}
        className="ins-body"
      >
        {activeTab === 'theme' && (
          <ThemeColorsTab
            theme={config.theme}
            onUpdateTheme={onUpdateTheme}
            onApplyPreset={onApplyPreset}
          />
        )}

        {activeTab === 'background' && (
          <BackgroundMotionTab
            scene={config.scene}
            deviceFrame={deviceFrame}
            onUpdateScene={onUpdateScene}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            currentTime={currentTime}
            onSeek={onSeek}
            onRestart={onRestart}
          />
        )}

        {activeTab === 'couple' && (
          <TextCoupleTab
            couple={config.couple}
            onUpdateCouple={onUpdateCouple}
          />
        )}

        {activeTab === 'events' && (
          <EventsTab events={config.events} onSetEvents={onSetEvents} />
        )}

        {activeTab === 'media' && (
          <MediaAudioTab
            gallery={config.gallery}
            onSetGallery={onSetGallery}
            rsvp={config.rsvp}
            onUpdateRsvp={onUpdateRsvp}
            audio={config.audio}
            onUpdateAudio={onUpdateAudio}
          />
        )}

        {activeTab === 'export' && (
          <ExportTab
            config={config}
            deviceFrame={deviceFrame}
            onImportConfig={onImportConfig}
            onResetToPreset={onResetToPreset}
            onOpenStandalone={onOpenStandalone}
            onCopyShareLink={onCopyShareLink}
          />
        )}
      </div>
    </aside>
  );
};

export default InspectorPanel;
