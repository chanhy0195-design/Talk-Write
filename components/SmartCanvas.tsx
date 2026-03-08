
import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Save, Check, X } from 'lucide-react';
import { downloadTextFile, computeDiff } from '../services/utils';

interface SmartCanvasProps {
  title: string;
  setTitle: (t: string) => void;
  content: string;
  setContent: (c: string) => void;
  pendingContent: string | null;
  onAcceptChanges: () => void;
  onRejectChanges: () => void;
  onSelectText: (text: string) => void;
  onSave: () => void;
}

export const SmartCanvas: React.FC<SmartCanvasProps> = ({ 
  title, setTitle, content, setContent, 
  pendingContent, onAcceptChanges, onRejectChanges,
  onSelectText, onSave 
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Compute Diff only when pendingContent exists
  const diffs = useMemo(() => {
    if (!pendingContent) return [];
    return computeDiff(content, pendingContent);
  }, [content, pendingContent]);

  const handleSelection = () => {
    if (textAreaRef.current && !pendingContent) {
      const start = textAreaRef.current.selectionStart;
      const end = textAreaRef.current.selectionEnd;
      if (start !== end) {
        onSelectText(content.substring(start, end));
      } else {
        onSelectText("");
      }
    }
  };

  const handleSave = () => {
    setIsSaving(true);
    onSave();
    setTimeout(() => {
      downloadTextFile(title || "Untitled Draft", content);
      setIsSaving(false);
    }, 1000);
  };

  // Typewriter Effects
  useEffect(() => {
    // Sound preload
    const clickSound = new Audio('https://actions.google.com/sounds/v1/foley/mechanical_clock_tick.ogg');
    clickSound.volume = 0.5;

    const playTypewriterSound = () => {
        try {
            const soundClone = clickSound.cloneNode() as HTMLAudioElement;
            soundClone.volume = 0.5;
            soundClone.play().catch(() => {});
        } catch(e) {}
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        // Handle mapping for simple keys
        const selector = k === ' ' ? '.key.space' : 
                         k === 'enter' ? '.key.return' :
                         k === 'shift' ? '.key.shift' :
                         `.key[data-key="${k}"]`;
                         
        const keyElement = document.querySelector(selector);
        if (keyElement && !keyElement.classList.contains('pressed')) {
            keyElement.classList.add('pressed');
            playTypewriterSound();
        }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        const selector = k === ' ' ? '.key.space' : 
                         k === 'enter' ? '.key.return' :
                         k === 'shift' ? '.key.shift' :
                         `.key[data-key="${k}"]`;
        const keyElement = document.querySelector(selector);
        if (keyElement) {
            keyElement.classList.remove('pressed');
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#e8e4d9] relative border-r-4 border-black overflow-hidden">
      <style>{`
        :root {
            --brutal-border: 2px solid #000;
            --hard-shadow: 2px 2px 0px #000;
            --machine-bg: #754AFF; /* Electric Purple */
            --metallic-grey: #e0e0e0;
            --accent-lime: #BEF705; /* Acid Lime */
            --key-cream: #ffffff;
        }

        /* Typewriter Styles */
        .typewriter-module {
            width: 750px; 
            display: flex; flex-direction: column; align-items: center;
            /* Adjust placement to sit at bottom */
            margin-top: -10px; 
        }

        .mechanical-parts {
            width: 100%; display: flex; justify-content: center;
            align-items: flex-end; position: relative; margin-bottom: -4px; z-index: 20;
        }

        .roller {
            width: 85%; height: 12px;
            background: repeating-linear-gradient(90deg, #333, #333 10px, #222 10px, #222 20px);
            border: var(--brutal-border); border-radius: 6px;
            box-shadow: 2px 2px 0px #000; position: relative;
        }
        
        /* Extend roller visuals to cover paper transition */
        .roller::before, .roller::after {
            content: ''; position: absolute; top: 50%; transform: translateY(-50%);
            width: 16px; height: 16px; background-color: #000; border-radius: 50%; border: 2px solid #888;
        }
        .roller::before { left: -16px; } .roller::after { right: -16px; }

        .type-guide {
            position: absolute; top: -8px; left: 50%; transform: translateX(-50%);
            width: 80px; height: 12px; background-color: var(--metallic-grey);
            border: var(--brutal-border); border-top-left-radius: 20px; border-top-right-radius: 20px; border-bottom: none;
            z-index: 30;
        }

        .spool {
            position: absolute; top: 1px; width: 24px; height: 24px;
            background-color: #111; border: var(--brutal-border); border-radius: 50%;
            box-shadow: 1px 1px 0px #000; display: flex; justify-content: center; align-items: center;
            z-index: 25;
        }
        .spool::after { content: ''; width: 8px; height: 8px; background-color: var(--accent-lime); border-radius: 50%; }
        .spool.left { left: 4%; } .spool.right { right: 4%; }

        .base {
            width: 100%; background-color: var(--machine-bg); border: var(--brutal-border);
            box-shadow: var(--hard-shadow); padding: 10px 30px 20px; box-sizing: border-box;
            border-radius: 24px 24px 0 0; position: relative; z-index: 30;
        }

        .brand-label {
            position: absolute; top: 8px; left: 30px; background-color: #fff;
            color: #000; padding: 2px 8px; font-size: 10px; letter-spacing: 2px; border: 2px solid #000;
            font-family: monospace;
            border-radius: 12px;
            font-weight: bold;
        }
        
        .save-btn-container {
            position: absolute; top: 8px; right: 30px;
        }

        .keyboard { display: flex; flex-direction: column; gap: 6px; align-items: center; margin-top: 5px; }
        .row { display: flex; gap: 10px; }

        .key {
            width: 40px; height: 25px; background-color: var(--key-cream);
            border: var(--brutal-border); border-radius: 8px;
            display: flex; justify-content: center; align-items: center;
            font-weight: bold; font-size: 12px; color: #000;
            cursor: pointer; box-shadow: 3px 3px 0px #000;
            transition: all 0.05s ease; user-select: none;
            font-family: 'Courier Prime', monospace;
        }

        .key.shift { background-color: var(--metallic-grey); color: #000; width: 70px; }
        .key.return { background-color: #BEF705; color: #000; width: 70px; }
        .key.space { background-color: #FFF201; width: 400px; height: 15px; border-radius: 8px; }

        .key.pressed, .key:active {
            transform: translate(3px, 3px);
            box-shadow: 0px 0px 0px #000;
            background-color: #d1c1a0;
        }
        .key.space.pressed { background-color: #eedc80; }
        .key.shift.pressed { background-color: #ccc; }
        .key.return.pressed { background-color: #a4d604; }
      `}</style>

      {/* Paper Container */}
      <div className="flex-1 w-full overflow-hidden relative flex flex-col items-center bg-[#F7F5FF] z-10">
        
        {/* The Page */}
        <div className={`bg-white w-full max-w-3xl flex-1 shadow-2xl flex flex-col p-12 pb-64 border-l-4 border-r-4 border-black relative transition-transform duration-700 rounded-t-3xl ${isSaving ? 'translate-y-[120%]' : ''}`}>
           {/* Character Count Indicator */}
           <div className="absolute top-4 right-6 font-mono text-xs font-bold text-[#754AFF] bg-white border-2 border-black px-3 py-1 rounded-full z-20 select-none shadow-[2px_2px_0px_0px_#754AFF]">
              {content.replace(/\s/g, '').length} CHARS
           </div>

           {/* Title */}
           <input 
             type="text" 
             value={title}
             onChange={(e) => setTitle(e.target.value)}
             disabled={!!pendingContent}
             className="text-4xl font-black bg-transparent border-b-4 border-black border-dashed mb-8 pb-2 outline-none placeholder-gray-300 text-black font-sans z-10"
             placeholder="UNTITLED DRAFT"
           />

           {/* Editor OR Diff View */}
           <div className="flex-1 relative z-10 min-h-0">
             {pendingContent ? (
               // REVIEW MODE (DIFF VIEW)
               <div className="absolute inset-0 overflow-y-auto p-2 pb-96">
                   <div className="whitespace-pre-wrap text-xl leading-relaxed font-serif text-gray-900">
                     {diffs.map((part, index) => {
                       if (part.type === 'delete') {
                         return (
                           <span key={index} className="line-through decoration-4 decoration-[#754AFF] text-gray-400 bg-purple-100 mx-1">
                             {part.text}
                           </span>
                         );
                       } else if (part.type === 'insert') {
                         return (
                           <span key={index} className="text-black font-bold bg-[#BEF705] mx-1 border-b-4 border-black">
                             {part.text}
                           </span>
                         );
                       } else {
                         return <span key={index}>{part.text}</span>;
                       }
                     })}
                   </div>
               </div>
             ) : (
               // EDIT MODE
               <textarea
                 ref={textAreaRef}
                 value={content}
                 onChange={(e) => setContent(e.target.value)}
                 onSelect={handleSelection}
                 className="absolute inset-0 w-full h-full bg-transparent resize-none outline-none text-xl leading-relaxed font-serif text-gray-900 selection:bg-[#FFF201] selection:text-black p-2 pb-96"
                 placeholder="Start typing..."
               />
             )}
           </div>
           
           {/* Review Floating Actions */}
           {pendingContent && (
             <div className="absolute bottom-80 left-0 right-0 flex justify-center gap-8 z-50 animate-in fade-in slide-in-from-bottom-4 pointer-events-none">
               <button 
                 onClick={onRejectChanges}
                 className="pointer-events-auto bg-white text-black border-4 border-black px-6 py-3 font-black text-xl shadow-[4px_4px_0px_0px_black] hover:bg-gray-100 active:translate-y-1 active:shadow-none flex items-center gap-2 rounded-2xl"
               >
                 <X size={24} className="text-[#754AFF]" /> REJECT
               </button>
               <button 
                 onClick={onAcceptChanges}
                 className="pointer-events-auto bg-[#BEF705] text-black border-4 border-black px-6 py-3 font-black text-xl shadow-[4px_4px_0px_0px_black] hover:bg-[#a4d604] active:translate-y-1 active:shadow-none flex items-center gap-2 rounded-2xl"
               >
                 <Check size={24} className="text-black" /> ACCEPT
               </button>
             </div>
           )}

        </div>
      </div>

      {/* Typewriter Module (Replaces Footer) */}
      <div className="flex justify-center w-full z-20 pointer-events-none absolute bottom-0">
          <div className="typewriter-module pointer-events-auto">
            <div className="mechanical-parts">
                <div className="spool left"></div><div className="type-guide"></div><div className="roller"></div><div className="spool right"></div>
            </div>

            <div className="base">
                <div className="brand-label">CANDY.OS</div>
                
                {/* Save Button on Chassis */}
                <div className="save-btn-container">
                    <button 
                        onClick={handleSave}
                        disabled={isSaving || !!pendingContent}
                        className="bg-[#BEF705] text-black p-2 border-2 border-black shadow-[2px_2px_0px_0px_black] active:shadow-none active:translate-y-1 hover:bg-[#a4d604] disabled:opacity-50 disabled:cursor-not-allowed rounded-full"
                        title="Print & Save"
                    >
                        <Save size={16} />
                    </button>
                </div>
                
                <div className="keyboard">
                    <div className="row">
                        <div className="key" data-key="q">Q</div><div className="key" data-key="w">W</div><div className="key" data-key="e">E</div><div className="key" data-key="r">R</div>
                        <div className="key" data-key="t">T</div><div className="key" data-key="y">Y</div><div className="key" data-key="u">U</div><div className="key" data-key="i">I</div>
                        <div className="key" data-key="o">O</div><div className="key" data-key="p">P</div>
                    </div>
                    <div className="row">
                        <div className="key" data-key="a">A</div><div className="key" data-key="s">S</div><div className="key" data-key="d">D</div><div className="key" data-key="f">F</div>
                        <div className="key" data-key="g">G</div><div className="key" data-key="h">H</div><div className="key" data-key="j">J</div><div className="key" data-key="k">K</div>
                        <div className="key" data-key="l">L</div>
                    </div>
                    <div className="row">
                        <div className="key shift" data-key="shift">Sft</div>
                        <div className="key" data-key="z">Z</div><div className="key" data-key="x">X</div><div className="key" data-key="c">C</div><div className="key" data-key="v">V</div>
                        <div className="key" data-key="b">B</div><div className="key" data-key="n">N</div><div className="key" data-key="m">M</div>
                        <div className="key return" data-key="enter">Ret</div>
                    </div>
                    <div className="row" style={{marginTop: '2px'}}>
                        <div className="key space" data-key=" "></div>
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};
