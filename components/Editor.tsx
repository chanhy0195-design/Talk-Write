
import React, { useState } from 'react';
import { HistorySidebar } from './HistorySidebar';
import { SmartCanvas } from './SmartCanvas';
import { Copilot } from './Copilot';
import { Draft } from '../types';
import { generateId } from '../services/utils';
import { Menu, ArrowLeft, Disc, Video, Download, X } from 'lucide-react';

interface EditorProps {
  initialContent: string;
  initialTitle?: string;
  onBack: () => void;
  mediaUrl?: string;
  mediaType?: 'audio' | 'video';
}

export const Editor: React.FC<EditorProps> = ({ initialContent, initialTitle, onBack, mediaUrl, mediaType }) => {
  const [content, setContent] = useState(initialContent);
  const [pendingContent, setPendingContent] = useState<string | null>(null);
  const [title, setTitle] = useState(initialTitle || '');
  const [selectedText, setSelectedText] = useState('');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([
    { id: '1', title: 'Example Draft', content: 'This is a test draft.', createdAt: Date.now() }
  ]);

  const saveDraft = () => {
    const newDraft: Draft = {
        id: generateId(),
        title: title || "Untitled",
        content,
        createdAt: Date.now()
    };
    setDrafts(prev => [newDraft, ...prev]);
  };

  const handleProposeChanges = (suggested: string) => {
    setPendingContent(suggested);
  };

  const handleAcceptChanges = () => {
    if (pendingContent) {
      setContent(pendingContent);
      setPendingContent(null);
    }
  };

  const handleRejectChanges = () => {
    setPendingContent(null);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F7F5FF]">
      {/* Navigation Controls */}
      <div className="absolute top-4 left-4 z-50 flex flex-col gap-4 transition-all duration-300">
        <div className="flex gap-4">
            {/* History Toggle (only if closed) */}
            {!isHistoryOpen && (
              <button 
                onClick={() => setIsHistoryOpen(true)}
                className="bg-white border-2 border-black p-2 brutal-shadow-sm hover:translate-x-1 active:translate-y-1 transition-transform rounded-xl"
                title="History"
              >
                <Menu />
              </button>
            )}
            
            {/* Back to Home */}
            <button 
              onClick={onBack}
              className={`bg-white border-2 border-black p-2 brutal-shadow-sm hover:translate-x-1 active:translate-y-1 transition-all rounded-xl ${isHistoryOpen ? 'md:ml-64 ml-0' : ''}`}
              title="Back to Start"
            >
              <ArrowLeft />
            </button>

            {/* Source Media Toggle */}
            {mediaUrl && (
                <button
                    onClick={() => setIsMediaOpen(!isMediaOpen)}
                    className={`bg-[#FFF201] border-2 border-black p-2 brutal-shadow-sm hover:translate-x-1 active:translate-y-1 transition-all rounded-xl ${isMediaOpen ? 'shadow-none translate-y-1' : ''}`}
                    title="View Source Material"
                >
                    {mediaType === 'video' ? <Video size={24} /> : <Disc size={24} />}
                </button>
            )}
        </div>

        {/* Floating Media Player Window */}
        {isMediaOpen && mediaUrl && (
            <div className={`mt-2 w-72 bg-white border-4 border-black brutal-shadow p-2 flex flex-col gap-2 rounded-2xl ${isHistoryOpen ? 'md:ml-64' : ''}`}>
                <div className="flex justify-between items-center border-b-2 border-black pb-1 mb-1 bg-black text-white px-2 rounded-t-lg">
                    <span className="font-bold text-xs tracking-wider uppercase">SOURCE MATERIAL</span>
                    <button onClick={() => setIsMediaOpen(false)} className="hover:text-[#754AFF]"><X size={14}/></button>
                </div>
                
                <div className="bg-black border-2 border-black w-full overflow-hidden flex items-center justify-center rounded-xl">
                    {mediaType === 'video' ? (
                        <video controls src={mediaUrl} className="w-full max-h-48 object-contain" />
                    ) : (
                        <audio controls src={mediaUrl} className="w-full my-2" />
                    )}
                </div>

                <a 
                    href={mediaUrl} 
                    download={`source_${Date.now()}.${mediaType === 'video' ? 'webm' : 'webm'}`}
                    className="flex items-center justify-center gap-2 bg-[#754AFF] text-white p-2 text-sm font-bold border-2 border-black hover:bg-[#643fdb] active:translate-y-1 shadow-[2px_2px_0px_0px_black] active:shadow-none rounded-xl"
                >
                    <Download size={14} /> SAVE RAW
                </a>
            </div>
        )}
      </div>

      <HistorySidebar 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        drafts={drafts}
        onSelect={(d) => {
            setContent(d.content);
            setTitle(d.title);
            setPendingContent(null);
        }}
      />

      {/* Main Content Area */}
      <SmartCanvas 
        title={title}
        setTitle={setTitle}
        content={content}
        setContent={setContent}
        pendingContent={pendingContent}
        onAcceptChanges={handleAcceptChanges}
        onRejectChanges={handleRejectChanges}
        onSelectText={setSelectedText}
        onSave={saveDraft}
      />

      {/* Copilot Sidebar */}
      <Copilot 
        currentContent={content}
        selectedText={selectedText}
        onProposeChanges={handleProposeChanges}
      />
    </div>
  );
};
