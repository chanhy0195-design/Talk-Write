
import React from 'react';
import { Draft } from '../types';
import { FileText, X } from 'lucide-react';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  drafts: Draft[];
  onSelect: (draft: Draft) => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({ isOpen, onClose, drafts, onSelect }) => {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop for mobile to catch clicks outside and close */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[55] md:hidden transition-opacity" 
        onClick={onClose}
        aria-hidden="true"
      />
      
      <div className="w-64 bg-white border-r-4 border-black h-full flex flex-col absolute top-0 left-0 z-[60] md:relative md:z-auto shadow-[4px_0px_0px_0px_rgba(0,0,0,0.2)]">
        <div className="p-4 border-b-4 border-black flex justify-between items-center bg-[#754AFF] text-white h-16 shrink-0">
          <h2 className="font-black text-lg select-none tracking-tight">ARCHIVES</h2>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="bg-white text-black p-2 border-2 border-black hover:bg-black hover:text-white hover:scale-110 active:scale-95 transition-all rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:shadow-none"
            aria-label="Close History"
          >
            <X size={20} strokeWidth={3} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2 no-scrollbar bg-white">
          {drafts.length === 0 && (
            <div className="text-center p-4 font-mono text-gray-400 select-none">No records yet.</div>
          )}
          {drafts.map(draft => (
            <button 
              key={draft.id}
              onClick={() => {
                  onSelect(draft);
                  // Close on mobile when selecting to show content immediately
                  if (window.innerWidth < 768) onClose();
              }}
              className="w-full text-left p-3 border-2 border-black hover:bg-[#FFF201] transition-colors group bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,0.1)] active:shadow-none active:translate-y-1 rounded-xl"
            >
               <div className="flex items-center gap-2 mb-1 w-full">
                 <FileText size={16} className="shrink-0" />
                 <span className="font-bold truncate flex-1">{draft.title || "Untitled"}</span>
               </div>
               <div className="text-xs font-mono text-gray-500 group-hover:text-black">
                 {new Date(draft.createdAt).toLocaleDateString()}
               </div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
