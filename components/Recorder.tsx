
import React, { useEffect, useRef, useState } from 'react';
import { RecordType, DanmakuItem } from '../types';
import { geminiService } from '../services/geminiService';
import { blobToBase64, generateId } from '../services/utils';
import { Play, Pause, Square, X, UploadCloud, Mic, AlertTriangle } from 'lucide-react';

interface RecorderProps {
  type: RecordType;
  onFinish: (rawText: string, title: string, mediaUrl?: string, mediaType?: 'audio' | 'video') => void;
  onBack: () => void;
}

export const Recorder: React.FC<RecorderProps> = ({ type, onFinish, onBack }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  
  // State for UI controls
  const [isRecording, setIsRecording] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [danmaku, setDanmaku] = useState<DanmakuItem[]>([]);
  const [accumulatedTranscript, setAccumulatedTranscript] = useState('');
  const [uploading, setUploading] = useState(false);
  const [liveError, setLiveError] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  
  // Refs for logic
  const isPausedRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const liveSessionRef = useRef<any>(null);
  
  // Local Media Recording Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Initialize Media (Preview only)
  useEffect(() => {
    if (type === RecordType.UPLOAD) return;

    const initMedia = async () => {
      setPermissionDenied(false);
      try {
        const constraints = {
          audio: {
            sampleRate: 16000,
            channelCount: 1,
            echoCancellation: true,
          },
          video: type === RecordType.VIDEO ? { width: 1280, height: 720 } : false,
        };
        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        setStream(mediaStream);
        if (videoRef.current && type === RecordType.VIDEO) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Media Error:", err);
        setPermissionDenied(true);
      }
    };

    initMedia();

    return () => {
      stopMedia();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const stopMedia = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const startLiveSession = async (mediaStream: MediaStream) => {
    setLiveError(false);
    // Ensure AudioContext is created
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    // Request 16k, but browser might enforce hardware rate (e.g. 48k)
    audioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
    
    // Resume context if suspended (browser policy)
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    const actualSampleRate = audioContextRef.current.sampleRate;
    console.log(`Audio Sample Rate: ${actualSampleRate}Hz`);

    sourceRef.current = audioContextRef.current.createMediaStreamSource(mediaStream);
    processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);

    const onOpen = () => {
      console.log("Gemini Live Connected");
    };

    const onMessage = (msg: any) => {
      // Handle Transcription for Danmaku and Accumulation
      const inputTranscript = msg.serverContent?.inputTranscription?.text;
      if (inputTranscript) {
        console.log("Transcript received:", inputTranscript);
        setAccumulatedTranscript(prev => prev + inputTranscript);
        if (inputTranscript.trim().length > 0) {
           addDanmaku(inputTranscript.trim());
        }
      }
    };

    const onError = (e: any) => {
        console.error("Gemini Live Error (Silenced)", e);
        setLiveError(true);
    };
    
    const onClose = (e: any) => console.log("Gemini Closed", e);

    try {
      const sessionPromise = geminiService.connectLive(onOpen, onMessage, onError, onClose);
      liveSessionRef.current = sessionPromise;

      processorRef.current.onaudioprocess = (e) => {
        if (isPausedRef.current) return; // Skip sending if paused

        const inputData = e.inputBuffer.getChannelData(0);
        // Convert Float32 to PCM 16-bit
        const l = inputData.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
          int16[i] = inputData[i] * 32768;
        }
        
        // Base64 encode manually to avoid external deps
        let binary = '';
        const bytes = new Uint8Array(int16.buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const b64 = btoa(binary);

        sessionPromise.then(session => {
          session.sendRealtimeInput({
            media: {
              // CRITICAL: Use the ACTUAL sample rate of the AudioContext
              mimeType: `audio/pcm;rate=${actualSampleRate}`,
              data: b64
            }
          });
        }).catch(err => {
            // Suppress unhandled promise rejections for connection errors, handled in onError
        });
      };

      sourceRef.current.connect(processorRef.current);
      processorRef.current.connect(audioContextRef.current.destination);

    } catch (e) {
      console.error("Failed to connect live", e);
      setLiveError(true);
    }
  };

  const addDanmaku = (text: string) => {
    // Pick a random accent color for the shadow/border
    const colors = ['#754AFF', '#FFF201', '#BEF705']; 
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    
    const newItem: DanmakuItem = {
      id: generateId(),
      text,
      top: Math.random() * 80 + 10,
      color: randomColor 
    };
    setDanmaku(prev => [...prev, newItem].slice(-10));
  };

  // --- Control Handlers ---

  const handleStart = async () => {
    if (!stream) return;
    if (!hasStarted) {
      // Don't await strictly if you want local recording to start even if live fails
      // We will try start live, if it fails, we still proceed with recording
      await startLiveSession(stream);
      setHasStarted(true);
      
      // Init MediaRecorder for local playback/download
      try {
          const mimeType = type === RecordType.VIDEO ? 'video/webm' : 'audio/webm';
          // Check if supported
          if (MediaRecorder.isTypeSupported(mimeType)) {
              const recorder = new MediaRecorder(stream, { mimeType });
              recorder.ondataavailable = (e) => {
                  if (e.data && e.data.size > 0) {
                      chunksRef.current.push(e.data);
                  }
              };
              mediaRecorderRef.current = recorder;
              recorder.start();
          }
      } catch (e) {
          console.warn("MediaRecorder failed to initialize", e);
      }
    } else {
        // Resume local recorder
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
            mediaRecorderRef.current.resume();
        }
    }
    
    // Explicitly resume again just in case
    if (audioContextRef.current?.state === 'suspended') {
       await audioContextRef.current.resume();
    }
    setIsRecording(true);
    isPausedRef.current = false;
  };

  const handlePause = () => {
    setIsRecording(false);
    isPausedRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.pause();
    }
  };

  const handleFinish = async () => {
    setIsRecording(false);
    isPausedRef.current = true;
    
    const finalizeFinish = async (url?: string) => {
        stopMedia();
        setUploading(true);

        let finalRawText = accumulatedTranscript.trim();
        let processed = "";
        
        // FALLBACK: If Live API failed (Region error) or no transcript, use the recorded file
        if ((!finalRawText || liveError) && chunksRef.current.length > 0) {
            console.log("Live transcript unavailable, falling back to file processing...");
            try {
                const blob = new Blob(chunksRef.current, { type: type === RecordType.VIDEO ? 'video/webm' : 'audio/webm' });
                const base64 = await blobToBase64(blob);
                const mimeType = blob.type;
                // Reuse processMedia to generate the draft directly from audio/video
                processed = await geminiService.processMedia(base64, mimeType);
                
                // Generate Title
                const title = await geminiService.generateTitle(processed);
                
                onFinish(processed, title, url, type === RecordType.VIDEO ? 'video' : 'audio');
                return;
            } catch (e) {
                console.error("Fallback processing failed", e);
                // Continue to try processing whatever text we have
                finalRawText = "(Processing failed - Please try uploading the file manually)";
            }
        }

        console.log("Final Transcript to process:", finalRawText);
        const textToProcess = finalRawText || "(No speech detected)";
        
        if (!processed) {
          processed = await geminiService.processDraft(textToProcess);
        }
        
        const title = await geminiService.generateTitle(processed);
        
        onFinish(processed, title, url, type === RecordType.VIDEO ? 'video' : 'audio');
    };

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.onstop = () => {
            const blob = new Blob(chunksRef.current, { type: type === RecordType.VIDEO ? 'video/webm' : 'audio/webm' });
            const url = URL.createObjectURL(blob);
            finalizeFinish(url);
        };
        mediaRecorderRef.current.stop();
    } else {
        finalizeFinish();
    }
  };

  const handleCancel = () => {
    stopMedia();
    chunksRef.current = []; // Clear local recording
    onBack();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploading(true);
    try {
      const base64 = await blobToBase64(file);
      const mimeType = file.type;
      const result = await geminiService.processMedia(base64, mimeType);
      
      const title = await geminiService.generateTitle(result);

      const fileUrl = URL.createObjectURL(file);
      onFinish(result, title, fileUrl, mimeType.startsWith('video') ? 'video' : 'audio');
    } catch (err) {
      console.error(err);
      alert("Upload processing failed.");
      setUploading(false);
    }
  };

  // Render Permission Denied View
  if (permissionDenied) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#F7F5FF]">
            <div className="p-12 border-4 border-black bg-white brutal-shadow text-center max-w-lg relative rounded-3xl">
                <button 
                    onClick={onBack}
                    className="absolute top-4 right-4 p-2 border-2 border-black hover:bg-[#754AFF] hover:text-white transition-colors rounded-xl"
                >
                    <X size={24} />
                </button>
                
                <AlertTriangle size={80} className="mx-auto mb-6 text-[#ff0000]" />
                <h2 className="text-3xl font-black mb-4">ACCESS DENIED</h2>
                <p className="font-bold text-lg mb-8">
                    We need access to your {type === RecordType.VIDEO ? 'camera and microphone' : 'microphone'} to record your brilliance.
                </p>
                <p className="font-mono text-sm mb-8 bg-gray-100 p-4 border-2 border-black rounded-xl">
                    Please enable permissions in your browser settings (usually the lock icon in the address bar) and refresh the page.
                </p>
                <button 
                    onClick={() => window.location.reload()}
                    className="bg-[#FFF201] border-4 border-black px-8 py-4 font-bold text-xl hover:bg-[#ffe566] brutal-shadow transition-transform active:translate-y-1 active:shadow-none inline-block rounded-2xl"
                >
                    REFRESH PAGE
                </button>
            </div>
        </div>
      );
  }

  // Render Upload View
  if (type === RecordType.UPLOAD) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F7F5FF]">
        <div className="p-12 border-4 border-black bg-white brutal-shadow text-center max-w-lg relative rounded-3xl">
          <button 
            onClick={onBack}
            className="absolute top-4 right-4 p-2 border-2 border-black hover:bg-[#754AFF] hover:text-white transition-colors rounded-xl"
          >
            <X size={24} />
          </button>
          
          <UploadCloud size={80} className="mx-auto mb-6 text-[#754AFF]" />
          <h2 className="text-3xl font-black mb-8">UPLOAD RAW MATERIAL</h2>
          <label className="cursor-pointer bg-[#FFF201] border-4 border-black px-8 py-4 font-bold text-xl hover:bg-[#ffe566] brutal-shadow transition-transform active:translate-y-1 active:shadow-none inline-block rounded-2xl">
            CHOOSE FILE
            <input type="file" className="hidden" accept="audio/*,video/*" onChange={handleFileUpload} />
          </label>
          {uploading && <p className="mt-4 font-mono font-bold animate-pulse text-[#754AFF]">PROCESSING WITH GEMINI...</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#F7F5FF] relative overflow-hidden">
      {/* Main Viewport - Changed bg to light tint to match page */}
      {/* Added border-black to stand out against light bg */}
      <div className="relative w-full max-w-5xl aspect-video border-8 border-black bg-black shadow-[10px_10px_0px_0px_rgba(0,0,0,0.2)] overflow-hidden rounded-3xl">
        
        {type === RecordType.VIDEO ? (
          <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#F7F5FF]">
            {/* Audio Visualizer Mockup */}
            <div className="flex gap-2 items-center h-40">
               {[...Array(20)].map((_, i) => (
                 <div key={i} className={`w-4 bg-[#754AFF] rounded-full ${isRecording ? 'animate-pulse' : ''}`} style={{ 
                   height: `${Math.random() * 100}%`,
                   animationDuration: `${Math.random() * 0.5 + 0.2}s`
                 }} />
               ))}
            </div>
            <Mic size={120} className="absolute text-black opacity-10" />
          </div>
        )}
        
        {/* Removed Error Fallback Indicator per user request */}

        {/* Danmaku Overlay - Updated for Light Background, Dark Text */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {danmaku.map((item) => (
            <div
              key={item.id}
              className="absolute whitespace-nowrap font-black text-2xl px-6 py-3 border-4 border-black rounded-full"
              style={{
                top: `${item.top}%`,
                // Light Background, Dark Text
                backgroundColor: '#FFFFFF',
                color: '#000000',
                // Use random color for the shadow pop effect
                boxShadow: `6px 6px 0px 0px ${item.color}`,
                right: '-20%',
                animation: `danmaku 4s linear forwards`
              }}
            >
              {item.text}
            </div>
          ))}
          <style>{`
            @keyframes danmaku {
              from { transform: translateX(0); right: -20%; }
              to { transform: translateX(-150vw); right: 100%; }
            }
          `}</style>
        </div>

        {/* Controls Bar */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex items-center gap-6 z-50">
           {uploading ? (
             <div className="bg-white border-4 border-black px-6 py-2 font-black text-xl animate-pulse rounded-2xl text-[#754AFF]">
               GENERATING DRAFT...
             </div>
           ) : (
             <>
               {/* Cancel Button - Always visible */}
               <ControlButton 
                 onClick={handleCancel} 
                 icon={<X size={32} />} 
                 color="bg-white" 
                 label="CANCEL"
               />

               {/* Center Action Button (Start / Pause / Resume) */}
               {!isRecording ? (
                 <ControlButton 
                   onClick={handleStart} 
                   icon={<Play size={40} fill="black" />} 
                   color="bg-[#FFF201]" // Yellow
                   main
                   label="START"
                 />
               ) : (
                 <ControlButton 
                   onClick={handlePause} 
                   icon={<Pause size={40} fill="black" />} 
                   color="bg-[#FFF201]" // Yellow
                   main
                   label="PAUSE"
                 />
               )}

               {/* Finish Button - Only visible if we have started at least once */}
               {hasStarted && (
                 <ControlButton 
                   onClick={handleFinish} 
                   icon={<Square size={32} fill="white" />} 
                   color="bg-[#754AFF]" // Purple
                   textColor="text-white"
                   label="FINISH"
                 />
               )}
             </>
           )}
        </div>

        {/* Status Indicator */}
        <div className="absolute top-8 left-8 flex items-center gap-2 bg-black text-white px-4 py-1 border-2 border-white shadow-[4px_4px_0px_0px_white] rounded-full">
           <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-[#ff0000] animate-pulse' : hasStarted ? 'bg-[#FFF201]' : 'bg-[#BEF705]'}`}></div>
           <span className="font-mono font-bold tracking-widest">
             {isRecording ? 'REC' : hasStarted ? 'PAUSED' : 'READY'}
           </span>
        </div>
      </div>
    </div>
  );
};

// Helper Component for Buttons
interface ControlButtonProps {
  onClick: () => void;
  icon: React.ReactNode;
  color: string;
  main?: boolean;
  label?: string; // For accessibility
  textColor?: string;
}

const ControlButton: React.FC<ControlButtonProps> = ({ onClick, icon, color, main, label, textColor = "text-black" }) => (
  <button 
    onClick={onClick}
    aria-label={label}
    className={`${color} ${textColor} ${main ? 'p-6' : 'p-4'} border-4 border-black brutal-shadow transition-all hover:-translate-y-1 hover:shadow-[6px_6px_0px_0px_black] active:translate-y-0 active:shadow-none flex items-center justify-center rounded-2xl`}
  >
    {icon}
  </button>
);
