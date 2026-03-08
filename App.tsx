
import React, { useState } from 'react';
import { AppMode, RecordType } from './types';
import { Landing } from './components/Landing';
import { Recorder } from './components/Recorder';
import { Editor } from './components/Editor';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.LANDING);
  const [recordType, setRecordType] = useState<RecordType>(RecordType.AUDIO);
  const [draftContent, setDraftContent] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  
  // Media State
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [mediaType, setMediaType] = useState<'audio' | 'video' | undefined>(undefined);

  const handleSelectRecord = (type: RecordType) => {
    setRecordType(type);
    setMode(AppMode.RECORDING);
    // Reset previous media
    setMediaUrl(undefined);
    setMediaType(undefined);
  };

  const handleFinishRecording = (text: string, title: string, url?: string, type?: 'audio' | 'video') => {
    setDraftContent(text);
    setDraftTitle(title);
    if (url) setMediaUrl(url);
    if (type) setMediaType(type);
    setMode(AppMode.EDITOR);
  };

  const handleBackToLanding = () => {
    setMode(AppMode.LANDING);
  };

  return (
    <div className="font-sans antialiased text-black">
      {mode === AppMode.LANDING && (
        <Landing onSelect={handleSelectRecord} />
      )}
      
      {mode === AppMode.RECORDING && (
        <Recorder 
          type={recordType} 
          onFinish={handleFinishRecording} 
          onBack={handleBackToLanding}
        />
      )}

      {mode === AppMode.EDITOR && (
        <Editor 
          initialContent={draftContent} 
          initialTitle={draftTitle}
          onBack={handleBackToLanding} 
          mediaUrl={mediaUrl}
          mediaType={mediaType}
        />
      )}
    </div>
  );
};

export default App;
