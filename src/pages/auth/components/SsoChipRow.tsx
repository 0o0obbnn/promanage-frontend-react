interface SsoChipRowProps {
  onSsoClick: (provider: string) => void;
}

export const SsoChipRow = ({ onSsoClick }: SsoChipRowProps) => {
  return (
    <>
      {/* Divider */}
      <div className="flex items-center gap-4 my-2">
        <span className="flex-1 h-px bg-zinc-800" />
        <span className="text-[10px] font-['JetBrains_Mono',ui-monospace,monospace] text-zinc-400 tracking-[0.1em]">
          SSO LINK
        </span>
        <span className="flex-1 h-px bg-zinc-800" />
      </div>

      {/* SSO Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSsoClick('feishu')}
          className="h-10 flex items-center justify-center bg-transparent border border-zinc-700 hover:border-zinc-500 hover:text-zinc-100 rounded-lg text-zinc-400 text-xs font-medium cursor-pointer transition-[border-color,color] duration-200"
        >
          飞书
        </button>
        <button
          type="button"
          onClick={() => onSsoClick('google')}
          className="h-10 flex items-center justify-center bg-transparent border border-zinc-700 hover:border-zinc-500 hover:text-zinc-100 rounded-lg text-zinc-400 text-xs font-medium cursor-pointer transition-[border-color,color] duration-200"
        >
          Google Workspace
        </button>
      </div>
    </>
  );
};
